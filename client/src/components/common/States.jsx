import { Loader2, AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Spinner({ className }) {
  return <Loader2 className={cn("size-5 animate-spin text-primary", className)} />;
}

export function PageLoader({ className }) {
  return (
    <div className={cn("flex min-h-[50vh] items-center justify-center", className)}>
      <Spinner className="size-8" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed bg-card px-6 py-16 text-center",
        className,
      )}
    >
      {Icon && (
        <div className="mb-5 grid size-16 place-items-center rounded-2xl bg-secondary text-primary">
          <Icon className="size-8" />
        </div>
      )}
      <h3 className="text-xl font-bold">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }) {
  return (
    <EmptyState
      icon={AlertTriangle}
      title="Couldn't load this"
      description={error?.message || "Something went wrong."}
      className={className}
      action={
        onRetry && (
          <Button variant="outline" onClick={() => onRetry()}>
            <RotateCw /> Try again
          </Button>
        )
      }
    />
  );
}
