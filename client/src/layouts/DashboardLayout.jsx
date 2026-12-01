import { NavLink, Outlet, useLocation, Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  ShoppingBag,
  UserCog,
  ShieldCheck,
  Tags,
  Users,
  Truck,
  LogOut,
  Store,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import Logo from "@/components/common/Logo";
import { adminApi } from "@/lib/endpoints";
import { initials } from "@/lib/format";
import { useLogout, useUser } from "@/hooks/useShop";

const NAV = {
  seller: {
    label: "Seller Hub",
    items: [
      { to: "/seller", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/seller/products", label: "Products", icon: Package, end: true },
      { to: "/seller/products/new", label: "Add product", icon: PackagePlus },
      { to: "/seller/orders", label: "Orders", icon: ShoppingBag },
      { to: "/seller/account", label: "Account", icon: UserCog },
    ],
  },
  admin: {
    label: "Admin",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/admin/requests", label: "Approvals", icon: ShieldCheck, badge: "pending" },
      { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { to: "/admin/products", label: "Products", icon: Package },
      { to: "/admin/categories", label: "Categories", icon: Tags },
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/account", label: "Account", icon: UserCog },
    ],
  },
  transporter: {
    label: "Delivery partner",
    items: [
      { to: "/transporter", label: "Deliveries", icon: Truck, end: true },
      { to: "/transporter/account", label: "Account", icon: UserCog },
    ],
  },
};

const TITLES = {
  "/seller/products/new": "Add product",
};

function pageTitle(pathname, items) {
  if (TITLES[pathname]) return TITLES[pathname];
  if (/\/products\/[^/]+\/edit$/.test(pathname)) return "Edit product";
  const match = [...items]
    .sort((a, b) => b.to.length - a.to.length)
    .find((i) => pathname === i.to || pathname.startsWith(i.to + "/"));
  return match?.label || "Dashboard";
}

function NavItems({ role }) {
  const { setOpenMobile } = useSidebar();
  const { data: pending } = useQuery({
    queryKey: ["admin", "pending"],
    queryFn: adminApi.pending,
    enabled: role === "admin",
    select: (d) => d.users?.length || 0,
  });

  return (
    <SidebarMenu className="gap-1">
      {NAV[role].items.map((item) => (
        <SidebarMenuItem key={item.to}>
          <NavLink to={item.to} end={item.end} onClick={() => setOpenMobile(false)}>
            {({ isActive }) => (
              <SidebarMenuButton
                asChild={false}
                isActive={isActive}
                size="lg"
                tooltip={item.label}
                className="h-11 rounded-xl px-3 font-semibold text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white data-[active=true]:bg-brand data-[active=true]:text-white data-[active=true]:shadow-lg data-[active=true]:shadow-primary/30"
              >
                <item.icon className="size-5" />
                <span>{item.label}</span>
              </SidebarMenuButton>
            )}
          </NavLink>
          {item.badge === "pending" && pending > 0 && (
            <SidebarMenuBadge className="top-3 rounded-full bg-saffron px-1.5 text-plum">
              {pending}
            </SidebarMenuBadge>
          )}
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

export default function DashboardLayout({ role }) {
  const user = useUser();
  const logout = useLogout();
  const { pathname } = useLocation();
  const nav = NAV[role];

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="offcanvas" className="border-r-0">
        <SidebarHeader className="px-4 pb-2 pt-5">
          <Logo light to={nav.items[0].to} />
        </SidebarHeader>
        <SidebarContent className="px-2">
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs uppercase tracking-widest text-sidebar-foreground/50">
              {nav.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <NavItems role={role} />
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-3">
          <div className="flex items-center gap-3 rounded-2xl bg-sidebar-accent p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand font-bold text-white">
              {initials(user?.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{user?.name}</p>
              <p className="truncate text-xs text-sidebar-foreground/60">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              className="grid size-9 place-items-center rounded-lg text-sidebar-foreground/70 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-w-0 bg-muted/40">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger className="-ml-1" />
          <div className="h-6 w-px bg-border" />
          <p className="truncate font-display text-lg font-bold">{pageTitle(pathname, nav.items)}</p>
          <div className="ml-auto">
            <Button asChild variant="outline" size="sm">
              <Link to="/">
                <Store /> <span className="hidden sm:inline">View store</span>
              </Link>
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
