import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X, Check, Tags } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/common/States";
import { ConfirmDialog, ListSkeleton, PageHeader } from "@/components/dashboard/common";

function useCategoryMutation(fn, success) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      toast.success(success);
      qc.invalidateQueries({ queryKey: ["admin", "categories"] });
      qc.invalidateQueries({ queryKey: ["categories"] }); // storefront
      qc.invalidateQueries({ queryKey: ["seller", "categories"] });
    },
    onError: (e) => toast.error(e.message),
  });
}

/** A single input + button that submits a trimmed name. */
function InlineNameForm({ placeholder, onSubmit, pending, initial = "", submitLabel, onCancel, autoFocus }) {
  const [name, setName] = useState(initial);
  const trimmed = name.trim();
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (trimmed.length < 2) return toast.error("Name must be at least 2 characters");
        onSubmit(trimmed, () => setName(""));
      }}
    >
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} maxLength={50} autoFocus={autoFocus} className="h-9" />
      <Button type="submit" size="sm" className="h-9" disabled={pending || !trimmed}>
        {submitLabel}
      </Button>
      {onCancel && (
        <Button type="button" size="icon-sm" variant="ghost" className="size-9" onClick={onCancel} aria-label="Cancel">
          <X />
        </Button>
      )}
    </form>
  );
}

function CategoryCard({ category }) {
  const [editing, setEditing] = useState(false);
  const rename = useCategoryMutation(({ name }) => adminApi.editCategory(category._id, name), "Category renamed");
  const remove = useCategoryMutation(() => adminApi.deleteCategory(category._id), "Category deleted");
  const addSub = useCategoryMutation(({ name }) => adminApi.addSubcategory(category._id, name), "Subcategory added");
  const removeSub = useCategoryMutation((subId) => adminApi.deleteSubcategory(category._id, subId), "Subcategory deleted");

  return (
    <li className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white shadow-md shadow-primary/25">
          <Tags className="size-5" />
        </span>
        {editing ? (
          <div className="flex-1">
            <InlineNameForm
              initial={category.name}
              autoFocus
              pending={rename.isPending}
              submitLabel={<Check />}
              onCancel={() => setEditing(false)}
              onSubmit={(name) => rename.mutate({ name }, { onSuccess: () => setEditing(false) })}
            />
          </div>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-lg font-bold">{category.name}</h3>
              <p className="text-xs text-muted-foreground">
                {category.subcategories.length} subcategor{category.subcategories.length === 1 ? "y" : "ies"}
              </p>
            </div>
            <Button variant="ghost" size="icon-sm" aria-label="Rename category" onClick={() => setEditing(true)}>
              <Pencil />
            </Button>
            <ConfirmDialog
              title={`Delete "${category.name}"?`}
              description="Only empty categories can be deleted. Move or delete its products first."
              confirmLabel="Delete"
              onConfirm={() => remove.mutate()}
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label="Delete category" className="text-destructive hover:text-destructive">
                  <Trash2 />
                </Button>
              }
            />
          </>
        )}
      </div>

      <div className="mb-4 flex min-h-8 flex-wrap gap-2">
        {category.subcategories.length === 0 && (
          <p className="text-sm text-muted-foreground">No subcategories yet. Sellers need one to list products.</p>
        )}
        {category.subcategories.map((s) => (
          <span key={s._id} className="inline-flex items-center gap-1 rounded-full bg-secondary py-1 pl-3 pr-1 text-sm font-semibold text-secondary-foreground">
            {s.name}
            <ConfirmDialog
              title={`Delete "${s.name}"?`}
              description="Only subcategories without products can be deleted."
              confirmLabel="Delete"
              onConfirm={() => removeSub.mutate(s._id)}
              trigger={
                <button type="button" aria-label={`Delete ${s.name}`} className="grid size-5 place-items-center rounded-full transition hover:bg-primary hover:text-white">
                  <X className="size-3" />
                </button>
              }
            />
          </span>
        ))}
      </div>

      <div className="mt-auto border-t pt-4">
        <InlineNameForm
          placeholder="New subcategory"
          pending={addSub.isPending}
          submitLabel={<><Plus /> Add</>}
          onSubmit={(name, clear) => addSub.mutate({ name }, { onSuccess: clear })}
        />
      </div>
    </li>
  );
}

export default function AdminCategories() {
  const { data: categories = [], isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: adminApi.categories,
    select: (d) => d.categories,
  });
  const add = useCategoryMutation(({ name }) => adminApi.addCategory(name), "Category created");

  return (
    <>
      <PageHeader title="Categories" description="Organise the catalogue. Shoppers browse by these." />
      <div className="mb-6 rounded-2xl border bg-card p-4 shadow-sm sm:max-w-md">
        <p className="mb-2 text-sm font-semibold">Add a category</p>
        <InlineNameForm
          placeholder="e.g. Home & Kitchen"
          pending={add.isPending}
          submitLabel={<><Plus /> Create</>}
          onSubmit={(name, clear) => add.mutate({ name }, { onSuccess: clear })}
        />
      </div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <ListSkeleton rows={3} />
      ) : categories.length === 0 ? (
        <EmptyState icon={Tags} title="No categories yet" description="Create your first category above, then add subcategories to it." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((c) => (
            <CategoryCard key={c._id} category={c} />
          ))}
        </ul>
      )}
    </>
  );
}
