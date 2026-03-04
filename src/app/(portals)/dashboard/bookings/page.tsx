import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui";
import { CalendarDays } from "lucide-react";

export const metadata = { title: "My Bookings" };

export default async function DashboardBookingsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const bookings = await prisma.booking.findMany({
    where: { guestId: userId },
    include: {
      hotel: { select: { name: true, city: true } },
      shortlet: { select: { title: true, city: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">My Bookings</h1>
        <p className="text-muted-foreground">{bookings.length} bookings</p>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings yet"
          description="Book a hotel or shortlet to see your reservations here."
        />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const name = b.hotel?.name ?? b.shortlet?.title ?? "Booking";
            const location = b.hotel?.city ?? b.shortlet?.city ?? "";
            return (
              <div key={b.id} className="dwelzer-card p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-semibold text-white text-sm truncate">{name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {location && `${location} · `}
                    {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-sm font-bold gold-text">{formatCurrency(b.totalAmount.toString(), b.currency)}</span>
                  <Badge status={b.status} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
