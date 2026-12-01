import { ShieldCheck, Wallet } from "lucide-react";
import { formatPrice } from "@/lib/format";

export default function OrderSummary({ subtotal, savings, count, children }) {
  return (
    <div className="rounded-3xl border bg-card p-6 shadow-sm">
      <h2 className="text-xl font-bold">Order summary</h2>
      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Items ({count})</dt>
          <dd className="font-semibold">{formatPrice(subtotal + savings)}</dd>
        </div>
        {savings > 0 && (
          <div className="flex justify-between text-success">
            <dt>Discount</dt>
            <dd className="font-semibold">− {formatPrice(savings)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Delivery</dt>
          <dd className="font-semibold text-success">Free</dd>
        </div>
        <div className="flex justify-between border-t pt-3 text-base">
          <dt className="font-bold">Total</dt>
          <dd className="font-display text-2xl font-extrabold">{formatPrice(subtotal)}</dd>
        </div>
      </dl>
      {savings > 0 && (
        <p className="mt-4 rounded-xl bg-success/10 px-3 py-2 text-center text-sm font-bold text-success">
          🎉 You save {formatPrice(savings)} on this order
        </p>
      )}
      {children}
      <div className="mt-5 space-y-2 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <Wallet className="size-4 text-primary" /> Pay with cash when your order arrives
        </p>
        <p className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary" /> Cancel any time before it ships
        </p>
      </div>
    </div>
  );
}
