import { auth } from "@/lib/auth";
import { Card } from "@/components/ui/Card";
import { TierBadge } from "@/components/ui/Badge";
import { ChangePasswordForm } from "@/components/dashboard/ChangePasswordForm";
import { Shield, User, KeyRound } from "lucide-react";
import Link from "next/link";
import type { UserTier } from "@prisma/client";

export const metadata = { title: "Account Settings" };

const TIER_PERKS: Record<string, { price: string; perks: string[] }> = {
  DEALING: { price: "Free", perks: ["Browse all portals", "Book hotels & shortlets", "Buy marketplace items"] },
  REALTOR: { price: "$29/mo", perks: ["List up to 10 properties", "List shortlets", "Sell marketplace items"] },
  EXECUTIVE: { price: "$99/mo", perks: ["Unlimited listings", "Hotel management", "Auction hosting"] },
  DIRECTOR: { price: "$249/mo", perks: ["All Executive perks", "Limited admin tools", "Priority support"] },
  LORD: { price: "Enterprise", perks: ["Full platform control", "Admin dashboard", "White-label options"] },
};

export default async function DashboardSettingsPage() {
  const session = await auth();
  const user = session!.user;
  const tier = (user as any).tier as UserTier;

  const currentTierInfo = TIER_PERKS[tier] ?? TIER_PERKS.DEALING;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Account Settings</h1>
        <p className="text-muted-foreground">Manage your profile, notifications and subscription.</p>
      </div>

      {/* Profile */}
      <Card>
        <div className="flex items-center gap-3 mb-5">
          <User className="h-5 w-5 text-gold" />
          <h2 className="font-semibold text-white">Profile</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gold/20 border border-gold/30 flex items-center justify-center text-gold font-bold text-xl">
              {user.name?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div>
              <p className="font-semibold text-white">{user.name ?? "No name"}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <div className="mt-1"><TierBadge tier={tier} /></div>
            </div>
          </div>
        </div>
      </Card>

      {/* Current Tier */}
      <Card>
        <div className="flex items-center gap-3 mb-5">
          <Shield className="h-5 w-5 text-gold" />
          <h2 className="font-semibold text-white">Subscription — <TierBadge tier={tier} /></h2>
        </div>
        <p className="text-2xl font-bold gold-text mb-3">{currentTierInfo.price}</p>
        <ul className="space-y-2">
          {currentTierInfo.perks.map((p) => (
            <li key={p} className="text-sm text-muted-foreground flex items-center gap-2">
              <span className="text-gold">✓</span> {p}
            </li>
          ))}
        </ul>
        {tier !== "LORD" && (
          <div className="mt-5 rounded-xl bg-gold/5 border border-gold/20 p-4">
            <p className="text-sm text-white font-medium mb-1">Want to upgrade your tier?</p>
            <p className="text-xs text-muted-foreground">
              Tier upgrades are managed by the Dwellzer team.{" "}
              <a href="mailto:support@dwellzer.com" className="text-gold hover:underline">
                Contact support
              </a>{" "}
              to discuss options.
            </p>
          </div>
        )}
      </Card>

      {/* Security — Change Password */}
      <Card>
        <div className="flex items-center gap-3 mb-5">
          <KeyRound className="h-5 w-5 text-gold" />
          <h2 className="font-semibold text-white">Security</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          Update your password. You will remain logged in after changing it.
        </p>
        <ChangePasswordForm />
        <div className="mt-5 pt-5 border-t border-border">
          <p className="text-sm text-muted-foreground mb-3">
            Forgot your password or want to reset it by email?
          </p>
          <Link
            href="/forgot-password"
            className="text-sm text-gold hover:underline"
          >
            Reset password via email →
          </Link>
        </div>
      </Card>

      {/* Sign out */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <Shield className="h-5 w-5 text-gold" />
          <h2 className="font-semibold text-white">Session</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          You are currently signed in. Sign out to end your session on this device.
        </p>
        <Link
          href="/api/auth/signout"
          className="btn-outline text-sm px-5 py-2 inline-flex items-center gap-2"
        >
          Sign Out
        </Link>
      </Card>
    </div>
  );
}
