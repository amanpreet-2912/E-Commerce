import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { Hourglass, LogOut, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/common/Logo";
import { HOME_BY_ROLE, useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/endpoints";
import { useLogout } from "@/hooks/useShop";

/**
 * Standalone screen (no store header/search) shown to sellers and delivery
 * partners until an admin approves them.
 */
export default function PendingApproval() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useLogout();
  const [checking, setChecking] = useState(false);

  const check = async () => {
    setChecking(true);
    try {
      const d = await authApi.me();
      setUser(d.user);
    } catch {
      /* handled by interceptor */
    } finally {
      setChecking(false);
    }
  };
  useEffect(() => {
    check();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) return <Navigate to="/login" replace />;
  if (user.approvalStatus === "approved") return <Navigate to={HOME_BY_ROLE[user.role]} replace />;

  const roleName = user.role === "seller" ? "seller" : "delivery partner";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          {/* Not a link: pending accounts can't use the store yet */}
          <div className="flex items-center gap-2">
            <LogoMark />
            <span className="font-display text-2xl font-extrabold tracking-tight text-brand">Bazaaro</span>
          </div>
          <Button variant="ghost" onClick={logout}>
            <LogOut /> Log out
          </Button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg rounded-3xl border bg-card p-8 text-center shadow-xl shadow-primary/5 sm:p-10">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand text-white shadow-lg shadow-primary/30">
            <Hourglass className="size-8" />
          </span>
          <h1 className="mt-6 text-3xl font-extrabold">Your account is under review</h1>
          <p className="mt-3 text-muted-foreground">
            Thanks for joining Bazaaro as a {roleName}, {user.name.split(" ")[0]}! Our team will review your
            details shortly. We'll email <b className="text-foreground">{user.email}</b> as soon as you're approved.
          </p>
          {(user.gstin || user.vehicleNum) && (
            <p className="mt-4 inline-block rounded-xl bg-muted px-3 py-1.5 text-sm">
              {user.gstin ? `GSTIN: ${user.gstin}` : `Vehicle: ${user.vehicleNum}`}
            </p>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <Button variant="brand" onClick={check} disabled={checking}>
              <RotateCw className={checking ? "animate-spin" : ""} /> Check status
            </Button>
            <Button variant="outline" onClick={logout}>
              Log out
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
