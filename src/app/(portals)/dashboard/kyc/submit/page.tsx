// DWELLZER — KYC Submit Page (server shell)
// Guards: must be authenticated + kycStatus must allow submission.
// Pre-fills name from session. Passes isResubmission flag to form.
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { KycSubmitForm } from "@/components/dashboard/KycSubmitForm";
import type { KycStatus } from "@prisma/client";

export const metadata = { title: "Identity Verification — Dwellzer" };

const SUBMITTABLE: KycStatus[] = ["NOT_SUBMITTED", "REJECTED", "NEEDS_MORE_INFO"];

export default async function KycSubmitPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const kycStatus = (session.user as any).kycStatus as KycStatus;

  // Guard — if not submittable, send back to KYC status page
  if (!SUBMITTABLE.includes(kycStatus)) {
    redirect("/dashboard/kyc");
  }

  const fullName = session.user.name ?? "";
  const parts    = fullName.trim().split(" ");
  // Best-effort name split: last word = last name, rest = first name
  const firstName = parts.length > 1 ? parts.slice(0, -1).join(" ") : parts[0] ?? "";
  const lastName  = parts.length > 1 ? parts[parts.length - 1]       : "";

  const isResubmission = kycStatus === "REJECTED" || kycStatus === "NEEDS_MORE_INFO";

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">
          {isResubmission ? "Resubmit Verification" : "Identity Verification"}
        </h1>
        <p className="text-muted-foreground">
          {isResubmission
            ? "Your previous submission needs attention. Please resubmit with the correct documents."
            : "Verify your identity to unlock listing, selling, and escrow transactions."}
        </p>
      </div>

      <KycSubmitForm
        defaultFirstName={firstName}
        defaultLastName={lastName}
        isResubmission={isResubmission}
      />
    </div>
  );
}
