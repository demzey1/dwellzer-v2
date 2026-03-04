// DWELLZER — Admin: New Announcement Form
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toaster";

export function AnnouncementForm() {
  const [title,     setTitle]     = useState("");
  const [body,      setBody]      = useState("");
  const [target,    setTarget]    = useState<"ALL" | "USERS" | "ADMINS">("ALL");
  const [expiresAt, setExpiresAt] = useState("");
  const [loading,   setLoading]   = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  async function handleSubmit() {
    if (!title.trim() || !body.trim()) {
      toast("Title and body are required", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/announcements", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          title,
          body,
          target,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast("Announcement broadcast successfully!", "success");
      setTitle("");
      setBody("");
      setTarget("ALL");
      setExpiresAt("");
      router.refresh();
    } catch (err: any) {
      toast(err.message ?? "Failed to broadcast", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Input
        label="Title"
        placeholder="Important platform update..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <div>
        <label className="text-sm font-medium text-white block mb-1.5">Message</label>
        <textarea
          rows={4}
          className="dwelzer-input w-full resize-none"
          placeholder="Write your announcement to users..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-white block mb-1.5">Target audience</label>
          <select
            className="dwelzer-input w-full"
            value={target}
            onChange={(e) => setTarget(e.target.value as any)}
          >
            <option value="ALL">All users</option>
            <option value="USERS">Regular users only</option>
            <option value="ADMINS">Admins only</option>
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-white block mb-1.5">
            Expires at <span className="text-muted-foreground">(optional)</span>
          </label>
          <input
            type="datetime-local"
            className="dwelzer-input w-full"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button loading={loading} onClick={handleSubmit}>
          Broadcast Announcement
        </Button>
      </div>
    </div>
  );
}
