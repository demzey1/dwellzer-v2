// DWELLZER — Navbar (Flat Top-Level Navigation)
// Links: Real Estate | Marketplace | Hotels & Shortlets | Legal
// Right: Notifications | Dashboard | Admin (if admin) | Sign Out
// Hidden inside /dashboard and /admin routes (they have sidebar navigation)
"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Building2, LogOut, LayoutDashboard, Shield, ShoppingBag, Hotel, Scale, Menu, X, Gavel, MapPin } from "lucide-react";
import type { DwelzerSession } from "@/types";
import { NotificationBell } from "@/components/layout/NotificationBell";

interface NavbarProps { session: DwelzerSession | null; }

const topLinks = [
  { href: "/real-estate", label: "Real Estate",        icon: Building2  },
  { href: "/shortlets",   label: "Shortlets",          icon: MapPin     },
  { href: "/hotels",      label: "Hotels",             icon: Hotel      },
  { href: "/legal",       label: "Legal",              icon: Scale      },
  { href: "/marketplace", label: "Marketplace",        icon: ShoppingBag },
  { href: "/auction",     label: "Auction",            icon: Gavel      },
];

export function Navbar({ session }: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const role = (session?.user as any)?.role;

  // Navbar hidden inside dashboard and admin (sidebar handles nav there)
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) return null;

  return (
    <nav className="sticky top-0 z-40 glass border-b border-border">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-6">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <img src="/logo.png" alt="Dwelzer" className="h-9 w-auto" />
        </Link>

        {/* Flat portal links — desktop */}
        <div className="hidden md:flex items-center gap-1 flex-1 justify-center">
          {topLinks.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active ? "bg-gold/10 text-gold border border-gold/20" : "text-muted-foreground hover:text-white hover:bg-white/5"
                }`}
              >
                <link.icon className={`h-3.5 w-3.5 ${active ? "text-gold" : ""}`} />
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2 shrink-0">
          {session ? (
            <>
              <NotificationBell userId={session?.user?.id} />
              {role === "ADMIN" && (
                <Link href="/admin/overview" className="hidden sm:flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 px-3 py-1.5 rounded-lg hover:bg-red-500/10 transition-colors">
                  <Shield className="h-4 w-4" /><span>Admin</span>
                </Link>
              )}
              <Link href="/dashboard/overview" className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors">
                <LayoutDashboard className="h-4 w-4" /><span>Dashboard</span>
              </Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden sm:block text-sm text-muted-foreground hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors">Sign In</Link>
              <Link href="/register" className="btn-gold text-sm px-4 py-1.5">Get Started</Link>
            </>
          )}
          <button className="md:hidden p-2 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-white transition-colors" onClick={() => setMobileOpen((v) => !v)}>
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border glass">
          <div className="px-4 py-4 space-y-1">
            {topLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${pathname.startsWith(link.href) ? "bg-gold/10 text-gold" : "text-muted-foreground hover:text-white hover:bg-white/5"}`}>
                <link.icon className="h-4 w-4" /> {link.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-border mt-3 space-y-1">
              {session ? (
                <>
                  <Link href="/dashboard/overview" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:text-white hover:bg-white/5"><LayoutDashboard className="h-4 w-4" /> Dashboard</Link>
                  <button onClick={() => signOut()} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:text-white hover:bg-white/5 w-full"><LogOut className="h-4 w-4" /> Sign Out</button>
                </>
              ) : (
                <Link href="/login" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:text-white hover:bg-white/5">Sign In</Link>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
