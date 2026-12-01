import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X, ShieldCheck, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/endpoints";
import { formatDate, initials } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/common/States";
import { ConfirmDialog, ListSkeleton, PageHeader } from "@/components/dashboard/common";

export default function AdminRequests() {
  const qc = useQueryClient();
  const { data: users = [], isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "pending"],
    queryFn: adminApi.pending,
    select: (d) => d.users,
  });

  const done = (msg) => () => {
    toast.success(msg);
    qc.invalidateQueries({ queryKey: ["admin"] });
  };
  const approve = useMutation({ mutationFn: adminApi.approve, onSuccess: done("Approved. We've emailed them."), onError: (e) => toast.error(e.message) });
  const reject = useMutation({ mutationFn: adminApi.reject, onSuccess: done("Application rejected"), onError: (e) => toast.error(e.message) });
  const busy = approve.isPending || reject.isPending;

  return (
    <>
      <PageHeader title="Approvals" description="Sellers and delivery partners waiting to join Bazaaro." />
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <ListSkeleton rows={3} />
      ) : users.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="You're all caught up" description="New seller and delivery partner applications will appear here." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {users.map((u) => {
            const isSeller = u.role === "seller";
            const RoleIcon = isSeller ? Store : Truck;
            return (
              <li key={u._id} className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand font-bold text-white">
                    {initials(u.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{u.name}</p>
                    <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground">
                    <RoleIcon className="size-3.5" /> {isSeller ? "Seller" : "Delivery"}
                  </span>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-muted/60 p-3 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">{isSeller ? "GSTIN" : "Vehicle no."}</dt>
                    <dd className="font-mono font-semibold">{(isSeller ? u.gstin : u.vehicleNum) || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Applied</dt>
                    <dd className="font-semibold">{formatDate(u.createdAt)}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex gap-2">
                  <ConfirmDialog
                    title={`Reject ${u.name}?`}
                    description="Their account will be removed and they'll get an email. They can apply again later."
                    confirmLabel="Reject"
                    onConfirm={() => reject.mutate(u._id)}
                    trigger={
                      <Button variant="outline" className="flex-1" disabled={busy}>
                        <X /> Reject
                      </Button>
                    }
                  />
                  <Button variant="brand" className="flex-1" disabled={busy} onClick={() => approve.mutate(u._id)}>
                    <Check /> Approve
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
