import { Navigate, Outlet, useLocation } from "react-router";
import { BadgeCheck, Truck, Wallet, Star } from "lucide-react";
import Logo from "@/components/common/Logo";
import { homeFor, useAuthStore } from "@/store/authStore";

const PERKS = [
  [Wallet, "Cash on delivery on every order"],
  [Truck, "Live tracking from checkout to doorstep"],
  [BadgeCheck, "Every seller verified by our team"],
  [Star, "Honest reviews from real buyers"],
];

export default function AuthLayout() {
  const user = useAuthStore((s) => s.user);
  const { pathname, state } = useLocation();
  // Logged-in users don't need auth pages. This also performs the redirect
  // right after login, so it must honour where the user came from.
  if (user && pathname !== "/verify") return <Navigate to={homeFor(user, state?.from)} replace />;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand p-12 text-white lg:flex lg:flex-col">
        <div className="bg-dots absolute inset-0 opacity-50" />
        <div className="absolute -bottom-40 -right-20 size-[28rem] rounded-full bg-[#7b2ff7]/35 blur-3xl" />
        <div className="absolute -left-20 top-1/3 size-72 rounded-full bg-white/15 blur-3xl" />
        <div className="relative">
          <Logo light markClassName="rounded-xl bg-white" />
        </div>
        <div className="relative my-auto max-w-lg">
          <h1 className="text-5xl font-extrabold leading-[1.02] xl:text-6xl">
            Shop the whole bazaar, without the crowd.
          </h1>
          <ul className="mt-10 space-y-4">
            {PERKS.map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-3 text-lg font-semibold">
                <span className="grid size-10 place-items-center rounded-xl bg-white/20 backdrop-blur">
                  <Icon className="size-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/75">© {new Date().getFullYear()} Bazaaro</p>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Logo className="lg:hidden" />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
