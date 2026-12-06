import type { MiddlewareHandler } from "hono";
import { ForbiddenError } from "../../shared/errors.js";
import type { AppBindings } from "../bindings.js";

export const FRESH_SESSION_MS = 24 * 60 * 60 * 1000;

/**
 * Sensitive actions (export, deletion) need a sign-in from the last 24 hours. Guests have no
 * sign-in to repeat: the guest session is the only proof they hold, so it is accepted as is.
 */
export const requireFreshSession: MiddlewareHandler<AppBindings> = async (c, next) => {
  if (!c.var.sessionUser.isGuest) {
    const age = c.var.container.clock.now() - c.var.sessionCreatedAt;
    if (age > FRESH_SESSION_MS) {
      throw new ForbiddenError("Sign in again to continue", { reason: "FRESH_SESSION_REQUIRED" });
    }
  }
  await next();
};
