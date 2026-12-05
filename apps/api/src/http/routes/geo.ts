import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import {
  AutocompleteQuerySchema,
  AutocompleteResponseSchema,
  ErrorEnvelopeSchema,
} from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

const autocompleteRoute = createRoute({
  method: "get",
  path: "/api/v1/geo/autocomplete",
  middleware: [requireSession] as const,
  request: { query: AutocompleteQuerySchema },
  responses: {
    200: {
      content: { "application/json": { schema: AutocompleteResponseSchema } },
      description: "Up to 5 city suggestions; empty when the lookup is unavailable",
    },
    401: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "Signed out",
    },
    422: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "Query shorter than 3 characters",
    },
  },
});

export function registerGeoRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(autocompleteRoute, async (c) => {
    const { q } = c.req.valid("query");
    const found = await c.var.container.geo.autocomplete(c.var.userId, q);
    c.header("cache-control", "private, max-age=300");
    return c.json(
      { suggestions: found.map((r) => ({ label: r.label, countryCode: r.countryCode })) },
      200,
    );
  });
}
