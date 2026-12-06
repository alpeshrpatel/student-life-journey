import type { Container } from "../composition/container.js";
import type { SessionUser } from "../modules/identity/ports.js";

/** Hono environment of the API: Worker bindings and per-request variables. */
export interface AppBindings {
  Bindings: Env;
  Variables: {
    requestId: string;
    container: Container;
    /** Set by `requireSession`. */
    userId: string;
    sessionUser: SessionUser;
    sessionCreatedAt: number;
    userCreatedAt: number;
  };
}
