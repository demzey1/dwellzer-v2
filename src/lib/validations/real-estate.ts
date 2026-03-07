// DWELLZER — Zod Validation Schemas: Real Estate
import { z } from "zod";

const propertyCategoryEnum = z.enum([
  "RESIDENTIAL", "COMMERCIAL", "MIXED_USE", "PUBLIC_UTILITY", "INSTITUTION"
]);

const ALL_PROPERTY_SUBTYPES = [
  "RES_LAND","BUNGALOW_DETACHED","BUNGALOW_SEMI","DUPLEX_DETACHED","DUPLEX_SEMI",
  "DUPLEX_TERRACE","FLAT_1ROOM","FLAT_2ROOM","FLAT_3ROOM","FLAT_4ROOM",
  "SELF_CONTAINED","VILLA","RES_OTHER","COM_LAND","GUESTHOUSE","HOTEL_PROPERTY",
  "FARMLAND","RANCH","POULTRY","FISH_POND","OFFICE_SPACE","OFFICE_PLAZA","SHOP",
  "COM_OTHER","ESTATE","MIX_OTHER","PARK","GARDEN","GYM_HOUSE","PUB_OTHER",
  "SCHOOL","CHURCH","MOSQUE","INST_OTHER"
] as const;

const propertyTypeEnum = z.enum(ALL_PROPERTY_SUBTYPES);

export const createListingSchema = z.object({
  title:             z.string().min(10, "Title must be at least 10 characters").max(120),
  description:       z.string().min(50, "Description must be at least 50 characters"),
  type:              z.enum(["BUY", "RENT"]),
  propertyCategory:  propertyCategoryEnum,
  propertyType:      propertyTypeEnum,
  propertyOther:     z.string().max(100).optional(),
  price:             z.number().positive("Price must be positive"),
  currency:          z.string().default("NGN"),
  address:           z.string().min(5),
  city:              z.string().min(2),
  state:             z.string().min(2),
  country:           z.string().min(2),
  locationLat:       z.number().min(-90).max(90).optional(),
  locationLng:       z.number().min(-180).max(180).optional(),
  locationLabel:     z.string().max(200).optional(),
  locationPrecision: z.enum(["APPROXIMATE", "EXACT"]).default("APPROXIMATE"),
  bedrooms:          z.number().int().min(0).optional(),
  bathrooms:         z.number().int().min(0).optional(),
  areaSqm:           z.number().positive().optional(),
  isFurnished:       z.boolean().default(false),
  amenities:         z.array(z.string()).default([]),
});

export const updateListingSchema = createListingSchema.partial();

export const listingFiltersSchema = z.object({
  type:             z.enum(["BUY", "RENT"]).optional(),
  propertyCategory: propertyCategoryEnum.optional(),
  propertyType:     propertyTypeEnum.optional(),
  country:          z.string().optional(),
  state:            z.string().optional(),
  lga:              z.string().optional(),
  city:             z.string().optional(),
  minPrice:         z.coerce.number().optional(),
  maxPrice:         z.coerce.number().optional(),
  bedrooms:         z.coerce.number().optional(),
  isFurnished:      z.coerce.boolean().optional(),
  page:             z.coerce.number().default(1),
  pageSize:         z.coerce.number().default(12),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type ListingFilters     = z.infer<typeof listingFiltersSchema>;
