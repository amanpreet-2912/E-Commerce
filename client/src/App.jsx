import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { setUnauthorizedHandler } from "@/lib/api";
import { authApi } from "@/lib/endpoints";
import RequireRole from "@/components/auth/RequireRole";
import { PageLoader } from "@/components/common/States";
import StoreLayout from "@/layouts/StoreLayout";
import AuthLayout from "@/layouts/AuthLayout";

// Storefront
const HomePage = lazy(() => import("@/pages/store/HomePage"));
const ProductsPage = lazy(() => import("@/pages/store/ProductsPage"));
const ProductPage = lazy(() => import("@/pages/store/ProductPage"));
const CartPage = lazy(() => import("@/pages/store/CartPage"));
const CheckoutPage = lazy(() => import("@/pages/store/CheckoutPage"));
const OrdersPage = lazy(() => import("@/pages/store/OrdersPage"));
const OrderDetailPage = lazy(() => import("@/pages/store/OrderDetailPage"));
const WishlistPage = lazy(() => import("@/pages/store/WishlistPage"));
const AccountPage = lazy(() => import("@/pages/AccountPage"));

// Auth
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const SignupPage = lazy(() => import("@/pages/auth/SignupPage"));
const VerifyPage = lazy(() => import("@/pages/auth/VerifyPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"));

// Dashboards
const DashboardLayout = lazy(() => import("@/layouts/DashboardLayout"));
const SellerDashboard = lazy(() => import("@/pages/seller/SellerDashboard"));
const SellerProducts = lazy(() => import("@/pages/seller/SellerProducts"));
const ProductForm = lazy(() => import("@/pages/seller/ProductForm"));
const SellerOrders = lazy(() => import("@/pages/seller/SellerOrders"));
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminRequests = lazy(() => import("@/pages/admin/AdminRequests"));
const AdminUsers = lazy(() => import("@/pages/admin/AdminUsers"));
const AdminProducts = lazy(() => import("@/pages/admin/AdminProducts"));
const AdminCategories = lazy(() => import("@/pages/admin/AdminCategories"));
const AdminOrders = lazy(() => import("@/pages/admin/AdminOrders"));
const TransporterOrders = lazy(() => import("@/pages/transporter/TransporterOrders"));

// Misc
const NotFound = lazy(() => import("@/pages/misc/NotFound"));
const Unauthorized = lazy(() => import("@/pages/misc/Unauthorized"));
const PendingApproval = lazy(() => import("@/pages/misc/PendingApproval"));

/** Re-validates the saved session with the server on load. */
function SessionSync() {
  const qc = useQueryClient();
  useEffect(() => {
    const { user, setUser, clearUser } = useAuthStore.getState();
    setUnauthorizedHandler(() => {
      if (useAuthStore.getState().user) {
        clearUser();
        qc.clear();
      }
    });
    if (user) {
      authApi
        .me()
        .then((d) => setUser(d.user))
        .catch(() => {}); // 401 is handled by the interceptor
    }
  }, [qc]);
  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  // Braces matter: newer browsers return a Promise from scrollTo, which React
  // would treat as an (invalid) effect cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionSync />
      <ScrollToTop />
      <Suspense fallback={<PageLoader className="min-h-screen" />}>
        <Routes>
          {/* Public storefront */}
          <Route element={<StoreLayout />}>
            <Route index element={<HomePage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="product/:productId" element={<ProductPage />} />

            <Route element={<RequireRole role="user" />}>
              <Route path="cart" element={<CartPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="orders/:orderId" element={<OrderDetailPage />} />
              <Route path="wishlist" element={<WishlistPage />} />
              <Route path="account" element={<AccountPage />} />
            </Route>

            <Route path="unauthorized" element={<Unauthorized />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Standalone: no store header/search for accounts awaiting approval */}
          <Route path="pending-approval" element={<PendingApproval />} />

          {/* Auth */}
          <Route element={<AuthLayout />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="signup" element={<SignupPage />} />
            <Route path="verify" element={<VerifyPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
          </Route>

          {/* Seller */}
          <Route path="seller" element={<RequireRole role="seller" />}>
            <Route element={<DashboardLayout role="seller" />}>
              <Route index element={<SellerDashboard />} />
              <Route path="products" element={<SellerProducts />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:productId/edit" element={<ProductForm />} />
              <Route path="orders" element={<SellerOrders />} />
              <Route path="account" element={<AccountPage />} />
            </Route>
          </Route>

          {/* Admin */}
          <Route path="admin" element={<RequireRole role="admin" />}>
            <Route element={<DashboardLayout role="admin" />}>
              <Route index element={<AdminDashboard />} />
              <Route path="requests" element={<AdminRequests />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="account" element={<AccountPage />} />
            </Route>
          </Route>

          {/* Delivery partner */}
          <Route path="transporter" element={<RequireRole role="transporter" />}>
            <Route element={<DashboardLayout role="transporter" />}>
              <Route index element={<TransporterOrders />} />
              <Route path="account" element={<AccountPage />} />
            </Route>
          </Route>

          {/* Old URLs */}
          <Route path="user/*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
