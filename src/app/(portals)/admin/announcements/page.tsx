// DWELLZER — Admin Announcements — broadcast + list
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { AnnouncementForm } from "@/components/admin/AnnouncementForm";
import { DeactivateAnnouncementButton } from "@/components/admin/DeactivateAnnouncementButton";
import type { UserRole } from "@prisma/client";

export const metadata = { title: "Announcements — Dwellzer Admin" };

export default async function AdminAnnouncementsPage() {
  const session = await auth();
  const role = (session?.user as any)?.role as UserRole;
  if (!session || !isAdmin(role)) redirect("/dashboard/overview");

  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: "desc" },
    take:    50,
    include: { author: { select: { name: true } } },
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Announcements</h1>
        <p className="text-muted-foreground">Broadcast messages to all users on the platform</p>
      </div>

      {/* Compose */}
      <div className="dwelzer-card p-6">
        <h2 className="font-semibold text-white mb-4">New Announcement</h2>
        <AnnouncementForm />
      </div>

      {/* History */}
      <section>
        <h2 className="font-semibold text-white mb-3">History</h2>
        {announcements.length === 0 ? (
          <div className="dwelzer-card p-8 text-center">
            <p className="text-muted-foreground">No announcements yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className={`dwelzer-card p-5 ${!a.isActive ? "opacity-50" : ""}`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-white text-sm">{a.title}</h3>
                      <Badge status={a.target} />
                      {!a.isActive && (
                        <span className="text-xs text-muted-foreground">(deactivated)</span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-1">{a.body}</p>
                    <p className="text-xs text-muted-foreground">
                      By {a.author.name} · {formatDate(a.createdAt)}
                      {a.expiresAt && ` · Expires ${formatDate(a.expiresAt)}`}
                    </p>
                  </div>
                  {a.isActive && <DeactivateAnnouncementButton announcementId={a.id} />}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
