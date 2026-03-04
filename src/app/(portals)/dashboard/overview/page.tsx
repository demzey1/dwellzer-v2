// DWELLZER — Dashboard Overview
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { isAdmin } from "@/lib/rbac";
import { TierBadge, Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Home, CalendarDays, ShoppingBag, CreditCard, Shield, AlertTriangle, Megaphone } from "lucide-react";
import Link from "next/link";
import type { UserTier, KycStatus, UserRole } from "@prisma/client";

async function getDashboardData(userId: string, role: UserRole) {
  const now     = new Date();
  const targets = isAdmin(role) ? ["ALL", "ADMINS"] : ["ALL", "USERS"];

  const [listings, bookings, escrows, orders, unreadMessages, announcements] = await Promise.all([
    prisma.realEstateListing.count({ where: { ownerId: userId } }),
    prisma.booking.count({ where: { guestId: userId } }),
    prisma.escrowTransaction.findMany({
      where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.order.count({ where: { buyerId: userId } }),
    prisma.message.count({
      where: {
        room: { participants: { some: { userId } } },
        status: { not: "READ" },
        senderId: { not: userId },
      },
    }),
    prisma.announcement.findMany({
      where: {
        isActive: true,
        target:   { in: targets as any },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { createdAt: "desc" },
      take:    3,
      select: { id: true, title: true, body: true, createdAt: true },
    }),
  ]);
  return { listings, bookings, escrows, orders, unreadMessages, announcements };
}

export default async function DashboardOverviewPage() {
  const session = await auth();
  const user = session!.user;
  const tier = (user as any).tier as UserTier;
  const kycStatus = (user as any).kycStatus as KycStatus;
  const role      = (user as any).role as UserRole;
  const kycApproved = kycStatus === "APPROVED";

  const data = await getDashboardData(user.id, role);

  const stats = [
    { icon: Home,       label: "My Listings",         value: data.listings,       href: "/dashboard/listings", color: "text-blue-400" },
    { icon: CalendarDays,label: "Bookings",            value: data.bookings,       href: "/dashboard/bookings", color: "text-purple-400" },
    { icon: ShoppingBag, label: "Orders",              value: data.orders,         href: "/dashboard/orders",   color: "text-green-400" },
    { icon: CreditCard,  label: "Escrow Transactions", value: data.escrows.length, href: "/dashboard/escrow",   color: "text-gold" },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">
          Welcome back, {user.name?.split(" ")[0] ?? "User"}
        </h1>
        <div className="flex items-center gap-3 flex-wrap">
          <TierBadge tier={tier} />
          {kycApproved ? (
            <span className="flex items-center gap-1 text-xs text-green-400">
              <Shield className="h-3 w-3" /> KYC Verified
            </span>
          ) : (
            <Link href="/dashboard/kyc" className="flex items-center gap-1 text-xs text-yellow-400 hover:underline">
              <AlertTriangle className="h-3 w-3" /> Complete KYC
            </Link>
          )}
        </div>
      </div>

      {/* KYC Alert */}
      {!kycApproved && (
        <div className="dwelzer-card border-yellow-700/40 bg-yellow-900/10 p-4 flex items-start gap-4">
          <AlertTriangle className="h-5 w-5 text-yellow-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-white font-medium text-sm">Complete your identity verification</p>
            <p className="text-muted-foreground text-xs mt-1">
              KYC is required to list properties, sell items, and access full platform features.
            </p>
            <Link href="/dashboard/kyc" className="text-gold text-xs hover:underline mt-2 inline-block">
              Start KYC →
            </Link>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.href} href={s.href} className="dwelzer-card p-5 hover:border-gold/40 transition-colors group">
              <Icon className={`h-6 w-6 mb-3 ${s.color}`} />
              <div className="text-2xl font-bold text-white mb-1">{s.value}</div>
              <div className="text-xs text-muted-foreground group-hover:text-white transition-colors">{s.label}</div>
            </Link>
          );
        })}
      </div>

      {/* Recent Escrow */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Recent Escrow Transactions</h2>
          <Link href="/dashboard/escrow" className="text-xs text-gold hover:underline">View all</Link>
        </div>
        {data.escrows.length === 0 ? (
          <p className="text-muted-foreground text-sm">No transactions yet.</p>
        ) : (
          <div className="space-y-3">
            {data.escrows.map((e) => (
              <div key={e.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div>
                  <p className="text-sm text-white">{formatCurrency(e.amount.toString(), e.currency)}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(e.createdAt)}</p>
                </div>
                <Badge status={e.status} />
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Announcements */}
      {data.announcements.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-gold" />
              Announcements
            </h2>
            <Link href="/dashboard/notifications" className="text-xs text-gold hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {data.announcements.map((a) => (
              <div key={a.id} className="py-2 border-b border-border last:border-0">
                <p className="text-sm font-medium text-white mb-0.5">{a.title}</p>
                <p className="text-xs text-muted-foreground line-clamp-2">{a.body}</p>
                <p className="text-xs text-muted-foreground/60 mt-1">{formatDate(a.createdAt)}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Quick Actions */}
      <Card>
        <h2 className="font-semibold text-white mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/real-estate" className="btn-outline text-sm px-4 py-2">Browse Properties</Link>
          <Link href="/dashboard/listings/new" className="btn-gold text-sm px-4 py-2">List a Property</Link>
          <Link href="/marketplace" className="btn-outline text-sm px-4 py-2">Marketplace</Link>
          <Link href="/dashboard/disputes" className="btn-outline text-sm px-4 py-2">My Disputes</Link>
        </div>
      </Card>
    </div>
  );
}
