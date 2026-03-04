// DWELLZER — POST /api/v1/auth/reset-password
// Body: { email, newPassword, code }
// Verifies OTP is valid + unused, hashes new password, updates user
// Sends password-changed confirmation email
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hash } from "bcryptjs";
import { sendPasswordChangedEmail } from "@/lib/email";
import { checkPasswordResetLimit } from "@/lib/rate-limit";
import { z } from "zod";

const schema = z.object({
  email:       z.string().email(),
  newPassword: z
    .string()
    .min(8)
    .regex(/[A-Z]/, "Must have uppercase")
    .regex(/[0-9]/, "Must have digit")
    .regex(/[^A-Za-z0-9]/, "Must have symbol"),
  code: z.string().length(6),
});

async function hashCode(code: string): Promise<string> {
  const buf  = new TextEncoder().encode(code);
  const h    = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(h))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  // Rate limit reset attempts per IP
  const ip          = getIp(req);
  const limitResult = checkPasswordResetLimit(ip);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { success: false, error: limitResult.reason },
      { status: 429, headers: { "Retry-After": String(limitResult.retryAfterSec ?? 60) } }
    );
  }

  const body   = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const { email, newPassword, code } = parsed.data;

  // Verify the OTP is still valid and unused
  const hashed    = await hashCode(code);
  const otpRecord = await prisma.otpCode.findFirst({
    where: {
      email,
      type:      "RESET_PASSWORD",
      code:      hashed,
      usedAt:    null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    return NextResponse.json(
      { success: false, error: "Invalid or expired reset code. Please start over." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Invalid or expired reset code. Please start over." },
      { status: 400 }
    );
  }

  const passwordHash = await hash(newPassword, 12);

  // Atomic: update password + mark OTP used
  await prisma.$transaction([
    prisma.user.update({ where: { email }, data: { passwordHash } }),
    prisma.otpCode.update({ where: { id: otpRecord.id }, data: { usedAt: new Date() } }),
  ]);

  // Send confirmation email (non-blocking — don't fail the reset if this errors)
  sendPasswordChangedEmail(email).catch((err) =>
    console.error("[reset-password] Confirmation email failed:", err)
  );

  return NextResponse.json({
    success: true,
    message: "Password updated. You can now sign in.",
  });
}
