// DWELLZER — Real Estate API: GET/PATCH/DELETE /api/v1/real-estate/[id]
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, canModify } from "@/lib/rbac";
import { updateListingSchema } from "@/lib/validations/real-estate";
import { z } from "zod";
import type { UserRole } from "@prisma/client";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const listing = await prisma.realEstateListing.findUnique({
    where:   { id: params.id },
    include: { owner: { select: { id: true, name: true, avatar: true, tier: true, kycStatus: true } } },
  });
  if (!listing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true, data: listing });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { session, error } = await requireAuth("REALTOR");
  if (error) return error;

  const listing = await prisma.realEstateListing.findUnique({ where: { id: params.id } });
  if (!listing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

  const userRole = (session!.user as any).role as UserRole;
  if (!canModify(userRole, session!.user.id, listing.ownerId)) {
    return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data = updateListingSchema.parse(body);

    // Resubmitting after edit sends back to moderation
    const updated = await prisma.realEstateListing.update({
      where: { id: params.id },
      data:  { ...data, status: "PENDING_APPROVAL" },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: "Validation failed", details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const { session, error } = await requireAuth("REALTOR");
  if (error) return error;

  const listing = await prisma.realEstateListing.findUnique({ where: { id: params.id } });
  if (!listing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

  const userRole = (session!.user as any).role as UserRole;
  if (!canModify(userRole, session!.user.id, listing.ownerId)) {
    return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
  }

  // Can only delete a DRAFT — live/sold listings cannot be deleted by owner
  if (listing.status !== "DRAFT") {
    return NextResponse.json(
      { success: false, error: "Only draft listings can be deleted" },
      { status: 409 }
    );
  }

  await prisma.realEstateListing.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true, message: "Listing deleted" });
}
