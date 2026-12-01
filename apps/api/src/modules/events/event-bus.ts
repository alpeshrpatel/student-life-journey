import type { Clock, IdGenerator } from "@slj/domain";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { DomainEvent } from "./events.js";
import type { OutboxRepository } from "./ports.js";

export interface EventBus {
  /** Adds the outbox insert to `uow`; nothing is written until the caller commits. */
  publish(uow: UnitOfWork, event: DomainEvent): void;
  /** Events published through this bus (one per request); the app drains after the response when > 0. */
  readonly published: number;
}

export function createEventBus(repo: OutboxRepository, clock: Clock, ids: IdGenerator): EventBus {
  let published = 0;
  return {
    publish(uow, event) {
      const { type, ...payload } = event;
      const now = clock.now();
      repo.add(uow, {
        id: ids.next(),
        type,
        payload,
        userId: event.userId,
        availableAt: now,
        createdAt: now,
      });
      published += 1;
    },
    get published() {
      return published;
    },
  };
}
