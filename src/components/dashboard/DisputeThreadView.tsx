// DWELLZER — Dispute Thread View + Reply Form (client component)
// Receives initial messages from the server component and allows the user
// to post new replies. Appends new messages optimistically then refreshes.
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";
import { MessageSquare, Shield } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Message {
  id:        string;
  content:   string;
  isAdmin:   boolean;
  createdAt: string;
  author: {
    id:     string;
    name:   string | null;
    avatar: string | null;
  };
}

interface Props {
  disputeId:       string;
  userId:          string;
  isClosed:        boolean;
  initialMessages: Message[];
}

export function DisputeThreadView({ disputeId, userId, isClosed, initialMessages }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [content,  setContent]  = useState("");
  const [loading,  setLoading]  = useState(false);
  const router  = useRouter();
  const { toast } = useToast();

  async function handleReply() {
    if (!content.trim()) return;
    setLoading(true);

    // Optimistic message
    const optimistic: Message = {
      id:        `optimistic-${Date.now()}`,
      content:   content.trim(),
      isAdmin:   false,
      createdAt: new Date().toISOString(),
      author:    { id: userId, name: "You", avatar: null },
    };
    setMessages((prev) => [...prev, optimistic]);
    const prevContent = content;
    setContent("");

    try {
      const res = await fetch(`/api/v1/disputes/${disputeId}/message`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ content: prevContent.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to send");

      // Replace optimistic with real message
      setMessages((prev) =>
        prev.map((m) => (m.id === optimistic.id ? {
          ...json.data,
          createdAt: new Date(json.data.createdAt).toISOString(),
          author:    json.data.author,
        } : m))
      );
      router.refresh(); // refresh server component to sync latest state
    } catch (err: any) {
      // Rollback optimistic
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setContent(prevContent);
      toast(err.message ?? "Failed to send reply", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Thread */}
      <div className="dwelzer-card p-5">
        <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-gold" />
          Thread
          <span className="text-xs text-muted-foreground font-normal ml-1">
            ({messages.length} message{messages.length !== 1 ? "s" : ""})
          </span>
        </h2>

        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No messages yet. Our team will reply shortly.
          </p>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => {
              const isMe = msg.author.id === userId && !msg.isAdmin;
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isMe ? "justify-end" : "justify-start"}`}
                >
                  {/* Avatar — left side for admin/others */}
                  {!isMe && (
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold mt-1 ${
                      msg.isAdmin
                        ? "bg-red-500/20 border border-red-500/30 text-red-400"
                        : "bg-gold/20 text-gold"
                    }`}>
                      {msg.isAdmin ? <Shield className="h-4 w-4" /> : (msg.author.name?.[0] ?? "?")}
                    </div>
                  )}

                  <div className={`max-w-[80%] space-y-1 ${isMe ? "items-end" : "items-start"} flex flex-col`}>
                    <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.isAdmin
                        ? "bg-red-900/10 border border-red-700/20 text-white rounded-tl-sm"
                        : isMe
                        ? "bg-gold/10 border border-gold/20 text-white rounded-tr-sm"
                        : "bg-white/5 border border-border text-white rounded-tl-sm"
                    }`}>
                      {msg.content}
                    </div>
                    <p className="text-xs text-muted-foreground px-1">
                      {msg.isAdmin ? "Support Team" : (isMe ? "You" : msg.author.name ?? "User")}
                      {" · "}
                      {formatDate(msg.createdAt)}
                    </p>
                  </div>

                  {/* Avatar — right side for user */}
                  {isMe && (
                    <div className="h-8 w-8 rounded-full bg-gold/20 flex items-center justify-center shrink-0 text-xs font-bold text-gold mt-1">
                      {msg.author.name?.[0] ?? "Y"}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reply form — hidden when dispute is closed */}
      {isClosed ? (
        <div className="dwelzer-card p-4 text-center">
          <p className="text-sm text-muted-foreground">
            This dispute is closed. If you need further assistance, please open a new dispute.
          </p>
        </div>
      ) : (
        <div className="dwelzer-card p-5 space-y-3">
          <p className="text-sm font-medium text-white">Add a reply</p>
          <textarea
            rows={3}
            className="dwelzer-input w-full resize-none"
            placeholder="Type your message..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleReply();
            }}
          />
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Cmd/Ctrl + Enter to send</p>
            <Button
              size="sm"
              loading={loading}
              onClick={handleReply}
              disabled={!content.trim()}
            >
              Send Reply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
