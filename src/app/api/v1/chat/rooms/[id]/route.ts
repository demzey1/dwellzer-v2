// DWELZER — Chat Rooms API
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const listingType = req.nextUrl.searchParams.get("type") ?? "realEstate";

  // Find or create chat room for this listing
  const where: Record<string, string> = {};
  if (listingType === "realEstate") where.realEstateId = params.id;
  else if (listingType === "hotel") where.hotelId = params.id;
  else if (listingType === "shortlet") where.shortletId = params.id;
  else if (listingType === "marketplace") where.marketplaceId = params.id;

  let room = await prisma.chatRoom.findFirst({
    where,
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        take: 50,
        include: { sender: { select: { id: true, name: true, avatar: true } } },
      },
      participants: { include: { user: { select: { id: true, name: true, avatar: true } } } },
    },
  });

  if (!room) {
    room = await prisma.chatRoom.create({
      data: {
        ...where,
        participants: {
          create: [{ userId: session!.user.id }],
        },
      },
      include: {
        messages: { orderBy: { createdAt: "asc" }, take: 50, include: { sender: { select: { id: true, name: true, avatar: true } } } },
        participants: { include: { user: { select: { id: true, name: true, avatar: true } } } },
      },
    });
  } else {
    // Add user to room if not already participant
    const isParticipant = room.participants.some((p) => p.userId === session!.user.id);
    if (!isParticipant) {
      await prisma.chatRoomParticipant.create({ data: { roomId: room.id, userId: session!.user.id } });
    }
  }

  // Map messages for client
  const messages = room.messages.map((m) => ({
    id: m.id,
    roomId: m.roomId,
    senderId: m.senderId,
    senderName: (m as any).sender.name,
    senderAvatar: (m as any).sender.avatar,
    content: m.content,
    createdAt: m.createdAt,
  }));

  return NextResponse.json({ success: true, data: { ...room, messages } });
}
