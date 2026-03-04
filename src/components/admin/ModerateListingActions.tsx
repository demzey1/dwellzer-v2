// DWELLZER — Admin: Moderate Listing Actions (client component)
// Calls /api/admin/listings/[id]/moderate (Step 3 route)
// For now wires to existing route — Step 3 will replace the route
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { CheckCircle, XCircle } from "lucide-react";

interface Props {
  listingId: string;
  moderatorId: string;
}

export function ModerateListingActions({ listingId }: Props) {
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();

  const moderate = async (action: "approve" | "reject") => {
    setLoading(action);
    try {
      const res = await fetch(`/api/admin/listings/${listingId}/moderate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex gap-2 shrink-0">
      <Button
        size="sm"
        variant="ghost"
        loading={loading === "reject"}
        onClick={() => moderate("reject")}
        className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
      >
        <XCircle className="h-4 w-4 mr-1" />
        Reject
      </Button>
      <Button
        size="sm"
        loading={loading === "approve"}
        onClick={() => moderate("approve")}
      >
        <CheckCircle className="h-4 w-4 mr-1" />
        Approve
      </Button>
    </div>
  );
}
