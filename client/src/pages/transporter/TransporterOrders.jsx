import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Truck, MapPin, Phone, PackageCheck, Navigation, IndianRupee, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { transporterApi } from "@/lib/endpoints";
import { formatDate, formatPrice, shortId } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/common/States";
import { StatusBadge } from "@/components/shop/OrderStatus";
import { ConfirmDialog, FilterPills, ListSkeleton, PageHeader, StatCard } from "@/components/dashboard/common";

const TABS = {
  active: { label: "To deliver", match: (s) => s === "Assigned" || s === "Out for Delivery" },
  done: { label: "Completed", match: (s) => s === "Delivered" },
  cancelled: { label: "Cancelled", match: (s) => s === "Cancelled" },
};

const NEXT = {
  Assigned: { status: "Out for Delivery", label: "Start delivery", icon: Navigation },
  "Out for Delivery": { status: "Delivered", label: "Mark delivered", icon: PackageCheck },
};

function DeliveryCard({ order }) {
  const qc = useQueryClient();
  const next = NEXT[order.status];
  const advance = useMutation({
    mutationFn: () => transporterApi.updateStatus(order._id, next.status),
    onSuccess: (d) => {
      toast.success(d.message || "Status updated");
      qc.invalidateQueries({ queryKey: ["transporter"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const a = order.address;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${a.addressLine}, ${a.city}, ${a.state} ${a.pincode}`,
  )}`;
  const collectCash = order.paymentMethod !== "Online" && order.status !== "Delivered" && order.status !== "Cancelled";

  const actionButton = (onClick) => next && (
    <Button onClick={onClick} variant={next.status === "Delivered" ? "brand" : "dark"} size="lg" className="w-full sm:w-auto" disabled={advance.isPending}>
      {advance.isPending ? <Loader2 className="animate-spin" /> : <next.icon />} {next.label}
    </Button>
  );

  return (
    <li className="flex flex-col rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="font-display text-lg font-extrabold">{shortId(order._id)}</p>
          <p className="text-xs text-muted-foreground">Ordered {formatDate(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="rounded-xl bg-muted/60 p-3 text-sm">
        <p className="font-bold">{a.fullname}</p>
        <p className="mt-1 flex gap-1.5 text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0" />
          <span>
            {a.addressLine}, {a.city}, {a.state} – {a.pincode}
          </span>
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <a href={`tel:${a.phone}`}>
              <Phone /> {a.phone}
            </a>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href={mapsUrl} target="_blank" rel="noreferrer">
              <Navigation /> Directions
            </a>
          </Button>
        </div>
      </div>

      <ul className="my-3 space-y-1 text-sm">
        {order.orderItems.map((i, idx) => (
          <li key={idx} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {i.product?.name || i.name || "Item"} <span className="text-muted-foreground">× {i.quantity}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
        {collectCash ? (
          <p className="inline-flex items-center gap-1.5 rounded-lg bg-warning/15 px-3 py-1.5 text-sm font-bold text-accent-foreground">
            <IndianRupee className="size-4" /> COD: collect {formatPrice(order.totalAmount)}
          </p>
        ) : (
          <p className="text-sm">
            Total <span className="font-bold">{formatPrice(order.totalAmount)}</span>
            {order.paymentMethod === "Online" && <span className="text-muted-foreground"> · prepaid</span>}
          </p>
        )}
        {next &&
          (next.status === "Delivered" ? (
            <ConfirmDialog
              title="Mark as delivered?"
              description={collectCash ? `Confirm you handed over the package and collected ${formatPrice(order.totalAmount)}.` : "Confirm you handed over the package."}
              confirmLabel="Yes, delivered"
              destructive={false}
              onConfirm={() => advance.mutate()}
              trigger={actionButton()}
            />
          ) : (
            actionButton(() => advance.mutate())
          ))}
      </div>
    </li>
  );
}

export default function TransporterOrders() {
  const [tab, setTab] = useState("active");
  const { data: orders = [], isLoading, error, refetch } = useQuery({
    queryKey: ["transporter", "orders"],
    queryFn: transporterApi.orders,
    select: (d) => d.orders,
  });

  const options = useMemo(
    () => Object.entries(TABS).map(([value, t]) => ({ value, label: t.label, count: orders.filter((o) => t.match(o.status)).length })),
    [orders],
  );
  const shown = orders.filter((o) => TABS[tab].match(o.status));
  const outNow = orders.filter((o) => o.status === "Out for Delivery").length;
  const deliveredCount = orders.filter((o) => o.status === "Delivered").length;
  const cashDue = orders
    .filter((o) => o.paymentMethod !== "Online" && TABS.active.match(o.status))
    .reduce((s, o) => s + o.totalAmount, 0);

  return (
    <>
      <PageHeader title="Your deliveries" description="Orders assigned to you by Bazaaro." />
      <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="On the road" value={outNow} icon={Truck} loading={isLoading} />
        <StatCard label="Delivered" value={deliveredCount} icon={PackageCheck} tone="success" loading={isLoading} />
        <StatCard label="Cash to collect" value={formatPrice(cashDue)} icon={IndianRupee} tone="saffron" loading={isLoading} />
      </div>
      <FilterPills options={options} value={tab} onChange={setTab} className="mb-5" />

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <ListSkeleton rows={3} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={Truck}
          title={tab === "active" ? "No deliveries right now" : "Nothing here yet"}
          description={tab === "active" ? "New orders show up here as soon as the admin assigns them to you." : undefined}
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {shown.map((o) => (
            <DeliveryCard key={o._id} order={o} />
          ))}
        </ul>
      )}
    </>
  );
}
