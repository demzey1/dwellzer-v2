// DWELLZER — Open a New Dispute (server shell + client form)
// Pre-fetches user's paid orders and linked listings to populate dropdowns.
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OpenDisputeForm } from "@/components/dashboard/OpenDisputeForm";

export const metadata = { title: "Open a Dispute — Dwellzer" };

export default async function NewDisputePage() {
  const session = await auth();
  const userId  = session!.user.id;

  // Fetch paid orders and listings this user is party to — used in form dropdowns
  const [paidOrders, relatedListings] = await Promise.all([
    prisma.order.findMany({
      where:   { buyerId: userId, status: "PAID" },
      select:  {
        id:        true,
        createdAt: true,
        amount:    true,
        currency:  true,
        listing:   { select: { id: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      take:    20,
    }),
    prisma.realEstateListing.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { soldToUserId: userId },
        ],
        status: { in: ["LISTED", "SOLD", "DELISTED"] },
      },
      select: { id: true, title: true, status: true },
      orderBy: { createdAt: "desc" },
      take:    20,
    }),
  ]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Open a Dispute</h1>
        <p className="text-muted-foreground">
          Describe the issue clearly. Our team will review and respond as soon as possible.
        </p>
      </div>
      <OpenDisputeForm
        paidOrders={paidOrders.map((o) => ({
          id:      o.id,
          label:   `${o.listing.title} — ${o.currency} ${Number(o.amount).toLocaleString()}`,
        }))}
        relatedListings={relatedListings.map((l) => ({
          id:    l.id,
          label: `${l.title} (${l.status})`,
        }))}
      />
    </div>
  );
}
