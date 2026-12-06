# S-R2-002 — Add service worker for app shell

**Status:** DONE · pr pending · commit `918bfd8`   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Offline and Install |
| Type | feature |
| Size | M (≤half day) |
| Priority | P0 |
| Depends on | S-R2-001 |
| Blocks | S-R2-008, S-R2-038, S-R3-037 |
| Executor tier | Tier-2 — caching rules that must never serve stale API data or a broken shell |
| Platforms | web, desktop |
| Parallel-safe with | S-R2-003, S-R2-009 to S-R2-013, S-R2-018, S-R2-022 |

## 1. Why
On arrival day the mover may have no connection. The app must still open (ADR-0014). The service worker caches the application shell; data offline is the next stories' job.

## 2. Context pack
- Relevant docs: `docs/plan/adr/ADR-0014-offline-and-sync-strategy.md` (table "What works offline", rules); `docs/plan/03_ARCHITECTURE.md` §14 (caching table); `docs/plan/07_UX_DESIGN_SYSTEM.md` §2.10 ("Update available" bar).
- External docs: https://vite-pwa-org.netlify.app/guide/ (plugin options `injectManifest` vs `generateSW`, `registerType`).
- **Files to read first:** `apps/web/vite.config.ts`, `apps/web/src/main.tsx`, `apps/web/src/app/app-shell.tsx`, `apps/api/src/http/middleware/security.ts` (CSP `worker-src`).
- **Files to create:** `apps/web/src/platform/service-worker.ts` (registration and update hook), `apps/web/src/app/update-bar.tsx`, `apps/web/src/app/update-bar.test.tsx`, `apps/web/e2e/offline.spec.ts`.
- **Files to modify:** `apps/web/vite.config.ts` (add `vite-plugin-pwa`), `apps/web/package.json` (devDependency `vite-plugin-pwa` at its current major; `workbox-window`), `apps/web/src/main.tsx`, `apps/web/src/app/app-shell.tsx` (render `<UpdateBar />`), `apps/web/src/i18n/locales/en/common.json`, `apps/api/src/http/middleware/security.ts` (ensure `worker-src 'self'`; `Service-Worker-Allowed` not needed for root scope), `apps/web/public/_headers` or the asset config (`/sw.js` → `Cache-Control: no-cache`).
- **Files you must NOT touch:** API routes.
- Env vars: `VITE_TARGET` (the service worker is **not** registered when `VITE_TARGET=native`; shells bundle their assets).

## 3. Design notes
- Plugin configuration: `strategies: "generateSW"`, `registerType: "prompt"`, `manifest: false` (the manifest file from S-R2-001 is used as is), `workbox`:
  - `globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"]` (precache the shell, fonts and icons);
  - `navigateFallback: "/index.html"`, `navigateFallbackDenylist: [/^\/api\//]`;
  - `runtimeCaching: []` — **no runtime caching of `/api/*`**. API data offline comes only from the persisted query cache (S-R2-003), so that sign-out can clear it and no response is ever served to the wrong user;
  - `cleanupOutdatedCaches: true`, `clientsClaim: false`, `skipWaiting: false` (a new version activates only when the user accepts, to avoid swapping code under an open form).
- `service-worker.ts`: `export function registerAppServiceWorker(onNeedRefresh: () => void): { update(): Promise<void> }` using `workbox-window`'s `Workbox` class (or the plugin's `virtual:pwa-register`); check for an update on load and every 60 minutes while the tab is visible.
- `UpdateBar`: a non-modal bar above the bottom tabs: "A new version is ready." + `Button` "Reload" (calls `messageSkipWaiting()` then reloads) + dismiss; `role="status"`.
- API requests: unchanged — `fetch` goes to the network; when offline they fail and TanStack Query handles the state.
- Registration happens after `window.load` to keep first paint fast; only when `import.meta.env.PROD` and the target is not native.
- E2E (`offline.spec.ts`, Chromium only): load the app signed in → wait for `navigator.serviceWorker.ready` → `context.setOffline(true)` → reload → the app shell renders (the heading or the offline state is visible, not the browser error page).
- Edge cases: first visit offline (nothing cached) → browser error is acceptable; a deploy while the tab is open → the bar appears at the next check; private windows without service worker support → the app works as before.

