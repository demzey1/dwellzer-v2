// DWELLZER — Dashboard: Notifications (Announcements)
// Server component — fetches all active, non-expired announcements visible to this user.
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDate, formatDateTime } from "@/lib/utils";
import { isAdmin } from "@/lib/rbac";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { Megaphone, Clock } from "lucide-react";
import type { UserRole } from "@prisma/client";

export const metadata = { title: "Notifications — Dwellzer" };

export default async function DashboardNotificationsPage() {
  const session = await auth();
  const role    = (session?.user as any)?.role as UserRole;
  const now     = new Date();

  const targets = isAdmin(role)
    ? ["ALL", "ADMINS"]
    : ["ALL", "USERS"];

  const announcements = await prisma.announcement.findMany({
    where: {
      isActive: true,
      target:   { in: targets as any },
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: now } },
      ],
    },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { name: true } },
    },
  });

  // Also fetch expired ones for archive
  const expired = await prisma.announcement.findMany({
    where: {
      isActive:  true,
      target:    { in: targets as any },
      expiresAt: { lte: now },
    },
    orderBy: { expiresAt: "desc" },
    take:    10,
    select: {
      id:        true,
      title:     true,
      body:      true,
      createdAt: true,
      expiresAt: true,
    },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Notifications</h1>
        <p className="text-muted-foreground">
          Platform announcements from the Dwellzer team
        </p>
      </div>

      {/* Active announcements */}
      <section>
        <h2 className="font-semibold text-white mb-3">
          Active
          {announcements.length > 0 && (
            <span className="ml-2 text-xs bg-gold/20 text-gold px-2 py-0.5 rounded-full">
              {announcements.length}
            </span>
          )}
        </h2>

        {announcements.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No active announcements"
            description="Platform-wide announcements will appear here when published."
          />
        ) : (
          <div className="space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="dwelzer-card p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-xl bg-gold/10 border border-gold/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Megaphone className="h-4 w-4 text-gold" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white text-sm leading-snug">{a.title}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        From Dwellzer · {formatDate(a.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Badge status={a.target} />
                </div>

                <p className="text-sm text-muted-foreground leading-relaxed pl-12">
                  {a.body}
                </p>

                {a.expiresAt && (
                  <div className="flex items-center gap-1.5 mt-3 pl-12 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    Expires {formatDateTime(a.expiresAt)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Archived / expired */}
      {expired.length > 0 && (
        <section>
          <h2 className="font-semibold text-white mb-3 flex items-center gap-2">
            Archived
            <span className="text-xs text-muted-foreground font-normal">
              (expired announcements)
            </span>
          </h2>
          <div className="space-y-2 opacity-60">
            {expired.map((a) => (
              <div key={a.id} className="dwelzer-card p-4">
                <div className="flex items-center justify-between gap-3 mb-1">
                  <h3 className="font-medium text-white text-sm">{a.title}</h3>
                  <span className="text-xs text-muted-foreground shrink-0">
                    Expired {a.expiresAt ? formatDate(a.expiresAt) : "—"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{a.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
