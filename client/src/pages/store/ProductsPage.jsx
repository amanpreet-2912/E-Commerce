import { useState } from "react";
import { useSearchParams } from "react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SlidersHorizontal, X, SearchX } from "lucide-react";
import { catalogApi } from "@/lib/endpoints";
import { useCategories } from "@/hooks/useShop";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ProductGrid } from "@/components/shop/ProductCard";
import Pagination from "@/components/common/Pagination";
import { EmptyState, ErrorState } from "@/components/common/States";
import { cn } from "@/lib/utils";

const SORTS = [
  ["newest", "Newest first"],
  ["popular", "Bestselling"],
  ["rating", "Top rated"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
];

const PRICE_PRESETS = [
  [null, 499, "Under ₹499"],
  [500, 999, "₹500 – ₹999"],
  [1000, 4999, "₹1,000 – ₹4,999"],
  [5000, null, "₹5,000 & above"],
];

function Filters({ params, update }) {
  const { data: categories } = useCategories();
  const category = params.get("category");
  const subcategory = params.get("subcategory");
  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 font-sans text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Category
        </h3>
        <div className="space-y-0.5">
          <button
            onClick={() => update({ category: null, subcategory: null })}
            className={cn(
              "w-full rounded-lg px-3 py-2 text-left text-sm font-semibold transition hover:bg-muted",
              !category && "bg-secondary text-secondary-foreground",
            )}
          >
            All categories
          </button>
          {categories?.map((c) => (
            <div key={c._id}>
              <button
                onClick={() => update({ category: c._id, subcategory: null })}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold transition hover:bg-muted",
                  category === c._id && !subcategory && "bg-secondary text-secondary-foreground",
                )}
              >
                {c.name}
                <span className="text-xs font-medium text-muted-foreground">{c.productCount}</span>
              </button>
              {category === c._id && c.subcategories.length > 0 && (
                <div className="ml-3 mt-0.5 space-y-0.5 border-l-2 border-primary/20 pl-2">
                  {c.subcategories.map((s) => (
                    <button
                      key={s._id}
                      onClick={() => update({ subcategory: s._id })}
                      className={cn(
                        "w-full rounded-lg px-3 py-1.5 text-left text-sm transition hover:bg-muted",
                        subcategory === s._id && "bg-secondary font-semibold text-secondary-foreground",
                      )}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 font-sans text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Price
        </h3>
        <div className="flex flex-wrap gap-2">
          {PRICE_PRESETS.map(([lo, hi, label]) => {
            const active =
              (params.get("minPrice") || null) === (lo?.toString() ?? null) &&
              (params.get("maxPrice") || null) === (hi?.toString() ?? null);
            return (
              <button
                key={label}
                onClick={() =>
                  update(active ? { minPrice: null, maxPrice: null } : { minPrice: lo, maxPrice: hi })
                }
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:border-primary/50",
                  active && "border-primary bg-primary text-primary-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        {/* Keyed so the inputs reset when the URL's price range changes */}
        <form
          key={`${params.get("minPrice")}-${params.get("maxPrice")}`}
          className="mt-3 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            update({ minPrice: f.get("min") || null, maxPrice: f.get("max") || null });
          }}
        >
          <Input name="min" type="number" min="0" placeholder="Min" defaultValue={params.get("minPrice") || ""} aria-label="Minimum price" />
          <span className="text-muted-foreground">–</span>
          <Input name="max" type="number" min="0" placeholder="Max" defaultValue={params.get("maxPrice") || ""} aria-label="Maximum price" />
          <Button type="submit" variant="secondary" size="sm" className="h-10">
            Go
          </Button>
        </form>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-semibold">
        <Checkbox
          checked={params.get("inStock") === "true"}
          onCheckedChange={(v) => update({ inStock: v ? "true" : null })}
        />
        Hide out-of-stock items
      </label>
    </div>
  );
}

export default function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);
  const { data: categories } = useCategories();

  const query = Object.fromEntries(
    ["q", "category", "subcategory", "minPrice", "maxPrice", "inStock", "sort", "page"]
      .map((k) => [k, params.get(k)])
      .filter(([, v]) => v),
  );
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["products", query],
    queryFn: () => catalogApi.products({ limit: 12, ...query }),
    placeholderData: keepPreviousData,
  });

  const update = (changes, keepPage = false) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v == null || v === "" ? next.delete(k) : next.set(k, v)));
    if (!keepPage) next.delete("page");
    setParams(next);
    setSheetOpen(false);
  };

  const cat = categories?.find((c) => c._id === query.category);
  const sub = cat?.subcategories.find((s) => s._id === query.subcategory);
  const title = query.q ? `Results for “${query.q}”` : sub?.name || cat?.name || "All products";

  const chips = [
    query.q && ["q", `“${query.q}”`],
    cat && ["category", cat.name],
    sub && ["subcategory", sub.name],
    query.minPrice && ["minPrice", `From ${formatPrice(query.minPrice)}`],
    query.maxPrice && ["maxPrice", `Up to ${formatPrice(query.maxPrice)}`],
    query.inStock && ["inStock", "In stock"],
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data ? `${data.total} ${data.total === 1 ? "product" : "products"}` : "Loading…"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden">
                <SlidersHorizontal /> Filters {chips.length > 0 && `(${chips.length})`}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <div className="px-4 pb-8">
                <Filters params={params} update={update} />
              </div>
            </SheetContent>
          </Sheet>
          <Select value={query.sort || "newest"} onValueChange={(v) => update({ sort: v === "newest" ? null : v })}>
            <SelectTrigger className="h-10 w-48 rounded-xl" aria-label="Sort products">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map(([v, label]) => (
                <SelectItem key={v} value={v}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {chips.map(([key, label]) => (
            <button
              key={key}
              onClick={() => update(key === "category" ? { category: null, subcategory: null } : { [key]: null })}
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-semibold text-secondary-foreground transition hover:bg-secondary/70"
            >
              {label} <X className="size-3.5" />
            </button>
          ))}
          <button onClick={() => setParams(query.sort ? { sort: query.sort } : {})} className="text-sm font-semibold text-primary hover:underline">
            Clear all
          </button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-40">
            <Filters params={params} update={update} />
          </div>
        </aside>

        <div className={cn("transition-opacity", isFetching && !isLoading && "opacity-60")}>
          {error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : !isLoading && data?.products.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No products found"
              description="Try a different search, or remove some filters."
              action={
                <Button variant="brand" onClick={() => setParams({})}>
                  Browse all products
                </Button>
              }
            />
          ) : (
            <ProductGrid products={data?.products || []} loading={isLoading} count={12} className="xl:grid-cols-3" />
          )}
          <Pagination
            className="mt-10"
            page={data?.page || 1}
            pages={data?.pages}
            onChange={(p) => {
              update({ page: p === 1 ? null : p }, true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </div>
    </div>
  );
}
