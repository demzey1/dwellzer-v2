import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { MapPin, Users, Bed, Bath, Wifi, Shield } from "lucide-react";
import { notFound } from "next/navigation";
import Link from "next/link";

export default async function ShortletDetailPage({ params }: { params: { id: string } }) {
  const shortlet = await prisma.shortlet.findUnique({
    where: { id: params.id, status: "LISTED" },
    include: { owner: { select: { name: true, tier: true } } },
  });

  if (!shortlet) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-white mb-2">{shortlet.title}</h1>
        <div className="flex items-center gap-2 text-muted-foreground text-sm">
          <MapPin className="h-4 w-4 text-gold" /> {shortlet.address}, {shortlet.city}, {shortlet.country}
        </div>
      </div>

      {/* Image */}
      <div className="aspect-video bg-navy-800 rounded-xl mb-6 flex items-center justify-center">
        {shortlet.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shortlet.images[0]} alt={shortlet.title} className="w-full h-full object-cover rounded-xl" />
        ) : (
          <MapPin className="h-16 w-16 text-gold/20" />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="md:col-span-2 space-y-6">
          <div className="dwelzer-card p-5">
            <div className="flex flex-wrap gap-6 mb-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4 text-gold" /> {shortlet.maxGuests} guests
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Bed className="h-4 w-4 text-gold" /> {shortlet.bedrooms} bedrooms
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Bath className="h-4 w-4 text-gold" /> {shortlet.bathrooms} bathrooms
              </div>
            </div>
            <p className="text-muted-foreground leading-relaxed">{shortlet.description}</p>
          </div>

          {/* Amenities */}
          {shortlet.amenities.length > 0 && (
            <div className="dwelzer-card p-5">
              <h2 className="font-semibold text-white mb-4">Amenities</h2>
              <div className="grid grid-cols-2 gap-2">
                {shortlet.amenities.map((a) => (
                  <div key={a} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Wifi className="h-4 w-4 text-gold" /> {a}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Booking Card */}
        <div className="dwelzer-card p-5 h-fit">
          <div className="mb-4">
            <span className="text-2xl font-bold gold-text">{formatCurrency(shortlet.pricePerNight.toString(), shortlet.currency)}</span>
            <span className="text-muted-foreground text-sm ml-1">/night</span>
          </div>
          {shortlet.minimumNights > 1 && (
            <p className="text-xs text-muted-foreground mb-4">Minimum stay: {shortlet.minimumNights} nights</p>
          )}
          <div className="flex items-center gap-2 text-xs text-green-400 mb-4">
            <Shield className="h-3.5 w-3.5" /> Escrow protected
          </div>
          <Link href={`/shortlets/${shortlet.id}/book`} className="btn-gold w-full text-center block py-3">
            Book Now
          </Link>
          <p className="text-xs text-muted-foreground text-center mt-3">You won&apos;t be charged yet</p>
        </div>
      </div>
    </div>
  );
}
