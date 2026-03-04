// DWELLZER — Admin: Support Tickets
import { prisma }    from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { DisputeRespondForm } from "@/components/admin/DisputeRespondForm";
import { LifeBuoy, MessageSquare, ChevronRight } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Support Tickets — Admin" };

const statusBadge: Record<string, string> = {
  OPEN:      "bg-yellow-500/10 text-yellow-400 border-yellow-500/25",
  IN_REVIEW: "bg-blue-500/10 text-blue-400 border-blue-500/25",
  RESOLVED:  "bg-green-500/10 text-green-400 border-green-500/25",
  REJECTED:  "bg-gray-800 text-gray-400 border-gray-700",
};

export default async function AdminTicketsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const activeId = searchParams.id;

  const tickets = await prisma.dispute.findMany({
    include: {
      user:     { select: { name: true, email: true } },
      messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true } } } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  const open     = tickets.filter((t) => t.status === "OPEN" || t.status === "IN_REVIEW");
  const resolved = tickets.filter((t) => t.status === "RESOLVED" || t.status === "REJECTED");
  const selected = activeId ? tickets.find((t) => t.id === activeId) : tickets[0] ?? null;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">Support Tickets</h1>
          <p className="text-muted-foreground">{open.length} open · {resolved.length} resolved</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-2">
          {tickets.length === 0 && (
            <div className="dwelzer-card p-8 text-center">
              <LifeBuoy className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No tickets yet</p>
            </div>
          )}
          {open.map((t) => (
            <Link key={t.id} href={`/admin/tickets?id=${t.id}`}
              className={`dwelzer-card p-4 flex items-start gap-3 hover:border-gold/40 transition-colors block ${selected?.id === t.id ? "border-gold/50 bg-gold/5" : ""}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${statusBadge[t.status]}`}>{t.status.replace("_", " ")}</span>
                </div>
                <p className="text-sm font-medium text-white truncate">{t.subject}</p>
                <p className="text-xs text-muted-foreground">{t.user.name} · {formatDate(t.createdAt)}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
            </Link>
          ))}
          {resolved.length > 0 && (
            <>
              <p className="text-xs text-muted-foreground uppercase tracking-widest pt-3 px-1">Resolved</p>
              {resolved.slice(0, 8).map((t) => (
                <Link key={t.id} href={`/admin/tickets?id=${t.id}`}
                  className={`dwelzer-card p-4 flex items-start gap-3 opacity-60 hover:opacity-100 transition-opacity block ${selected?.id === t.id ? "opacity-100" : ""}`}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{t.subject}</p>
                    <p className="text-xs text-muted-foreground">{t.user.name} · {formatDate(t.createdAt)}</p>
                  </div>
                </Link>
              ))}
            </>
          )}
        </div>

        <div className="lg:col-span-3">
          {selected ? (
            <div className="dwelzer-card overflow-hidden">
              <div className="p-5 border-b border-border bg-navy-900/30">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-white leading-tight">{selected.subject}</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">{selected.user.name} &lt;{selected.user.email}&gt; · {formatDate(selected.createdAt)}</p>
                  </div>
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full border shrink-0 ${statusBadge[selected.status]}`}>{selected.status}</span>
                </div>
              </div>

              <div className="p-5 space-y-4 max-h-[420px] overflow-y-auto">
                {selected.messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.isAdmin ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.isAdmin
                        ? "bg-red-500/8 border border-red-500/20 rounded-tl-sm"
                        : "bg-gold/8 border border-gold/20 rounded-tr-sm"
                    }`}>
                      <p className={`text-xs font-semibold mb-1.5 ${msg.isAdmin ? "text-red-400" : "text-gold"}`}>
                        {msg.isAdmin ? "Dwellzer Support" : msg.author?.name ?? "User"}
                      </p>
                      <p className="text-muted-foreground whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                ))}
              </div>

              {selected.status !== "RESOLVED" && selected.status !== "REJECTED" && (
                <div className="p-5 border-t border-border bg-navy-900/20">
                  <DisputeRespondForm disputeId={selected.id} currentStatus={selected.status} />
                </div>
              )}
            </div>
          ) : (
            <div className="dwelzer-card p-12 text-center">
              <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Select a ticket</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
