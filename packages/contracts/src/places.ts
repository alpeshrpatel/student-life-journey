import { z } from "zod";
import { IsoInstantSchema } from "./common.js";

export const PlaceCategorySchema = z.enum([
  "GROCERY",
  "PHARMACY",
  "HEALTHCARE",
  "TRANSIT",
  "LAUNDRY",
]);
export type PlaceCategoryDto = z.infer<typeof PlaceCategorySchema>;

export const PlaceSchema = z.object({
  provider: z.string(),
  externalId: z.string(),
  name: z.string(),
  category: PlaceCategorySchema,
  address: z.string(),
  lat: z.number(),
  lng: z.number(),
  distanceMeters: z.number().int(),
});
export type PlaceDto = z.infer<typeof PlaceSchema>;

export const EssentialPlacesQuerySchema = z.object({ category: PlaceCategorySchema });

export const EssentialPlacesResponseSchema = z.object({
  category: PlaceCategorySchema,
  status: z.enum(["ok", "no_location", "unavailable"]),
  places: z.array(PlaceSchema).max(8),
  /** "Downtown Phoenix" or "Phoenix". */
  nearLabel: z.string().nullable(),
  /** "Geoapify · OpenStreetMap" or "Demo data". */
  source: z.string().nullable(),
  demo: z.boolean(),
  fetchedAt: IsoInstantSchema.nullable(),
});
export type EssentialPlacesResponse = z.infer<typeof EssentialPlacesResponseSchema>;

export const SavedPlaceSchema = PlaceSchema.omit({ distanceMeters: true }).extend({
  id: z.string(),
  savedAt: IsoInstantSchema,
});
export type SavedPlaceDto = z.infer<typeof SavedPlaceSchema>;
export const SavedPlacesResponseSchema = z.object({ places: z.array(SavedPlaceSchema) });
export type SavedPlacesResponse = z.infer<typeof SavedPlacesResponseSchema>;
export const SavePlaceRequestSchema = PlaceSchema.omit({ distanceMeters: true }).extend({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().max(240),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type SavePlaceRequest = z.infer<typeof SavePlaceRequestSchema>;
export const SavedPlaceParamsSchema = z.object({ id: z.string().min(1).max(64) });
