// DWELLZER — POST /api/v1/kyc
// Creates a Veriff session for the authenticated user, stores a KycVerification
// record with veriffSessionId, updates user.kycStatus → PENDING, and returns
// the Veriff-hosted URL to redirect the user to.
//
// Guards:
//   - authenticated (any tier)
//   - canSubmit: kycStatus must be NOT_SUBMITTED | REJECTED | NEEDS_MORE_INFO
//   - blocks if already PENDING or APPROVED
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createVeriffSession, type VeriffDocumentType } from "@/lib/veriff";
import { z } from "zod";

const SUBMITTABLE_STATUSES = ["NOT_SUBMITTED", "REJECTED", "NEEDS_MORE_INFO"] as const;

const schema = z.object({
  documentType: z.enum(["PASSPORT", "ID_CARD", "DRIVERS_LICENSE", "RESIDENCE_PERMIT"]),
  country:      z.string().length(2, "Country must be a 2-letter ISO code").toUpperCase(),
  firstName:    z.string().min(1).max(60).trim(),
  lastName:     z.string().min(1).max(60).trim(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where:  { id: session.user.id },
    select: { id: true, kycStatus: true, name: true, email: true },
  });

  if (!user) {
    return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
  }

  if (!SUBMITTABLE_STATUSES.includes(user.kycStatus as any)) {
    const msg =
      user.kycStatus === "PENDING"
        ? "Your KYC is already under review. Please wait for our team to respond."
        : "Your KYC is already approved.";
    return NextResponse.json({ success: false, error: msg }, { status: 409 });
  }

  const body   = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Validation failed", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const { documentType, country, firstName, lastName } = parsed.data;

  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/kyc?verified=1`;

  // Create Veriff session
  let veriffSession;
  try {
    veriffSession = await createVeriffSession({
      userId:       user.id,
      firstName,
      lastName,
      documentType: documentType as VeriffDocumentType,
      country,
      callbackUrl,
    });
  } catch (err: any) {
    console.error("[kyc] Veriff session creation failed:", err.message);
    return NextResponse.json(
      { success: false, error: "Could not start verification — please try again" },
      { status: 502 }
    );
  }

  // Store KycVerification record + update user status — atomic
  await prisma.$transaction(async (tx) => {
    await tx.kycVerification.create({
      data: {
        userId:          user.id,
        veriffSessionId: veriffSession.id,
        status:          "PENDING",
        documentType,
        documentCountry: country,
      },
    });

    await tx.user.update({
      where: { id: user.id },
      data:  { kycStatus: "PENDING" },
    });

    await tx.transactionLog.create({
      data: {
        userId:      user.id,
        type:        "KYC_APPROVED",   // used as generic KYC event — closest available type
        referenceId: veriffSession.id,
        metadata:    {
          event:        "KYC_SUBMITTED",
          documentType,
          country,
          sessionId:    veriffSession.id,
        },
      },
    });
  });

  return NextResponse.json({
    success:     true,
    sessionId:   veriffSession.id,
    redirectUrl: veriffSession.url,
  });
}
