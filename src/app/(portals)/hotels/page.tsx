// DWELZER — Hotels Portal
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { Hotel, MapPin, Star } from "lucide-react";
import { EmptyState } from "@/components/ui";

async function getHotels(city?: string) {
  return prisma.hotel.findMany({
    where: {
      status: "LISTED",
      ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
    },
    include: {
      rooms: { orderBy: { pricePerNight: "asc" }, take: 1 },
      _count: { select: { rooms: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export default async function HotelsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const hotels = await getHotels(searchParams.city);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold text-white mb-2">Hotels</h1>
        <p className="text-muted-foreground">{hotels.length} hotels available</p>
      </div>

      {/* Search */}
      <form className="flex gap-3 mb-10">
        <input
          name="city"
          defaultValue={searchParams.city}
          placeholder="Search by city..."
          className="dwelzer-input flex-1 max-w-xs"
        />
        <button type="submit" className="btn-gold px-6">Search</button>
      </form>

      {hotels.length === 0 ? (
        <EmptyState icon={Hotel} title="No hotels found" description="Try a different city or check back later." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {hotels.map((hotel) => (
            <Link key={hotel.id} href={`/hotels/${hotel.id}`} className="dwelzer-card hover:border-gold/40 transition-all duration-200 group p-0 overflow-hidden">
              {/* Image */}
              <div className="aspect-video bg-navy-800 flex items-center justify-center relative">
                {hotel.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={hotel.images[0]} alt={hotel.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <Hotel className="h-12 w-12 text-gold/20" />
                )}
                {hotel.starRating && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/60 px-2 py-1 rounded-full text-xs text-gold">
                    <Star className="h-3 w-3 fill-gold" /> {hotel.starRating}
                  </div>
                )}
              </div>

              <div className="p-4">
                <h3 className="font-semibold text-white group-hover:text-gold transition-colors mb-1">{hotel.name}</h3>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                  <MapPin className="h-3 w-3 text-gold" /> {hotel.city}, {hotel.country}
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    {hotel.rooms[0] && (
                      <>
                        <p className="text-xs text-muted-foreground">From</p>
                        <p className="text-lg font-bold gold-text">
                          {formatCurrency(hotel.rooms[0].pricePerNight.toString())}
                          <span className="text-xs text-muted-foreground font-normal">/night</span>
                        </p>
                      </>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{hotel._count.rooms} rooms</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
