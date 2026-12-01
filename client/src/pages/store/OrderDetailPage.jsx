import { Link, useParams, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, MapPin, PartyPopper, Star, Truck, Wallet } from "lucide-react";
import { userApi } from "@/lib/endpoints";
import { formatDate, formatPrice, imageUrl, shortId } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { OrderTimeline, StatusBadge } from "@/components/shop/OrderStatus";
import { ErrorState, PageLoader } from "@/components/common/States";

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const [params] = useSearchParams();
  const justPlaced = params.get("placed") === "1";
  const qc = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["orders", orderId],
    queryFn: () => userApi.order(orderId),
  });
  const cancel = useMutation({
    mutationFn: () => userApi.cancelOrder(orderId),
    onSuccess: () => {
      toast.success("Order cancelled");
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["product"] });
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <PageLoader />;
  if (error) return <ErrorState className="mx-auto my-10 max-w-3xl" error={error} onRetry={refetch} />;

  const { order } = data;
  const canCancel = ["Placed", "Assigned"].includes(order.status);
  const delivered = order.status === "Delivered";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link to="/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All orders
      </Link>

      {justPlaced && (
        <div className="relative mt-6 overflow-hidden rounded-3xl bg-brand p-6 text-white sm:p-8">
          <div className="bg-dots absolute inset-0 opacity-40" />
          <div className="relative flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/25">
              <PartyPopper className="size-7" />
            </span>
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">Order placed! 🎉</h2>
              <p className="text-white/90">Thanks for shopping with Bazaaro. We'll keep this page updated as your order moves.</p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Order {shortId(order._id)}</h1>
          <p className="text-sm text-muted-foreground">Placed on {formatDate(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} className="px-3 py-1 text-sm" />
      </div>

      <section className="mt-6 rounded-3xl border bg-card p-5 sm:p-8">
        <OrderTimeline order={order} />
        {order.transporter && order.status !== "Delivered" && order.status !== "Cancelled" && (
          <p className="mt-6 flex items-center gap-2 rounded-2xl bg-muted p-3 text-sm">
            <Truck className="size-4 text-primary" />
            Your delivery partner is <b>{order.transporter.name}</b>
            {order.transporter.vehicleNum && <span className="text-muted-foreground">({order.transporter.vehicleNum})</span>}
          </p>
        )}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_300px]">
        <section className="rounded-3xl border bg-card p-5 sm:p-6">
          <h2 className="mb-2 text-xl font-bold">Items</h2>
          <ul className="divide-y">
            {order.orderItems.map((item) => {
              const id = item.product?._id || item.product;
              const name = item.product?.name || item.name || "Removed product";
              return (
                <li key={item._id} className="flex items-center gap-4 py-4">
                  <img src={imageUrl(item.product?.images?.[0] || item.image)} alt="" className="size-16 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    {item.product?._id ? (
                      <Link to={`/product/${id}`} className="line-clamp-2 font-semibold hover:text-primary">{name}</Link>
                    ) : (
                      <p className="line-clamp-2 font-semibold">{name}</p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {item.quantity} × {formatPrice(item.price)}
                    </p>
                    {delivered && item.product?._id && (
                      <Link
                        to={`/product/${id}#reviews`}
                        className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline"
                      >
                        <Star className="size-3.5" /> Rate & review
                      </Link>
                    )}
                  </div>
                  <p className="font-bold">{formatPrice(item.price * item.quantity)}</p>
                </li>
              );
            })}
          </ul>
          <div className="flex justify-between border-t pt-4 text-lg">
            <span className="font-bold">Total</span>
            <span className="font-display font-extrabold">{formatPrice(order.totalAmount)}</span>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-3xl border bg-card p-5">
            <h3 className="mb-2 flex items-center gap-2 font-bold">
              <MapPin className="size-4 text-primary" /> Delivering to
            </h3>
            <p className="font-semibold">{order.address.fullname}</p>
            <p className="text-sm text-muted-foreground">
              {order.address.addressLine}, {order.address.city}, {order.address.state} – {order.address.pincode}
            </p>
            <p className="mt-1 text-sm">📞 {order.address.phone}</p>
          </div>
          <div className="rounded-3xl border bg-card p-5">
            <h3 className="mb-1 flex items-center gap-2 font-bold">
              <Wallet className="size-4 text-primary" /> Payment
            </h3>
            <p className="text-sm text-muted-foreground">
              Cash on delivery{delivered ? " · Paid" : ` · Pay ${formatPrice(order.totalAmount)} on arrival`}
            </p>
          </div>
          {canCancel && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="w-full border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive">
                  Cancel order
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This can't be undone. You'll need to place a new order if you change your mind.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep order</AlertDialogCancel>
                  <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => cancel.mutate()}>
                    Yes, cancel it
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </aside>
      </div>
    </div>
  );
}
