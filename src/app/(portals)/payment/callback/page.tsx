// DWELLZER — Payment Callback Page
// Paystack redirects here after checkout: /payment/callback?ref=DWZ-xxx
// Strategy:
//   - Server component reads ?ref from URL
//   - Looks up Order by paystackRef
//   - Shows appropriate state (paid / failed / pending + polling)
// 
// The webhook is the source of truth — this page only READS the order status.
// If the order is still PENDING (webhook hasn't fired yet), the client component
// polls every 2 seconds for up to 20 seconds.

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PaymentStatusPoller } from "@/components/payment/PaymentStatusPoller";
import { CheckCircle, XCircle, Clock } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Payment Status — Dwellzer" };

export default async function PaymentCallbackPage({
  searchParams,
}: {
  searchParams: { ref?: string };
}) {
  const session = await auth();
  if (!session) redirect("/login");

  const { ref } = searchParams;
  if (!ref) redirect("/dashboard/overview");

  const order = await prisma.order.findUnique({
    where:   { paystackRef: ref },
    include: {
      listing: {
        select: { id: true, title: true, city: true, country: true, images: true },
      },
    },
  });

  // Unknown reference
  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center dwelzer-card p-10">
          <XCircle className="h-14 w-14 text-red-400 mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-white mb-2">Order Not Found</h1>
          <p className="text-muted-foreground mb-6">We couldn&apos;t find a payment record for this reference.</p>
          <Link href="/dashboard/orders" className="btn-gold px-6 py-2.5 text-sm">My Orders</Link>
        </div>
      </div>
    );
  }

  // Buyer must match — protect against someone using another user's ref
  if (order.buyerId !== session.user.id) redirect("/dashboard/overview");

  // ── PAID ──────────────────────────────────────────────────────────────────
  if (order.status === "PAID") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full dwelzer-card p-10 text-center">
          <div className="h-16 w-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-9 w-9 text-green-400" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white mb-2">Payment Confirmed!</h1>
          <p className="text-muted-foreground mb-6">
            Your purchase of <strong className="text-white">{order.listing.title}</strong> is confirmed.
            The transaction is now in escrow — funds will be released to the seller once you confirm receipt.
          </p>
          <div className="space-y-3">
            <Link href="/dashboard/escrow" className="btn-gold w-full py-2.5 text-sm block text-center">
              View Escrow Transaction
            </Link>
            <Link href="/dashboard/orders" className="btn-outline w-full py-2.5 text-sm block text-center">
              My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── FAILED ────────────────────────────────────────────────────────────────
  if (order.status === "FAILED") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full dwelzer-card p-10 text-center">
          <div className="h-16 w-16 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center mx-auto mb-6">
            <XCircle className="h-9 w-9 text-red-400" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white mb-2">Payment Failed</h1>
          <p className="text-muted-foreground mb-6">
            Your payment for <strong className="text-white">{order.listing.title}</strong> did not go through.
            No charge was made.
          </p>
          <div className="space-y-3">
            <Link
              href={`/real-estate/${order.listing.id}`}
              className="btn-gold w-full py-2.5 text-sm block text-center"
            >
              Try Again
            </Link>
            <Link href="/dashboard/orders" className="btn-outline w-full py-2.5 text-sm block text-center">
              My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── PENDING — webhook may not have arrived yet ─────────────────────────
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="max-w-md w-full dwelzer-card p-10 text-center">
        <div className="h-16 w-16 rounded-full bg-yellow-500/20 border border-yellow-500/30 flex items-center justify-center mx-auto mb-6">
          <Clock className="h-9 w-9 text-yellow-400 animate-pulse" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white mb-2">Confirming Payment…</h1>
        <p className="text-muted-foreground mb-6">
          We&apos;re verifying your payment for <strong className="text-white">{order.listing.title}</strong>.
          This usually takes a few seconds.
        </p>
        {/* Client component that polls /api/v1/orders/[id] until status resolves */}
        <PaymentStatusPoller orderId={order.id} listingId={order.listing.id} />
      </div>
    </div>
  );
}
