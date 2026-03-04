// DWELLZER — Admin: Dispute Respond Form (client component)
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";
import type { DisputeStatus } from "@prisma/client";

interface Props {
  disputeId:     string;
  currentStatus: DisputeStatus;
}

export function DisputeRespondForm({ disputeId, currentStatus }: Props) {
  const [content,    setContent]    = useState("");
  const [resolution, setResolution] = useState("");
  const [status,     setStatus]     = useState<"IN_REVIEW" | "RESOLVED" | "REJECTED" | "">("IN_REVIEW");
  const [loading,    setLoading]    = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function handleSubmit() {
    if (!content.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/disputes/${disputeId}/respond`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          content,
          status:     status || undefined,
          resolution: (status === "RESOLVED" || status === "REJECTED") ? resolution : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast("Response sent", "success");
      setContent("");
      setResolution("");
      router.refresh();
    } catch (err: any) {
      toast(err.message ?? "Failed to send response", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border-t border-border pt-4 space-y-3">
      <p className="text-xs font-medium text-muted-foreground">Respond as Admin</p>

      <textarea
        rows={3}
        className="dwelzer-input w-full resize-none text-sm"
        placeholder="Write your response to the user..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="flex-1">
          <label className="text-xs text-muted-foreground block mb-1">Update status</label>
          <select
            className="dwelzer-input w-full text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
          >
            <option value="IN_REVIEW">Mark as In Review</option>
            <option value="RESOLVED">Mark as Resolved</option>
            <option value="REJECTED">Mark as Rejected</option>
            <option value="">No status change</option>
          </select>
        </div>

        {(status === "RESOLVED" || status === "REJECTED") && (
          <div className="flex-1">
            <label className="text-xs text-muted-foreground block mb-1">Resolution notes</label>
            <input
              type="text"
              className="dwelzer-input w-full text-sm"
              placeholder="Brief resolution summary..."
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
            />
          </div>
        )}

        <Button
          size="sm"
          loading={loading}
          onClick={handleSubmit}
          disabled={!content.trim()}
          className="self-end"
        >
          Send Response
        </Button>
      </div>
    </div>
  );
}
