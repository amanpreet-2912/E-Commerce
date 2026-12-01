// Shared product list for seller + admin: table on desktop, cards on mobile.
import { Link } from "react-router";
import { ExternalLink, Pencil, Trash2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPrice, imageUrl } from "@/lib/format";
import { ConfirmDialog, StockBadge } from "./common";

function Actions({ product, editTo, onDelete, deleteDescription }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button asChild variant="ghost" size="icon-sm" aria-label="View in store">
        <Link to={`/product/${product._id}`} target="_blank">
          <ExternalLink />
        </Link>
      </Button>
      {editTo && (
        <Button asChild variant="ghost" size="icon-sm" aria-label="Edit">
          <Link to={editTo(product)}>
            <Pencil />
          </Link>
        </Button>
      )}
      <ConfirmDialog
        title={`Delete "${product.name}"?`}
        description={deleteDescription || "This permanently removes the product and its reviews."}
        confirmLabel="Delete"
        onConfirm={() => onDelete(product)}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label="Delete" className="text-destructive hover:text-destructive">
            <Trash2 />
          </Button>
        }
      />
    </div>
  );
}

function PriceCell({ p }) {
  return (
    <div>
      <p className="font-bold">{formatPrice(p.price)}</p>
      {p.mrp > p.price && <p className="text-xs text-muted-foreground line-through">{formatPrice(p.mrp)}</p>}
    </div>
  );
}

function RatingCell({ p }) {
  if (!p.numReviews) return <span className="text-xs text-muted-foreground">No reviews</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold">
      <Star className="size-3.5 fill-saffron text-saffron" /> {p.rating?.toFixed(1)}
      <span className="text-xs font-normal text-muted-foreground">({p.numReviews})</span>
    </span>
  );
}

export default function ProductTable({ products, loading, showSeller, editTo, onDelete, deleteDescription }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <>
      {/* Desktop */}
      <div className="hidden overflow-hidden rounded-2xl border bg-card shadow-sm md:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="pl-4">Product</TableHead>
              {showSeller && <TableHead>Seller</TableHead>}
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead className="pr-4 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p) => (
              <TableRow key={p._id}>
                <TableCell className="pl-4">
                  <div className="flex items-center gap-3">
                    <img src={imageUrl(p.images?.[0])} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 max-w-64">
                      <p className="truncate font-semibold">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[p.category, p.subcategory].filter(Boolean).join(" › ")}
                      </p>
                    </div>
                  </div>
                </TableCell>
                {showSeller && (
                  <TableCell>
                    <p className="text-sm font-medium">{p.seller?.name || "—"}</p>
                    <p className="text-xs text-muted-foreground">{p.seller?.email}</p>
                  </TableCell>
                )}
                <TableCell>
                  <PriceCell p={p} />
                </TableCell>
                <TableCell>
                  <StockBadge stock={p.stock} />
                </TableCell>
                <TableCell>
                  <RatingCell p={p} />
                </TableCell>
                <TableCell className="pr-4">
                  <Actions product={p} editTo={editTo} onDelete={onDelete} deleteDescription={deleteDescription} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile */}
      <ul className="space-y-3 md:hidden">
        {products.map((p) => (
          <li key={p._id} className="flex gap-3 rounded-2xl border bg-card p-3 shadow-sm">
            <img src={imageUrl(p.images?.[0])} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-semibold">{p.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {showSeller ? p.seller?.name : [p.category, p.subcategory].filter(Boolean).join(" › ")}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="font-bold">{formatPrice(p.price)}</span>
                <StockBadge stock={p.stock} />
              </div>
              <div className="-mb-1 -mr-1 mt-1 flex items-center justify-between">
                <RatingCell p={p} />
                <Actions product={p} editTo={editTo} onDelete={onDelete} deleteDescription={deleteDescription} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
