// DWELZER — Bookings API: POST /api/v1/bookings
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { createBooking } from "@/lib/booking";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createBookingSchema = z.object({
  checkIn: z.coerce.date(),
  checkOut: z.coerce.date(),
  guestCount: z.number().int().positive(),
  specialNotes: z.string().optional(),
  hotelId: z.string().optional(),
  hotelRoomId: z.string().optional(),
  shortletId: z.string().optional(),
}).refine((d) => d.checkOut > d.checkIn, { message: "Check-out must be after check-in" })
  .refine((d) => d.hotelRoomId || d.shortletId, { message: "Must provide hotelRoomId or shortletId" });

export async function GET(req: NextRequest) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const bookings = await prisma.booking.findMany({
    where: { guestId: session!.user.id },
    include: {
      hotel: { select: { id: true, name: true, address: true } },
      shortlet: { select: { id: true, title: true, address: true } },
      escrowTransaction: { select: { id: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ success: true, data: bookings });
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  try {
    const body = await req.json();
    const data = createBookingSchema.parse(body);

    // Determine host and price
    let hostId: string;
    let totalAmount: number;

    if (data.hotelRoomId) {
      const room = await prisma.hotelRoom.findUniqueOrThrow({
        where: { id: data.hotelRoomId },
        include: { hotel: true },
      });
      hostId = room.hotel.ownerId;
      const nights = Math.ceil((data.checkOut.getTime() - data.checkIn.getTime()) / (1000 * 60 * 60 * 24));
      totalAmount = Number(room.pricePerNight) * nights;
    } else {
      const shortlet = await prisma.shortlet.findUniqueOrThrow({ where: { id: data.shortletId } });
      hostId = shortlet.ownerId;
      const nights = Math.ceil((data.checkOut.getTime() - data.checkIn.getTime()) / (1000 * 60 * 60 * 24));
      totalAmount = Number(shortlet.pricePerNight) * nights;
    }

    const result = await createBooking({
      guestId: session!.user.id,
      hostId,
      totalAmount,
      ...data,
    });

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: "Validation failed", details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: err.message ?? "Booking failed" }, { status: 400 });
  }
}
