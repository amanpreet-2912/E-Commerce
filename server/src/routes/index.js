import { Router } from "express";
import authRouter from "./auth.js";
import catalogRouter from "./catalog.js";
import adminRouter from "./adminRoutes.js";
import sellerRouter from "./seller.js";
import userRouter from "./userRoutes.js";
import transporterRouter from "./transporterRoutes.js";
import paymentRouter from "./payment.js";

const router = Router();
router.use("/auth", authRouter);
router.use("/catalog", catalogRouter); // public storefront, no login needed
router.use("/admin", adminRouter);
router.use("/seller", sellerRouter);
router.use("/user", userRouter);
router.use("/transporter", transporterRouter);
router.use("/payment", paymentRouter);
export default router;
