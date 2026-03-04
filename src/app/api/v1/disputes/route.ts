// DWELLZER — /api/v1/disputes
// GET: list current user's disputes (newest first)
// POST: open a new dispute
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createSchema = z.object({
  subject:     z.string().min(5, "Subject must be at least 5 characters").max(150),
  description: z.string().min(20, "Please describe the issue in more detail").max(5000),
  orderId:     z.string().cuid().optional(),
  listingId:   z.string().cuid().optional(),
});

// ─── GET — list user's disputes ─────────────────────────────────────────────
export async function GET(_req: NextRequest) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const disputes = await prisma.dispute.findMany({
    where:   { userId: session!.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,                        // latest message for preview
        select: { content: true, isAdmin: true, createdAt: true },
      },
    },
  });

  return NextResponse.json({ success: true, data: disputes });
}

// ─── POST — open a new dispute ───────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const body   = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Validation failed", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const { subject, description, orderId, listingId } = parsed.data;
  const userId = session!.user.id;

  // If orderId given, verify it belongs to this user
  if (orderId) {
    const order = await prisma.order.findUnique({
      where:  { id: orderId },
      select: { buyerId: true, status: true },
    });
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }
    if (order.buyerId !== userId) {
      return NextResponse.json({ success: false, error: "This order does not belong to you" }, { status: 403 });
    }
    if (order.status !== "PAID") {
      return NextResponse.json(
        { success: false, error: "Disputes can only be opened for completed (paid) orders" },
        { status: 409 }
      );
    }
  }

  // If listingId given, verify it's related to this user (as buyer or seller)
  if (listingId) {
    const listing = await prisma.realEstateListing.findUnique({
      where:  { id: listingId },
      select: { ownerId: true, soldToUserId: true },
    });
    if (!listing) {
      return NextResponse.json({ success: false, error: "Listing not found" }, { status: 404 });
    }
    const isRelated = listing.ownerId === userId || listing.soldToUserId === userId;
    if (!isRelated) {
      return NextResponse.json({ success: false, error: "This listing is not related to your account" }, { status: 403 });
    }
  }

  // Guard: one open dispute per order (prevents spam)
  if (orderId) {
    const existing = await prisma.dispute.findFirst({
      where: { orderId, status: { in: ["OPEN", "IN_REVIEW"] } },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        {
          success:   false,
          error:     "There is already an open dispute for this order",
          disputeId: existing.id,
        },
        { status: 409 }
      );
    }
  }

  const dispute = await prisma.dispute.create({
    data: {
      userId,
      subject,
      description,
      orderId:   orderId ?? null,
      listingId: listingId ?? null,
      status:    "OPEN",
    },
  });

  return NextResponse.json({ success: true, data: dispute }, { status: 201 });
}
