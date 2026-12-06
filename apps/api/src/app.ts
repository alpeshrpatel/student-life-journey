import { OpenAPIHono } from "@hono/zod-openapi";
import { createMiddleware } from "hono/factory";
import { buildContainer, type ContainerOverrides } from "./composition/container.js";
import type { AppBindings } from "./http/bindings.js";
import { toErrorResponse } from "./http/middleware/error-handler.js";
import { requestId } from "./http/middleware/request-id.js";
import { originCheck, securityHeaders } from "./http/middleware/security.js";
import { createRequestLogger } from "./http/middleware/request-logger.js";
import { validationHook } from "./http/openapi-hook.js";
import { registerAuthRoutes } from "./http/routes/auth.js";
import { registerDashboardRoutes } from "./http/routes/dashboard.js";
import { registerConfigRoutes } from "./http/routes/config.js";
import { registerHealthRoutes } from "./http/routes/health.js";
import { registerHousingRoutes } from "./http/routes/housing.js";
import { registerGeoRoutes } from "./http/routes/geo.js";
import { registerPlacesRoutes } from "./http/routes/places.js";
import { registerMeRoutes } from "./http/routes/me.js";
import { registerFeedbackRoutes } from "./http/routes/feedback.js";
import { registerNotificationRoutes } from "./http/routes/notifications.js";
import { registerPrivacyRoutes } from "./http/routes/privacy.js";
import { registerRelocationRoutes } from "./http/routes/relocation.js";
import { registerPlanRoutes } from "./http/routes/plan.js";
import { registerTaskRoutes } from "./http/routes/tasks.js";
import { registerTestSupportRoutes } from "./http/routes/test-support.js";
import { parseEnv } from "./config/env.js";
import { NotFoundError } from "./shared/errors.js";
import { consoleLogger, type Logger } from "./shared/logger.js";

export type { AppBindings };

export function buildApp(
  logger: Logger = consoleLogger,
  overrides: ContainerOverrides = {},
): OpenAPIHono<AppBindings> {
  const app = new OpenAPIHono<AppBindings>({ defaultHook: validationHook });
  app.use("*", requestId);
  app.use(
    "*",
    createMiddleware<AppBindings>((c, next) => securityHeaders(parseEnv({ ...c.env }))(c, next)),
  );
  app.use("*", createRequestLogger(logger));
  app.use(
    "*",
    createMiddleware<AppBindings>(async (c, next) => {
      const container = buildContainer(c.env, c.executionCtx, overrides);
      c.set("container", container);
      await originCheck(container.env)(c, next);
      if (container.events.published > 0) {
        // Deliver this request's events after the response; the cron picks up anything left (ADR-0017).
        c.executionCtx.waitUntil(
          container.dispatcher.drain(5).catch((err: unknown) => {
            logger.log("error", {
              event: "outbox.drain_failed",
              error: err instanceof Error ? err.message : String(err),
            });
          }),
        );
      }
      const environment = container.env.ENVIRONMENT;
      if (environment === "dev" || environment === "test") {
        c.res.headers.set("x-db-calls", String(container.dbCalls()));
      }
    }),
  );
  app.onError((err, c) => toErrorResponse(err, c.var.requestId));
  app.notFound((c) => toErrorResponse(new NotFoundError("Route"), c.var.requestId));
  registerAuthRoutes(app);
  registerHealthRoutes(app);
  registerConfigRoutes(app);
  registerMeRoutes(app);
  registerPrivacyRoutes(app);
  registerFeedbackRoutes(app);
  registerNotificationRoutes(app);
  registerRelocationRoutes(app);
  registerDashboardRoutes(app);
  registerHousingRoutes(app);
  registerPlacesRoutes(app);
  registerGeoRoutes(app);
  registerTaskRoutes(app);
  registerPlanRoutes(app);
  // Answers 404 unless ENVIRONMENT is dev or test (checked per request).
  registerTestSupportRoutes(app);
  return app;
}
