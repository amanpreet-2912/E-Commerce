// Every backend call in one place, grouped by area.
import { api, get, post, put, patch, del } from "./api";

export const authApi = {
  register: (data) => post("/auth/register", data),
  verify: (data) => post("/auth/verify", data),
  resendOtp: (email) => post("/auth/resend-otp", { email }),
  login: (data) => post("/auth/login", data),
  logout: () => post("/auth/logout"),
  me: () => get("/auth/me"),
  updateProfile: (data) => patch("/auth/me", data),
  changePassword: (data) => post("/auth/change-password", data),
  forgotPassword: (email) => post("/auth/forgot-password", { email }),
  resetPassword: (data) => post("/auth/reset-password", data),
};

export const catalogApi = {
  home: () => get("/catalog/home"),
  categories: () => get("/catalog/categories"),
  products: (params) => get("/catalog/products", params),
  product: (id) => get(`/catalog/products/${id}`),
  reviews: (id, page = 1) => get(`/catalog/products/${id}/reviews`, { page }),
};

export const userApi = {
  cart: () => get("/user/cart"),
  addToCart: (productId, quantity = 1) => post("/user/cart", { productId, quantity }),
  updateCart: (productId, quantity) => put(`/user/cart/${productId}`, { quantity }),
  removeFromCart: (productId) => del(`/user/cart/${productId}`),

  wishlist: () => get("/user/wishlist"),
  wishlistIds: () => get("/user/wishlist/ids"),
  toggleWishlist: (productId) => post(`/user/wishlist/${productId}`),

  addresses: () => get("/user/addresses"),
  addAddress: (data) => post("/user/addresses", data),
  setDefaultAddress: (id) => put(`/user/addresses/${id}/default`),
  deleteAddress: (id) => del(`/user/addresses/${id}`),

  checkout: (data) => post("/user/checkout", data),
  buyNow: (data) => post("/user/buy-now", data),
  orders: () => get("/user/orders"),
  order: (id) => get(`/user/orders/${id}`),
  cancelOrder: (id) => patch(`/user/orders/${id}/cancel`),

  saveReview: (productId, data) => put(`/user/products/${productId}/review`, data),
  deleteReview: (productId) => del(`/user/products/${productId}/review`),
};

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const sellerApi = {
  dashboard: () => get("/seller/dashboard"),
  orders: () => get("/seller/orders"),
  categories: () => get("/seller/categories"),
  products: (params) => get("/seller/products", params),
  product: (id) => get(`/seller/products/${id}`),
  createProduct: (formData) => api.post("/seller/products", formData, multipart).then((r) => r.data),
  updateProduct: (id, formData) =>
    api.put(`/seller/products/${id}`, formData, multipart).then((r) => r.data),
  deleteProduct: (id) => del(`/seller/products/${id}`),
};

export const adminApi = {
  stats: () => get("/admin/stats"),
  pending: () => get("/admin/pending"),
  approve: (id) => patch(`/admin/approve/${id}`),
  reject: (id) => patch(`/admin/reject/${id}`),
  users: () => get("/admin/users"),
  usersByRole: (role) => get(`/admin/users/role/${role}`),
  deleteUser: (id) => del(`/admin/users/${id}`),

  products: (params) => get("/admin/products", params),
  product: (id) => get(`/admin/products/${id}`),
  deleteProduct: (id) => del(`/admin/products/${id}`),

  categories: () => get("/admin/categories"),
  addCategory: (name) => post("/admin/categories", { name }),
  editCategory: (id, name) => patch(`/admin/categories/${id}`, { name }),
  deleteCategory: (id) => del(`/admin/categories/${id}`),
  addSubcategory: (id, name) => post(`/admin/categories/${id}/subcategories`, { name }),
  deleteSubcategory: (id, subId) => del(`/admin/categories/${id}/subcategories/${subId}`),

  orders: (status) => get("/admin/orders", status ? { status } : undefined),
  assign: (orderId, transporterId) => patch("/admin/orders/assign", { orderId, transporterId }),
  cancelOrder: (id) => patch(`/admin/orders/${id}/cancel`),
  transporters: () => get("/admin/transporters"),
};

export const transporterApi = {
  orders: () => get("/transporter/orders"),
  updateStatus: (orderId, status) => patch("/transporter/status", { orderId, status }),
};
