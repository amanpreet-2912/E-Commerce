import mongoose from "mongoose";
import { env } from "../config/env.js";
import { Product } from "../models/productSchema.js";
import { Category } from "../models/categorySchema.js";
import { Order } from "../models/orderSchema.js";
import { Review } from "../models/reviewSchema.js";
import { badRequest, notFound } from "../utils/AppError.js";
import { removeImages, storeImages } from "../middlewares/upload.js";
import { buildProductQuery, paginate, withCategoryNames } from "../utils/productHelpers.js";

async function assertCategory(categoryId, subcategoryId) {
  const category = await Category.findById(categoryId);
  if (!category) throw notFound("Category not found");
  if (!category.subcategories.id(subcategoryId)) throw notFound("Subcategory not found");
}

async function ownProduct(req) {
  const product = await Product.findOne({ _id: req.params.productId, seller: req.user.id });
  if (!product) throw notFound("Product not found");
  return product;
}

export async function createProduct(req, res) {
  const data = req.body;
  if (!req.files?.length) throw badRequest("Add at least one product image");
  if (data.mrp && data.mrp < data.price) throw badRequest("MRP can't be lower than the selling price");
  await assertCategory(data.categoryId, data.subcategoryId);
  const images = await storeImages(req.files);
  const product = await Product.create({ ...data, images, seller: req.user.id });
  res.status(201).json({ message: "Product created", product });
}

export async function getProducts(req, res) {
  const q = req.validatedQuery;
  const { filter, sort } = buildProductQuery(q, { seller: new mongoose.Types.ObjectId(req.user.id) });
  const { docs, ...meta } = await paginate(Product, {
    filter,
    sort,
    page: q.page,
    limit: q.limit,
    populate: [{ path: "categoryId", select: "name subcategories" }],
  });
  res.json({ products: docs.map(withCategoryNames), ...meta });
}

export async function viewProduct(req, res) {
  const product = await ownProduct(req);
  await product.populate("categoryId", "name subcategories");
  res.json({ product: withCategoryNames(product) });
}

export async function updateProduct(req, res) {
  const product = await ownProduct(req);
  const { keepImages, ...fields } = req.body;

  const categoryId = fields.categoryId ?? product.categoryId.toString();
  const subcategoryId = fields.subcategoryId ?? product.subcategoryId.toString();
  if (fields.categoryId || fields.subcategoryId) await assertCategory(categoryId, subcategoryId);

  // Images: keep the ones the seller didn't remove, then append new uploads
  const kept = keepImages ? product.images.filter((img) => keepImages.includes(img)) : product.images;
  const removed = product.images.filter((img) => !kept.includes(img));
  if (kept.length + (req.files?.length || 0) > 5) throw badRequest("A product can have at most 5 images");
  const added = await storeImages(req.files);
  const images = [...kept, ...added];
  if (images.length === 0) throw badRequest("A product needs at least one image");

  // Only whitelisted, validated fields are applied
  Object.assign(product, fields, { images });
  if (product.mrp && product.mrp < product.price) {
    await removeImages(added);
    throw badRequest("MRP can't be lower than the selling price");
  }
  await product.save();
  await removeImages(removed);
  res.json({ message: "Product updated", product });
}

export async function deleteProduct(req, res) {
  const product = await ownProduct(req);
  await product.deleteOne();
  await Review.deleteMany({ product: product._id });
  await removeImages(product.images);
  res.json({ message: "Product deleted" });
}

export async function getAllCategories(req, res) {
  const categories = await Category.find().sort({ name: 1 });
  res.json({ categories });
}

/** Matches orders that contain this seller's items (new orders store the seller; old ones need product ids). */
async function sellerOrderFilter(sellerId) {
  const productIds = await Product.find({ seller: sellerId }).distinct("_id");
  return {
    filter: {
      $or: [{ "orderItems.seller": sellerId }, { "orderItems.product": { $in: productIds } }],
    },
    productIds: new Set(productIds.map(String)),
  };
}

const isSellerItem = (item, sellerId, productIds) =>
  item.seller?.toString() === sellerId || productIds.has(String(item.product?._id ?? item.product));

export async function getSellerDashboard(req, res) {
  const sellerId = req.user.id;
  const { filter, productIds } = await sellerOrderFilter(new mongoose.Types.ObjectId(sellerId));
  const [orders, totalProducts, lowStock] = await Promise.all([
    Order.find(filter).select("orderItems status createdAt").lean(),
    Product.countDocuments({ seller: sellerId }),
    Product.find({ seller: sellerId, stock: { $lte: 5 } }).select("name stock images").limit(5),
  ]);

  let totalSales = 0;
  let pendingOrders = 0;
  const byDay = {};
  const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
  for (const order of orders) {
    const mine = order.orderItems.filter((i) => isSellerItem(i, sellerId, productIds));
    const amount = mine.reduce((s, i) => s + i.price * i.quantity, 0);
    if (order.status !== "Cancelled") totalSales += amount;
    if (["Placed", "Assigned", "Out for Delivery"].includes(order.status)) pendingOrders++;
    if (order.status !== "Cancelled" && new Date(order.createdAt).getTime() >= since) {
      // en-CA formats as YYYY-MM-DD
      const day = new Date(order.createdAt).toLocaleDateString("en-CA", { timeZone: env.timezone });
      byDay[day] = (byDay[day] || 0) + amount;
    }
  }

  res.json({
    totalProducts,
    totalOrders: orders.length,
    totalSales,
    pendingOrders,
    lowStock,
    salesByDay: Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, sales]) => ({ date, sales })),
  });
}

export async function getSellerOrders(req, res) {
  const sellerId = req.user.id;
  const { filter, productIds } = await sellerOrderFilter(new mongoose.Types.ObjectId(sellerId));
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .populate("orderItems.product", "name images");

  const result = orders.map((order) => {
    const items = order.orderItems
      .filter((i) => isSellerItem(i, sellerId, productIds))
      .map((i) => ({
        product: i.product?.name || i.name || "Deleted product",
        image: i.product?.images?.[0] || i.image,
        quantity: i.quantity,
        price: i.price,
        total: i.price * i.quantity,
      }));
    return {
      _id: order._id,
      status: order.status,
      address: order.address,
      createdAt: order.createdAt,
      items,
      orderTotal: items.reduce((s, i) => s + i.total, 0),
    };
  });
  res.json({ orders: result });
}
