import { Router } from "express";
import { checkToken } from "../middlewares/checkToken.js";
import { allowRoles } from "../middlewares/roleMiddleware.js";
import { checkStatus } from "../middlewares/statusMiddleware.js";
import { validate } from "../middlewares/schemaValidator.js";
import { transporterStatusSchema } from "../zodSchemas/index.js";
import { getOrders, updateStatus } from "../controllers/transporterController.js";

const router = Router();
router.use(checkToken, allowRoles("transporter"), checkStatus);
router.get("/orders", getOrders);
router.patch("/status", validate(transporterStatusSchema), updateStatus);
export default router;
