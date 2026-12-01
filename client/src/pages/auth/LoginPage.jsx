import { Link, useLocation, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { authApi } from "@/lib/endpoints";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PasswordInput from "@/components/common/PasswordInput";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export function FieldError({ error }) {
  return error ? <p className="mt-1.5 text-xs font-medium text-destructive">{error.message}</p> : null;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const { setUser, setPendingEmail } = useAuthStore();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: location.state?.email || "" } });

  const login = useMutation({
    mutationFn: authApi.login,
    onSuccess: (d, vars) => {
      if (d.resumeVerification) {
        setPendingEmail(vars.email);
        toast("Verify your email first. We've sent you a new code.");
        return navigate("/verify");
      }
      qc.invalidateQueries();
      toast.success(`Welcome back, ${d.user.name.split(" ")[0]}!`);
      // AuthLayout redirects as soon as the user is set (see homeFor)
      setUser(d.user);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <h1 className="text-4xl font-extrabold">Welcome back 👋</h1>
      <p className="mt-2 text-muted-foreground">Log in to shop, track orders and manage your store.</p>

      <form onSubmit={handleSubmit((d) => login.mutate(d))} className="mt-8 space-y-5" noValidate>
        <div>
          <Label htmlFor="email" className="mb-1.5">Email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" aria-invalid={!!errors.email} {...register("email")} />
          <FieldError error={errors.email} />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-sm font-semibold text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register("password")} />
          <FieldError error={errors.password} />
        </div>
        <Button type="submit" variant="brand" size="lg" className="w-full" disabled={login.isPending}>
          {login.isPending ? "Logging in…" : "Log in"} <ArrowRight />
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to Bazaaro?{" "}
        <Link to="/signup" state={location.state} className="font-bold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
