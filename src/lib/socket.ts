// DWELZER — Socket.io Server
// Real-time: auction bidding + chat

import { Server as HTTPServer } from "http";
import { Server as SocketServer } from "socket.io";
import { auth } from "@/lib/auth";
import { placeBid } from "@/lib/auction";
import { prisma } from "@/lib/prisma";

let io: SocketServer;

export function initSocketServer(httpServer: HTTPServer) {
  if (io) return io;

  io = new SocketServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL,
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  io.on("connection", (socket) => {
    const userId = socket.handshake.auth?.userId as string;
    if (!userId) {
      socket.disconnect();
      return;
    }

    console.log(`[Socket] User ${userId} connected: ${socket.id}`);

    // ── AUCTION ROOM ──────────────────────────
    socket.on("auction:join", (auctionId: string) => {
      socket.join(`auction:${auctionId}`);
    });

    socket.on("auction:leave", (auctionId: string) => {
      socket.leave(`auction:${auctionId}`);
    });

    socket.on("auction:place_bid", async ({ auctionId, amount }: { auctionId: string; amount: number }) => {
      try {
        const result = await placeBid({ auctionId, bidderId: userId, bidAmount: amount });

        const auction = await prisma.auction.findUnique({
          where: { id: auctionId },
          select: { endTime: true, currentBid: true },
        });

        io.to(`auction:${auctionId}`).emit("auction:bid", {
          auctionId,
          bidAmount: amount,
          bidderId: userId,
          timestamp: new Date(),
          timeRemaining: auction ? auction.endTime.getTime() - Date.now() : 0,
          newEndTime: result.newEndTime,
        });
      } catch (err: any) {
        socket.emit("auction:error", { message: err.message });
      }
    });

    // ── CHAT ROOM ─────────────────────────────
    socket.on("chat:join", (roomId: string) => {
      socket.join(`chat:${roomId}`);
    });

    socket.on("chat:leave", (roomId: string) => {
      socket.leave(`chat:${roomId}`);
    });

    socket.on("chat:send", async ({ roomId, content }: { roomId: string; content: string }) => {
      try {
        const message = await prisma.message.create({
          data: { roomId, senderId: userId, content },
          include: { sender: { select: { name: true, avatar: true } } },
        });

        io.to(`chat:${roomId}`).emit("chat:message", {
          id: message.id,
          roomId,
          senderId: userId,
          senderName: message.sender.name,
          senderAvatar: message.sender.avatar,
          content,
          createdAt: message.createdAt,
        });
      } catch (err: any) {
        socket.emit("chat:error", { message: err.message });
      }
    });

    socket.on("disconnect", () => {
      console.log(`[Socket] User ${userId} disconnected`);
    });
  });

  // Auction timer broadcast (every second for CLOSING auctions)
  setInterval(async () => {
    const closingAuctions = await prisma.auction.findMany({
      where: { status: { in: ["LIVE", "CLOSING"] } },
      select: { id: true, endTime: true, status: true },
    });

    for (const auction of closingAuctions) {
      const timeRemaining = auction.endTime.getTime() - Date.now();
      if (timeRemaining <= 60000) {
        io.to(`auction:${auction.id}`).emit("auction:timer", {
          auctionId: auction.id,
          timeRemaining: Math.max(0, timeRemaining),
        });
      }
    }
  }, 1000);

  return io;
}

export function getIO(): SocketServer {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
}
