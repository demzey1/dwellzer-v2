// DWELLZER — Admin Disputes Queue
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { DisputeRespondForm } from "@/components/admin/DisputeRespondForm";
import { FileWarning } from "lucide-react";
import type { UserRole } from "@prisma/client";

export const metadata = { title: "Disputes — Dwellzer Admin" };

export default async function AdminDisputesPage() {
  const session = await auth();
  const role = (session?.user as any)?.role as UserRole;
  if (!session || !isAdmin(role)) redirect("/dashboard/overview");

  const [open, resolved] = await Promise.all([
    prisma.dispute.findMany({
      where:   { status: { in: ["OPEN", "IN_REVIEW"] } },
      include: {
        user:     { select: { name: true, email: true } },
        messages: {
          include: { author: { select: { name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.dispute.findMany({
      where:   { status: { in: ["RESOLVED", "REJECTED"] } },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { resolvedAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Disputes</h1>
        <p className="text-muted-foreground">{open.length} open · {resolved.length} recently resolved</p>
      </div>

      {/* Open disputes */}
      <section>
        <h2 className="font-semibold text-white mb-3">
          Open Disputes
          {open.length > 0 && (
            <span className="ml-2 text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">{open.length}</span>
          )}
        </h2>
        {open.length === 0 ? (
          <EmptyState icon={FileWarning} title="No open disputes" description="All disputes have been resolved." />
        ) : (
          <div className="space-y-4">
            {open.map((d) => (
              <div key={d.id} className="dwelzer-card p-5 space-y-4">
                {/* Dispute header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-white text-sm">{d.subject}</h3>
                      <Badge status={d.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      By: {d.user.name ?? d.user.email} · Opened: {formatDate(d.createdAt)}
                    </p>
                    {d.orderId && (
                      <p className="text-xs text-muted-foreground">Order: {d.orderId}</p>
                    )}
                  </div>
                </div>

                {/* Original description */}
                <div className="bg-white/5 rounded-lg p-3">
                  <p className="text-xs text-muted-foreground mb-1">User description:</p>
                  <p className="text-sm text-white">{d.description}</p>
                </div>

                {/* Thread */}
                {d.messages.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs text-muted-foreground font-medium">Thread</p>
                    {d.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex gap-2 ${msg.isAdmin ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`max-w-[80%] rounded-lg p-3 text-sm ${
                          msg.isAdmin
                            ? "bg-gold/10 border border-gold/20 text-white"
                            : "bg-white/5 border border-border text-white"
                        }`}>
                          <p className="text-xs text-muted-foreground mb-1">
                            {msg.isAdmin ? "Admin" : msg.author.name} · {formatDate(msg.createdAt)}
                          </p>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Respond form */}
                <DisputeRespondForm disputeId={d.id} currentStatus={d.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Resolved */}
      {resolved.length > 0 && (
        <section>
          <h2 className="font-semibold text-white mb-3">Recently Resolved</h2>
          <div className="space-y-2">
            {resolved.map((d) => (
              <div key={d.id} className="dwelzer-card p-4 flex items-center justify-between gap-3 opacity-75">
                <div>
                  <p className="text-sm text-white">{d.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.user.name ?? d.user.email} · {d.resolvedAt ? formatDate(d.resolvedAt) : "—"}
                  </p>
                </div>
                <Badge status={d.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
