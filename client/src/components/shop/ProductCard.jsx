import { Link } from "react-router";
import { Heart, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { discountPercent, imageUrl } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RatingPill } from "./Rating";
import Price from "./Price";
import {
  useAddToCart,
  useRequireShopper,
  useToggleWishlist,
  useUser,
  useWishlistIds,
} from "@/hooks/useShop";

export function WishlistButton({ productId, className }) {
  const user = useUser();
  const { data: ids } = useWishlistIds();
  const toggle = useToggleWishlist();
  const requireShopper = useRequireShopper();
  const active = ids?.has(productId);
  if (user && user.role !== "user") return null;
  return (
    <button
      type="button"
      aria-label={active ? "Remove from wishlist" : "Save to wishlist"}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (requireShopper("Log in to save items")) toggle.mutate(productId);
      }}
      className={cn(
        "grid size-9 place-items-center rounded-full bg-white/90 shadow-md backdrop-blur transition hover:scale-110",
        className,
      )}
    >
      <Heart
        className={cn("size-[18px] transition", active ? "fill-primary text-primary" : "text-plum")}
      />
    </button>
  );
}

export default function ProductCard({ product, className }) {
  const addToCart = useAddToCart();
  const requireShopper = useRequireShopper();
  const user = useUser();
  const off = discountPercent(product.price, product.mrp);
  const outOfStock = product.stock === 0;
  const canShop = !user || user.role === "user";

  return (
    <Link
      to={`/product/${product._id}`}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-card transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10",
        className,
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={imageUrl(product.images?.[0])}
          alt={product.name}
          loading="lazy"
          className={cn(
            "size-full object-cover transition duration-500 group-hover:scale-105",
            outOfStock && "opacity-50 grayscale",
          )}
        />
        {off > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-2.5 py-1 text-xs font-extrabold text-white shadow">
            {off}% OFF
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-x-3 bottom-3 rounded-lg bg-plum/90 py-1.5 text-center text-xs font-bold uppercase tracking-wide text-white">
            Out of stock
          </span>
        )}
        <WishlistButton productId={product._id} className="absolute right-3 top-3" />
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="line-clamp-2 min-h-10 font-sans text-sm font-semibold leading-5 tracking-normal">
          {product.name}
        </h3>
        <RatingPill rating={product.rating} count={product.numReviews} />
        <Price price={product.price} mrp={product.mrp} size="sm" className="mt-auto" />
        {canShop && !outOfStock && (
          <Button
            size="sm"
            variant="secondary"
            className="mt-1 w-full lg:opacity-0 lg:transition lg:group-hover:opacity-100 group-focus-within:opacity-100"
            disabled={addToCart.isPending}
            onClick={(e) => {
              e.preventDefault();
              if (requireShopper("Log in to add items to your cart"))
                addToCart.mutate({ productId: product._id });
            }}
          >
            <ShoppingBag /> Add to cart
          </Button>
        )}
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <Skeleton className="aspect-square rounded-none" />
      <div className="space-y-2 p-3.5">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
      </div>
    </div>
  );
}

export function ProductGrid({ products, loading, count = 8, className }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4", className)}>
      {loading
        ? Array.from({ length: count }, (_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p) => <ProductCard key={p._id} product={p} />)}
    </div>
  );
}
