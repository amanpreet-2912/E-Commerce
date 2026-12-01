import { Link, useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { userApi } from "@/lib/endpoints";
import { useCart } from "@/hooks/useShop";
import { formatPrice, imageUrl } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import Price from "@/components/shop/Price";
import QuantityStepper from "@/components/shop/QuantityStepper";
import { EmptyState, ErrorState } from "@/components/common/States";
import OrderSummary from "@/components/shop/OrderSummary";
import { cartTotals } from "@/lib/cart";

export default function CartPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: cart, isLoading, error, refetch } = useCart();

  const onCart = (d) => qc.setQueryData(["cart"], { cart: d.cart });
  const update = useMutation({
    mutationFn: ({ productId, quantity }) => userApi.updateCart(productId, quantity),
    onSuccess: onCart,
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (productId) => userApi.removeFromCart(productId),
    onSuccess: (d) => {
      onCart(d);
      toast.success("Removed from cart");
    },
    onError: (e) => toast.error(e.message),
  });
  const saveForLater = useMutation({
    mutationFn: async (productId) => {
      // Toggle would un-save an item that's already in the wishlist
      const { ids } = await userApi.wishlistIds();
      if (!ids.includes(productId)) await userApi.toggleWishlist(productId);
      return userApi.removeFromCart(productId);
    },
    onSuccess: (d) => {
      onCart(d);
      qc.invalidateQueries({ queryKey: ["wishlist-ids"] });
      toast.success("Moved to wishlist");
    },
    onError: (e) => toast.error(e.message),
  });

  const items = cart?.cartItems || [];
  const totals = cartTotals(items);
  const unavailable = items.some((i) => i.quantity > i.product.stock);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-extrabold">Your cart</h1>
      {error ? (
        <ErrorState className="mt-8" error={error} onRetry={refetch} />
      ) : isLoading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-32 rounded-3xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Looks like you haven't added anything yet. Let's fix that!"
          action={
            <Button variant="brand" size="lg" asChild>
              <Link to="/products">Start shopping</Link>
            </Button>
          }
        />
      ) : (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
          <ul className="space-y-4">
            {items.map(({ product, quantity }) => {
              const short = quantity > product.stock;
              return (
                <li key={product._id} className="flex gap-4 rounded-3xl border bg-card p-4">
                  <Link to={`/product/${product._id}`} className="shrink-0">
                    <img
                      src={imageUrl(product.images?.[0])}
                      alt={product.name}
                      className="size-24 rounded-2xl object-cover sm:size-32"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link to={`/product/${product._id}`} className="line-clamp-2 font-semibold hover:text-primary">
                      {product.name}
                    </Link>
                    <Price price={product.price} mrp={product.mrp} size="sm" className="mt-1" />
                    {short && (
                      <p className="mt-1 text-sm font-semibold text-destructive">
                        {product.stock === 0 ? "Out of stock. Remove it to continue." : `Only ${product.stock} left. Lower the quantity.`}
                      </p>
                    )}
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                      <QuantityStepper
                        size="sm"
                        value={quantity}
                        max={Math.max(1, Math.min(product.stock, 20))}
                        disabled={update.isPending}
                        onChange={(q) => update.mutate({ productId: product._id, quantity: q })}
                      />
                      <Button variant="ghost" size="sm" disabled={saveForLater.isPending} onClick={() => saveForLater.mutate(product._id)}>
                        Save for later
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(product._id)}
                      >
                        <Trash2 /> Remove
                      </Button>
                    </div>
                  </div>
                  <p className="hidden font-display text-lg font-extrabold sm:block">
                    {formatPrice(product.price * quantity)}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="lg:sticky lg:top-40">
            <OrderSummary {...totals}>
              <Button
                variant="brand"
                size="xl"
                className="mt-5 w-full"
                disabled={unavailable}
                onClick={() => navigate("/checkout")}
              >
                Checkout <ArrowRight />
              </Button>
            </OrderSummary>
          </div>
        </div>
      )}
    </div>
  );
}
