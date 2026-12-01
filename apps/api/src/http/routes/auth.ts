import type { OpenAPIHono } from "@hono/zod-openapi";
import type { AppBindings } from "../bindings.js";

/** Hands every `/api/auth/*` request to Better Auth. Register before any catch-all. */
export function registerAuthRoutes(app: OpenAPIHono<AppBindings>): void {
  app.all("/api/auth/*", (c) => c.var.container.auth.handler(c.req.raw));
}
