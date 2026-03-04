// DWELZER — Shortlets Portal
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { MapPin, Users, Bed, Bath } from "lucide-react";
import { EmptyState } from "@/components/ui";

async function getShortlets(city?: string) {
  return prisma.shortlet.findMany({
    where: {
      status: "LISTED",
      ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
    },
    include: { owner: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export const metadata = { title: "Shortlets — Short-Stay Apartments" };

export default async function ShortletsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const shortlets = await getShortlets(searchParams.city);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold text-white mb-2">Shortlets</h1>
        <p className="text-muted-foreground">{shortlets.length} apartments available for short stays</p>
      </div>

      {/* Search */}
      <form className="flex gap-3 mb-10">
        <input
          name="city"
          defaultValue={searchParams.city}
          placeholder="Search by city (e.g. Lagos, Abuja)..."
          className="dwelzer-input flex-1 max-w-sm"
        />
        <button type="submit" className="btn-gold px-6">Search</button>
        {searchParams.city && (
          <Link href="/shortlets" className="btn-outline px-6">Clear</Link>
        )}
      </form>

      {shortlets.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No shortlets found"
          description="Try a different city or check back soon."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {shortlets.map((s) => (
            <Link
              key={s.id}
              href={`/shortlets/${s.id}`}
              className="dwelzer-card hover:border-gold/40 hover:-translate-y-1 transition-all duration-200 group p-0 overflow-hidden flex flex-col"
            >
              {/* Image placeholder */}
              <div className="aspect-video bg-navy-800 relative overflow-hidden flex items-center justify-center">
                {s.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.images[0]} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <MapPin className="h-10 w-10 text-gold/20" />
                )}
                <div className="absolute top-3 right-3 bg-black/60 px-2 py-1 rounded-full text-xs text-white flex items-center gap-1">
                  <Users className="h-3 w-3" /> {s.maxGuests} guests
                </div>
              </div>

              <div className="p-4 flex flex-col flex-1">
                <h3 className="font-semibold text-white text-sm leading-snug mb-1 line-clamp-2 group-hover:text-gold transition-colors">
                  {s.title}
                </h3>
                <div className="flex items-center gap-1 text-muted-foreground text-xs mb-3">
                  <MapPin className="h-3 w-3 text-gold" /> {s.city}, {s.country}
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
                  <span className="flex items-center gap-1"><Bed className="h-3.5 w-3.5 text-gold" /> {s.bedrooms}</span>
                  <span className="flex items-center gap-1"><Bath className="h-3.5 w-3.5 text-gold" /> {s.bathrooms}</span>
                </div>

                <div className="mt-auto">
                  <span className="text-xl font-bold gold-text">
                    {formatCurrency(s.pricePerNight.toString(), s.currency)}
                  </span>
                  <span className="text-muted-foreground text-xs ml-1">/night</span>
                </div>
                {s.minimumNights > 1 && (
                  <p className="text-xs text-muted-foreground mt-1">Min {s.minimumNights} nights</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
