import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Package } from "lucide-react";
import { userApi } from "@/lib/endpoints";
import { formatDate, formatPrice, imageUrl, shortId } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/shop/OrderStatus";
import { EmptyState, ErrorState } from "@/components/common/States";
import { cn } from "@/lib/utils";

const TABS = [
  ["all", "All"],
  ["active", "In progress"],
  ["Delivered", "Delivered"],
  ["Cancelled", "Cancelled"],
];
const ACTIVE = ["Placed", "Assigned", "Out for Delivery"];

export default function OrdersPage() {
  const [tab, setTab] = useState("all");
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["orders"], queryFn: userApi.orders });
  const orders = (data?.orders || []).filter((o) =>
    tab === "all" ? true : tab === "active" ? ACTIVE.includes(o.status) : o.status === tab,
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-extrabold">My orders</h1>
      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition",
              tab === key ? "border-plum bg-plum text-white" : "hover:bg-muted",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-36 rounded-3xl" />)
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title={tab === "all" ? "No orders yet" : "Nothing here"}
            description={tab === "all" ? "When you place an order, you can track it here." : "No orders match this filter."}
            action={
              tab === "all" && (
                <Button variant="brand" asChild>
                  <Link to="/products">Start shopping</Link>
                </Button>
              )
            }
          />
        ) : (
          orders.map((order) => (
            <Link
              key={order._id}
              to={`/orders/${order._id}`}
              className="group block rounded-3xl border bg-card p-5 transition hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">Order {shortId(order._id)}</p>
                  <p className="text-sm text-muted-foreground">Placed on {formatDate(order.createdAt)}</p>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex -space-x-3">
                  {order.orderItems.slice(0, 4).map((item, i) => (
                    <img
                      key={i}
                      src={imageUrl(item.product?.images?.[0] || item.image)}
                      alt=""
                      className="size-14 rounded-xl border-2 border-card object-cover"
                    />
                  ))}
                </div>
                <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                  {order.orderItems.map((i) => i.product?.name || i.name || "Removed product").join(", ")}
                </p>
                <p className="font-display text-lg font-extrabold">{formatPrice(order.totalAmount)}</p>
                <ChevronRight className="size-5 text-muted-foreground transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
