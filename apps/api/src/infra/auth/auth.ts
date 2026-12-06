import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous } from "better-auth/plugins/anonymous";
import { previewTrustedOrigins } from "../../config/origins.js";
import type { AppEnv } from "../../config/env.js";
import type { Db } from "../db/client.js";
import * as authSchema from "../db/schema/auth.js";

export type Auth = ReturnType<typeof createAuth>;

/** Reserved (RFC 2606) so a guest address can never reach a real inbox. */
export const GUEST_EMAIL_DOMAIN = "guest.landed.invalid";

/** Builds the Better Auth instance for one request (it needs the request's D1 binding). */
export interface AuthHooks {
  /** Called after a session is created (sign-in or guest start). Must not throw. */
  onSessionCreated?: (userId: string) => Promise<void>;
  /** A guest signed in to a real account. Move the guest's data; must not throw. */
  onGuestLinked?: (guestId: string, accountId: string) => Promise<void>;
}

export function createAuth(env: AppEnv, db: Db, hooks: AuthHooks = {}) {
  return betterAuth({
    baseURL: env.APP_BASE_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "sqlite", schema: authSchema }),
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
          }
        : {},
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
    trustedOrigins: [env.APP_BASE_URL, ...previewTrustedOrigins(env.APP_BASE_URL)],
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      // Better Auth turns origin checks off when it detects a test runner; keep them on everywhere
      // so tests exercise the same protection as production (S-R0-013 AC4).
      disableOriginCheck: false,
      // One joined query for session + user, so a guarded route spends 1 database call on it.
      database: { joins: true },
    },
    emailAndPassword: { enabled: env.ENVIRONMENT === "dev" || env.ENVIRONMENT === "test" },
    databaseHooks: {
      session: {
        create: {
          after: async (session) => {
            await hooks.onSessionCreated?.(session.userId);
          },
        },
      },
    },
    // Open access (2026-12-05, founder decision): every visitor gets a guest account on first
    // visit, so the whole app works without signing in. Guest emails use a reserved domain that
    // can never receive mail. Google stays configured so sign-in can come back without a migration.
    plugins: [
      anonymous({
        emailDomainName: GUEST_EMAIL_DOMAIN,
        // Better Auth would delete the guest (and its data) right after this hook. Keep it: if the
        // move failed, nothing is lost, and the retention job removes the empty leftover later.
        disableDeleteAnonymousUser: true,
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          await hooks.onGuestLinked?.(anonymousUser.user.id, newUser.user.id);
        },
      }),
    ],
  });
}
