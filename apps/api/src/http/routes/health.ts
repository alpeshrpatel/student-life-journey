import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { HealthResponseSchema } from "@slj/contracts";
import pkg from "../../../package.json";
import type { AppBindings } from "../bindings.js";

const healthRoute = createRoute({
  method: "get",
  path: "/api/v1/health",
  responses: {
    200: {
      content: { "application/json": { schema: HealthResponseSchema } },
      description: "ok",
    },
  },
});

export function registerHealthRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(healthRoute, (c) => {
    // Deliberate failure to check error tracking; only the preview environment has it.
    if (c.var.container.env.ENVIRONMENT === "preview" && c.req.query("boom") === "1") {
      throw new Error("Deliberate test error (health?boom=1)");
    }
    // The deploy workflow passes the commit as APP_VERSION; it is absent locally.
    const { APP_VERSION } = c.env as Env & { APP_VERSION?: string };
    const version = APP_VERSION ?? pkg.version;
    return c.json({ status: "ok" as const, version, time: new Date().toISOString() }, 200);
  });
}
