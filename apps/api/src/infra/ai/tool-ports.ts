import type { PlaceCategory, PlaceSummary, ToolPorts } from "@slj/ai";
import type { Container } from "../../composition/container.js";
import type { SessionUser } from "../../modules/identity/ports.js";
import { toUserContext } from "../../modules/planning/user-context-service.js";

/**
 * The read-only ports behind the AI tools (S-R1-047). They call the same services the screens use, so a
 * reply can never disagree with the dashboard. Nothing here writes.
 */
export function createToolPorts(
  container: Pick<Container, "userContext" | "housing" | "placesService">,
  user: SessionUser,
): ToolPorts {
  const context = async () => toUserContext(await container.userContext.load(user));
  return {
    getTopPriorities: async (_userId, limit) => (await context()).tasks.top.slice(0, limit),
    listOpenTasks: async () => (await context()).tasks.open,
    listHousingOptions: async (userId) =>
      (await container.housing.list(userId)).options.map((o) => ({
        label: o.label,
        monthlyTotalMinor: o.evaluation.monthly.totalMinor,
        moveInTotalMinor: o.evaluation.moveIn.totalMinor,
        verdict: o.evaluation.verdict,
        riskCount: o.riskKeys.length,
      })),
    searchEssentialPlaces: async (_userId, category: PlaceCategory): Promise<PlaceSummary[]> => {
      const found = await container.placesService.essential(user, category);
      // Anything but a real answer makes the tool unavailable; the agent then says so rather than guessing.
      if (found.status !== "ok") throw new Error(`places_${found.status}`);
      return found.places.map((p) => ({
        name: p.name,
        category: p.category,
        address: p.address,
        distanceMeters: p.distanceMeters,
        source: found.source ?? "unknown",
        fetchedAt: found.fetchedAt,
      }));
    },
  };
}
