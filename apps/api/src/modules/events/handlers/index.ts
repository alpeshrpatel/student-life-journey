import type { OutboxDispatcher } from "../outbox-dispatcher.js";

/** Subscribes every event handler. Handlers arrive with later stories (S-R1-017 onwards). */
export function registerHandlers<C>(dispatcher: OutboxDispatcher<C>): void {
  void dispatcher;
}
