import { Router } from "express";
import {
  listProducts,
  getProduct,
  getProductReviews,
  listCategories,
  getHome,
} from "../controllers/catalogController.js";
import { optionalAuth } from "../middlewares/checkToken.js";
import { validate } from "../middlewares/schemaValidator.js";
import { productQuerySchema } from "../zodSchemas/index.js";

const router = Router();
router.get("/home", getHome);
router.get("/categories", listCategories);
router.get("/products", validate(productQuerySchema, "query"), listProducts);
router.get("/products/:productId", optionalAuth, getProduct);
router.get("/products/:productId/reviews", getProductReviews);
export default router;
