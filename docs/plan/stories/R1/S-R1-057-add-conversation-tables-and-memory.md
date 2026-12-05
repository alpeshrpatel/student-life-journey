# S-R1-057 — Add conversation tables and memory

**Status:** DONE · pr pending · commit `7a80a641b8`   <!-- maintained by tools/tracker.py; the record is section 12 -->

| Field | Value |
|---|---|
| Release | R1 |
| Epic | Concierge |
| Type | feature |
| Size | M (≤half day) |
| Priority | P0 |
| Depends on | S-R1-013, S-R1-033, S-R1-055 |
| Blocks | S-R1-058 |
| Executor tier | Tier-2 — two tables, a repository and a memory policy |
| Platforms | backend |
| Parallel-safe with | S-R1-052 to S-R1-056 |

## 1. Why
The concierge needs short-term memory (the last few turns and a summary) without ever treating the transcript as the source of facts (spec §15; `05_AI_ARCHITECTURE.md` §10). Stored messages are redacted text only.

## 2. Context pack
- Relevant docs: `docs/plan/05_AI_ARCHITECTURE.md` §10; `docs/plan/06_DATA_AND_AUTH.md` §2 (`conversation`, `message` — copy exactly), §7.
- **Files to read first:** `apps/api/src/infra/db/repositories/task-repository.ts` (style), `packages/ai/src/agents/concierge-agent.ts` (`summariseConversation`); `legacy/prototype/src/repositories/conversation-repository.ts`.
- **Files to create:** `apps/api/src/infra/db/schema/concierge.ts`, `apps/api/migrations/NNNN_conversation.sql`, `apps/api/src/modules/concierge/ports.ts`, `apps/api/src/infra/db/repositories/conversation-repository.ts`, `packages/ai/src/memory/conversation-memory.ts`, `packages/ai/src/memory/conversation-memory.test.ts`, `apps/api/test/conversation-repository.test.ts`.
- **Files to modify:** `apps/api/src/infra/db/schema/index.ts`, `apps/api/src/composition/container.ts`, `packages/ai/src/index.ts`.
- **Files you must NOT touch:** routes.
- Env vars: none.

## 3. Design notes
```ts
// apps/api/src/modules/concierge/ports.ts
export interface StoredMessage { id: string; role: "USER" | "ASSISTANT"; content: string; agent: string | null; intent: string | null; createdAt: number }
export interface ConversationState { id: string | null; summary: string | null; summarizedTurns: number; totalMessages: number; recent: StoredMessage[] }   // recent = last 12 messages, oldest first
export interface ConversationRepository {
  /** One query batch. Returns an empty state (id null) when the user has no conversation yet. */
  load(userId: string): Promise<ConversationState>;
  /** Stages: create the conversation if needed, insert both messages, optionally update the summary. */
  stageTurn(uow: UnitOfWork, args: { userId: string; conversationId: string | null; newConversationId: string; user: StoredMessage; assistant: StoredMessage; summary?: { text: string; summarizedTurns: number }; now: number }): void;
  history(userId: string, limit: number): Promise<StoredMessage[]>;        // newest last, max 50
  clear(userId: string): Promise<void>;                                      // deletes the conversation; messages cascade
}
// packages/ai/src/memory/conversation-memory.ts
export interface MemoryView { history: ChatMessage[]; summary: string | null; needsSummary: boolean; toSummarise: ChatMessage[] }
/** Pure policy: which turns go to the model and whether a new summary is due. */
export function buildMemoryView(state: { summary: string | null; summarizedTurns: number; totalMessages: number; recent: { role: "USER" | "ASSISTANT"; content: string }[] }): MemoryView;
```

