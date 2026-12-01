import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ value = 0, size = "size-4", className }) {
  return (
    <div className={cn("flex items-center gap-0.5", className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i + 1));
        return (
          <span key={i} className={cn("relative inline-block", size)}>
            <Star className={cn("absolute inset-0 text-muted-foreground/30", size)} fill="currentColor" strokeWidth={0} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className={cn("text-saffron", size)} fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** Compact green pill used on product cards, e.g. "4.3 ★ (12)" */
export function RatingPill({ rating, count, className }) {
  if (!count) return null;
  const color = rating >= 4 ? "bg-success" : rating >= 3 ? "bg-warning" : "bg-destructive";
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}>
      <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-bold text-white", color)}>
        {rating.toFixed(1)} <Star className="size-3" fill="currentColor" strokeWidth={0} />
      </span>
      ({count})
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} star${i > 1 ? "s" : ""}`}
          onClick={() => onChange(i)}
          className="rounded-md p-0.5 transition hover:scale-110"
        >
          <Star
            className={cn("size-8", i <= value ? "text-saffron" : "text-muted-foreground/30")}
            fill="currentColor"
            strokeWidth={0}
          />
        </button>
      ))}
    </div>
  );
}
