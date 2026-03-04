// DWELLZER — Admin: Bulk Remove Demo Listings Button
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/Toaster";

interface Props {
  demoCount: number;
}

export function BulkRemoveDemoButton({ demoCount }: Props) {
  const [open, setOpen]       = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function handleBulkRemove() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/listings/bulk-remove-demo", {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast(json.message, "success");
      setOpen(false);
      router.refresh();
    } catch (err: any) {
      toast(err.message ?? "Bulk remove failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        variant="destructive"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="h-4 w-4 mr-1" />
        Remove All Demo ({demoCount})
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Bulk Remove Demo Listings"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            This will permanently remove all <strong className="text-white">{demoCount} demo listing(s)</strong> from the platform.
            Sold demo listings will not be affected.
          </p>
          <div className="dwelzer-card bg-red-900/10 border-red-700/40 p-3 text-xs text-red-300">
            ⚠ This action cannot be undone.
          </div>
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              loading={loading}
              onClick={handleBulkRemove}
            >
              Remove All Demo Listings
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
