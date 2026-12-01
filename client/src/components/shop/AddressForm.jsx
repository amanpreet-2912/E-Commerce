import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const addressSchema = z.object({
  fullname: z.string().trim().min(2, "Enter the recipient's name"),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  addressLine: z.string().trim().min(5, "Enter house no., street and area"),
  city: z.string().trim().min(2, "Enter a city"),
  state: z.string().trim().min(2, "Enter a state"),
  pincode: z.string().trim().regex(/^\d{6}$/, "Pincode must be 6 digits"),
});

const FIELDS = [
  ["fullname", "Full name", "sm:col-span-1", { autoComplete: "name" }],
  ["phone", "Mobile number", "sm:col-span-1", { inputMode: "numeric", autoComplete: "tel", maxLength: 10 }],
  ["addressLine", "House no., street, area", "sm:col-span-2", { autoComplete: "street-address" }],
  ["city", "City", "", { autoComplete: "address-level2" }],
  ["state", "State", "", { autoComplete: "address-level1" }],
  ["pincode", "Pincode", "", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 6 }],
];

export default function AddressForm({ onSubmit, submitLabel = "Save address", pending, onCancel }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(addressSchema) });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      {FIELDS.map(([name, label, span, extra]) => (
        <div key={name} className={span}>
          <Label htmlFor={`addr-${name}`} className="mb-1.5">
            {label}
          </Label>
          <Input id={`addr-${name}`} aria-invalid={!!errors[name]} {...extra} {...register(name)} />
          {errors[name] && <p className="mt-1 text-xs font-medium text-destructive">{errors[name].message}</p>}
        </div>
      ))}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" variant="brand" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
