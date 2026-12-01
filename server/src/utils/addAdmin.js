// Creates (or promotes) an admin account.
// Usage: ADMIN_SEED_EMAIL=you@example.com ADMIN_SEED_PASSWORD='strong-pass' npm run create-admin
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/userSchema.js";

const email = process.env.ADMIN_SEED_EMAIL?.toLowerCase().trim();
const password = process.env.ADMIN_SEED_PASSWORD;

if (!email || !password || password.length < 8) {
  console.error("Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD (min 8 characters).");
  process.exit(1);
}

try {
  await mongoose.connect(env.mongoUrl);
  let user = await User.findOne({ email });
  if (user) {
    user.role = "admin";
    user.isVerified = true;
    user.approvalStatus = "approved";
    user.password = password;
  } else {
    user = new User({ name: "Admin", email, password, role: "admin", isVerified: true });
  }
  await user.save();
  console.log(`Admin ready: ${email}`);
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
