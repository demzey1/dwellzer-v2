// DWELLZER — KYC Return Handler (client component)
// Rendered only when the user returns from Veriff (?verified=1).
// Calls session.update() which triggers the Auth.js `jwt` callback with
// trigger="update", causing it to re-read kycStatus from the DB.
// This ensures the JWT token reflects the new PENDING status so guards
// like the dashboard overview KYC alert update immediately.
"use client";
import { useEffect } from "react";
import { useSession } from "next-auth/react";

export function KycReturnHandler() {
  const { update } = useSession();

  useEffect(() => {
    // Trigger JWT refresh — auth.ts jwt callback handles trigger="update"
    // by querying the DB for fresh role/tier/kycStatus
    update();
  }, [update]);

  // Renders nothing — purely a side-effect component
  return null;
}
