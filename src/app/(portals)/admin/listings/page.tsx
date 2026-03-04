// DWELLZER — Admin Listings (all statuses, full actions, bulk demo remove)
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/rbac";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { ListingModerationActions } from "@/components/admin/ListingModerationActions";
import { BulkRemoveDemoButton } from "@/components/admin/BulkRemoveDemoButton";
import type { UserRole } from "@prisma/client";

export const metadata = { title: "Listings — Dwellzer Admin" };

export default async function AdminListingsPage() {
  const session = await auth();
  const role = (session?.user as any)?.role as UserRole;
  if (!session || !isAdmin(role)) redirect("/dashboard/overview");

  const [pending, active, demoCount] = await Promise.all([
    prisma.realEstateListing.findMany({
      where:   { status: "PENDING_APPROVAL" },
      include: { owner: { select: { id: true, name: true, tier: true, kycStatus: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.realEstateListing.findMany({
      where:   { status: { in: ["LISTED", "SOLD", "DELISTED"] } },
      include: { owner: { select: { id: true, name: true, tier: true, kycStatus: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.realEstateListing.count({ where: { isDemo: true, status: { not: "SOLD" } } }),
  ]);

  function ListingRow({ listing }: { listing: typeof pending[0] }) {
    return (
      <div className="dwelzer-card p-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h3 className="font-semibold text-white text-sm truncate">{listing.title}</h3>
              <Badge status={listing.status} />
              <Badge status={listing.type} />
              {listing.isDemo && (
                <span className="text-xs bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full">
                  DEMO
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-1">
              {listing.address}, {listing.city}, {listing.country}
            </p>
            <p className="text-sm text-gold font-medium mb-2">
              {formatCurrency(listing.price.toString(), listing.currency)}
              {listing.type === "RENT" && "/month"}
            </p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              <span>Owner: {listing.owner.name ?? "Unknown"}</span>
              <Badge status={listing.owner.tier} />
              {listing.owner.kycStatus === "APPROVED" && <span className="text-green-400">✓ KYC</span>}
              <span>Created: {formatDate(listing.createdAt)}</span>
              {listing.soldAt && <span className="text-blue-400">Sold: {formatDate(listing.soldAt)}</span>}
            </div>
          </div>
          <ListingModerationActions listingId={listing.id} currentStatus={listing.status} />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header + bulk remove */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Listings</h1>
          <p className="text-muted-foreground mt-1">
            {pending.length} pending · {active.length} active/sold
            {demoCount > 0 && ` · ${demoCount} demo listings`}
          </p>
        </div>
        {demoCount > 0 && <BulkRemoveDemoButton demoCount={demoCount} />}
      </div>

      {/* Pending approval */}
      {pending.length > 0 && (
        <section>
          <h2 className="font-semibold text-white mb-3">
            Pending Approval
            <span className="ml-2 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full">
              {pending.length}
            </span>
          </h2>
          <div className="space-y-3">
            {pending.map((l) => <ListingRow key={l.id} listing={l} />)}
          </div>
        </section>
      )}

      {/* Active / sold / delisted */}
      <section>
        <h2 className="font-semibold text-white mb-3">Active &amp; Recent</h2>
        {active.length === 0 ? (
          <div className="dwelzer-card p-8 text-center">
            <p className="text-muted-foreground">No active listings yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {active.map((l) => <ListingRow key={l.id} listing={l} />)}
          </div>
        )}
      </section>
    </div>
  );
}
