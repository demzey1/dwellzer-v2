// DWELLZER — POST /api/v1/admin/listings/[id]/moderate
// Requires role === ADMIN (not just DIRECTOR tier).
// This is a legacy route kept for compatibility — the primary route is
// /api/admin/listings/[id]/moderate which has full action support.
// Both now require requireAdmin() — same guard, same protection.
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["approve", "reject"]),
  reason: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  const body   = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Invalid action" },
      { status: 400 }
    );
  }

  const { action, reason } = parsed.data;

  const listing = await prisma.realEstateListing.findUnique({
    where:  { id: params.id },
    select: { id: true },
  });
  if (!listing) {
    return NextResponse.json(
      { success: false, error: "Listing not found" },
      { status: 404 }
    );
  }

  await prisma.realEstateListing.update({
    where: { id: params.id },
    data: {
      status:          action === "approve" ? "LISTED" : "REJECTED",
      moderatedById:   session!.user.id,
      moderatedAt:     new Date(),
      publishedAt:     action === "approve" ? new Date() : null,
      ...(action === "reject" && reason
        ? { rejectionReason: reason }
        : {}),
    },
  });

  return NextResponse.json({ success: true, message: `Listing ${action}d` });
}
