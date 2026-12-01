// Public storefront endpoints: no login required.
import mongoose from "mongoose";
import { Product } from "../models/productSchema.js";
import { Category } from "../models/categorySchema.js";
import { Review } from "../models/reviewSchema.js";
import { Order } from "../models/orderSchema.js";
import { notFound } from "../utils/AppError.js";
import { buildProductQuery, paginate, withCategoryNames } from "../utils/productHelpers.js";

export async function listProducts(req, res) {
  const q = req.validatedQuery;
  const { filter, sort } = buildProductQuery(q);
  const { docs, ...meta } = await paginate(Product, {
    filter,
    sort,
    page: q.page,
    limit: q.limit,
    populate: [
      { path: "seller", select: "name" },
      { path: "categoryId", select: "name subcategories" },
    ],
  });
  res.json({ products: docs.map(withCategoryNames), ...meta });
}

export async function getProduct(req, res) {
  const product = await Product.findById(req.params.productId)
    .populate("seller", "name createdAt")
    .populate("categoryId", "name subcategories");
  if (!product) throw notFound("Product not found");

  const [related, ratingBreakdown] = await Promise.all([
    Product.find({ categoryId: product.categoryId._id, _id: { $ne: product._id } })
      .sort({ soldCount: -1 })
      .limit(8)
      .select("name price mrp images rating numReviews stock"),
    Review.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]),
  ]);

  // Tell the client whether the current user may leave a review
  let canReview = false;
  let myReview = null;
  if (req.user?.role === "user") {
    [canReview, myReview] = await Promise.all([
      Order.exists({ user: req.user.id, status: "Delivered", "orderItems.product": product._id }).then(Boolean),
      Review.findOne({ product: product._id, user: req.user.id }),
    ]);
  }

  res.json({
    product: withCategoryNames(product),
    related,
    ratingBreakdown: Object.fromEntries(ratingBreakdown.map((r) => [r._id, r.count])),
    canReview,
    myReview,
  });
}

export async function getProductReviews(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 10;
  const filter = { product: new mongoose.Types.ObjectId(req.params.productId) };
  const [total, reviews] = await Promise.all([
    Review.countDocuments(filter),
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name"),
  ]);
  res.json({ reviews, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function listCategories(req, res) {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }),
    Product.aggregate([{ $group: { _id: "$categoryId", count: { $sum: 1 } } }]),
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));
  res.json({
    categories: categories.map((c) => ({ ...c.toObject(), productCount: countMap[c._id] || 0 })),
  });
}

/** Home page sections in one request. */
export async function getHome(req, res) {
  const card = "name price mrp images rating numReviews stock soldCount";
  const [newest, bestsellers, topRated, deals] = await Promise.all([
    Product.find().sort({ createdAt: -1 }).limit(8).select(card),
    Product.find({ soldCount: { $gt: 0 } }).sort({ soldCount: -1 }).limit(8).select(card),
    Product.find({ numReviews: { $gt: 0 } }).sort({ rating: -1, numReviews: -1 }).limit(8).select(card),
    Product.find({ $expr: { $gt: ["$mrp", "$price"] } }).sort({ updatedAt: -1 }).limit(8).select(card),
  ]);
  res.json({ newest, bestsellers, topRated, deals });
}
