// DWELLZER — POST /api/webhooks/veriff
//
// Receives Veriff webhook events. Events handled:
//   - verification.decision → maps Veriff status to our KycStatus,
//     calls processKYCDecision (already built in lib/kyc.ts)
//
// Security:
//   - HMAC-SHA256 signature verified against raw body with VERIFF_API_KEY
//   - Idempotent: if verification already in terminal state, skip
//   - Finds KycVerification by veriffSessionId (stored at session creation)
//
// Veriff webhook payload shape:
// {
//   "status": "success",
//   "verification": {
//     "id":         "session-uuid",
//     "status":     "approved" | "declined" | "resubmission_requested" | ...,
//     "vendorData": "userId",
//     "reason":     "...",        // present on declined
//     "reasonCode": 103,
//     "document":   { "type": "PASSPORT", "country": "NG" },
//     "person":     { "firstName": "...", "lastName": "..." }
//   },
//   "technicalData": { "ip": "..." }
// }

import { NextRequest, NextResponse } from "next/server";
import { verifyVeriffSignature, mapVeriffDecision } from "@/lib/veriff";
import { processKYCDecision } from "@/lib/kyc";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  // ── 1. Read raw body for HMAC verification ────────────────────────────────
  const rawBody  = await req.text();
  const signature = req.headers.get("x-hmac-signature") ?? "";

  const valid = await verifyVeriffSignature(rawBody, signature);
  if (!valid) {
    console.warn("[webhook/veriff] Invalid HMAC signature — rejected");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // ── 2. Parse event ─────────────────────────────────────────────────────────
  let payload: { status: string; verification: Record<string, unknown> };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const verification = payload.verification;
  if (!verification) {
    // Webhook ping or unknown event shape — acknowledge
    return NextResponse.json({ received: true });
  }

  const veriffSessionId = verification.id as string;
  const veriffStatus    = verification.status as string;
  const reason          = verification.reason as string | undefined;

  if (!veriffSessionId) {
    return NextResponse.json({ error: "Missing verification.id" }, { status: 400 });
  }

  // ── 3. Map Veriff status to our decision ───────────────────────────────────
  const decision = mapVeriffDecision(veriffStatus);
  if (!decision) {
    // Non-final event (started, submitted, etc.) — acknowledge but don't act
    console.log(`[webhook/veriff] Non-final status "${veriffStatus}" for session ${veriffSessionId} — ignored`);
    return NextResponse.json({ received: true });
  }

  // ── 4. Find the KycVerification record ────────────────────────────────────
  const kycRecord = await prisma.kycVerification.findUnique({
    where:  { veriffSessionId },
    select: { id: true, status: true, userId: true },
  });

  if (!kycRecord) {
    console.warn(`[webhook/veriff] No KycVerification found for session ${veriffSessionId}`);
    // Acknowledge so Veriff doesn't keep retrying — our record may have been deleted
    return NextResponse.json({ received: true });
  }

  // ── 5. Idempotency — skip if already in a terminal state ──────────────────
  const TERMINAL = ["APPROVED", "REJECTED"] as const;
  if (TERMINAL.includes(kycRecord.status as any) && decision !== "needs_more_info") {
    console.log(`[webhook/veriff] Session ${veriffSessionId} already in terminal state ${kycRecord.status} — skipped`);
    return NextResponse.json({ received: true });
  }

  // ── 6. Process decision — uses system account (no reviewer for webhook) ────
  // processKYCDecision expects a reviewedById — use a sentinel system userId
  // or the userId of the subject themselves for audit purposes
  await processKYCDecision(
    kycRecord.id,
    decision,
    kycRecord.userId,  // system actor (no human reviewer for automated decision)
    {
      rejectionReason: decision === "rejected"        ? (reason ?? "Identity verification failed") : undefined,
      adminNotes:      decision === "needs_more_info" ? (reason ?? "Additional documents required") : undefined,
    }
  );

  console.log(`[webhook/veriff] Session ${veriffSessionId} → ${decision} for user ${kycRecord.userId}`);
  return NextResponse.json({ received: true });
}
