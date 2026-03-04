// DWELLZER — Dashboard: Support Tickets
// Users open tickets from transactions. Admin replies via admin panel.
// Disputes model repurposed as support tickets.
import { auth }   from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { EmptyState }  from "@/components/ui";
import { LifeBuoy, MessageSquare, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Support Tickets — Dwellzer" };

const statusStyles: Record<string, string> = {
  OPEN:      "bg-yellow-500/10 text-yellow-400 border-yellow-500/25",
  IN_REVIEW: "bg-blue-500/10 text-blue-400 border-blue-500/25",
  RESOLVED:  "bg-green-500/10 text-green-400 border-green-500/25",
  REJECTED:  "bg-red-500/10 text-red-400 border-red-500/25",
};
const statusLabels: Record<string, string> = {
  OPEN:      "Open",
  IN_REVIEW: "Admin Reviewing",
  RESOLVED:  "Resolved",
  REJECTED:  "Closed",
};

export default async function TicketsPage() {
  const session = await auth();
  const userId  = session!.user.id;

  const tickets = await prisma.dispute.findMany({
    where:   { userId },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take:    1,
        select:  { content: true, isAdmin: true, createdAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const open     = tickets.filter((t) => t.status === "OPEN" || t.status === "IN_REVIEW");
  const resolved = tickets.filter((t) => t.status === "RESOLVED" || t.status === "REJECTED");

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">Support Tickets</h1>
          <p className="text-muted-foreground">{open.length} open · {resolved.length} resolved</p>
        </div>
        <Link href="/dashboard/tickets/new" className="btn-gold text-sm flex items-center gap-2 px-4 py-2.5">
          <Plus className="h-4 w-4" /> New Ticket
        </Link>
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          icon={LifeBuoy}
          title="No support tickets"
          description="Open a ticket from any order or booking, or use the button above for general enquiries."
          action={
            <Link href="/dashboard/tickets/new" className="btn-gold text-sm px-5 py-2.5">
              Open a Ticket
            </Link>
          }
        />
      ) : (
        <>
          {open.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Active</h2>
              <div className="space-y-3">
                {open.map((t) => (
                  <Link key={t.id} href={`/dashboard/tickets/${t.id}`}
                    className="dwelzer-card p-5 flex items-start justify-between gap-4 hover:border-gold/40 transition-colors group">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusStyles[t.status]}`}>
                          {statusLabels[t.status]}
                        </span>
                        {t.messages[0]?.isAdmin && (
                          <span className="text-xs text-gold font-medium">Admin replied</span>
                        )}
                      </div>
                      <h3 className="font-semibold text-white text-sm group-hover:text-gold transition-colors truncate">{t.subject}</h3>
                      {t.messages[0] && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                          {t.messages[0].isAdmin ? "Admin: " : "You: "}{t.messages[0].content}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" /> Opened {formatDate(t.createdAt)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-gold transition-colors shrink-0 mt-1" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {resolved.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Resolved</h2>
              <div className="space-y-2">
                {resolved.map((t) => (
                  <Link key={t.id} href={`/dashboard/tickets/${t.id}`}
                    className="dwelzer-card p-4 flex items-center justify-between gap-4 opacity-70 hover:opacity-100 transition-opacity">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusStyles[t.status]}`}>
                          {statusLabels[t.status]}
                        </span>
                        <p className="text-sm text-white truncate">{t.subject}</p>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Opened {formatDate(t.createdAt)}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
