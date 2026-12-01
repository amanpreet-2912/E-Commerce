import { razor } from "../config/razorpay.js";
import { badRequest } from "../utils/AppError.js";

// Demo endpoint (test mode). Orders are placed as Cash on Delivery for now.
async function handlePayment(req, res) {
  if (!razor) throw badRequest("Payments are not configured");
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 500000) throw badRequest("Invalid amount");
  const order = await razor.orders.create({
    amount: Math.round(amount * 100),
    currency: "INR",
    receipt: `rcpt_${Date.now()}`,
  });
  res.json(order);
}
export { handlePayment };
