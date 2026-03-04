import { cn } from "@/lib/utils";
import type { UserTier, BookingStatus, EscrowStatus, AuctionStatus, ListingStatus } from "@prisma/client";

type BadgeStatus = UserTier | BookingStatus | EscrowStatus | AuctionStatus | ListingStatus | string;

export function Badge({ status, className }: { status: BadgeStatus; className?: string }) {
  return (
    <span className={cn("portal-tag status-" + status, className)}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function TierBadge({ tier }: { tier: UserTier }) {
  return <span className={cn("tier-badge", "tier-" + tier)}>{tier}</span>;
}
