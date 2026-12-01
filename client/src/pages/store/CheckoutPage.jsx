import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, MapPin, Plus, Wallet, Lock } from "lucide-react";
import { catalogApi, userApi } from "@/lib/endpoints";
import { useCart } from "@/hooks/useShop";
import { formatPrice, imageUrl } from "@/lib/format";
import { Button } from "@/components/ui/button";
import AddressForm from "@/components/shop/AddressForm";
import { PageLoader } from "@/components/common/States";
import OrderSummary from "@/components/shop/OrderSummary";
import { cartTotals } from "@/lib/cart";
import { cn } from "@/lib/utils";

function Step({ n, title, children }) {
  return (
    <section className="rounded-3xl border bg-card p-5 sm:p-6">
      <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">
        <span className="grid size-8 place-items-center rounded-full bg-brand font-sans text-sm font-extrabold text-white">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function CheckoutPage() {
  const [params] = useSearchParams();
  const buyId = params.get("buy");
  const buyQty = Math.max(1, Math.min(20, Number(params.get("qty")) || 1));
  const navigate = useNavigate();
  const qc = useQueryClient();

  const cartQuery = useCart();
  const buyQuery = useQuery({
    queryKey: ["product", buyId],
    queryFn: () => catalogApi.product(buyId),
    enabled: !!buyId,
  });
  const { data: addrData, isLoading: addrLoading } = useQuery({
    queryKey: ["addresses"],
    queryFn: userApi.addresses,
  });
  const addresses = addrData?.addresses || [];

  // Derived: fall back to the default address, and show the form when there are none
  const [picked, setSelected] = useState(null);
  const [addingNew, setAdding] = useState(false);
  const selected = addresses.some((a) => a._id === picked)
    ? picked
    : ((addresses.find((a) => a.default) || addresses[0])?._id ?? null);
  const adding = addingNew || (!addrLoading && addresses.length === 0);

  const addAddress = useMutation({
    mutationFn: userApi.addAddress,
    onSuccess: (d) => {
      qc.setQueryData(["addresses"], d);
      setSelected(d.addresses.at(-1)._id);
      setAdding(false);
      toast.success("Address saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const placeOrder = useMutation({
    mutationFn: () =>
      buyId
        ? userApi.buyNow({ productId: buyId, quantity: buyQty, addressId: selected })
        : userApi.checkout({ addressId: selected }),
    onSuccess: (d) => {
      navigate(`/orders/${d.order._id}?placed=1`, { replace: true });
      qc.invalidateQueries({ queryKey: ["cart"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["product"] });
      qc.invalidateQueries({ queryKey: ["home"] });
    },
    onError: (e) => toast.error(e.message),
  });

  // Line items in a common shape for both modes
  const items = buyId
    ? buyQuery.data
      ? [{ product: buyQuery.data.product, quantity: buyQty }]
      : []
    : cartQuery.data?.cartItems || [];

  if ((buyId ? buyQuery.isLoading : cartQuery.isLoading) || addrLoading) return <PageLoader />;
  // After a successful order the cart empties; don't bounce to /cart while
  // we're navigating to the confirmation page.
  if (!buyId && items.length === 0 && placeOrder.isIdle) return <Navigate to="/cart" replace />;
  if (buyId && !buyQuery.data) {
    return (
      <p className="mx-auto max-w-7xl px-6 py-16 text-center">
        This product is unavailable. <Link className="font-bold text-primary" to="/products">Keep shopping</Link>
      </p>
    );
  }

  const totals = cartTotals(items);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-extrabold">Checkout</h1>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Step n={1} title="Delivery address">
            {addresses.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => (
                  <button
                    key={a._id}
                    type="button"
                    onClick={() => setSelected(a._id)}
                    className={cn(
                      "relative rounded-2xl border-2 p-4 text-left transition hover:border-primary/40",
                      selected === a._id ? "border-primary bg-secondary/50" : "border-border",
                    )}
                  >
                    {selected === a._id && (
                      <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-primary text-white">
                        <Check className="size-4" />
                      </span>
                    )}
                    <p className="flex items-center gap-2 font-bold">
                      <MapPin className="size-4 text-primary" /> {a.fullname}
                      {a.default && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold">Default</span>}
                    </p>
                    <p className="mt-1.5 pr-6 text-sm text-muted-foreground">
                      {a.addressLine}, {a.city}, {a.state} – {a.pincode}
                    </p>
                    <p className="mt-1 text-sm font-medium">📞 {a.phone}</p>
                  </button>
                ))}
              </div>
            )}
            {adding ? (
              <div className={cn(addresses.length > 0 && "mt-5 border-t pt-5")}>
                <AddressForm
                  onSubmit={(data) => addAddress.mutate(data)}
                  pending={addAddress.isPending}
                  submitLabel="Save & deliver here"
                  onCancel={addresses.length ? () => setAdding(false) : undefined}
                />
              </div>
            ) : (
              <Button variant="outline" className="mt-4" onClick={() => setAdding(true)}>
                <Plus /> Add a new address
              </Button>
            )}
          </Step>

          <Step n={2} title="Review items">
            <ul className="divide-y">
              {items.map(({ product, quantity }) => (
                <li key={product._id} className="flex items-center gap-4 py-3">
                  <img src={imageUrl(product.images?.[0])} alt="" className="size-16 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-semibold">{product.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {quantity} × {formatPrice(product.price)}
                    </p>
                  </div>
                  <p className="font-bold">{formatPrice(product.price * quantity)}</p>
                </li>
              ))}
            </ul>
          </Step>

          <Step n={3} title="Payment">
            <div className="flex items-center gap-4 rounded-2xl border-2 border-primary bg-secondary/50 p-4">
              <span className="grid size-11 place-items-center rounded-xl bg-brand text-white">
                <Wallet className="size-5" />
              </span>
              <div>
                <p className="font-bold">Cash on delivery</p>
                <p className="text-sm text-muted-foreground">Pay {formatPrice(totals.subtotal)} when your order arrives</p>
              </div>
              <Check className="ml-auto size-5 text-primary" />
            </div>
          </Step>
        </div>

        <div className="lg:sticky lg:top-40">
          <OrderSummary {...totals}>
            <Button
              variant="brand"
              size="xl"
              className="mt-5 w-full"
              disabled={!selected || adding || placeOrder.isPending}
              onClick={() => placeOrder.mutate()}
            >
              <Lock /> {placeOrder.isPending ? "Placing order…" : `Place order · ${formatPrice(totals.subtotal)}`}
            </Button>
            {!selected && <p className="mt-2 text-center text-xs text-muted-foreground">Add a delivery address to continue</p>}
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
