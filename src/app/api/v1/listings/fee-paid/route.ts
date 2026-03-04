// DWELLZER — POST /api/v1/listings/fee-paid
// Called after successful Paystack fee payment
// Marks feeStatus=PAID and sets listing to PENDING_APPROVAL
import { NextRequest, NextResponse } from "next/server";
import { prisma }      from "@/lib/prisma";
import { requireAuth } from "@/lib/rbac";
import { z }           from "zod";

const schema = z.object({
  listingId:   z.string(),
  listingType: z.enum(["shortlet", "marketplace"]),
  paystackRef: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth();
  if (error) return error;

  const body   = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });
  }
  const { listingId, listingType, paystackRef } = parsed.data;
  const userId = session!.user.id;

  if (listingType === "shortlet") {
    const s = await prisma.shortlet.findUnique({ where: { id: listingId } });
    if (!s || s.ownerId !== userId) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    await prisma.shortlet.update({ where: { id: listingId }, data: { feeStatus: "PAID", feePaymentRef: paystackRef, status: "PENDING_APPROVAL" } });
  } else {
    const m = await prisma.marketplaceItem.findUnique({ where: { id: listingId } });
    if (!m || m.sellerId !== userId) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    await prisma.marketplaceItem.update({ where: { id: listingId }, data: { feeStatus: "PAID", feePaymentRef: paystackRef, status: "PENDING_APPROVAL" } });
  }

  return NextResponse.json({ success: true, message: "Fee recorded. Listing submitted for review." });
}
