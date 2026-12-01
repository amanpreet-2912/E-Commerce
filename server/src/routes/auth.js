import { Router } from "express";
import {
  registerUser,
  verifyOtp,
  resendOtp,
  loginUser,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  logoutUser,
} from "../controllers/authController.js";
import { validate } from "../middlewares/schemaValidator.js";
import { checkToken } from "../middlewares/checkToken.js";
import { authLimiter, emailLimiter } from "../middlewares/rateLimits.js";
import {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  emailOnlySchema,
  resetPasswordSchema,
  profileSchema,
  changePasswordSchema,
} from "../zodSchemas/index.js";

const router = Router();
router.post("/register", emailLimiter, validate(registerSchema), registerUser);
router.post("/verify", authLimiter, validate(verifyOtpSchema), verifyOtp);
router.post("/resend-otp", emailLimiter, validate(emailOnlySchema), resendOtp);
router.post("/login", authLimiter, validate(loginSchema), loginUser);
router.post("/forgot-password", emailLimiter, validate(emailOnlySchema), forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);
router.post("/logout", logoutUser);
router.get("/me", checkToken, getMe);
router.patch("/me", checkToken, validate(profileSchema), updateProfile);
router.post("/change-password", checkToken, authLimiter, validate(changePasswordSchema), changePassword);
export default router;
