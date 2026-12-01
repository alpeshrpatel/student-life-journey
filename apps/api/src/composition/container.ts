import type { Clock, IdGenerator } from "@slj/domain";
import type { ExecutionContext } from "hono";
import { type AppEnv, parseEnv } from "../config/env.js";
import { type Auth, createAuth } from "../infra/auth/auth.js";
import { BetterAuthSessionResolver } from "../infra/auth/session-resolver.js";
import { createDb, type Db } from "../infra/db/client.js";
import { countingD1 } from "../infra/db/counting-d1.js";
import { DrizzleRelocationRepository } from "../infra/db/repositories/relocation-repository.js";
import { createUnitOfWork, type UnitOfWork } from "../infra/db/unit-of-work.js";
import type { SessionResolver } from "../modules/identity/ports.js";
import { HousingService } from "../modules/housing/housing-service.js";
import { DashboardService } from "../modules/planning/dashboard-service.js";
import { OnboardingService } from "../modules/relocation/onboarding-service.js";
import type { RelocationRepository } from "../modules/relocation/ports.js";
import { systemClock } from "../shared/clock.js";
import { uuidGenerator } from "../shared/ids.js";

export interface Container {
  env: AppEnv;
  db: Db;
  /** A fresh unit of work (one atomic D1 batch) for this request. */
  uow: () => UnitOfWork;
  clock: Clock;
  ids: IdGenerator;
  relocationRepo: RelocationRepository;
  onboarding: OnboardingService;
  dashboard: DashboardService;
  housing: HousingService;
  /** Better Auth for this request; built on first access. */
  readonly auth: Auth;
  readonly sessions: SessionResolver;
  dbCalls(): number;
}

/** Replacements for tests (for example a fixed clock). */
export interface ContainerOverrides {
  clock?: Clock;
}

/** Composition root: wires the validated config and infrastructure for one request. */
export function buildContainer(
  rawEnv: Env,
  ctx: ExecutionContext,
  overrides: ContainerOverrides = {},
): Container {
  void ctx; // reserved for `ctx.waitUntil` once background work exists
  const env = parseEnv({ ...rawEnv });
  const counting = countingD1(rawEnv.DB);
  const db = createDb(counting.d1);
  let auth: Auth | undefined;
  const relocationRepo = new DrizzleRelocationRepository(db);
  const clock = overrides.clock ?? systemClock;
  return {
    env,
    db,
    uow: () => createUnitOfWork(db),
    clock,
    ids: uuidGenerator,
    relocationRepo,
    onboarding: new OnboardingService(relocationRepo, clock),
    dashboard: new DashboardService(relocationRepo, clock),
    housing: new HousingService(relocationRepo),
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
