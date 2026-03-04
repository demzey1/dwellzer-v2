// DWELLZER — Listing Fee Payment Page
// Shown when feeStatus === "UNPAID" before listing can go PENDING_APPROVAL
import { auth }   from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { ListingFeePayButton } from "@/components/dashboard/ListingFeePayButton";
import { Shield, Info } from "lucide-react";

async function getListingAndFee(id: string, type: string, userId: string) {
  const feeKey = type === "shortlet" ? "listing_fee_shortlet" : "listing_fee_marketplace";
  const currencyKey = "listing_fee_currency";

  const [feeConfig, currencyConfig] = await Promise.all([
    prisma.siteConfig.findUnique({ where: { key: feeKey } }),
    prisma.siteConfig.findUnique({ where: { key: currencyKey } }),
  ]);

  const feeAmount  = parseInt(feeConfig?.value ?? "5000", 10);
  const feeCurrency = currencyConfig?.value ?? "NGN";

  if (type === "shortlet") {
    const s = await prisma.shortlet.findUnique({ where: { id, ownerId: userId } });
    if (!s) return null;
    return { title: s.title, feeAmount, feeCurrency, listingId: s.id, listingType: "shortlet" as const };
  } else {
    const m = await prisma.marketplaceItem.findUnique({ where: { id, sellerId: userId } });
    if (!m) return null;
    return { title: m.title, feeAmount, feeCurrency, listingId: m.id, listingType: "marketplace" as const };
  }
}

export default async function ListingFeePage({ searchParams }: { searchParams: Record<string, string> }) {
  const session = await auth();
  if (!session) redirect("/login");

  const { id, type } = searchParams;
  if (!id || !type) notFound();

  const data = await getListingAndFee(id, type, session.user.id);
  if (!data) notFound();

  const formattedFee = new Intl.NumberFormat("en-NG", {
    style:    "currency",
    currency: data.feeCurrency,
    maximumFractionDigits: 0,
  }).format(data.feeAmount);

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="font-display text-3xl font-bold text-white mb-2">Listing Fee</h1>
      <p className="text-muted-foreground mb-8">Pay the platform fee to publish your listing.</p>

      <div className="dwelzer-card p-6 space-y-6">
        {/* Listing preview */}
        <div className="bg-navy-800/60 border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wide">Listing</p>
          <p className="font-semibold text-white truncate">{data.title}</p>
          <p className="text-xs text-muted-foreground mt-1 capitalize">{data.listingType}</p>
        </div>

        {/* Fee breakdown */}
        <div>
          <div className="flex items-center justify-between py-3 border-b border-border">
            <span className="text-sm text-muted-foreground">Platform listing fee</span>
            <span className="text-sm font-semibold text-white">{formattedFee}</span>
          </div>
          <div className="flex items-center justify-between py-3">
            <span className="text-sm font-semibold text-white">Total due today</span>
            <span className="text-xl font-bold gold-text">{formattedFee}</span>
          </div>
        </div>

        {/* Info */}
        <div className="flex gap-3 bg-gold/5 border border-gold/20 rounded-xl p-3">
          <Info className="h-4 w-4 text-gold mt-0.5 shrink-0" />
          <div className="text-xs text-muted-foreground leading-relaxed space-y-1">
            <p>• This fee is paid to Dwellzer to review and publish your listing.</p>
            <p>• Your listing will be active once our team approves it (usually within 24h).</p>
            <p>• Fee is non-refundable after listing goes live.</p>
          </div>
        </div>

        {/* Pay button — triggers Paystack */}
        <ListingFeePayButton
          listingId={data.listingId}
          listingType={data.listingType}
          feeAmount={data.feeAmount}
          feeCurrency={data.feeCurrency}
          userEmail={session.user.email!}
        />

        {/* Security badge */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Shield className="h-3.5 w-3.5 text-gold" />
          Secured by Paystack · All transactions encrypted
        </div>
      </div>
    </div>
  );
}
