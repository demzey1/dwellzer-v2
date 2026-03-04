// DWELLZER — Open Dispute Form (client component)
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toaster";
import { AlertTriangle } from "lucide-react";

interface Props {
  paidOrders:      { id: string; label: string }[];
  relatedListings: { id: string; label: string }[];
}

interface FormData {
  subject:     string;
  description: string;
  orderId:     string;
  listingId:   string;
}

export function OpenDisputeForm({ paidOrders, relatedListings }: Props) {
  const [loading, setLoading] = useState(false);
  const router  = useRouter();
  const { toast } = useToast();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    defaultValues: { orderId: "", listingId: "" },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/disputes", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          subject:     data.subject,
          description: data.description,
          orderId:     data.orderId   || undefined,
          listingId:   data.listingId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to open dispute");

      toast("Dispute opened — our team will review shortly", "success");
      router.push(`/dashboard/disputes/${json.data.id}`);
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="dwelzer-card p-6 space-y-5">
        {/* Advisory banner */}
        <div className="flex items-start gap-3 rounded-xl bg-yellow-900/10 border border-yellow-700/30 p-4">
          <AlertTriangle className="h-4 w-4 text-yellow-400 shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Please only open a dispute if you have a genuine unresolved issue. Frivolous disputes may
            affect your account standing. Our team aims to respond within 24–48 hours.
          </p>
        </div>

        {/* Subject */}
        <Input
          label="Subject"
          placeholder="e.g. Payment made but property not accessible"
          {...register("subject", {
            required:  "Subject is required",
            minLength: { value: 5, message: "At least 5 characters" },
            maxLength: { value: 150, message: "Maximum 150 characters" },
          })}
          error={errors.subject?.message}
        />

        {/* Description */}
        <div>
          <label className="text-sm font-medium text-white block mb-1.5">Description</label>
          <textarea
            rows={5}
            className="dwelzer-input w-full resize-none"
            placeholder="Describe the issue clearly — include dates, amounts, and what you've already tried to resolve it..."
            {...register("description", {
              required:  "Please describe the issue",
              minLength: { value: 20, message: "At least 20 characters" },
              maxLength: { value: 5000, message: "Maximum 5000 characters" },
            })}
          />
          {errors.description && (
            <p className="text-destructive text-xs mt-1">{errors.description.message}</p>
          )}
        </div>

        {/* Link to order (optional) */}
        {paidOrders.length > 0 && (
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">
              Related Order <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <select className="dwelzer-input w-full" {...register("orderId")}>
              <option value="">— No specific order —</option>
              {paidOrders.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
        )}

        {/* Link to listing (optional) */}
        {relatedListings.length > 0 && (
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">
              Related Listing <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <select className="dwelzer-input w-full" {...register("listingId")}>
              <option value="">— No specific listing —</option>
              {relatedListings.map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex justify-between mt-6">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          Submit Dispute
        </Button>
      </div>
    </form>
  );
}