- One conversation per user (`conversation.user_id` is unique). A "turn" is one user message plus one assistant message.
- `buildMemoryView`: `history` = the last six turns (12 messages) mapped to `user` / `assistant` roles; `summary` as stored; `needsSummary` is true when `totalMessages / 2 − summarizedTurns >= 12`; `toSummarise` = the recent messages older than the last six turns (those that will fall out of the window).
- Message content is stored **after** redaction (the orchestrator's `redactedMessage`) and cut to 2,000 characters; assistant content is the final text after guardrails.
- `load` = one batch with: the conversation row, `count(*)` of its messages, the last 12 messages (`ORDER BY created_at DESC LIMIT 12`, reversed in code).
- Deleting a user cascades to the conversation and its messages (foreign keys).
- Edge cases: first message ever (no conversation row); two requests racing to create the conversation → the unique index makes the second batch fail → the service retries once after reloading (S-R1-058).

## 4. Steps
1. Schema + migration (`--name conversation`); repository; container.
2. Memory policy with tests.
3. Repository tests.
4. Commit: `feat(repo): add conversation tables and memory (S-R1-057)`.

## 5. Acceptance criteria
- AC1: Given no conversation, when a turn is staged and committed, then one conversation and two messages exist, written in one database call.
- AC2: Given 30 stored messages, then `load` returns the last 12 in chronological order and `totalMessages` 30, in one database call.
- AC3: Given `summarizedTurns` 0 and 24 messages, then `needsSummary` is true; given 22 messages, then false.
- AC4 (negative): Given user B, then `load` and `history` never return A's messages.
- AC5: Given `clear`, then the conversation and all its messages are gone.

## 6. Tests to write
`packages/ai/src/memory/conversation-memory.test.ts`: AC3; "history holds at most six turns"; "toSummarise excludes the last six turns". `apps/api/test/conversation-repository.test.ts`: AC1, AC2, AC4, AC5; "content longer than 2,000 characters is cut".

## 7. Verification commands
```bash
pnpm --filter @slj/api db:migrate:local && pnpm test   # expected: pass
pnpm typecheck && pnpm lint                            # expected: exit 0
```

## 8. Definition of Done checklist
- [ ] Typecheck, lint, tests pass
- [ ] Acceptance criteria demonstrated
- [ ] No new `any`, no TODO without a linked story ID
- [ ] Docs/ADR/.env.example updated if relevant
- [ ] Safety rules (spec §23) not violated

## 9. Stop conditions
- You are about to store unredacted text, tool facts or prompts in `message`: stop — redacted user text and final assistant text only.

## 10. Rollback / undo note
`git revert`; tables stay.

## 11. Out of scope
The endpoint (`S-R1-058`); 90-day message purge (`S-R2-021`); multiple conversations per user (parked).

## 12. Execution record

- **Result:** DONE
- **When / branch / commit / PR:** 2026-12-05 · `claude/project-thread-848sv7` · `7a80a641b8` — `feat(repo): add conversation tables and memory (S-R1-057)` · PR pending

### What changed
- Tables `conversation` (one per user, unique `user_id`) and `message` with the 06 §2 columns and the `(conversation_id, created_at)` index: migration 0009.
- `DrizzleConversationRepository`: `load` (conversation row, message count and last 12 messages in one batch), `stageTurn` (creates the conversation if needed, inserts both messages, optional summary update, all in the caller's unit of work), `history` (max 50, newest last) and `clear` (messages cascade).
- `buildMemoryView` in `@slj/ai`: last six turns for the model, `needsSummary` once 12 turns are unsummarised, and the messages that fell out of the window and still need summarising.
- The repository is on the container as `conversations`.

### Where to look
- `apps/api/src/infra/db/schema/concierge.ts`, `apps/api/migrations/0009_conversation.sql`
- `apps/api/src/infra/db/repositories/conversation-repository.ts`, `apps/api/src/modules/concierge/ports.ts`
- `packages/ai/src/memory/conversation-memory.ts` (+ tests)
- `apps/api/test/conversation-repository.test.ts`

### Decisions and why
- The assistant message is stored at least 1 ms after the user message so ordering is stable inside one turn.
- Message text is cut to 2,000 characters in the repository, so no caller can store more.
- `toSummarise` counts what an earlier summary already covers, so the same turns are not summarised twice.

### Verification
| Command | Result |
|---|---|
| `pnpm --filter @slj/api test` | pass (248) |
| `pnpm --filter @slj/ai test` | pass |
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

### Deviations from the story
Migration 0009 is applied automatically by the deploy on merge. Messages hold redacted text only; the 90-day purge is S-R2-021.

### Follow-ups for the founder
none

### Re-check and rollback
Undo: `git revert 7a80a641b8` (tables stay).

### History
- 2026-12-05 — status -> IN PROGRESS
- 2026-12-05 — status -> DONE (commit 7a80a641b8)
