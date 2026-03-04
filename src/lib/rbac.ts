// DWELLZER — RBAC Enforcement
// Used in: middleware.ts, API route handlers, server components

import { UserRole, UserTier, KycStatus } from "@prisma/client";
import { TIER_LEVELS } from "@/types";
import type { TierLevel } from "@/types";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

// ─────────────────────────────────────────
// TIER HELPERS
// ─────────────────────────────────────────

export function tierLevel(tier: UserTier): TierLevel {
  return TIER_LEVELS[tier];
}

export function hasTier(userTier: UserTier, requiredTier: UserTier): boolean {
  return tierLevel(userTier) >= tierLevel(requiredTier);
}

// ─────────────────────────────────────────
// ROLE HELPERS
// ─────────────────────────────────────────

export function isAdmin(role: UserRole): boolean {
  return role === UserRole.ADMIN;
}

// ─────────────────────────────────────────
// KYC HELPERS
// ─────────────────────────────────────────

export function isKycApproved(kycStatus: KycStatus): boolean {
  return kycStatus === KycStatus.APPROVED;
}

/** @deprecated Use isKycApproved — kept for backwards compat during migration */
export const isKYCVerified = isKycApproved;

// ─────────────────────────────────────────
// API ROUTE GUARDS
// ─────────────────────────────────────────

/**
 * requireAuth — call at the top of any API route handler.
 * Checks session, optionally a minimum tier, optionally KYC.
 * Returns { session, error } — if error is set, return it immediately.
 *
 * @example
 * const { session, error } = await requireAuth();
 * if (error) return error;
 */
export async function requireAuth(
  requiredTier: UserTier = "DEALING",
  requireKYC: boolean = false
) {
  const session = await auth();

  if (!session?.user) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  const userTier = (session.user as any).tier as UserTier;
  const userKYC = (session.user as any).kycStatus as KycStatus;

  if (!hasTier(userTier, requiredTier)) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: `Tier ${requiredTier} or higher required` },
        { status: 403 }
      ),
    };
  }

  if (requireKYC && !isKycApproved(userKYC)) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: "KYC verification required to perform this action" },
        { status: 403 }
      ),
    };
  }

  return { session, error: null };
}

/**
 * requireAdmin — call at the top of any /api/admin/* route handler.
 * Enforces role === ADMIN. No tier check — role is the gate.
 *
 * @example
 * const { session, error } = await requireAdmin();
 * if (error) return error;
 */
export async function requireAdmin() {
  const session = await auth();

  if (!session?.user) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  const userRole = (session.user as any).role as UserRole;

  if (!isAdmin(userRole)) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: "Admin access required" },
        { status: 403 }
      ),
    };
  }

  return { session, error: null };
}

/**
 * canModify — checks if user owns a resource OR is an admin.
 */
export function canModify(
  userRole: UserRole,
  userId: string,
  ownerId: string
): boolean {
  return userId === ownerId || isAdmin(userRole);
}

// ─────────────────────────────────────────
// CLIENT-SIDE HELPERS (for UI rendering)
// ─────────────────────────────────────────

export function clientHasTier(
  userTier: UserTier | undefined,
  requiredTier: UserTier
): boolean {
  if (!userTier) return false;
  return hasTier(userTier, requiredTier);
}

export function clientIsAdmin(role: UserRole | undefined): boolean {
  if (!role) return false;
  return isAdmin(role);
}

// ─────────────────────────────────────────
// ROUTE PROTECTION MAP (used in middleware)
// ─────────────────────────────────────────

export const PROTECTED_ROUTES: Record<string, { tier: UserTier; kyc?: boolean }> = {
  "/dashboard": { tier: "DEALING" },
  "/marketplace/sell": { tier: "REALTOR", kyc: true },
  "/hotels/manage": { tier: "EXECUTIVE", kyc: true },
  "/shortlets/manage": { tier: "REALTOR", kyc: true },
};
