// DWELLZER — Admin Sidebar
// Same visual style as DashboardSidebar, admin-specific nav items
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Building2, Shield, Users,
  MessageSquare, Megaphone, Settings, BarChart3,
  FileWarning,
} from "lucide-react";
import type { UserRole } from "@prisma/client";

const adminNavItems = [
  { href: "/admin/overview",      icon: LayoutDashboard, label: "Overview" },
  { href: "/admin/listings",      icon: Building2,       label: "Listings" },
  { href: "/admin/kyc",           icon: Shield,          label: "KYC Queue" },
  { href: "/admin/users",         icon: Users,           label: "Users" },
  { href: "/admin/disputes",      icon: FileWarning,     label: "Disputes" },
  { href: "/admin/announcements", icon: Megaphone,       label: "Announcements" },
  { href: "/admin/settings",      icon: Settings,        label: "Settings" },
];

interface AdminSidebarProps {
  session: {
    user: { id: string; name: string | null; email: string; role: UserRole };
  };
}

export function AdminSidebar({ session }: AdminSidebarProps) {
  const pathname = usePathname();
  const { user } = session;

  return (
    <aside className="w-64 shrink-0 border-r border-border hidden md:flex flex-col py-6 px-4">
      {/* Admin identity */}
      <div className="mb-8 px-2">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400 font-bold text-sm">
            {user.name?.[0]?.toUpperCase() ?? "A"}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-white text-sm truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
        </div>
        <div className="mt-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-full">
            <Shield className="h-3 w-3" /> Admin
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1">
        {adminNavItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-gold/10 text-gold border border-gold/20"
                  : "text-muted-foreground hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Back to dashboard */}
      <div className="pt-4 border-t border-border mt-4">
        <Link
          href="/dashboard/overview"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-white hover:bg-white/5 transition-colors"
        >
          <LayoutDashboard className="h-4 w-4" />
          User Dashboard
        </Link>
      </div>
    </aside>
  );
}
