// DWELLZER — Dashboard: My Disputes
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { FileWarning, Plus, MessageSquare } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "My Disputes — Dwellzer" };

export default async function DashboardDisputesPage() {
  const session = await auth();
  const userId  = session!.user.id;

  const disputes = await prisma.dispute.findMany({
    where:   { userId },
    orderBy: { createdAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take:    1,
        select:  { content: true, isAdmin: true, createdAt: true },
      },
    },
  });

  const open     = disputes.filter((d) => d.status === "OPEN" || d.status === "IN_REVIEW");
  const resolved = disputes.filter((d) => d.status === "RESOLVED" || d.status === "REJECTED");

  const statusColor: Record<string, string> = {
    OPEN:      "text-yellow-400",
    IN_REVIEW: "text-blue-400",
    RESOLVED:  "text-green-400",
    REJECTED:  "text-red-400",
  };

  function DisputeRow({ d }: { d: typeof disputes[0] }) {
    const latest = d.messages[0];
    return (
      <Link
        href={`/dashboard/disputes/${d.id}`}
        className="dwelzer-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-gold/40 transition-colors group"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="font-semibold text-white text-sm group-hover:text-gold transition-colors truncate">
              {d.subject}
            </h3>
            <Badge status={d.status} />
          </div>
          <p className="text-xs text-muted-foreground line-clamp-1 mb-1">
            {d.description}
          </p>
          {latest && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {latest.isAdmin ? "Admin replied" : "You replied"} · {formatDate(latest.createdAt)}
            </p>
          )}
          {!latest && (
            <p className="text-xs text-muted-foreground">
              Opened {formatDate(d.createdAt)} · Awaiting response
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <span className={`text-xs font-semibold ${statusColor[d.status] ?? "text-muted-foreground"}`}>
            {d.status.replace("_", " ")}
          </span>
          <p className="text-xs text-muted-foreground mt-0.5">
            {d.messages.length > 0
              ? `${d.messages.length} message${d.messages.length !== 1 ? "s" : ""}`
              : "No replies yet"}
          </p>
        </div>
      </Link>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">My Disputes</h1>
          <p className="text-muted-foreground">
            {disputes.length} total · {open.length} open
          </p>
        </div>
        <Link href="/dashboard/disputes/new" className="btn-gold text-sm flex items-center gap-2 px-5 py-2.5">
          <Plus className="h-4 w-4" /> Open Dispute
        </Link>
      </div>

      {disputes.length === 0 ? (
        <EmptyState
          icon={FileWarning}
          title="No disputes"
          description="If you have an issue with a transaction, you can open a dispute here."
          action={
            <Link href="/dashboard/disputes/new" className="btn-gold text-sm px-6 py-2.5">
              Open a Dispute
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {open.length > 0 && (
            <section>
              <h2 className="font-semibold text-white mb-3">
                Active
                <span className="ml-2 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full">
                  {open.length}
                </span>
              </h2>
              <div className="space-y-3">
                {open.map((d) => <DisputeRow key={d.id} d={d} />)}
              </div>
            </section>
          )}

          {resolved.length > 0 && (
            <section>
              <h2 className="font-semibold text-white mb-3">Resolved</h2>
              <div className="space-y-3 opacity-75">
                {resolved.map((d) => <DisputeRow key={d.id} d={d} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
