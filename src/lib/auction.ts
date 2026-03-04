// DWELZER — Auction State Machine + Anti-Sniping Logic

import { prisma } from "@/lib/prisma";
import { AuctionStatus } from "@prisma/client";
import { createEscrow } from "@/lib/escrow";

const MAX_ANTI_SNIPE_RESETS = 3;
const ANTI_SNIPE_EXTENSION_MS = 60 * 1000; // 60 seconds
const CLOSING_WINDOW_MS = 60 * 1000; // enter CLOSING in last 60s

// ─────────────────────────────────────────
// PLACE BID
// ─────────────────────────────────────────

export async function placeBid({
  auctionId,
  bidderId,
  bidAmount,
}: {
  auctionId: string;
  bidderId: string;
  bidAmount: number;
}): Promise<{ success: boolean; message: string; newEndTime?: Date }> {
  return prisma.$transaction(async (tx) => {
    const auction = await tx.auction.findUniqueOrThrow({
      where: { id: auctionId },
      include: { bids: { orderBy: { placedAt: "desc" }, take: 1 } },
    });

    if (!["LIVE", "CLOSING"].includes(auction.status)) {
      throw new Error("Auction is not accepting bids");
    }

    if (new Date() > auction.endTime) {
      throw new Error("Auction has ended");
    }

    const minBid = auction.currentBid
      ? Number(auction.currentBid) + Number(auction.bidIncrement)
      : Number(auction.startingPrice);

    if (bidAmount < minBid) {
      throw new Error(`Minimum bid is ${minBid} ${auction.currency}`);
    }

    if (auction.bids[0]?.bidderId === bidderId) {
      throw new Error("You are already the highest bidder");
    }

    // Mark previous winning bid as not winning
    if (auction.bids[0]) {
      await tx.auctionBid.update({
        where: { id: auction.bids[0].id },
        data: { isWinning: false },
      });
    }

    // Create new bid
    await tx.auctionBid.create({
      data: { auctionId, bidderId, amount: bidAmount, isWinning: true },
    });

    // Anti-sniping: extend time if in CLOSING and resets remaining
    let newEndTime = auction.endTime;
    let newStatus = auction.status;
    const timeLeft = auction.endTime.getTime() - Date.now();

    if (
      auction.status === "CLOSING" &&
      timeLeft <= CLOSING_WINDOW_MS &&
      auction.antiSnipeResets < MAX_ANTI_SNIPE_RESETS
    ) {
      newEndTime = new Date(Date.now() + ANTI_SNIPE_EXTENSION_MS);
      await tx.auction.update({
        where: { id: auctionId },
        data: {
          currentBid: bidAmount,
          antiSnipeResets: auction.antiSnipeResets + 1,
          endTime: newEndTime,
        },
      });
    } else {
      // Check if we should enter CLOSING
      if (auction.status === "LIVE" && timeLeft <= CLOSING_WINDOW_MS) {
        newStatus = "CLOSING";
      }
      await tx.auction.update({
        where: { id: auctionId },
        data: { currentBid: bidAmount, status: newStatus },
      });
    }

    // Log bid
    await tx.transactionLog.create({
      data: {
        userId: bidderId,
        type: "BID_PLACED",
        referenceId: auctionId,
        amount: bidAmount,
        currency: auction.currency,
        metadata: { auctionId, bidAmount, timestamp: new Date() },
      },
    });

    return {
      success: true,
      message: "Bid placed successfully",
      newEndTime,
    };
  });
}

// ─────────────────────────────────────────
// RESOLVE AUCTION WINNER
// ─────────────────────────────────────────

export async function resolveAuction(auctionId: string, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const auction = await tx.auction.findUniqueOrThrow({
      where: { id: auctionId },
      include: {
        bids: { where: { isWinning: true }, take: 1 },
        item: true,
      },
    });

    if (!["ENDED", "CLOSING"].includes(auction.status)) {
      throw new Error("Auction cannot be resolved yet");
    }

    const winningBid = auction.bids[0];

    if (!winningBid || (auction.reservePrice && Number(winningBid.amount) < Number(auction.reservePrice))) {
      // No winner — cancel
      await tx.auction.update({
        where: { id: auctionId },
        data: { status: "CANCELLED" },
      });
      await tx.transactionLog.create({
        data: {
          userId: actorId,
          type: "AUCTION_CANCELLED",
          referenceId: auctionId,
          metadata: { reason: "Reserve not met or no bids" },
        },
      });
      return { winner: null };
    }

    // Set winner
    await tx.auction.update({
      where: { id: auctionId },
      data: {
        status: "COMPLETED",
        winnerId: winningBid.bidderId,
        winningBid: winningBid.amount,
        resolvedAt: new Date(),
      },
    });

    // Create escrow for winner
    const escrow = await createEscrow({
      buyerId: winningBid.bidderId,
      sellerId: auction.sellerId,
      amount: Number(winningBid.amount),
      currency: auction.currency,
      auctionId: auction.id,
    });

    await tx.transactionLog.create({
      data: {
        userId: actorId,
        type: "AUCTION_ENDED",
        referenceId: auctionId,
        amount: winningBid.amount,
        currency: auction.currency,
        metadata: { winnerId: winningBid.bidderId, escrowId: escrow.id },
      },
    });

    return { winner: winningBid.bidderId, escrow };
  });
}

// ─────────────────────────────────────────
// TRANSITION LIVE → CLOSING (called by cron)
// ─────────────────────────────────────────

export async function activateScheduledAuctions() {
  const now = new Date();
  await prisma.auction.updateMany({
    where: { status: "SCHEDULED", startTime: { lte: now } },
    data: { status: "LIVE" },
  });
}

export async function closeExpiredAuctions() {
  const now = new Date();
  const expired = await prisma.auction.findMany({
    where: { status: { in: ["LIVE", "CLOSING"] }, endTime: { lte: now } },
  });
  for (const a of expired) {
    await prisma.auction.update({
      where: { id: a.id },
      data: { status: "ENDED" },
    });
  }
}
