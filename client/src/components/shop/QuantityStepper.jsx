import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export default function QuantityStepper({ value, onChange, min = 1, max = 20, disabled, size = "md", className }) {
  const btn = size === "sm" ? "size-8" : "size-10";
  return (
    <div className={cn("inline-flex items-center rounded-xl border bg-card", className)}>
      <button
        type="button"
        aria-label="Decrease quantity"
        className={cn(btn, "grid place-items-center rounded-l-xl transition hover:bg-muted disabled:opacity-40")}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus className="size-4" />
      </button>
      <span className="min-w-8 text-center font-bold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        className={cn(btn, "grid place-items-center rounded-r-xl transition hover:bg-muted disabled:opacity-40")}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
