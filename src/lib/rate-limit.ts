// DWELLZER — Rate Limiter
// In-memory sliding-window rate limiter.
// Works correctly for a single-process VPS deployment (PM2 cluster: use Redis instead).
//
// Enforces:
//   - IP rate limit:      max N requests per window per IP
//   - Email rate limit:   max N requests per window per email
//   - Resend cooldown:    one OTP send per 60s per email+type
//   - Attempt limit:      max 5 verify attempts per email+type before lockout

interface WindowEntry {
  count:     number;
  windowStart: number;
}

interface CooldownEntry {
  lastSentAt: number;
}

interface AttemptEntry {
  count:  number;
  resetAt: number;
}

// ── Storage ────────────────────────────────────────────────────────────────────

const ipWindows    = new Map<string, WindowEntry>();
const emailWindows = new Map<string, WindowEntry>();
const cooldowns    = new Map<string, CooldownEntry>();
const attempts     = new Map<string, AttemptEntry>();

// Clean up stale entries every 10 minutes to avoid memory leak
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of ipWindows)    if (now - v.windowStart > 15 * 60_000) ipWindows.delete(k);
  for (const [k, v] of emailWindows) if (now - v.windowStart > 15 * 60_000) emailWindows.delete(k);
  for (const [k, v] of cooldowns)    if (now - v.lastSentAt  > 5 * 60_000)  cooldowns.delete(k);
  for (const [k, v] of attempts)     if (now > v.resetAt)                    attempts.delete(k);
}, 10 * 60_000);

// ── Sliding-window counter ─────────────────────────────────────────────────────

function slideWindow(
  map:     Map<string, WindowEntry>,
  key:     string,
  maxHits: number,
  windowMs: number
): { allowed: boolean; retryAfterMs: number } {
  const now   = Date.now();
  const entry = map.get(key);

  if (!entry || now - entry.windowStart >= windowMs) {
    // Start fresh window
    map.set(key, { count: 1, windowStart: now });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (entry.count >= maxHits) {
    const retryAfterMs = windowMs - (now - entry.windowStart);
    return { allowed: false, retryAfterMs };
  }

  entry.count++;
  return { allowed: true, retryAfterMs: 0 };
}

// ── Public API ─────────────────────────────────────────────────────────────────

export interface RateLimitResult {
  allowed:       boolean;
  reason?:       string;
  retryAfterSec?: number;
}

/**
 * checkOtpSendLimit
 * Called on POST /api/v1/auth/otp (request code)
 * - 10 requests per 15min per IP
 * - 5 requests per 15min per email
 * - 60s resend cooldown per email+type
 */
export function checkOtpSendLimit(
  ip:    string,
  email: string,
  type:  string
): RateLimitResult {
  // 1. IP window: 10 per 15 min
  const ipResult = slideWindow(ipWindows, ip, 10, 15 * 60_000);
  if (!ipResult.allowed) {
    return {
      allowed:        false,
      reason:         "Too many requests from this IP. Please wait.",
      retryAfterSec:  Math.ceil(ipResult.retryAfterMs / 1000),
    };
  }

  // 2. Email window: 5 per 15 min
  const emailResult = slideWindow(emailWindows, email, 5, 15 * 60_000);
  if (!emailResult.allowed) {
    return {
      allowed:        false,
      reason:         "Too many codes requested for this email. Please wait.",
      retryAfterSec:  Math.ceil(emailResult.retryAfterMs / 1000),
    };
  }

  // 3. Resend cooldown: 60s per email+type
  const cdKey    = `${email}:${type}`;
  const cdEntry  = cooldowns.get(cdKey);
  const now      = Date.now();
  const COOLDOWN = 60_000; // 60 seconds

  if (cdEntry && now - cdEntry.lastSentAt < COOLDOWN) {
    const retryAfterSec = Math.ceil((COOLDOWN - (now - cdEntry.lastSentAt)) / 1000);
    return {
      allowed:        false,
      reason:         `Please wait ${retryAfterSec}s before requesting another code.`,
      retryAfterSec,
    };
  }

  // All checks passed — record cooldown
  cooldowns.set(cdKey, { lastSentAt: now });
  return { allowed: true };
}

/**
 * checkOtpVerifyLimit
 * Called on PUT /api/v1/auth/otp (submit code)
 * - Max 5 attempts per email+type per 30 min window
 */
export function checkOtpVerifyLimit(
  email: string,
  type:  string
): RateLimitResult {
  const key    = `verify:${email}:${type}`;
  const now    = Date.now();
  const WINDOW = 30 * 60_000;
  const MAX    = 5;

  const entry = attempts.get(key);

  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW });
    return { allowed: true };
  }

  if (entry.count >= MAX) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    return {
      allowed:        false,
      reason:         "Too many failed attempts. Please request a new code.",
      retryAfterSec,
    };
  }

  entry.count++;
  return { allowed: true };
}

/**
 * clearOtpVerifyLimit
 * Call on successful OTP verification to reset the attempt counter.
 */
export function clearOtpVerifyLimit(email: string, type: string): void {
  attempts.delete(`verify:${email}:${type}`);
}

/**
 * checkPasswordResetLimit
 * Called on POST /api/v1/auth/reset-password
 * - 5 attempts per IP per 15 min
 */
export function checkPasswordResetLimit(ip: string): RateLimitResult {
  const result = slideWindow(ipWindows, `reset:${ip}`, 5, 15 * 60_000);
  if (!result.allowed) {
    return {
      allowed:        false,
      reason:         "Too many requests. Please wait.",
      retryAfterSec:  Math.ceil(result.retryAfterMs / 1000),
    };
  }
  return { allowed: true };
}
