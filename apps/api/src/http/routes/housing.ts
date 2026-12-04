import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import {
  ErrorEnvelopeSchema,
  EvaluateHousingRequestSchema,
  EvaluateHousingResponseSchema,
  HousingOptionListResponseSchema,
  HousingOptionSchema,
  SaveHousingOptionRequestSchema,
  UpdateHousingOptionRequestSchema,
} from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { idempotent } from "../middleware/idempotency.js";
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

const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const OptionParamsSchema = z.object({ id: z.string().min(1) });

const listOptionsRoute = createRoute({
  method: "get",
  path: "/api/v1/housing/options",
  middleware: [requireSession] as const,
  responses: {
    200: json(
      HousingOptionListResponseSchema,
      "Active options, newest first, with today's verdicts",
    ),
    401: { ...errorBody, description: "Signed out" },
    409: { ...errorBody, description: "ONBOARDING_REQUIRED" },
  },
});

const createOptionRoute = createRoute({
  method: "post",
  path: "/api/v1/housing/options",
  middleware: [requireSession, idempotent()] as const,
  request: {
    body: {
      content: { "application/json": { schema: SaveHousingOptionRequestSchema } },
      required: true,
    },
  },
  responses: {
    201: json(HousingOptionSchema, "The saved option"),
    401: { ...errorBody, description: "Signed out" },
    409: {
      ...errorBody,
      description: "ONBOARDING_REQUIRED, CONFLICT (10 options) or IDEMPOTENCY_CONFLICT",
    },
    422: { ...errorBody, description: "Invalid" },
  },
});

const updateOptionRoute = createRoute({
  method: "patch",
  path: "/api/v1/housing/options/{id}",
  middleware: [requireSession] as const,
  request: {
    params: OptionParamsSchema,
    body: {
      content: { "application/json": { schema: UpdateHousingOptionRequestSchema } },
      required: true,
    },
  },
  responses: {
    200: json(HousingOptionSchema, "The updated option"),
    401: { ...errorBody, description: "Signed out" },
    404: { ...errorBody, description: "No such option for this user" },
    409: { ...errorBody, description: "ONBOARDING_REQUIRED" },
    422: { ...errorBody, description: "Invalid" },
  },
});

const archiveOptionRoute = createRoute({
  method: "delete",
  path: "/api/v1/housing/options/{id}",
  middleware: [requireSession] as const,
  request: { params: OptionParamsSchema },
  responses: {
    204: { description: "Archived" },
    401: { ...errorBody, description: "Signed out" },
    404: { ...errorBody, description: "No such option for this user" },
  },
});

export function registerHousingRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(evaluateRoute, async (c) => {
    const body = await c.var.container.housing.evaluate(c.var.sessionUser, c.req.valid("json"));
    return c.json(body, 200);
  });

  app.openapi(listOptionsRoute, async (c) => {
    return c.json(await c.var.container.housing.list(c.var.userId), 200);
  });

  app.openapi(createOptionRoute, async (c) => {
    const option = await c.var.container.housing.create(c.var.userId, c.req.valid("json"));
    return c.json(option, 201);
  });

  app.openapi(updateOptionRoute, async (c) => {
    const { id } = c.req.valid("param");
    const option = await c.var.container.housing.update(c.var.userId, id, c.req.valid("json"));
    return c.json(option, 200);
  });

  app.openapi(archiveOptionRoute, async (c) => {
    const { id } = c.req.valid("param");
    await c.var.container.housing.archive(c.var.userId, id);
    return c.body(null, 204);
  });
}
