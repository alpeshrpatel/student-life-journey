import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { ErrorEnvelopeSchema, MeResponseSchema, UpdateMeRequestSchema } from "@slj/contracts";
import type { MeResponse } from "@slj/contracts";
import { LEGAL_VERSIONS } from "../../config/legal.js";
import type { Profile } from "../../modules/identity/ports.js";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

function toProfileDto(profile: Profile): MeResponse["profile"] {
  return {
    displayName: profile.displayName,
    contactEmail: profile.contactEmail,
    locale: profile.locale,
    currency: profile.currency,
    units: profile.units,
    analyticsConsent: profile.analyticsConsent,
  };
}

function toLegal(profile: Profile): MeResponse["legal"] {
  return {
    ageConfirmed: profile.ageConfirmedAt !== null,
    needsAcceptance:
      profile.termsVersion !== LEGAL_VERSIONS.termsVersion ||
      profile.privacyVersion !== LEGAL_VERSIONS.privacyVersion,
  };
}

const signedOut = {
  content: { "application/json": { schema: ErrorEnvelopeSchema } },
  description: "Signed out",
};

const meRoute = createRoute({
  method: "get",
  path: "/api/v1/me",
  middleware: [requireSession] as const,
  responses: {
    200: {
      content: { "application/json": { schema: MeResponseSchema } },
      description: "The caller",
    },
    401: signedOut,
  },
});

const updateMeRoute = createRoute({
  method: "patch",
  path: "/api/v1/me",
  middleware: [requireSession] as const,
  request: {
    body: { content: { "application/json": { schema: UpdateMeRequestSchema } }, required: true },
  },
  responses: {
    200: {
      content: { "application/json": { schema: MeResponseSchema } },
      description: "The caller with the updated preferences",
    },
    401: signedOut,
    422: {
      content: { "application/json": { schema: ErrorEnvelopeSchema } },
      description: "Invalid",
    },
  },
});

export function registerMeRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(meRoute, async (c) => {
    const { profile, onboarded } = await c.var.container.profiles.getWithOnboarded(c.var.userId);
    return c.json(
      {
        user: c.var.sessionUser,
        onboarded,
        profile: toProfileDto(profile),
        legal: toLegal(profile),
      },
      200,
    );
  });

  app.openapi(updateMeRoute, async (c) => {
    const { profile, onboarded } = await c.var.container.profiles.update(
      c.var.userId,
      c.req.valid("json"),
    );
    return c.json(
      {
        user: c.var.sessionUser,
        onboarded,
        profile: toProfileDto(profile),
        legal: toLegal(profile),
      },
      200,
    );
  });
}
