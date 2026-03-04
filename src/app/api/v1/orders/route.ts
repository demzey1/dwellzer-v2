// DWELLZER — POST /api/v1/orders
// Initiates a Paystack payment for a real-estate listing (BUY type).
// Returns { orderId, authorizationUrl } — client redirects user to authorizationUrl.
//
// Guards:
//   - authenticated
//   - listing must be LISTED and type BUY
//   - buyer cannot be the owner
//   - no existing PENDING or PAID order from this buyer for this listing
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { paystackInitialize, toSmallestUnit } from "@/lib/paystack";
import { z } from "zod";

const schema = z.object({
  listingId: z.string().cuid("Invalid listing ID"),
});

export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const body   = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "listingId is required" },
      { status: 400 }
    );
  }

  const { listingId } = parsed.data;
  const buyer = session!.user;

  // Load listing
  const listing = await prisma.realEstateListing.findUnique({
    where:   { id: listingId },
    include: { owner: { select: { id: true, email: true } } },
  });

  if (!listing) {
    return NextResponse.json({ success: false, error: "Listing not found" }, { status: 404 });
  }
  if (listing.status !== "LISTED") {
    return NextResponse.json(
      { success: false, error: "This listing is not available for purchase" },
      { status: 409 }
    );
  }
  if (listing.type !== "BUY") {
    return NextResponse.json(
      { success: false, error: "This listing is a rental — payment not supported yet" },
      { status: 409 }
    );
  }
  if (listing.ownerId === buyer.id) {
    return NextResponse.json(
      { success: false, error: "You cannot purchase your own listing" },
      { status: 409 }
    );
  }

  // Block duplicate orders
  const existing = await prisma.order.findFirst({
    where: {
      listingId,
      buyerId: buyer.id,
      status:  { in: ["PENDING", "PAID"] },
    },
  });
  if (existing) {
    return NextResponse.json(
      {
        success: false,
        error:  existing.status === "PAID"
          ? "You have already purchased this listing"
          : "You already have a pending order for this listing",
        orderId: existing.id,
      },
      { status: 409 }
    );
  }

  const amount   = Number(listing.price);
  const currency = listing.currency;

  // Unique Paystack reference — prefixed so it's identifiable in dashboard
  const reference = `DWZ-${Date.now()}-${buyer.id.slice(-6)}`;

  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/payment/callback?ref=${reference}`;

  // Create Order record BEFORE calling Paystack — so we always have a record
  const order = await prisma.order.create({
    data: {
      buyerId:    buyer.id,
      listingId,
      status:     "PENDING",
      amount,
      currency,
      paystackRef: reference,
      metadata: {
        listingTitle:  listing.title,
        listingCity:   listing.city,
        sellerEmail:   listing.owner.email,
      },
    },
  });

  // Log order creation
  await prisma.transactionLog.create({
    data: {
      userId:      buyer.id,
      type:        "ORDER_CREATED",
      referenceId: order.id,
      metadata:    { listingId, reference, amount, currency },
    },
  });

  // Initialize Paystack transaction
  let paystackData;
  try {
    paystackData = await paystackInitialize({
      email:       buyer.email!,
      amountKobo:  toSmallestUnit(amount),
      currency,
      reference,
      callbackUrl,
      metadata: {
        orderId:   order.id,
        listingId,
        buyerId:   buyer.id,
      },
    });
  } catch (paystackErr: any) {
    // Paystack failed — mark order FAILED so it doesn't block a retry
    await prisma.order.update({
      where: { id: order.id },
      data:  { status: "FAILED", failedAt: new Date() },
    });
    console.error("[orders] Paystack init failed:", paystackErr.message);
    return NextResponse.json(
      { success: false, error: "Payment gateway error — please try again" },
      { status: 502 }
    );
  }

  // Store access code
  await prisma.order.update({
    where: { id: order.id },
    data:  { paystackAccessCode: paystackData.access_code },
  });

  return NextResponse.json({
    success:          true,
    orderId:          order.id,
    reference,
    authorizationUrl: paystackData.authorization_url,
    accessCode:       paystackData.access_code,
  });
}
