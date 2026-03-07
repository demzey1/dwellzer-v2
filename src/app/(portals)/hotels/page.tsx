// DWELLZER — Hotels Portal
"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { Hotel, MapPin, Star } from "lucide-react";
import { EmptyState } from "@/components/ui";
import { LocationPicker } from "@/components/ui/LocationPicker";

export default function HotelsPage() {
  const [hotels, setHotels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState<{ country?: string; countryCode?: string; state?: string; lga?: string; area?: string }>({});

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (location.country) params.set("country", location.country);
    if (location.state)   params.set("state", location.state);
    fetch(`/api/v1/hotels?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setHotels(d.hotels ?? []))
      .catch(() => setHotels([]))
      .finally(() => setLoading(false));
  }, [location]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold text-white mb-2">Hotels</h1>
        <p className="text-muted-foreground">{loading ? "Loading..." : `${hotels.length} hotels available`}</p>
      </div>

      {/* Search */}
      <div className="mb-10">
        <LocationPicker
          value={location}
          onChange={setLocation}
          placeholder="Search by country..."
          className="max-w-md"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 rounded-full border-2 border-gold border-t-transparent animate-spin" />
        </div>
      ) : hotels.length === 0 ? (
        <EmptyState icon={Hotel} title="No hotels found" description="Try a different country or check back later." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {hotels.map((hotel) => (
            <Link key={hotel.id} href={`/hotels/${hotel.id}`} className="dwelzer-card hover:border-gold/40 transition-all duration-200 group p-0 overflow-hidden">
              <div className="aspect-video bg-navy-800 flex items-center justify-center relative">
                {hotel.images?.[0] ? (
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
                    {hotel.rooms?.[0] && (
                      <>
                        <p className="text-xs text-muted-foreground">From</p>
                        <p className="text-lg font-bold gold-text">
                          {formatCurrency(hotel.rooms[0].pricePerNight.toString())}
                          <span className="text-xs text-muted-foreground font-normal">/night</span>
                        </p>
                      </>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{hotel._count?.rooms ?? 0} rooms</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
