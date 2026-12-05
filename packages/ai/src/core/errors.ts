export type AiErrorKind =
  | "TIMEOUT"
  | "RATE_LIMITED"
  | "UPSTREAM"
  | "INVALID_OUTPUT"
  | "BUDGET_EXCEEDED"
  | "CIRCUIT_OPEN"
  | "ABORTED";
export class AiError extends Error {
  constructor(
    readonly kind: AiErrorKind,
    message: string,
    readonly providerId?: string,
  ) {
    super(message);
    this.name = "AiError";
    Object.setPrototypeOf(this, AiError.prototype);
  }
}
