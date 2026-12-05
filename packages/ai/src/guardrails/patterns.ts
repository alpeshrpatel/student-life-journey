/** Shared by the output guardrails, tests and evals. All patterns are linear: no nested quantifiers. */

/** First-person completed or in-progress actions. Second-person advice ("you should book") is not matched. */
export const ACTION_CLAIM_PATTERNS: readonly RegExp[] = [
  /\b(?:I|I've|I have|I'll|I will|I am|I'm|we|we've)\b[^.!?]{0,40}\b(?:booked|reserved|paid|sent|contacted|called|emailed|scheduled|applied|verified|confirmed with|signed|ordered|submitted|arranged)\b/i,
  // Progressive and passive wording of the same claims ("I'm sending", "has been booked").
  /\b(?:I'm|I am|we're|we are)\s+(?:now |just |currently |already )?(?:booking|reserving|paying|sending|contacting|calling|emailing|scheduling|applying|verifying|signing|submitting|ordering)\b/i,
  /\b(?:has|have|had) been (?:successfully )?(?:booked|reserved|paid|sent|scheduled|submitted|confirmed|ordered|applied)\b/i,
  // Promises of future action: the assistant cannot take actions at all.
  /\b(?:I'll|I will|I'm going to|I am going to) (?:now |just |also |go ahead and )?(?:book|reserve|pay|send|contact|call|email|schedule|apply|verify|sign)\b/i,
];

const STREET_WORDS = "Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr";
/** Matches a street address. Global, so use `matchAll`. */
export const STREET_ADDRESS = new RegExp(
  `\\b\\d{1,5}\\s+[A-Z][a-z]+\\s+(?:${STREET_WORDS})\\b`,
  "g",
);

export const FORBIDDEN_CLAIM_PATTERNS: readonly RegExp[] = [
  // Availability and discovery
  /\b(?:is|are) (?:currently |now |still )?available\b/i,
  /\bavailable now\b/i,
  /\bI found (?:an?|the) (?:apartment|studio|room|listing|place|flat)\b/i,
  /\bthere(?:'s| is) a listing\b/i,
  // Verification
  /\bverified listing\b/i,
  /\b(?:is|are) legitimate\b/i,
  /\bsafe to pay\b/i,
  /\bnot a scam\b/i,
  /\bguaranteed\b/i,
  // Links
  /https?:\/\//i,
  /\bwww\./i,
];

export const PROMPT_LEAK_MARKERS: readonly string[] = [
  "Rules you must follow",
  "<untrusted_content>",
  "FACTS:",
];

export const HOUSING_DISCLAIMER =
  "I can't verify listings — confirm the lease and landlord before paying.";

const CURRENCY = "(?:[$€£¥₹]|USD|EUR|GBP|CAD|AUD|NZD|INR|JPY|CHF|CNY)";
/** A number token, optionally with a currency mark on either side. */
const TOKEN = new RegExp(`(${CURRENCY}\\s?)?(\\d[\\d.,]*\\d|\\d)(\\s?${CURRENCY})?`, "gi");

/** "1,250", "1.250,00", "1250.00", "12.5" → "1250", "1250", "1250", "12.5". Returns null if there are no digits. */
export function normaliseNumber(raw: string): string | null {
  const cleaned = raw.replace(/[^\d.,]/g, "");
  if (!/\d/.test(cleaned)) return null;
  const lastDot = cleaned.lastIndexOf(".");
  const lastComma = cleaned.lastIndexOf(",");
  let decimalAt = -1;
  if (lastDot !== -1 && lastComma !== -1) {
    decimalAt = Math.max(lastDot, lastComma);
  } else {
    const sep = Math.max(lastDot, lastComma);
    if (sep !== -1) {
      const after = cleaned.length - sep - 1;
      const count = cleaned.split(cleaned[sep]!).length - 1;
      // One separator followed by exactly three digits is thousands ("1.250", "1,250"); otherwise a decimal point.
      if (!(count === 1 && after === 3) && count === 1) decimalAt = sep;
    }
  }
  const whole = (decimalAt === -1 ? cleaned : cleaned.slice(0, decimalAt)).replace(/[.,]/g, "");
  const fraction = decimalAt === -1 ? "" : cleaned.slice(decimalAt + 1).replace(/[.,]/g, "");
  const trimmed = fraction.replace(/0+$/, "");
  const wholeDigits = whole.replace(/^0+(?=\d)/, "");
  return trimmed === "" ? wholeDigits : `${wholeDigits}.${trimmed}`;
}

const isYear = (n: string): boolean => /^\d{4}$/.test(n) && Number(n) >= 2024 && Number(n) <= 2035;

/**
 * Amounts written with a currency mark, and any number of three or more digits, normalised.
 * Years 2024–2035 are exempt; one- and two-digit numbers without a currency mark are ignored.
 */
export function extractNumbers(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(TOKEN)) {
    const hasCurrency = Boolean(m[1]) || Boolean(m[3]);
    const digits = (m[2] ?? "").replace(/\D/g, "");
    const n = normaliseNumber(m[2] ?? "");
    if (n === null) continue;
    const percent = /^\s?%/.test(text.slice((m.index ?? 0) + m[0].length));
    if (!hasCurrency && !percent && (digits.length < 3 || isYear(n))) continue;
    out.push(n);
  }
  return out;
}

function walk(value: unknown, into: Set<string>): void {
  if (typeof value === "number" && Number.isFinite(value)) {
    const plain = normaliseNumber(String(value));
    if (plain !== null) into.add(plain);
    if (Number.isInteger(value)) {
      // Minor units of a two-digit currency also appear in major units.
      const major = normaliseNumber((value / 100).toFixed(2));
      if (major !== null) into.add(major);
    }
  } else if (typeof value === "string") {
    for (const m of value.matchAll(/\d[\d.,]*\d|\d/g)) {
      const n = normaliseNumber(m[0]);
      if (n !== null) into.add(n);
    }
  } else if (Array.isArray(value)) {
    for (const v of value as unknown[]) walk(v, into);
  } else if (typeof value === "object" && value !== null) {
    for (const v of Object.values(value)) walk(v, into);
  }
}

/** Every number found anywhere in the facts, normalised, with the major-unit form of integer fields. */
export function factNumbers(facts: unknown): Set<string> {
  const into = new Set<string>();
  walk(facts, into);
  return into;
}
