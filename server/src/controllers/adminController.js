import { env } from "../config/env.js";
import { User } from "../models/userSchema.js";
import { Product } from "../models/productSchema.js";
import { Category } from "../models/categorySchema.js";
import { Order } from "../models/orderSchema.js";
import { Review } from "../models/reviewSchema.js";
import { Cart } from "../models/cartSchema.js";
import { noticeEmail, sendEmailSafe } from "../utils/sendEmail.js";
import { badRequest, conflict, notFound } from "../utils/AppError.js";
import { removeImages } from "../middlewares/upload.js";
import { cancelOrder } from "../utils/orderService.js";
import { buildProductQuery, paginate, withCategoryNames } from "../utils/productHelpers.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sameName = (name) => new RegExp(`^${escapeRegex(name)}$`, "i");

/* ---------------- Users & approvals ---------------- */

export async function getUsers(req, res) {
  const users = await User.find({ role: { $ne: "admin" } })
    .select("name email role approvalStatus createdAt")
    .sort({ createdAt: -1 });
  res.json({ users });
}

export async function getPendingRequests(req, res) {
  const users = await User.find({
    role: { $in: ["seller", "transporter"] },
    approvalStatus: "pending",
    isVerified: true,
  })
    .select("name email role gstin vehicleNum createdAt")
    .sort({ createdAt: 1 });
  res.json({ users });
}

async function findApplicant(userId) {
  const user = await User.findById(userId);
  if (!user) throw notFound("User not found");
  if (!["seller", "transporter"].includes(user.role)) throw badRequest("This user doesn't need approval");
  return user;
}

export async function approveRequest(req, res) {
  const user = await findApplicant(req.params.userId);
  user.approvalStatus = "approved";
  await user.save();
  sendEmailSafe({
    to: user.email,
    subject: "Your Bazaaro account is approved 🎉",
    html: noticeEmail(
      "You're approved!",
      `Hi ${user.name}, your ${user.role} account has been approved. You can now log in and get started.`,
    ),
  });
  res.json({ message: "User approved" });
}

export async function rejectRequest(req, res) {
  const user = await findApplicant(req.params.userId);
  await user.deleteOne();
  sendEmailSafe({
    to: user.email,
    subject: "Update on your Bazaaro application",
    html: noticeEmail(
      "Application not approved",
      `Hi ${user.name}, unfortunately your ${user.role} application was not approved.`,
    ),
  });
  res.json({ message: "User rejected" });
}

export async function getUsersByRole(req, res) {
  const { type } = req.params;
  if (!["user", "seller", "transporter"].includes(type)) throw badRequest("Invalid role");
  const users = await User.find({ role: type, approvalStatus: "approved" })
    .select("name email role gstin vehicleNum createdAt")
    .sort({ createdAt: -1 });
  res.json({ users });
}

export async function deleteUser(req, res) {
  const user = await User.findById(req.params.userId);
  if (!user) throw notFound("User not found");
  if (user.role === "admin") throw badRequest("Admins can't be deleted here");

  if (user.role === "seller") {
    const products = await Product.find({ seller: user._id }).select("images");
    await Promise.all([
      Product.deleteMany({ seller: user._id }),
      Review.deleteMany({ product: { $in: products.map((p) => p._id) } }),
    ]);
    await removeImages(products.flatMap((p) => p.images));
  }
  if (user.role === "user") await Cart.deleteOne({ user: user._id });
  await user.deleteOne();

  sendEmailSafe({
    to: user.email,
    subject: "Your Bazaaro account was removed",
    html: noticeEmail("Account removed", "Your Bazaaro account has been removed by an administrator."),
  });
  res.json({ message: "User deleted" });
}

/* ---------------- Products ---------------- */

export async function getAllProducts(req, res) {
  const q = req.validatedQuery;
  const { filter, sort } = buildProductQuery(q);
  const { docs, ...meta } = await paginate(Product, {
    filter,
    sort,
    page: q.page,
    limit: q.limit,
    populate: [
      { path: "seller", select: "name email" },
      { path: "categoryId", select: "name subcategories" },
    ],
  });
  res.json({ products: docs.map(withCategoryNames), ...meta });
}

export async function getSingleProduct(req, res) {
  const product = await Product.findById(req.params.productId)
    .populate("seller", "name email role createdAt")
    .populate("categoryId", "name subcategories");
  if (!product) throw notFound("Product not found");
  res.json({ product: withCategoryNames(product) });
}

