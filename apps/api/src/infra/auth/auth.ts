import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { AppEnv } from "../../config/env.js";
import type { Db } from "../db/client.js";
import * as authSchema from "../db/schema/auth.js";

export type Auth = ReturnType<typeof createAuth>;

/** Builds the Better Auth instance for one request (it needs the request's D1 binding). */
export function createAuth(env: AppEnv, db: Db) {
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
    trustedOrigins: [env.APP_BASE_URL],
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      // Better Auth turns origin checks off when it detects a test runner; keep them on everywhere
      // so tests exercise the same protection as production (S-R0-013 AC4).
      disableOriginCheck: false,
      // One joined query for session + user, so a guarded route spends 1 database call on it.
      database: { joins: true },
    },
    emailAndPassword: { enabled: env.ENVIRONMENT === "dev" || env.ENVIRONMENT === "test" },
  });
}
