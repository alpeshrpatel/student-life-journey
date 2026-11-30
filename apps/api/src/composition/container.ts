import type { Clock, IdGenerator } from "@slj/domain";
import type { ExecutionContext } from "hono";
import { type AppEnv, parseEnv } from "../config/env.js";
import { type Auth, createAuth } from "../infra/auth/auth.js";
import { BetterAuthSessionResolver } from "../infra/auth/session-resolver.js";
import { createDb, type Db } from "../infra/db/client.js";
import { countingD1 } from "../infra/db/counting-d1.js";
import { DrizzleRelocationRepository } from "../infra/db/repositories/relocation-repository.js";
import type { SessionResolver } from "../modules/identity/ports.js";
import { OnboardingService } from "../modules/relocation/onboarding-service.js";
import type { RelocationRepository } from "../modules/relocation/ports.js";
import { systemClock } from "../shared/clock.js";
import { uuidGenerator } from "../shared/ids.js";

export interface Container {
  env: AppEnv;
  db: Db;
  clock: Clock;
  ids: IdGenerator;
  relocationRepo: RelocationRepository;
  onboarding: OnboardingService;
  /** Better Auth for this request; built on first access. */
  readonly auth: Auth;
  readonly sessions: SessionResolver;
  dbCalls(): number;
}

/** Composition root: wires the validated config and infrastructure for one request. */
export function buildContainer(rawEnv: Env, ctx: ExecutionContext): Container {
  void ctx; // reserved for `ctx.waitUntil` once background work exists
  const env = parseEnv({ ...rawEnv });
  const counting = countingD1(rawEnv.DB);
  const db = createDb(counting.d1);
  let auth: Auth | undefined;
  const relocationRepo = new DrizzleRelocationRepository(db);
  return {
    env,
    db,
    clock: systemClock,
    ids: uuidGenerator,
    relocationRepo,
    onboarding: new OnboardingService(relocationRepo, systemClock),
    get auth(): Auth {
      auth ??= createAuth(env, db);
      return auth;
    },
    get sessions(): SessionResolver {
      return new BetterAuthSessionResolver(this.auth);
    },
    dbCalls: () => counting.calls(),
  };
}
