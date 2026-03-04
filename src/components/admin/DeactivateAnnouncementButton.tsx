// DWELLZER — Admin: Deactivate Announcement Button
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";
import { EyeOff } from "lucide-react";

export function DeactivateAnnouncementButton({ announcementId }: { announcementId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function handleDeactivate() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/announcements/${announcementId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast("Announcement deactivated", "info");
      router.refresh();
    } catch (err: any) {
      toast(err.message ?? "Failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      loading={loading}
      onClick={handleDeactivate}
      className="text-muted-foreground hover:text-white shrink-0"
    >
      <EyeOff className="h-4 w-4 mr-1" />
      Deactivate
    </Button>
  );
}
