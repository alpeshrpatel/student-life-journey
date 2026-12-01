import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import {
  ErrorEnvelopeSchema,
  EvaluateHousingRequestSchema,
  EvaluateHousingResponseSchema,
} from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

const errorBody = { content: { "application/json": { schema: ErrorEnvelopeSchema } } };

const evaluateRoute = createRoute({
  method: "post",
  path: "/api/v1/housing/evaluate",
  middleware: [requireSession] as const,
  request: {
    body: {
      content: { "application/json": { schema: EvaluateHousingRequestSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: EvaluateHousingResponseSchema } },
      description: "Costs, verdict, flags and risk warning; nothing is saved",
    },
    401: { ...errorBody, description: "Signed out" },
    409: { ...errorBody, description: "ONBOARDING_REQUIRED" },
    422: { ...errorBody, description: "Invalid" },
  },
});

export function registerHousingRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(evaluateRoute, async (c) => {
    const body = await c.var.container.housing.evaluate(c.var.sessionUser, c.req.valid("json"));
    return c.json(body, 200);
  });
}
