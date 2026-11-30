import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { ErrorEnvelopeSchema, MeResponseSchema } from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

const meRoute = createRoute({
  method: "get",
  path: "/api/v1/me",
  middleware: [requireSession] as const,
  responses: {
    200: {
      content: { "application/json": { schema: MeResponseSchema } },
      description: "The caller",
    },
    401: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "Signed out",
    },
  },
});

export function registerMeRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(meRoute, (c) => c.json({ user: c.var.sessionUser }, 200));
}
