"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

const types = [{ value: "", label: "All" }, { value: "BUY", label: "For Sale" }, { value: "RENT", label: "For Rent" }];
const propTypes = [
  { value: "", label: "All Types" },
  { value: "APARTMENT", label: "Apartment" },
  { value: "HOUSE", label: "House" },
  { value: "VILLA", label: "Villa" },
  { value: "LAND", label: "Land" },
  { value: "COMMERCIAL", label: "Commercial" },
];

export function RealEstateFiltersBar({ current }: { current: Record<string, string> }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateFilter = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`/real-estate?${params.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="flex flex-wrap gap-3 items-center">
      {/* Type toggle */}
      <div className="flex rounded-lg overflow-hidden border border-border">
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

      {/* Property type */}
      <select
        value={current.propertyType ?? ""}
        onChange={(e) => updateFilter("propertyType", e.target.value)}
        className="dwelzer-input text-sm py-2"
      >
        {propTypes.map((t) => (
          <option key={t.value} value={t.value}>{t.label}</option>
        ))}
      </select>

      {/* City search */}
      <input
        type="text"
        placeholder="Search city..."
        defaultValue={current.city ?? ""}
        onKeyDown={(e) => {
          if (e.key === "Enter") updateFilter("city", (e.target as HTMLInputElement).value);
        }}
        className="dwelzer-input text-sm py-2 w-40"
      />

      {/* Price range */}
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

      {/* Clear */}
      {Object.keys(current).length > 0 && (
        <button
          onClick={() => router.push("/real-estate")}
          className="text-sm text-muted-foreground hover:text-gold transition-colors"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
