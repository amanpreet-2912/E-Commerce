import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShoppingBag, MapPin } from "lucide-react";
import { sellerApi } from "@/lib/endpoints";
import { formatDate, formatPrice, imageUrl, shortId } from "@/lib/format";
import { EmptyState, ErrorState } from "@/components/common/States";
import { StatusBadge } from "@/components/shop/OrderStatus";
import { FilterPills, ListSkeleton, PageHeader } from "@/components/dashboard/common";

const STATUSES = ["Placed", "Assigned", "Out for Delivery", "Delivered", "Cancelled"];

export default function SellerOrders() {
  const [status, setStatus] = useState("all");
  const { data: orders = [], isLoading, error, refetch } = useQuery({
    queryKey: ["seller", "orders"],
    queryFn: sellerApi.orders,
    select: (d) => d.orders,
  });

  const options = useMemo(
    () => [
      { value: "all", label: "All", count: orders.length },
      ...STATUSES.map((s) => ({ value: s, label: s, count: orders.filter((o) => o.status === s).length })),
    ],
    [orders],
  );
  const shown = status === "all" ? orders : orders.filter((o) => o.status === status);

  return (
    <>
      <PageHeader title="Orders" description="Orders that include your products" />
      <FilterPills options={options} value={status} onChange={setStatus} className="mb-5" />

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <ListSkeleton rows={4} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={status === "all" ? "No orders yet" : `No ${status.toLowerCase()} orders`}
          description="When customers buy your products, their orders will show up here."
        />
      ) : (
        <ul className="space-y-4">
          {shown.map((o) => (
            <li key={o._id} className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-extrabold">{shortId(o._id)}</span>
                  <span className="text-sm text-muted-foreground">{formatDate(o.createdAt)}</span>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <ul className="divide-y">
                {o.items.map((item, i) => (
                  <li key={i} className="flex items-center gap-3 py-3">
                    <img src={imageUrl(item.image)} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.product}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.quantity} × {formatPrice(item.price)}
                      </p>
                    </div>
                    <span className="font-bold">{formatPrice(item.total)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="size-4" />
                  {o.address?.city}, {o.address?.state}
                </span>
                <span>
                  Your total: <span className="font-display text-lg font-extrabold">{formatPrice(o.orderTotal)}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
