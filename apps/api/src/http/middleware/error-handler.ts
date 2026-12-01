import type { ErrorEnvelope } from "@slj/contracts";
import { ERROR_STATUS } from "@slj/contracts";
import * as Sentry from "@sentry/cloudflare";
import { HTTPException } from "hono/http-exception";
import { AppError, ValidationError } from "../../shared/errors.js";

function toAppError(err: unknown): AppError | undefined {
  if (err instanceof AppError) {
    return err;
  }
  if (err instanceof HTTPException && err.status === 400) {
    return new ValidationError("Request is invalid", {
      issues: [{ path: "", message: err.message }],
    });
  }
  return undefined;
}

/** Reports a server fault. A failing report must never replace the response with another error. */
function report(err: unknown, requestId: string): void {
  try {
    Sentry.captureException(err, { tags: { requestId } });
  } catch {
    // The request log already records the 5xx with this request ID.
  }
}

export function toErrorResponse(err: unknown, requestId: string): Response {
  const appError = toAppError(err);
  const body: ErrorEnvelope = appError
    ? {
        error: {
          code: appError.code,
          message: appError.message,
          ...(appError.details === undefined ? {} : { details: appError.details }),
          requestId,
        },
      }
    : { error: { code: "INTERNAL", message: "Something went wrong", requestId } };
  const status = appError ? appError.status : ERROR_STATUS.INTERNAL;
  if (status >= 500) report(err, requestId);
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "x-request-id": requestId },
  });
}
