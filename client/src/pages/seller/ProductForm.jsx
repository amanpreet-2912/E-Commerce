import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, X, ArrowLeft, Loader2, Star } from "lucide-react";
import { sellerApi } from "@/lib/endpoints";
import { discountPercent, imageUrl } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ErrorState } from "@/components/common/States";
import { PageHeader } from "@/components/dashboard/common";

const MAX_IMAGES = 5;
const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

const optionalNumber = z.preprocess(
  (v) => (v === "" || v == null ? undefined : Number(v)),
  z.number({ error: "Enter a number" }).positive("Must be greater than 0").optional(),
);

const schema = z
  .object({
    name: z.string().trim().min(2, "Name is too short").max(150),
    description: z.string().trim().max(5000, "Description is too long"),
    price: z.coerce.number({ error: "Enter a price" }).positive("Price must be greater than 0"),
    mrp: optionalNumber,
    stock: z.coerce.number({ error: "Enter stock" }).int("Whole numbers only").min(0, "Can't be negative"),
    categoryId: z.string().min(1, "Choose a category"),
    subcategoryId: z.string().min(1, "Choose a subcategory"),
  })
  .refine((d) => d.mrp === undefined || d.mrp >= d.price, {
    path: ["mrp"],
    message: "MRP can't be lower than the selling price",
  });

function FieldError({ error }) {
  return error ? <p className="text-sm font-medium text-destructive">{error.message}</p> : null;
}

