# S-R2-060 — Add account linking in settings

**Status:** DONE · pr pending · commit `37dff01`   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R2 |
| Epic | Identity |
| Type | feature |
| Size | S (≤2 h) |
| Priority | P1 |
| Depends on | S-R2-032, S-R2-047 |
| Blocks | S-R2-062 |
| Executor tier | Tier-2 — a settings section over Better Auth's linking API, with the unsafe cases listed |
| Platforms | backend, web, mobile |
| Parallel-safe with | S-R2-009 to S-R2-031, S-R2-033 to S-R2-046, S-R2-048 to S-R2-059 |

## 1. Why
With three sign-in methods, a person can end up with two accounts (Apple on the phone with a relay address, Google on the laptop). Explicit linking from Settings lets one account have several sign-in methods, and it is the answer for Apple users on the Android shell (S-R2-047).

## 2. Context pack
- Relevant docs: `docs/plan/adr/ADR-0005-auth-provider.md` (account linking row: explicit only); `docs/plan/06_DATA_AND_AUTH.md` §5 and §12 (threat: account takeover through unverified email matching); https://www.better-auth.com/docs/concepts/users-accounts (linking).
- **Files to read first:** `apps/api/src/infra/auth/auth.ts`, `apps/web/src/lib/auth-client.ts`, `apps/web/src/platform/auth.ts`, `apps/web/src/screens/settings/settings-screen.tsx`, `apps/api/src/modules/audit/audit-service.ts` (S-R2-022).
- **Files to create:** `apps/web/src/screens/settings/sign-in-methods-section.tsx`, `apps/web/src/screens/settings/sign-in-methods-section.test.tsx`, `apps/web/src/lib/queries/use-linked-accounts.ts`, `apps/api/test/account-linking.test.ts`.
- **Files to modify:** `apps/api/src/infra/auth/auth.ts` (`account.accountLinking`), `apps/web/src/platform/auth.ts` (`linkGoogle()`, `linkApple()`), `apps/web/src/screens/settings/settings-screen.tsx`, `apps/web/src/i18n/locales/en/settings.json`.
- **Files you must NOT touch:** sign-in screens.
- Env vars: none.

## 3. Design notes
- Server: `account: { accountLinking: { enabled: true, trustedProviders: [], allowDifferentEmails: true } }`.
  - `trustedProviders: []` keeps **implicit** linking off: signing in with a second provider that happens to have the same email never merges accounts silently.
  - `allowDifferentEmails: true` is required because an Apple relay address never equals the Google address.
  - Linking is only possible for a signed-in user, from Settings, with a session younger than 24 hours (the same `FRESH_SESSION_REQUIRED` rule as export and deletion; the UI asks the user to sign in again when the server answers with that code).
- Section "Sign-in methods" (`<h2>`) lists three rows: Google, Apple, Email link. Each row shows "Connected" with the masked identifier (for example `m•••@gmail.com`; Apple relay addresses are shown as "Apple (private email)") or a "Connect" button.
  - Connect Google: web → `authClient.linkSocial({ provider: "google", callbackURL: "/settings" })`; native → the native sheet, then `authClient.linkSocial({ provider: "google", idToken: { token } })`.
  - Connect Apple: the same pattern; hidden where `platformAuth.appleAvailable()` is false.
  - Email link is always tied to the account's primary email and has no button; its row explains "You can always sign in with a link sent to {maskedEmail}." (hidden when the primary email is an Apple relay address).
  - "Disconnect" (`authClient.unlinkAccount({ providerId })`) is offered only when at least one other method would remain; otherwise the button is absent and the hint reads "This is your only sign-in method."
- Conflict: the identity being linked already belongs to **another** user → the server refuses; the UI shows "That Google account already has its own plan here. Sign in with it to use that plan, or delete it first." No automatic merge of two accounts' data exists in R2 (parked).
- Audit: `account_linked` and `account_unlinked` entries with the provider name only (S-R2-022). Analytics: the same two event names with `provider`.
- After a successful link on the web, the redirect returns to `/settings` and the section shows a toast "Connected."
- Edge cases: the provider flow is cancelled → no change, no error text; the session is older than 24 hours → dialog "Please sign in again to change sign-in methods" with a "Sign in again" button that signs out and returns to Settings after sign-in.

## 4. Steps
1. Server option; API tests with stubbed provider verification.
2. Platform functions; section, hook, tests.
3. Manual: web (Google → add Apple), iOS (Apple → add Google), then sign in on the Android shell with Google and see the same plan.
4. Commit: `feat(repo): add account linking in settings (S-R2-060)`.

