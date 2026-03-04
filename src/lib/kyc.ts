// DWELLZER — KYC lib
import { prisma } from "@/lib/prisma";
import { KycStatus } from "@prisma/client";

/**
 * Initiate a KYC submission for a user.
 * Creates a KycVerification record and updates user.kycStatus → PENDING.
 */
export async function initiateKYC(
  userId: string,
  documentType: string,
  documentCountry: string,
  documentUrl?: string,
  selfieUrl?: string
) {
  return prisma.$transaction(async (tx) => {
    const verification = await tx.kycVerification.create({
      data: {
        userId,
        status: KycStatus.PENDING,
        documentType,
        documentCountry,
        documentUrl,
        selfieUrl,
      },
    });

    await tx.user.update({
      where: { id: userId },
      data: { kycStatus: KycStatus.PENDING },
    });

    return verification;
  });
}

/**
 * Process a KYC webhook or admin decision.
 * Updates the verification record and syncs user.kycStatus.
 */
export async function processKYCDecision(
  verificationId: string,
  decision: "approved" | "rejected" | "needs_more_info",
  reviewedById: string,
  options?: { rejectionReason?: string; adminNotes?: string }
) {
  const kycStatus: KycStatus =
    decision === "approved"       ? KycStatus.APPROVED
    : decision === "rejected"     ? KycStatus.REJECTED
    : KycStatus.NEEDS_MORE_INFO;

  return prisma.$transaction(async (tx) => {
    const verification = await tx.kycVerification.update({
      where: { id: verificationId },
      data: {
        status:          kycStatus,
        reviewedAt:      new Date(),
        reviewedById,
        rejectionReason: options?.rejectionReason,
        adminNotes:      options?.adminNotes,
      },
      select: { userId: true },
    });

    await tx.user.update({
      where: { id: verification.userId },
      data: { kycStatus },
    });

    await tx.transactionLog.create({
      data: {
        userId:      verification.userId,
        type:        kycStatus === KycStatus.APPROVED ? "KYC_APPROVED" : "KYC_REJECTED",
        referenceId: verificationId,
        metadata:    { decision, reviewedById },
      },
    });

    return verification;
  });
}
