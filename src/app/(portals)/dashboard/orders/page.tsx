// DWELLZER — Dashboard: My Orders (real-estate purchases via Paystack)
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { ShoppingBag, MapPin, CheckCircle } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "My Orders — Dwellzer" };

export default async function DashboardOrdersPage() {
  const session = await auth();
  const userId  = session!.user.id;

  const orders = await prisma.order.findMany({
    where:   { buyerId: userId },
    orderBy: { createdAt: "desc" },
    include: {
      listing: {
        select: {
          id:       true,
          title:    true,
          city:     true,
          country:  true,
          images:   true,
          type:     true,
          currency: true,
        },
      },
    },
  });

  const counts = {
    total:  orders.length,
    paid:   orders.filter((o) => o.status === "PAID").length,
    pending:orders.filter((o) => o.status === "PENDING").length,
    failed: orders.filter((o) => o.status === "FAILED").length,
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">My Orders</h1>
        <p className="text-muted-foreground">
          {counts.total} total · {counts.paid} paid · {counts.pending} pending
          {counts.failed > 0 && ` · ${counts.failed} failed`}
        </p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders yet"
          description="When you purchase a property, your orders will appear here."
          action={
            <Link href="/real-estate" className="btn-gold text-sm px-6 py-2.5">
              Browse Properties
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="dwelzer-card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Listing thumbnail + info */}
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="h-16 w-16 rounded-lg overflow-hidden bg-navy-800 shrink-0">
                    {order.listing.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={order.listing.images[0]}
                        alt={order.listing.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <MapPin className="h-6 w-6 text-gold/30" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/real-estate/${order.listing.id}`}
                      className="font-semibold text-white text-sm hover:text-gold transition-colors line-clamp-1"
                    >
                      {order.listing.title}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {order.listing.city}, {order.listing.country}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Ordered {formatDate(order.createdAt)}
                      {order.paidAt && ` · Paid ${formatDate(order.paidAt)}`}
                    </p>
                    {order.paystackRef && (
                      <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                        Ref: {order.paystackRef}
                      </p>
                    )}
                  </div>
                </div>

                {/* Price + status */}
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="text-base font-bold gold-text">
                      {formatCurrency(order.amount.toString(), order.currency)}
                    </p>
                    {order.status === "PAID" && (
                      <p className="text-xs text-green-400 flex items-center gap-1 mt-0.5 justify-end">
                        <CheckCircle className="h-3 w-3" /> Paid
                      </p>
                    )}
                  </div>
                  <Badge status={order.status} />
                </div>
              </div>

              {/* PENDING — show link to complete payment */}
              {order.status === "PENDING" && order.paystackRef && (
                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">Payment not yet completed</p>
                  <Link
                    href={`/payment/callback?ref=${order.paystackRef}`}
                    className="text-xs text-gold hover:underline"
                  >
                    Check status →
                  </Link>
                </div>
              )}

              {/* PAID — link to escrow */}
              {order.status === "PAID" && (
                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">Transaction in escrow</p>
                  <Link href="/dashboard/escrow" className="text-xs text-gold hover:underline">
                    View escrow →
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
