import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { userApi } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/shop/ProductCard";
import { EmptyState, ErrorState } from "@/components/common/States";

export default function WishlistPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["wishlist"],
    queryFn: userApi.wishlist,
    select: (d) => d.wishlist,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-extrabold">Wishlist</h1>
      <p className="mt-1 text-muted-foreground">{data ? `${data.length} saved ${data.length === 1 ? "item" : "items"}` : " "}</p>
      <div className="mt-8">
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !isLoading && data.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Nothing saved yet"
            description="Tap the heart on any product to save it for later."
            action={
              <Button variant="brand" asChild>
                <Link to="/products">Discover products</Link>
              </Button>
            }
          />
        ) : (
          <ProductGrid products={data || []} loading={isLoading} />
        )}
      </div>
    </div>
  );
}
