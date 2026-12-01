import mongoose from "mongoose";

export const ORDER_STATUSES = [
  "Placed",
  "Assigned",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const orderItem = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "product", required: true },
  // Snapshot so orders still display correctly if the product changes or is deleted
  name: { type: String },
  image: { type: String },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
  quantity: { type: Number, default: 1, min: 1 },
  price: { type: Number, required: true },
});

const statusEvent = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    note: { type: String },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
    orderItems: [orderItem],
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ["COD", "Online"], default: "COD" },
    status: { type: String, enum: ORDER_STATUSES, default: "Placed", index: true },
    statusHistory: { type: [statusEvent], default: [] },
    address: {
      fullname: { type: String, required: true },
      phone: { type: String, required: true },
      addressLine: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    transporter: { type: mongoose.Schema.Types.ObjectId, ref: "user", index: true },
  },
  { timestamps: true },
);

orderSchema.index({ "orderItems.seller": 1 });
orderSchema.index({ "orderItems.product": 1 });

orderSchema.methods.setStatus = function (status, note) {
  this.status = status;
  this.statusHistory.push({ status, note, at: new Date() });
};

const Order = mongoose.model("order", orderSchema);
export { Order };
