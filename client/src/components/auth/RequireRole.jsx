import { Navigate, Outlet, useLocation } from "react-router";
import { useAuthStore } from "@/store/authStore";

/** Gate for a group of routes. Approval-gated roles see a waiting screen. */
export default function RequireRole({ role }) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (user.role !== role) return <Navigate to="/unauthorized" replace />;
  if (user.approvalStatus && user.approvalStatus !== "approved") return <Navigate to="/pending-approval" replace />;
  return <Outlet />;
}
