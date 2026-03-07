"use client";
// DWELLZER — Cascading Location Picker
// Country → State/County → LGA → Specific Area
import { useState, useMemo } from "react";
import { ChevronDown, MapPin, X } from "lucide-react";
import { COUNTRIES, getStatesForCountry, getLGAsForState } from "@/lib/location-data";

interface LocationValue {
  country?: string;
  countryCode?: string;
  state?: string;
  lga?: string;
  area?: string;
}

interface LocationPickerProps {
  value?: LocationValue;
  onChange: (val: LocationValue) => void;
  placeholder?: string;
  showLGA?: boolean;   // default true (for Nigeria), auto for others
  showArea?: boolean;  // optional further specification
  className?: string;
}

export function LocationPicker({
  value = {},
  onChange,
  placeholder = "Search location...",
  showLGA = true,
  showArea = true,
  className = "",
}: LocationPickerProps) {
  const [open, setOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [step, setStep] = useState<"country" | "state" | "lga" | "area">("country");

  const filteredCountries = useMemo(
    () =>
      COUNTRIES.filter((c) =>
        c.name.toLowerCase().includes(countrySearch.toLowerCase())
      ),
    [countrySearch]
  );

  const states = useMemo(
    () => (value.countryCode ? getStatesForCountry(value.countryCode) : []),
    [value.countryCode]
  );

  const lgas = useMemo(
    () => (value.state && value.countryCode === "NG" ? getLGAsForState(value.state) : []),
    [value.state, value.countryCode]
  );

  const displayValue = [value.area, value.lga, value.state, value.country]
    .filter(Boolean)
    .join(", ");

  const selectCountry = (code: string, name: string) => {
    const newVal = { country: name, countryCode: code };
    onChange(newVal);
    const statesForCountry = getStatesForCountry(code);
    if (statesForCountry.length > 0) {
      setStep("state");
    } else {
      setOpen(false);
    }
    setCountrySearch("");
  };

  const selectState = (state: string) => {
    const newVal = { ...value, state };
    onChange(newVal);
    if (value.countryCode === "NG") {
      setStep("lga");
    } else {
      if (showArea) setStep("area");
      else setOpen(false);
    }
  };

  const selectLGA = (lga: string) => {
    const newVal = { ...value, lga };
    onChange(newVal);
    if (showArea) setStep("area");
    else setOpen(false);
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange({});
    setStep("country");
    setOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => { setOpen(!open); setStep(value.country ? (value.state ? (value.lga ? "area" : "lga") : "state") : "country"); }}
        className="dwelzer-input w-full flex items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2 truncate">
          <MapPin className="h-4 w-4 text-gold shrink-0" />
          <span className={displayValue ? "text-white" : "text-muted-foreground"}>
            {displayValue || placeholder}
          </span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {displayValue && (
            <span onClick={clearAll} className="text-muted-foreground hover:text-white p-0.5 rounded">
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-navy-900 border border-border rounded-xl shadow-xl overflow-hidden">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-border text-xs">
            <button
              type="button"
              onClick={() => setStep("country")}
              className={`px-2 py-1 rounded transition-colors ${step === "country" ? "text-gold" : "text-muted-foreground hover:text-white"}`}
            >
              Country
            </button>
            {value.country && (
              <>
                <span className="text-muted-foreground">/</span>
                <button
                  type="button"
                  onClick={() => setStep("state")}
                  className={`px-2 py-1 rounded transition-colors ${step === "state" ? "text-gold" : "text-muted-foreground hover:text-white"}`}
                >
                  {value.country}
                </button>
              </>
            )}
            {value.state && (
              <>
                <span className="text-muted-foreground">/</span>
                <button
                  type="button"
                  onClick={() => setStep("lga")}
                  className={`px-2 py-1 rounded transition-colors ${step === "lga" ? "text-gold" : "text-muted-foreground hover:text-white"}`}
                >
                  {value.state}
                </button>
              </>
            )}
            {value.lga && (
              <>
                <span className="text-muted-foreground">/</span>
                <span className="px-2 py-1 text-gold">{value.lga}</span>
              </>
            )}
          </div>

          {/* Country step */}
          {step === "country" && (
            <div className="max-h-64 flex flex-col">
              <div className="p-2 border-b border-border">
                <input
                  autoFocus
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Search country..."
                  className="dwelzer-input w-full text-sm py-1.5"
                />
              </div>
              <div className="overflow-y-auto flex-1">
                {filteredCountries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => selectCountry(c.code, c.name)}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-white/5 ${
                      value.countryCode === c.code ? "text-gold bg-gold/5" : "text-white"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* State step */}
          {step === "state" && (
            <div className="max-h-64 overflow-y-auto">
              <button
                type="button"
                onClick={() => { onChange({ ...value, state: undefined, lga: undefined, area: undefined }); setOpen(false); }}
                className="w-full text-left px-4 py-2 text-sm text-muted-foreground hover:bg-white/5 italic"
              >
                Skip — use country only
              </button>
              {states.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => selectState(s)}
                  className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-white/5 ${
                    value.state === s ? "text-gold bg-gold/5" : "text-white"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* LGA step (Nigeria only) */}
          {step === "lga" && (
            <div className="max-h-64 overflow-y-auto">
              <button
                type="button"
                onClick={() => { onChange({ ...value, lga: undefined, area: undefined }); setOpen(false); }}
                className="w-full text-left px-4 py-2 text-sm text-muted-foreground hover:bg-white/5 italic"
              >
                Skip — use state only
              </button>
              {lgas.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => selectLGA(l)}
                  className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-white/5 ${
                    value.lga === l ? "text-gold bg-gold/5" : "text-white"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          )}

          {/* Area step */}
          {step === "area" && showArea && (
            <div className="p-3 space-y-3">
              <p className="text-xs text-muted-foreground">Further specify location (optional)</p>
              <input
                autoFocus
                type="text"
                defaultValue={value.area ?? ""}
                placeholder="e.g. Lekki Phase 1, Victoria Island..."
                className="dwelzer-input w-full text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    onChange({ ...value, area: (e.target as HTMLInputElement).value });
                    setOpen(false);
                  }
                }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-gold text-xs px-3 py-1.5 flex-1"
                  onMouseDown={(e) => {
                    const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                    onChange({ ...value, area: input?.value || undefined });
                  }}
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => { onChange({ ...value, area: undefined }); setOpen(false); }}
                  className="text-xs text-muted-foreground hover:text-white px-3 py-1.5"
                >
                  Skip
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
