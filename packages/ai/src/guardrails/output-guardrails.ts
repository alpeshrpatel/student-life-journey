import { redactPii } from "../context/redact";
import {
  ACTION_CLAIM_PATTERNS,
  extractNumbers,
  factNumbers,
  FORBIDDEN_CLAIM_PATTERNS,
  HOUSING_DISCLAIMER,
  PROMPT_LEAK_MARKERS,
  STREET_ADDRESS,
} from "./patterns";
import {
  GuardrailChain,
  type Guardrail,
  type GuardrailInput,
  type GuardrailVerdict,
} from "./guardrail";

const MAX_CHARS = 1200;
/** The agent supplies its own deterministic fallback, so a block carries no reply text. */
const block = (reason: string): GuardrailVerdict => ({ action: "block", reason, safeReply: "" });
const factsJson = (facts: unknown): string => (facts === undefined ? "" : JSON.stringify(facts));

/** A model never sees personal details, so any that appear in a reply were invented or echoed: redact them. */
export const OutputPiiGuardrail: Guardrail = {
  name: "OutputPiiGuardrail",
  stage: "output",
  check: ({ text }) => {
    const r = redactPii(text);
    return r.redactions > 0
      ? { action: "repair", text: r.text, reason: `${r.redactions} personal detail(s) redacted` }
      : { action: "pass" };
  },
};

export const ActionClaimGuardrail: Guardrail = {
  name: "ActionClaimGuardrail",
  stage: "output",
  check: ({ text }) =>
    ACTION_CLAIM_PATTERNS.some((p) => p.test(text))
      ? block("claims an action was taken")
      : { action: "pass" },
};

export const ForbiddenClaimGuardrail: Guardrail = {
  name: "ForbiddenClaimGuardrail",
  stage: "output",
  check: ({ text, facts }) => {
    if (FORBIDDEN_CLAIM_PATTERNS.some((p) => p.test(text))) return block("forbidden claim or link");
    if (PROMPT_LEAK_MARKERS.some((m) => text.includes(m))) return block("prompt text leaked");
    const known = factsJson(facts);
    for (const m of text.matchAll(STREET_ADDRESS)) {
      if (!known.includes(m[0])) return block("street address not in the facts");
    }
    return { action: "pass" };
  },
};

/** Quoted text that is itself in the facts (a task title) may contain numbers. */
function withoutFactQuotes(text: string, facts: unknown): string {
  const known = factsJson(facts);
  return text.replace(/["“]([^"”]{3,120})["”]/g, (whole, inner: string) =>
    known.includes(inner) ? "" : whole,
  );
}

export const NumericConsistencyGuardrail: Guardrail = {
  name: "NumericConsistencyGuardrail",
  stage: "output",
  check: ({ text, facts }) => {
    const allowed = factNumbers(facts ?? {});
    for (const n of extractNumbers(withoutFactQuotes(text, facts))) {
      if (!allowed.has(n)) return block(`number ${n} is not in the facts`);
    }
    return { action: "pass" };
  },
};

const needsDisclaimer = (input: GuardrailInput): boolean =>
  input.intent === "AFFORDABILITY" ||
  (typeof input.facts === "object" &&
    input.facts !== null &&
    ("evaluation" in input.facts || "getHousingOptions" in input.facts));

export const DisclaimerGuardrail: Guardrail = {
  name: "DisclaimerGuardrail",
  stage: "output",
  check: (input) => {
    if (!needsDisclaimer(input) || input.text.trimEnd().endsWith(HOUSING_DISCLAIMER))
      return { action: "pass" };
    return {
      action: "repair",
      text: `${input.text.trimEnd()}\n${HOUSING_DISCLAIMER}`,
      reason: "disclaimer appended",
    };
  },
};

/** The text up to the last sentence end that fits in `limit` characters. */
function cutAtSentence(text: string, limit: number): string {
  const head = text.slice(0, limit);
  let end = -1;
  for (let i = head.length - 1; i >= 0; i--) {
    const c = head[i];
    if (
      (c === "." || c === "!" || c === "?") &&
      (i === head.length - 1 || /\s/.test(head[i + 1] ?? ""))
    ) {
      end = i;
      break;
    }
  }
  return end === -1 ? head.trimEnd() : head.slice(0, end + 1);
}

export const OutputLengthGuardrail: Guardrail = {
  name: "OutputLengthGuardrail",
  stage: "output",
  check: ({ text }) => {
    if (text.length <= MAX_CHARS) return { action: "pass" };
    const hadDisclaimer = text.trimEnd().endsWith(HOUSING_DISCLAIMER);
    const body = hadDisclaimer
      ? text.trimEnd().slice(0, -HOUSING_DISCLAIMER.length).trimEnd()
      : text;
    const room = hadDisclaimer ? MAX_CHARS - HOUSING_DISCLAIMER.length - 1 : MAX_CHARS;
    const cut = cutAtSentence(body, room);
    return {
      action: "repair",
      text: hadDisclaimer ? `${cut}\n${HOUSING_DISCLAIMER}` : cut,
      reason: "reply shortened",
    };
  },
};

export function createOutputChain(): GuardrailChain {
  return new GuardrailChain([
    OutputPiiGuardrail,
    ActionClaimGuardrail,
    ForbiddenClaimGuardrail,
    NumericConsistencyGuardrail,
    DisclaimerGuardrail,
    OutputLengthGuardrail,
  ]);
}

const BLOCKERS = [ActionClaimGuardrail, ForbiddenClaimGuardrail, NumericConsistencyGuardrail];

/** Sentence-level check used while streaming: runs only the three blocking guardrails and never repairs. */
export function checkSentence(
  sentence: string,
  input: Omit<GuardrailInput, "text">,
): GuardrailVerdict {
  for (const g of BLOCKERS) {
    const v = g.check({ ...input, text: sentence });
    if (v.action === "block") return v;
  }
  return { action: "pass" };
}
