// DWELLZER — Auction Portal
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { Gavel, Clock, TrendingUp, Shield } from "lucide-react";
import { EmptyState } from "@/components/ui";

export const metadata = { title: "Auction — Dwellzer" };

const DEMO_AUCTIONS = [
  { id: "d1", title: "2020 Mercedes-Benz C300 (Foreign Used)", category: "Automobiles", currentBid: "₦22,000,000", endsIn: "2h 15m", bids: 14, emoji: "🚗" },
  { id: "d2", title: "Luxury 5-Piece Italian Dining Set", category: "Furniture", currentBid: "₦380,000", endsIn: "5h 42m", bids: 7, emoji: "🛋" },
  { id: "d3", title: "Rolex Submariner Date — Black Dial", category: "Luxury Watches", currentBid: "₦6,800,000", endsIn: "1d 3h", bids: 22, emoji: "⌚" },
  { id: "d4", title: "4-Bed Detached House, Lekki Phase 1", category: "Real Estate", currentBid: "₦85,000,000", endsIn: "3d 12h", bids: 5, emoji: "🏠" },
  { id: "d5", title: "MacBook Pro 16\" M3 Max — Space Black", category: "Electronics", currentBid: "₦1,900,000", endsIn: "6h 20m", bids: 18, emoji: "💻" },
  { id: "d6", title: "Commercial Land — Ikeja GRA (450sqm)", category: "Real Estate", currentBid: "₦120,000,000", endsIn: "2d 8h", bids: 3, emoji: "🏗" },
];

async function getAuctions() {
  try {
    return await prisma.auction.findMany({
      where: { status: "ACTIVE" },
      include: {
        seller: { select: { id: true, name: true, kycStatus: true } },
        item: { select: { id: true, title: true, category: true, images: true } },
        _count: { select: { bids: true } },
      },
      orderBy: { endTime: "asc" },
      take: 24,
    });
  } catch { return []; }
}

export default async function AuctionPage() {
  const auctions = await getAuctions();
  const isEmpty  = auctions.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-4xl font-bold text-white mb-2">🔨 Auction</h1>
          <p className="text-muted-foreground">
            {isEmpty ? "Live auctions — bid on premium items in real time" : `${auctions.length} live auctions`}
          </p>
        </div>
        <Link href="/dashboard/my-listings/new?type=auction" className="btn-gold text-sm px-5 py-2.5">
          + List for Auction
        </Link>
      </div>

      {/* How it works */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {[
          { icon: Gavel,    title: "Place Your Bid",    desc: "Bid on any live auction in real time" },
          { icon: TrendingUp, title: "Watch It Live",   desc: "See bids update instantly, no delays" },
          { icon: Shield,   title: "Escrow Protected",  desc: "Winning bids are secured via escrow" },
        ].map((f) => (
          <div key={f.title} className="dwelzer-card p-4 flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-gold/10 flex items-center justify-center shrink-0">
              <f.icon className="h-5 w-5 text-gold" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm">{f.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {isEmpty ? (
        <div>
          <div className="flex items-center gap-2 bg-gold/5 border border-gold/20 rounded-xl px-4 py-3 mb-6">
            <span className="text-xs font-semibold text-gold px-2 py-0.5 bg-gold/10 rounded-full border border-gold/30">DEMO</span>
            <p className="text-xs text-muted-foreground">
              Sample auctions — <Link href="/dashboard/my-listings/new?type=auction" className="text-gold hover:underline">list your item</Link> to appear here.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {DEMO_AUCTIONS.map((item) => (
              <div key={item.id} className="dwelzer-card overflow-hidden hover:border-gold/40 transition-colors group flex flex-col cursor-pointer">
                <div className="aspect-video bg-gradient-to-br from-navy-800 to-navy-900 flex items-center justify-center text-5xl relative">
                  {item.emoji}
                  <div className="absolute top-3 left-3">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full border bg-amber-900/30 text-amber-300 border-amber-700/30">
                      🔨 LIVE
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gold/10 text-gold border border-gold/30">DEMO</span>
                  </div>
                  <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/60 px-2 py-1 rounded-full text-xs text-white">
                    <Clock className="h-3 w-3" /> {item.endsIn}
                  </div>
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <p className="text-xs text-muted-foreground mb-1">{item.category}</p>
                  <h3 className="text-sm font-semibold text-white mb-3 line-clamp-2 group-hover:text-gold transition-colors flex-1">{item.title}</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Current bid</p>
                      <p className="text-base font-bold gold-text">{item.currentBid}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">{item.bids} bids</p>
                      <button className="btn-gold text-xs px-4 py-1.5 mt-1">Bid Now</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {auctions.map((auction) => (
            <Link key={auction.id} href={`/auction/${auction.id}`}
              className="dwelzer-card hover:border-gold/40 transition-all duration-200 overflow-hidden p-0 flex flex-col group">
              <div className="aspect-video bg-navy-800 flex items-center justify-center relative">
                {auction.item?.images?.[0] ? (
                  <img src={auction.item.images[0]} alt={auction.item.title} className="w-full h-full object-cover" />
                ) : (
                  <Gavel className="h-12 w-12 text-gold/20" />
                )}
                <div className="absolute top-3 left-3">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full border bg-amber-900/30 text-amber-300 border-amber-700/30">
                    🔨 LIVE
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/60 px-2 py-1 rounded-full text-xs text-white">
                  <Clock className="h-3 w-3" />
                  {new Date(auction.endTime) > new Date()
                    ? `Ends ${new Date(auction.endTime).toLocaleDateString()}`
                    : "Ended"}
                </div>
              </div>
              <div className="p-4">
                <p className="text-xs text-muted-foreground mb-1">{auction.item?.category}</p>
                <h3 className="font-semibold text-white text-sm line-clamp-2 mb-3 group-hover:text-gold transition-colors">
                  {auction.item?.title}
                </h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Current bid</p>
                    <p className="text-base font-bold gold-text">
                      {formatCurrency((auction.currentBid ?? auction.startingPrice).toString())}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">{auction._count.bids} bids</p>
                    <button className="btn-gold text-xs px-4 py-1.5 mt-1">Bid Now</button>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
