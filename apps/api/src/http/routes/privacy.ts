import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { DataExportSchema, DeleteAccountRequestSchema, ErrorEnvelopeSchema } from "@slj/contracts";
import type { AppBindings } from "../bindings.js";
import { requireFreshSession } from "../middleware/fresh-session.js";
import { requireSession } from "../middleware/session.js";

const envelope = (description: string) => ({
  content: { "application/json": { schema: ErrorEnvelopeSchema } },
  description,
});

const exportRoute = createRoute({
  method: "post",
  path: "/api/v1/me/export",
  middleware: [requireSession, requireFreshSession] as const,
  responses: {
    200: {
      content: { "application/json": { schema: DataExportSchema } },
      description: "Everything stored about the caller, as a file",
    },
    401: envelope("Signed out"),
    403: envelope("Sign in again first"),
    429: envelope("Three exports a day"),
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/api/v1/me",
  middleware: [requireSession, requireFreshSession] as const,
  request: {
    body: {
      content: { "application/json": { schema: DeleteAccountRequestSchema } },
      required: true,
    },
  },
  responses: {
    204: { description: "The account and all its data are gone" },
    401: envelope("Signed out"),
    403: envelope("Sign in again first"),
    422: envelope("Confirmation missing"),
  },
});

/** Cookies Better Auth sets; cleared on deletion so the browser stops sending a dead session. */
const SESSION_COOKIES = ["better-auth.session_token", "better-auth.session_data"];

export function registerPrivacyRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(exportRoute, async (c) => {
    const { container, userId, sessionUser, userCreatedAt } = c.var;
    await container.budget.enforce(userId, "exports");
    const data = await container.dataRights.exportFor({
      id: userId,
      email: sessionUser.email,
      isGuest: sessionUser.isGuest === true,
      createdAt: userCreatedAt,
    });
    const day = new Date(container.clock.now()).toISOString().slice(0, 10);
    c.header("content-disposition", `attachment; filename="landed-data-${day}.json"`);
    c.header("cache-control", "no-store");
    return c.json(data, 200);
  });

  app.openapi(deleteRoute, async (c) => {
    await c.var.container.dataRights.deleteAccount(c.var.userId);
    const secure = c.var.container.env.APP_BASE_URL.startsWith("https:");
    for (const name of SESSION_COOKIES) {
      for (const prefix of secure ? ["__Secure-", ""] : [""]) {
        c.header(
          "set-cookie",
          `${prefix}${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`,
          { append: true },
        );
      }
    }
    return c.body(null, 204);
  });
}
