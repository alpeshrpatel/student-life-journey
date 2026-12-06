import type { MiddlewareHandler } from "hono";
import { UnauthenticatedError } from "../../shared/errors.js";
import type { AppBindings } from "../bindings.js";

/** Requires a signed-in caller: sets `c.var.userId` and `c.var.sessionUser`, else 401. */
export const requireSession: MiddlewareHandler<AppBindings> = async (c, next) => {
  const session = await c.var.container.sessions.resolve(c.req.raw.headers);
  if (!session) {
    throw new UnauthenticatedError();
  }
  c.set("userId", session.userId);
  c.set("sessionUser", session.user);
  c.set("sessionCreatedAt", session.sessionCreatedAt);
  c.set("userCreatedAt", session.userCreatedAt);
  await next();
};
