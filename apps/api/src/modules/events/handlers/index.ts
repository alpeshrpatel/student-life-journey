import type { OutboxDispatcher } from "../outbox-dispatcher.js";
import {
  registerProfileChangedHandler,
  type GeoHandlerContainer,
} from "./profile-changed-handler.js";

/** Subscribes every event handler. Handlers arrive with later stories. */
export function registerHandlers<C extends GeoHandlerContainer>(
  dispatcher: OutboxDispatcher<C>,
): void {
  registerProfileChangedHandler(dispatcher);
}
