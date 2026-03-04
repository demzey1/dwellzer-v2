// DWELZER — Floating Action Button
// Context-aware popups per portal rules

"use client";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Plus, X, Home, DollarSign, List, ShoppingCart, Gavel, Users, BookOpen, Hotel, MapPin } from "lucide-react";
import type { DwelzerSession } from "@/types";

interface FABProps {
  session: DwelzerSession | null;
}

interface FABAction {
  label: string;
  icon: React.ReactNode;
  href: string;
  requiresAuth?: boolean;
  requiresTier?: string;
}

function getPortalActions(pathname: string, session: FABProps["session"]): FABAction[] | null {
  if (pathname.startsWith("/real-estate")) {
    return [
      { label: "Buy Property", icon: <Home className="h-4 w-4" />, href: "/real-estate?type=BUY" },
      { label: "Rent Property", icon: <DollarSign className="h-4 w-4" />, href: "/real-estate?type=RENT" },
      { label: "List Property", icon: <List className="h-4 w-4" />, href: "/real-estate/list", requiresAuth: true, requiresTier: "REALTOR" },
    ];
  }
  if (pathname.startsWith("/marketplace")) {
    return [
      { label: "Purchase Item", icon: <ShoppingCart className="h-4 w-4" />, href: "/marketplace?type=STANDARD" },
      { label: "Live Auctions", icon: <Gavel className="h-4 w-4" />, href: "/marketplace?type=AUCTION" },
      { label: "Sell Item", icon: <List className="h-4 w-4" />, href: "/marketplace/sell", requiresAuth: true },
    ];
  }
  if (pathname.startsWith("/legal")) {
    return [
      { label: "Find Lawyers", icon: <Users className="h-4 w-4" />, href: "/legal?type=LAWYER" },
      { label: "Legal Info", icon: <BookOpen className="h-4 w-4" />, href: "/legal?type=LEGAL_INFO" },
    ];
  }
  if (pathname.startsWith("/hotels")) {
    return null; // direct nav only
  }
  if (pathname.startsWith("/shortlets")) {
    return null; // direct nav only
  }
  // Landing / generic — show all portals
  return [
    { label: "Real Estate", icon: <Home className="h-4 w-4" />, href: "/real-estate" },
    { label: "Hotels", icon: <Hotel className="h-4 w-4" />, href: "/hotels" },
    { label: "Shortlets", icon: <MapPin className="h-4 w-4" />, href: "/shortlets" },
    { label: "Marketplace", icon: <ShoppingCart className="h-4 w-4" />, href: "/marketplace" },
    { label: "Legal", icon: <Users className="h-4 w-4" />, href: "/legal" },
  ];
}

export function FloatingActionButton({ session }: FABProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Close FAB on route change
  useEffect(() => { setOpen(false); }, [pathname]);

  // Don't show on auth/admin/dashboard pages
  const hiddenRoutes = ["/login", "/register", "/dashboard", "/admin", "/kyc"];
  if (hiddenRoutes.some((r) => pathname.startsWith(r))) return null;

  const actions = getPortalActions(pathname, session);

  const handleAction = (action: FABAction) => {
    if (action.requiresAuth && !session) {
      router.push(`/login?callbackUrl=${action.href}`);
      return;
    }
    router.push(action.href);
    setOpen(false);
  };

  const handleFABClick = () => {
    // Hotels and shortlets — direct nav, no popup
    if (pathname.startsWith("/hotels") || pathname.startsWith("/shortlets")) {
      setOpen(false);
      return;
    }
    setOpen((v) => !v);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col-reverse items-end gap-3">
      {/* Action Items */}
      {open && actions && (
        <div className="flex flex-col-reverse gap-2 animate-slide-up">
          {actions.map((action) => (
            <button
              key={action.href}
              onClick={() => handleAction(action)}
              className="flex items-center gap-3 glass border border-gold/30 text-white rounded-full pl-4 pr-5 py-2.5 text-sm font-medium shadow-xl hover:border-gold/60 hover:bg-gold/10 transition-all duration-150 group"
            >
              <span className="text-gold group-hover:scale-110 transition-transform">{action.icon}</span>
              {action.label}
            </button>
          ))}
        </div>
      )}

      {/* FAB Button */}
      <button
        onClick={handleFABClick}
        aria-label={open ? "Close menu" : "Quick actions"}
        className={`h-14 w-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-200 animate-pulse-gold
          ${open
            ? "bg-navy-900 border-2 border-gold rotate-45"
            : "bg-gold hover:bg-gold-400 active:scale-95"
          }`}
      >
        {open
          ? <X className="h-6 w-6 text-gold" />
          : <Plus className="h-6 w-6 text-navy-900 font-bold" />
        }
      </button>
    </div>
  );
}
