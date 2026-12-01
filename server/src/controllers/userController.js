import { Cart } from "../models/cartSchema.js";
import { Product } from "../models/productSchema.js";
import { Order } from "../models/orderSchema.js";
import { User } from "../models/userSchema.js";
import { Review } from "../models/reviewSchema.js";
import { badRequest, forbidden, notFound } from "../utils/AppError.js";
import { cancelOrder, createOrderFromLines } from "../utils/orderService.js";

const CART_PRODUCT_FIELDS = "name price mrp images stock seller";

async function populatedCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate("cartItems.product", CART_PRODUCT_FIELDS);
  if (!cart) return { cartItems: [] };
  // Drop items whose product was deleted
  const alive = cart.cartItems.filter((i) => i.product);
  if (alive.length !== cart.cartItems.length) {
    cart.cartItems = alive;
    await cart.save();
  }
  return cart;
}

/* ---------------- Cart ---------------- */

export async function getCart(req, res) {
  res.json({ cart: await populatedCart(req.user.id) });
}

export async function addToCart(req, res) {
  const { productId, quantity } = req.body;
  const product = await Product.findById(productId).select("stock");
  if (!product) throw notFound("Product not found");
  if (product.stock === 0) throw badRequest("This product is out of stock");

  const cart = (await Cart.findOne({ user: req.user.id })) || new Cart({ user: req.user.id, cartItems: [] });
  const item = cart.cartItems.find((i) => i.product.toString() === productId);
  const desired = (item?.quantity || 0) + quantity;
  if (desired > product.stock) throw badRequest(`Only ${product.stock} in stock`);
  if (item) item.quantity = desired;
  else cart.cartItems.push({ product: productId, quantity });
  await cart.save();
  res.json({ message: "Added to cart", cart: await populatedCart(req.user.id) });
}

export async function updateCartQuantity(req, res) {
  const { productId } = req.params;
  const { quantity } = req.body;
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) throw notFound("Cart not found");
  const item = cart.cartItems.find((i) => i.product.toString() === productId);
  if (!item) throw notFound("Item not in cart");

  if (quantity === 0) {
    cart.cartItems = cart.cartItems.filter((i) => i.product.toString() !== productId);
  } else {
    const product = await Product.findById(productId).select("stock");
    if (product && quantity > product.stock) throw badRequest(`Only ${product.stock} in stock`);
    item.quantity = quantity;
  }
  await cart.save();
  res.json({ cart: await populatedCart(req.user.id) });
}

export async function removeFromCart(req, res) {
  await Cart.updateOne({ user: req.user.id }, { $pull: { cartItems: { product: req.params.productId } } });
  res.json({ cart: await populatedCart(req.user.id) });
}

/* ---------------- Wishlist ---------------- */

export async function getWishlist(req, res) {
  const user = await User.findById(req.user.id).populate(
    "wishlist",
    "name price mrp images rating numReviews stock",
  );
  res.json({ wishlist: user.wishlist.filter(Boolean) });
}

export async function toggleWishlist(req, res) {
  const { productId } = req.params;
  if (!(await Product.exists({ _id: productId }))) throw notFound("Product not found");
  const user = await User.findById(req.user.id).select("wishlist");
  const has = user.wishlist.some((id) => id.toString() === productId);
  await User.updateOne(
    { _id: req.user.id },
    has ? { $pull: { wishlist: productId } } : { $addToSet: { wishlist: productId } },
  );
  res.json({ wishlisted: !has, message: has ? "Removed from wishlist" : "Saved to wishlist" });
}

export async function getWishlistIds(req, res) {
  const user = await User.findById(req.user.id).select("wishlist");
  res.json({ ids: user.wishlist.map(String) });
}

/* ---------------- Addresses ---------------- */

export async function getAddresses(req, res) {
  const user = await User.findById(req.user.id).select("addresses");
  res.json({ addresses: user.addresses });
}

export async function addAddress(req, res) {
  const user = await User.findById(req.user.id).select("addresses");
  if (user.addresses.length >= 10) throw badRequest("You can save up to 10 addresses");
  user.addresses.push({ ...req.body, default: user.addresses.length === 0 });
  await user.save();
  res.status(201).json({ message: "Address saved", addresses: user.addresses });
}

