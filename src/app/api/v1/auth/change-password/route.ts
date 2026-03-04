// DWELLZER — POST /api/v1/auth/change-password
// Requires active session. Verifies current password, sets new one.
// Body: { currentPassword, newPassword }
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { compare, hash } from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Must contain an uppercase letter")
    .regex(/[0-9]/, "Must contain a number")
    .regex(/[^A-Za-z0-9]/, "Must contain a symbol"),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
  }

  const body   = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const { currentPassword, newPassword } = parsed.data;

  // Fetch current hash from DB
  const user = await prisma.user.findUnique({
    where:  { id: session.user.id },
    select: { passwordHash: true },
  });

  if (!user?.passwordHash) {
    return NextResponse.json(
      { success: false, error: "Password change is not available for accounts using social login." },
      { status: 400 }
    );
  }

  // Verify current password
  const isCorrect = await compare(currentPassword, user.passwordHash);
  if (!isCorrect) {
    return NextResponse.json(
      { success: false, error: "Current password is incorrect." },
      { status: 400 }
    );
  }

  // Prevent setting the same password
  const isSame = await compare(newPassword, user.passwordHash);
  if (isSame) {
    return NextResponse.json(
      { success: false, error: "New password must be different from your current password." },
      { status: 400 }
    );
  }

  const newHash = await hash(newPassword, 12);
  await prisma.user.update({
    where: { id: session.user.id },
    data:  { passwordHash: newHash },
  });

  return NextResponse.json({ success: true, message: "Password updated successfully." });
}
