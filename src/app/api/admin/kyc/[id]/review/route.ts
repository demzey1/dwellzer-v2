// DWELLZER — POST /api/admin/kyc/[id]/review
// Admin: approve, reject, or request more info on a KYC submission
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { processKYCDecision } from "@/lib/kyc";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["approve", "reject", "needs_more_info"]),
  reason: z.string().optional(),
  adminNotes: z.string().optional(),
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
      { success: false, error: "Invalid request", details: parsed.error.errors },
      { status: 400 }
    );
  }

  const { action, reason, adminNotes } = parsed.data;

  const decision =
    action === "approve"         ? "approved"
    : action === "reject"        ? "rejected"
    : "needs_more_info";

  try {
    await processKYCDecision(params.id, decision, session!.user.id, {
      rejectionReason: reason,
      adminNotes,
    });

    return NextResponse.json({ success: true, message: `KYC ${action}d successfully` });
  } catch (err: any) {
    console.error("[admin/kyc/review]", err);
    return NextResponse.json(
      { success: false, error: err.message ?? "Failed to process KYC decision" },
      { status: 500 }
    );
  }
}
