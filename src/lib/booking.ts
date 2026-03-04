// DWELZER — Booking State Machine + Availability Logic

import { prisma } from "@/lib/prisma";
import { BookingStatus } from "@prisma/client";
import { createEscrow, transitionEscrow } from "@/lib/escrow";

// ─────────────────────────────────────────
// AVAILABILITY CHECK
// ─────────────────────────────────────────

export async function checkAvailability({
  hotelRoomId,
  shortletId,
  checkIn,
  checkOut,
  excludeBookingId,
}: {
  hotelRoomId?: string;
  shortletId?: string;
  checkIn: Date;
  checkOut: Date;
  excludeBookingId?: string;
}): Promise<boolean> {
  if (!hotelRoomId && !shortletId) throw new Error("Must provide hotelRoomId or shortletId");

  const conflicts = await prisma.booking.findMany({
    where: {
      AND: [
        hotelRoomId ? { hotelRoomId } : { shortletId },
        { status: { notIn: ["CANCELLED"] } },
        { checkIn: { lt: checkOut } },
        { checkOut: { gt: checkIn } },
        excludeBookingId ? { id: { not: excludeBookingId } } : {},
      ],
    },
  });

  return conflicts.length === 0;
}

// ─────────────────────────────────────────
// BOOKING CREATION
// ─────────────────────────────────────────

export async function createBooking({
  guestId,
  hostId,
  checkIn,
  checkOut,
  guestCount,
  totalAmount,
  currency = "USD",
  specialNotes,
  hotelId,
  hotelRoomId,
  shortletId,
}: {
  guestId: string;
  hostId: string;
  checkIn: Date;
  checkOut: Date;
  guestCount: number;
  totalAmount: number;
  currency?: string;
  specialNotes?: string;
  hotelId?: string;
  hotelRoomId?: string;
  shortletId?: string;
}) {
  // Validate no overlapping bookings
  const isAvailable = await checkAvailability({ hotelRoomId, shortletId, checkIn, checkOut });
  if (!isAvailable) throw new Error("Selected dates are not available");

  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.create({
      data: {
        guestId,
        hostId,
        checkIn,
        checkOut,
        guestCount,
        totalAmount,
        currency,
        specialNotes,
        hotelId,
        hotelRoomId,
        shortletId,
        status: "PENDING",
      },
    });

    // Log booking creation
    await tx.transactionLog.create({
      data: {
        userId: guestId,
        type: "BOOKING_CREATED",
        amount: totalAmount,
        currency,
        referenceId: booking.id,
        metadata: { checkIn, checkOut, guestCount },
      },
    });

    // Initiate escrow
    const escrow = await createEscrow({ buyerId: guestId, sellerId: hostId, amount: totalAmount, currency, bookingId: booking.id });

    return { booking, escrow };
  });
}

// ─────────────────────────────────────────
// BOOKING STATUS TRANSITIONS
// ─────────────────────────────────────────

type BookingTransition = { from: BookingStatus[]; to: BookingStatus };

const ALLOWED_BOOKING_TRANSITIONS: BookingTransition[] = [
  { from: ["PENDING"], to: "CONFIRMED" },
  { from: ["PENDING"], to: "CANCELLED" },
  { from: ["CONFIRMED"], to: "ACTIVE" },
  { from: ["CONFIRMED"], to: "CANCELLED" },
  { from: ["ACTIVE"], to: "COMPLETED" },
];

export async function transitionBooking(
  bookingId: string,
  newStatus: BookingStatus,
  actorId: string,
  cancelReason?: string
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
      include: { escrowTransaction: true },
    });

    const allowed = ALLOWED_BOOKING_TRANSITIONS.find(
      (t) => t.from.includes(booking.status) && t.to === newStatus
    );
    if (!allowed) throw new Error(`Invalid booking transition: ${booking.status} → ${newStatus}`);

    const updateData: Record<string, unknown> = { status: newStatus };
    if (newStatus === "CANCELLED") {
      updateData.cancelledAt = new Date();
      updateData.cancelReason = cancelReason;
    }

    await tx.booking.update({ where: { id: bookingId }, data: updateData });

    await tx.transactionLog.create({
      data: {
        userId: actorId,
        type: newStatus === "CONFIRMED" ? "BOOKING_CONFIRMED"
          : newStatus === "CANCELLED" ? "BOOKING_CANCELLED"
          : "BOOKING_COMPLETED",
        referenceId: bookingId,
        metadata: { previousStatus: booking.status, newStatus, cancelReason },
      },
    });

    // Sync escrow state
    if (booking.escrowTransaction) {
      const escrowId = booking.escrowTransaction.id;
      if (newStatus === "CONFIRMED") await transitionEscrow(escrowId, "HELD", actorId);
      if (newStatus === "COMPLETED") await transitionEscrow(escrowId, "RELEASED", actorId, "Booking completed — auto release");
      if (newStatus === "CANCELLED" && booking.escrowTransaction.status === "FUNDED") {
        await transitionEscrow(escrowId, "REFUNDED", actorId, cancelReason);
      }
    }
  });
}
