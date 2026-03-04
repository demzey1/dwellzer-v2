// DWELLZER — Admin Users List
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { TierBadge } from "@/components/ui/Badge";
import type { UserRole } from "@prisma/client";

export const metadata = { title: "Users — Dwellzer Admin" };

export default async function AdminUsersPage() {
  const session = await auth();
  const role = (session?.user as any)?.role as UserRole;
  if (!session || !isAdmin(role)) redirect("/dashboard/overview");

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id:        true,
      name:      true,
      email:     true,
      role:      true,
      tier:      true,
      kycStatus: true,
      isActive:  true,
      createdAt: true,
      _count: {
        select: {
          realEstateListings: true,
          orders:             true,
        },
      },
    },
  });

  const totalUsers  = users.length;
  const adminCount  = users.filter((u) => u.role === "ADMIN").length;
  const kycApproved = users.filter((u) => u.kycStatus === "APPROVED").length;
  const inactive    = users.filter((u) => !u.isActive).length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Users</h1>
        <p className="text-muted-foreground">
          {totalUsers} total · {adminCount} admins · {kycApproved} KYC approved · {inactive} inactive
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total",       value: totalUsers,  color: "text-white" },
          { label: "Admins",      value: adminCount,  color: "text-red-400" },
          { label: "KYC Approved",value: kycApproved, color: "text-green-400" },
          { label: "Inactive",    value: inactive,    color: "text-muted-foreground" },
        ].map((s) => (
          <div key={s.label} className="dwelzer-card p-4">
            <div className={`text-2xl font-bold mb-1 ${s.color}`}>{s.value}</div>
            <div className="text-xs text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Users table */}
      <div className="dwelzer-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-4 py-3 text-xs font-medium text-muted-foreground">User</th>
                <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Role / Tier</th>
                <th className="px-4 py-3 text-xs font-medium text-muted-foreground">KYC</th>
                <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Listings</th>
                <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Orders</th>
                <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Joined</th>
                <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0 hover:bg-white/2 transition-colors">
                  <td className="px-4 py-3">
                    <p className="text-white font-medium truncate max-w-[160px]">{u.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-[160px]">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      {u.role === "ADMIN" ? (
                        <span className="text-xs font-semibold text-red-400">ADMIN</span>
                      ) : (
                        <TierBadge tier={u.tier} />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge status={u.kycStatus} />
                  </td>
                  <td className="px-4 py-3 text-white">{u._count.realEstateListings}</td>
                  <td className="px-4 py-3 text-white">{u._count.orders}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium ${u.isActive ? "text-green-400" : "text-red-400"}`}>
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
