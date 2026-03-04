// DWELLZER — Admin: Platform Fee Management
import { prisma }       from "@/lib/prisma";
import { AdminFeeForm } from "@/components/admin/AdminFeeForm";
import { DollarSign }   from "lucide-react";

export const metadata = { title: "Fee Management — Admin" };

export default async function AdminFeesPage() {
  const configs = await prisma.siteConfig.findMany({
    where: { key: { in: ["listing_fee_shortlet", "listing_fee_marketplace", "listing_fee_currency"] } },
  });

  const cfg: Record<string, string> = {};
  for (const c of configs) cfg[c.key] = c.value;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <div className="h-10 w-10 rounded-xl bg-gold/10 border border-gold/20 flex items-center justify-center">
          <DollarSign className="h-5 w-5 text-gold" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Platform Fees</h1>
          <p className="text-muted-foreground text-sm">Manage listing fees charged to sellers</p>
        </div>
      </div>

      <div className="dwelzer-card p-6">
        <div className="bg-gold/5 border border-gold/20 rounded-xl p-4 mb-6">
          <p className="text-sm text-muted-foreground leading-relaxed">
            These fees are charged to users when they submit a listing for approval. Fees are collected via Paystack before the listing goes live. Changes take effect immediately for new listings.
          </p>
        </div>
        <AdminFeeForm
          shortletFee={cfg.listing_fee_shortlet ?? "5000"}
          marketplaceFee={cfg.listing_fee_marketplace ?? "2500"}
          currency={cfg.listing_fee_currency ?? "NGN"}
        />
      </div>
    </div>
  );
}
