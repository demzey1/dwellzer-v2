// DWELLZER — Hotels & Shortlets Combined Portal
// Shows demo cards when no real DB data exists
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { Hotel, MapPin, Star, Bed, Users } from "lucide-react";
import { EmptyState } from "@/components/ui";

export const metadata = { title: "Hotels & Shortlets — Dwellzer" };

// Demo fallback cards (shown when DB is empty)
const DEMO_STAYS = [
  {
    id: "demo-1", type: "HOTEL", title: "The Eko Atlantic Grand", city: "Lagos",
    address: "Eko Atlantic City, Victoria Island", priceLabel: "₦85,000/night",
    rating: 4.8, beds: 1, guests: 2, tag: "HOTEL",
    emoji: "🏨", tagColor: "bg-blue-900/30 text-blue-300 border-blue-700/30",
  },
  {
    id: "demo-2", type: "SHORTLET", title: "Modern 2-Bed, Lekki Phase 1", city: "Lagos",
    address: "14 Admiralty Way, Lekki, Lagos", priceLabel: "₦45,000/night",
    rating: 4.6, beds: 2, guests: 4, tag: "SHORTLET",
    emoji: "🏠", tagColor: "bg-purple-900/30 text-purple-300 border-purple-700/30",
  },
  {
    id: "demo-3", type: "HOTEL", title: "Transcorp Hilton Abuja", city: "Abuja",
    address: "1 Aguiyi Ironsi Street, Maitama, Abuja", priceLabel: "₦120,000/night",
    rating: 4.9, beds: 1, guests: 2, tag: "HOTEL",
    emoji: "🏨", tagColor: "bg-blue-900/30 text-blue-300 border-blue-700/30",
  },
  {
    id: "demo-4", type: "SHORTLET", title: "Cozy Studio, Victoria Island", city: "Lagos",
    address: "23 Akin Adesola Street, VI, Lagos", priceLabel: "₦28,000/night",
    rating: 4.4, beds: 1, guests: 2, tag: "SHORTLET",
    emoji: "🏠", tagColor: "bg-purple-900/30 text-purple-300 border-purple-700/30",
  },
  {
    id: "demo-5", type: "SHORTLET", title: "Luxury 3-Bed Penthouse, Ikoyi", city: "Lagos",
    address: "Glover Road, Ikoyi, Lagos", priceLabel: "₦75,000/night",
    rating: 4.9, beds: 3, guests: 6, tag: "SHORTLET",
    emoji: "🏠", tagColor: "bg-purple-900/30 text-purple-300 border-purple-700/30",
  },
  {
    id: "demo-6", type: "HOTEL", title: "Ibom Hotel & Golf Resort", city: "Uyo",
    address: "Airport Road, Uyo, Akwa Ibom", priceLabel: "₦62,000/night",
    rating: 4.7, beds: 1, guests: 2, tag: "HOTEL",
    emoji: "🏨", tagColor: "bg-blue-900/30 text-blue-300 border-blue-700/30",
  },
];

async function getStays(type?: string, city?: string) {
  const [hotels, shortlets] = await Promise.all([
    prisma.hotel.findMany({
      where: { status: "LISTED", ...(city ? { city: { contains: city, mode: "insensitive" } } : {}) },
      include: { rooms: { orderBy: { pricePerNight: "asc" }, take: 1 }, _count: { select: { rooms: true } } },
      orderBy: { createdAt: "desc" }, take: 20,
    }),
    prisma.shortlet.findMany({
      where: { status: "LISTED", ...(city ? { city: { contains: city, mode: "insensitive" } } : {}) },
      include: { owner: { select: { name: true } } },
      orderBy: { createdAt: "desc" }, take: 20,
    }),
  ]);
  return { hotels, shortlets, isEmpty: hotels.length === 0 && shortlets.length === 0 };
}

