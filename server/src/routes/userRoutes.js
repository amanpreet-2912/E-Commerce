import { Router } from "express";
import { allowRoles } from "../middlewares/roleMiddleware.js";
import { checkToken } from "../middlewares/checkToken.js";
import { validate } from "../middlewares/schemaValidator.js";
import {
  addAddress,
  addToCart,
  buyNow,
  cancelMyOrder,
  checkoutCart,
  deleteAddress,
  deleteReview,
  getAddresses,
  getCart,
  getOrder,
  getOrders,
  getWishlist,
  getWishlistIds,
  removeFromCart,
  setDefaultAddress,
  toggleWishlist,
  updateCartQuantity,
  upsertReview,
} from "../controllers/userController.js";
import {
  addressSchema,
  buyNowSchema,
  cartAddSchema,
  cartUpdateSchema,
  checkoutSchema,
  reviewSchema,
} from "../zodSchemas/index.js";

const router = Router();
router.use(checkToken, allowRoles("user"));

router.get("/cart", getCart);
router.post("/cart", validate(cartAddSchema), addToCart);
router.put("/cart/:productId", validate(cartUpdateSchema), updateCartQuantity);
router.delete("/cart/:productId", removeFromCart);

router.get("/wishlist", getWishlist);
router.get("/wishlist/ids", getWishlistIds);
router.post("/wishlist/:productId", toggleWishlist);

router.get("/addresses", getAddresses);
router.post("/addresses", validate(addressSchema), addAddress);
router.put("/addresses/:addressId/default", setDefaultAddress);
router.delete("/addresses/:addressId", deleteAddress);

router.post("/checkout", validate(checkoutSchema), checkoutCart);
router.post("/buy-now", validate(buyNowSchema), buyNow);
router.get("/orders", getOrders);
router.get("/orders/:orderId", getOrder);
router.patch("/orders/:orderId/cancel", cancelMyOrder);

router.put("/products/:productId/review", validate(reviewSchema), upsertReview);
router.delete("/products/:productId/review", deleteReview);
export default router;
