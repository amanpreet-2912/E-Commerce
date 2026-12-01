import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/endpoints";
import { formatDate, initials } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/common/States";
import { ConfirmDialog, FilterPills, ListSkeleton, PageHeader, SearchInput } from "@/components/dashboard/common";

const ROLES = [
  { value: "user", label: "Shoppers" },
  { value: "seller", label: "Sellers" },
  { value: "transporter", label: "Delivery partners" },
];

const DELETE_NOTE = {
  user: "Their account and cart will be removed. Past orders stay for records.",
  seller: "This also permanently deletes all of their products and those products' reviews.",
  transporter: "Orders already assigned to them will keep their current status.",
};

export default function AdminUsers() {
  const qc = useQueryClient();
  const [role, setRole] = useState("user");
  const [search, setSearch] = useState("");

  const { data: users = [], isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "users", role],
    queryFn: () => adminApi.usersByRole(role),
    select: (d) => d.users,
  });

  const remove = useMutation({
    mutationFn: adminApi.deleteUser,
    onSuccess: () => {
      toast.success("User deleted");
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const term = search.trim().toLowerCase();
  const shown = term
    ? users.filter((u) => [u.name, u.email, u.gstin, u.vehicleNum].some((v) => v?.toLowerCase().includes(term)))
    : users;

  return (
    <>
      <PageHeader title="Users" description="Approved accounts on Bazaaro." />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterPills options={ROLES} value={role} onChange={setRole} />
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or email" />
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <ListSkeleton rows={5} />
      ) : shown.length === 0 ? (
        <EmptyState icon={Users} title={term ? "No matches" : "No users here yet"} description={term ? "Try another search." : undefined} />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <p className="border-b bg-muted/50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {shown.length} {shown.length === 1 ? "account" : "accounts"}
          </p>
          <ul className="divide-y">
            {shown.map((u) => (
              <li key={u._id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">
                  {initials(u.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{u.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                </div>
                {(u.gstin || u.vehicleNum) && (
                  <span className="hidden font-mono text-xs text-muted-foreground md:block">{u.gstin || u.vehicleNum}</span>
                )}
                <span className="hidden w-28 text-right text-xs text-muted-foreground sm:block">
                  Joined {formatDate(u.createdAt)}
                </span>
                <ConfirmDialog
                  title={`Delete ${u.name}?`}
                  description={`${DELETE_NOTE[role]} They'll be notified by email. This can't be undone.`}
                  confirmLabel="Delete user"
                  onConfirm={() => remove.mutate(u._id)}
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${u.name}`} className="text-destructive hover:text-destructive">
                      <Trash2 />
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
