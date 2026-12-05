import { z } from "zod";
import type { HousingOptionSummary, TaskSummary } from "../context/user-context";

export const PlaceSummarySchema = z.object({
  name: z.string(),
  category: z.string(),
  address: z.string(),
  distanceMeters: z.number().int(),
  source: z.string(),
  fetchedAt: z.string().nullable(),
});
export type PlaceSummary = z.infer<typeof PlaceSummarySchema>;
export type PlaceCategory = "GROCERY" | "PHARMACY" | "HEALTHCARE" | "TRANSIT" | "LAUNDRY";

/** Read-only by rule: tools never write. Implemented by apps/api/src/infra/ai/tool-ports.ts. */
export interface ToolPorts {
  getTopPriorities(userId: string, limit: number): Promise<TaskSummary[]>;
  listOpenTasks(userId: string): Promise<TaskSummary[]>;
  listHousingOptions(userId: string): Promise<HousingOptionSummary[]>;
  searchEssentialPlaces(userId: string, category: PlaceCategory): Promise<PlaceSummary[]>;
}
