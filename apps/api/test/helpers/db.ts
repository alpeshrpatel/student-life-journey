import { expect } from "vitest";
import type { NewTask } from "@slj/domain";
import type { PlanRecord } from "../../src/modules/planning/ports.js";
import type { RelocationProfileInput } from "../../src/modules/relocation/ports.js";

const migrationFiles = import.meta.glob<string>("../../migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
});

const BREAKPOINT = "--> statement-breakpoint";

export function migrationStatements(files: Record<string, string>): string[] {
  return Object.keys(files)
    .sort()
    .flatMap((name) => (files[name] ?? "").split(BREAKPOINT))
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0);
}

/** Applies every migration in `apps/api/migrations` with a single `batch()` call. */
export async function applyMigrations(
  d1: D1Database,
  files: Record<string, string> = migrationFiles,
): Promise<void> {
  const statements = migrationStatements(files);
  if (statements.length === 0) {
    return;
  }
  await d1.batch(statements.map((statement) => d1.prepare(statement)));
}

/** Asserts the response reports at most `max` database round trips (`x-db-calls`). */
export function expectDbCalls(res: Response, max: number): void {
  const header = res.headers.get("x-db-calls");
  expect(header).not.toBeNull();
  expect(Number(header)).toBeLessThanOrEqual(max);
}

/** Inserts a `user` row directly and returns its id. */
export async function aUser(d1: D1Database, overrides: { email?: string } = {}): Promise<string> {
  const id = crypto.randomUUID();
  const now = Date.now();
  await d1
    .prepare(
      "INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)",
    )
    .bind(id, "Test User", overrides.email ?? `${id}@example.com`, now, now)
    .run();
  return id;
}

/** A complete, valid relocation profile input; override any field. */
export function aRelocationProfile(
  overrides: Partial<RelocationProfileInput> = {},
): RelocationProfileInput {
  return {
    origin: "Pune, India",
    destination: "Phoenix, USA",
    destinationCountryCode: "US",
    destinationLat: 33.4484,
    destinationLng: -112.074,
    destinationTz: "America/Phoenix",
    arrivalDate: "2026-12-01",
    arrivalTime: "14:30",
    monthlyBudgetMinor: 250_000,
    housingStatus: "SEARCHING",
    housingBudgetMinor: 120_000,
    transportPrefs: ["PUBLIC_TRANSIT"],
    intake: null,
    homeLabel: null,
    homeLat: null,
    homeLng: null,
    onboardingCompletedAt: null,
    ...overrides,
  };
}

/** A valid OPEN baseline task for `userId`; override any field. */
export function aTask(userId: string, overrides: Partial<NewTask> = {}): NewTask {
  const id = crypto.randomUUID();
  const now = Date.now();
  return {
    id,
    userId,
    title: "Get a local SIM",
    reason: "You need a number for everything else",
    priority: "HIGH",
    phase: "FIRST_24_HOURS",
    dayIndex: null,
    category: "CONNECTIVITY",
    status: "OPEN",
    source: "BASELINE",
    templateKey: `test.${id}`,
    estimateMinutes: 30,
    dueDate: "2026-12-01",
    sortOrder: 1,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

/** A baseline plan record (version 1) for `userId`; override any field. */
export function aPlan(userId: string, overrides: Partial<PlanRecord> = {}): PlanRecord {
  return {
    id: crypto.randomUUID(),
    userId,
    version: 1,
    summary: "Your first week in Phoenix",
    generatedBy: "baseline",
    trigger: "onboarding",
    contextHash: "hash",
    createdAt: Date.now(),
    ...overrides,
  };
}

/** The attestation every first-time `PUT /api/v1/onboarding` carries (S-R1-032). */
export const LEGAL_BODY = {
  ageConfirmed: true,
  acceptedTermsVersion: "2026-11-beta",
  acceptedPrivacyVersion: "2026-11-beta",
} as const;
