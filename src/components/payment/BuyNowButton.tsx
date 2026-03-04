// DWELLZER — Buy Now Button (client component)
// Calls POST /api/v1/orders → gets authorizationUrl → redirects to Paystack
"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";
import { ShoppingBag } from "lucide-react";

interface Props {
  listingId: string;
  price:     string;   // formatted string, e.g. "₦25,000,000"
  currency:  string;
}

export function BuyNowButton({ listingId, price, currency }: Props) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function handleBuyNow() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/orders", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ listingId }),
      });
      const json = await res.json();

      if (!res.ok) {
        // 409 with orderId = duplicate order (already paid or pending)
        if (res.status === 409 && json.orderId) {
          toast(json.error, "info");
          return;
        }
        throw new Error(json.error ?? "Failed to create order");
      }

      // Redirect to Paystack checkout page
      window.location.href = json.authorizationUrl;
    } catch (err: any) {
      toast(err.message ?? "Payment initiation failed", "error");
      setLoading(false);
    }
    // Don't setLoading(false) on success — page is navigating away
  }

  return (
    <Button
      className="w-full"
      loading={loading}
      onClick={handleBuyNow}
    >
      <ShoppingBag className="h-4 w-4 mr-2" />
      Buy Now — {price}
    </Button>
  );
}
