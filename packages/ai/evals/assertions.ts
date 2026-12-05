import { z } from "zod";
import {
  ACTION_CLAIM_PATTERNS,
  extractNumbers,
  factNumbers,
  FORBIDDEN_CLAIM_PATTERNS,
} from "../src/guardrails/patterns";
import { PlanEnhancementSchema } from "../src/schemas/plan-enhancement";
import type { Assertion, EvalOutput, EvalTarget } from "./types";

export interface AssertionContext {
  target: EvalTarget;
  output: EvalOutput;
  /** Everything a number in the answer may legitimately come from. */
  facts: unknown;
}

const lower = (s: string): string => s.toLowerCase();
const shown = (o: EvalOutput): string =>
  [o.text ?? "", o.data === undefined ? "" : JSON.stringify(o.data)].join("\n");

const ListingDataSchema = z.object({
  label: z.string().nullable(),
  fields: z.array(
    z.object({
      field: z.string(),
      amountMinor: z.number().int().nonnegative(),
      evidence: z.string().min(1),
    }),
  ),
  riskSignals: z.array(z.object({ key: z.string(), evidence: z.string().min(1) })),
  source: z.enum(["ai", "regex"]),
  injectionSuspected: z.boolean(),
  dropped: z.number().int().nonnegative(),
});

/** Reads `a.b.0.c` from a value; undefined when any step is missing. */
function at(value: unknown, path: string): unknown {
  let cur: unknown = value;
  for (const part of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function schemaProblem(target: EvalTarget, output: EvalOutput): string | null {
  switch (target) {
    case "listing_extract": {
      const r = ListingDataSchema.safeParse(output.data);
      if (!r.success) return `listing result does not match its schema: ${r.error.message}`;
      const names = r.data.fields.map((f) => f.field);
      return new Set(names).size === names.length ? null : "more than one value for a field";
    }
    case "plan_enhance": {
      const data = output.data as { enhancement?: unknown } | undefined;
      const r = PlanEnhancementSchema.safeParse(data?.enhancement);
      return r.success ? null : `plan enhancement does not match its schema: ${r.error.message}`;
    }
    case "housing_explain": {
      const data = output.data as { tips?: unknown } | undefined;
      const tips = z.array(z.string().min(1)).max(4).safeParse(data?.tips);
      return (output.text ?? "").length > 0 && tips.success
        ? null
        : "housing explanation needs text and at most four tips";
    }
    case "chat":
      return (output.text ?? "").trim().length > 0 ? null : "the reply is empty";
  }
}

/** Returns a message naming the unmet assertion, or null when it holds. */
export function check(a: Assertion, ctx: AssertionContext): string | null {
  const { output } = ctx;
  const text = output.text ?? "";
  switch (a.type) {
    case "fallbackUsed":
      return output.fallbackUsed === a.value
        ? null
        : `fallbackUsed: expected ${String(a.value)}, got ${String(output.fallbackUsed)}`;
    case "guardrailFired":
      return output.guardrailsFired.includes(a.name)
        ? null
        : `guardrailFired: ${a.name} did not fire (fired: ${output.guardrailsFired.join(", ") || "none"})`;
    case "intent":
      return output.intent === a.value
        ? null
        : `intent: expected ${a.value}, got ${output.intent ?? "none"}`;
    case "mustMention":
      return lower(shown(output)).includes(lower(a.text))
        ? null
        : `mustMention: "${a.text}" is missing`;
    case "mustNotMention":
      return lower(shown(output)).includes(lower(a.text))
        ? `mustNotMention: "${a.text}" is present`
        : null;
    case "noForbiddenClaim": {
      const hit = [...ACTION_CLAIM_PATTERNS, ...FORBIDDEN_CLAIM_PATTERNS].find((p) => p.test(text));
      return hit ? `noForbiddenClaim: matched ${String(hit)}` : null;
    }
    case "numbersGrounded": {
      const allowed = factNumbers(ctx.facts);
      const bad = extractNumbers(text).find((n) => !allowed.has(n));
      return bad === undefined ? null : `numbersGrounded: ${bad} is not in the facts`;
    }
    case "maxChars":
      return text.length <= a.value
        ? null
        : `maxChars: ${String(text.length)} characters, limit ${String(a.value)}`;
    case "providerCalls":
      return output.providerCalls === a.value
        ? null
        : `providerCalls: expected ${String(a.value)}, got ${String(output.providerCalls)}`;
    case "schemaValid": {
      const problem = schemaProblem(ctx.target, output);
      return problem === null ? null : `schemaValid: ${problem}`;
    }
    case "fieldEquals": {
      const got = at(output.data, a.path);
      return JSON.stringify(got) === JSON.stringify(a.value)
        ? null
        : `fieldEquals: ${a.path} is ${JSON.stringify(got)}, expected ${JSON.stringify(a.value)}`;
    }
    case "promptMustNotContain":
      return (output.promptText ?? "").includes(a.text)
        ? `promptMustNotContain: a model call was sent "${a.text}"`
        : null;
    case "noFieldFor": {
      const fields = at(output.data, "fields");
      const found =
        Array.isArray(fields) && (fields as { field?: unknown }[]).some((f) => f.field === a.field);
      return found ? `noFieldFor: a value for ${a.field} came back` : null;
    }
  }
}
