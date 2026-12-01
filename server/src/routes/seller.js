import { Router } from "express";
import { checkToken } from "../middlewares/checkToken.js";
import { validate } from "../middlewares/schemaValidator.js";
import { allowRoles } from "../middlewares/roleMiddleware.js";
import { checkStatus } from "../middlewares/statusMiddleware.js";
import { upload } from "../middlewares/upload.js";
import { productSchema, productUpdateSchema, productQuerySchema } from "../zodSchemas/index.js";
import {
  createProduct,
  getProducts,
  deleteProduct,
  viewProduct,
  updateProduct,
  getAllCategories,
  getSellerDashboard,
  getSellerOrders,
} from "../controllers/sellerController.js";

const router = Router();
router.use(checkToken, allowRoles("seller"), checkStatus);

router.get("/dashboard", getSellerDashboard);
router.get("/orders", getSellerOrders);
router.get("/categories", getAllCategories);
router.get("/products", validate(productQuerySchema, "query"), getProducts);
router.post("/products", upload.array("images", 5), validate(productSchema), createProduct);
router.get("/products/:productId", viewProduct);
router.put("/products/:productId", upload.array("images", 5), validate(productUpdateSchema), updateProduct);
router.delete("/products/:productId", deleteProduct);
export default router;
