"use client";
// DWELLZER — Real Estate Filters Bar
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { LocationPicker } from "@/components/ui/LocationPicker";
import { PROPERTY_CATEGORIES } from "@/lib/property-types";

const types = [
  { value: "", label: "All" },
  { value: "BUY", label: "For Sale" },
  { value: "RENT", label: "For Rent" },
];

export function RealEstateFiltersBar({ current }: { current: Record<string, string> }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState(current.propertyCategory ?? "");

  const updateFilter = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value); else params.delete(key);
    params.delete("page");
    router.push(`/real-estate?${params.toString()}`);
  }, [router, searchParams]);

  const updateMultiple = useCallback((updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v) params.set(k, v); else params.delete(k);
    });
    params.delete("page");
    router.push(`/real-estate?${params.toString()}`);
  }, [router, searchParams]);

  const subtypes = selectedCategory
    ? PROPERTY_CATEGORIES.find((c) => c.value === selectedCategory)?.subtypes ?? []
    : [];

  const locationVal = {
    country: current.country,
    countryCode: current.countryCode,
    state: current.state,
    lga: current.lga,
    area: current.city,
  };

  return (
    <div className="space-y-3">
      {/* Row 1: Sale/Rent toggle */}
      <div className="flex rounded-lg overflow-hidden border border-border w-fit">
        {types.map((t) => (
          <button
            key={t.value}
            onClick={() => updateFilter("type", t.value)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              (current.type ?? "") === t.value
                ? "bg-gold text-navy-900"
                : "text-muted-foreground hover:text-white hover:bg-white/5"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Row 2: Category + Subtype */}
      <div className="flex flex-wrap gap-3">
        <select
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            updateMultiple({ propertyCategory: e.target.value, propertyType: "" });
          }}
          className="dwelzer-input text-sm py-2"
        >
          <option value="">All Categories</option>
          {PROPERTY_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>

        {subtypes.length > 0 && (
          <select
            value={current.propertyType ?? ""}
            onChange={(e) => updateFilter("propertyType", e.target.value)}
            className="dwelzer-input text-sm py-2"
          >
            <option value="">All Types</option>
            {subtypes.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        )}
      </div>

      {/* Row 3: Location + Price */}
      <div className="flex flex-wrap gap-3 items-center">
        <LocationPicker
          value={locationVal}
          onChange={(loc) => {
            updateMultiple({
              country: loc.country ?? "",
              countryCode: loc.countryCode ?? "",
              state: loc.state ?? "",
              lga: loc.lga ?? "",
              city: loc.area ?? "",
            });
          }}
          placeholder="Search location..."
          className="w-64"
        />

        <input
          type="number"
          placeholder="Min price"
          defaultValue={current.minPrice ?? ""}
          onBlur={(e) => updateFilter("minPrice", e.target.value)}
          className="dwelzer-input text-sm py-2 w-32"
        />
        <input
          type="number"
          placeholder="Max price"
          defaultValue={current.maxPrice ?? ""}
          onBlur={(e) => updateFilter("maxPrice", e.target.value)}
          className="dwelzer-input text-sm py-2 w-32"
        />

        {Object.keys(current).length > 0 && (
          <button
            onClick={() => router.push("/real-estate")}
            className="text-sm text-muted-foreground hover:text-gold transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
