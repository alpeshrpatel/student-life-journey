import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import {
  ErrorEnvelopeSchema,
  PastPlansResponseSchema,
  type PlanResponse,
  PlanResponseSchema,
} from "@slj/contracts";
import type { PlanView } from "../../modules/planning/plan-service.js";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";
import { toTaskDto } from "./tasks.js";

function toResponse(view: PlanView): PlanResponse {
  return {
    version: view.version,
    summary: view.summary,
    enhanced: view.generatedBy.startsWith("ai:"),
    generatedAt: new Date(view.generatedAt).toISOString(),
    lateArrival: view.lateArrival,
    journeyPhase: view.journeyPhase,
    currentDayIndex: view.currentDayIndex,
    tasks: view.tasks.map(toTaskDto),
  };
}

const responses = {
  200: {
    content: { "application/json": { schema: PlanResponseSchema } },
    description: "The caller's current plan",
  },
  401: {
    content: { "application/json": { schema: ErrorEnvelopeSchema } },
    description: "Signed out",
  },
  409: {
    content: { "application/json": { schema: ErrorEnvelopeSchema } },
    description: "ONBOARDING_REQUIRED",
  },
};

const getPlanRoute = createRoute({
  method: "get",
  path: "/api/v1/plan",
  middleware: [requireSession] as const,
  responses,
});

const regenerateRoute = createRoute({
  method: "post",
  path: "/api/v1/plan/regenerate",
  middleware: [requireSession] as const,
  responses,
});

const pastPlansRoute = createRoute({
  method: "get",
  path: "/api/v1/plan/past",
  middleware: [requireSession] as const,
  responses: {
    200: {
      content: { "application/json": { schema: PastPlansResponseSchema } },
      description: "Plans kept read-only after the destination changed, newest first",
    },
    401: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "Signed out",
    },
  },
});

export function registerPlanRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(getPlanRoute, async (c) => {
    return c.json(toResponse(await c.var.container.plans.get(c.var.userId)), 200);
  });

  app.openapi(regenerateRoute, async (c) => {
    await c.var.container.budget.enforce(c.var.userId, "plan_regens");
    return c.json(toResponse(await c.var.container.plans.regenerate(c.var.userId)), 200);
  });

  app.openapi(pastPlansRoute, async (c) => {
    const plans = await c.var.container.plans.listPast(c.var.userId);
    return c.json(
      {
        plans: plans.map((p) => ({
          id: p.id,
          destination: p.destination,
          arrivalDate: p.arrivalDate,
          summary: p.summary,
          archivedAt: new Date(p.archivedAt).toISOString(),
          tasks: p.tasks,
        })),
      },
      200,
    );
  });
}
