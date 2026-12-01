import crypto from "crypto";
import jwt from "jsonwebtoken";
import { User } from "../models/userSchema.js";
import { env } from "../config/env.js";
import { sendEmail, otpEmail } from "../utils/sendEmail.js";
import { authCookieOptions, AUTH_COOKIE_MAX_AGE } from "../utils/cookies.js";
import { badRequest, conflict, notFound, unauthorized } from "../utils/AppError.js";

const OTP_TTL = 10 * 60 * 1000;
const generateOtp = () => crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
const hashOtp = (otp) => crypto.createHash("sha256").update(otp).digest("hex");
const otpMatches = (otp, hash) => {
  if (!hash) return false;
  const a = Buffer.from(hashOtp(otp));
  const b = Buffer.from(hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

async function issueVerificationOtp(user) {
  const otp = generateOtp();
  user.otp = hashOtp(otp);
  user.otpExpires = new Date(Date.now() + OTP_TTL);
  await user.save();
  await sendEmail({
    to: user.email,
    subject: "Your Bazaaro verification code",
    html: otpEmail(otp, "verify"),
    text: `Your Bazaaro verification code is ${otp}`,
  });
}

function setAuthCookie(res, user) {
  const token = jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: "7d" });
  res.cookie("token", token, { ...authCookieOptions, maxAge: AUTH_COOKIE_MAX_AGE });
}

export async function registerUser(req, res) {
  const { name, email, password, role, gstin, vehicleNum } = req.body;

  const existing = await User.findOne({ email });
  if (existing?.isVerified) throw conflict("This email is already registered. Please log in.");

  if (existing) {
    // Unverified account: refresh details and resend the code
    existing.name = name;
    existing.password = password;
    await issueVerificationOtp(existing);
    return res.json({ message: "Verification code sent", resumeVerification: true });
  }

  if (gstin && role === "seller" && (await User.exists({ gstin })))
    throw conflict("This GSTIN is already registered");
  if (vehicleNum && role === "transporter" && (await User.exists({ vehicleNum })))
    throw conflict("This vehicle number is already registered");

  const user = new User({
    name,
    email,
    password,
    role,
    gstin: role === "seller" ? gstin : undefined,
    vehicleNum: role === "transporter" ? vehicleNum : undefined,
    approvalStatus: role === "seller" || role === "transporter" ? "pending" : "approved",
  });
  await issueVerificationOtp(user);
  res.status(201).json({ message: "Registered. Check your email for the code." });
}

export async function resendOtp(req, res) {
  const user = await User.findOne({ email: req.body.email });
  // Same response either way so emails can't be enumerated
  if (user && !user.isVerified) await issueVerificationOtp(user);
  res.json({ message: "If that account needs verification, a new code has been sent" });
}

export async function verifyOtp(req, res) {
  const { email, otp } = req.body;
  const user = await User.findOne({ email }).select("+otp +otpExpires");
  if (!user) throw notFound("Account not found");
  if (user.isVerified) throw badRequest("This email is already verified. Please log in.");
  if (!user.otpExpires || user.otpExpires < Date.now())
    throw badRequest("Code expired. Request a new one.");
  if (!otpMatches(otp, user.otp)) throw badRequest("Incorrect code");

  user.isVerified = true;
  user.otp = undefined;
  user.otpExpires = undefined;
  await user.save();
  res.json({ message: "Email verified" });
}

export async function loginUser(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw unauthorized("Incorrect email or password");
  }
  if (!user.isVerified) {
    await issueVerificationOtp(user);
    return res.json({ resumeVerification: true, message: "Verify your email to continue" });
  }
  setAuthCookie(res, user);
  res.json({ message: "Logged in", user: user.toPublic() });
}

export async function getMe(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw notFound("User not found");
  res.json({ user: user.toPublic() });
}

export async function updateProfile(req, res) {
  const user = await User.findByIdAndUpdate(req.user.id, { name: req.body.name }, { new: true });
  res.json({ message: "Profile updated", user: user.toPublic() });
}

export async function changePassword(req, res) {
  const user = await User.findById(req.user.id).select("+password");
  if (!(await user.comparePassword(req.body.currentPassword)))
    throw badRequest("Current password is incorrect");
  user.password = req.body.newPassword;
  await user.save();
  res.json({ message: "Password changed" });
}

export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email });
  if (user?.isVerified) {
    const otp = generateOtp();
    user.resetPassword = hashOtp(otp);
    user.resetPasswordExpires = new Date(Date.now() + OTP_TTL);
    await user.save();
    await sendEmail({
      to: user.email,
      subject: "Reset your Bazaaro password",
      html: otpEmail(otp, "reset"),
      text: `Your Bazaaro password reset code is ${otp}`,
    });
  }
  // Same response either way so emails can't be enumerated
  res.json({ message: "If an account exists for that email, a reset code has been sent" });
}

export async function resetPassword(req, res) {
  const { email, otp, newPassword } = req.body;
  const user = await User.findOne({ email }).select("+resetPassword +resetPasswordExpires");
  if (
    !user ||
    !user.resetPasswordExpires ||
    user.resetPasswordExpires < Date.now() ||
    !otpMatches(otp, user.resetPassword)
  ) {
    throw badRequest("Invalid or expired code");
  }
  user.password = newPassword;
  user.resetPassword = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  res.json({ message: "Password reset. You can log in now." });
}

export function logoutUser(req, res) {
  res.clearCookie("token", authCookieOptions);
  res.json({ message: "Logged out" });
}
