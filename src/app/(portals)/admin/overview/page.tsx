// DWELLZER — Admin Panel Overview
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/rbac";
import { Card } from "@/components/ui/Card";
import { Users, Building2, ShoppingBag, CreditCard, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { UserRole } from "@prisma/client";
import Link from "next/link";

async function getAdminKPIs() {
  const [
    totalUsers, pendingKYC, pendingListings,
    totalEscrow, disputedEscrow, openDisputes,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.kycVerification.count({ where: { status: "PENDING" } }),
    prisma.realEstateListing.count({ where: { status: "PENDING_APPROVAL" } }),
    prisma.escrowTransaction.aggregate({ _sum: { amount: true } }),
    prisma.escrowTransaction.count({ where: { status: "DISPUTED" } }),
    prisma.dispute.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
  ]);

  const recentEscrows = await prisma.escrowTransaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
    include: {
      buyer:  { select: { name: true } },
      seller: { select: { name: true } },
    },
  });

  return { totalUsers, pendingKYC, pendingListings, totalEscrow, disputedEscrow, openDisputes, recentEscrows };
}

export default async function AdminOverviewPage() {
  const session = await auth();
  const role = (session?.user as any)?.role as UserRole;
  if (!session || !isAdmin(role)) redirect("/dashboard/overview");

  const kpis = await getAdminKPIs();

  const stats = [
    { icon: Users,     label: "Total Users",       value: kpis.totalUsers,     sub: `${kpis.pendingKYC} pending KYC`,      color: "text-blue-400",   href: "/admin/users" },
    { icon: Building2, label: "Pending Listings",   value: kpis.pendingListings, sub: "Awaiting approval",                  color: "text-yellow-400", href: "/admin/listings" },
    { icon: CreditCard,label: "Total Escrow Value", value: formatCurrency(kpis.totalEscrow._sum.amount?.toString() ?? "0", "NGN"), sub: `${kpis.disputedEscrow} disputed`, color: "text-gold", href: "/admin/escrow" },
    { icon: ShoppingBag,label: "Open Disputes",     value: kpis.openDisputes,   sub: "Require attention",                  color: "text-red-400",    href: "/admin/disputes" },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Admin Panel</h1>
        <p className="text-muted-foreground">Platform overview — Admin access</p>
      </div>

      {/* Alerts */}
      <div className="space-y-2">
        {kpis.pendingKYC > 0 && (
          <Link href="/admin/kyc" className="flex items-center gap-3 dwelzer-card border-yellow-700/40 bg-yellow-900/10 p-4 hover:border-yellow-600 transition-colors">
            <AlertTriangle className="h-5 w-5 text-yellow-400 shrink-0" />
            <span className="text-sm text-white">{kpis.pendingKYC} users awaiting KYC review</span>
          </Link>
        )}
        {kpis.pendingListings > 0 && (
          <Link href="/admin/listings" className="flex items-center gap-3 dwelzer-card border-yellow-700/40 bg-yellow-900/10 p-4 hover:border-yellow-600 transition-colors">
            <AlertTriangle className="h-5 w-5 text-yellow-400 shrink-0" />
            <span className="text-sm text-white">{kpis.pendingListings} listings awaiting approval</span>
          </Link>
        )}
        {kpis.disputedEscrow > 0 && (
          <Link href="/admin/disputes" className="flex items-center gap-3 dwelzer-card border-red-700/40 bg-red-900/10 p-4 hover:border-red-600 transition-colors">
            <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
            <span className="text-sm text-white">{kpis.disputedEscrow} disputed escrow transactions require resolution</span>
          </Link>
        )}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.href} href={s.href} className="dwelzer-card p-5 hover:border-gold/40 transition-colors group">
              <Icon className={`h-6 w-6 mb-3 ${s.color}`} />
              <div className="text-2xl font-bold text-white mb-1">{s.value}</div>
              <div className="text-xs text-muted-foreground mb-1">{s.label}</div>
              <div className="text-xs text-muted-foreground/60">{s.sub}</div>
            </Link>
          );
        })}
      </div>

      {/* Recent Escrow */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Recent Escrow Activity</h2>
          <Link href="/admin/escrow" className="text-xs text-gold hover:underline">View all</Link>
        </div>
        <div className="space-y-3">
          {kpis.recentEscrows.length === 0 ? (
            <p className="text-muted-foreground text-sm">No escrow activity yet.</p>
          ) : (
            kpis.recentEscrows.map((e) => (
              <div key={e.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="flex-1">
                  <p className="text-sm text-white">
                    {e.buyer.name} → {e.seller.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(e.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-white">{formatCurrency(e.amount.toString(), e.currency)}</span>
                  <Badge status={e.status} />
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