## 5. Acceptance criteria
- AC1: Given a user signed in with Apple, when they connect Google in Settings, then signing in with that Google account afterwards returns the same user ID.
- AC2: Given a user with two methods, when one is disconnected, then sign-in with it no longer reaches this account and an audit entry exists.
- AC3: Given a user with one method, then no "Disconnect" button is rendered for it.
- AC4 (negative): Given a Google identity that belongs to another user, then linking fails with the conflict message and neither account changes.
- AC5 (negative): Given two separate sign-ins with different providers and the same email, then two users exist (no implicit linking).
- AC6 (negative): Given a session older than 24 hours, then the link request is refused with `FRESH_SESSION_REQUIRED`.
- AC7 (negative): Given `unlinkAccount` called directly for the last remaining method, then the server refuses.

## 6. Tests to write
`apps/api/test/account-linking.test.ts`: AC1, AC2, AC4–AC7. `sign-in-methods-section.test.tsx`: AC3, masked identifiers, the relay-address label, conflict text.

## 7. Verification commands
```bash
pnpm test && pnpm typecheck && pnpm lint   # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- You are about to add a provider to `trustedProviders` or merge two users' data: stop — both need a decision and an ADR-0005 amendment.
- Better Auth's installed version lacks `allowDifferentEmails` or ID-token linking: stop and report the version and what is missing.

## 10. Rollback / undo note
Set `accountLinking.enabled` to false and `git revert` the section; existing links keep working.

## 11. Out of scope
Merging two existing accounts; changing the primary email; passkeys (parked).

## 12. Execution record

- **Result:** DONE, as the open-access version: a guest saves their plan to a Google account (Apple, email link and unlinking are not built)
- **When / branch / commit / PR:** 2026-12-06, branch claude/project-thread-ano3pi, commit 37dff01, PR: the R2 release PR (see PROGRESS_LOG.md).

### What changed
Guests see a Keep your plan safe card at the top of Settings with a Save with Google button (only where Google sign-in is switched on). Signing in moves the guest's profile, move details, plan, tasks, past plans, housing options, saved places, conversation and feedback to the Google account in one batch and records account_linked. After returning, a toast says the plan is saved.

### Where to look
- apps/api/src/infra/db/repositories/guest-link-repository.ts: moveGuestData
- apps/api/src/infra/auth/auth.ts: anonymous plugin onLinkAccount, disableDeleteAnonymousUser
- apps/api/src/composition/container.ts: onGuestLinked hook
- apps/api/src/http/routes/config.ts and packages/contracts/src/config.ts: signIn.google
- apps/web/src/screens/settings/save-plan-card.tsx and settings-screen.tsx
- apps/api/test/guest-link.test.ts

### Decisions and why
- PLAN_ISSUES.md (open access, 2026-12-05) said this story should become a guest-to-Google upgrade that keeps the guest's data; that is what was built.
- Better Auth would delete the guest user, and so its data, right after the hook. That is switched off: if the move fails, nothing is lost, and the retention job removes the empty leftover about four months later.
- An account that already has a plan keeps it; the guest's plan stays with the guest until the retention job removes it. Two plans are never merged.
- The card appears only when GET /config says Google is on, so a local build without keys shows nothing broken.

### Verification
| Command | Result |
|---|---|
| pnpm --filter @slj/api test | 340 passed (4 new in guest-link.test.ts, 1 changed in config.test.ts) |
| pnpm --filter @slj/web test | 391 passed (6 new) |
| pnpm lint; pnpm -r typecheck; pnpm depcruise | clean; no dependency violations |
| Not run: a real Google sign-in | needs the live Google client and its redirect URIs; the server path was exercised with email sign-up, which fires the same Better Auth hook |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| Plan moves to the account | Pass | guest-link.test.ts: sign-up with the guest cookie gives the account the same task titles; the guest keeps zero tasks |
| Move is audited | Pass | an account_linked entry with moved: true |
| Existing plan wins | Pass | signing in to an account with a plan keeps that plan; the guest's rows stay with the guest |
| Card only for guests, only when Google is on | Pass | save-plan-card.test.tsx |
| Google started and failure shown | Pass | social sign-in called with callback /settings?saved=1; error text shown on failure |
| Toast after returning | Pass | settings-screen.test.tsx |
| Real Google round trip | Not run | needs live credentials |

### Deviations from the story
- Apple, email link, the sign-in methods list, Disconnect and the 24-hour fresh-session rule for linking are not built (their stories S-R2-032, 046, 047 are human-gated or later).
- AC1 to AC7 of the original story are about multi-provider linking and do not apply; the checks below replace them.
- The Google round trip itself was not run (see Verification).

### Follow-ups for the founder
- Try it once on the live app: open Settings as a guest, press Save with Google, and check the plan is there on another browser. The Google redirect URI for the live address must be on the OAuth client (docs/human-tasks/chore-google-oauth-redirect-uris.md, already marked done).
- If the signed-in account already had a plan, the guest's plan is not shown anywhere; a message for that case is a follow-up.

### Re-check and rollback
Run pnpm --filter @slj/api test. On the live app as a guest: Settings, Save with Google. Undo by reverting the commit; the anonymous plugin returns to deleting the guest after a link.

### History
- 2026-12-06 — status -> IN PROGRESS
- 2026-12-06 — status -> DONE (commit 37dff01)
