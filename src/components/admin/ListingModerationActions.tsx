// DWELLZER — Admin: Full Listing Moderation Actions (client component)
// approve | reject | delist | relist | remove
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { CheckCircle, XCircle, EyeOff, Eye, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/Toaster";
import type { ListingStatus } from "@prisma/client";

interface Props {
  listingId: string;
  currentStatus: ListingStatus;
}

type Action = "approve" | "reject" | "delist" | "relist" | "remove";

export function ListingModerationActions({ listingId, currentStatus }: Props) {
  const [loading, setLoading]  = useState<Action | null>(null);
  const [modal, setModal]      = useState<"reject" | "remove" | null>(null);
  const [reason, setReason]    = useState("");
  const router = useRouter();
  const { toast } = useToast();

  async function moderate(action: Action, reasonText?: string) {
    setLoading(action);
    try {
      const res = await fetch(`/api/admin/listings/${listingId}/moderate`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ action, reason: reasonText }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast(json.message, "success");
      setModal(null);
      setReason("");
      router.refresh();
    } catch (err: any) {
      toast(err.message ?? "Action failed", "error");
    } finally {
      setLoading(null);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        {/* Approve — only for PENDING_APPROVAL or DELISTED */}
        {(currentStatus === "PENDING_APPROVAL" || currentStatus === "DELISTED") && (
          <Button size="sm" loading={loading === "approve"} onClick={() => moderate("approve")}>
            <CheckCircle className="h-4 w-4 mr-1" />
            {currentStatus === "DELISTED" ? "Relist" : "Approve"}
          </Button>
        )}

        {/* Reject — only for PENDING_APPROVAL */}
        {currentStatus === "PENDING_APPROVAL" && (
          <Button
            size="sm" variant="ghost"
            onClick={() => setModal("reject")}
            className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
          >
            <XCircle className="h-4 w-4 mr-1" />
            Reject
          </Button>
        )}

        {/* Delist — only for LISTED */}
        {currentStatus === "LISTED" && (
          <Button
            size="sm" variant="ghost"
            loading={loading === "delist"}
            onClick={() => moderate("delist")}
            className="text-yellow-400 hover:text-yellow-300 hover:bg-yellow-900/20"
          >
            <EyeOff className="h-4 w-4 mr-1" />
            Delist
          </Button>
        )}

        {/* Remove — any non-SOLD status */}
        {currentStatus !== "SOLD" && currentStatus !== "REMOVED" && (
          <Button
            size="sm" variant="ghost"
            onClick={() => setModal("remove")}
            className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Remove
          </Button>
        )}
      </div>

      {/* Reject modal */}
      <Modal
        open={modal === "reject"}
        onClose={() => { setModal(null); setReason(""); }}
        title="Reject Listing"
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">Rejection reason</label>
            <textarea
              rows={3}
              className="dwelzer-input w-full resize-none"
              placeholder="Explain why this listing was rejected..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setModal(null); setReason(""); }}>Cancel</Button>
            <Button
              variant="destructive"
              loading={loading === "reject"}
              onClick={() => moderate("reject", reason)}
              disabled={!reason.trim()}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Modal>

      {/* Remove modal */}
      <Modal
        open={modal === "remove"}
        onClose={() => { setModal(null); setReason(""); }}
        title="Remove Listing"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            This will permanently remove the listing from the platform. This action cannot be undone.
          </p>
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">Reason for removal</label>
            <textarea
              rows={3}
              className="dwelzer-input w-full resize-none"
              placeholder="State the reason for removal..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setModal(null); setReason(""); }}>Cancel</Button>
            <Button
              variant="destructive"
              loading={loading === "remove"}
              onClick={() => moderate("remove", reason)}
              disabled={!reason.trim()}
            >
              Remove Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
