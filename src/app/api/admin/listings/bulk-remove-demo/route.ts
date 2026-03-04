// DWELLZER — POST /api/admin/listings/bulk-remove-demo
// Admin: safely remove ALL demo listings (isDemo=true) in a single transaction
// Skips SOLD listings — those must remain visible
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  const adminId = session!.user.id;
  const now = new Date();

  // Count what will be affected (excluding SOLD)
  const eligible = await prisma.realEstateListing.count({
    where: {
      isDemo: true,
      status: { not: "SOLD" },
    },
  });

  if (eligible === 0) {
    return NextResponse.json({ success: true, message: "No demo listings to remove", removed: 0 });
  }

  // Bulk update — only non-SOLD demo listings
  const result = await prisma.realEstateListing.updateMany({
    where: {
      isDemo: true,
      status: { not: "SOLD" },
    },
    data: {
      status:       "REMOVED",
      removedById:  adminId,
      removedAt:    now,
      removedReason: "Bulk demo removal by admin",
    },
  });

  return NextResponse.json({
    success: true,
    message: `${result.count} demo listing(s) removed`,
    removed: result.count,
  });
}
