// DWELLZER — Dashboard Sidebar
// - Shows: Overview, My Listings (shortlets+marketplace), Bookings, Orders, Escrow,
//          Support Tickets, KYC, Notifications, Settings
// - Disputes removed from sidebar (accessible only from order/booking detail)
// - Auctions folded into My Listings/Marketplace
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Home, CalendarDays, ShoppingBag,
  Shield, MessageSquare, Settings, CreditCard, Bell,
  LifeBuoy, Building2, LogOut
} from "lucide-react";
import { TierBadge } from "@/components/ui/Badge";
import { signOut } from "next-auth/react";
import type { UserRole, UserTier } from "@prisma/client";

const navItems = [
  { href: "/dashboard/overview",       icon: LayoutDashboard, label: "Overview" },
  { href: "/dashboard/my-listings",    icon: Home,            label: "My Listings" },
  { href: "/dashboard/bookings",       icon: CalendarDays,    label: "Bookings" },
  { href: "/dashboard/orders",         icon: ShoppingBag,     label: "Orders" },
  { href: "/dashboard/escrow",         icon: CreditCard,      label: "Escrow" },
  { href: "/dashboard/notifications",  icon: Bell,            label: "Notifications" },
  { href: "/dashboard/tickets",        icon: LifeBuoy,        label: "Support Tickets" },
  { href: "/dashboard/kyc",            icon: Shield,          label: "KYC Verification" },
  { href: "/dashboard/messages",       icon: MessageSquare,   label: "Messages" },
  { href: "/dashboard/settings",       icon: Settings,        label: "Settings" },
];

interface SidebarProps {
  session: {
    user: {
      id: string;
      name: string | null;
      email: string;
      role: UserRole;
      tier: UserTier;
      kycStatus: string;
    };
  };
}

export function DashboardSidebar({ session }: SidebarProps) {
  const pathname = usePathname();
  const { user } = session;

  return (
    <aside className="w-64 shrink-0 border-r border-border hidden md:flex flex-col py-6 px-4">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 px-2 mb-8">
        <div className="h-7 w-7 rounded-lg bg-gold flex items-center justify-center">
          <Building2 className="h-4 w-4 text-navy" />
        </div>
        <span className="font-display font-bold text-base gold-text">DWELLZER</span>
      </Link>

      {/* User info */}
      <div className="mb-6 px-2">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-gold/20 border border-gold/30 flex items-center justify-center text-gold font-bold text-sm shrink-0">
            {user.name?.[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-white text-sm truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
        </div>
        <div className="mt-2.5 flex items-center gap-2 flex-wrap">
          <TierBadge tier={user.tier} />
          {user.kycStatus === "APPROVED" ? (
            <span className="text-xs text-green-400 flex items-center gap-1">
              <Shield className="h-2.5 w-2.5" /> Verified
            </span>
          ) : (
            <Link href="/dashboard/kyc" className="text-xs text-yellow-400 hover:underline">
              ⚠ KYC required
            </Link>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active ? "bg-gold/10 text-gold border border-gold/20" : "text-muted-foreground hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer actions */}
      <div className="pt-4 border-t border-border mt-4 space-y-1">
        {user.role === "ADMIN" && (
          <Link href="/admin/overview" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors">
            <Shield className="h-4 w-4" /> Admin Panel
          </Link>
        )}
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-white hover:bg-white/5 transition-colors w-full"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </aside>
  );
}
