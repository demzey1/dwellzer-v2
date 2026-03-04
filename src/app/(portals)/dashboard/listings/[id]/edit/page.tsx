// DWELLZER — Edit Listing (owner only, DRAFT or REJECTED)
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { EditListingForm } from "@/components/dashboard/EditListingForm";

export const metadata = { title: "Edit Listing — Dwellzer" };

export default async function EditListingPage({ params }: { params: { id: string } }) {
  const session = await auth();
  const userId  = session!.user.id;

  const listing = await prisma.realEstateListing.findUnique({
    where: { id: params.id },
  });

  if (!listing)                       notFound();
  if (listing.ownerId !== userId)     redirect("/dashboard/listings");
  // Only editable when in DRAFT or REJECTED state
  if (listing.status !== "DRAFT" && listing.status !== "REJECTED") {
    redirect("/dashboard/listings");
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Edit Listing</h1>
        <p className="text-muted-foreground">
          {listing.status === "REJECTED"
            ? "Correct the issues and resubmit for approval."
            : "Update your draft listing."}
        </p>
      </div>
      <EditListingForm listing={listing as any} />
    </div>
  );
}