export default async function StaysPage({ searchParams }: { searchParams: Record<string, string> }) {
  const tab  = searchParams.type ?? "ALL";
  const city = searchParams.city;
  const { hotels, shortlets, isEmpty } = await getStays(tab, city);

  const filtered = isEmpty
    ? (tab === "HOTEL" ? DEMO_STAYS.filter((d) => d.type === "HOTEL") : tab === "SHORTLET" ? DEMO_STAYS.filter((d) => d.type === "SHORTLET") : DEMO_STAYS)
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-4xl font-bold text-white mb-2">Hotels & Shortlets</h1>
          <p className="text-muted-foreground">
            {isEmpty ? "Browse our curated stays across Nigeria" : `${hotels.length + shortlets.length} stays available`}
          </p>
        </div>
        <Link href="/dashboard/my-listings/new?type=shortlet" className="btn-gold text-sm px-5 py-2.5">
          + List Your Space
        </Link>
      </div>

      {/* Filters */}
      <form className="flex gap-3 mb-8 flex-wrap">
        <input name="city" defaultValue={city} placeholder="Search by city (Lagos, Abuja…)" className="dwelzer-input flex-1 max-w-xs" />
        <select name="type" defaultValue={tab} className="dwelzer-input">
          <option value="ALL">All Stays</option>
          <option value="HOTEL">Hotels Only</option>
          <option value="SHORTLET">Shortlets Only</option>
        </select>
        <button type="submit" className="btn-gold px-6">Search</button>
      </form>

      {/* Tabs */}
      <div className="flex gap-3 mb-8">
        {[["ALL", "All"], ["HOTEL", "Hotels"], ["SHORTLET", "Shortlets"]].map(([val, label]) => (
          <Link
            key={val}
            href={val === "ALL" ? "/stays" : `/stays?type=${val}`}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === val ? "bg-gold text-navy-900" : "border border-border text-muted-foreground hover:text-white"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {/* Cards — real or demo */}
      {isEmpty ? (
        <div>
          {/* Demo banner */}
          <div className="flex items-center gap-2 bg-gold/5 border border-gold/20 rounded-xl px-4 py-3 mb-6">
            <span className="text-xs font-semibold text-gold px-2 py-0.5 bg-gold/10 rounded-full border border-gold/30">DEMO</span>
            <p className="text-xs text-muted-foreground">Sample listings — real bookings coming soon. <Link href="/register" className="text-gold hover:underline">Sign up</Link> to list your property.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(filtered as typeof DEMO_STAYS).map((stay) => (
              <div key={stay.id} className="dwelzer-card overflow-hidden hover:border-gold/40 transition-colors group">
                <div className="aspect-video bg-gradient-to-br from-navy-800 to-navy-900 flex items-center justify-center text-6xl relative">
                  {stay.emoji}
                  <div className="absolute top-3 left-3">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${stay.tagColor}`}>{stay.tag}</span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gold/10 text-gold border border-gold/30">DEMO</span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-1 mb-1">
                    <Star className="h-3.5 w-3.5 text-gold fill-gold" />
                    <span className="text-xs font-medium text-gold">{stay.rating}</span>
                  </div>
                  <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-gold transition-colors">{stay.title}</h3>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                    <MapPin className="h-3 w-3" /> {stay.address}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
                    <span className="flex items-center gap-1"><Bed className="h-3 w-3" /> {stay.beds} bed{stay.beds > 1 ? "s" : ""}</span>
                    <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {stay.guests} guests</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold gold-text">{stay.priceLabel}</span>
                    <button className="btn-gold text-xs px-4 py-1.5">Book Now</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tab !== "SHORTLET" && hotels.map((hotel) => (
            <Link key={hotel.id} href={`/hotels/${hotel.id}`} className="dwelzer-card overflow-hidden hover:border-gold/40 transition-colors group p-0">
              <div className="aspect-video bg-navy-800 flex items-center justify-center text-5xl"><Hotel className="h-16 w-16 text-gold/20" /></div>
              <div className="p-5">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-900/30 text-blue-300 border-blue-700/30">HOTEL</span>
                <h3 className="font-semibold text-white mt-2 mb-1 group-hover:text-gold transition-colors">{hotel.name}</h3>
                <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1"><MapPin className="h-3 w-3" />{hotel.city}</p>
                {hotel.rooms[0] && <p className="text-lg font-bold gold-text">{formatCurrency(hotel.rooms[0].pricePerNight.toString())}<span className="text-xs text-muted-foreground">/night</span></p>}
              </div>
            </Link>
          ))}
          {tab !== "HOTEL" && shortlets.map((shortlet) => (
            <Link key={shortlet.id} href={`/shortlets/${shortlet.id}`} className="dwelzer-card overflow-hidden hover:border-gold/40 transition-colors group p-0">
              <div className="aspect-video bg-navy-800 flex items-center justify-center text-5xl"><MapPin className="h-16 w-16 text-gold/20" /></div>
              <div className="p-5">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-900/30 text-purple-300 border-purple-700/30">SHORTLET</span>
                <h3 className="font-semibold text-white mt-2 mb-1 group-hover:text-gold transition-colors">{shortlet.title}</h3>
                <p className="text-xs text-muted-foreground mb-3 flex items-center gap-1"><MapPin className="h-3 w-3" />{shortlet.city}</p>
                <p className="text-lg font-bold gold-text">{formatCurrency(shortlet.pricePerNight.toString())}<span className="text-xs text-muted-foreground">/night</span></p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
