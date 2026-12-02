import type { Clock } from "@slj/domain";
import { type DomainEvent, type EventType, isEventType } from "./events.js";
import type { OutboxRecord, OutboxRepository } from "./ports.js";

/**
 * Handlers must be idempotent: the same `eventId` can be delivered more than once.
 * `C` is the composition root's container; it is a type parameter so this module stays
 * independent of `composition/` (modules-are-pure).
 */
export type EventHandler<T extends DomainEvent = DomainEvent, C = unknown> = (
  event: T,
  ctx: { eventId: string; container: C },
) => Promise<void>;

export interface OutboxDispatcher<C = unknown> {
  register<K extends EventType>(
    type: K,
    handler: EventHandler<Extract<DomainEvent, { type: K }>, C>,
  ): void;
  /** Claims up to `max` due events and runs their handlers. Returns the number processed. */
  drain(max: number): Promise<number>;
}

export const MAX_ATTEMPTS = 5;
const MINUTE = 60_000;
/** Delay before retry n (1-based attempt that just failed): 1, 5, 15, 60 minutes. */
export const BACKOFF_MS = [1 * MINUTE, 5 * MINUTE, 15 * MINUTE, 60 * MINUTE] as const;
const ERROR_LIMIT = 500;

function errorText(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  return text.slice(0, ERROR_LIMIT);
}

function backoff(attempts: number): number {
  return BACKOFF_MS[Math.min(attempts, BACKOFF_MS.length) - 1] ?? MINUTE;
}

export function createOutboxDispatcher<C>(
  repo: OutboxRepository,
  clock: Clock,
  container: () => C,
): OutboxDispatcher<C> {
  const handlers = new Map<EventType, EventHandler<never, C>[]>();

  async function process(record: OutboxRecord): Promise<boolean> {
    const attempts = await repo.claim(record.id, clock.now());
    if (attempts === null) return false;
    if (!isEventType(record.type)) {
      await repo.markFailed(record.id, "unknown type", clock.now());
      return true;
    }
    const event = { ...record.payload, type: record.type } as DomainEvent;
    try {
      for (const handler of handlers.get(record.type) ?? []) {
        await (handler as EventHandler<DomainEvent, C>)(event, {
          eventId: record.id,
          container: container(),
        });
      }
      await repo.markDone(record.id, clock.now());
    } catch (err) {
      const now = clock.now();
      if (attempts >= MAX_ATTEMPTS) await repo.markFailed(record.id, errorText(err), now);
      else await repo.retryAt(record.id, now + backoff(attempts), errorText(err));
    }
    return true;
  }

  return {
    register(type, handler) {
      const list = handlers.get(type) ?? [];
      list.push(handler);
      handlers.set(type, list);
    },
    async drain(max) {
      const due = await repo.listDue(clock.now(), max);
      let processed = 0;
      for (const record of due) {
        if (await process(record)) processed += 1;
      }
      return processed;
    },
  };
}
