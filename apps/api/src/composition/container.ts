import type { Clock, IdGenerator } from "@slj/domain";
import type { ExecutionContext } from "hono";
import { type AppEnv, parseEnv } from "../config/env.js";
import type { Flags } from "../config/flags.js";
import { type Auth, createAuth } from "../infra/auth/auth.js";
import { BetterAuthSessionResolver } from "../infra/auth/session-resolver.js";
import { createDb, type Db } from "../infra/db/client.js";
import { countingD1 } from "../infra/db/counting-d1.js";
import { DrizzleFeedbackRepository } from "../infra/db/repositories/feedback-repository.js";
import { FeedbackService } from "../modules/feedback/feedback-service.js";
import {
  type NotificationRepository,
  NotificationService,
} from "../modules/notifications/notification-service.js";
import { DrizzleNotificationRepository } from "../infra/db/repositories/notification-repository.js";
import { DrizzleAuditRepository } from "../infra/db/repositories/audit-repository.js";
import { DrizzleUserDataRepository } from "../infra/db/repositories/user-data-repository.js";
import { DrizzleSavedPlaceRepository } from "../infra/db/repositories/saved-place-repository.js";
import { DrizzleHousingOptionRepository } from "../infra/db/repositories/housing-option-repository.js";
import { DrizzleIdempotencyRepository } from "../infra/db/repositories/idempotency-repository.js";
import { DrizzleOnboardingSnapshotReader } from "../infra/db/repositories/onboarding-snapshot-reader.js";
import { DrizzleProfileRepository } from "../infra/db/repositories/profile-repository.js";
import { DrizzleOutboxRepository } from "../infra/db/repositories/outbox-repository.js";
import { DrizzlePlanRepository } from "../infra/db/repositories/plan-repository.js";
import { DrizzleRelocationRepository } from "../infra/db/repositories/relocation-repository.js";
import { DrizzleTaskRepository } from "../infra/db/repositories/task-repository.js";
import { DrizzleGeocodeCache } from "../infra/db/repositories/geocode-cache-repository.js";
import { DrizzleConversationRepository } from "../infra/db/repositories/conversation-repository.js";
import { DrizzleAiCallRepository } from "../infra/db/repositories/ai-call-repository.js";
import { DrizzleUsageRepository } from "../infra/db/repositories/usage-repository.js";
import { DrizzleUserContextReader } from "../infra/db/repositories/user-context-reader.js";
import { createUnitOfWork, type DbUnitOfWork } from "../infra/db/unit-of-work.js";
import { createEventBus, type EventBus } from "../modules/events/event-bus.js";
import { registerHandlers } from "../modules/events/handlers/index.js";
import {
  createOutboxDispatcher,
  type OutboxDispatcher,
} from "../modules/events/outbox-dispatcher.js";
import type { OutboxRepository } from "../modules/events/ports.js";
import type { IdempotencyRepository } from "../modules/idempotency/ports.js";
import type { ProfileRepository, SessionResolver } from "../modules/identity/ports.js";
import { moveGuestData } from "../infra/db/repositories/guest-link-repository.js";
import { AuditService } from "../modules/identity/audit-service.js";
import { DataRightsService } from "../modules/identity/data-rights-service.js";
import { ProfileService } from "../modules/identity/profile-service.js";
import { D1BudgetService } from "../modules/usage/budget-service.js";
import type { ConversationRepository } from "../modules/concierge/ports.js";
import type { AiCallRepository } from "../modules/usage/ai-call-ports.js";
import type { BudgetService, UsageRepository } from "../modules/usage/ports.js";
import { HousingService } from "../modules/housing/housing-service.js";
import { DashboardService } from "../modules/planning/dashboard-service.js";
import { PlanService } from "../modules/planning/plan-service.js";
import { TaskService } from "../modules/planning/task-service.js";
import { UserContextService } from "../modules/planning/user-context-service.js";
import type { PlanRepository, TaskRepository } from "../modules/planning/ports.js";
import { OnboardingService } from "../modules/relocation/onboarding-service.js";
import type { RelocationRepository } from "../modules/relocation/ports.js";
import { RelocationService } from "../modules/relocation/relocation-service.js";
import { DrizzlePlaceCache } from "../infra/db/repositories/place-cache-repository.js";
import { DemoGeocoder, DemoPlacesProvider } from "../infra/geo/demo-providers.js";
import { GeoapifyPlacesProvider } from "../infra/geo/geoapify-places.js";
import { CachedPlaces } from "../modules/places/cached-places.js";
import { PlacesService } from "../modules/places/places-service.js";
import { GeoapifyGeocoder } from "../infra/geo/geoapify-geocoder.js";
import { GeoService } from "../modules/places/geo-service.js";
import { consoleLogger } from "../shared/logger.js";
import { systemClock } from "../shared/clock.js";
import { uuidGenerator } from "../shared/ids.js";

