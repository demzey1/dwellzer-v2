// DWELZER — Escrow State Machine
// Stage 3: Immutable transitions + full TransactionLog writes

import { prisma } from "@/lib/prisma";
import { EscrowStatus, TransactionType } from "@prisma/client";

type EscrowTransition = {
  from: EscrowStatus[];
  to: EscrowStatus;
  logType: TransactionType;
};

const ALLOWED_TRANSITIONS: EscrowTransition[] = [
  { from: ["PENDING"], to: "FUNDED", logType: "ESCROW_FUNDED" },
  { from: ["FUNDED"], to: "HELD", logType: "ESCROW_HELD" },
  { from: ["HELD"], to: "RELEASED", logType: "ESCROW_RELEASED" },
  { from: ["HELD"], to: "DISPUTED", logType: "ESCROW_DISPUTED" },
  { from: ["DISPUTED"], to: "RESOLVED", logType: "ESCROW_RESOLVED" },
  { from: ["DISPUTED"], to: "REFUNDED", logType: "ESCROW_REFUNDED" },
  { from: ["RESOLVED"], to: "RELEASED", logType: "ESCROW_RELEASED" },
  { from: ["PENDING"], to: "CANCELLED", logType: "ESCROW_CANCELLED" },
];

const TERMINAL_STATES: EscrowStatus[] = ["RELEASED", "REFUNDED", "CANCELLED"];

export async function transitionEscrow(
  escrowId: string,
  newStatus: EscrowStatus,
  actorId: string,
  notes?: string
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const escrow = await tx.escrowTransaction.findUniqueOrThrow({
      where: { id: escrowId },
    });

    // Immutability: terminal states cannot transition
    if (TERMINAL_STATES.includes(escrow.status)) {
      throw new Error(
        `Escrow ${escrowId} is in terminal state ${escrow.status} — cannot transition.`
      );
    }

    // Validate transition is allowed
    const allowedTransition = ALLOWED_TRANSITIONS.find(
      (t) => t.from.includes(escrow.status) && t.to === newStatus
    );

    if (!allowedTransition) {
      throw new Error(
        `Invalid escrow transition: ${escrow.status} → ${newStatus}`
      );
    }

    // Build update payload
    const updateData: Record<string, unknown> = { status: newStatus };
    if (newStatus === "RELEASED") updateData.releasedAt = new Date();
    if (newStatus === "REFUNDED") updateData.refundedAt = new Date();
    if (newStatus === "RESOLVED") {
      updateData.resolvedAt = new Date();
      updateData.resolvedById = actorId;
      updateData.resolutionNotes = notes;
    }
    if (newStatus === "DISPUTED") updateData.disputeReason = notes;

    // Update escrow
    await tx.escrowTransaction.update({
      where: { id: escrowId },
      data: updateData,
    });

    // Write immutable log entry
    await tx.transactionLog.create({
      data: {
        userId: actorId,
        type: allowedTransition.logType,
        escrowId,
        amount: escrow.amount,
        currency: escrow.currency,
        metadata: {
          previousStatus: escrow.status,
          newStatus,
          notes,
          timestamp: new Date(),
        },
      },
    });
  });
}

export async function createEscrow({
  buyerId,
  sellerId,
  amount,
  currency = "USD",
  bookingId,
  auctionId,
  realEstateId,
  marketplaceId,
}: {
  buyerId: string;
  sellerId: string;
  amount: number;
  currency?: string;
  bookingId?: string;
  auctionId?: string;
  realEstateId?: string;
  marketplaceId?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const escrow = await tx.escrowTransaction.create({
      data: {
        buyerId,
        sellerId,
        amount,
        currency,
        status: "PENDING",
        bookingId,
        auctionId,
        realEstateId,
        marketplaceId,
      },
    });

    await tx.transactionLog.create({
      data: {
        userId: buyerId,
        type: "ESCROW_CREATED",
        escrowId: escrow.id,
        amount,
        currency,
        metadata: { timestamp: new Date() },
      },
    });

    return escrow;
  });
}
