// DWELLZER — GET /api/v1/orders/[id]
// Returns a single order — buyer or admin only.
// Used by payment/callback page to poll for status.
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const order = await prisma.order.findUnique({
    where:   { id: params.id },
    include: {
      listing: {
        select: {
          id:       true,
          title:    true,
          city:     true,
          country:  true,
          images:   true,
          currency: true,
          type:     true,
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
  }

  const userRole = (session!.user as any).role as UserRole;
  const isBuyer  = order.buyerId === session!.user.id;

  if (!isBuyer && !isAdmin(userRole)) {
    return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
  }

  return NextResponse.json({ success: true, data: order });
}
