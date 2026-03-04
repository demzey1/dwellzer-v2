// DWELLZER — Marketplace Portal with Demo Fallback
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { ShoppingBag, Gavel, Clock, Tag, Star } from "lucide-react";

export const metadata = { title: "Marketplace — Dwellzer" };

const DEMO_ITEMS = [
  {
    id: "demo-1", title: "iPhone 15 Pro Max 256GB — Titanium Black", category: "Electronics",
    condition: "Like New", price: "₦950,000", type: "STANDARD",
    seller: "TechHub NG", sellerVerified: true, delivery: "Lagos Island",
    emoji: "📱", tagColor: "bg-blue-900/30 text-blue-300 border-blue-700/30",
  },
  {
    id: "demo-2", title: "Sony 65\" BRAVIA OLED 4K Smart TV", category: "Electronics",
    condition: "Brand New (Sealed)", price: "₦1,200,000", type: "STANDARD",
    seller: "ElectroMart", sellerVerified: true, delivery: "Nationwide",
    emoji: "📺", tagColor: "bg-blue-900/30 text-blue-300 border-blue-700/30",
  },
  {
    id: "demo-3", title: "2020 Mercedes-Benz C300 (Foreign Used)", category: "Automobiles",
    condition: "Foreign Used", price: "Auction (Opens ₦22M)", type: "AUCTION",
    seller: "AutoDeal Lagos", sellerVerified: true, delivery: "Lagos",
    emoji: "🚗", tagColor: "bg-amber-900/30 text-amber-300 border-amber-700/30",
  },
  {
    id: "demo-4", title: "MacBook Pro 14\" M3 Pro — Space Black", category: "Electronics",
    condition: "New (Opened Box)", price: "₦1,450,000", type: "STANDARD",
    seller: "Apple Reseller NG", sellerVerified: true, delivery: "Abuja / Lagos",
    emoji: "💻", tagColor: "bg-blue-900/30 text-blue-300 border-blue-700/30",
  },
  {
    id: "demo-5", title: "Rolex Submariner Date — Black Dial", category: "Luxury Watches",
    condition: "Pre-Owned (Excellent)", price: "₦6,800,000", type: "STANDARD",
    seller: "Prestige Watches", sellerVerified: true, delivery: "Insured Courier",
    emoji: "⌚", tagColor: "bg-amber-900/30 text-amber-300 border-amber-700/30",
  },
  {
    id: "demo-6", title: "Luxury 5-Piece Italian Dining Set", category: "Furniture",
    condition: "Brand New", price: "Auction (Opens ₦380,000)", type: "AUCTION",
    seller: "Interiors by Amara", sellerVerified: false, delivery: "Lagos/Abuja",
    emoji: "🛋", tagColor: "bg-green-900/30 text-green-300 border-green-700/30",
  },
  {
    id: "demo-7", title: "PS5 Console + 3 Games Bundle", category: "Gaming",
    condition: "Like New", price: "₦420,000", type: "STANDARD",
    seller: "GameZone Lagos", sellerVerified: true, delivery: "Nationwide",
    emoji: "🎮", tagColor: "bg-blue-900/30 text-blue-300 border-blue-700/30",
  },
  {
    id: "demo-8", title: "Swarovski Crystal Chandelier (8-Light)", category: "Home Decor",
    condition: "Brand New", price: "₦650,000", type: "STANDARD",
    seller: "LuxeDecor NG", sellerVerified: true, delivery: "Lagos",
    emoji: "✨", tagColor: "bg-purple-900/30 text-purple-300 border-purple-700/30",
  },
];

