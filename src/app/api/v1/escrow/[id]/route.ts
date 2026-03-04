// DWELLZER — Escrow API
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, isAdmin } from "@/lib/rbac";
import { transitionEscrow } from "@/lib/escrow";
import { prisma } from "@/lib/prisma";
import type { UserRole, EscrowStatus } from "@prisma/client";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const escrow = await prisma.escrowTransaction.findUnique({
    where: { id: params.id },
    include: {
      buyer:  { select: { id: true, name: true, email: true } },
      seller: { select: { id: true, name: true, email: true } },
      logs:   { orderBy: { createdAt: "desc" } },
    },
  });

  if (!escrow) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

  const role = (session!.user as any).role as UserRole;
  const isParty = escrow.buyerId === session!.user.id || escrow.sellerId === session!.user.id;
  if (!isParty && !isAdmin(role)) {
    return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
  }

  return NextResponse.json({ success: true, data: escrow });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const body = await req.json();
  const action = body.action as string;
  const role = (session!.user as any).role as UserRole;

  const escrow = await prisma.escrowTransaction.findUnique({ where: { id: params.id } });
  if (!escrow) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

  try {
    if (action === "release") {
      const canRelease = escrow.sellerId === session!.user.id || isAdmin(role);
      if (!canRelease) return NextResponse.json({ success: false, error: "Only seller or admin can release" }, { status: 403 });
      await transitionEscrow(params.id, "RELEASED", session!.user.id, body.notes);
    } else if (action === "dispute") {
      if (escrow.buyerId !== session!.user.id) return NextResponse.json({ success: false, error: "Only buyer can dispute" }, { status: 403 });
      await transitionEscrow(params.id, "DISPUTED", session!.user.id, body.reason);
    } else if (action === "resolve") {
      if (!isAdmin(role)) return NextResponse.json({ success: false, error: "Admin required" }, { status: 403 });
      const newStatus: EscrowStatus = body.outcome === "release" ? "RESOLVED" : "REFUNDED";
      await transitionEscrow(params.id, newStatus, session!.user.id, body.notes);
    } else {
      return NextResponse.json({ success: false, error: "Unknown action" }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "Escrow updated" });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
