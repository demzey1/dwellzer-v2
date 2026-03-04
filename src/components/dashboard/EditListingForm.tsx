// DWELLZER — Edit Listing Form (client)
"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toaster";
import { MapPin } from "lucide-react";
import type { UpdateListingInput } from "@/lib/validations/real-estate";

const AMENITIES = [
  "Pool", "Gym", "Generator", "24/7 Security", "Parking",
  "Smart Home", "Garden", "BQ", "Concierge", "Fiber Internet",
  "Elevator", "CCTV", "Water Treatment", "Inverter",
];

interface Props {
  listing: {
    id:                string;
    title:             string;
    description:       string;
    type:              "BUY" | "RENT";
    propertyType:      string;
    price:             string;
    currency:          string;
    address:           string;
    city:              string;
    state:             string;
    country:           string;
    bedrooms:          number | null;
    bathrooms:         number | null;
    areaSqm:           string | null;
    isFurnished:       boolean;
    amenities:         string[];
    locationLat:       string | null;
    locationLng:       string | null;
    locationLabel:     string | null;
    locationPrecision: "APPROXIMATE" | "EXACT";
    rejectionReason:   string | null;
  };
}

export function EditListingForm({ listing }: Props) {
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(listing.amenities);
  const [loading, setLoading] = useState(false);
  const router  = useRouter();
  const { toast } = useToast();

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<UpdateListingInput>({
    defaultValues: {
      title:             listing.title,
      description:       listing.description,
      price:             parseFloat(listing.price),
      currency:          listing.currency,
      address:           listing.address,
      city:              listing.city,
      state:             listing.state,
      country:           listing.country,
      bedrooms:          listing.bedrooms ?? undefined,
      bathrooms:         listing.bathrooms ?? undefined,
      areaSqm:           listing.areaSqm ? parseFloat(listing.areaSqm) : undefined,
      isFurnished:       listing.isFurnished,
      locationLat:       listing.locationLat ? parseFloat(listing.locationLat) : undefined,
      locationLng:       listing.locationLng ? parseFloat(listing.locationLng) : undefined,
      locationLabel:     listing.locationLabel ?? undefined,
      locationPrecision: listing.locationPrecision,
    },
  });

  const toggleAmenity = (a: string) => {
    const next = selectedAmenities.includes(a)
      ? selectedAmenities.filter((x) => x !== a)
      : [...selectedAmenities, a];
    setSelectedAmenities(next);
    setValue("amenities", next);
  };

  const watchedPrecision = watch("locationPrecision");

  const onSubmit = async (data: UpdateListingInput) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/real-estate/${listing.id}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ ...data, amenities: selectedAmenities }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast("Listing resubmitted for approval!", "success");
      router.push("/dashboard/listings");
    } catch (err: any) {
      toast(err.message ?? "Failed to update", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {listing.rejectionReason && (
        <div className="dwelzer-card bg-red-900/10 border-red-700/40 p-4 mb-6">
          <p className="text-sm text-red-400 font-medium">Rejection reason</p>
          <p className="text-sm text-muted-foreground mt-1">{listing.rejectionReason}</p>
        </div>
      )}

      <div className="dwelzer-card p-6 space-y-5">
        <h2 className="font-semibold text-white">Property Details</h2>

        <Input
          label="Title"
          {...register("title", { required: "Title is required", minLength: { value: 10, message: "At least 10 characters" } })}
          error={errors.title?.message}
        />

        <div>
          <label className="text-sm font-medium text-white block mb-1.5">Description</label>
          <textarea
            rows={4}
            className="dwelzer-input w-full resize-none"
            {...register("description", {
              required: "Description is required",
              minLength: { value: 50, message: "At least 50 characters" },
            })}
          />
          {errors.description && <p className="text-destructive text-xs mt-1">{errors.description.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Bedrooms"  type="number" min={0} {...register("bedrooms",  { valueAsNumber: true })} />
          <Input label="Bathrooms" type="number" min={0} {...register("bathrooms", { valueAsNumber: true })} />
        </div>
        <Input label="Area (m²)" type="number" min={0} {...register("areaSqm", { valueAsNumber: true })} />

        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" {...register("isFurnished")} className="h-4 w-4 accent-gold" />
          <span className="text-sm text-white">Property is furnished</span>
        </label>

        <div>
          <p className="text-sm font-medium text-white mb-3">Amenities</p>
          <div className="flex flex-wrap gap-2">
            {AMENITIES.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => toggleAmenity(a)}
                className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                  selectedAmenities.includes(a)
                    ? "border-gold bg-gold/10 text-gold"
                    : "border-border text-muted-foreground hover:border-gold/40"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <h2 className="font-semibold text-white pt-2">Location</h2>

        <Input label="Street Address" {...register("address", { required: "Address is required" })} error={errors.address?.message} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="City"    {...register("city",    { required: true })} error={errors.city?.message} />
          <Input label="State"   {...register("state",   { required: true })} error={errors.state?.message} />
        </div>
        <Input label="Country"  {...register("country", { required: true })} error={errors.country?.message} />

        {/* Map pin */}
        <div className="border border-border rounded-xl p-4 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-gold" />
            <p className="text-sm font-medium text-white">Map Pin <span className="text-muted-foreground font-normal">(optional)</span></p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Latitude"  type="number" step="0.0000001" {...register("locationLat",  { valueAsNumber: true })} />
            <Input label="Longitude" type="number" step="0.0000001" {...register("locationLng",  { valueAsNumber: true })} />
          </div>
          <Input label="Location Label" placeholder="Lekki Phase 1, Lagos" {...register("locationLabel")} />
          <div className="flex gap-3">
            {(["APPROXIMATE", "EXACT"] as const).map((p) => (
              <label key={p} className={`flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer text-sm transition-colors ${
                watchedPrecision === p
                  ? "border-gold bg-gold/10 text-gold"
                  : "border-border text-muted-foreground hover:border-gold/40"
              }`}>
                <input type="radio" value={p} {...register("locationPrecision")} className="sr-only" />
                {p === "APPROXIMATE" ? "Approximate" : "Exact"}
              </label>
            ))}
          </div>
        </div>

        <h2 className="font-semibold text-white pt-2">Pricing</h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2">
            <Input
              label="Price"
              type="number"
              min={0}
              {...register("price", { required: "Price is required", valueAsNumber: true, min: { value: 1, message: "Must be positive" } })}
              error={errors.price?.message}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-white block mb-1.5">Currency</label>
            <select className="dwelzer-input w-full" {...register("currency")}>
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-between mt-6">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          Save &amp; Resubmit
        </Button>
      </div>
    </form>
  );
}
