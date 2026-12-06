import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import { ErrorEnvelopeSchema, NotificationListResponseSchema } from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

const envelope = (description: string) => ({
  content: { "application/json": { schema: ErrorEnvelopeSchema } },
  description,
});

const listRoute = createRoute({
  method: "get",
  path: "/api/v1/notifications",
  middleware: [requireSession] as const,
  responses: {
    200: {
      content: { "application/json": { schema: NotificationListResponseSchema } },
      description: "The caller's reminders, newest first",
    },
    401: envelope("Signed out"),
  },
});

const readRoute = createRoute({
  method: "post",
  path: "/api/v1/notifications/{id}/read",
  middleware: [requireSession] as const,
  request: { params: z.object({ id: z.string().min(1).max(64) }) },
  responses: {
    204: { description: "Marked read" },
    401: envelope("Signed out"),
    404: envelope("Not yours"),
  },
});

const readAllRoute = createRoute({
  method: "post",
  path: "/api/v1/notifications/read-all",
  middleware: [requireSession] as const,
  responses: { 204: { description: "All marked read" }, 401: envelope("Signed out") },
});

export function registerNotificationRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(listRoute, async (c) =>
    c.json(await c.var.container.notifications.list(c.var.userId), 200),
  );
  // `read-all` is registered first so it is never read as an id.
  app.openapi(readAllRoute, async (c) => {
    await c.var.container.notifications.markAllRead(c.var.userId);
    return c.body(null, 204);
  });
  app.openapi(readRoute, async (c) => {
    await c.var.container.notifications.markRead(c.var.userId, c.req.valid("param").id);
    return c.body(null, 204);
  });
}
