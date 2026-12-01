import { Product } from "../models/productSchema.js";
import { Order } from "../models/orderSchema.js";
import { badRequest, notFound } from "./AppError.js";

/**
 * Atomically reserves stock for each line item. If any item is short,
 * everything already reserved is released and a 400 is thrown.
 * Prices always come from the database, never from the client.
 */
export async function reserveStock(lines) {
  const reserved = [];
  const orderItems = [];
  try {
    for (const { productId, quantity } of lines) {
      const product = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity, soldCount: quantity } },
        { new: true },
      );
      if (!product) {
        const exists = await Product.findById(productId).select("name stock");
        if (!exists) throw notFound("A product in your order no longer exists");
        throw badRequest(
          exists.stock === 0
            ? `"${exists.name}" is out of stock`
            : `Only ${exists.stock} left of "${exists.name}"`,
        );
      }
      reserved.push({ productId, quantity });
      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.images[0],
        seller: product.seller,
        quantity,
        price: product.price,
      });
    }
  } catch (err) {
    await releaseStock(reserved);
    throw err;
  }
  return orderItems;
}

export async function releaseStock(lines) {
  await Promise.all(
    lines.map(({ productId, product, quantity }) =>
      Product.updateOne(
        { _id: productId || product },
        { $inc: { stock: quantity, soldCount: -quantity } },
      ),
    ),
  );
}

export async function createOrderFromLines({ userId, lines, address }) {
  const orderItems = await reserveStock(lines);
  const totalAmount = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  try {
    const order = new Order({ user: userId, orderItems, totalAmount, address });
    order.setStatus("Placed");
    await order.save();
    return order;
  } catch (err) {
    await releaseStock(lines);
    throw err;
  }
}

/** Cancels an order and puts its stock back. */
export async function cancelOrder(order, note) {
  if (!["Placed", "Assigned"].includes(order.status)) {
    throw badRequest(`An order that is "${order.status}" can't be cancelled`);
  }
  order.setStatus("Cancelled", note);
  await order.save();
  await releaseStock(order.orderItems);
  return order;
}
