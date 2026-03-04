// DWELLZER — POST /api/v1/auth/kyc
// Internal KYC webhook handler (legacy route).
// The primary Veriff webhook is at /api/webhooks/veriff.
// This route handles direct KYC decision updates using processKYCDecision.
import { NextRequest, NextResponse } from "next/server";
import { processKYCDecision } from "@/lib/kyc";
import { prisma } from "@/lib/prisma";
import { createHmac } from "crypto";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const body = JSON.parse(rawBody);

  // Verify webhook signature
  const signature = req.headers.get("x-hmac-signature");
  const secret = process.env.VERIFF_WEBHOOK_SECRET ?? "";
  const expected = createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  if (signature !== expected) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const veriffSessionId = body?.verification?.id as string | undefined;
  const veriffStatus    = body?.verification?.status as string | undefined;

  if (!veriffSessionId || !veriffStatus) {
    return NextResponse.json({ received: true });
  }

  // Map Veriff status to our decision
  const decisionMap: Record<string, "approved" | "rejected" | "needs_more_info"> = {
    approved:                  "approved",
    declined:                  "rejected",
    resubmission_requested:    "needs_more_info",
  };
  const decision = decisionMap[veriffStatus];
  if (!decision) {
    return NextResponse.json({ received: true });
  }

  const kycRecord = await prisma.kycVerification.findUnique({
    where:  { veriffSessionId },
    select: { id: true, userId: true },
  });

  if (!kycRecord) {
    return NextResponse.json({ received: true });
  }

  await processKYCDecision(kycRecord.id, decision, kycRecord.userId, {
    rejectionReason: decision === "rejected" ? "Identity verification failed" : undefined,
    adminNotes:      decision === "needs_more_info" ? "Additional documents required" : undefined,
  });

  return NextResponse.json({ ok: true });
}
