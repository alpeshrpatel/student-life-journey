import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import {
  ErrorEnvelopeSchema,
  OnboardingRequestSchema,
  type RelocationResponse,
  RelocationResponseSchema,
  UpdateRelocationRequestSchema,
} from "@slj/contracts";
import type { RelocationProfile } from "../../modules/relocation/ports.js";
import { OnboardingRequiredError } from "../../shared/errors.js";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

function toResponse(profile: RelocationProfile, currency: string): RelocationResponse {
  return {
    origin: profile.origin,
    destination: profile.destination,
    arrivalDate: profile.arrivalDate,
    arrivalTime: profile.arrivalTime,
    monthlyBudgetMinor: profile.monthlyBudgetMinor,
    housingStatus: profile.housingStatus,
    housingBudgetMinor: profile.housingBudgetMinor,
    transportPrefs: profile.transportPrefs,
    homeLabel: profile.homeLabel,
    intake: profile.intake,
    currency,
    onboardingCompletedAt:
      profile.onboardingCompletedAt === null
        ? null
        : new Date(profile.onboardingCompletedAt).toISOString(),
  };
}

const errors = {
  401: {
    content: { "application/json": { schema: ErrorEnvelopeSchema } },
    description: "Signed out",
  },
  422: { content: { "application/json": { schema: ErrorEnvelopeSchema } }, description: "Invalid" },
};

const onboardingRoute = createRoute({
  method: "put",
  path: "/api/v1/onboarding",
  middleware: [requireSession] as const,
  request: {
    body: { content: { "application/json": { schema: OnboardingRequestSchema } }, required: true },
  },
  responses: {
    200: {
      content: { "application/json": { schema: RelocationResponseSchema } },
      description: "The saved relocation profile",
    },
    ...errors,
  },
});

const relocationRoute = createRoute({
  method: "get",
  path: "/api/v1/relocation",
  middleware: [requireSession] as const,
  responses: {
    200: {
      content: { "application/json": { schema: RelocationResponseSchema } },
      description: "The caller's relocation profile",
    },
    401: errors[401],
    409: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "ONBOARDING_REQUIRED",
    },
  },
});

const updateRoute = createRoute({
  method: "patch",
  path: "/api/v1/relocation",
  middleware: [requireSession] as const,
  request: {
    body: {
      content: { "application/json": { schema: UpdateRelocationRequestSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { "application/json": { schema: RelocationResponseSchema } },
      description: "The updated relocation profile",
    },
    ...errors,
    409: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "ONBOARDING_REQUIRED",
    },
  },
});

export function registerRelocationRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(onboardingRoute, async (c) => {
    const { profile, preferences } = await c.var.container.onboarding.complete(
      c.var.userId,
      c.req.valid("json"),
    );
    return c.json(toResponse(profile, preferences.currency), 200);
  });

  app.openapi(relocationRoute, async (c) => {
    const profile = await c.var.container.relocationRepo.findByUser(c.var.userId);
    if (profile === null) {
      throw new OnboardingRequiredError();
    }
    const prefs = await c.var.container.profileRepo.get(c.var.userId);
    return c.json(toResponse(profile, prefs.currency), 200);
  });

  app.openapi(updateRoute, async (c) => {
    const { profile, preferences } = await c.var.container.relocation.update(
      c.var.userId,
      c.req.valid("json"),
    );
    return c.json(toResponse(profile, preferences.currency), 200);
  });
}
