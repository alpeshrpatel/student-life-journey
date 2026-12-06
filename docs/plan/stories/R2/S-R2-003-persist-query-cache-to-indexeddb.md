# S-R2-003 — Persist query cache to IndexedDB

**Status:** DONE · pr pending · commit `918bfd8`   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Offline and Install |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P0 |
| Depends on | S-R1-065, S-R1-095 |
| Blocks | S-R2-004, S-R2-005, S-R2-007 |
| Executor tier | Tier-2 — persistence with per-user isolation |
| Platforms | web, mobile, desktop |
| Parallel-safe with | S-R2-001, S-R2-002, S-R2-009 to S-R2-013, S-R2-018, S-R2-022 |

## 1. Why
Offline, the mover must still see their dashboard, plan, tasks, saved places and housing options — the last synced copy (ADR-0014, rule 1).

## 2. Context pack
- Relevant docs: `docs/plan/adr/ADR-0014-offline-and-sync-strategy.md` (rules 1, 2, 6, 7, 8).
- **Files to read first:** `apps/web/src/app/providers.tsx`, `apps/web/src/app/session.tsx`, `apps/web/src/lib/query-keys.ts`.
- **Files to create:** `apps/web/src/lib/query-persistence.ts`, `apps/web/src/lib/query-persistence.test.ts`.
- **Files to modify:** `apps/web/src/app/providers.tsx`, `apps/web/src/app/session.tsx` (clear on sign-out and on user change), `apps/web/package.json` (`@tanstack/react-query-persist-client`, `@tanstack/query-async-storage-persister`, `idb-keyval`).
- **Files you must NOT touch:** query hooks.
- Env vars: none.

## 3. Design notes
```ts
export const PERSIST_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** Query-key prefixes that may be written to disk. Everything else stays in memory. */
export const PERSISTED_PREFIXES = [["me"], ["dashboard"], ["plan"], ["tasks"], ["relocation"], ["housing", "options"], ["places", "saved"], ["places", "essential"]] as const;
export function createPersister(userId: string): Persister;         // idb-keyval store "slj-cache", key `rq:${userId}`
export function shouldPersistQuery(query: { queryKey: readonly unknown[]; state: { status: string } }): boolean;
export function clearPersistedCache(userId?: string): Promise<void>; // one user, or everything when omitted
```

- `PersistQueryClientProvider` with `persistOptions: { persister, maxAge: PERSIST_MAX_AGE_MS, buster: __APP_VERSION__, dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery } }`. `gcTime` for the query client becomes 7 days (must be ≥ `maxAge`).
- The persister is created only when a user is signed in and is keyed by the user ID; signed-out state uses the plain provider. A different user on the same device never reads another user's cache.
- **Never persisted:** `["concierge"]` (messages), `["config"]`, `["geo"]`, anything in an error state, and the session itself. No tokens are ever written to IndexedDB (ADR-0006).
- `networkMode: "offlineFirst"` as the default for queries and mutations.
- Sign-out: `await clearPersistedCache(userId)` before `queryClient.clear()`. Account deletion (S-R2-020) calls `clearPersistedCache()` with no argument.
- Staleness label: export `export function useDataAge(queryKey): { ageMinutes: number | null }` (from `dataUpdatedAt`) for S-R2-005.
- Storage failure (private mode, quota): catch and continue without persistence; log once to Sentry as a warning tagged `persist_unavailable`.
- Edge cases: app version change → `buster` discards the old cache; clock skew does not matter (age is relative on one device).

## 4. Steps
1. Module with tests using `fake-indexeddb` (devDependency).
2. Wire the provider; sign-out clearing.
3. Manual check: load, go offline, reload → data visible.
4. Commit: `feat(web): persist query cache to IndexedDB (S-R2-003)`.

