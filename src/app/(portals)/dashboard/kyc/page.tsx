// DWELLZER — Dashboard KYC Status Page
// Reads live status from DB (not only JWT) so it's always accurate.
// When Veriff redirects back with ?verified=1, shows a "processing" banner.
// The KycReturnHandler client component triggers session.update() so the JWT
// refreshes kycStatus from DB — subsequent navigations show the correct state.
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { Shield, AlertTriangle, CheckCircle, Clock, Info } from "lucide-react";
import { KycReturnHandler } from "@/components/dashboard/KycReturnHandler";
import Link from "next/link";
import type { KycStatus } from "@prisma/client";

export const metadata = { title: "KYC Verification — Dwellzer" };

const STATUS_CONFIG = {
  NOT_SUBMITTED: {
    icon:  Shield,
    color: "text-muted-foreground",
    bg:    "",
    label: "Not Submitted",
    desc:  "Complete your identity verification to unlock all platform features.",
  },
  PENDING: {
    icon:  Clock,
    color: "text-yellow-400",
    bg:    "border-yellow-700/40 bg-yellow-900/10",
    label: "Under Review",
    desc:  "Your documents are being reviewed by our compliance team. This typically takes 1–2 business days.",
  },
  APPROVED: {
    icon:  CheckCircle,
    color: "text-green-400",
    bg:    "border-green-700/40 bg-green-900/10",
    label: "Verified ✓",
    desc:  "Your identity is verified. You have full platform access.",
  },
  REJECTED: {
    icon:  AlertTriangle,
    color: "text-red-400",
    bg:    "border-red-700/40 bg-red-900/10",
    label: "Rejected",
    desc:  "Your verification was rejected. Please resubmit with a clearer document.",
  },
  NEEDS_MORE_INFO: {
    icon:  Info,
    color: "text-orange-400",
    bg:    "border-orange-700/40 bg-orange-900/10",
    label: "More Info Required",
    desc:  "Our team needs additional information. Review the notes below, then resubmit.",
  },
} satisfies Record<KycStatus, { icon: typeof Shield; color: string; bg: string; label: string; desc: string }>;

export default async function DashboardKYCPage({
  searchParams,
}: {
  searchParams: { verified?: string };
}) {
  const session = await auth();
  const userId  = session!.user.id;

  // Read live status from DB — more reliable than JWT which may be stale
  const user = await prisma.user.findUnique({
    where:  { id: userId },
    select: { kycStatus: true },
  });
  const kycStatus: KycStatus = user?.kycStatus ?? "NOT_SUBMITTED";

  // Most recent KYC verification record for detail display
  const kyc = await prisma.kycVerification.findFirst({
    where:   { userId },
    orderBy: { submittedAt: "desc" },
  });

  const config    = STATUS_CONFIG[kycStatus] ?? STATUS_CONFIG.NOT_SUBMITTED;
  const Icon      = config.icon;
  const canSubmit = kycStatus === "NOT_SUBMITTED" || kycStatus === "REJECTED" || kycStatus === "NEEDS_MORE_INFO";
  const justReturned = searchParams.verified === "1";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Trigger JWT session refresh if user just returned from Veriff */}
      {justReturned && <KycReturnHandler />}

      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Identity Verification</h1>
        <p className="text-muted-foreground">
          KYC is required for listing properties, selling, and escrow transactions.
        </p>
      </div>

      {/* Just-returned banner — shown when Veriff redirects back */}
      {justReturned && kycStatus === "PENDING" && (
        <div className="dwelzer-card border-blue-700/40 bg-blue-900/10 p-4 flex items-start gap-3">
          <Clock className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-white font-medium text-sm">Verification submitted successfully</p>
            <p className="text-muted-foreground text-xs mt-1">
              Our team will review your documents within 1–2 business days.
              You'll be able to use all platform features once approved.
            </p>
          </div>
        </div>
      )}

      {/* Status Card */}
      <div className={`dwelzer-card p-6 border ${config.bg}`}>
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-full bg-current/10 ${config.color} shrink-0`}>
            <Icon className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className={`font-bold text-lg ${config.color}`}>{config.label}</h2>
            <p className="text-muted-foreground text-sm mt-1 leading-relaxed">{config.desc}</p>

            {kyc?.submittedAt && (
              <p className="text-xs text-muted-foreground mt-3">
                Submitted: {formatDate(kyc.submittedAt)}
                {kyc.reviewedAt && ` · Reviewed: ${formatDate(kyc.reviewedAt)}`}
              </p>
            )}
            {kyc?.documentType && (
              <p className="text-xs text-muted-foreground mt-1">
                Document: {kyc.documentType.replace("_", " ")}
                {kyc.documentCountry && ` · ${kyc.documentCountry}`}
              </p>
            )}
            {kyc?.rejectionReason && (
              <div className="mt-3 rounded-lg bg-red-900/20 border border-red-700/30 p-3">
                <p className="text-xs font-medium text-red-400 mb-0.5">Rejection reason</p>
                <p className="text-xs text-muted-foreground">{kyc.rejectionReason}</p>
              </div>
            )}
            {kyc?.adminNotes && kycStatus === "NEEDS_MORE_INFO" && (
              <div className="mt-3 rounded-lg bg-orange-900/20 border border-orange-700/30 p-3">
                <p className="text-xs font-medium text-orange-400 mb-0.5">Admin notes</p>
                <p className="text-xs text-muted-foreground">{kyc.adminNotes}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* What you need */}
      <div className="dwelzer-card p-6">
        <h3 className="font-semibold text-white mb-4">What you need</h3>
        <div className="space-y-3">
          {[
            ["Government-issued ID", "Passport, Driver's License, or National ID"],
            ["Selfie / Liveness check", "Veriff guides you through a short selfie step"],
            ["Proof of Address", "Bank statement or utility bill — may be requested"],
          ].map(([req, desc]) => (
            <div key={req} className="flex items-start gap-3">
              <div className="h-5 w-5 rounded-full border border-gold/40 flex items-center justify-center shrink-0 mt-0.5">
                <div className="h-2 w-2 rounded-full bg-gold" />
              </div>
              <div>
                <p className="text-sm text-white">{req}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* KYC unlocks */}
      <div className="dwelzer-card p-6">
        <h3 className="font-semibold text-white mb-4">KYC unlocks</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            "List Properties",
            "Post Marketplace Items",
            "Participate in Auctions",
            "Escrow Transactions",
            "Book Legal Consultations",
            "Upgrade Tier",
          ].map((f) => (
            <div key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle className="h-4 w-4 text-gold shrink-0" /> {f}
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      {canSubmit && (
        <div className="text-center">
          <Link
            href="/dashboard/kyc/submit"
            className="btn-gold text-base px-10 py-3 inline-flex items-center gap-2"
          >
            <Shield className="h-4 w-4" />
            {kycStatus === "NOT_SUBMITTED" ? "Start Verification" : "Resubmit Documents"}
          </Link>
          <p className="text-xs text-muted-foreground mt-3">
            Powered by <span className="text-gold font-medium">Veriff</span> · Bank-grade identity verification
          </p>
        </div>
      )}

      {kycStatus === "APPROVED" && (
        <div className="text-center py-4">
          <CheckCircle className="h-10 w-10 text-green-400 mx-auto mb-3" />
          <p className="text-green-400 font-semibold">Identity Verified</p>
          <p className="text-xs text-muted-foreground mt-1">
            You have full access to all Dwellzer features.
          </p>
        </div>
      )}
    </div>
  );
}
