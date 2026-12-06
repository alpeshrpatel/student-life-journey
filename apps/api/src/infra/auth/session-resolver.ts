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
    const isGuest = user.isAnonymous === true;
    return {
      userId: user.id,
      sessionId: session.id,
      sessionCreatedAt: new Date(session.createdAt).getTime(),
      userCreatedAt: new Date(user.createdAt).getTime(),
      user: {
        id: user.id,
        email: user.email,
        // Better Auth names guests "Anonymous"; the app shows its own wording instead.
        name: isGuest ? null : user.name || null,
        image: user.image ?? null,
        isGuest,
      },
    };
  }
}
