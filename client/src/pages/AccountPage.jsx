import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, MapPin, Plus, Star, Trash2, UserRound } from "lucide-react";
import { authApi, userApi } from "@/lib/endpoints";
import { useAuthStore } from "@/store/authStore";
import { formatDate, initials } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AddressForm from "@/components/shop/AddressForm";
import { Spinner } from "@/components/common/States";

const ROLE_LABEL = { user: "Shopper", seller: "Seller", admin: "Administrator", transporter: "Delivery partner" };

function Card({ icon: Icon, title, children, action }) {
  return (
    <section className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Icon className="size-5 text-primary" /> {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function FieldError({ error }) {
  return error ? <p className="mt-1 text-xs font-medium text-destructive">{error.message}</p> : null;
}

function ProfileCard() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(z.object({ name: z.string().trim().min(2, "Name is too short").max(60) })),
    values: { name: user.name },
  });
  const save = useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: (d) => {
      setUser(d.user);
      toast.success("Profile updated");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Card icon={UserRound} title="Profile">
      <div className="mb-6 flex items-center gap-4">
        <span className="grid size-16 place-items-center rounded-2xl bg-brand text-xl font-extrabold text-white">
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{user.name}</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          <p className="mt-1 text-xs font-semibold text-primary">
            {ROLE_LABEL[user.role]} · Member since {formatDate(user.createdAt, { month: "long", year: "numeric" })}
          </p>
        </div>
      </div>
      {(user.gstin || user.vehicleNum) && (
        <p className="mb-4 rounded-xl bg-muted px-3 py-2 text-sm">
          {user.gstin ? `GSTIN: ${user.gstin}` : `Vehicle: ${user.vehicleNum}`}
        </p>
      )}
      <form onSubmit={handleSubmit((d) => save.mutate(d))} className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <Label htmlFor="name" className="mb-1.5">Full name</Label>
          <Input id="name" {...register("name")} aria-invalid={!!formState.errors.name} />
          <FieldError error={formState.errors.name} />
        </div>
        <Button type="submit" disabled={save.isPending || !formState.isDirty}>Save</Button>
      </form>
    </Card>
  );
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(6, "At least 6 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, { path: ["confirm"], message: "Passwords don't match" });

function PasswordCard() {
  const { register, handleSubmit, reset, formState } = useForm({ resolver: zodResolver(passwordSchema) });
  const change = useMutation({
    mutationFn: ({ currentPassword, newPassword }) => authApi.changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      toast.success("Password changed");
      reset();
    },
    onError: (e) => toast.error(e.message),
  });
  const fields = [
    ["currentPassword", "Current password", "current-password"],
    ["newPassword", "New password", "new-password"],
    ["confirm", "Confirm new password", "new-password"],
  ];
  return (
    <Card icon={KeyRound} title="Password">
      <form onSubmit={handleSubmit((d) => change.mutate(d))} className="grid gap-4 sm:grid-cols-3">
        {fields.map(([name, label, ac]) => (
          <div key={name}>
            <Label htmlFor={name} className="mb-1.5">{label}</Label>
            <Input id={name} type="password" autoComplete={ac} {...register(name)} aria-invalid={!!formState.errors[name]} />
            <FieldError error={formState.errors[name]} />
          </div>
        ))}
        <div className="sm:col-span-3">
          <Button type="submit" variant="outline" disabled={change.isPending}>Change password</Button>
        </div>
      </form>
    </Card>
  );
}

function AddressesCard() {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: ["addresses"], queryFn: userApi.addresses });
  const onData = (d) => qc.setQueryData(["addresses"], d);
  const opts = (msg) => ({
    onSuccess: (d) => {
      onData(d);
      toast.success(msg);
    },
    onError: (e) => toast.error(e.message),
  });
  const add = useMutation({ mutationFn: userApi.addAddress, ...opts("Address saved") });
  const makeDefault = useMutation({ mutationFn: userApi.setDefaultAddress, ...opts("Default address updated") });
  const remove = useMutation({ mutationFn: userApi.deleteAddress, ...opts("Address removed") });

  return (
    <Card
      icon={MapPin}
      title="Saved addresses"
      action={
        !adding && (
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <Plus /> Add
          </Button>
        )
      }
    >
      {adding && (
        <div className="mb-6 rounded-2xl bg-muted/60 p-4">
          <AddressForm
            pending={add.isPending}
            onSubmit={(d) => add.mutate(d, { onSuccess: () => setAdding(false) })}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}
      {isLoading ? (
        <Spinner />
      ) : data?.addresses.length === 0 && !adding ? (
        <p className="text-sm text-muted-foreground">No saved addresses yet. Add one for faster checkout.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data?.addresses.map((a) => (
            <div key={a._id} className="rounded-2xl border p-4">
              <p className="flex items-center gap-2 font-bold">
                {a.fullname}
                {a.default && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                    Default
                  </span>
                )}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {a.addressLine}, {a.city}, {a.state} – {a.pincode}
              </p>
              <p className="mt-1 text-sm">📞 {a.phone}</p>
              <div className="mt-3 flex gap-1">
                {!a.default && (
                  <Button size="sm" variant="ghost" disabled={makeDefault.isPending} onClick={() => makeDefault.mutate(a._id)}>
                    <Star /> Make default
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(a._id)}
                >
                  <Trash2 /> Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default function AccountPage() {
  const user = useAuthStore((s) => s.user);
  const isShopper = user?.role === "user";
  return (
    <div className={isShopper ? "mx-auto max-w-4xl px-4 py-10 sm:px-6" : "mx-auto max-w-4xl"}>
      <h1 className="text-4xl font-extrabold">My account</h1>
      <div className="mt-8 space-y-6">
        <ProfileCard />
        {isShopper && <AddressesCard />}
        <PasswordCard />
      </div>
    </div>
  );
}
