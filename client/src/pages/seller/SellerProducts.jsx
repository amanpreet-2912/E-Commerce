import { useState } from "react";
import { Link } from "react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, PackagePlus } from "lucide-react";
import { toast } from "sonner";
import { sellerApi } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/common/States";
import Pagination from "@/components/common/Pagination";
import { PageHeader, SearchInput } from "@/components/dashboard/common";
import { useDebounced } from "@/components/dashboard/utils";
import ProductTable from "@/components/dashboard/ProductTable";

const LIMIT = 10;

export default function SellerProducts() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["seller", "products", { q, page }],
    queryFn: () => sellerApi.products({ q: q || undefined, page, limit: LIMIT }),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (p) => sellerApi.deleteProduct(p._id),
    onSuccess: () => {
      toast.success("Product deleted");
      qc.invalidateQueries({ queryKey: ["seller"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const products = data?.products || [];

  return (
    <>
      <PageHeader
        title="Products"
        description={data ? `${data.total} product${data.total === 1 ? "" : "s"} in your store` : "Manage your catalogue"}
        actions={
          <Button asChild variant="brand">
            <Link to="/seller/products/new">
              <PackagePlus /> Add product
            </Link>
          </Button>
        }
      />
      <div className="mb-4">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search your products"
        />
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !isLoading && products.length === 0 ? (
        <EmptyState
          icon={Package}
          title={q ? "No matching products" : "No products yet"}
          description={q ? "Try a different search." : "Add your first product and start selling on Bazaaro."}
          action={
            !q && (
              <Button asChild variant="brand">
                <Link to="/seller/products/new">
                  <PackagePlus /> Add product
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <div className={isFetching && !isLoading ? "opacity-60 transition" : "transition"}>
          <ProductTable
            products={products}
            loading={isLoading}
            editTo={(p) => `/seller/products/${p._id}/edit`}
            onDelete={(p) => remove.mutate(p)}
          />
        </div>
      )}
      <Pagination className="mt-6" page={page} pages={data?.pages} onChange={setPage} />
    </>
  );
}
