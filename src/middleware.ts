// DWELLZER — middleware.ts
// Route-level auth + RBAC enforcement
// Admin gate: role === ADMIN  (not tier)
// Dashboard gate: any authenticated user

import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { PROTECTED_ROUTES, hasTier, isKycApproved } from "@/lib/rbac";
import type { UserRole, UserTier, KycStatus } from "@prisma/client";

export default auth((req) => {
  const { nextUrl, auth: session } = req;
  const pathname = nextUrl.pathname;

  // ── Auth pages — redirect away if already logged in
  if (pathname === "/login" || pathname === "/register") {
    if (session) {
      const role = (session.user as any)?.role as UserRole;
      const dest = role === "ADMIN" ? "/admin/overview" : "/dashboard/overview";
      return NextResponse.redirect(new URL(dest, nextUrl));
    }
    return NextResponse.next();
  }

  // ── Admin routes — require role === ADMIN
  if (pathname.startsWith("/admin")) {
    if (!session) {
      return NextResponse.redirect(
        new URL(`/login?callbackUrl=${encodeURIComponent(pathname)}`, nextUrl)
      );
    }
    const role = (session.user as any)?.role as UserRole;
    if (role !== "ADMIN") {
      return NextResponse.redirect(
        new URL("/dashboard/overview?error=access_denied", nextUrl)
      );
    }
    return NextResponse.next();
  }

  // ── Dashboard routes — require any auth
  if (pathname.startsWith("/dashboard")) {
    if (!session) {
      return NextResponse.redirect(
        new URL(`/login?callbackUrl=${encodeURIComponent(pathname)}`, nextUrl)
      );
    }
    return NextResponse.next();
  }

  // ── Tier + KYC protected routes
  for (const [route, config] of Object.entries(PROTECTED_ROUTES)) {
    if (pathname.startsWith(route)) {
      if (!session) {
        return NextResponse.redirect(
          new URL(`/login?callbackUrl=${encodeURIComponent(pathname)}`, nextUrl)
        );
      }

      const tier = (session.user as any)?.tier as UserTier;
      const kycStatus = (session.user as any)?.kycStatus as KycStatus;

      if (!hasTier(tier, config.tier)) {
        return NextResponse.redirect(
          new URL(
            `/dashboard/overview?error=tier_required&required=${config.tier}`,
            nextUrl
          )
        );
      }

      if (config.kyc && !isKycApproved(kycStatus)) {
        return NextResponse.redirect(
          new URL("/dashboard/kyc?error=kyc_required", nextUrl)
        );
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|images|fonts).*)"],
};
