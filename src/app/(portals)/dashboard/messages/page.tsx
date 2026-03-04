import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { MessageSquare } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Messages" };

export default async function DashboardMessagesPage() {
  const session = await auth();
  const userId = session!.user.id;

  const rooms = await prisma.chatRoom.findMany({
    where: { participants: { some: { userId } } },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      participants: { include: { user: { select: { name: true } } } },
      realEstate: { select: { title: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Messages</h1>
        <p className="text-muted-foreground">{rooms.length} conversations</p>
      </div>

      {rooms.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No messages yet"
          description="Start a conversation from any listing page."
        />
      ) : (
        <div className="space-y-3">
          {rooms.map((room) => {
            const other = room.participants.find((p) => p.userId !== userId);
            const lastMsg = room.messages[0];
            return (
              <div key={room.id} className="dwelzer-card p-4 flex items-center gap-4 hover:border-gold/40 transition-colors cursor-pointer">
                <div className="h-10 w-10 rounded-full bg-gold/20 border border-gold/30 flex items-center justify-center text-gold font-bold text-sm shrink-0">
                  {other?.user.name?.[0] ?? "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-white text-sm">{other?.user.name ?? "Unknown"}</p>
                    {lastMsg && <p className="text-xs text-muted-foreground">{formatDate(lastMsg.createdAt)}</p>}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{room.realEstate?.title ?? "Chat"}</p>
                  {lastMsg && <p className="text-xs text-muted-foreground truncate mt-1">{lastMsg.content}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
