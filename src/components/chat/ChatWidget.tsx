// DWELZER — Chat Widget (Stage 4E)
"use client";
import { useState, useEffect, useRef } from "react";
import { useSocket } from "@/hooks/useSocket";
import { formatCurrency } from "@/lib/utils";
import { Send, Loader2 } from "lucide-react";
import type { ChatMessage } from "@/types";

interface ChatWidgetProps {
  listingId: string;
  listingType: string;
  userId: string;
}

export function ChatWidget({ listingId, listingType, userId }: ChatWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socket = useSocket(userId);

  useEffect(() => {
    // Load or create chat room
    fetch(`/api/v1/chat/rooms/${listingId}?type=${listingType}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.data) {
          setRoomId(data.data.id);
          setMessages(data.data.messages ?? []);
        }
        setLoading(false);
      });
  }, [listingId, listingType]);

  useEffect(() => {
    if (!socket || !roomId) return;
    socket.emit("chat:join", roomId);
    socket.on("chat:message", (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    });
    return () => {
      socket.emit("chat:leave", roomId);
      socket.off("chat:message");
    };
  }, [socket, roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim() || !socket || !roomId) return;
    socket.emit("chat:send", { roomId, content: input.trim() });
    setInput("");
  };

  if (loading) return <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-gold" /></div>;

  return (
    <div className="flex flex-col h-64">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 mb-3">
        {messages.length === 0 && (
          <p className="text-muted-foreground text-xs text-center py-4">Start the conversation</p>
        )}
        {messages.map((m) => {
          const isOwn = m.senderId === userId;
          return (
            <div key={m.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                isOwn
                  ? "bg-gold text-navy-900 rounded-br-none"
                  : "bg-navy-800 border border-border text-white rounded-bl-none"
              }`}>
                {!isOwn && <p className="text-xs text-muted-foreground mb-1">{m.senderName}</p>}
                {m.content}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Type a message..."
          className="dwelzer-input flex-1 text-sm py-2"
        />
        <button
          onClick={sendMessage}
          disabled={!input.trim()}
          className="h-9 w-9 rounded-lg bg-gold text-navy flex items-center justify-center disabled:opacity-50 hover:bg-gold-400 transition-colors"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
