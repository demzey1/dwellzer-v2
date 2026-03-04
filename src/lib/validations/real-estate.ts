// DWELLZER — Zod Validation Schemas: Real Estate
import { z } from "zod";

export const createListingSchema = z.object({
  title:             z.string().min(10, "Title must be at least 10 characters").max(120),
  description:       z.string().min(50, "Description must be at least 50 characters"),
  type:              z.enum(["BUY", "RENT"]),
  propertyType:      z.enum(["APARTMENT", "HOUSE", "LAND", "COMMERCIAL", "VILLA", "OFFICE"]),
  price:             z.number().positive("Price must be positive"),
  currency:          z.string().default("NGN"),
  address:           z.string().min(5),
  city:              z.string().min(2),
  state:             z.string().min(2),
  country:           z.string().min(2),
  bedrooms:          z.number().int().min(0).optional(),
  bathrooms:         z.number().int().min(0).optional(),
  areaSqm:           z.number().positive().optional(),
  isFurnished:       z.boolean().default(false),
  amenities:         z.array(z.string()).default([]),
  // Location pin — optional, defaults to APPROXIMATE
  locationLat:       z.number().min(-90).max(90).optional(),
  locationLng:       z.number().min(-180).max(180).optional(),
  locationLabel:     z.string().max(200).optional(),
  locationPrecision: z.enum(["APPROXIMATE", "EXACT"]).default("APPROXIMATE"),
});

export const updateListingSchema = createListingSchema.partial();

export const listingFiltersSchema = z.object({
  type:         z.enum(["BUY", "RENT"]).optional(),
  propertyType: z.enum(["APARTMENT", "HOUSE", "LAND", "COMMERCIAL", "VILLA", "OFFICE"]).optional(),
  city:         z.string().optional(),
  minPrice:     z.coerce.number().optional(),
  maxPrice:     z.coerce.number().optional(),
  bedrooms:     z.coerce.number().optional(),
  isFurnished:  z.coerce.boolean().optional(),
  page:         z.coerce.number().default(1),
  pageSize:     z.coerce.number().default(12),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type ListingFilters     = z.infer<typeof listingFiltersSchema>;
