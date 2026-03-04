// DWELLZER — NextAuth type augmentation
// Adds role, tier, kycStatus to Session and JWT

import type { UserRole, UserTier, KycStatus } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: UserRole;
      tier: UserTier;
      kycStatus: KycStatus;
    };
  }

  interface User {
    role?: UserRole;
    tier?: UserTier;
    kycStatus?: KycStatus;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: UserRole;
    tier?: UserTier;
    kycStatus?: KycStatus;
  }
}