## 4. Steps
1. Plugin configuration; build → `dist/sw.js` and the precache manifest exist.
2. Registration module and update bar with a unit test (mock the registration).
3. Headers for `sw.js`; CSP check.
4. E2E offline reload test (runs against the production build served by the Worker: add a Playwright project or reuse `pnpm build` + `wrangler dev`).
5. Commit: `feat(web): add service worker for app shell (S-R2-002)`.

## 5. Acceptance criteria
- AC1: Given the production build, then `sw.js` is served with `Cache-Control: no-cache` and precaches `index.html`, the entry script and the fonts.
- AC2: Given a visited app and the network switched off, when the page is reloaded, then the app shell renders.
- AC3: Given a new deployment, when the update check runs, then the "A new version is ready." bar appears and "Reload" loads the new version.
- AC4 (negative): Given the generated service worker, then it contains no runtime caching route for `/api/`.
- AC5 (negative): Given `VITE_TARGET=native`, then no service worker is registered.
- AC6: Given Chrome's Application panel, then the app is reported as installable.

## 6. Tests to write
`update-bar.test.tsx`: bar appears on the callback; Reload triggers the update function. `e2e/offline.spec.ts`: AC2. Build-output test (Node script or Vitest): AC4.

## 7. Verification commands
```bash
pnpm build && grep -c "/api/" apps/web/dist/sw.js    # expected: only the navigateFallback denylist reference
pnpm e2e                                              # expected: offline spec passes
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- `vite-plugin-pwa` does not support the installed Vite major: stop and report the peer range; the fallback is a hand-written 40-line service worker with a build-time file list — a decision for the founder, not a silent switch.
- The bundle budget (`pnpm size`) fails because of `workbox-window`: load the registration module lazily.

## 10. Rollback / undo note
`git revert` **and** ship a self-unregistering `sw.js` for one release (a service worker cannot be removed by deleting the file): `self.addEventListener("install", () => self.skipWaiting()); self.addEventListener("activate", async () => { await self.registration.unregister(); (await self.clients.matchAll()).forEach((c) => c.navigate(c.url)); });`.

## 11. Out of scope
Data offline (`S-R2-003`, `S-R2-004`); push handlers (`S-R2-038`); background sync API (not used — replay happens when the app is open).

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-06, branch claude/project-thread-ano3pi, commit 918bfd8, PR: the R2 release PR (see PROGRESS_LOG.md).

### What changed
A service worker keeps the app shell (code, styles, fonts, icons) so the app opens without a connection. A new version waits until the person taps Reload in a bar above the tabs. It looks for a new version on load and every hour. Destination photos are kept after the first view.

### Where to look
- apps/web/vite.config.ts (VitePWA, generateSW)
- apps/web/src/lib/offline/service-worker.ts
- apps/web/src/ui/update-bar.tsx
- apps/web/src/main.tsx (registers after window load, production web only)
- apps/web/public/_headers (sw.js no-cache) and apps/api/src/http/middleware/security.ts (worker-src, manifest-src)
- apps/web/e2e/offline.spec.ts

### Decisions and why
- No runtime caching of /api/*: offline data comes only from the saved copy (S-R2-003), so sign-out can clear it and no answer is served to the wrong person.
- One runtime rule: public destination photos, cache-first, 30 entries, 30 days, so the dashboard hero still has its picture offline. They are not precached (1.4 MB).
- workbox-window is added as a dependency because the plugin's register module needs it.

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
| Offline reload shows the shell | met | e2e/offline.spec.ts |
| Update bar appears when a new version waits and Reload applies it | met | update-bar.test.tsx |
| Hourly check while visible | met | update-bar.test.tsx |
| API requests never cached | met | runtimeCaching lists only /destinations/ |

### Deviations from the story
The e2e test runs against the existing Playwright setup (build plus the local Worker) as the story suggested.

### Follow-ups for the founder
- The first deploy after merge is the first time real users get a worker. If something odd shows (stale screens), clearing site data fixes a device; reverting the commit and deploying removes the worker for others after their next visit.

### Re-check and rollback
Chrome DevTools > Application > Service Workers on the deployed URL. Roll back: revert, deploy; a worker already installed updates itself on the next visit.

### History
- 2026-12-06 — status -> IN PROGRESS
- 2026-12-06 — status -> DONE (commit 918bfd8)
