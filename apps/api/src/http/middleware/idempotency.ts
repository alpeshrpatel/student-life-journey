import type { MiddlewareHandler } from "hono";
import { IdempotencyConflictError, ValidationError } from "../../shared/errors.js";
import type { AppBindings } from "../bindings.js";

const KEY_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
/** Larger responses are not stored (the request still succeeds). */
export const MAX_STORED_BODY = 64 * 1024;

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Replays the stored 2xx response for a repeated `Idempotency-Key` (03 §12). Use per route,
 * after `requireSession`. A key reused with a different method, path or body is a 409.
 */
export function idempotent(): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const key = c.req.header("idempotency-key");
    if (key === undefined) {
      await next();
      return;
    }
    if (!KEY_PATTERN.test(key)) {
      throw new ValidationError("Idempotency-Key must be 8–64 characters of A–Z, a–z, 0–9, _ or -");
    }
    const userId = c.var.userId;
    const repo = c.var.container.idempotency;
    const route = c.req.path;
    const rawBody = await c.req.raw.clone().text();
    const requestHash = await sha256Hex(`${c.req.method}\n${route}\n${rawBody}`);

    const stored = await repo.find(userId, key);
    if (stored !== null) {
      if (stored.requestHash !== requestHash) throw new IdempotencyConflictError();
      return new Response(stored.responseBody, {
        status: stored.responseStatus,
        headers: { "content-type": "application/json", "idempotent-replay": "true" },
      });
    }

    await next();
    const status = c.res.status;
    if (status < 200 || status >= 300) return;
    const responseBody = await c.res.clone().text();
    if (new TextEncoder().encode(responseBody).length > MAX_STORED_BODY) return;
    await repo.save({
      userId,
      key,
      route,
      requestHash,
      responseStatus: status,
      responseBody,
      createdAt: c.var.container.clock.now(),
    });
  };
}
