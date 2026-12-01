import { Router } from "express";
import { checkToken } from "../middlewares/checkToken.js";
import { allowRoles } from "../middlewares/roleMiddleware.js";
import { validate } from "../middlewares/schemaValidator.js";
import { assignSchema, nameSchema, productQuerySchema } from "../zodSchemas/index.js";
import {
  getPendingRequests,
  approveRequest,
  rejectRequest,
  getUsers,
  getUsersByRole,
  deleteUser,
  getAllProducts,
  getSingleProduct,
  deleteProduct,
  getAllCategories,
  addCategory,
  editCategory,
  deleteCategory,
  addSubCategory,
  deleteSubCategory,
  getOrders,
  assignTransporter,
  adminCancelOrder,
  getTransporters,
  getAdminInfo,
} from "../controllers/adminController.js";

const router = Router();
router.use(checkToken, allowRoles("admin"));

router.get("/stats", getAdminInfo);

router.get("/pending", getPendingRequests);
router.patch("/approve/:userId", approveRequest);
router.patch("/reject/:userId", rejectRequest);
router.get("/users", getUsers);
router.get("/users/role/:type", getUsersByRole);
router.delete("/users/:userId", deleteUser);

router.get("/products", validate(productQuerySchema, "query"), getAllProducts);
router.get("/products/:productId", getSingleProduct);
router.delete("/products/:productId", deleteProduct);

router.get("/categories", getAllCategories);
router.post("/categories", validate(nameSchema), addCategory);
router.patch("/categories/:categoryId", validate(nameSchema), editCategory);
router.delete("/categories/:categoryId", deleteCategory);
router.post("/categories/:categoryId/subcategories", validate(nameSchema), addSubCategory);
router.delete("/categories/:categoryId/subcategories/:subId", deleteSubCategory);

router.get("/orders", getOrders);
router.patch("/orders/assign", validate(assignSchema), assignTransporter);
router.patch("/orders/:orderId/cancel", adminCancelOrder);
router.get("/transporters", getTransporters);
export default router;
