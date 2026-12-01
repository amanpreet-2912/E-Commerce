import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { MailCheck } from "lucide-react";
import { authApi } from "@/lib/endpoints";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function VerifyPage() {
  const navigate = useNavigate();
  const email = useAuthStore((s) => s.pendingEmail);
  const setPendingEmail = useAuthStore((s) => s.setPendingEmail);
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(30);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = useMutation({
    mutationFn: (code) => authApi.verify({ email, otp: code }),
    onSuccess: () => {
      toast.success("Email verified! Log in to continue.");
      setPendingEmail(null);
      navigate("/login", { replace: true, state: { email } });
    },
    onError: (e) => {
      toast.error(e.message);
      setOtp("");
    },
  });
  const resend = useMutation({
    mutationFn: () => authApi.resendOtp(email),
    onSuccess: () => {
      toast.success("A new code is on its way");
      setCooldown(30);
    },
    onError: (e) => toast.error(e.message),
  });

  if (!email) return <Navigate to="/signup" replace />;

  return (
    <div>
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
        <MailCheck className="size-7" />
      </span>
      <h1 className="mt-6 text-4xl font-extrabold">Check your inbox</h1>
      <p className="mt-2 text-muted-foreground">
        We sent a 6-digit code to <b className="text-foreground">{email}</b>. It expires in 10 minutes.
      </p>

      <form
        className="mt-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (otp.length === 6) verify.mutate(otp);
        }}
      >
        <InputOTP
          maxLength={6}
          value={otp}
          onChange={(v) => {
            setOtp(v);
            if (v.length === 6) verify.mutate(v);
          }}
          inputMode="numeric"
          pattern="^[0-9]*$"
          autoFocus
          containerClassName="justify-between"
        >
          <InputOTPGroup className="gap-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot key={i} index={i} className="size-12 rounded-xl border text-xl font-bold first:rounded-l-xl last:rounded-r-xl sm:size-14" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <Button type="submit" variant="brand" size="lg" className="mt-6 w-full" disabled={otp.length < 6 || verify.isPending}>
          {verify.isPending ? "Verifying…" : "Verify email"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Didn't get it? Check spam, or{" "}
        <button
          type="button"
          className="font-bold text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
          disabled={cooldown > 0 || resend.isPending}
          onClick={() => resend.mutate()}
        >
          {cooldown > 0 ? `resend in ${cooldown}s` : "resend the code"}
        </button>
      </p>
      <p className="mt-2 text-center text-sm">
        <Link to="/signup" className="text-muted-foreground hover:text-foreground" onClick={() => setPendingEmail(null)}>
          Use a different email
        </Link>
      </p>
    </div>
  );
}
