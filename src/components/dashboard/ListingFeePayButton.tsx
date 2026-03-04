// DWELLZER — ListingFeePayButton
// Opens Paystack inline modal for listing fee payment
// On success: calls /api/v1/listings/fee-paid → sets feeStatus=PAID, submits for approval
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";

interface Props {
  listingId:   string;
  listingType: "shortlet" | "marketplace";
  feeAmount:   number;
  feeCurrency: string;
  userEmail:   string;
}

declare global {
  interface Window {
    PaystackPop: {
      setup: (opts: Record<string, unknown>) => { openIframe: () => void };
    };
  }
}

export function ListingFeePayButton({ listingId, listingType, feeAmount, feeCurrency, userEmail }: Props) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  function openPaystack() {
    setLoading(true);
    const ref = `DWZFEE-${listingId.slice(0, 8)}-${Date.now()}`;

    if (typeof window === "undefined" || !window.PaystackPop) {
      // Load Paystack script dynamically
      const script   = document.createElement("script");
      script.src     = "https://js.paystack.co/v1/inline.js";
      script.onload  = () => initPaystack(ref);
      script.onerror = () => { setLoading(false); alert("Failed to load payment gateway."); };
      document.head.appendChild(script);
    } else {
      initPaystack(ref);
    }
  }

  function initPaystack(ref: string) {
    const handler = window.PaystackPop.setup({
      key:       process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "",
      email:     userEmail,
      amount:    feeAmount * 100,  // Paystack expects kobo
      currency:  feeCurrency,
      reference: ref,
      metadata:  { listingId, listingType, type: "LISTING_FEE" },
      onClose:   () => setLoading(false),
      callback:  async (response: { reference: string }) => {
        try {
          const res = await fetch("/api/v1/listings/fee-paid", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ listingId, listingType, paystackRef: response.reference }),
          });
          const json = await res.json();
          if (json.success) {
            router.push(`/dashboard/my-listings?success=fee_paid`);
          } else {
            alert("Payment recorded but listing update failed. Contact support.");
          }
        } catch {
          alert("Payment complete. Please refresh your listings page.");
        } finally {
          setLoading(false);
        }
      },
    });
    handler.openIframe();
  }

  return (
    <button
      onClick={openPaystack}
      disabled={loading}
      className="btn-gold w-full flex items-center justify-center gap-2 py-3.5 text-sm font-semibold"
    >
      <CreditCard className="h-4 w-4" />
      {loading ? "Opening payment…" : "Pay with Paystack"}
    </button>
  );
}
