import { create } from "zustand";
import { persist } from "zustand/middleware";

export const HOME_BY_ROLE = {
  user: "/",
  seller: "/seller",
  admin: "/admin",
  transporter: "/transporter",
};

/** Where a logged-in user should land (optionally back where they came from). */
export function homeFor(user, from) {
  if (user.approvalStatus && user.approvalStatus !== "approved") return "/pending-approval";
  if (user.role === "user" && from && !from.startsWith("/login")) return from;
  return HOME_BY_ROLE[user.role] || "/";
}

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      // Email waiting for OTP verification (signup / unverified login)
      pendingEmail: null,
      setUser: (user) => set({ user }),
      clearUser: () => set({ user: null }),
      setPendingEmail: (email) => set({ pendingEmail: email }),
    }),
    { name: "bazaaro-auth", partialize: (s) => ({ user: s.user, pendingEmail: s.pendingEmail }) },
  ),
);