export interface Container {
  env: AppEnv;
  db: Db;
  /** A fresh unit of work (one atomic D1 batch) for this request. */
  uow: () => DbUnitOfWork;
  clock: Clock;
  ids: IdGenerator;
  relocationRepo: RelocationRepository;
  profileRepo: ProfileRepository;
  profiles: ProfileService;
  /** Append-only record of sensitive actions, keyed by a hash of the user id. */
  audit: AuditService;
  /** Messages people send from inside the app. */
  feedback: FeedbackService;
  /** Reminders shown in the bell. */
  notifications: NotificationService;
  notificationRepo: NotificationRepository;
  /** Download and delete everything about one person. */
  dataRights: DataRightsService;
  taskRepo: TaskRepository;
  planRepo: PlanRepository;
  /** Publishes domain events into the caller's unit of work (transactional outbox). */
  events: EventBus;
  outbox: OutboxRepository;
  dispatcher: OutboxDispatcher<Container>;
  idempotency: IdempotencyRepository;
  plans: PlanService;
  userContext: UserContextService;
  tasks: TaskService;
  onboarding: OnboardingService;
  relocation: RelocationService;
  dashboard: DashboardService;
  housing: HousingService;
  usageRepo: UsageRepository;
  aiCallRepo: AiCallRepository;
  conversations: ConversationRepository;
  /** Geocoding with a cache and a daily credit gate; demo cities when no key is set. */
  geo: GeoService;
  /** Place search with a grid-cell cache; demo places when no key is set. */
  places: CachedPlaces;
  placesService: PlacesService;
  /** Daily limits and the AI cost budget, counted in D1. */
  budget: BudgetService;
  /** Better Auth for this request; built on first access. */
  readonly auth: Auth;
  readonly sessions: SessionResolver;
  dbCalls(): number;
}

/** Replacements for tests (for example a fixed clock). */
export interface ContainerOverrides {
  clock?: Clock;
  /** Feature flags to force on top of the `FLAGS` variable. */
  flags?: Partial<Flags>;
}

