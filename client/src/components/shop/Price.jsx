import { cn } from "@/lib/utils";
import { discountPercent, formatPrice } from "@/lib/format";

export default function Price({ price, mrp, size = "md", className }) {
  const off = discountPercent(price, mrp);
  const sizes = {
    sm: ["text-base", "text-xs"],
    md: ["text-lg", "text-sm"],
    lg: ["text-3xl", "text-base"],
  }[size];
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span className={cn("font-display font-extrabold", sizes[0])}>{formatPrice(price)}</span>
      {off > 0 && (
        <>
          <span className={cn("text-muted-foreground line-through", sizes[1])}>{formatPrice(mrp)}</span>
          <span className={cn("font-bold text-success", sizes[1])}>{off}% off</span>
        </>
      )}
    </div>
  );
}
