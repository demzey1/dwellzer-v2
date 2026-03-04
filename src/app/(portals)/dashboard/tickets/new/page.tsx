// DWELLZER — Open New Support Ticket
"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LifeBuoy } from "lucide-react";

const TICKET_CATEGORIES = [
  "Payment / Refund Issue",
  "Booking Problem",
  "Order Dispute",
  "KYC / Verification Issue",
  "Listing Problem",
  "Account Issue",
  "Fraud or Scam Report",
  "Other",
];

function NewTicketForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const router       = useRouter();
  const searchParams = useSearchParams();
  const orderId      = searchParams.get("orderId") ?? "";
  const bookingId    = searchParams.get("bookingId") ?? "";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true); setError("");
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/disputes", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          subject:     form.get("subject"),
          description: `[${form.get("category")}]\n\n${form.get("description")}`,
          orderId:     orderId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      router.push(`/dashboard/tickets/${json.data.id}`);
    } catch (err: any) {
      setError(err.message ?? "Failed to open ticket");
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="h-10 w-10 rounded-xl bg-gold/10 border border-gold/20 flex items-center justify-center">
          <LifeBuoy className="h-5 w-5 text-gold" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Open Support Ticket</h1>
          <p className="text-muted-foreground text-sm">Our team typically responds within 2–4 hours</p>
        </div>
      </div>

      {(orderId || bookingId) && (
        <div className="bg-gold/5 border border-gold/20 rounded-xl p-3 mb-6 text-sm text-muted-foreground">
          Linked to: {orderId ? `Order #${orderId.slice(0, 8)}` : `Booking #${bookingId.slice(0, 8)}`}
        </div>
      )}

      <div className="dwelzer-card p-6">
        {error && <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4 text-sm text-red-400">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">Category</label>
            <select name="category" required className="dwelzer-input w-full">
              <option value="">Select a category</option>
              {TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">Subject</label>
            <input name="subject" required maxLength={120} className="dwelzer-input w-full" placeholder="Brief description of your issue" />
          </div>
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">Details</label>
            <textarea name="description" required rows={5} className="dwelzer-input w-full resize-none" placeholder="Describe your issue in detail. Include relevant reference numbers, dates, and what you expected vs. what happened." />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => router.back()} className="btn-outline px-5 py-2.5 text-sm">Cancel</button>
            <button type="submit" disabled={loading} className="btn-gold flex-1 py-2.5 text-sm">
              {loading ? "Submitting…" : "Submit Ticket"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function NewTicketPage() {
  return <Suspense fallback={<div />}><NewTicketForm /></Suspense>;
}