export default function ProductForm() {
  const { productId } = useParams();
  const isEdit = Boolean(productId);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fileInput = useRef(null);

  const [existing, setExisting] = useState([]); // stored image paths kept on edit
  const [added, setAdded] = useState([]); // { file, url }
  const [dragging, setDragging] = useState(false);
  const [imageError, setImageError] = useState("");
  const addedRef = useRef(added);
  addedRef.current = added;
  useEffect(() => () => addedRef.current.forEach((a) => URL.revokeObjectURL(a.url)), []);

  const categories = useQuery({
    queryKey: ["seller", "categories"],
    queryFn: sellerApi.categories,
    select: (d) => d.categories,
    staleTime: 5 * 60 * 1000,
  });
  const product = useQuery({
    queryKey: ["seller", "product", productId],
    queryFn: () => sellerApi.product(productId),
    select: (d) => d.product,
    enabled: isEdit,
  });

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "", price: "", mrp: "", stock: "", categoryId: "", subcategoryId: "" },
  });

  useEffect(() => {
    const p = product.data;
    if (!p) return;
    reset({
      name: p.name,
      description: p.description || "",
      price: p.price,
      mrp: p.mrp ?? "",
      stock: p.stock,
      categoryId: String(p.categoryId?._id ?? p.categoryId),
      subcategoryId: String(p.subcategoryId),
    });
    setExisting(p.images || []);
  }, [product.data, reset]);

  const categoryId = watch("categoryId");
  const subcategories = categories.data?.find((c) => c._id === categoryId)?.subcategories || [];
  const off = discountPercent(Number(watch("price")), Number(watch("mrp")));
  const total = existing.length + added.length;

  function addFiles(fileList) {
    const files = [...fileList];
    const room = MAX_IMAGES - total;
    const errs = [];
    const ok = [];
    for (const f of files) {
      if (!TYPES.includes(f.type)) errs.push(`${f.name}: unsupported type`);
      else if (f.size > MAX_SIZE) errs.push(`${f.name}: larger than 5 MB`);
      else if (ok.length >= room) errs.push(`Max ${MAX_IMAGES} images`);
      else ok.push({ file: f, url: URL.createObjectURL(f) });
    }
    if (ok.length) setAdded((a) => [...a, ...ok]);
    setImageError([...new Set(errs)].join(" · "));
  }

  function removeAdded(i) {
    setAdded((a) => {
      URL.revokeObjectURL(a[i].url);
      return a.filter((_, idx) => idx !== i);
    });
  }

  const save = useMutation({
    mutationFn: (values) => {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => {
        if (v !== undefined && v !== "") fd.append(k, String(v));
      });
      added.forEach((a) => fd.append("images", a.file));
      if (isEdit) {
        fd.append("keepImages", JSON.stringify(existing));
        return sellerApi.updateProduct(productId, fd);
      }
      return sellerApi.createProduct(fd);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Product updated" : "Product published 🎉");
      qc.invalidateQueries({ queryKey: ["seller"] });
      navigate("/seller/products");
    },
    onError: (e) => toast.error(e.message),
  });

  const onSubmit = (values) => {
    if (total === 0) {
      setImageError("Add at least one image");
      return;
    }
    save.mutate(values);
  };

  if (isEdit && product.error) return <ErrorState error={product.error} onRetry={product.refetch} />;
  if (isEdit && product.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={isEdit ? "Edit product" : "Add a new product"}
        description={isEdit ? product.data?.name : "Great photos and a clear description sell faster."}
        actions={
          <Button asChild variant="ghost">
            <Link to="/seller/products">
              <ArrowLeft /> Back to products
            </Link>
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-5" noValidate>
        {/* Images */}
        <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6 lg:col-span-2">
          <h2 className="text-lg font-bold">Photos</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Up to {MAX_IMAGES} images, 5 MB each. The first one is the cover.
          </p>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            disabled={total >= MAX_IMAGES}
            className={cn(
              "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition",
              dragging ? "border-primary bg-secondary" : "border-input hover:border-primary/50 hover:bg-muted/50",
              total >= MAX_IMAGES && "cursor-not-allowed opacity-50",
            )}
          >
            <span className="grid size-12 place-items-center rounded-xl bg-brand text-white shadow-lg shadow-primary/30">
              <ImagePlus className="size-6" />
            </span>
            <span className="font-semibold">Drop images here or click to upload</span>
            <span className="text-xs text-muted-foreground">
              JPG, PNG, WEBP, AVIF or GIF · {total}/{MAX_IMAGES}
            </span>
          </button>
          <input
            ref={fileInput}
            type="file"
            accept={TYPES.join(",")}
            multiple
            hidden
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          {imageError && <p className="mt-2 text-sm font-medium text-destructive">{imageError}</p>}

          {total > 0 && (
            <ul className="mt-4 grid grid-cols-3 gap-3">
              {[
                ...existing.map((src, i) => ({ key: src, src: imageUrl(src), onRemove: () => setExisting((e) => e.filter((_, idx) => idx !== i)) })),
                ...added.map((a, i) => ({ key: a.url, src: a.url, onRemove: () => removeAdded(i), isNew: true })),
              ].map((img, i) => (
                <li key={img.key} className="group relative aspect-square overflow-hidden rounded-xl border bg-muted">
                  <img src={img.src} alt="" className="size-full object-cover" />
                  {i === 0 && (
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-plum/85 px-2 py-0.5 text-[10px] font-bold text-white">
                      <Star className="size-3 fill-current" /> Cover
                    </span>
                  )}
                  {img.isNew && (
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-saffron px-1.5 text-[10px] font-bold text-plum">
                      New
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={img.onRemove}
                    aria-label="Remove image"
                    className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-white/90 text-plum shadow transition hover:bg-destructive hover:text-white"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Details */}
        <section className="space-y-5 rounded-2xl border bg-card p-4 shadow-sm sm:p-6 lg:col-span-3">
          <h2 className="text-lg font-bold">Details</h2>
          <div className="space-y-2">
            <Label htmlFor="name">Product name</Label>
            <Input id="name" placeholder="e.g. Handwoven cotton kurta" aria-invalid={!!errors.name} {...register("name")} />
            <FieldError error={errors.name} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={5}
              placeholder="Material, size, what's in the box, care instructions…"
              aria-invalid={!!errors.description}
              {...register("description")}
            />
            <FieldError error={errors.description} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="price">Selling price (₹)</Label>
              <Input id="price" type="number" inputMode="decimal" min="0" step="any" aria-invalid={!!errors.price} {...register("price")} />
              <FieldError error={errors.price} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mrp">
                MRP (₹) <span className="font-normal text-muted-foreground">optional</span>
              </Label>
              <Input id="mrp" type="number" inputMode="decimal" min="0" step="any" aria-invalid={!!errors.mrp} {...register("mrp")} />
              {off > 0 && !errors.mrp && <p className="text-sm font-bold text-success">Shows as {off}% off</p>}
              <FieldError error={errors.mrp} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="stock">Stock</Label>
              <Input id="stock" type="number" inputMode="numeric" min="0" step="1" aria-invalid={!!errors.stock} {...register("stock")} />
              <FieldError error={errors.stock} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Category</Label>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(v) => {
                      field.onChange(v);
                      setValue("subcategoryId", "");
                    }}
                    disabled={categories.isLoading}
                  >
                    <SelectTrigger className="h-10 w-full rounded-xl" aria-invalid={!!errors.categoryId}>
                      <SelectValue placeholder={categories.isLoading ? "Loading…" : "Choose a category"} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.data?.map((c) => (
                        <SelectItem key={c._id} value={c._id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError error={errors.categoryId} />
              {categories.data?.length === 0 && (
                <p className="text-sm text-muted-foreground">No categories yet. Ask an admin to add some.</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Subcategory</Label>
              <Controller
                control={control}
                name="subcategoryId"
                render={({ field }) => (
                  <Select value={field.value ?? ""} onValueChange={field.onChange} disabled={!categoryId}>
                    <SelectTrigger className="h-10 w-full rounded-xl" aria-invalid={!!errors.subcategoryId}>
                      <SelectValue placeholder={categoryId ? "Choose a subcategory" : "Pick a category first"} />
                    </SelectTrigger>
                    <SelectContent>
                      {subcategories.map((s) => (
                        <SelectItem key={s._id} value={s._id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError error={errors.subcategoryId} />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" size="lg" onClick={() => navigate("/seller/products")}>
              Cancel
            </Button>
            <Button type="submit" variant="brand" size="lg" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {isEdit ? "Save changes" : "Publish product"}
            </Button>
          </div>
        </section>
      </form>
    </>
  );
}
