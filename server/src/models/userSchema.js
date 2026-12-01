import mongoose from "mongoose";
import bcrypt from "bcrypt";

const addressSchema = new mongoose.Schema({
  fullname: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  addressLine: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  pincode: { type: String, required: true, trim: true },
  default: { type: Boolean, default: false },
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["admin", "user", "transporter", "seller"],
      default: "user",
    },
    isVerified: { type: Boolean, default: false },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },
    gstin: {
      type: String,
      required: function () {
        return this.role === "seller";
      },
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    vehicleNum: {
      type: String,
      required: function () {
        return this.role === "transporter";
      },
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    addresses: [addressSchema],
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "product" }],

    otp: { type: String, select: false },
    otpExpires: { type: Date, select: false },
    resetPassword: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toPublic = function () {
  const data = {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    approvalStatus: this.approvalStatus,
    createdAt: this.createdAt,
  };
  if (this.role === "seller") data.gstin = this.gstin;
  if (this.role === "transporter") data.vehicleNum = this.vehicleNum;
  return data;
};

const User = mongoose.model("user", userSchema);
export { User };
