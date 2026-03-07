// DWELLZER — Real Estate API: GET/POST /api/v1/real-estate
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { createListingSchema, listingFiltersSchema } from "@/lib/validations/real-estate";
import { z } from "zod";

// GET — Public: list LISTED + SOLD real estate
export async function GET(req: NextRequest) {
  try {
    const params  = Object.fromEntries(req.nextUrl.searchParams.entries());
    const filters = listingFiltersSchema.parse(params);

    const where: Record<string, unknown> = { status: { in: ["LISTED", "SOLD"] } };
    if (filters.type)             where.type             = filters.type;
    if (filters.propertyCategory) where.propertyCategory = filters.propertyCategory;
    if (filters.propertyType)     where.propertyType     = filters.propertyType;
    if (filters.country)          where.country          = { contains: filters.country, mode: "insensitive" };
    if (filters.state)            where.state            = { contains: filters.state,   mode: "insensitive" };
    if (filters.city)             where.city             = { contains: filters.city,    mode: "insensitive" };
    if (filters.isFurnished !== undefined) where.isFurnished = filters.isFurnished;
    if (filters.bedrooms)    where.bedrooms    = { gte: filters.bedrooms };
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

    return NextResponse.json({
      success: true,
      data: {
        items,
        total,
        page:     filters.page,
        pageSize: filters.pageSize,
        hasMore:  filters.page * filters.pageSize < total,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: "Invalid filters", details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: "Failed to fetch listings" }, { status: 500 });
  }
}

// POST — Create listing (REALTOR+, KYC required)
// Accessible only through /dashboard/listings/new
export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth("REALTOR", true);
  if (error) return error;

  try {
    const body = await req.json();
    const data = createListingSchema.parse(body);

    const listing = await prisma.realEstateListing.create({
      data: {
        ...data,
        ownerId: session!.user.id,
        status:  "PENDING_APPROVAL",
      },
    });

    await prisma.transactionLog.create({
      data: {
        userId:      session!.user.id,
        type:        "ORDER_CREATED",
        referenceId: listing.id,
        metadata:    { action: "listing_created", listingType: data.type },
      },
    });

    return NextResponse.json({ success: true, data: listing }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: "Validation failed", details: err.errors }, { status: 400 });
    }
    console.error("[POST /api/v1/real-estate]", err);
    return NextResponse.json({ success: false, error: "Failed to create listing" }, { status: 500 });
  }
}
