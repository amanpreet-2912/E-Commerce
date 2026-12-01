import Razorpay from "razorpay";

export const razor =
  process.env.RAZORPAY_ID_KEY && process.env.RAZORPAY_SECRET_KEY
    ? new Razorpay({
        key_id: process.env.RAZORPAY_ID_KEY,
        key_secret: process.env.RAZORPAY_SECRET_KEY,
      })
    : null;
