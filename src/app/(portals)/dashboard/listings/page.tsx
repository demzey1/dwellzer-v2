// DWELLZER — Dashboard: My Listings
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { ListingRowActions } from "@/components/dashboard/ListingRowActions";
import { Building2, Plus } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "My Listings — Dwellzer" };

export default async function DashboardListingsPage() {
  const session = await auth();
  const userId  = session!.user.id;

  const listings = await prisma.realEstateListing.findMany({
    where:   { ownerId: userId },
    orderBy: { createdAt: "desc" },
  });

  const counts = {
    total:   listings.length,
    listed:  listings.filter((l) => l.status === "LISTED").length,
    pending: listings.filter((l) => l.status === "PENDING_APPROVAL").length,
    draft:   listings.filter((l) => l.status === "DRAFT").length,
    sold:    listings.filter((l) => l.status === "SOLD").length,
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">My Listings</h1>
          <p className="text-muted-foreground">
            {counts.total} total · {counts.listed} live · {counts.pending} pending · {counts.sold} sold
          </p>
        </div>
        <Link href="/dashboard/listings/new" className="btn-gold text-sm flex items-center gap-2 px-5 py-2.5">
          <Plus className="h-4 w-4" /> New Listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No listings yet"
          description="List a property to start selling or renting."
          action={
            <Link href="/dashboard/listings/new" className="btn-gold text-sm px-6 py-2.5">
              List a Property
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {listings.map((l) => (
            <div key={l.id} className="dwelzer-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h3 className="font-semibold text-white text-sm truncate">{l.title}</h3>
                  <Badge status={l.status} />
                  <Badge status={l.type} />
                  {l.isDemo && (
                    <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full">
                      DEMO
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {l.city}, {l.country} · Created {formatDate(l.createdAt)}
                  {l.soldAt && ` · Sold ${formatDate(l.soldAt)}`}
                </p>
                {l.status === "REJECTED" && l.rejectionReason && (
                  <p className="text-xs text-red-400 mt-1">Rejected: {l.rejectionReason}</p>
                )}
                {l.status === "REMOVED" && l.removedReason && (
                  <p className="text-xs text-red-400 mt-1">Removed: {l.removedReason}</p>
                )}
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="text-sm font-bold gold-text">
                  {formatCurrency(l.price.toString(), l.currency)}
                </span>
                {/* Only show actions for non-terminal statuses */}
                {l.status !== "SOLD" && l.status !== "REMOVED" && (
                  <ListingRowActions listingId={l.id} status={l.status} />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
