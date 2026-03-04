// DWELLZER — Payment Status Poller (client component)
// Polls GET /api/v1/orders/[id] every 2s until status is PAID or FAILED.
// Max 10 attempts (20 seconds) — then shows manual refresh prompt.
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import Link from "next/link";

interface Props {
  orderId:   string;
  listingId: string;
}

type PollerState = "polling" | "paid" | "failed" | "timeout";

export function PaymentStatusPoller({ orderId, listingId }: Props) {
  const [state, setState] = useState<PollerState>("polling");
  const [attempts, setAttempts] = useState(0);
  const router = useRouter();
  const MAX_ATTEMPTS = 10;

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      if (cancelled || attempts >= MAX_ATTEMPTS) {
        if (!cancelled) setState("timeout");
        return;
      }

      try {
        const res  = await fetch(`/api/v1/orders/${orderId}`);
        const json = await res.json();

        if (!res.ok || !json.success) return scheduleNext();

        const status = json.data?.status;

        if (status === "PAID") {
          if (!cancelled) {
            setState("paid");
            // Reload the server component to show success UI
            setTimeout(() => router.refresh(), 500);
          }
        } else if (status === "FAILED") {
          if (!cancelled) setState("failed");
        } else {
          scheduleNext();
        }
      } catch {
        scheduleNext();
      }
    }

    function scheduleNext() {
      if (!cancelled) {
        setTimeout(() => {
          if (!cancelled) setAttempts((a) => a + 1);
        }, 2000);
      }
    }

    poll();

    return () => { cancelled = true; };
  }, [attempts, orderId, router]);

  if (state === "polling") {
    return (
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 text-gold animate-spin" />
        <p className="text-sm text-muted-foreground">
          Checking payment status… ({attempts + 1}/{MAX_ATTEMPTS})
        </p>
      </div>
    );
  }

  if (state === "paid") {
    return (
      <div className="flex flex-col items-center gap-4">
        <CheckCircle className="h-8 w-8 text-green-400" />
        <p className="text-sm text-green-400">Payment confirmed! Redirecting…</p>
      </div>
    );
  }

  if (state === "failed") {
    return (
      <div className="flex flex-col items-center gap-4">
        <XCircle className="h-8 w-8 text-red-400" />
        <p className="text-sm text-red-400">Payment failed</p>
        <div className="flex gap-3">
          <Link href={`/real-estate/${listingId}`}>
            <Button size="sm">Try Again</Button>
          </Link>
          <Link href="/dashboard/orders">
            <Button size="sm" variant="ghost">My Orders</Button>
          </Link>
        </div>
      </div>
    );
  }

  // timeout
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Taking longer than expected. Your payment may still be processing.
      </p>
      <div className="flex gap-3">
        <Button size="sm" onClick={() => { setState("polling"); setAttempts(0); }}>
          Check Again
        </Button>
        <Link href="/dashboard/orders">
          <Button size="sm" variant="ghost">My Orders</Button>
        </Link>
      </div>
    </div>
  );
}