async function getItems(type?: string, category?: string) {
  const where: Record<string, unknown> = { status: "PUBLISHED" };
  if (type === "STANDARD" || type === "AUCTION") where.type = type;
  if (category) where.category = { contains: category, mode: "insensitive" };

  const items = await prisma.marketplaceItem.findMany({
    where,
    include: {
      seller: { select: { id: true, name: true, kycStatus: true } },
      auction: { select: { id: true, status: true, currentBid: true, endTime: true, startingPrice: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 24,
  });
  return items;
}

export default async function MarketplacePage({ searchParams }: { searchParams: Record<string, string> }) {
  const tab = searchParams.type ?? "ALL";
  const items = await getItems(searchParams.type, searchParams.category);
  const isEmpty = items.length === 0;

  const demoFiltered = tab === "AUCTION"
    ? DEMO_ITEMS.filter((d) => d.type === "AUCTION")
    : tab === "STANDARD"
    ? DEMO_ITEMS.filter((d) => d.type === "STANDARD")
    : DEMO_ITEMS;

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-4xl font-bold text-white mb-2">Marketplace</h1>
          <p className="text-muted-foreground">
            {isEmpty ? "Premium items, auctions, and more" : `${items.length} items available`}
          </p>
        </div>
        <Link href="/dashboard/my-listings/new?type=marketplace" className="btn-gold text-sm px-5 py-2.5">
          + List an Item
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-3 mb-8">
        {[["ALL", "All Items", ""], ["STANDARD", "Buy Now", "🛍"], ["AUCTION", "Live Auctions", "🔨"]].map(([val, label, icon]) => (
          <Link
            key={val}
            href={val === "ALL" ? "/marketplace" : `/marketplace?type=${val}`}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === val ? "bg-gold text-navy-900" : "border border-border text-muted-foreground hover:text-white"
            }`}
          >
            {icon && <span>{icon}</span>}{label}
          </Link>
        ))}
      </div>

      {isEmpty ? (
        <div>
          <div className="flex items-center gap-2 bg-gold/5 border border-gold/20 rounded-xl px-4 py-3 mb-6">
            <span className="text-xs font-semibold text-gold px-2 py-0.5 bg-gold/10 rounded-full border border-gold/30">DEMO</span>
            <p className="text-xs text-muted-foreground">Sample listings — <Link href="/dashboard/my-listings/new?type=marketplace" className="text-gold hover:underline">list your item</Link> to appear here.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {demoFiltered.map((item) => (
              <div key={item.id} className="dwelzer-card overflow-hidden hover:border-gold/40 transition-colors group flex flex-col cursor-pointer">
                <div className="aspect-square bg-gradient-to-br from-navy-800 to-navy-900 flex items-center justify-center text-5xl relative">
                  {item.emoji}
                  <div className="absolute top-3 left-3">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${item.tagColor}`}>
                      {item.type === "AUCTION" ? "🔨 AUCTION" : "BUY NOW"}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gold/10 text-gold border border-gold/30">DEMO</span>
                  </div>
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                    <Tag className="h-3 w-3" /> {item.category}
                  </p>
                  <h3 className="text-sm font-semibold text-white mb-1 line-clamp-2 group-hover:text-gold transition-colors flex-1">{item.title}</h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${
                      item.condition?.includes("New") ? "bg-green-900/30 text-green-400" : "bg-yellow-900/30 text-yellow-400"
                    }`}>{item.condition}</span>
                  </p>
                  <div className="flex items-center gap-1 mb-3">
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      {item.sellerVerified && <span className="text-green-400">✓</span>}
                      {item.seller}
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-base font-bold gold-text">{item.price}</span>
                    <button className="btn-gold text-xs px-3 py-1.5">{item.type === "AUCTION" ? "Bid Now" : "Buy"}</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.type === "AUCTION" && item.auction ? `/marketplace/auction/${item.auction.id}` : `/marketplace/${item.id}`}
              className="dwelzer-card hover:border-gold/40 transition-all duration-200 overflow-hidden p-0 flex flex-col group"
            >
              <div className="aspect-square bg-navy-800 flex items-center justify-center relative">
                <ShoppingBag className="h-12 w-12 text-gold/20" />
              </div>
              <div className="p-4">
                <p className="text-xs text-muted-foreground mb-1">{item.category}</p>
                <h3 className="font-semibold text-white text-sm line-clamp-2 mb-2 group-hover:text-gold transition-colors">{item.title}</h3>
                <p className="text-base font-bold gold-text">
                  {item.type === "AUCTION" && item.auction
                    ? formatCurrency((item.auction.currentBid ?? item.auction.startingPrice).toString())
                    : item.price ? formatCurrency(item.price.toString()) : "Auction only"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
