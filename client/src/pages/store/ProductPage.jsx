import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BadgeCheck,
  ChevronRight,
  PackageX,
  ShoppingBag,
  Store,
  Truck,
  Wallet,
  Zap,
  MessageSquareText,
  Trash2,
} from "lucide-react";
import { catalogApi, userApi } from "@/lib/endpoints";
import { useAddToCart, useRequireShopper, useUser } from "@/hooks/useShop";
import { formatDate, imageUrl, initials } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import Price from "@/components/shop/Price";
import QuantityStepper from "@/components/shop/QuantityStepper";
import ProductCard, { WishlistButton } from "@/components/shop/ProductCard";
import { StarInput, Stars } from "@/components/shop/Rating";
import { EmptyState } from "@/components/common/States";
import Pagination from "@/components/common/Pagination";
import { cn } from "@/lib/utils";

function Gallery({ images, name }) {
  const [active, setActive] = useState(0);
  const list = images?.length ? images : [null];
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {list.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto sm:w-20 sm:flex-col">
          {list.map((img, i) => (
            <button
              key={img || i}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              className={cn(
                "size-16 shrink-0 overflow-hidden rounded-xl border-2 transition sm:size-20",
                i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <img src={imageUrl(img)} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="relative flex-1 overflow-hidden rounded-3xl border bg-muted">
        <img src={imageUrl(list[active])} alt={name} className="aspect-square w-full object-cover" />
      </div>
    </div>
  );
}

function ReviewForm({ productId, myReview, onDone }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(myReview?.rating || 0);
  const [comment, setComment] = useState(myReview?.comment || "");
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["product", productId] });
    qc.invalidateQueries({ queryKey: ["reviews", productId] });
  };
  const save = useMutation({
    mutationFn: () => userApi.saveReview(productId, { rating, comment }),
    onSuccess: (d) => {
      toast.success(d.message);
      invalidate();
      onDone?.();
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: () => userApi.deleteReview(productId),
    onSuccess: () => {
      toast.success("Review deleted");
      invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      className="rounded-2xl border bg-secondary/40 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) return toast.error("Pick a star rating");
        save.mutate();
      }}
    >
      <p className="font-bold">{myReview ? "Update your review" : "Rate this product"}</p>
      <div className="mt-2">
        <StarInput value={rating} onChange={setRating} />
      </div>
      <Textarea
        className="mt-3"
        value={comment}
        maxLength={1000}
        onChange={(e) => setComment(e.target.value)}
        placeholder="What did you like or dislike? (optional)"
      />
      <div className="mt-3 flex gap-2">
        <Button type="submit" variant="brand" disabled={save.isPending}>
          {myReview ? "Update review" : "Post review"}
        </Button>
        {myReview && (
          <Button type="button" variant="ghost" className="text-destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>
            <Trash2 /> Delete
          </Button>
        )}
      </div>
    </form>
  );
}

function Reviews({ product, breakdown, canReview, myReview }) {
  const [page, setPage] = useState(1);
  const { data } = useQuery({
    queryKey: ["reviews", product._id, page],
    queryFn: () => catalogApi.reviews(product._id, page),
  });
  const total = product.numReviews;

  return (
    <section id="reviews" className="mt-16 grid gap-10 lg:grid-cols-[320px_1fr]">
      <div>
        <h2 className="text-3xl font-extrabold">Ratings & reviews</h2>
        <div className="mt-5 flex items-center gap-4">
          <span className="font-display text-6xl font-extrabold">{total ? product.rating.toFixed(1) : "–"}</span>
          <div>
            <Stars value={product.rating} size="size-5" />
            <p className="mt-1 text-sm text-muted-foreground">
              {total} {total === 1 ? "review" : "reviews"}
            </p>
          </div>
        </div>
        <div className="mt-5 space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = breakdown[star] || 0;
            return (
              <div key={star} className="flex items-center gap-3 text-sm">
                <span className="w-6 font-semibold">{star}★</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
                </div>
                <span className="w-6 text-right text-muted-foreground">{count}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-6">
          {canReview ? (
            <ReviewForm productId={product._id} myReview={myReview} key={myReview?._id || "new"} />
          ) : (
            <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
              Only shoppers who received this product can review it.
            </p>
          )}
        </div>
      </div>

      <div>
        {data?.reviews.length ? (
          <ul className="divide-y rounded-3xl border bg-card">
            {data.reviews.map((r) => (
              <li key={r._id} className="flex gap-4 p-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">
                  {initials(r.user?.name)}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-bold">{r.user?.name || "Shopper"}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                      <BadgeCheck className="size-3.5" /> Verified buyer
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <Stars value={r.rating} size="size-3.5" />
                    <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                  </div>
                  {r.comment && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{r.comment}</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={MessageSquareText} title="No reviews yet" description="Be the first to share your thoughts after your order arrives." />
        )}
        <Pagination className="mt-6" page={page} pages={data?.pages} onChange={setPage} />
      </div>
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <Skeleton className="aspect-square rounded-3xl" />
      <div className="space-y-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  );
}

export default function ProductPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const user = useUser();
  const requireShopper = useRequireShopper();
  const addToCart = useAddToCart();
  const [qty, setQty] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ["product", productId, user?.id],
    queryFn: () => catalogApi.product(productId),
  });

  if (isLoading) return <ProductSkeleton />;
  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={PackageX}
          title="Product not found"
          description="It may have been removed by the seller."
          action={
            <Button variant="brand" asChild>
              <Link to="/products">Browse products</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const { product, related, ratingBreakdown, canReview, myReview } = data;
  const outOfStock = product.stock === 0;
  const canShop = !user || user.role === "user";
  const maxQty = Math.min(product.stock, 20);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="size-4" />
        <Link to={`/products?category=${product.categoryId?._id}`} className="hover:text-foreground">
          {product.category}
        </Link>
        {product.subcategory && (
          <>
            <ChevronRight className="size-4" />
            <Link
              to={`/products?category=${product.categoryId?._id}&subcategory=${product.subcategoryId}`}
              className="hover:text-foreground"
            >
              {product.subcategory}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <Gallery images={product.images} name={product.name} />

        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-primary">{product.subcategory || product.category}</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{product.name}</h1>

          <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm">
            <Stars value={product.rating} />
            <span className="font-semibold text-muted-foreground hover:text-foreground">
              {product.numReviews
                ? `${product.rating.toFixed(1)} · ${product.numReviews} ${product.numReviews === 1 ? "review" : "reviews"}`
                : "No reviews yet"}
            </span>
          </a>

          <div className="mt-6 rounded-3xl border bg-card p-5 sm:p-6">
            <Price price={product.price} mrp={product.mrp} size="lg" />
            <p className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes</p>

            <p
              className={cn(
                "mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold",
                outOfStock
                  ? "bg-destructive/10 text-destructive"
                  : product.stock <= 5
                    ? "bg-warning/15 text-accent-foreground"
                    : "bg-success/10 text-success",
              )}
            >
              <span className="size-2 rounded-full bg-current" />
              {outOfStock ? "Out of stock" : product.stock <= 5 ? `Hurry, only ${product.stock} left!` : "In stock"}
            </p>

            {canShop && !outOfStock && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <QuantityStepper value={qty} onChange={setQty} max={maxQty} />
                <Button
                  size="lg"
                  variant="secondary"
                  className="flex-1"
                  disabled={addToCart.isPending}
                  onClick={() => requireShopper("Log in to add items to your cart") && addToCart.mutate({ productId, quantity: qty })}
                >
                  <ShoppingBag /> Add to cart
                </Button>
                <Button
                  size="lg"
                  variant="brand"
                  className="flex-1"
                  onClick={() => requireShopper("Log in to buy") && navigate(`/checkout?buy=${productId}&qty=${qty}`)}
                >
                  <Zap /> Buy now
                </Button>
                <WishlistButton productId={productId} className="size-11 border bg-card shadow-none" />
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-semibold">
            <div className="rounded-2xl bg-muted p-3">
              <Wallet className="mx-auto mb-1 size-5 text-primary" /> Cash on delivery
            </div>
            <div className="rounded-2xl bg-muted p-3">
              <Truck className="mx-auto mb-1 size-5 text-primary" /> Live tracking
            </div>
            <div className="rounded-2xl bg-muted p-3">
              <BadgeCheck className="mx-auto mb-1 size-5 text-primary" /> Verified seller
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-2xl border p-4">
            <span className="grid size-11 place-items-center rounded-xl bg-plum text-white">
              <Store className="size-5" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Sold by</p>
              <p className="font-bold">{product.seller?.name || "Bazaaro seller"}</p>
            </div>
          </div>

          {product.description && (
            <div className="mt-8">
              <h2 className="text-xl font-bold">About this product</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">{product.description}</p>
            </div>
          )}
        </div>
      </div>

      <Reviews product={product} breakdown={ratingBreakdown} canReview={canReview} myReview={myReview} />

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-3xl font-extrabold">You may also like</h2>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-0 lg:grid-cols-4">
            {related.slice(0, 8).map((p) => (
              <div key={p._id} className="w-44 shrink-0 sm:w-auto">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
