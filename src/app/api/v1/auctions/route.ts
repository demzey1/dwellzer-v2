// DWELZER — Auctions API: POST /api/v1/auctions/[id]/bid
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { placeBid, resolveAuction } from "@/lib/auction";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auction = await prisma.auction.findUnique({
    where: { id: params.id },
    include: {
      item: true,
      seller: { select: { id: true, name: true } },
      bids: { orderBy: { placedAt: "desc" }, take: 20, include: { bidder: { select: { name: true } } } },
      _count: { select: { bids: true } },
    },
  });
  if (!auction) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true, data: auction });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const body = await req.json();
  const action = body.action as string;

  if (action === "bid") {
    const amount = Number(body.amount);
    if (!amount || isNaN(amount)) {
      return NextResponse.json({ success: false, error: "Invalid bid amount" }, { status: 400 });
    }

    try {
      const result = await placeBid({ auctionId: params.id, bidderId: session!.user.id, bidAmount: amount });
      return NextResponse.json({ success: true, data: result });
    } catch (err: any) {
      return NextResponse.json({ success: false, error: err.message }, { status: 400 });
    }
  }

  if (action === "resolve") {
    // Lord can force-resolve
    const tier = (session!.user as any).tier;
    if (tier !== "LORD" && tier !== "DIRECTOR") {
      return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
    }
    const result = await resolveAuction(params.id, session!.user.id);
    return NextResponse.json({ success: true, data: result });
  }

  return NextResponse.json({ success: false, error: "Unknown action" }, { status: 400 });
}
