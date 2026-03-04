// DWELLZER — Support Ticket Thread View
import { auth }   from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { DisputeThreadView } from "@/components/dashboard/DisputeThreadView";
import { ArrowLeft, LifeBuoy } from "lucide-react";
import Link from "next/link";

const statusStyles: Record<string, string> = {
  OPEN:      "bg-yellow-500/10 text-yellow-400 border-yellow-500/25",
  IN_REVIEW: "bg-blue-500/10 text-blue-400 border-blue-500/25",
  RESOLVED:  "bg-green-500/10 text-green-400 border-green-500/25",
  REJECTED:  "bg-gray-800 text-gray-400 border-gray-700",
};

export default async function TicketThreadPage({ params }: { params: { id: string } }) {
  const session = await auth();
  const userId  = session!.user.id;

  const ticket = await prisma.dispute.findUnique({
    where:   { id: params.id },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { name: true, role: true } } },
      },
    },
  });

  if (!ticket || ticket.userId !== userId) notFound();

  return (
    <div className="max-w-3xl mx-auto">
      <Link href="/dashboard/tickets" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-white mb-6 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to tickets
      </Link>

      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-gold/10 border border-gold/20 flex items-center justify-center shrink-0 mt-0.5">
            <LifeBuoy className="h-5 w-5 text-gold" />
          </div>
          <div>
            <h1 className="font-semibold text-white text-lg leading-tight">{ticket.subject}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Opened {formatDate(ticket.createdAt)}</p>
          </div>
        </div>
        <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${statusStyles[ticket.status]}`}>
          {ticket.status.replace("_", " ")}
        </span>
      </div>

      {ticket.resolution && (
        <div className="bg-green-500/8 border border-green-500/25 rounded-xl p-4 mb-6">
          <p className="text-xs font-semibold text-green-400 mb-1">Admin Resolution</p>
          <p className="text-sm text-muted-foreground">{ticket.resolution}</p>
        </div>
      )}

      <DisputeThreadView
        disputeId={ticket.id}
        initialMessages={ticket.messages.map((m) => ({
          id:        m.id,
          content:   m.content,
          isAdmin:   m.isAdmin,
          createdAt: m.createdAt.toISOString(),
          author: {
            id:     m.authorId,
            name:   m.author?.name ?? (m.isAdmin ? "Admin" : "You"),
            avatar: null,
          },
        }))}
        userId={userId}
        isClosed={ticket.status === "RESOLVED" || ticket.status === "REJECTED"}
      />
    </div>
  );
}
