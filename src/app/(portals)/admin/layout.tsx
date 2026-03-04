// DWELLZER — Admin Layout
// Gate: role === ADMIN (server-checked, not just middleware)
// Double-enforced: middleware blocks first, layout checks again

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/rbac";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import type { UserRole } from "@prisma/client";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const role = (session?.user as any)?.role as UserRole;

  if (!session || !isAdmin(role)) {
    redirect("/dashboard/overview?error=access_denied");
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <AdminSidebar session={session as any} />
      <main className="flex-1 overflow-auto p-6 lg:p-8">{children}</main>
    </div>
  );
}
