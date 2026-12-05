import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import {
  ErrorEnvelopeSchema,
  EssentialPlacesQuerySchema,
  EssentialPlacesResponseSchema,
} from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

const envelope = (description: string) => ({
  content: { "application/json": { schema: ErrorEnvelopeSchema } },
  description,
});

const essentialRoute = createRoute({
  method: "get",
  path: "/api/v1/places/essential",
  middleware: [requireSession] as const,
  request: { query: EssentialPlacesQuerySchema },
  responses: {
    200: {
      content: { "application/json": { schema: EssentialPlacesResponseSchema } },
      description: "Nearby essentials with distance and source",
    },
    401: envelope("Signed out"),
    409: envelope("ONBOARDING_REQUIRED"),
    422: envelope("Unknown category"),
  },
});

export function registerPlacesRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(essentialRoute, async (c) => {
    const { category } = c.req.valid("query");
    const body = await c.var.container.placesService.essential(c.var.sessionUser, category);
    return c.json(body, 200);
  });
}
