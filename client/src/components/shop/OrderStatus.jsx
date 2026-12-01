import { Check, Package, Truck, UserCheck, Home, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";

const STATUS_STYLES = {
  Placed: "bg-info/12 text-info border-info/25",
  Assigned: "bg-chart-5/12 text-chart-5 border-chart-5/25",
  "Out for Delivery": "bg-warning/15 text-accent-foreground border-warning/30",
  Delivered: "bg-success/12 text-success border-success/25",
  Cancelled: "bg-destructive/10 text-destructive border-destructive/25",
};

export function StatusBadge({ status, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold",
        STATUS_STYLES[status] || "bg-muted text-muted-foreground",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

const STEPS = [
  { status: "Placed", label: "Order placed", icon: Package },
  { status: "Assigned", label: "Courier assigned", icon: UserCheck },
  { status: "Out for Delivery", label: "Out for delivery", icon: Truck },
  { status: "Delivered", label: "Delivered", icon: Home },
];

/** Visual tracker: Placed → Assigned → Out for Delivery → Delivered (or Cancelled). */
export function OrderTimeline({ order, compact = false }) {
  const history = order.statusHistory?.length
    ? order.statusHistory
    : [{ status: "Placed", at: order.createdAt }]; // orders created before tracking existed
  const at = (s) => [...history].reverse().find((h) => h.status === s)?.at;

  if (order.status === "Cancelled") {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-4">
        <XCircle className="size-6 shrink-0 text-destructive" />
        <div>
          <p className="font-bold text-destructive">Order cancelled</p>
          <p className="text-sm text-muted-foreground">
            {history.at(-1)?.note || "This order was cancelled"} · {formatDateTime(at("Cancelled"))}
          </p>
        </div>
      </div>
    );
  }

  const current = STEPS.findIndex((s) => s.status === order.status);
  return (
    <ol className={cn("grid grid-cols-4", compact ? "gap-1" : "gap-2")}>
      {STEPS.map((step, i) => {
        const done = i <= current;
        const Icon = done && i < current ? Check : step.icon;
        return (
          <li key={step.status} className="relative flex flex-col items-center text-center">
            {i > 0 && (
              <span
                className={cn(
                  "absolute right-1/2 top-5 -z-0 h-1 w-full -translate-y-1/2 rounded-full",
                  done ? "bg-brand" : "bg-muted",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 grid size-10 place-items-center rounded-full border-4 border-card transition",
                done ? "bg-brand text-white shadow-md shadow-primary/30" : "bg-muted text-muted-foreground",
                i === current && "ring-4 ring-primary/20",
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className={cn("mt-2 text-xs font-semibold sm:text-sm", !done && "text-muted-foreground")}>
              {step.label}
            </span>
            {!compact && at(step.status) && (
              <span className="text-[11px] text-muted-foreground">{formatDateTime(at(step.status))}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
