// DWELLZER — Admin KYC Review Queue (fully wired)
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { KycReviewActions } from "@/components/admin/KycReviewActions";
import { Shield } from "lucide-react";
import type { UserRole } from "@prisma/client";

export const metadata = { title: "KYC Queue — Dwellzer Admin" };

export default async function AdminKYCPage() {
  const session = await auth();
  const role = (session?.user as any)?.role as UserRole;
  if (!session || !isAdmin(role)) redirect("/dashboard/overview");

  const [pending, reviewed] = await Promise.all([
    prisma.kycVerification.findMany({
      where: { status: "PENDING" },
      include: { user: { select: { name: true, email: true, tier: true } } },
      orderBy: { submittedAt: "asc" },
    }),
    prisma.kycVerification.findMany({
      where: { status: { in: ["APPROVED", "REJECTED", "NEEDS_MORE_INFO"] } },
      include: {
        user:       { select: { name: true, email: true } },
        reviewedBy: { select: { name: true } },
      },
      orderBy: { reviewedAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">KYC Review Queue</h1>
        <p className="text-muted-foreground">{pending.length} pending · {reviewed.length} recently reviewed</p>
      </div>

      {/* Pending queue */}
      <section>
        <h2 className="font-semibold text-white mb-3">Pending Review</h2>
        {pending.length === 0 ? (
          <EmptyState icon={Shield} title="Queue empty" description="All KYC submissions have been reviewed." />
        ) : (
          <div className="space-y-3">
            {pending.map((k) => (
              <div key={k.id} className="dwelzer-card p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="font-semibold text-white text-sm">{k.user.name ?? "Unknown"}</p>
                  <p className="text-xs text-muted-foreground">{k.user.email}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Submitted: {formatDate(k.submittedAt)}
                    {k.documentType    && ` · ${k.documentType}`}
                    {k.documentCountry && ` · ${k.documentCountry.toUpperCase()}`}
                  </p>
                  {k.documentUrl && (
                    <a
                      href={k.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-gold hover:underline mt-1 inline-block"
                    >
                      View Document →
                    </a>
                  )}
                  {k.selfieUrl && (
                    <a
                      href={k.selfieUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-gold hover:underline mt-1 ml-3 inline-block"
                    >
                      View Selfie →
                    </a>
                  )}
                </div>
                <KycReviewActions kycId={k.id} userName={k.user.name ?? k.user.email} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recently reviewed */}
      {reviewed.length > 0 && (
        <section>
          <h2 className="font-semibold text-white mb-3">Recently Reviewed</h2>
          <div className="space-y-2">
            {reviewed.map((k) => (
              <div key={k.id} className="dwelzer-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 opacity-75">
                <div>
                  <p className="text-sm text-white">{k.user.name ?? k.user.email}</p>
                  <p className="text-xs text-muted-foreground">
                    Reviewed {k.reviewedAt ? formatDate(k.reviewedAt) : "—"}
                    {k.reviewedBy && ` by ${k.reviewedBy.name}`}
                  </p>
                  {k.rejectionReason && (
                    <p className="text-xs text-red-400 mt-1">Reason: {k.rejectionReason}</p>
                  )}
                  {k.adminNotes && (
                    <p className="text-xs text-orange-400 mt-1">Notes: {k.adminNotes}</p>
                  )}
                </div>
                <Badge status={k.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
