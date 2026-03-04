// DWELLZER — Admin Fee Form
"use client";
import { useState } from "react";
import { useToast } from "@/components/ui/Toaster";
import { Save } from "lucide-react";

interface Props {
  shortletFee:   string;
  marketplaceFee: string;
  currency:      string;
}

export function AdminFeeForm({ shortletFee, marketplaceFee, currency }: Props) {
  const [shortlet,   setShortlet]   = useState(shortletFee);
  const [marketplace, setMarketplace] = useState(marketplaceFee);
  const [curr,       setCurr]       = useState(currency);
  const [loading,    setLoading]    = useState(false);
  const { toast } = useToast();

  async function save() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/site-config", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          listing_fee_shortlet:    shortlet,
          listing_fee_marketplace: marketplace,
          listing_fee_currency:    curr,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast({ title: "Fees updated", variant: "success" });
    } catch (err: any) {
      toast({ title: err.message ?? "Update failed", variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-white block mb-1.5">Shortlet Listing Fee</label>
          <input type="number" min="0" value={shortlet} onChange={(e) => setShortlet(e.target.value)} className="dwelzer-input w-full" placeholder="5000" />
        </div>
        <div>
          <label className="text-sm font-medium text-white block mb-1.5">Marketplace Listing Fee</label>
          <input type="number" min="0" value={marketplace} onChange={(e) => setMarketplace(e.target.value)} className="dwelzer-input w-full" placeholder="2500" />
        </div>
      </div>
      <div>
        <label className="text-sm font-medium text-white block mb-1.5">Currency</label>
        <select value={curr} onChange={(e) => setCurr(e.target.value)} className="dwelzer-input w-full max-w-xs">
          <option value="NGN">NGN — Nigerian Naira</option>
          <option value="USD">USD — US Dollar</option>
          <option value="GBP">GBP — British Pound</option>
        </select>
      </div>
      <div className="flex items-center justify-between pt-2">
        <p className="text-xs text-muted-foreground">Changes take effect immediately for new listings.</p>
        <button onClick={save} disabled={loading} className="btn-gold flex items-center gap-2 px-5 py-2.5 text-sm">
          <Save className="h-4 w-4" /> {loading ? "Saving…" : "Save Fees"}
        </button>
      </div>
    </div>
  );
}
