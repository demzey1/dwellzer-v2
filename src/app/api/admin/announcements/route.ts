// DWELLZER — /api/admin/announcements
// GET: list active announcements
// POST: broadcast new announcement to all users
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createSchema = z.object({
  title:     z.string().min(3).max(120),
  body:      z.string().min(10).max(2000),
  target:    z.enum(["ALL", "USERS", "ADMINS"]).default("ALL"),
  expiresAt: z.string().datetime().optional(),
});

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { author: { select: { name: true } } },
  });

  return NextResponse.json({ success: true, data: announcements });
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireAdmin();
  if (error) return error;

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Validation failed", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const { title, body: announcementBody, target, expiresAt } = parsed.data;

  const announcement = await prisma.announcement.create({
    data: {
      authorId:  session!.user.id,
      title,
      body:      announcementBody,
      target,
      isActive:  true,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  });

  return NextResponse.json(
    { success: true, data: announcement, message: "Announcement broadcast successfully" },
    { status: 201 }
  );
}
