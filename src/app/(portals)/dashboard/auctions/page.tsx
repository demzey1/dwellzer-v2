import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { Gavel } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "My Auctions & Bids" };

export default async function DashboardAuctionsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const [myBids, myAuctions] = await Promise.all([
    prisma.auctionBid.findMany({
      where: { bidderId: userId },
      include: { auction: { include: { item: { select: { title: true } } } } },
      orderBy: { placedAt: "desc" },
      take: 10,
    }),
    prisma.auction.findMany({
      where: { sellerId: userId },
      include: { item: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Auctions</h1>
        <p className="text-muted-foreground">Your bids and hosted auctions</p>
      </div>

      {/* My Bids */}
      <section>
        <h2 className="font-semibold text-white mb-4">My Bids ({myBids.length})</h2>
        {myBids.length === 0 ? (
          <div className="dwelzer-card p-6 text-center text-muted-foreground text-sm">
            No bids placed yet. <Link href="/marketplace?type=AUCTION" className="text-gold hover:underline">Browse live auctions →</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {myBids.map((bid) => (
              <div key={bid.id} className="dwelzer-card p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-white text-sm">{bid.auction.item.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(bid.placedAt)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold gold-text">{formatCurrency(bid.amount.toString(), bid.auction.currency)}</span>
                  {bid.isWinning && <span className="text-xs text-green-400">Winning ✓</span>}
                  <Badge status={bid.auction.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Auctions */}
      <section>
        <h2 className="font-semibold text-white mb-4">My Hosted Auctions ({myAuctions.length})</h2>
        {myAuctions.length === 0 ? (
          <div className="dwelzer-card p-6 text-center text-muted-foreground text-sm">No auctions hosted yet.</div>
        ) : (
          <div className="space-y-3">
            {myAuctions.map((a) => (
              <div key={a.id} className="dwelzer-card p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-white text-sm">{a.item.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">Ends: {formatDate(a.endTime)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold gold-text">
                    {formatCurrency((a.currentBid ?? a.startingPrice).toString(), a.currency)}
                  </span>
                  <Badge status={a.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
