// DWELLZER — Admin Settings: Branding + SiteConfig
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { SiteConfigForm } from "@/components/admin/SiteConfigForm";
import type { UserRole } from "@prisma/client";

export const metadata = { title: "Platform Settings — Dwellzer Admin" };

export default async function AdminSettingsPage() {
  const session = await auth();
  const role    = (session?.user as any)?.role as UserRole;
  if (!session || !isAdmin(role)) redirect("/dashboard/overview");

  // Load all existing SiteConfig rows
  const rows = await prisma.siteConfig.findMany({
    select: { key: true, value: true },
  });
  const config: Record<string, string> = {};
  for (const row of rows) config[row.key] = row.value;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Platform Settings</h1>
        <p className="text-muted-foreground">
          Manage branding, about content, contact info, and social links.
          Changes take effect immediately.
        </p>
      </div>

      <SiteConfigForm initial={config} />
    </div>
  );
}
