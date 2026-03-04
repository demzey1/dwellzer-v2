// DWELLZER — GET /api/v1/announcements
// Returns active, non-expired announcements targeted at the current user's role.
// Unauthenticated users get ALL-targeted announcements only.
// Regular users: ALL + USERS
// Admins: ALL + ADMINS
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";

export async function GET(_req: NextRequest) {
  const session = await auth();
  const now     = new Date();

  // Determine which targets to include
  let targets: string[];
  if (!session) {
    targets = ["ALL"];
  } else {
    const role = (session.user as any)?.role as UserRole | undefined;
    if (role && isAdmin(role)) {
      targets = ["ALL", "ADMINS"];
    } else {
      targets = ["ALL", "USERS"];
    }
  }

  const announcements = await prisma.announcement.findMany({
    where: {
      isActive: true,
      target:   { in: targets as any },
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take:    50,
    select: {
      id:        true,
      title:     true,
      body:      true,
      target:    true,
      createdAt: true,
      expiresAt: true,
    },
  });

  return NextResponse.json({ success: true, data: announcements });
}
