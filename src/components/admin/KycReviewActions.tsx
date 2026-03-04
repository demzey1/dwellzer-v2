// DWELLZER — Admin: KYC Review Actions (client component)
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { CheckCircle, XCircle, Info } from "lucide-react";
import { useToast } from "@/components/ui/Toaster";

interface Props {
  kycId: string;
  userName: string;
}

export function KycReviewActions({ kycId, userName }: Props) {
  const [loading, setLoading] = useState<string | null>(null);
  const [modal, setModal] = useState<"reject" | "needs_more_info" | null>(null);
  const [reason, setReason]     = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const router = useRouter();
  const { toast } = useToast();

  async function submit(action: "approve" | "reject" | "needs_more_info") {
    setLoading(action);
    try {
      const res = await fetch(`/api/admin/kyc/${kycId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason:     action === "reject"          ? reason     : undefined,
          adminNotes: action === "needs_more_info" ? adminNotes : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast(json.message, "success");
      setModal(null);
      setReason("");
      setAdminNotes("");
      router.refresh();
    } catch (err: any) {
      toast(err.message ?? "Action failed", "error");
    } finally {
      setLoading(null);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setModal("needs_more_info")}
          className="text-orange-400 hover:text-orange-300 hover:bg-orange-900/20"
        >
          <Info className="h-4 w-4 mr-1" />
          More Info
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setModal("reject")}
          className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
        >
          <XCircle className="h-4 w-4 mr-1" />
          Reject
        </Button>
        <Button
          size="sm"
          loading={loading === "approve"}
          onClick={() => submit("approve")}
        >
          <CheckCircle className="h-4 w-4 mr-1" />
          Approve
        </Button>
      </div>

      {/* Reject modal */}
      <Modal
        open={modal === "reject"}
        onClose={() => { setModal(null); setReason(""); }}
        title={`Reject KYC — ${userName}`}
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">Rejection reason</label>
            <textarea
              rows={3}
              className="dwelzer-input w-full resize-none"
              placeholder="Explain why the submission was rejected..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setModal(null); setReason(""); }}>Cancel</Button>
            <Button
              variant="destructive"
              loading={loading === "reject"}
              onClick={() => submit("reject")}
              disabled={!reason.trim()}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Modal>

      {/* Needs more info modal */}
      <Modal
        open={modal === "needs_more_info"}
        onClose={() => { setModal(null); setAdminNotes(""); }}
        title={`Request More Info — ${userName}`}
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">What's needed?</label>
            <textarea
              rows={3}
              className="dwelzer-input w-full resize-none"
              placeholder="Describe what additional information or documents are required..."
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => { setModal(null); setAdminNotes(""); }}>Cancel</Button>
            <Button
              loading={loading === "needs_more_info"}
              onClick={() => submit("needs_more_info")}
              disabled={!adminNotes.trim()}
            >
              Send Request
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