export async function deleteProduct(req, res) {
  const product = await Product.findById(req.params.productId);
  if (!product) throw notFound("Product not found");
  await product.deleteOne();
  await Review.deleteMany({ product: product._id });
  await removeImages(product.images);
  res.json({ message: "Product deleted" });
}

/* ---------------- Categories ---------------- */

export async function getAllCategories(req, res) {
  const categories = await Category.find().sort({ name: 1 });
  res.json({ categories });
}

export async function addCategory(req, res) {
  const { name } = req.body;
  if (await Category.exists({ name: sameName(name) })) throw conflict("Category already exists");
  const category = await Category.create({ name });
  res.status(201).json({ message: "Category created", category });
}

export async function editCategory(req, res) {
  const { name } = req.body;
  if (await Category.exists({ name: sameName(name), _id: { $ne: req.params.categoryId } }))
    throw conflict("Another category already has that name");
  const category = await Category.findByIdAndUpdate(req.params.categoryId, { name }, { new: true });
  if (!category) throw notFound("Category not found");
  res.json({ message: "Category updated", category });
}

export async function addSubCategory(req, res) {
  const { name } = req.body;
  const category = await Category.findById(req.params.categoryId);
  if (!category) throw notFound("Category not found");
  if (category.subcategories.some((s) => s.name.toLowerCase() === name.toLowerCase()))
    throw conflict("Subcategory already exists");
  category.subcategories.push({ name });
  await category.save();
  res.status(201).json({ message: "Subcategory added", category });
}

export async function deleteCategory(req, res) {
  const { categoryId } = req.params;
  if (await Product.exists({ categoryId }))
    throw badRequest("Move or delete the products in this category first");
  const category = await Category.findByIdAndDelete(categoryId);
  if (!category) throw notFound("Category not found");
  res.json({ message: "Category deleted" });
}

export async function deleteSubCategory(req, res) {
  const { categoryId, subId } = req.params;
  if (await Product.exists({ subcategoryId: subId }))
    throw badRequest("Move or delete the products in this subcategory first");
  const category = await Category.findById(categoryId);
  if (!category?.subcategories.id(subId)) throw notFound("Subcategory not found");
  category.subcategories.id(subId).deleteOne();
  await category.save();
  res.json({ message: "Subcategory deleted", category });
}

/* ---------------- Orders ---------------- */

export async function getOrders(req, res) {
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .populate("user", "name email")
    .populate("transporter", "name vehicleNum")
    .populate("orderItems.product", "name price images");
  res.json({ orders });
}

export async function assignTransporter(req, res) {
  const { orderId, transporterId } = req.body;
  const [order, transporter] = await Promise.all([
    Order.findById(orderId),
    User.findOne({ _id: transporterId, role: "transporter", approvalStatus: "approved" }),
  ]);
  if (!order) throw notFound("Order not found");
  if (!transporter) throw badRequest("Choose an approved transporter");
  if (!["Placed", "Assigned"].includes(order.status))
    throw badRequest(`Can't assign a transporter to a "${order.status}" order`);
  order.transporter = transporter._id;
  order.setStatus("Assigned", `Assigned to ${transporter.name}`);
  await order.save();
  res.json({ message: "Transporter assigned" });
}

export async function adminCancelOrder(req, res) {
  const order = await Order.findById(req.params.orderId);
  if (!order) throw notFound("Order not found");
  await cancelOrder(order, "Cancelled by Bazaaro");
  res.json({ message: "Order cancelled" });
}

export async function getTransporters(req, res) {
  const transporters = await User.find({ role: "transporter", approvalStatus: "approved" }).select(
    "name email vehicleNum",
  );
  res.json({ transporters });
}

/* ---------------- Dashboard ---------------- */

export async function getAdminInfo(req, res) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [totalUsers, pendingRequests, totalProducts, totalOrders, revenueAgg, byStatus, byDay, recentOrders] =
    await Promise.all([
      User.countDocuments({ role: { $ne: "admin" } }),
      User.countDocuments({ approvalStatus: "pending", isVerified: true }),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { createdAt: { $gte: since }, status: { $ne: "Cancelled" } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: env.timezone } },
            revenue: { $sum: "$totalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(6).populate("user", "name").select("totalAmount status createdAt user"),
    ]);

  res.json({
    totalUsers,
    pendingRequests,
    totalProducts,
    totalOrders,
    totalRevenue: revenueAgg[0]?.total || 0,
    ordersByStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    revenueByDay: byDay.map((d) => ({ date: d._id, revenue: d.revenue, orders: d.orders })),
    recentOrders,
  });
}
