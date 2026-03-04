// DWELLZER — Real Estate Card
// Shows SOLD badge overlay when status is SOLD
import Link from "next/link";
import { MapPin, Bed, Bath, Maximize2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import type { RealEstateListingWithOwner } from "@/types";

export function RealEstateCard({ listing }: { listing: RealEstateListingWithOwner }) {
  const isSold = listing.status === "SOLD";

  return (
    <Link
      href={`/real-estate/${listing.id}`}
      className={`group dwelzer-card hover:border-gold/40 transition-all duration-200 overflow-hidden p-0 flex flex-col relative ${
        isSold ? "opacity-75" : ""
      }`}
    >
      {/* SOLD banner */}
      {isSold && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="bg-black/60 backdrop-blur-sm rounded-xl px-6 py-3 border border-red-500/40">
            <span className="text-red-400 font-bold text-lg tracking-widest uppercase">Sold</span>
          </div>
        </div>
      )}

      {/* Image */}
      <div className="aspect-video bg-navy-800 relative overflow-hidden">
        {listing.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.images[0]}
            alt={listing.title}
            className={`w-full h-full object-cover transition-transform duration-300 ${
              isSold ? "" : "group-hover:scale-105"
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <MapPin className="h-10 w-10 text-gold/20" />
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-1.5">
          <Badge status={listing.type} />
        </div>
        {listing.isFurnished && !isSold && (
          <div className="absolute top-3 right-3">
            <span className="portal-tag text-xs bg-gold/20 border border-gold/40 text-gold">Furnished</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className={`font-semibold text-sm leading-snug mb-1 line-clamp-2 transition-colors ${
          isSold ? "text-muted-foreground" : "text-white group-hover:text-gold"
        }`}>
          {listing.title}
        </h3>
        <div className="flex items-center gap-1 text-muted-foreground text-xs mb-3">
          <MapPin className="h-3 w-3 text-gold shrink-0" />
          {listing.city}, {listing.country}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
          {listing.bedrooms && (
            <span className="flex items-center gap-1">
              <Bed className="h-3.5 w-3.5 text-gold" /> {listing.bedrooms}
            </span>
          )}
          {listing.bathrooms && (
            <span className="flex items-center gap-1">
              <Bath className="h-3.5 w-3.5 text-gold" /> {listing.bathrooms}
            </span>
          )}
          {listing.areaSqm && (
            <span className="flex items-center gap-1">
              <Maximize2 className="h-3.5 w-3.5 text-gold" /> {listing.areaSqm}m²
            </span>
          )}
        </div>

        {/* Price */}
        <div className="mt-auto">
          <span className={`text-xl font-bold ${isSold ? "text-muted-foreground line-through" : "gold-text"}`}>
            {formatCurrency(listing.price, listing.currency)}
          </span>
          {listing.type === "RENT" && !isSold && (
            <span className="text-muted-foreground text-xs ml-1">/month</span>
          )}
          {isSold && (
            <span className="ml-2 text-xs text-red-400 font-semibold">SOLD</span>
          )}
        </div>
      </div>
    </Link>
  );
}
