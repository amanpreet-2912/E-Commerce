import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShoppingBag, ChevronDown, Truck, XCircle, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/endpoints";
import { formatDate, formatPrice, imageUrl, shortId } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, ErrorState } from "@/components/common/States";
import { OrderTimeline, StatusBadge } from "@/components/shop/OrderStatus";
import { ConfirmDialog, FilterPills, ListSkeleton, PageHeader, SearchInput } from "@/components/dashboard/common";

const STATUSES = ["Placed", "Assigned", "Out for Delivery", "Delivered", "Cancelled"];

function AssignControl({ order, transporters }) {
  const qc = useQueryClient();
  const [transporterId, setTransporterId] = useState(order.transporter?._id || "");
  const assign = useMutation({
    mutationFn: () => adminApi.assign(order._id, transporterId),
    onSuccess: () => {
      toast.success("Delivery partner assigned");
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const cancel = useMutation({
    mutationFn: () => adminApi.cancelOrder(order._id),
    onSuccess: () => {
      toast.success("Order cancelled and stock restored");
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <Select value={transporterId} onValueChange={setTransporterId}>
        <SelectTrigger className="h-9 w-full rounded-xl bg-card sm:w-60" aria-label="Delivery partner">
          <SelectValue placeholder={transporters.length ? "Choose delivery partner" : "No delivery partners yet"} />
        </SelectTrigger>
        <SelectContent>
          {transporters.map((t) => (
            <SelectItem key={t._id} value={t._id}>
              {t.name} · {t.vehicleNum}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        size="sm"
        className="h-9"
        disabled={!transporterId || transporterId === order.transporter?._id || assign.isPending}
        onClick={() => assign.mutate()}
      >
        <Truck /> {order.status === "Assigned" ? "Reassign" : "Assign"}
      </Button>
      <ConfirmDialog
        title={`Cancel order ${shortId(order._id)}?`}
        description="The customer's order will be cancelled and the items go back into stock."
        confirmLabel="Cancel order"
        onConfirm={() => cancel.mutate()}
        trigger={
          <Button size="sm" variant="outline" className="h-9 text-destructive hover:text-destructive" disabled={cancel.isPending}>
            <XCircle /> Cancel
          </Button>
        }
      />
    </div>
  );
}

function OrderCard({ order, transporters }) {
  const [open, setOpen] = useState(false);
  const actionable = ["Placed", "Assigned"].includes(order.status);
  const itemCount = order.orderItems.reduce((n, i) => n + i.quantity, 0);

  return (
    <li className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 p-4 text-left transition hover:bg-muted/40 sm:flex-nowrap"
      >
        <div className="flex -space-x-3">
          {order.orderItems.slice(0, 3).map((i, idx) => (
            <img
              key={idx}
              src={imageUrl(i.product?.images?.[0] || i.image)}
              alt=""
              className="size-11 rounded-xl border-2 border-card object-cover"
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display font-extrabold">
            {shortId(order._id)}{" "}
            <span className="font-sans text-sm font-normal text-muted-foreground">· {formatDate(order.createdAt)}</span>
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {order.user?.name || "Deleted user"} · {itemCount} item{itemCount > 1 ? "s" : ""}
            {order.transporter && ` · 🚚 ${order.transporter.name}`}
          </p>
        </div>
        <StatusBadge status={order.status} />
        <span className="w-24 text-right font-bold">{formatPrice(order.totalAmount)}</span>
        <ChevronDown className={cn("size-5 text-muted-foreground transition", open && "rotate-180")} />
      </button>

      {open && (
        <div className="space-y-5 border-t bg-muted/20 p-4 sm:p-5">
          <OrderTimeline order={order} />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border bg-card p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Items</p>
              <ul className="space-y-2">
                {order.orderItems.map((i, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      {i.product?.name || i.name || "Deleted product"} <span className="text-muted-foreground">× {i.quantity}</span>
                    </span>
                    <span className="font-semibold">{formatPrice(i.price * i.quantity)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t pt-2 text-xs text-muted-foreground">
                Payment: {order.paymentMethod === "Online" ? "Paid online" : "Cash on delivery"}
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4 text-sm">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ship to</p>
              <p className="font-semibold">{order.address.fullname}</p>
              <p className="flex gap-1.5 text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0" />
                {order.address.addressLine}, {order.address.city}, {order.address.state} {order.address.pincode}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
                <Phone className="size-4" /> {order.address.phone}
              </p>
              {order.user?.email && <p className="mt-1 text-muted-foreground">{order.user.email}</p>}
            </div>
          </div>
          {actionable && <AssignControl order={order} transporters={transporters} />}
        </div>
      )}
    </li>
  );
}

export default function AdminOrders() {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const { data: orders = [], isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: () => adminApi.orders(),
    select: (d) => d.orders,
  });
  const { data: transporters = [] } = useQuery({
    queryKey: ["admin", "transporters"],
    queryFn: adminApi.transporters,
    select: (d) => d.transporters,
  });

  const options = useMemo(
    () => [
      { value: "all", label: "All", count: orders.length },
      ...STATUSES.map((s) => ({ value: s, label: s, count: orders.filter((o) => o.status === s).length })),
    ],
    [orders],
  );

  const term = search.trim().toLowerCase().replace(/^#/, "");
  const shown = orders.filter(
    (o) =>
      (status === "all" || o.status === status) &&
      (!term ||
        o._id.toLowerCase().endsWith(term) ||
        o.user?.name?.toLowerCase().includes(term) ||
        o.user?.email?.toLowerCase().includes(term)),
  );

  return (
    <>
      <PageHeader title="Orders" description="Assign delivery partners and keep orders moving." />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterPills options={options} value={status} onChange={setStatus} />
        <SearchInput value={search} onChange={setSearch} placeholder="Order ID or customer" />
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <ListSkeleton rows={5} />
      ) : shown.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders here" description={term ? "Try another search." : "Orders will appear here as customers buy."} />
      ) : (
        <ul className="space-y-3">
          {shown.map((o) => (
            <OrderCard key={o._id} order={o} transporters={transporters} />
          ))}
        </ul>
      )}
    </>
  );
}
