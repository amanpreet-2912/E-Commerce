// Shared storefront data hooks (cart, wishlist, categories, auth helpers).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { authApi, catalogApi, userApi } from "@/lib/endpoints";
import { useAuthStore } from "@/store/authStore";

export const useUser = () => useAuthStore((s) => s.user);
export const useIsShopper = () => useAuthStore((s) => s.user?.role === "user");

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: catalogApi.categories,
    select: (d) => d.categories,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCart() {
  const isShopper = useIsShopper();
  return useQuery({
    queryKey: ["cart"],
    queryFn: userApi.cart,
    select: (d) => d.cart,
    enabled: isShopper,
  });
}

export function useCartCount() {
  const { data } = useCart();
  return data?.cartItems?.reduce((n, i) => n + i.quantity, 0) || 0;
}

/** Sends guests to login (and back here afterwards). Returns true if allowed. */
export function useRequireShopper() {
  const user = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  return (message = "Log in to continue") => {
    if (user?.role === "user") return true;
    if (user) {
      toast.error("Switch to a shopper account to buy products");
      return false;
    }
    toast(message);
    navigate("/login", { state: { from: location.pathname + location.search } });
    return false;
  };
}

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, quantity = 1 }) => userApi.addToCart(productId, quantity),
    onSuccess: (data) => {
      qc.setQueryData(["cart"], { cart: data.cart });
      toast.success("Added to cart");
    },
    onError: (e) => toast.error(e.message),
  });
}

export function useWishlistIds() {
  const isShopper = useIsShopper();
  return useQuery({
    queryKey: ["wishlist-ids"],
    queryFn: userApi.wishlistIds,
    select: (d) => new Set(d.ids),
    enabled: isShopper,
  });
}

export function useToggleWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (productId) => userApi.toggleWishlist(productId),
    onMutate: async (productId) => {
      await qc.cancelQueries({ queryKey: ["wishlist-ids"] });
      const prev = qc.getQueryData(["wishlist-ids"]);
      qc.setQueryData(["wishlist-ids"], (old) => {
        const ids = new Set(old?.ids || []);
        ids.has(productId) ? ids.delete(productId) : ids.add(productId);
        return { ids: [...ids] };
      });
      return { prev };
    },
    onError: (e, _id, ctx) => {
      qc.setQueryData(["wishlist-ids"], ctx?.prev);
      toast.error(e.message);
    },
    onSuccess: (d) => toast.success(d.message),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["wishlist-ids"] });
      qc.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const clearUser = useAuthStore((s) => s.clearUser);
  const navigate = useNavigate();
  return async () => {
    try {
      await authApi.logout();
    } catch {
      /* already logged out */
    }
    clearUser();
    qc.clear();
    navigate("/");
    toast.success("Logged out");
  };
}
