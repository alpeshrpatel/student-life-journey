import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { ErrorEnvelopeSchema, FeedbackRequestSchema, FeedbackResponseSchema } from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { idempotent } from "../middleware/idempotency.js";
import { requireSession } from "../middleware/session.js";

const envelope = (description: string) => ({
  content: { "application/json": { schema: ErrorEnvelopeSchema } },
  description,
});

const sendRoute = createRoute({
  method: "post",
  path: "/api/v1/feedback",
  middleware: [requireSession, idempotent()] as const,
  request: {
    body: { content: { "application/json": { schema: FeedbackRequestSchema } }, required: true },
  },
  responses: {
    201: {
      content: { "application/json": { schema: FeedbackResponseSchema } },
      description: "Received",
    },
    401: envelope("Signed out"),
    422: envelope("Too short, too long, or it holds a card number"),
    429: envelope("Ten messages a day"),
  },
});

const PLATFORMS = ["web", "ios", "android"] as const;

export function registerFeedbackRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(sendRoute, async (c) => {
    const platform = c.req.header("x-client-platform");
    const result = await c.var.container.feedback.send(c.var.userId, c.req.valid("json"), {
      appVersion: (c.req.header("x-client-version") ?? "").slice(0, 20),
      platform: PLATFORMS.find((p) => p === platform) ?? "web",
    });
    return c.json(result, 201);
  });
}
