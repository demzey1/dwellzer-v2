// DWELLZER — Real Estate Listing Detail
// Shows LISTED and SOLD listings. SOLD shows badge + blocks purchase.
// Buy Now button is a placeholder — wired with Paystack in Step 5.
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { BuyNowButton } from "@/components/payment/BuyNowButton";
import {
  Bed, Bath, Maximize2, MapPin, Calendar,
  Shield, CheckCircle, AlertCircle,
} from "lucide-react";
import Link from "next/link";

async function getListing(id: string) {
  return prisma.realEstateListing.findFirst({
    where: {
      id,
      status: { in: ["LISTED", "SOLD"] },
    },
    include: {
      owner: {
        select: { id: true, name: true, avatar: true, tier: true, kycStatus: true },
      },
      chatRooms: { include: { participants: true } },
    },
  });
}

export default async function ListingDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const [listing, session] = await Promise.all([getListing(params.id), auth()]);

  if (!listing) notFound();

  const isOwner  = session?.user?.id === listing.ownerId;
  const isSold   = listing.status === "SOLD";
  const canBuy   = !isSold && !isOwner && !!session && listing.type === "BUY";
  const canRent  = !isSold && !isOwner && !!session && listing.type === "RENT";

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* SOLD banner */}
      {isSold && (
        <div className="flex items-center gap-3 dwelzer-card border-red-700/40 bg-red-900/10 p-4 mb-6">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
          <div>
            <p className="text-white font-medium text-sm">This property has been sold</p>
            {listing.soldAt && (
              <p className="text-xs text-muted-foreground">Sold on {formatDate(listing.soldAt)}</p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ── Main Content ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Hero image */}
          <div className="aspect-video rounded-xl overflow-hidden dwelzer-card relative">
            {listing.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={listing.images[0]}
                alt={listing.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-navy-800">
                <MapPin className="h-16 w-16 text-gold/20" />
              </div>
            )}
            <div className="absolute top-4 left-4 flex gap-2">
              <Badge status={listing.type} />
              <Badge status={listing.propertyType} />
              {isSold && <Badge status="SOLD" />}
            </div>
          </div>

          {/* Thumbnails */}
          {listing.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {listing.images.slice(1, 5).map((img, i) => (
                <div key={i} className="aspect-square rounded-lg overflow-hidden bg-navy-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}

          {/* Details */}
          <div className="dwelzer-card p-6">
            <h1 className="font-display text-3xl font-bold text-white mb-2">{listing.title}</h1>
            <div className="flex items-center gap-2 text-muted-foreground mb-4">
              <MapPin className="h-4 w-4 text-gold shrink-0" />
              {listing.address}, {listing.city}, {listing.state}, {listing.country}
            </div>

            {/* Key stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-border mb-6">
              {listing.bedrooms != null && (
                <div className="flex items-center gap-2 text-sm">
                  <Bed className="h-4 w-4 text-gold" />
                  <span>{listing.bedrooms} Beds</span>
                </div>
              )}
              {listing.bathrooms != null && (
                <div className="flex items-center gap-2 text-sm">
                  <Bath className="h-4 w-4 text-gold" />
                  <span>{listing.bathrooms} Baths</span>
                </div>
              )}
              {listing.areaSqm != null && (
                <div className="flex items-center gap-2 text-sm">
                  <Maximize2 className="h-4 w-4 text-gold" />
                  <span>{listing.areaSqm.toString()} m²</span>
                </div>
              )}
              {listing.publishedAt && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-gold" />
                  <span>{formatDate(listing.publishedAt)}</span>
                </div>
              )}
            </div>

            <h2 className="font-semibold text-white mb-3">Description</h2>
            <p className="text-muted-foreground leading-relaxed">{listing.description}</p>

            {listing.amenities.length > 0 && (
              <div className="mt-6">
                <h2 className="font-semibold text-white mb-3">Amenities</h2>
                <div className="flex flex-wrap gap-2">
                  {listing.amenities.map((a) => (
                    <span
                      key={a}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/10 border border-gold/20 text-sm text-gold"
                    >
                      <CheckCircle className="h-3 w-3" /> {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Map — wired to real coords */}
            {listing.locationLat && listing.locationLng && (
              <div className="mt-6">
                <h2 className="font-semibold text-white mb-3">Location</h2>
                <div className="dwelzer-card bg-navy-800 p-4 rounded-xl flex items-center gap-3">
                  <MapPin className="h-5 w-5 text-gold shrink-0" />
                  <div>
                    {listing.locationLabel && (
                      <p className="text-sm text-white">{listing.locationLabel}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {listing.locationPrecision === "APPROXIMATE"
                        ? "Approximate location shown"
                        : `${listing.locationLat.toString()}, ${listing.locationLng.toString()}`}
                    </p>
                  </div>
                </div>
                {/* Full interactive map wired via MapView component — Step 4 */}
                <div
                  className="mt-3 rounded-xl overflow-hidden border border-border bg-navy-800 h-48 flex items-center justify-center"
                  data-lat={listing.locationLat.toString()}
                  data-lng={listing.locationLng.toString()}
                  data-precision={listing.locationPrecision}
                >
                  <p className="text-muted-foreground text-sm">
                    Map: {listing.locationLat.toString()}, {listing.locationLng.toString()}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-4">
          {/* Price card */}
          <div className="dwelzer-card p-6 border-gold/30">
            <div className={`text-3xl font-bold mb-1 ${isSold ? "text-muted-foreground line-through" : "gold-text"}`}>
              {formatCurrency(listing.price.toString(), listing.currency)}
            </div>
            <p className="text-muted-foreground text-sm mb-4">
              {isSold ? "Property sold" : listing.type === "RENT" ? "per month" : "purchase price"}
            </p>

            {!isSold && (
              <div className="flex items-center gap-2 text-sm text-green-400 mb-6">
                <Shield className="h-4 w-4" />
                <span>Escrow protected transaction</span>
              </div>
            )}

            {/* Buy Now — Paystack payment */}
            {canBuy && (
              <div className="mb-3">
                <BuyNowButton
                  listingId={listing.id}
                  price={formatCurrency(listing.price.toString(), listing.currency)}
                  currency={listing.currency}
                />
              </div>
            )}

            {/* Rent / Request Viewing */}
            {canRent && (
              <Button className="w-full mb-3">
                Request Viewing
              </Button>
            )}

            {/* Not logged in */}
            {!session && (
              <Link href={`/login?callbackUrl=/real-estate/${listing.id}`} className="block">
                <Button className="w-full mb-3" variant="outline">
                  Sign in to {listing.type === "BUY" ? "Purchase" : "Book"}
                </Button>
              </Link>
            )}

            {/* Owner view */}
            {isOwner && (
              <div className="text-center">
                <p className="text-xs text-muted-foreground">You own this listing</p>
                <Link href="/dashboard/listings" className="text-xs text-gold hover:underline mt-1 inline-block">
                  Manage in Dashboard →
                </Link>
              </div>
            )}

            {isSold && !isOwner && (
              <div className="text-center py-2">
                <span className="text-red-400 font-semibold text-sm">Property Sold</span>
                <p className="text-xs text-muted-foreground mt-1">Browse other listings</p>
                <Link href="/real-estate" className="text-xs text-gold hover:underline mt-1 inline-block">
                  View all →
                </Link>
              </div>
            )}
          </div>

          {/* Owner card */}
          <div className="dwelzer-card p-5">
            <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
              Listed By
            </h3>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gold/20 flex items-center justify-center text-gold font-bold">
                {listing.owner.name?.[0] ?? "?"}
              </div>
              <div>
                <p className="font-medium text-white">{listing.owner.name}</p>
                {listing.owner.kycStatus === "APPROVED" && (
                  <p className="text-xs text-green-400 flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" /> KYC Verified
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Chat — only for active listings, not owner */}
          {session && !isOwner && !isSold && (
            <div className="dwelzer-card p-5">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                Message Seller
              </h3>
              <ChatWidget
                listingId={listing.id}
                listingType="realEstate"
                userId={session.user.id}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
