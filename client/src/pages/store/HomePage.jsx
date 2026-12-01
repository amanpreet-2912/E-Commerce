import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Laptop,
  Shirt,
  Sofa,
  Sparkles,
  Star,
  Store,
  Truck,
  Wallet,
  Dumbbell,
  BookOpen,
  Baby,
  ShoppingBasket,
  Gem,
  Smartphone,
  Gamepad2,
  Footprints,
  Package,
  Flame,
} from "lucide-react";
import { catalogApi } from "@/lib/endpoints";
import { useCategories, useUser } from "@/hooks/useShop";
import { imageUrl, formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import ProductCard, { ProductCardSkeleton } from "@/components/shop/ProductCard";
import { cn } from "@/lib/utils";

const TILE_COLORS = [
  "from-[#ff3d8b] to-[#ff8a00]",
  "from-[#7b2ff7] to-[#e6197a]",
  "from-[#00a6a6] to-[#4ade80]",
  "from-[#ff8a00] to-[#facc15]",
  "from-[#2563eb] to-[#7c3aed]",
  "from-[#f43f5e] to-[#fb7185]",
];

const ICONS = [
  [/phone|mobile/i, Smartphone],
  [/electr|laptop|computer|gadget|tech/i, Laptop],
  [/fashion|cloth|apparel|wear|shirt/i, Shirt],
  [/shoe|foot/i, Footprints],
  [/home|furniture|decor|kitchen|living/i, Sofa],
  [/sport|fitness|gym/i, Dumbbell],
  [/book|station/i, BookOpen],
  [/kid|baby|toy/i, Baby],
  [/game/i, Gamepad2],
  [/grocery|food/i, ShoppingBasket],
  [/beauty|jewel|accessor/i, Gem],
];
const iconFor = (name) => ICONS.find(([rx]) => rx.test(name))?.[1] || Package;

function Hero({ showcase }) {
  const user = useUser();
  return (
    <section className="relative overflow-hidden bg-brand">
      <div className="bg-dots absolute inset-0 opacity-60" />
      <div className="absolute -right-24 -top-24 size-96 rounded-full bg-white/15 blur-3xl" />
      <div className="absolute -bottom-32 left-1/3 size-96 rounded-full bg-[#7b2ff7]/30 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-2">
        <div className="text-white">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-sm font-bold backdrop-blur">
            <Sparkles className="size-4" /> Fresh deals, every day
          </span>
          <h1 className="mt-5 text-5xl font-extrabold leading-[0.95] sm:text-6xl lg:text-7xl">
            Your whole bazaar,
            <br />
            <span className="relative inline-block">
              one tap away.
              <svg className="absolute -bottom-3 left-0 w-full" viewBox="0 0 300 12" fill="none" aria-hidden>
                <path d="M2 9C80 3 200 1 298 7" stroke="#ffd166" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-7 max-w-lg text-lg text-white/90">
            Shop from verified sellers across India. Pay cash when it arrives, and track every
            order from checkout to doorstep.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="xl" className="bg-white text-primary shadow-xl hover:bg-white/90" asChild>
              <Link to="/products">
                Start shopping <ArrowRight />
              </Link>
            </Button>
            {!user && (
              <Button size="xl" variant="dark" asChild>
                <Link to="/signup?role=seller">
                  <Store /> Sell on Bazaaro
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Floating product collage */}
        <div className="relative hidden h-[420px] lg:block">
          {showcase.slice(0, 3).map((p, i) => (
            <Link
              key={p._id}
              to={`/product/${p._id}`}
              className={cn(
                "absolute w-56 rounded-3xl bg-white p-3 shadow-2xl transition hover:z-10 hover:scale-105",
                i === 0 && "left-6 top-6 -rotate-6",
                i === 1 && "right-8 top-0 rotate-3",
                i === 2 && "bottom-0 left-1/3 rotate-2",
              )}
            >
              <img
                src={imageUrl(p.images?.[0])}
                alt={p.name}
                className="aspect-square w-full rounded-2xl object-cover"
              />
              <div className="mt-2 flex items-center justify-between gap-2 px-1">
                <p className="truncate text-sm font-semibold text-plum">{p.name}</p>
                <span className="shrink-0 rounded-full bg-brand px-2.5 py-0.5 text-xs font-extrabold text-white">
                  {formatPrice(p.price)}
                </span>
              </div>
            </Link>
          ))}
          {showcase.length === 0 && (
            <div className="absolute inset-10 grid place-items-center rounded-[2.5rem] border-4 border-dashed border-white/40">
              <Store className="size-24 text-white/70" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  const items = [
    { icon: Wallet, title: "Cash on delivery", text: "Pay when your order arrives" },
    { icon: Truck, title: "Live tracking", text: "Follow every step to your door" },
    { icon: BadgeCheck, title: "Verified sellers", text: "Every seller is approved by us" },
    { icon: Star, title: "Real reviews", text: "Only from verified buyers" },
  ];
  return (
    <section className="mx-auto -mt-8 max-w-7xl px-4 sm:px-6">
      <div className="relative grid grid-cols-2 gap-px overflow-hidden rounded-3xl border bg-border shadow-xl shadow-primary/5 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3 bg-card p-4 sm:p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
              <Icon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold sm:text-base">{title}</p>
              <p className="hidden text-xs text-muted-foreground sm:block">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SectionHeader({ eyebrow, title, to, icon: Icon }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-1 flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-primary">
            {Icon && <Icon className="size-4" />} {eyebrow}
          </p>
        )}
        <h2 className="text-3xl font-extrabold sm:text-4xl">{title}</h2>
      </div>
      {to && (
        <Link to={to} className="group flex shrink-0 items-center gap-1 text-sm font-bold text-primary">
          View all <ArrowRight className="size-4 transition group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

function Categories() {
  const { data: categories, isLoading } = useCategories();
  if (!isLoading && !categories?.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <SectionHeader eyebrow="Explore" title="Shop by category" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {isLoading
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-36 rounded-3xl" />)
          : categories.map((c, i) => {
              const Icon = iconFor(c.name);
              return (
                <Link
                  key={c._id}
                  to={`/products?category=${c._id}`}
                  className={cn(
                    "group relative flex h-36 flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br p-4 text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl",
                    TILE_COLORS[i % TILE_COLORS.length],
                  )}
                >
                  <Icon className="absolute -bottom-4 -right-4 size-24 opacity-20 transition group-hover:rotate-12 group-hover:scale-110" />
                  <span className="grid size-11 place-items-center rounded-2xl bg-white/25 backdrop-blur">
                    <Icon className="size-6" />
                  </span>
                  <div>
                    <p className="font-display text-lg font-extrabold leading-tight">{c.name}</p>
                    <p className="text-xs font-semibold text-white/85">
                      {c.productCount} {c.productCount === 1 ? "product" : "products"}
                    </p>
                  </div>
                </Link>
              );
            })}
      </div>
    </section>
  );
}

function Rail({ eyebrow, title, icon, products, loading, to }) {
  if (!loading && !products?.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <SectionHeader eyebrow={eyebrow} title={title} to={to} icon={icon} />
      {/* Horizontal rail at every size: no orphaned cards when the count isn't a multiple of the columns */}
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-4 pt-1 sm:-mx-6 sm:gap-4 sm:px-6">
        {(loading ? Array.from({ length: 4 }) : products.slice(0, 10)).map((p, i) => (
          <div key={p?._id || i} className="w-44 shrink-0 snap-start sm:w-60 lg:w-[calc((100%-3rem)/4)]">
            {loading ? <ProductCardSkeleton /> : <ProductCard product={p} />}
          </div>
        ))}
      </div>
    </section>
  );
}

function SellerBanner() {
  const user = useUser();
  if (user) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-plum p-8 text-white sm:p-12">
        <div className="bg-dots absolute inset-0 opacity-20" />
        <div className="absolute -right-10 -top-10 size-72 rounded-full bg-brand opacity-60 blur-3xl" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-saffron">For sellers & delivery partners</p>
            <h2 className="mt-2 text-3xl font-extrabold sm:text-5xl">Grow your business on Bazaaro</h2>
            <p className="mt-4 max-w-xl text-white/80">
              List your products in minutes, reach shoppers everywhere, and manage orders from one
              simple dashboard. Have a vehicle? Earn by delivering orders in your city.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
            <Button size="xl" variant="brand" asChild>
              <Link to="/signup?role=seller">
                <Store /> Start selling
              </Link>
            </Button>
            <Button size="xl" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20" asChild>
              <Link to="/signup?role=transporter">
                <Truck /> Deliver with us
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { data, isLoading } = useQuery({ queryKey: ["home"], queryFn: catalogApi.home });
  const showcase = data?.bestsellers?.length >= 3 ? data.bestsellers : data?.newest || [];
  const empty = !isLoading && !data?.newest?.length;

  return (
    <>
      <Hero showcase={showcase} />
      <TrustStrip />
      <Categories />
      <Rail eyebrow="Limited time" title="Deals of the day" icon={Flame} products={data?.deals} loading={isLoading} to="/products?sort=price_asc" />
      <Rail eyebrow="Trending" title="Bestsellers" icon={Sparkles} products={data?.bestsellers} loading={isLoading} to="/products?sort=popular" />
      <Rail eyebrow="Just landed" title="New arrivals" products={data?.newest} loading={isLoading} to="/products?sort=newest" />
      <Rail eyebrow="Loved by shoppers" title="Top rated" icon={Star} products={data?.topRated} loading={isLoading} to="/products?sort=rating" />
      {empty && (
        <section className="mx-auto max-w-7xl px-4 pt-16 text-center sm:px-6">
          <p className="text-lg text-muted-foreground">Sellers are stocking the shelves. Check back soon!</p>
        </section>
      )}
      <SellerBanner />
    </>
  );
}
