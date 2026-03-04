// DWELLZER — /real-estate/list is no longer the listing form.
// Listing creation moved to /dashboard/listings/new (auth required).
import { redirect } from "next/navigation";
export default function RedirectListingPage() {
  redirect("/dashboard/listings/new");
}
