import { Order } from "../models/orderSchema.js";
import { badRequest, forbidden, notFound } from "../utils/AppError.js";

// Transporters may only move an order forward along this path.
const NEXT_STATUS = {
  Assigned: "Out for Delivery",
  "Out for Delivery": "Delivered",
};

export async function getOrders(req, res) {
  const orders = await Order.find({ transporter: req.user.id })
    .populate("user", "name email")
    .populate("orderItems.product", "name images")
    .sort({ createdAt: -1 });
  res.json({ orders });
}

export async function updateStatus(req, res) {
  const { orderId, status } = req.body;
  const order = await Order.findById(orderId);
  if (!order) throw notFound("Order not found");
  if (order.transporter?.toString() !== req.user.id) throw forbidden();
  if (NEXT_STATUS[order.status] !== status) {
    throw badRequest(`Can't change an order from "${order.status}" to "${status}"`);
  }
  order.setStatus(status);
  await order.save();
  res.json({ message: `Order marked as ${status}`, order });
}
