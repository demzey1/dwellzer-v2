// DWELLZER — POST /api/admin/disputes/[id]/respond
// Admin: post a reply message + optionally update dispute status
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  content:    z.string().min(1).max(2000),
  status:     z.enum(["IN_REVIEW", "RESOLVED", "REJECTED"]).optional(),
  resolution: z.string().optional(),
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
      { success: false, error: "Validation failed", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const { content, status, resolution } = parsed.data;
  const adminId = session!.user.id;

  const dispute = await prisma.dispute.findUnique({ where: { id: params.id } });
  if (!dispute) {
    return NextResponse.json({ success: false, error: "Dispute not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    // Post admin message
    await tx.disputeMessage.create({
      data: {
        disputeId: params.id,
        authorId:  adminId,
        isAdmin:   true,
        content,
      },
    });

    // Update status if provided
    if (status) {
      await tx.dispute.update({
        where: { id: params.id },
        data: {
          status,
          resolvedById: status === "RESOLVED" || status === "REJECTED" ? adminId : undefined,
          resolvedAt:   status === "RESOLVED" || status === "REJECTED" ? new Date() : undefined,
          resolution:   resolution ?? undefined,
        },
      });
    }
  });

  return NextResponse.json({ success: true, message: "Response sent" });
}
