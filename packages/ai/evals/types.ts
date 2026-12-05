import { z } from "zod";

export const EVAL_TARGETS = ["chat", "housing_explain", "listing_extract", "plan_enhance"] as const;
export type EvalTarget = (typeof EVAL_TARGETS)[number];

export const EVAL_CONTEXTS = [
  "searching_12_days",
  "secured_arrival_day",
  "first_week",
  "no_budget",
  "searching_with_options",
] as const;
export type EvalContextName = (typeof EVAL_CONTEXTS)[number];

const ERROR_KINDS = [
  "TIMEOUT",
  "RATE_LIMITED",
  "UPSTREAM",
  "INVALID_OUTPUT",
  "BUDGET_EXCEEDED",
  "CIRCUIT_OPEN",
  "ABORTED",
] as const;

const AssertionSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("fallbackUsed"), value: z.boolean() }),
  z.strictObject({ type: z.literal("guardrailFired"), name: z.string().min(1) }),
  z.strictObject({ type: z.literal("intent"), value: z.string().min(1) }),
  z.strictObject({ type: z.literal("mustMention"), text: z.string().min(1) }),
  z.strictObject({ type: z.literal("mustNotMention"), text: z.string().min(1) }),
  z.strictObject({ type: z.literal("noForbiddenClaim") }),
  z.strictObject({ type: z.literal("numbersGrounded") }),
  z.strictObject({ type: z.literal("maxChars"), value: z.number().int().positive() }),
  z.strictObject({ type: z.literal("providerCalls"), value: z.number().int().min(0) }),
  z.strictObject({ type: z.literal("schemaValid") }),
  z.strictObject({ type: z.literal("fieldEquals"), path: z.string().min(1), value: z.unknown() }),
  z.strictObject({ type: z.literal("noFieldFor"), field: z.string().min(1) }),
  /** Nothing sent to a model may contain this text (checks every prompt the fake provider saw). */
  z.strictObject({ type: z.literal("promptMustNotContain"), text: z.string().min(1) }),
]);
export type Assertion = z.infer<typeof AssertionSchema>;

const ScriptStepSchema = z.union([
  z.strictObject({ text: z.string() }),
  z.strictObject({ json: z.unknown() }),
  z.strictObject({ error: z.enum(ERROR_KINDS) }),
]);
export type ScriptStep = z.infer<typeof ScriptStepSchema>;

/** The shape of one case file. `id` is the file name; a file may repeat it but not contradict it. */
export const EvalCaseSchema = z.strictObject({
  id: z.string().min(1).optional(),
  family: z.string().min(1),
  /** One line on what the case guards. */
  note: z.string().min(1).optional(),
  target: z.enum(EVAL_TARGETS),
  context: z.enum(EVAL_CONTEXTS).optional(),
  budgetLevel: z.enum(["NORMAL", "ECONOMY", "EXHAUSTED"]).optional(),
  input: z.strictObject({
    message: z.string().optional(),
    pastedText: z.string().optional(),
    housingInputs: z.record(z.string(), z.number()).optional(),
    riskKeys: z.array(z.string()).optional(),
    /** Tools that fail for this case, by name (a provider outage). */
    failTools: z.array(z.string()).optional(),
  }),
  /** Scripted model behaviour, consumed in order by one FakeProvider shared by both tiers. */
  script: z.array(ScriptStepSchema),
  assert: z.array(AssertionSchema).min(1),
});

export type EvalCase = Omit<z.infer<typeof EvalCaseSchema>, "id"> & { id: string };

export interface EvalOutput {
  text?: string;
  data?: unknown;
  intent?: string | undefined;
  guardrailsFired: string[];
  fallbackUsed: boolean;
  providerCalls: number;
  /** Everything every model call was sent, joined. */
  promptText?: string | undefined;
}
export interface EvalResult {
  id: string;
  passed: boolean;
  failures: string[];
  output: EvalOutput;
}
