// DWELLZER — Dashboard: Dispute Thread View
// Server component: fetches dispute + messages, passes to client thread component.
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { DisputeThreadView } from "@/components/dashboard/DisputeThreadView";
import { CheckCircle, XCircle, Clock, Loader2 } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Dispute — Dwellzer" };

const STATUS_ICON: Record<string, React.ElementType> = {
  OPEN:      Clock,
  IN_REVIEW: Loader2,
  RESOLVED:  CheckCircle,
  REJECTED:  XCircle,
};
const STATUS_COLOR: Record<string, string> = {
  OPEN:      "text-yellow-400 bg-yellow-900/10 border-yellow-700/30",
  IN_REVIEW: "text-blue-400 bg-blue-900/10 border-blue-700/30",
  RESOLVED:  "text-green-400 bg-green-900/10 border-green-700/30",
  REJECTED:  "text-red-400 bg-red-900/10 border-red-700/30",
};

export default async function DisputeDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await auth();
  if (!session) redirect("/login");

  const dispute = await prisma.dispute.findUnique({
    where: { id: params.id },
    include: {
      messages: {
        include: {
          author: { select: { id: true, name: true, avatar: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!dispute)                          notFound();
  if (dispute.userId !== session.user.id) redirect("/dashboard/disputes");

  const isClosed = dispute.status === "RESOLVED" || dispute.status === "REJECTED";
  const StatusIcon = STATUS_ICON[dispute.status] ?? Clock;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back */}
      <Link
        href="/dashboard/disputes"
        className="text-sm text-muted-foreground hover:text-gold transition-colors inline-flex items-center gap-1"
      >
        ← My Disputes
      </Link>

      {/* Header */}
      <div className="dwelzer-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-white mb-1">{dispute.subject}</h1>
            <p className="text-xs text-muted-foreground">
              Opened {formatDate(dispute.createdAt)}
              {dispute.orderId   && ` · Order: ${dispute.orderId.slice(-8).toUpperCase()}`}
              {dispute.listingId && ` · Listing: ${dispute.listingId.slice(-8).toUpperCase()}`}
            </p>
          </div>
          <Badge status={dispute.status} />
        </div>

        {/* Status banner */}
        <div className={`flex items-center gap-3 rounded-xl border p-3 mt-4 ${STATUS_COLOR[dispute.status]}`}>
          <StatusIcon className="h-4 w-4 shrink-0" />
          <p className="text-xs">
            {dispute.status === "OPEN"      && "Awaiting review by our support team."}
            {dispute.status === "IN_REVIEW" && "Our team is reviewing your dispute."}
            {dispute.status === "RESOLVED"  && `Resolved${dispute.resolvedAt ? ` on ${formatDate(dispute.resolvedAt)}` : ""}. ${dispute.resolution ?? ""}`}
            {dispute.status === "REJECTED"  && `Closed${dispute.resolvedAt ? ` on ${formatDate(dispute.resolvedAt)}` : ""}. ${dispute.resolution ?? ""}`}
          </p>
        </div>

        {/* Original description */}
        <div className="mt-4 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground mb-2 font-medium">Original description</p>
          <p className="text-sm text-muted-foreground leading-relaxed">{dispute.description}</p>
        </div>
      </div>

      {/* Thread + reply (client component handles interactivity) */}
      <DisputeThreadView
        disputeId={dispute.id}
        userId={session.user.id}
        isClosed={isClosed}
        initialMessages={dispute.messages.map((m) => ({
          id:        m.id,
          content:   m.content,
          isAdmin:   m.isAdmin,
          createdAt: m.createdAt.toISOString(),
          author: {
            id:     m.author.id,
            name:   m.author.name,
            avatar: m.author.avatar,
          },
        }))}
      />
    </div>
  );
}
