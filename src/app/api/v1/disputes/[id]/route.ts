// DWELLZER — GET /api/v1/disputes/[id]
// Returns a single dispute with full thread.
// Accessible by: the owner of the dispute OR an admin.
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

  const dispute = await prisma.dispute.findUnique({
    where:   { id: params.id },
    include: {
      messages: {
        include: { author: { select: { id: true, name: true, avatar: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!dispute) {
    return NextResponse.json({ success: false, error: "Dispute not found" }, { status: 404 });
  }

  const userRole  = (session!.user as any).role as UserRole;
  const isOwner   = dispute.userId === session!.user.id;

  if (!isOwner && !isAdmin(userRole)) {
    return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
  }

  return NextResponse.json({ success: true, data: dispute });
}
