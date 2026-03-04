// DWELLZER — DELETE /api/admin/announcements/[id]
// Admin: deactivate (soft delete) an announcement
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await requireAdmin();
  if (error) return error;

  await prisma.announcement.update({
    where: { id: params.id },
    data:  { isActive: false },
  });

  return NextResponse.json({ success: true, message: "Announcement deactivated" });
}
