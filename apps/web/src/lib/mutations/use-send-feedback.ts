import type { ApiClientError } from "@slj/api-client";
import type { FeedbackRequest, FeedbackResponse } from "@slj/contracts";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api.js";

/** `idempotencyKey` is made once per open dialog, so a second tap on Send stores one message. */
export function useSendFeedback() {
  return useMutation<
    FeedbackResponse,
    ApiClientError,
    { body: FeedbackRequest; idempotencyKey: string }
  >({
    mutationFn: ({ body, idempotencyKey }) => api.sendFeedback(body, { idempotencyKey }),
  });
}
