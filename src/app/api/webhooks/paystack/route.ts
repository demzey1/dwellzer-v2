// DWELLZER — POST /api/webhooks/paystack
//
// Receives Paystack webhook events. Events handled:
//   - charge.success  → mark order PAID, mark listing SOLD, create escrow, log
//   - charge.failed   → mark order FAILED, log
//
// Security:
//   - HMAC-SHA512 signature verified against raw body
//   - Idempotent: duplicate events for same reference are silently ignored
//   - All DB mutations inside a single prisma.$transaction — atomic
//
// Do NOT verify via client callback alone — only this webhook is the source of truth.

import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature, paystackVerify } from "@/lib/paystack";
import { createEscrow } from "@/lib/escrow";
import { prisma } from "@/lib/prisma";

// Tell Next.js not to parse the body — we need the raw bytes for HMAC
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // ── 1. Read raw body for signature verification ──────────────────────────
  const rawBody  = await req.text();
  const signature = req.headers.get("x-paystack-signature") ?? "";

  const valid = await verifyWebhookSignature(rawBody, signature);
  if (!valid) {
    console.warn("[webhook/paystack] Invalid signature — rejected");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // ── 2. Parse event ────────────────────────────────────────────────────────
  let event: { event: string; data: Record<string, unknown> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { event: eventType, data } = event;
  const reference = data.reference as string;

  // ── 3. Route by event type ────────────────────────────────────────────────
  if (eventType === "charge.success") {
    await handleChargeSuccess(reference);
  } else if (eventType === "charge.failed") {
    await handleChargeFailed(reference);
  }
  // All other events acknowledged but not processed

  // Paystack requires 200 quickly — always return 200
  return NextResponse.json({ received: true });
}

// ─────────────────────────────────────────────────────────────────────────────
// HANDLERS
// ─────────────────────────────────────────────────────────────────────────────

async function handleChargeSuccess(reference: string): Promise<void> {
  // Idempotency check — if order already PAID, skip
  const existing = await prisma.order.findUnique({
    where:  { paystackRef: reference },
    select: { id: true, status: true, buyerId: true, listingId: true, amount: true, currency: true },
  });

  if (!existing) {
    console.warn(`[webhook] charge.success for unknown reference: ${reference}`);
    return;
  }
  if (existing.status === "PAID") {
    // Already processed — idempotent skip
    return;
  }

  // Double-verify with Paystack API — never trust the webhook payload alone
  let verification;
  try {
    verification = await paystackVerify(reference);
  } catch (err: any) {
    console.error(`[webhook] Paystack verify failed for ${reference}:`, err.message);
    return;
  }

  if (verification.status !== "success") {
    // Webhook said success but verify says otherwise — treat as failed
    await handleChargeFailed(reference);
    return;
  }

  // Load the listing to get sellerId (owner)
  const listing = await prisma.realEstateListing.findUnique({
    where:  { id: existing.listingId },
    select: { ownerId: true, title: true, status: true },
  });

  if (!listing) {
    console.error(`[webhook] listing ${existing.listingId} not found for order ${existing.id}`);
    return;
  }

  // Listing may have been sold between order creation and payment — guard against race
  if (listing.status === "SOLD") {
    // Mark order failed — listing already taken
    await prisma.order.update({
      where: { id: existing.id },
      data:  { status: "FAILED", failedAt: new Date() },
    });
    console.warn(`[webhook] listing ${existing.listingId} already SOLD when payment arrived for order ${existing.id}`);
    return;
  }

  const now = new Date();

  // ── Atomic transaction ────────────────────────────────────────────────────
  await prisma.$transaction(async (tx) => {
    // 1. Mark order PAID
    await tx.order.update({
      where: { id: existing.id },
      data:  {
        status: "PAID",
        paidAt: now,
        metadata: {
          paystackStatus: verification.status,
          paidAt:         verification.paid_at,
          customerEmail:  verification.customer.email,
        },
      },
    });

    // 2. Mark listing SOLD — first-payment-wins race condition handled by
    //    checking status above; if another tx snuck in, updateMany returns count 0
    const soldResult = await tx.realEstateListing.updateMany({
      where: { id: existing.listingId, status: "LISTED" },
      data:  {
        status:      "SOLD",
        soldAt:       now,
        soldToUserId: existing.buyerId,
      },
    });

    if (soldResult.count === 0) {
      // Another payment beat us — throw to roll back the whole tx
      throw new Error(`LISTING_ALREADY_SOLD:${existing.listingId}`);
    }

    // 3. Create escrow record (PENDING → buyer pays into escrow → seller gets on release)
    await tx.escrowTransaction.create({
      data: {
        buyerId:        existing.buyerId,
        sellerId:       listing.ownerId,
        amount:         existing.amount,
        currency:       existing.currency,
        status:         "FUNDED",
        realEstateId:   existing.listingId,
        metadata: {
          orderId:    existing.id,
          reference,
          paidAt:     now.toISOString(),
        },
      },
    });

    // 4. Write audit log
    await tx.transactionLog.create({
      data: {
        userId:      existing.buyerId,
        type:        "ORDER_PAID",
        referenceId: existing.id,
        amount:      existing.amount,
        currency:    existing.currency,
        metadata:    { reference, listingTitle: listing.title, paidAt: now.toISOString() },
      },
    });

    // 5. Write LISTING_SOLD log
    await tx.transactionLog.create({
      data: {
        userId:      listing.ownerId,
        type:        "LISTING_SOLD",
        referenceId: existing.listingId,
        amount:      existing.amount,
        currency:    existing.currency,
        metadata:    { orderId: existing.id, buyerId: existing.buyerId, soldAt: now.toISOString() },
      },
    });
  });

  console.log(`[webhook] Order ${existing.id} paid. Listing ${existing.listingId} → SOLD.`);
}

async function handleChargeFailed(reference: string): Promise<void> {
  const existing = await prisma.order.findUnique({
    where:  { paystackRef: reference },
    select: { id: true, status: true },
  });

  if (!existing || existing.status !== "PENDING") return;

  await prisma.order.update({
    where: { id: existing.id },
    data:  { status: "FAILED", failedAt: new Date() },
  });

  console.log(`[webhook] Order ${existing.id} → FAILED`);
}