/** Composition root: wires the validated config and infrastructure for one request. */
export function buildContainer(
  rawEnv: Env,
  ctx: ExecutionContext,
  overrides: ContainerOverrides = {},
): Container {
  void ctx; // background work is scheduled with c.executionCtx in app.ts
  const env = parseEnv({ ...rawEnv });
  const counting = countingD1(rawEnv.DB);
  const db = createDb(counting.d1);
  let auth: Auth | undefined;
  const relocationRepo = new DrizzleRelocationRepository(db);
  const notificationRepo = new DrizzleNotificationRepository(db);
  const clock = overrides.clock ?? systemClock;
  const outboxRepo = new DrizzleOutboxRepository(db);
  const dispatcher = createOutboxDispatcher<Container>(outboxRepo, clock, () => container);
  registerHandlers(dispatcher);
  const taskRepo = new DrizzleTaskRepository(db);
  const planRepo = new DrizzlePlanRepository(db);
  const events = createEventBus(outboxRepo, clock, uuidGenerator);
  const uow = () => createUnitOfWork(db);
  const snapshots = new DrizzleOnboardingSnapshotReader(db);
  const profileRepo = new DrizzleProfileRepository(db);
  const audit = new AuditService({
    repo: new DrizzleAuditRepository(db),
    secret: env.BETTER_AUTH_SECRET,
    clock,
    ids: uuidGenerator,
    uow,
    warn: (error) =>
      consoleLogger.log("warn", {
        event: "audit.failed",
        error: error instanceof Error ? error.message : String(error),
      }),
  });
  const userContext = new UserContextService(new DrizzleUserContextReader(db), clock);
  const plans = new PlanService({
    tasks: taskRepo,
    plans: planRepo,
    snapshots,
    events,
    uow,
    clock,
    ids: uuidGenerator,
  });
  const usageRepo = new DrizzleUsageRepository(db);
  const aiCallRepo = new DrizzleAiCallRepository(db);
  const budget = new D1BudgetService({
    repo: usageRepo,
    clock,
    monthlyBudgetUsd: env.AI_MONTHLY_BUDGET_USD,
  });
  const live = env.GEOAPIFY_API_KEY !== undefined && env.flags.placesLiveEnabled;
  const geo = new GeoService({
    geocoder: live
      ? new GeoapifyGeocoder({ apiKey: env.GEOAPIFY_API_KEY ?? "", fetch: (...a) => fetch(...a) })
      : new DemoGeocoder(),
    cache: new DrizzleGeocodeCache(db),
    budget,
    clock,
    logger: consoleLogger,
  });
  const places = new CachedPlaces({
    provider: live
      ? new GeoapifyPlacesProvider({
          apiKey: env.GEOAPIFY_API_KEY ?? "",
          fetch: (...a) => fetch(...a),
        })
      : new DemoPlacesProvider(),
    cache: new DrizzlePlaceCache(db),
    budget,
    clock,
    logger: consoleLogger,
  });
  const container: Container = {
    env,
    db,
    uow,
    clock,
    ids: uuidGenerator,
    relocationRepo,
    profileRepo,
    profiles: new ProfileService({ repo: profileRepo, uow, clock, audit }),
    audit,
    feedback: new FeedbackService({
      repo: new DrizzleFeedbackRepository(db),
      budget,
      clock,
      ids: uuidGenerator,
    }),
    notificationRepo,
    notifications: new NotificationService({
      repo: notificationRepo,
      clock,
      ids: uuidGenerator,
    }),
    dataRights: new DataRightsService({
      data: new DrizzleUserDataRepository(db),
      audit,
      uow,
      clock,
    }),
    taskRepo,
    planRepo,
    events,
    outbox: outboxRepo,
    dispatcher,
    idempotency: new DrizzleIdempotencyRepository(db),
    plans,
    userContext,
    tasks: new TaskService({
      tasks: taskRepo,
      relocation: relocationRepo,
      events,
      uow,
      clock,
      ids: uuidGenerator,
    }),
    onboarding: new OnboardingService({
      repo: relocationRepo,
      profiles: profileRepo,
      snapshots,
      plans,
      events,
      uow,
      clock,
    }),
    relocation: new RelocationService({
      repo: relocationRepo,
      snapshots,
      plans,
      events,
      uow,
      clock,
    }),
    dashboard: new DashboardService(userContext, { ...env.flags, ...overrides.flags }, plans),
    usageRepo,
    aiCallRepo,
    conversations: new DrizzleConversationRepository(db),
    geo,
    places,
    placesService: new PlacesService({
      relocation: relocationRepo,
      places,
      budget,
      saved: new DrizzleSavedPlaceRepository(db),
      clock,
    }),
    budget,
    housing: new HousingService({
      options: new DrizzleHousingOptionRepository(db),
      uow,
      clock,
      ids: uuidGenerator,
    }),
    get auth(): Auth {
      auth ??= createAuth(env, db, {
        onSessionCreated: (userId) =>
          audit.record({ userId, action: "sign_in", meta: { platform: "web" } }),
        onGuestLinked: async (guestId, accountId) => {
          try {
            const { moved } = await moveGuestData(db, guestId, accountId);
            await audit.record({
              userId: accountId,
              action: "account_linked",
              meta: { from: "guest", moved },
            });
          } catch (error) {
            consoleLogger.log("error", {
              event: "guest_link.failed",
              error: error instanceof Error ? error.message : String(error),
            });
          }
        },
      });
      return auth;
    },
    get sessions(): SessionResolver {
      return new BetterAuthSessionResolver(this.auth);
    },
    dbCalls: () => counting.calls(),
  };
  return container;
}
