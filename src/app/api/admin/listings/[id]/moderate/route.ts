// DWELLZER — POST /api/admin/listings/[id]/moderate
// Admin: approve | reject | delist | relist | remove
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["approve", "reject", "delist", "relist", "remove"]),
  reason: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Invalid request" },
      { status: 400 }
    );
  }

  const { action, reason } = parsed.data;
  const adminId = session!.user.id;
  const now = new Date();

  // Fetch current listing to validate allowed transitions
  const listing = await prisma.realEstateListing.findUnique({
    where: { id: params.id },
    select: { status: true, soldAt: true },
  });

  if (!listing) {
    return NextResponse.json({ success: false, error: "Listing not found" }, { status: 404 });
  }

  // Block removing a SOLD listing — must stay visible
  if (action === "remove" && listing.soldAt) {
    return NextResponse.json(
      { success: false, error: "Cannot remove a sold listing. It must remain publicly visible." },
      { status: 409 }
    );
  }

  const updateMap: Record<string, object> = {
    approve: {
      status:       "LISTED",
      approvedById: adminId,
      approvedAt:   now,
      publishedAt:  now,
      rejectionReason: null,
    },
    reject: {
      status:          "REJECTED",
      rejectionReason: reason ?? "Did not meet listing standards",
    },
    delist: {
      status: "DELISTED",
    },
    relist: {
      status:      "LISTED",
      removedAt:   null,
      removedById: null,
      removedReason: null,
    },
    remove: {
      status:       "REMOVED",
      removedById:  adminId,
      removedAt:    now,
      removedReason: reason ?? "Removed by admin",
    },
  };

  await prisma.realEstateListing.update({
    where: { id: params.id },
    data:  updateMap[action],
  });

  return NextResponse.json({ success: true, message: `Listing ${action}d` });
}
