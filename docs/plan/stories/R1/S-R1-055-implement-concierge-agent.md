# S-R1-055 — Implement concierge agent

**Status:** DONE · pr pending · commit `2b71f4b26d`   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R1 |
| Epic | Concierge |
| Type | feature |
| Size | M (≤half day) |
| Priority | P0 |
| Depends on | S-R1-043, S-R1-051, S-R1-052 |
| Blocks | S-R1-056 |
| Executor tier | Tier-2 — follows the agent pattern; content needs care |
| Platforms | backend |
| Parallel-safe with | S-R1-053, S-R1-054, S-R1-057 |

## 1. Why
The concierge handles everything that is not planning or housing: getting around, a first shopping list, general questions — and it is the generalist that R4's specialist agents will later take topics from (`05_AI_ARCHITECTURE.md` §5, §16).

## 2. Context pack
- Relevant docs: `docs/plan/05_AI_ARCHITECTURE.md` §5 (rows `SHOPPING_LIST`, `TRANSPORTATION`, `GENERAL`, `PLACES`), §10 (workflow `CONVERSATION_SUMMARY`).
- **Files to read first:** `packages/ai/src/agents/{base-agent.ts,planning-agent.ts}`, `packages/ai/src/prompts/concierge-reply.ts`, `packages/ai/src/providers/heuristic/concierge-replies.ts`; `legacy/prototype/src/agents/concierge-agent/concierge-agent.ts`.
- **Files to create:** `packages/ai/src/agents/concierge-agent.ts`, `packages/ai/src/prompts/conversation-summary.ts`, `packages/ai/src/reply-templates.ts`, `packages/ai/src/agents/concierge-agent.test.ts`.
- **Files to modify:** `packages/ai/src/prompts/prompt-registry.ts`, `packages/ai/src/prompts/prompts.test.ts`, `packages/ai/src/agents/agent-registry.ts`, `packages/ai/src/index.ts`.
- **Files you must NOT touch:** guardrails.
- Env vars: none.

## 3. Design notes
- `class ConciergeAgent extends BaseAgent`: `name = "concierge"`; `intents = ["SHOPPING_LIST", "TRANSPORTATION", "GENERAL", "PLACES"]`; `tier()` → `"STRONG"`.
  - `selectTools`: `PLACES` → `searchEssentialPlaces({ category })` with the category from `placeCategoryFromMessage(message)` (keywords: pharmacy/medicine → PHARMACY; doctor/clinic/hospital → HEALTHCARE; laundry/laundromat → LAUNDRY; bus/train/metro/station/stop → TRANSIT; otherwise GROCERY); `GENERAL` → `getJourneyStatus`, `getTopPriorities(3)`; others → `getJourneyStatus`.
  - `buildPrompt`: `PLACES` → `null` (tool-only: the reply is a template, no model call); others → `concierge-reply` with `agentName: "concierge"`.
  - `fallback`: `PLACES` → `placesReply(facts, locale)`; others → `conciergeFallback(intent, facts)`.
- `reply-templates.ts` (exact exports):

```ts
export function placesReply(facts: Facts, locale: string): string;
export function placeCategoryFromMessage(message: string): PlaceCategory;
export const GENERIC_SAFE_REPLY = "I couldn't answer that safely. Try asking in a different way, or open your plan.";
export function suggestedQuestions(userContext: UserContext): string[];     // three questions that fit the journey phase and housing status
```

  `placesReply`: with results → "Closest {category words} to {near}:" + up to four lines "{name} — {distance}" + "Source: {source}, checked {date}." + "Open Places to save one."; when the tool is unavailable → "I can't check nearby places right now. Open Places to try again." Distances: under 1,000 m as "{n} m" rounded to 10, otherwise "{n.n} km" (imperial conversion happens in the web app, not here; the reply uses metric and the Places screen is the precise view). Demo data must say "Demo data — not real places."
  - Numbers in this template (distances) come from tool facts, so the numeric guardrail passes.
- Summary workflow:

```ts
export function summariseConversation(input: { turns: ChatMessage[]; previousSummary: string | null; locale: string; budgetLevel: BudgetLevel; userId?: string },
  deps: { providers: ProviderSet; prompts: PromptRegistry }): Promise<string | null>;
```

  `generateText` on tier `CHEAP`, task `CONVERSATION_SUMMARY`, `maxOutputTokens: 200`, prompt `conversation-summary` v1 (system: "Summarise what the user asked and what was answered, in at most 80 words. Facts only. No names, emails, addresses or numbers longer than four digits." + `safetyRules`; user: previous summary + turns, each wrapped with `wrapUntrusted`). The result is cut to 600 characters and passed through `redactPii`. Any error, the heuristic provider, or level `EXHAUSTED` → `null` (the caller keeps the last six turns only).
