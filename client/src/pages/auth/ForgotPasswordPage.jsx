import { Link, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, KeyRound } from "lucide-react";
import { authApi } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "./LoginPage";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(z.object({ email: z.string().trim().email("Enter a valid email") })) });

  const send = useMutation({
    mutationFn: ({ email }) => authApi.forgotPassword(email),
    onSuccess: (d, { email }) => {
      toast.success(d.message);
      navigate("/reset-password", { state: { email } });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
        <KeyRound className="size-7" />
      </span>
      <h1 className="mt-6 text-4xl font-extrabold">Forgot your password?</h1>
      <p className="mt-2 text-muted-foreground">Enter your email and we'll send you a code to reset it.</p>
      <form onSubmit={handleSubmit((d) => send.mutate(d))} className="mt-8 space-y-5" noValidate>
        <div>
          <Label htmlFor="email" className="mb-1.5">Email</Label>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
          <FieldError error={errors.email} />
        </div>
        <Button type="submit" variant="brand" size="lg" className="w-full" disabled={send.isPending}>
          {send.isPending ? "Sending…" : "Send reset code"}
        </Button>
      </form>
      <Link to="/login" className="mt-8 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Back to login
      </Link>
    </div>
  );
}
