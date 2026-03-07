// DWELLZER — Public Real Estate Portal
// Shows LISTED and SOLD listings (SOLD shown with badge, not purchasable)
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { listingFiltersSchema } from "@/lib/validations/real-estate";
import { RealEstateCard } from "@/components/real-estate/RealEstateCard";
import { RealEstateFiltersBar } from "@/components/real-estate/RealEstateFiltersBar";
import { EmptyState, Spinner } from "@/components/ui";
import { Building2 } from "lucide-react";

async function getListings(params: Record<string, string>) {
  const filters = listingFiltersSchema.parse(params);

  // Public: show LISTED and SOLD
  const statusFilter = { status: { in: ["LISTED", "SOLD"] as const } };
  const where: Record<string, unknown> = { ...statusFilter };

  if (filters.type)             where.type             = filters.type;
  if (filters.propertyCategory) where.propertyCategory = filters.propertyCategory;
  if (filters.propertyType)     where.propertyType     = filters.propertyType;
  if (filters.country)          where.country          = { contains: filters.country, mode: "insensitive" };
  if (filters.state)            where.state            = { contains: filters.state,   mode: "insensitive" };
  if (filters.city)             where.city             = { contains: filters.city,    mode: "insensitive" };
  if (filters.isFurnished !== undefined) where.isFurnished = filters.isFurnished;
  if (filters.bedrooms)     where.bedrooms      = { gte: filters.bedrooms };
  if (filters.minPrice || filters.maxPrice) {
    where.price = {};
    if (filters.minPrice) (where.price as any).gte = filters.minPrice;
    if (filters.maxPrice) (where.price as any).lte = filters.maxPrice;
  }

  const [items, total] = await Promise.all([
    prisma.realEstateListing.findMany({
      where,
      include: { owner: { select: { id: true, name: true, avatar: true, tier: true } } },
      orderBy: { publishedAt: "desc" },
      skip:    (filters.page - 1) * filters.pageSize,
      take:    filters.pageSize,
    }),
    prisma.realEstateListing.count({ where }),
  ]);

  return { items, total, page: filters.page, pageSize: filters.pageSize };
}

export default async function RealEstatePage({
  searchParams,
}: {
  searchParams: Record<string, string>;
}) {
  const { items, total, page, pageSize } = await getListings(searchParams);
  const hasMore = page * pageSize < total;

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold text-white mb-2">Real Estate</h1>
        <p className="text-muted-foreground">{total} propert{total === 1 ? "y" : "ies"} listed</p>
      </div>

      <RealEstateFiltersBar current={searchParams} />

      <Suspense fallback={<div className="flex justify-center py-20"><Spinner /></div>}>
        {items.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No properties found"
            description="Try adjusting your filters or check back later."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-8">
              {items.map((listing) => (
                <RealEstateCard key={listing.id} listing={listing as any} />
              ))}
            </div>
            {hasMore && (
              <p className="text-center text-muted-foreground mt-8 text-sm">
                Showing {items.length} of {total} properties
              </p>
            )}
          </>
        )}
      </Suspense>
    </div>
  );
}
