import { Router } from "express";
import { handlePayment } from "../controllers/razorpay.js";
import { checkToken } from "../middlewares/checkToken.js";

const router = Router();
router.post("/test", checkToken, handlePayment);
export default router;
