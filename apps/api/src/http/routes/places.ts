import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import {
  ErrorEnvelopeSchema,
  EssentialPlacesQuerySchema,
  EssentialPlacesResponseSchema,
  SavePlaceRequestSchema,
  SavedPlaceParamsSchema,
  SavedPlaceSchema,
  SavedPlacesResponseSchema,
} from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { requireSession } from "../middleware/session.js";

const envelope = (description: string) => ({
  content: { "application/json": { schema: ErrorEnvelopeSchema } },
  description,
});

const essentialRoute = createRoute({
  method: "get",
  path: "/api/v1/places/essential",
  middleware: [requireSession] as const,
  request: { query: EssentialPlacesQuerySchema },
  responses: {
    200: {
      content: { "application/json": { schema: EssentialPlacesResponseSchema } },
      description: "Nearby essentials with distance and source",
    },
    401: envelope("Signed out"),
    409: envelope("ONBOARDING_REQUIRED"),
    422: envelope("Unknown category"),
  },
});

const listSavedRoute = createRoute({
  method: "get",
  path: "/api/v1/places/saved",
  middleware: [requireSession] as const,
  responses: {
    200: {
      content: { "application/json": { schema: SavedPlacesResponseSchema } },
      description: "Saved places, newest first",
    },
    401: envelope("Signed out"),
  },
});

const savePlaceRoute = createRoute({
  method: "post",
  path: "/api/v1/places/saved",
  middleware: [requireSession] as const,
  request: {
    body: { content: { "application/json": { schema: SavePlaceRequestSchema } }, required: true },
  },
  responses: {
    200: {
      content: { "application/json": { schema: SavedPlaceSchema } },
      description: "Already saved: the existing place",
    },
    201: {
      content: { "application/json": { schema: SavedPlaceSchema } },
      description: "Saved",
    },
    401: envelope("Signed out"),
    409: envelope("50 places already saved"),
    422: envelope("Invalid place"),
  },
});

const removeSavedRoute = createRoute({
  method: "delete",
  path: "/api/v1/places/saved/{id}",
  middleware: [requireSession] as const,
  request: { params: SavedPlaceParamsSchema },
  responses: {
    204: { description: "Removed" },
    401: envelope("Signed out"),
    404: envelope("No such saved place for this user"),
  },
});

export function registerPlacesRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(essentialRoute, async (c) => {
    const { category } = c.req.valid("query");
    const body = await c.var.container.placesService.essential(c.var.sessionUser, category);
    return c.json(body, 200);
  });

  app.openapi(listSavedRoute, async (c) => {
    return c.json(await c.var.container.placesService.listSaved(c.var.userId), 200);
  });

  app.openapi(savePlaceRoute, async (c) => {
    const { place, created } = await c.var.container.placesService.save(
      c.var.userId,
      c.req.valid("json"),
    );
    return created ? c.json(place, 201) : c.json(place, 200);
  });

  app.openapi(removeSavedRoute, async (c) => {
    await c.var.container.placesService.removeSaved(c.var.userId, c.req.valid("param").id);
    return c.body(null, 204);
  });
}
