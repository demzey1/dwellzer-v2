// DWELLZER — Create New Listing (Dashboard, protected)
"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toaster";
import { Check, ChevronRight, ChevronLeft, MapPin } from "lucide-react";
import type { CreateListingInput } from "@/lib/validations/real-estate";
import { PROPERTY_CATEGORIES, getSubtypesForCategory, type PropertyCategory } from "@/lib/property-types";

const STEPS = ["Property Type", "Location", "Details", "Pricing", "Review"];

const LISTING_TYPES = [
  { value: "BUY",  label: "For Sale" },
  { value: "RENT", label: "For Rent" },
];
const AMENITIES = [
  "Pool", "Gym", "Generator", "24/7 Security", "Parking",
  "Smart Home", "Garden", "BQ", "Concierge", "Fiber Internet",
  "Elevator", "CCTV", "Water Treatment", "Inverter",
];

export default function NewListingPage() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<PropertyCategory | "">("");
  const router = useRouter();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<CreateListingInput>({
    defaultValues: {
      currency:          "NGN",
      isFurnished:       false,
      amenities:         [],
      locationPrecision: "APPROXIMATE",
    },
  });

  const toggleAmenity = (amenity: string) => {
    const next = selectedAmenities.includes(amenity)
      ? selectedAmenities.filter((a) => a !== amenity)
      : [...selectedAmenities, amenity];
    setSelectedAmenities(next);
    setValue("amenities", next);
  };

  // Validate current step fields before advancing
  const stepFields: (keyof CreateListingInput)[][] = [
    ["type", "propertyCategory", "propertyType"],
    ["address", "city", "state", "country"],
    ["title", "description"],
    ["price", "currency"],
    [],
  ];

  const nextStep = async () => {
    const valid = await trigger(stepFields[step]);
    if (valid) setStep((s) => s + 1);
  };

  const onSubmit = async (data: CreateListingInput) => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/real-estate", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ ...data, amenities: selectedAmenities }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast("Listing submitted for moderation!", "success");
      router.push("/dashboard/listings");
    } catch (err: any) {
      toast(err.message ?? "Failed to create listing", "error");
    } finally {
      setLoading(false);
    }
  };

  const watchedType         = watch("type");
  const watchedPropertyType = watch("propertyType");
  const watchedCategory     = watch("propertyCategory") as PropertyCategory | undefined;
  const watchedPrecision    = watch("locationPrecision");

  const subtypesForCategory = selectedCategory
    ? getSubtypesForCategory(selectedCategory as PropertyCategory)
    : [];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">List a Property</h1>
        <p className="text-muted-foreground">Complete all steps to submit for approval.</p>
      </div>

      {/* Step Progress */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-colors ${
              i < step
                ? "bg-gold text-navy"
                : i === step
                ? "bg-gold/20 border-2 border-gold text-gold"
                : "bg-navy-800 text-muted-foreground"
            }`}>
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={`text-xs hidden sm:block ${i === step ? "text-gold" : "text-muted-foreground"}`}>{s}</span>
            {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? "bg-gold" : "bg-border"}`} />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="dwelzer-card p-6 space-y-5">

          {/* ── STEP 0: Property Type ── */}
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="font-semibold text-white text-lg">What type of listing is this?</h2>

              <div>
                <p className="text-sm text-muted-foreground mb-3">Listing Type</p>
                <div className="grid grid-cols-2 gap-3">
                  {LISTING_TYPES.map((t) => (
                    <label key={t.value} className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      watchedType === t.value
                        ? "border-gold bg-gold/10 text-gold"
                        : "border-border text-muted-foreground hover:border-gold/40"
                    }`}>
                      <input type="radio" value={t.value} {...register("type", { required: "Select a listing type" })} className="sr-only" />
                      <span className="font-medium">{t.label}</span>
                    </label>
                  ))}
                </div>
                {errors.type && <p className="text-destructive text-xs mt-1">{errors.type.message}</p>}
              </div>

              {/* Category */}
              <div>
                <p className="text-sm text-muted-foreground mb-3">Property Category</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PROPERTY_CATEGORIES.map((cat) => (
                    <label key={cat.value} className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors text-sm ${
                      selectedCategory === cat.value ? "border-gold bg-gold/10 text-gold" : "border-border text-muted-foreground hover:border-gold/40"
                    }`}>
                      <input
                        type="radio"
                        value={cat.value}
                        {...register("propertyCategory", { required: "Select a category" })}
                        className="sr-only"
                        onChange={(e) => {
                          setSelectedCategory(e.target.value as PropertyCategory);
                          setValue("propertyCategory", e.target.value as any);
                          setValue("propertyType", "" as any);
                        }}
                      />
                      {cat.label}
                    </label>
                  ))}
                </div>
                {errors.propertyCategory && <p className="text-destructive text-xs mt-1">{errors.propertyCategory.message}</p>}
              </div>

              {/* Sub-type — shown after category is selected */}
              {selectedCategory && subtypesForCategory.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-3">Property Type</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {subtypesForCategory.map((sub) => (
                      <label key={sub.value} className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-colors text-sm ${
                        watchedPropertyType === sub.value ? "border-gold bg-gold/10 text-gold" : "border-border text-muted-foreground hover:border-gold/40"
                      }`}>
                        <input type="radio" value={sub.value} {...register("propertyType", { required: "Select a property type" })} className="sr-only" />
                        {sub.label}
                      </label>
                    ))}
                  </div>
                  {watchedPropertyType?.endsWith("_OTHER") && (
                    <input
                      {...register("propertyOther")}
                      placeholder="Please specify..."
                      className="dwelzer-input w-full mt-3 text-sm"
                    />
                  )}
                  {errors.propertyType && <p className="text-destructive text-xs mt-1">{errors.propertyType.message}</p>}
                </div>
              )}
            </div>
          )}

          {/* ── STEP 1: Location ── */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-white text-lg">Where is the property?</h2>

              <Input
                label="Street Address"
                placeholder="14 Admiralty Way"
                {...register("address", { required: "Address is required" })}
                error={errors.address?.message}
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="City"
                  placeholder="Lagos"
                  {...register("city", { required: "City is required" })}
                  error={errors.city?.message}
                />
                <Input
                  label="State"
                  placeholder="Lagos"
                  {...register("state", { required: "State is required" })}
                  error={errors.state?.message}
                />
              </div>
              <Input
                label="Country"
                placeholder="Nigeria"
                {...register("country", { required: "Country is required" })}
                error={errors.country?.message}
              />

              {/* Optional map pin */}
              <div className="border border-border rounded-xl p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gold" />
                  <p className="text-sm font-medium text-white">Map Pin <span className="text-muted-foreground font-normal">(optional)</span></p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Add a precise or approximate location to appear on the map. Leave blank to skip.
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Latitude"
                    type="number"
                    step="0.0000001"
                    placeholder="6.4281"
                    {...register("locationLat", { valueAsNumber: true })}
                    error={errors.locationLat?.message}
                  />
                  <Input
                    label="Longitude"
                    type="number"
                    step="0.0000001"
                    placeholder="3.4219"
                    {...register("locationLng", { valueAsNumber: true })}
                    error={errors.locationLng?.message}
                  />
                </div>

                <Input
                  label="Location Label"
                  placeholder="Lekki Phase 1, Lagos"
                  {...register("locationLabel")}
                  hint="Human-readable name shown on map tooltip"
                />

                <div>
                  <p className="text-sm font-medium text-white mb-2">Precision</p>
                  <div className="flex gap-3">
                    {(["APPROXIMATE", "EXACT"] as const).map((p) => (
                      <label key={p} className={`flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer text-sm transition-colors ${
                        watchedPrecision === p
                          ? "border-gold bg-gold/10 text-gold"
                          : "border-border text-muted-foreground hover:border-gold/40"
                      }`}>
                        <input type="radio" value={p} {...register("locationPrecision")} className="sr-only" />
                        {p === "APPROXIMATE" ? "Approximate (recommended)" : "Exact pin"}
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Approximate hides the exact address. Exact shows the pin precisely on the map.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Details ── */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-white text-lg">Property details</h2>

              <Input
                label="Title"
                placeholder="Luxury 4-Bed Villa in Lekki Phase 1"
                {...register("title", {
                  required: "Title is required",
                  minLength: { value: 10, message: "At least 10 characters" },
                })}
                error={errors.title?.message}
              />

              <div>
                <label className="text-sm font-medium text-white block mb-1.5">Description</label>
                <textarea
                  rows={4}
                  placeholder="Describe the property — features, neighbourhood, access..."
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

              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" {...register("isFurnished")} className="h-4 w-4 accent-gold" />
                <span className="text-sm text-white">Property is furnished</span>
              </label>
            </div>
          )}

          {/* ── STEP 3: Pricing ── */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-white text-lg">Set your price</h2>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <Input
                    label="Price"
                    type="number"
                    min={0}
                    placeholder="25000000"
                    {...register("price", {
                      required:    "Price is required",
                      valueAsNumber: true,
                      min: { value: 1, message: "Price must be positive" },
                    })}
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

              <div className="dwelzer-card bg-gold/5 border-gold/30 p-4 text-sm text-muted-foreground">
                {watchedType === "RENT" ? "Price per month." : "One-time purchase price."}{" "}
                Transactions on Dwellzer are escrow-protected.
              </div>
            </div>
          )}

          {/* ── STEP 4: Review ── */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-white text-lg">Review your listing</h2>

              <div className="space-y-3 text-sm">
                {[
                  ["Type",      `${watch("type") === "BUY" ? "For Sale" : "For Rent"} — ${watch("propertyType")}`],
                  ["Location",  `${watch("address")}, ${watch("city")}, ${watch("state")}, ${watch("country")}`],
                  ["Title",     watch("title")],
                  ["Price",     `${watch("currency")} ${watch("price")}${watch("type") === "RENT" ? "/month" : ""}`],
                  ["Amenities", selectedAmenities.join(", ") || "None"],
                  ["Map pin",   watch("locationLat") ? `${watch("locationLat")}, ${watch("locationLng")} (${watch("locationPrecision")})` : "Not set"],
                ].map(([label, value]) => (
                  <div key={label} className="flex gap-4 py-2 border-b border-border last:border-0">
                    <span className="text-muted-foreground w-24 shrink-0">{label}</span>
                    <span className="text-white">{value || "—"}</span>
                  </div>
                ))}
              </div>

              <div className="dwelzer-card bg-gold/5 border-gold/30 p-4 text-sm text-muted-foreground">
                Your listing will be submitted for moderation and published once approved by our team.
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0}
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>

          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={nextStep}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" loading={loading}>
              Submit Listing
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
