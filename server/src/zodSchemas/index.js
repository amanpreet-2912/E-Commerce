import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const email = z.string().trim().toLowerCase().email("Invalid email");
const password = z.string().min(6, "Password must be at least 6 characters").max(128);
const otp = z.string().regex(/^\d{6}$/, "OTP must be 6 digits");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
    email,
    password,
    // "admin" can never be self-registered
    role: z.enum(["user", "seller", "transporter"]).default("user"),
    gstin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "Invalid GSTIN format")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    vehicleNum: z
      .string()
      .trim()
      .toUpperCase()
      .min(4, "Invalid vehicle number")
      .max(15)
      .optional()
      .or(z.literal("").transform(() => undefined)),
  })
  .superRefine((d, ctx) => {
    if (d.role === "seller" && !d.gstin)
      ctx.addIssue({ code: "custom", path: ["gstin"], message: "GSTIN is required for sellers" });
    if (d.role === "transporter" && !d.vehicleNum)
      ctx.addIssue({
        code: "custom",
        path: ["vehicleNum"],
        message: "Vehicle number is required for transporters",
      });
  });

export const loginSchema = z.object({ email, password: z.string().min(1, "Password is required") });
export const verifyOtpSchema = z.object({ email, otp });
export const emailOnlySchema = z.object({ email });
export const resetPasswordSchema = z.object({ email, otp, newPassword: password });

export const productSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(150),
  description: z.string().trim().max(5000).default(""),
  price: z.coerce.number().positive("Price must be greater than 0").max(10_000_000),
  mrp: z.coerce.number().positive().max(10_000_000).optional().or(z.literal("").transform(() => undefined)),
  stock: z.coerce.number().int("Stock must be a whole number").min(0, "Stock cannot be negative"),
  categoryId: objectId,
  subcategoryId: objectId,
});
// For edits every field is optional; images to keep are sent as a JSON array string
export const productUpdateSchema = productSchema.partial().extend({
  keepImages: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (v === undefined) return undefined;
      try {
        const arr = JSON.parse(v);
        if (Array.isArray(arr) && arr.every((s) => typeof s === "string")) return arr;
      } catch {
        /* fallthrough */
      }
      ctx.addIssue({ code: "custom", message: "Invalid image list" });
      return z.NEVER;
    }),
});

export const productQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: objectId.optional(),
  subcategory: objectId.optional(),
  seller: objectId.optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  inStock: z.enum(["true", "false"]).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "popular", "rating"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12),
});

export const addressSchema = z.object({
  fullname: z.string().trim().min(2, "Name is required").max(60),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  addressLine: z.string().trim().min(5, "Address is too short").max(200),
  city: z.string().trim().min(2, "City is required").max(60),
  state: z.string().trim().min(2, "State is required").max(60),
  pincode: z.string().trim().regex(/^\d{6}$/, "Pincode must be 6 digits"),
});

export const cartAddSchema = z.object({
  productId: objectId,
  quantity: z.coerce.number().int().min(1).max(20).default(1),
});
export const cartUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(20),
});

export const checkoutSchema = z
  .object({
    addressId: objectId.optional(),
    newAddress: addressSchema.optional(),
  })
  .refine((d) => d.addressId || d.newAddress, { message: "Choose a delivery address" });

export const buyNowSchema = z
  .object({
    productId: objectId,
    quantity: z.coerce.number().int().min(1).max(20).default(1),
    addressId: objectId.optional(),
    newAddress: addressSchema.optional(),
  })
  .refine((d) => d.addressId || d.newAddress, { message: "Choose a delivery address" });

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Pick a rating").max(5),
  comment: z.string().trim().max(1000).default(""),
});

export const nameSchema = z.object({ name: z.string().trim().min(2, "Name is too short").max(50) });
export const assignSchema = z.object({ orderId: objectId, transporterId: objectId });
export const transporterStatusSchema = z.object({
  orderId: objectId,
  status: z.enum(["Out for Delivery", "Delivered"]),
});
export const profileSchema = z.object({ name: z.string().trim().min(2).max(60) });
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword: password,
});
