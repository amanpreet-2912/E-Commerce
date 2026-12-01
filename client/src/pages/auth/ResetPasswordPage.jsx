import { Link, useLocation, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { authApi } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PasswordInput from "@/components/common/PasswordInput";
import { FieldError } from "./LoginPage";

const schema = z
  .object({
    email: z.string().trim().email("Enter a valid email"),
    otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
    newPassword: z.string().min(6, "At least 6 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, { path: ["confirm"], message: "Passwords don't match" });

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: location.state?.email || "" } });

  const reset = useMutation({
    mutationFn: ({ email, otp, newPassword }) => authApi.resetPassword({ email, otp, newPassword }),
    onSuccess: (d, { email }) => {
      toast.success(d.message);
      navigate("/login", { replace: true, state: { email } });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
        <LockKeyhole className="size-7" />
      </span>
      <h1 className="mt-6 text-4xl font-extrabold">Set a new password</h1>
      <p className="mt-2 text-muted-foreground">Enter the code from your email and choose a new password.</p>
      <form onSubmit={handleSubmit((d) => reset.mutate(d))} className="mt-8 space-y-5" noValidate>
        <div>
          <Label htmlFor="email" className="mb-1.5">Email</Label>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
          <FieldError error={errors.email} />
        </div>
        <div>
          <Label htmlFor="otp" className="mb-1.5">6-digit code</Label>
          <Input id="otp" inputMode="numeric" maxLength={6} autoComplete="one-time-code" className="tracking-[0.5em]" aria-invalid={!!errors.otp} {...register("otp")} />
          <FieldError error={errors.otp} />
        </div>
        <div>
          <Label htmlFor="newPassword" className="mb-1.5">New password</Label>
          <PasswordInput id="newPassword" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...register("newPassword")} />
          <FieldError error={errors.newPassword} />
        </div>
        <div>
          <Label htmlFor="confirm" className="mb-1.5">Confirm password</Label>
          <PasswordInput id="confirm" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register("confirm")} />
          <FieldError error={errors.confirm} />
        </div>
        <Button type="submit" variant="brand" size="lg" className="w-full" disabled={reset.isPending}>
          {reset.isPending ? "Saving…" : "Reset password"}
        </Button>
      </form>
      <Link to="/login" className="mt-8 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to login
      </Link>
    </div>
  );
}
