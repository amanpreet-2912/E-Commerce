import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { IndianRupee, ShoppingBag, Clock, Package, PackagePlus, AlertTriangle } from "lucide-react";
import { sellerApi } from "@/lib/endpoints";
import { formatPrice, imageUrl } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/common/States";
import { PageHeader, StatCard, StockBadge } from "@/components/dashboard/common";
import { fillDays } from "@/components/dashboard/utils";
import TrendChart from "@/components/dashboard/TrendChart";
import { useUser } from "@/hooks/useShop";

export default function SellerDashboard() {
  const user = useUser();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["seller", "dashboard"],
    queryFn: sellerApi.dashboard,
  });

  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const chart = fillDays(data?.salesByDay, "sales");
  const monthSales = chart.reduce((s, d) => s + d.sales, 0);

  return (
    <>
      <PageHeader
        title={`Hi ${user?.name?.split(" ")[0] || "there"} 👋`}
        description="Here's how your store is doing."
        actions={
          <Button asChild variant="brand">
            <Link to="/seller/products/new">
              <PackagePlus /> Add product
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total sales" value={formatPrice(data?.totalSales)} icon={IndianRupee} loading={isLoading} />
        <StatCard label="Orders" value={data?.totalOrders} icon={ShoppingBag} tone="plum" loading={isLoading} />
        <StatCard label="To fulfil" value={data?.pendingOrders} icon={Clock} tone="saffron" loading={isLoading} />
        <StatCard label="Products" value={data?.totalProducts} icon={Package} tone="info" loading={isLoading} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">Sales, last 30 days</h2>
              <p className="text-sm text-muted-foreground">Excludes cancelled orders</p>
            </div>
            {!isLoading && <p className="font-display text-2xl font-extrabold">{formatPrice(monthSales)}</p>}
          </div>
          {isLoading ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : monthSales === 0 ? (
            <div className="grid h-64 place-items-center rounded-xl bg-muted/50 text-center text-sm text-muted-foreground">
              No sales in the last 30 days yet.
            </div>
          ) : (
            <TrendChart data={chart} dataKey="sales" />
          )}
        </section>

        <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <AlertTriangle className="size-5 text-saffron" /> Low stock
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">5 or fewer left</p>
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : data.lowStock?.length ? (
            <ul className="space-y-2">
              {data.lowStock.map((p) => (
                <li key={p._id}>
                  <Link
                    to={`/seller/products/${p._id}/edit`}
                    className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-muted"
                  >
                    <img src={imageUrl(p.images?.[0])} alt="" className="size-11 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name}</span>
                    <StockBadge stock={p.stock} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-success/10 p-4 text-sm font-medium text-success">
              All your products are well stocked.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
