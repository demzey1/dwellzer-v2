// DWELLZER — POST /api/v1/auth/register
// Creates user, stores hashed password, sends email verification OTP
import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendOtpEmail } from "@/lib/email";
import { registerSchema } from "@/lib/validations/auth";
import { z } from "zod";

async function hashCode(code: string): Promise<string> {
  const buf  = new TextEncoder().encode(code);
  const h    = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(h))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "Email already registered" },
        { status: 409 }
      );
    }

    const passwordHash = await hash(data.password, 12);

    await prisma.user.create({
      data: {
        email:         data.email,
        name:          data.name,
        phone:         data.phone,
        country:       data.country,
        passwordHash,
        role:          "USER",
        tier:          data.tier ?? "DEALING",
        kycStatus:     "NOT_SUBMITTED",
        emailVerified: null,
      },
    });

    // Create email verification OTP (10 min expiry)
    const plainCode = String(100000 + (new Uint32Array(crypto.getRandomValues(new Uint32Array(1)))[0] % 900000));
    const hashed    = await hashCode(plainCode);
    const expiresAt = new Date(Date.now() + 10 * 60_000);

    await prisma.otpCode.create({
      data: { email: data.email, code: hashed, type: "VERIFY_EMAIL", expiresAt },
    });

    // Send verification email
    try {
      await sendOtpEmail(data.email, plainCode, "VERIFY_EMAIL");
    } catch (emailErr) {
      console.error("[register] Email send failed:", emailErr);
      // Account is created — don't fail the registration, user can resend
    }

    const isDev = process.env.NODE_ENV !== "production";
    return NextResponse.json({
      success: true,
      message: "Account created. Check your email for a verification code.",
      ...(isDev && { devCode: plainCode }),
    }, { status: 201 });

  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: "Validation failed", details: err.errors },
        { status: 400 }
      );
    }
    console.error("[register]", err);
    return NextResponse.json(
      { success: false, error: "Registration failed" },
      { status: 500 }
    );
  }
}
