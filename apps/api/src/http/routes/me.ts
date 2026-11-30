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
  app.openapi(meRoute, async (c) => {
    const onboarded = await c.var.container.onboarding.isOnboarded(c.var.userId);
    return c.json({ user: c.var.sessionUser, onboarded }, 200);
  });
}
