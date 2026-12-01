import { useState } from "react";
import { Link, Navigate, NavLink, Outlet, useNavigate, useSearchParams } from "react-router";
import {
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Store,
  Truck,
  User,
  BadgeCheck,
  Wallet,
} from "lucide-react";
import Logo from "@/components/common/Logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCartCount, useCategories, useLogout, useUser } from "@/hooks/useShop";
import { HOME_BY_ROLE } from "@/store/authStore";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

// Keyed by the URL query so the box resets when the search changes elsewhere
function SearchBar(props) {
  const [params] = useSearchParams();
  const q = params.get("q") || "";
  return <SearchForm key={q} initial={q} {...props} />;
}

function SearchForm({ className, onDone, initial }) {
  const navigate = useNavigate();
  const [q, setQ] = useState(initial);

  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const query = q.trim();
        navigate(query ? `/products?q=${encodeURIComponent(query)}` : "/products");
        onDone?.();
      }}
    >
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search for products, brands and more"
        aria-label="Search products"
        className="h-11 w-full rounded-full border-2 border-transparent bg-muted pl-12 pr-24 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary/40 focus:bg-card focus:shadow-lg focus:shadow-primary/10"
      />
      <Button type="submit" variant="brand" size="sm" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full px-4">
        Search
      </Button>
    </form>
  );
}

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-extrabold leading-5 text-white ring-2 ring-card">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function AccountMenu() {
  const user = useUser();
  const logout = useLogout();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" asChild className="hidden sm:inline-flex">
          <Link to="/signup">Sign up</Link>
        </Button>
        <Button variant="brand" asChild>
          <Link to="/login">Log in</Link>
        </Button>
      </div>
    );
  }

  const isShopper = user.role === "user";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 rounded-full p-1 pr-1 transition hover:bg-muted sm:pr-3"
          aria-label="Account menu"
        >
          <span className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-white">
            {initials(user.name)}
          </span>
          <span className="hidden max-w-28 truncate text-sm font-semibold sm:block">
            {user.name.split(" ")[0]}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-xl">
        <DropdownMenuLabel>
          <p className="truncate font-bold">{user.name}</p>
          <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isShopper ? (
          <>
            <DropdownMenuItem onClick={() => navigate("/orders")}>
              <Package /> My orders
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/wishlist")}>
              <Heart /> Wishlist
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/account")}>
              <User /> Account & addresses
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onClick={() => navigate(HOME_BY_ROLE[user.role])}>
            <LayoutDashboard /> Go to dashboard
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={logout} variant="destructive">
          <LogOut /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CategoryBar() {
  const { data: categories } = useCategories();
  const [params] = useSearchParams();
  const active = params.get("category");
  if (!categories?.length) return null;
  return (
    <nav className="border-t bg-card/60" aria-label="Categories">
      <div className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6">
        <NavLink
          to="/products"
          end
          className={({ isActive }) =>
            cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition hover:bg-secondary hover:text-secondary-foreground",
              isActive && !active && "bg-plum text-white hover:bg-plum hover:text-white",
            )
          }
        >
          All products
        </NavLink>
        {categories.map((c) => (
          <Link
            key={c._id}
            to={`/products?category=${c._id}`}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition hover:bg-secondary hover:text-secondary-foreground",
              active === c._id && "bg-plum text-white hover:bg-plum hover:text-white",
            )}
          >
            {c.name}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  const { data: categories } = useCategories();
  const user = useUser();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
          <Menu className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 overflow-y-auto p-0">
        <SheetHeader className="bg-brand p-5 text-left">
          <SheetTitle asChild>
            <div>
              <Logo light markClassName="bg-white rounded-xl" />
            </div>
          </SheetTitle>
          <p className="mt-2 text-sm text-white/90">
            {user ? `Hi, ${user.name.split(" ")[0]} 👋` : "Shop from sellers across India"}
          </p>
        </SheetHeader>
        <div className="p-4">
          <SearchBar onDone={() => setOpen(false)} />
          <p className="mb-2 mt-6 px-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Shop by category
          </p>
          <div className="grid gap-0.5">
            <Link to="/products" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-semibold hover:bg-muted">
              All products
            </Link>
            {categories?.map((c) => (
              <Link
                key={c._id}
                to={`/products?category=${c._id}`}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 font-semibold hover:bg-muted"
              >
                {c.name}
              </Link>
            ))}
          </div>
          {!user && (
            <div className="mt-6 grid gap-2">
              <Button variant="brand" asChild onClick={() => setOpen(false)}>
                <Link to="/login">Log in</Link>
              </Button>
              <Button variant="outline" asChild onClick={() => setOpen(false)}>
                <Link to="/signup">Create account</Link>
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Header() {
  const user = useUser();
  const cartCount = useCartCount();
  const isShopper = !user || user.role === "user";

  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:h-[72px] sm:gap-6 sm:px-6">
        <MobileMenu />
        <Logo />
        <SearchBar className="hidden flex-1 md:block md:max-w-xl lg:mx-auto" />
        <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
          {isShopper && (
            <>
              <Button variant="ghost" size="icon" asChild className="relative hidden sm:inline-flex">
                <Link to="/wishlist" aria-label="Wishlist">
                  <Heart className="size-[22px]" />
                </Link>
              </Button>
              <Button variant="ghost" size="icon" asChild className="relative">
                <Link to="/cart" aria-label={`Cart, ${cartCount} items`}>
                  <ShoppingBag className="size-[22px]" />
                  <CountBadge count={cartCount} />
                </Link>
              </Button>
            </>
          )}
          <AccountMenu />
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <SearchBar />
      </div>
      <CategoryBar />
    </header>
  );
}

function Footer() {
  const { data: categories } = useCategories();
  return (
    <footer className="mt-20 bg-plum text-white/80">
      <div className="bg-brand h-1.5" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            A marketplace for sellers across India. Shop thousands of products, pay on delivery and
            track every order to your doorstep.
          </p>
        </div>
        <div>
          <h4 className="mb-4 font-display text-lg font-bold text-white">Shop</h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" to="/products">All products</Link></li>
            <li><Link className="hover:text-white" to="/products?sort=popular">Bestsellers</Link></li>
            <li><Link className="hover:text-white" to="/products?sort=newest">New arrivals</Link></li>
            {categories?.slice(0, 3).map((c) => (
              <li key={c._id}>
                <Link className="hover:text-white" to={`/products?category=${c._id}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-display text-lg font-bold text-white">Your account</h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" to="/orders">Track orders</Link></li>
            <li><Link className="hover:text-white" to="/wishlist">Wishlist</Link></li>
            <li><Link className="hover:text-white" to="/cart">Cart</Link></li>
            <li><Link className="hover:text-white" to="/account">Addresses</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-display text-lg font-bold text-white">Grow with Bazaaro</h4>
          <ul className="space-y-3 text-sm">
            <li>
              <Link className="flex items-center gap-2 hover:text-white" to="/signup?role=seller">
                <Store className="size-4 text-saffron" /> Sell on Bazaaro
              </Link>
            </li>
            <li>
              <Link className="flex items-center gap-2 hover:text-white" to="/signup?role=transporter">
                <Truck className="size-4 text-saffron" /> Become a delivery partner
              </Link>
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
              <Wallet className="size-3.5" /> Cash on delivery
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1">
              <BadgeCheck className="size-3.5" /> Verified sellers
            </span>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/60 sm:px-6">
          © {new Date().getFullYear()} Bazaaro. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default function StoreLayout() {
  const user = useUser();
  // Sellers/delivery partners awaiting approval can't use the store yet
  if (user?.approvalStatus && user.approvalStatus !== "approved") {
    return <Navigate to="/pending-approval" replace />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-brand px-4 py-2 text-center text-xs font-semibold text-white sm:text-sm">
        🛍️ Cash on delivery on every order · Track your package live from checkout to doorstep
      </div>
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
