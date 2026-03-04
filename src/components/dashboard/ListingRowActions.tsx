// DWELLZER — Dashboard: Listing Row Actions (client)
// Owner can: edit (DRAFT/REJECTED), withdraw (PENDING_APPROVAL)
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";
import { Pencil, X } from "lucide-react";
import Link from "next/link";
import type { ListingStatus } from "@prisma/client";

interface Props {
  listingId: string;
  status:    ListingStatus;
}

export function ListingRowActions({ listingId, status }: Props) {
  const [loading, setLoading] = useState(false);
  const router  = useRouter();
  const { toast } = useToast();

  // Owner can withdraw a PENDING_APPROVAL listing (sets it back to DRAFT)
  async function handleWithdraw() {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/real-estate/${listingId}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ status: "DRAFT" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast("Listing withdrawn — saved as draft", "info");
      router.refresh();
    } catch (err: any) {
      toast(err.message ?? "Failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {/* Edit — only when draft or rejected */}
      {(status === "DRAFT" || status === "REJECTED") && (
        <Link href={`/dashboard/listings/${listingId}/edit`}>
          <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-white">
            <Pencil className="h-4 w-4 mr-1" />
            Edit
          </Button>
        </Link>
      )}

      {/* Withdraw — only when pending */}
      {status === "PENDING_APPROVAL" && (
        <Button
          size="sm"
          variant="ghost"
          loading={loading}
          onClick={handleWithdraw}
          className="text-yellow-400 hover:text-yellow-300"
        >
          <X className="h-4 w-4 mr-1" />
          Withdraw
        </Button>
      )}
    </div>
  );
}
