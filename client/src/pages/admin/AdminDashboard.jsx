import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { IndianRupee, ShoppingBag, Users, Package, ShieldCheck, ArrowRight } from "lucide-react";
import { adminApi } from "@/lib/endpoints";
import { formatDate, formatPrice, shortId } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/common/States";
import { StatusBadge } from "@/components/shop/OrderStatus";
import { PageHeader, StatCard } from "@/components/dashboard/common";
import { fillDays } from "@/components/dashboard/utils";
import TrendChart from "@/components/dashboard/TrendChart";

const STATUS_ORDER = [
  ["Placed", "bg-info"],
  ["Assigned", "bg-chart-5"],
  ["Out for Delivery", "bg-warning"],
  ["Delivered", "bg-success"],
  ["Cancelled", "bg-destructive"],
];

export default function AdminDashboard() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin", "stats"], queryFn: adminApi.stats });
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const chart = fillDays(data?.revenueByDay, "revenue");
  const monthRevenue = chart.reduce((s, d) => s + d.revenue, 0);
  const byStatus = data?.ordersByStatus || {};
  const statusTotal = Object.values(byStatus).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader title="Marketplace overview" description="Everything happening on Bazaaro at a glance." />

      {data?.pendingRequests > 0 && (
        <Link
          to="/admin/requests"
          className="mb-5 flex items-center gap-3 rounded-2xl bg-brand p-4 text-white shadow-lg shadow-primary/25 transition hover:brightness-110"
        >
          <ShieldCheck className="size-6 shrink-0" />
          <p className="flex-1 font-semibold">
            {data.pendingRequests} account{data.pendingRequests > 1 ? "s" : ""} waiting for approval
          </p>
          <ArrowRight className="size-5" />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Revenue" value={formatPrice(data?.totalRevenue)} icon={IndianRupee} loading={isLoading} hint="All non-cancelled orders" />
        <StatCard label="Orders" value={data?.totalOrders} icon={ShoppingBag} tone="plum" loading={isLoading} />
        <StatCard label="Users" value={data?.totalUsers} icon={Users} tone="info" loading={isLoading} />
        <StatCard label="Products" value={data?.totalProducts} icon={Package} tone="saffron" loading={isLoading} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">Revenue, last 30 days</h2>
              <p className="text-sm text-muted-foreground">Gross order value</p>
            </div>
            {!isLoading && <p className="font-display text-2xl font-extrabold">{formatPrice(monthRevenue)}</p>}
          </div>
          {isLoading ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : monthRevenue === 0 ? (
            <div className="grid h-64 place-items-center rounded-xl bg-muted/50 text-sm text-muted-foreground">
              No orders in the last 30 days yet.
            </div>
          ) : (
            <TrendChart data={chart} dataKey="revenue" />
          )}
        </section>

        <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
          <h2 className="mb-4 text-lg font-bold">Orders by status</h2>
          {isLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : statusTotal === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <>
              <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-muted">
                {STATUS_ORDER.map(([s, color]) =>
                  byStatus[s] ? (
                    <span key={s} className={color} style={{ width: `${(byStatus[s] / statusTotal) * 100}%` }} title={s} />
                  ) : null,
                )}
              </div>
              <ul className="space-y-3">
                {STATUS_ORDER.map(([s, color]) => (
                  <li key={s} className="flex items-center gap-3 text-sm">
                    <span className={`size-3 rounded-full ${color}`} />
                    <span className="flex-1">{s}</span>
                    <span className="font-bold tabular-nums">{byStatus[s] || 0}</span>
                    <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                      {Math.round(((byStatus[s] || 0) / statusTotal) * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Recent orders</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/admin/orders">
              View all <ArrowRight />
            </Link>
          </Button>
        </div>
        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : data.recentOrders?.length ? (
          <ul className="divide-y">
            {data.recentOrders.map((o) => (
              <li key={o._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="font-display font-extrabold">{shortId(o._id)}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{o.user?.name || "Deleted user"}</span>
                <span className="text-xs text-muted-foreground">{formatDate(o.createdAt)}</span>
                <StatusBadge status={o.status} />
                <span className="w-24 text-right font-bold">{formatPrice(o.totalAmount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        )}
      </section>
    </>
  );
}