export async function setDefaultAddress(req, res) {
  const user = await User.findById(req.user.id).select("addresses");
  if (!user.addresses.id(req.params.addressId)) throw notFound("Address not found");
  user.addresses.forEach((a) => (a.default = a._id.toString() === req.params.addressId));
  await user.save();
  res.json({ message: "Default address updated", addresses: user.addresses });
}

export async function deleteAddress(req, res) {
  const user = await User.findById(req.user.id).select("addresses");
  const addr = user.addresses.id(req.params.addressId);
  if (!addr) throw notFound("Address not found");
  const wasDefault = addr.default;
  addr.deleteOne();
  if (wasDefault && user.addresses[0]) user.addresses[0].default = true;
  await user.save();
  res.json({ message: "Address removed", addresses: user.addresses });
}

async function resolveAddress(userId, { addressId, newAddress }) {
  const user = await User.findById(userId).select("addresses");
  if (addressId) {
    const a = user.addresses.id(addressId);
    if (!a) throw notFound("Address not found");
    const { fullname, phone, addressLine, city, state, pincode } = a;
    return { fullname, phone, addressLine, city, state, pincode };
  }
  // Save new addresses for next time
  if (user.addresses.length < 10) {
    user.addresses.push({ ...newAddress, default: user.addresses.length === 0 });
    await user.save();
  }
  return newAddress;
}

/* ---------------- Orders ---------------- */

export async function checkoutCart(req, res) {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart || cart.cartItems.length === 0) throw badRequest("Your cart is empty");
  const address = await resolveAddress(req.user.id, req.body);
  const order = await createOrderFromLines({
    userId: req.user.id,
    lines: cart.cartItems.map((i) => ({ productId: i.product.toString(), quantity: i.quantity })),
    address,
  });
  cart.cartItems = [];
  await cart.save();
  res.status(201).json({ message: "Order placed", order });
}

export async function buyNow(req, res) {
  const { productId, quantity } = req.body;
  const address = await resolveAddress(req.user.id, req.body);
  const order = await createOrderFromLines({
    userId: req.user.id,
    lines: [{ productId, quantity }],
    address,
  });
  res.status(201).json({ message: "Order placed", order });
}

export async function getOrders(req, res) {
  const orders = await Order.find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .populate("orderItems.product", "name images")
    .populate("transporter", "name vehicleNum");
  res.json({ orders });
}

export async function getOrder(req, res) {
  const order = await Order.findById(req.params.orderId)
    .populate("orderItems.product", "name images")
    .populate("transporter", "name vehicleNum");
  if (!order) throw notFound("Order not found");
  if (order.user.toString() !== req.user.id) throw forbidden();
  res.json({ order });
}

export async function cancelMyOrder(req, res) {
  const order = await Order.findById(req.params.orderId);
  if (!order) throw notFound("Order not found");
  if (order.user.toString() !== req.user.id) throw forbidden();
  await cancelOrder(order, "Cancelled by customer");
  res.json({ message: "Order cancelled", order });
}

/* ---------------- Reviews ---------------- */

async function recomputeRating(productId) {
  const [agg] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { rating: agg ? Math.round(agg.avg * 10) / 10 : 0, numReviews: agg?.count || 0 },
  );
}

export async function upsertReview(req, res) {
  const product = await Product.findById(req.params.productId).select("_id");
  if (!product) throw notFound("Product not found");
  const delivered = await Order.exists({
    user: req.user.id,
    status: "Delivered",
    "orderItems.product": product._id,
  });
  if (!delivered) throw forbidden("You can review a product after it has been delivered to you");

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user.id },
    { rating: req.body.rating, comment: req.body.comment },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  await recomputeRating(product._id);
  res.json({ message: "Thanks for your review!", review });
}

export async function deleteReview(req, res) {
  const review = await Review.findOneAndDelete({ product: req.params.productId, user: req.user.id });
  if (!review) throw notFound("Review not found");
  await recomputeRating(review.product);
  res.json({ message: "Review deleted" });
}
