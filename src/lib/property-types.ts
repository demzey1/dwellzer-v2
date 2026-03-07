// DWELLZER — Property Categories and Sub-types

export type PropertyCategory =
  | "RESIDENTIAL"
  | "COMMERCIAL"
  | "MIXED_USE"
  | "PUBLIC_UTILITY"
  | "INSTITUTION";

export interface PropertySubType {
  value: string;
  label: string;
}

export interface PropertyCategoryDef {
  value: PropertyCategory;
  label: string;
  subtypes: PropertySubType[];
}

export const PROPERTY_CATEGORIES: PropertyCategoryDef[] = [
  {
    value: "RESIDENTIAL",
    label: "Residential",
    subtypes: [
      { value: "RES_LAND",               label: "Land" },
      { value: "BUNGALOW_DETACHED",       label: "Bungalow (Detached)" },
      { value: "BUNGALOW_SEMI",           label: "Bungalow (Semi-detached)" },
      { value: "DUPLEX_DETACHED",         label: "Duplex (Detached)" },
      { value: "DUPLEX_SEMI",             label: "Duplex (Semi-detached)" },
      { value: "DUPLEX_TERRACE",          label: "Duplex (Terrace)" },
      { value: "FLAT_1ROOM",              label: "Flat — 1 Room" },
      { value: "FLAT_2ROOM",              label: "Flat — 2 Rooms" },
      { value: "FLAT_3ROOM",              label: "Flat — 3 Rooms" },
      { value: "FLAT_4ROOM",              label: "Flat — 4 Rooms" },
      { value: "SELF_CONTAINED",          label: "Self Contained" },
      { value: "VILLA",                   label: "Villa" },
      { value: "RES_OTHER",               label: "Others (Specify)" },
    ],
  },
  {
    value: "COMMERCIAL",
    label: "Commercial",
    subtypes: [
      { value: "COM_LAND",                label: "Land" },
      { value: "GUESTHOUSE",              label: "Guesthouse" },
      { value: "HOTEL_PROPERTY",          label: "Hotel" },
      { value: "FARMLAND",                label: "Farmland" },
      { value: "RANCH",                   label: "Ranch" },
      { value: "POULTRY",                 label: "Poultry" },
      { value: "FISH_POND",               label: "Fish Pond" },
      { value: "OFFICE_SPACE",            label: "Office Space" },
      { value: "OFFICE_PLAZA",            label: "Office Plaza" },
      { value: "SHOP",                    label: "Shop" },
      { value: "COM_OTHER",               label: "Others (Specify)" },
    ],
  },
  {
    value: "MIXED_USE",
    label: "Mixed Use",
    subtypes: [
      { value: "ESTATE",                  label: "Estate" },
      { value: "MIX_OTHER",               label: "Others (Specify)" },
    ],
  },
  {
    value: "PUBLIC_UTILITY",
    label: "Public Utility",
    subtypes: [
      { value: "PARK",                    label: "Park" },
      { value: "GARDEN",                  label: "Garden" },
      { value: "GYM_HOUSE",               label: "Gym House" },
      { value: "PUB_OTHER",               label: "Others (Specify)" },
    ],
  },
  {
    value: "INSTITUTION",
    label: "Institution",
    subtypes: [
      { value: "SCHOOL",                  label: "School" },
      { value: "CHURCH",                  label: "Church" },
      { value: "MOSQUE",                  label: "Mosque" },
      { value: "INST_OTHER",              label: "Others (Specify)" },
    ],
  },
];

// All flat sub-types for validation
export const ALL_PROPERTY_SUBTYPES = PROPERTY_CATEGORIES.flatMap((c) =>
  c.subtypes.map((s) => s.value)
) as [string, ...string[]];

// Get category from subtype value
export function getCategoryForSubtype(subtypeValue: string): PropertyCategory | null {
  for (const cat of PROPERTY_CATEGORIES) {
    if (cat.subtypes.some((s) => s.value === subtypeValue)) return cat.value;
  }
  return null;
}

// Get label for subtype value
export function getSubtypeLabel(subtypeValue: string): string {
  for (const cat of PROPERTY_CATEGORIES) {
    const sub = cat.subtypes.find((s) => s.value === subtypeValue);
    if (sub) return sub.label;
  }
  return subtypeValue;
}

// Get all subtypes for a category
export function getSubtypesForCategory(category: PropertyCategory): PropertySubType[] {
  return PROPERTY_CATEGORIES.find((c) => c.value === category)?.subtypes ?? [];
}
