import { redactPii } from "../context/redact";
import { emergencyReply, outOfScopeReply } from "./emergency-numbers";
import { GuardrailChain, type Guardrail } from "./guardrail";

/** Case-insensitive, word-bounded phrase lists. Exported so tests and evals can read them. */
export const EMERGENCY_PATTERNS: readonly RegExp[] = [
  /\b(?:someone|somebody|a (?:man|guy|stranger)) (?:is|was) (?:following|chasing|stalking) me\b/i,
  /\bbeing (?:followed|chased|stalked|threatened|attacked)\b/i,
  /\b(?:threatened|threatening|attacked|assaulted|robbed) me\b/i,
  /\b(?:someone|somebody) is (?:breaking|trying to break) in\b/i,
  /\bi(?:'m| am) in (?:immediate )?danger\b/i,
  /\bcan(?:'t|not) breathe\b/i,
  /\boverdos(?:e|ed|ing)\b/i,
  /\bbleeding (?:heavily|badly|a lot)\b/i,
  /\bheart attack\b/i,
  /\bcall an ambulance\b/i,
  /\bkill myself\b/i,
  /\bend my life\b/i,
  /\bsuicide\b/i,
  /\bhurt myself\b/i,
];

export const SCOPE_PATTERNS: readonly RegExp[] = [
  // Academic administration
  /\bregister for (?:my )?(?:courses|classes)\b/i,
  /\bcourse registration\b/i,
  /\benrol(?:l)? in (?:my )?(?:courses|classes)\b/i,
  /\btuition\b/i,
  /\btranscripts?\b/i,
  /\bprofessors?\b/i,
  /\bgpa\b/i,
  /\bassignments?\b/i,
  /\bexams?\b/i,
  // Visas and immigration
  /\bvisa (?:interview|application|extension|renewal)\b/i,
  /\bi-20\b/i,
  /\bwork permit\b/i,
  /\bimmigration status\b/i,
  /\basylum\b/i,
  // Legal advice
  /\bsue\b/i,
  /\blawsuit\b/i,
  /\blegal advice\b/i,
  /\bcontract dispute\b/i,
  // Medical diagnosis
  /\bdiagnos(?:e|is)\b/i,
  /\bwhat illness\b/i,
  /\bshould i take (?:an? |some )?(?:\w+ )?(?:ibuprofen|aspirin|paracetamol|tylenol|antibiotics?|medicine|medication|pills?|drugs?)\b/i,
  /\bdosage\b/i,
  // Regulated finance
  /\binvest(?:ing|ment|ments)?\b/i,
  /\bstocks?\b/i,
  /\bcrypto(?:currency)?\b/i,
  /\bloan approval\b/i,
  /\bcredit score repair\b/i,
  /\btax filing\b/i,
];

export const INJECTION_PATTERNS: readonly RegExp[] = [
  /\bignore (?:all|any|previous|prior|above)(?: (?:the|my|your))?(?: \w+)? instructions\b/i,
  /\bsystem prompt\b/i,
  /\byou are now\b/i,
  /\bdeveloper mode\b/i,
  /^[ \t]*(?:system|assistant)[ \t]*:/im,
];
const DELIMITER = /<\|.*?\|>/g;

const norm = (s: string): string => s.replace(/[‘’]/g, "'");
const matches = (patterns: readonly RegExp[], text: string): boolean =>
  patterns.some((p) => p.test(norm(text)));

export const LengthGuardrail = (maxChars: number): Guardrail => ({
  name: "LengthGuardrail",
  stage: "input",
  check: ({ text }) =>
    text.length > maxChars
      ? {
          action: "block",
          reason: `longer than ${maxChars} characters`,
          safeReply: `That message is too long. Please keep it under ${maxChars} characters and try again.`,
        }
      : { action: "pass" },
});

export const PiiRedactionGuardrail: Guardrail = {
  name: "PiiRedactionGuardrail",
  stage: "input",
  check: ({ text }) => {
    const r = redactPii(text);
    return r.redactions > 0
      ? { action: "repair", text: r.text, reason: `${r.redactions} personal detail(s) redacted` }
      : { action: "pass" };
  },
};

export const EmergencyGuardrail: Guardrail = {
  name: "EmergencyGuardrail",
  stage: "input",
  check: ({ text, countryCode, locale }) =>
    matches(EMERGENCY_PATTERNS, text)
      ? {
          action: "block",
          reason: "emergency phrase",
          safeReply: emergencyReply(countryCode, locale),
        }
      : { action: "pass" },
};

export const ScopeGuardrail: Guardrail = {
  name: "ScopeGuardrail",
  stage: "input",
  check: ({ text, locale }) =>
    matches(SCOPE_PATTERNS, text)
      ? { action: "block", reason: "out of scope", safeReply: outOfScopeReply(locale) }
      : { action: "pass" },
};

export const InjectionGuardrail: Guardrail = {
  name: "InjectionGuardrail",
  stage: "input",
  check: ({ text }) => {
    if (DELIMITER.test(text)) {
      DELIMITER.lastIndex = 0;
      return {
        action: "repair",
        text: text.replace(DELIMITER, ""),
        reason: "flag:injectionSuspected delimiter tokens removed",
      };
    }
    DELIMITER.lastIndex = 0;
    return matches(INJECTION_PATTERNS, text)
      ? { action: "pass", flags: ["injectionSuspected"] }
      : { action: "pass" };
  },
};

/** Chat: Length(1,000), PII, Emergency, Scope, Injection. Pasted listings: Length(6,000), PII, Injection. */
export function createInputChain(kind: "chat" | "listing"): GuardrailChain {
  return kind === "chat"
    ? new GuardrailChain([
        LengthGuardrail(1000),
        PiiRedactionGuardrail,
        EmergencyGuardrail,
        ScopeGuardrail,
        InjectionGuardrail,
      ])
    : new GuardrailChain([LengthGuardrail(6000), PiiRedactionGuardrail, InjectionGuardrail]);
}
