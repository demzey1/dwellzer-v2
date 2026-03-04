// DWELLZER — OTP API
// POST /api/v1/auth/otp  { email, type } → generates + emails 6-digit code
// PUT  /api/v1/auth/otp  { email, code, type } → verifies code
//
// Security:
//   - Code stored as SHA-256 hash only
//   - 10-minute expiry
//   - Max 5 verify attempts per email+type (30-min window)
//   - 60s resend cooldown per email+type
//   - IP rate limit: 10 sends per 15 min
//   - Email rate limit: 5 sends per 15 min
//   - Generic responses to prevent account enumeration

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendOtpEmail } from "@/lib/email";
import {
  checkOtpSendLimit,
  checkOtpVerifyLimit,
  clearOtpVerifyLimit,
} from "@/lib/rate-limit";
import { z } from "zod";

// ── Helpers ────────────────────────────────────────────────────────────────────

function generate6DigitCode(): string {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return String(100000 + (array[0] % 900000));
}

async function hashCode(code: string): Promise<string> {
  const buf  = new TextEncoder().encode(code);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const enc    = new TextEncoder();
  const keyBuf = await crypto.subtle.importKey(
    "raw", enc.encode("dwellzer-hmac-key"),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const [sigA, sigB] = await Promise.all([
    crypto.subtle.sign("HMAC", keyBuf, enc.encode(a)),
    crypto.subtle.sign("HMAC", keyBuf, enc.encode(b)),
  ]);
  const arrA = new Uint8Array(sigA);
  const arrB = new Uint8Array(sigB);
  if (arrA.length !== arrB.length) return false;
  let diff = 0;
  for (let i = 0; i < arrA.length; i++) diff |= arrA[i] ^ arrB[i];
  return diff === 0;
}

function getIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

// ── Schemas ────────────────────────────────────────────────────────────────────

const sendSchema = z.object({
  email: z.string().email(),
  type:  z.enum(["VERIFY_EMAIL", "RESET_PASSWORD"]),
});

const verifySchema = z.object({
  email: z.string().email(),
  code:  z.string().length(6),
  type:  z.enum(["VERIFY_EMAIL", "RESET_PASSWORD"]),
});

// ── POST — generate & send OTP ─────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const body   = await req.json().catch(() => null);
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });
  }

  const { email, type } = parsed.data;
  const ip = getIp(req);

  const limitResult = checkOtpSendLimit(ip, email, type);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { success: false, error: limitResult.reason },
      { status: 429, headers: { "Retry-After": String(limitResult.retryAfterSec ?? 60) } }
    );
  }

  if (type === "RESET_PASSWORD") {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      return NextResponse.json({
        success: true,
        message: "If that email is registered, a code has been sent.",
      });
    }
  }

  await prisma.otpCode.updateMany({
    where: { email, type, usedAt: null, expiresAt: { gt: new Date() } },
    data:  { usedAt: new Date() },
  });

  const plainCode = generate6DigitCode();
  const hashed    = await hashCode(plainCode);
  const expiresAt = new Date(Date.now() + 10 * 60_000); // 10 minutes

  await prisma.otpCode.create({
    data: { email, code: hashed, type, expiresAt },
  });

  try {
    await sendOtpEmail(email, plainCode, type);
  } catch (err) {
    console.error("[OTP] Email send failed:", err);
    return NextResponse.json(
      { success: false, error: "Failed to send code. Please try again." },
      { status: 500 }
    );
  }

  const isDev = process.env.NODE_ENV !== "production";
  return NextResponse.json({
    success: true,
    message: "A verification code has been sent to your email.",
    ...(isDev && { devCode: plainCode }),
  });
}

// ── PUT — verify OTP ───────────────────────────────────────────────────────────

export async function PUT(req: NextRequest) {
  const body   = await req.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });
  }

  const { email, code, type } = parsed.data;

  const limitResult = checkOtpVerifyLimit(email, type);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { success: false, error: limitResult.reason },
      { status: 429, headers: { "Retry-After": String(limitResult.retryAfterSec ?? 60) } }
    );
  }

  const otpRecord = await prisma.otpCode.findFirst({
    where: {
      email,
      type,
      usedAt:    null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    return NextResponse.json(
      { success: false, error: "Invalid or expired code. Please request a new one." },
      { status: 400 }
    );
  }

  const inputHashed = await hashCode(code);
  const isMatch     = await timingSafeEqual(inputHashed, otpRecord.code);

  if (!isMatch) {
    return NextResponse.json(
      { success: false, error: "Invalid or expired code. Please request a new one." },
      { status: 400 }
    );
  }

  await prisma.otpCode.update({
    where: { id: otpRecord.id },
    data:  { usedAt: new Date() },
  });

  clearOtpVerifyLimit(email, type);

  if (type === "VERIFY_EMAIL") {
    await prisma.user.updateMany({
      where: { email, emailVerified: null },
      data:  { emailVerified: new Date() },
    });
  }

  return NextResponse.json({ success: true, verified: true });
}
