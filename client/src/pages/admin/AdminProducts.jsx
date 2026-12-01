import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Package } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/endpoints";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, ErrorState } from "@/components/common/States";
import Pagination from "@/components/common/Pagination";
import { PageHeader, SearchInput } from "@/components/dashboard/common";
import { useDebounced } from "@/components/dashboard/utils";
import ProductTable from "@/components/dashboard/ProductTable";

const LIMIT = 12;

export default function AdminProducts() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());

  const categories = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: adminApi.categories,
    select: (d) => d.categories,
  });

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["admin", "products", { q, category, page }],
    queryFn: () =>
      adminApi.products({ q: q || undefined, category: category === "all" ? undefined : category, page, limit: LIMIT }),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (p) => adminApi.deleteProduct(p._id),
    onSuccess: () => {
      toast.success("Product removed");
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const products = data?.products || [];
  const filtered = q || category !== "all";

  return (
    <>
      <PageHeader title="Products" description={data ? `${data.total} products across all sellers` : "All products on Bazaaro"} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search products"
        />
        <Select
          value={category}
          onValueChange={(v) => {
            setCategory(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-10 w-full rounded-xl bg-card sm:w-56" aria-label="Filter by category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.data?.map((c) => (
              <SelectItem key={c._id} value={c._id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !isLoading && products.length === 0 ? (
        <EmptyState
          icon={Package}
          title={filtered ? "No matching products" : "No products yet"}
          description={filtered ? "Try a different search or category." : "Products appear here once sellers add them."}
        />
      ) : (
        <div className={isFetching && !isLoading ? "opacity-60 transition" : "transition"}>
          <ProductTable
            products={products}
            loading={isLoading}
            showSeller
            onDelete={(p) => remove.mutate(p)}
            deleteDescription="This permanently removes the product and its reviews from the store. The seller won't be notified."
          />
        </div>
      )}
      <Pagination className="mt-6" page={page} pages={data?.pages} onChange={setPage} />
    </>
  );
}
