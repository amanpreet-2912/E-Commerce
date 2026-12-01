import { Link, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShoppingBag, Store, Truck, ArrowRight } from "lucide-react";
import { authApi } from "@/lib/endpoints";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PasswordInput from "@/components/common/PasswordInput";
import { FieldError } from "./LoginPage";
import { cn } from "@/lib/utils";

const ROLES = [
  { value: "user", label: "Shopper", icon: ShoppingBag, hint: "Buy from sellers across India" },
  { value: "seller", label: "Seller", icon: Store, hint: "List and sell your products" },
  { value: "transporter", label: "Delivery", icon: Truck, hint: "Deliver orders and earn" },
];

const schema = z
  .object({
    role: z.enum(["user", "seller", "transporter"]),
    name: z.string().trim().min(2, "Enter your name").max(60),
    email: z.string().trim().email("Enter a valid email"),
    password: z.string().min(6, "At least 6 characters"),
    gstin: z.string().trim().toUpperCase().optional(),
    vehicleNum: z.string().trim().toUpperCase().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.role === "seller" && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(d.gstin || ""))
      ctx.addIssue({ code: "custom", path: ["gstin"], message: "Enter a valid 15-character GSTIN" });
    if (d.role === "transporter" && (d.vehicleNum || "").length < 4)
      ctx.addIssue({ code: "custom", path: ["vehicleNum"], message: "Enter your vehicle number" });
  });

export default function SignupPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const setPendingEmail = useAuthStore((s) => s.setPendingEmail);
  const initialRole = ROLES.some((r) => r.value === params.get("role")) ? params.get("role") : "user";

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { role: initialRole } });
  const role = watch("role");

  const signup = useMutation({
    mutationFn: ({ gstin, vehicleNum, ...d }) =>
      authApi.register({
        ...d,
        ...(d.role === "seller" && { gstin }),
        ...(d.role === "transporter" && { vehicleNum }),
      }),
    onSuccess: (_d, vars) => {
      setPendingEmail(vars.email);
      toast.success("Check your email for a 6-digit code");
      navigate("/verify");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <h1 className="text-4xl font-extrabold">Join Bazaaro</h1>
      <p className="mt-2 text-muted-foreground">Create your free account in under a minute.</p>

      <form onSubmit={handleSubmit((d) => signup.mutate(d))} className="mt-8 space-y-5" noValidate>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">I want to join as a</legend>
          <div className="grid grid-cols-3 gap-2">
            {ROLES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={role === value}
                onClick={() => setValue("role", value)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-sm font-bold transition",
                  role === value ? "border-primary bg-secondary text-secondary-foreground" : "hover:border-primary/40",
                )}
              >
                <Icon className="size-5" />
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {ROLES.find((r) => r.value === role)?.hint}
            {role !== "user" && " · Accounts are reviewed by our team before you can start."}
          </p>
        </fieldset>

        <div>
          <Label htmlFor="name" className="mb-1.5">{role === "seller" ? "Business or owner name" : "Full name"}</Label>
          <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
          <FieldError error={errors.name} />
        </div>
        <div>
          <Label htmlFor="email" className="mb-1.5">Email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" aria-invalid={!!errors.email} {...register("email")} />
          <FieldError error={errors.email} />
        </div>
        <div>
          <Label htmlFor="password" className="mb-1.5">Password</Label>
          <PasswordInput id="password" autoComplete="new-password" placeholder="At least 6 characters" aria-invalid={!!errors.password} {...register("password")} />
          <FieldError error={errors.password} />
        </div>
        {role === "seller" && (
          <div>
            <Label htmlFor="gstin" className="mb-1.5">GSTIN</Label>
            <Input id="gstin" placeholder="22AAAAA0000A1Z5" className="uppercase" maxLength={15} aria-invalid={!!errors.gstin} {...register("gstin")} />
            <FieldError error={errors.gstin} />
          </div>
        )}
        {role === "transporter" && (
          <div>
            <Label htmlFor="vehicleNum" className="mb-1.5">Vehicle number</Label>
            <Input id="vehicleNum" placeholder="PB10AB1234" className="uppercase" maxLength={15} aria-invalid={!!errors.vehicleNum} {...register("vehicleNum")} />
            <FieldError error={errors.vehicleNum} />
          </div>
        )}

        <Button type="submit" variant="brand" size="lg" className="w-full" disabled={signup.isPending}>
          {signup.isPending ? "Creating account…" : "Create account"} <ArrowRight />
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="font-bold text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