## 5. Acceptance criteria
- AC1: Given a signed-in user who has loaded the dashboard, when the app is reloaded offline, then the dashboard renders from the persisted cache.
- AC2: Given user A's persisted cache, when user B signs in on the same browser, then B never sees A's data and A's cache entry is removed at A's sign-out.
- AC3 (negative): Given the persisted payload, then it contains no key starting with `["concierge"]`, no error-state query and no session token (assert by serialising and searching for a marker token).
- AC4: Given a new `__APP_VERSION__`, then the old persisted cache is discarded on start.
- AC5 (negative): Given IndexedDB unavailable, then the app still works online without throwing.

## 6. Tests to write
`query-persistence.test.ts`: `shouldPersistQuery` table; AC2–AC5 with `fake-indexeddb`.

## 7. Verification commands
```bash
pnpm --filter @slj/web test && pnpm size    # expected: pass, bundle within budget
pnpm typecheck && pnpm lint                 # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- You are about to persist with `localStorage` or to add a local database (SQLite, RxDB, PowerSync): stop — rejected in ADR-0014.

## 10. Rollback / undo note
`git revert`; old caches are ignored and expire.

## 11. Out of scope
Queued mutations (`S-R2-004`); offline UI (`S-R2-005`).

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-06, branch claude/project-thread-ano3pi, commit 918bfd8, PR: the R2 release PR (see PROGRESS_LOG.md).

### What changed
The main screens' data (me, dashboard, plan, tasks, move details, housing options, saved and essential places) is saved on the device, per account, for 7 days, so the app opens with data offline. Chat, config and geocoding are never saved, and nothing in an error state.

### Where to look
- apps/web/src/lib/offline/persist.ts
- apps/web/src/app/providers.tsx (PersistQueryClientProvider, gcTime 7 days, buster = build version)
- apps/web/src/app/session.tsx (sign-out clears the account's copy)
- apps/web/src/lib/mutations/use-delete-account.ts (account deletion clears everything)
- apps/web/src/lib/offline/persist.test.ts

### Decisions and why
- The copy is keyed by account ID and nothing is written until /me is in the cache. The device remembers the last account's ID in localStorage (not a secret) to know which copy to open before /me answers.
- Queries keep TanStack's default network mode instead of offlineFirst: offline they pause and show their saved data, with no error flash and no failed request.

### Verification
| Command | Result |
|---|---|
| pnpm --filter @slj/web test | 421 passed (30 new: manifest 5, persist 8, offline bar 4, update bar 3, install bar 7, query boundary 3) |
| pnpm --filter @slj/api test | 340 passed (CSP test updated for worker-src and manifest-src) |
| pnpm lint; pnpm -r typecheck; pnpm depcruise | clean; no dependency violations |
| pnpm --filter @slj/web build | sw.js and 67 precache entries (1.1 MB); first-load JS 84 kB gzip for the entry chunk |
| playwright e2e/offline.spec.ts against the built app on the local Worker | 1 passed: dashboard reopens offline with its photo, offline bar shows, a never-opened screen shows the offline block, bar clears when back online |
| Not run: a real phone install, iOS Add to Home Screen, Lighthouse PWA audit | need a device or a deployed HTTPS URL |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| AC1 dashboard renders offline after reload | met | Playwright check and e2e/offline.spec.ts |
| AC2 another account never reads this copy; sign-out removes it | met | persist.test.ts |
| AC3 no chat, error or token in what is written | met | persist.test.ts searches the written payload for a marker |
| AC4 new build discards the old copy | met by configuration | buster is the build version; behaviour is the library's |
| AC5 blocked storage does not throw | met | persist.test.ts |

### Deviations from the story
- networkMode stays online (see decisions).
- useDataAge is exported but only the offline bar's last-synced time is shown; per-screen Updated lines are not built.

### Follow-ups for the founder
None.

### Re-check and rollback
DevTools > Application > IndexedDB > slj-cache. Roll back: revert; old copies are harmless and expire.

### History
- 2026-12-06 — status -> IN PROGRESS
- 2026-12-06 — status -> DONE (commit 918bfd8)