- Edge cases: `PLACES` with no coordinates → the tool fails → the "can't check" reply; `GENERAL` with no open tasks → "You're all caught up" status line from `conciergeFallback`.

## 4. Steps
1. Templates with tests.
2. Agent, summary workflow, prompt + fingerprint, registry.
3. Tests with `FakeProvider`.
4. Commit: `feat(ai): implement concierge agent (S-R1-055)`.

## 5. Acceptance criteria
- AC1: Given intent `PLACES` and message "nearest pharmacy", then the tool call has category `PHARMACY`, no provider call is made, and the reply lists the places with their source line.
- AC2: Given demo places, then the reply contains "Demo data".
- AC3: Given intent `GENERAL` and a safe scripted reply, then deltas stream and `done.fallbackUsed` is false.
- AC4: Given `summariseConversation` with a scripted summary containing an email address, then the returned text has `[redacted]` and at most 600 characters.
- AC5 (negative): Given a provider error in the summary call, then `null`.
- AC6: Given `createDefaultAgentRegistry()`, then every intent except `OUT_OF_SCOPE` and `EMERGENCY` resolves to an agent.

## 6. Tests to write
`concierge-agent.test.ts`: AC1–AC6; "placeCategoryFromMessage table"; "suggestedQuestions differ for SEARCHING and SECURED".

## 7. Verification commands
```bash
pnpm --filter @slj/ai test       # expected: pass
pnpm typecheck && pnpm lint      # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- A template would name a specific shop chain, transit operator or price that is not in tool facts: stop and remove it.

## 10. Rollback / undo note
`git revert`.

## 11. Out of scope
The orchestrator (`S-R1-056`); conversation storage (`S-R1-057`).

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-05 · `claude/project-thread-848sv7` · `2b71f4b26d` — `feat(ai): implement concierge agent (S-R1-055)` · PR pending

### What changed
- `ConciergeAgent` answers SHOPPING_LIST, TRANSPORTATION, GENERAL and PLACES on the strong tier; PLACES is tool-only (no model call) and replies from a template.
- `reply-templates.ts`: `placesReply`, `placeCategoryFromMessage`, `suggestedQuestions`, `GENERIC_SAFE_REPLY`.
- `summariseConversation` (cheap tier, 200 tokens) returns a redacted summary cut to 600 characters, or null on any problem; `conversation-summary` prompt with fingerprint row.
- The default agent registry now resolves every intent except OUT_OF_SCOPE and EMERGENCY.

### Where to look
- `packages/ai/src/agents/concierge-agent.ts` (+ test)
- `packages/ai/src/reply-templates.ts`
- `packages/ai/src/prompts/conversation-summary.ts`

### Decisions and why
- `BaseAgent.fallback` now also receives the unscrubbed tool output (`localFacts`). The context builder strips `name` and `address` keys before facts go to a vendor, which would have left the places template with no place names; templates never leave the server, so they may use the local copy.
- `GENERIC_SAFE_LINE` in the base agent now reuses `GENERIC_SAFE_REPLY` so the wording lives in one place.
- Demo places are recognised by a source containing "demo".

### Verification
| Command | Result |
|---|---|
| `pnpm --filter @slj/ai test` | pass (406) |
| `pnpm typecheck` | pass |
| `pnpm lint` | pass |
| `pnpm depcruise` | pass |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| AC1 | PASS | test `AC1` |
| AC2 | PASS | test `AC2` |
| AC3 | PASS | test `AC3` |
| AC4 | PASS | test `AC4` |
| AC5 | PASS | test `AC5` |
| AC6 | PASS | test `AC6` |

### Deviations from the story
Distances under 1,000 m are shown exactly, not rounded to 10 m: the numeric guardrail only allows numbers present in the tool facts, and a rounded figure would be blocked. `searchEssentialPlaces` is registered by S-R1-047.

### Follow-ups for the founder
none

### Re-check and rollback
Undo: `git revert 2b71f4b26d`.

### History
- 2026-12-05 — status -> IN PROGRESS
- 2026-12-05 — status -> DONE (commit 2b71f4b26d)
