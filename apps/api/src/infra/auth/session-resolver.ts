import type { ResolvedSession, SessionResolver } from "../../modules/identity/ports.js";
import type { Auth } from "./auth.js";

/** Resolves the session cookie through Better Auth's `getSession`. */
export class BetterAuthSessionResolver implements SessionResolver {
  constructor(private readonly auth: Auth) {}

  async resolve(headers: Headers): Promise<ResolvedSession | null> {
    const result = await this.auth.api.getSession({ headers });
    if (!result) {
      return null;
    }
    const { session, user } = result;
    return {
      userId: user.id,
      sessionId: session.id,
      user: { id: user.id, email: user.email, name: user.name || null, image: user.image ?? null },
    };
  }
}
