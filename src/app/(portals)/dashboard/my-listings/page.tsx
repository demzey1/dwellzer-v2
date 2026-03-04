// DWELLZER — Dashboard: My Listings (Shortlets + Marketplace only)
// Regular users cannot list Real Estate — only shortlets and marketplace items
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { Plus, MapPin, ShoppingBag, Package, Clock, AlertTriangle } from "lucide-react";
import Link from "next/link";
import type { KycStatus } from "@prisma/client";

export const metadata = { title: "My Listings — Dwellzer" };

export default async function MyListingsPage() {
  const session   = await auth();
  const userId    = session!.user.id;
  const kycStatus = (session!.user as any).kycStatus as KycStatus;
  const kycOk     = kycStatus === "APPROVED";

  const [shortlets, marketplace] = await Promise.all([
    prisma.shortlet.findMany({
      where:   { ownerId: userId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.marketplaceItem.findMany({
      where:   { sellerId: userId },
      include: { auction: { select: { id: true, status: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const total = shortlets.length + marketplace.length;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">My Listings</h1>
          <p className="text-muted-foreground">{total} total — shortlets &amp; marketplace items</p>
        </div>
        <div className="flex gap-2">
          <Link
            href={kycOk ? "/dashboard/my-listings/new?type=shortlet" : "/dashboard/kyc"}
            className={`btn-outline text-sm flex items-center gap-2 px-4 py-2.5 ${!kycOk ? "opacity-60" : ""}`}
            title={!kycOk ? "KYC required" : ""}
          >
            <MapPin className="h-4 w-4" /> + Shortlet
          </Link>
          <Link
            href={kycOk ? "/dashboard/my-listings/new?type=marketplace" : "/dashboard/kyc"}
            className={`btn-gold text-sm flex items-center gap-2 px-4 py-2.5 ${!kycOk ? "opacity-60" : ""}`}
            title={!kycOk ? "KYC required" : ""}
          >
            <ShoppingBag className="h-4 w-4" /> + Marketplace Item
          </Link>
        </div>
      </div>

      {/* KYC warning */}
      {!kycOk && (
        <div className="flex items-start gap-3 bg-yellow-500/8 border border-yellow-500/25 rounded-xl p-4">
          <AlertTriangle className="h-5 w-5 text-yellow-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-yellow-400">KYC Required to List</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              You must complete identity verification before listing items.{" "}
              <Link href="/dashboard/kyc" className="text-gold hover:underline">Complete KYC →</Link>
            </p>
          </div>
        </div>
      )}

      {/* Permission note */}
      <div className="bg-navy-800/50 border border-border rounded-xl p-4 flex items-start gap-3">
        <Package className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground">
          As a user you can list <strong className="text-white">shortlets</strong> (Hotels &amp; Shortlets section) and <strong className="text-white">marketplace items</strong>.
          Real estate listings require agent/realtor verification — <Link href="/dashboard/settings" className="text-gold hover:underline">contact support</Link> to apply.
        </p>
      </div>

      {/* Shortlets */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <MapPin className="h-5 w-5 text-gold" /> Shortlets ({shortlets.length})
          </h2>
        </div>
        {shortlets.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No shortlets yet"
            description="List your apartment or holiday home to start earning."
            action={kycOk ? <Link href="/dashboard/my-listings/new?type=shortlet" className="btn-gold text-sm px-5 py-2.5">List a Shortlet</Link> : undefined}
          />
        ) : (
          <div className="space-y-3">
            {shortlets.map((s) => (
              <div key={s.id} className="dwelzer-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge status={s.status} />
                    {s.feeStatus === "UNPAID" && (
                      <span className="flex items-center gap-1 text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/25 px-2 py-0.5 rounded-full">
                        <Clock className="h-3 w-3" /> Fee pending
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-white text-sm truncate">{s.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {s.city} · {formatCurrency(s.pricePerNight.toString())}/night · Listed {formatDate(s.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {s.feeStatus === "UNPAID" && (
                    <Link href={`/dashboard/my-listings/fee?id=${s.id}&type=shortlet`} className="btn-gold text-xs px-3 py-1.5">Pay Fee</Link>
                  )}
                  <Link href={`/dashboard/my-listings/${s.id}/edit?type=shortlet`} className="btn-outline text-xs px-3 py-1.5">Edit</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Marketplace */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-gold" /> Marketplace ({marketplace.length})
          </h2>
        </div>
        {marketplace.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No marketplace items yet"
            description="Sell or auction items to buyers across Nigeria."
            action={kycOk ? <Link href="/dashboard/my-listings/new?type=marketplace" className="btn-gold text-sm px-5 py-2.5">List an Item</Link> : undefined}
          />
        ) : (
          <div className="space-y-3">
            {marketplace.map((m) => (
              <div key={m.id} className="dwelzer-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge status={m.status} />
                    {m.auction && <Badge status={m.auction.status} />}
                    {m.feeStatus === "UNPAID" && (
                      <span className="flex items-center gap-1 text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/25 px-2 py-0.5 rounded-full">
                        <Clock className="h-3 w-3" /> Fee pending
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-white text-sm truncate">{m.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {m.category} · {m.price ? formatCurrency(m.price.toString()) : "Auction"} · Listed {formatDate(m.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {m.feeStatus === "UNPAID" && (
                    <Link href={`/dashboard/my-listings/fee?id=${m.id}&type=marketplace`} className="btn-gold text-xs px-3 py-1.5">Pay Fee</Link>
                  )}
                  <Link href={`/dashboard/my-listings/${m.id}/edit?type=marketplace`} className="btn-outline text-xs px-3 py-1.5">Edit</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
