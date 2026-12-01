import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { DashboardResponseSchema, ErrorEnvelopeSchema } from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

const dashboardRoute = createRoute({
  method: "get",
  path: "/api/v1/dashboard",
  middleware: [requireSession] as const,
  responses: {
    200: {
      content: { "application/json": { schema: DashboardResponseSchema } },
      description: "The home screen",
    },
    401: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "Signed out",
    },
    409: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "ONBOARDING_REQUIRED",
    },
  },
});

export function registerDashboardRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(dashboardRoute, async (c) => {
    const body = await c.var.container.dashboard.get(c.var.sessionUser);
    return c.json(body, 200);
  });
}
