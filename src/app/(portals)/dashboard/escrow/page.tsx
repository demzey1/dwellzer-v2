import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { CreditCard } from "lucide-react";

export const metadata = { title: "Escrow Transactions" };

const ESCROW_STEPS = ["PENDING", "FUNDED", "HELD", "RELEASED"];

function EscrowStepper({ status }: { status: string }) {
  const idx = ESCROW_STEPS.indexOf(status);
  return (
    <div className="flex items-center gap-1 mt-3">
      {ESCROW_STEPS.map((s, i) => (
        <div key={s} className="flex items-center gap-1">
          <div className={`h-2 w-2 rounded-full transition-colors ${
            i <= idx ? "bg-gold" : "bg-navy-700"
          }`} />
          {i < ESCROW_STEPS.length - 1 && <div className={`h-px w-4 ${i < idx ? "bg-gold" : "bg-navy-700"}`} />}
        </div>
      ))}
      <span className="text-xs text-muted-foreground ml-2">{status}</span>
    </div>
  );
}

export default async function DashboardEscrowPage() {
  const session = await auth();
  const userId = session!.user.id;

  const escrows = await prisma.escrowTransaction.findMany({
    where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
    include: {
      buyer: { select: { name: true, email: true } },
      seller: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Escrow Transactions</h1>
        <p className="text-muted-foreground">{escrows.length} transactions · All protected by DWELLZER Escrow</p>
      </div>

      {escrows.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No escrow transactions"
          description="When you make purchases, escrow transactions appear here for your protection."
        />
      ) : (
        <div className="space-y-4">
          {escrows.map((e) => {
            const isBuyer = e.buyerId === userId;
            return (
              <div key={e.id} className="dwelzer-card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {isBuyer ? `Buying from ${(e as any).seller.name}` : `Selling to ${(e as any).buyer.name}`}
                    </p>
                    <p className="text-2xl font-bold gold-text mt-1">{formatCurrency(e.amount.toString(), e.currency)}</p>
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(e.createdAt)}</p>
                    <EscrowStepper status={e.status} />
                  </div>
                  <Badge status={e.status} />
                </div>
                {e.disputeReason && (
                  <div className="mt-3 p-3 rounded-lg bg-red-900/20 border border-red-700/40 text-sm text-red-300">
                    Dispute: {e.disputeReason}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
