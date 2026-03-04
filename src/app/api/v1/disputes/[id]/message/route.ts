// DWELLZER — POST /api/v1/disputes/[id]/message
// User adds a reply message to their own dispute.
// Guards:
//   - authenticated
//   - dispute belongs to this user
//   - dispute must be OPEN or IN_REVIEW (not terminal)
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  content: z.string().min(1, "Message cannot be empty").max(2000),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { session, error } = await requireAuth("DEALING");
  if (error) return error;

  const body   = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Validation failed", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const dispute = await prisma.dispute.findUnique({
    where:  { id: params.id },
    select: { id: true, userId: true, status: true },
  });

  if (!dispute) {
    return NextResponse.json({ success: false, error: "Dispute not found" }, { status: 404 });
  }
  if (dispute.userId !== session!.user.id) {
    return NextResponse.json({ success: false, error: "Access denied" }, { status: 403 });
  }
  if (dispute.status === "RESOLVED" || dispute.status === "REJECTED") {
    return NextResponse.json(
      { success: false, error: "This dispute is closed and cannot receive new messages" },
      { status: 409 }
    );
  }

  const message = await prisma.disputeMessage.create({
    data: {
      disputeId: params.id,
      authorId:  session!.user.id,
      isAdmin:   false,
      content:   parsed.data.content,
    },
    include: {
      author: { select: { id: true, name: true, avatar: true } },
    },
  });

  return NextResponse.json({ success: true, data: message }, { status: 201 });
}
