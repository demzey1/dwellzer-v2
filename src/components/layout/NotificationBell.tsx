// DWELLZER — Notification Bell (client component)
// Fetches active announcements from /api/v1/announcements on mount.
// Tracks read state per user in localStorage: `dwlz_seen_${userId}` = ISO timestamp.
// Badge = count of announcements newer than lastSeenAt.
// Clicking the bell marks all as seen (updates timestamp) and opens dropdown.
"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { Bell, Megaphone, X } from "lucide-react";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

interface Announcement {
  id:        string;
  title:     string;
  body:      string;
  target:    string;
  createdAt: string;
  expiresAt: string | null;
}

interface Props {
  userId?: string;
}

const STORAGE_KEY = (userId: string) => `dwlz_seen_${userId}`;
const PREVIEW_COUNT = 5;

export function NotificationBell({ userId }: Props) {
  const [open,          setOpen]          = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [unreadCount,   setUnreadCount]   = useState(0);
  const [loading,       setLoading]       = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Get lastSeenAt from localStorage, returns epoch if never seen
  const getLastSeen = useCallback((): number => {
    if (!userId || typeof window === "undefined") return 0;
    try {
      const stored = localStorage.getItem(STORAGE_KEY(userId));
      return stored ? new Date(stored).getTime() : 0;
    } catch {
      return 0;
    }
  }, [userId]);

  // Mark all current announcements as seen
  const markAllSeen = useCallback(() => {
    if (!userId || typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY(userId), new Date().toISOString());
    } catch {
      // localStorage may be unavailable in some contexts — safe to ignore
    }
    setUnreadCount(0);
  }, [userId]);

  // Fetch announcements
  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch("/api/v1/announcements");
      const json = await res.json();
      if (!res.ok || !json.success) return;

      const items: Announcement[] = json.data;
      setAnnouncements(items);

      // Count unread: newer than lastSeenAt
      const lastSeen = getLastSeen();
      const unread   = items.filter(
        (a) => new Date(a.createdAt).getTime() > lastSeen
      ).length;
      setUnreadCount(unread);
    } catch {
      // Network error — silently fail; bell remains functional
    } finally {
      setLoading(false);
    }
  }, [getLastSeen]);

  // Fetch on mount
  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function handleOpen() {
    if (!open) {
      markAllSeen();
    }
    setOpen((v) => !v);
  }

  const preview = announcements.slice(0, PREVIEW_COUNT);

  return (
    <div ref={dropdownRef} className="relative">
      {/* Bell button */}
      <button
        onClick={handleOpen}
        className="relative p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-white transition-colors"
        aria-label="Notifications"
      >
        <Bell className={`h-4 w-4 ${unreadCount > 0 ? "text-gold" : ""}`} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 glass border border-border rounded-2xl shadow-2xl z-50 animate-scale-in overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-gold" />
              <span className="text-sm font-semibold text-white">Announcements</span>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-muted-foreground hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Content */}
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-muted-foreground">Loading…</p>
              </div>
            ) : preview.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                <p className="text-sm text-muted-foreground">No announcements</p>
              </div>
            ) : (
              <div>
                {preview.map((a, i) => (
                  <div
                    key={a.id}
                    className={`px-4 py-3 ${i < preview.length - 1 ? "border-b border-border" : ""} hover:bg-white/3 transition-colors`}
                  >
                    <p className="text-sm font-medium text-white mb-0.5 leading-snug">
                      {a.title}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-1 leading-relaxed">
                      {a.body}
                    </p>
                    <p className="text-xs text-muted-foreground/60">
                      {formatDate(a.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {announcements.length > 0 && (
            <div className="border-t border-border px-4 py-2.5">
              <Link
                href="/dashboard/notifications"
                onClick={() => setOpen(false)}
                className="text-xs text-gold hover:underline block text-center"
              >
                View all {announcements.length} announcement{announcements.length !== 1 ? "s" : ""} →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
