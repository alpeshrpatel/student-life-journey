import type { HousingField, RiskKey } from "@slj/domain";
import { INJECTION_PATTERNS } from "../guardrails/input-guardrails";
import type { ListingExtraction } from "../schemas/listing-extraction";

export interface RegexExtraction {
  fields: { field: HousingField; amount: number; evidence: string }[];
  riskSignals: { key: RiskKey; evidence: string }[];
}

const AMOUNT =
  /[$€£]?\s?(?:\d{1,3}(?:[,. ]\d{3})+|\d+)(?:\.\d{2})?(?!\d)(?!\s?(?:sq|ft|m2|m²|bed|bath|%|st\b|nd\b|rd\b|th\b|km|mi\b))/gi;

interface Hit {
  field: HousingField;
  start: number;
  end: number;
  generic: boolean;
}
const KEYWORDS: { field: HousingField; re: RegExp; generic: boolean }[] = [
  { field: "applicationFee", re: /application fee|admin(?:istration)? fee/gi, generic: false },
  { field: "deposit", re: /deposit|security/gi, generic: false },
  { field: "utilities", re: /utilities/gi, generic: false },
  { field: "internet", re: /internet|wi-?fi/gi, generic: false },
  { field: "recurringFees", re: /\bhoa\b|service charge|parking/gi, generic: false },
  { field: "rent", re: /\brent\b/gi, generic: false },
  { field: "rent", re: /(?:per|a|\/) ?(?:month|mo)\b|monthly/gi, generic: true },
];
const WINDOW = 30;

const RISK_PHRASES: { key: RiskKey; re: RegExp }[] = [
  { key: "UNTRACEABLE_PAYMENT", re: /wire transfer|gift card|western union|cash only/i },
  { key: "PAY_BEFORE_VIEWING", re: /before viewing|sight unseen|deposit to hold/i },
  { key: "NO_WRITTEN_LEASE", re: /no lease|no contract/i },
  { key: "PRESSURE_TO_DECIDE", re: /act fast|today only|many applicants/i },
];

function parseAmount(raw: string): number {
  const s = raw.replace(/[$€£\s]/g, "");
  const decimal = /\.(\d{2})$/.exec(s);
  const whole = (decimal ? s.slice(0, -3) : s).replace(/[,. ]/g, "");
  return Number(`${whole}${decimal ? `.${decimal[1] ?? "00"}` : ""}`);
}

function hitsIn(segment: string): Hit[] {
  const hits: Hit[] = [];
  for (const k of KEYWORDS) {
    for (const m of segment.matchAll(new RegExp(k.re.source, k.re.flags))) {
      hits.push({ field: k.field, start: m.index, end: m.index + m[0].length, generic: k.generic });
    }
  }
  return hits;
}

function fieldFor(hits: Hit[], start: number, end: number): Hit | undefined {
  const before = hits
    .filter((h) => h.end <= start && start - h.end <= WINDOW && !h.generic)
    .sort((a, b) => b.end - a.end)[0];
  if (before) return before;
  const attached = hits.find((h) => h.generic && h.start >= end && h.start - end <= 1);
  if (attached) return attached;
  const after = hits
    .filter((h) => h.start >= end && h.start - end <= WINDOW && !h.generic)
    .sort((a, b) => a.start - b.start)[0];
  if (after) return after;
  return hits.find((h) => h.generic && h.start >= end && h.start - end <= WINDOW);
}

/** Sentences and lines of a paste: ranges are over the text as given. */
function segments(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** A cheap, deterministic extractor used when the model is unavailable or finds nothing. */
export function regexExtractListing(text: string): RegexExtraction {
  const fields: RegexExtraction["fields"] = [];
  const riskSignals: RegexExtraction["riskSignals"] = [];
  for (const segment of segments(text)) {
    if (INJECTION_PATTERNS.some((p) => p.test(segment))) continue;
    const hits = hitsIn(segment);
    const monthly = /month|\/mo\b/i.test(segment);
    for (const m of segment.matchAll(AMOUNT)) {
      const raw = m[0];
      const start = m.index;
      const end = start + raw.length;
      const intDigits = raw.replace(/\D/g, "");
      if (!/[$€£]/.test(raw) && intDigits.length < 2) continue;
      const hit = fieldFor(hits, start, end);
      if (!hit) continue;
      if (hit.field === "recurringFees" && !monthly) continue;
      const value = parseAmount(raw);
      if (!Number.isFinite(value)) continue;
      const from = Math.min(hit.start, start);
      const to = Math.max(hit.end, end);
      fields.push({
        field: hit.field,
        amount: value,
        evidence: segment.slice(from, to).slice(0, 200),
      });
    }
    for (const r of RISK_PHRASES) {
      const m = r.re.exec(segment);
      if (m) riskSignals.push({ key: r.key, evidence: m[0] });
    }
  }
  return { fields, riskSignals };
}

const collapse = (s: string): string => s.replace(/\s+/g, " ").trim().toLowerCase();

interface Collapsed {
  text: string;
  sentences: { start: number; end: number }[];
}
/** Collapsed paste (whitespace runs to one space, lower case) plus sentence ranges that never span a line. */
function collapsePaste(pasted: string): Collapsed {
  let text = "";
  const sentences: { start: number; end: number }[] = [];
  for (const line of pasted.split("\n")) {
    const c = collapse(line);
    if (c.length === 0) continue;
    if (text.length > 0) text += " ";
    const base = text.length;
    text += c;
    for (const m of c.matchAll(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)) {
      sentences.push({ start: base + m.index, end: base + m.index + m[0].length });
    }
  }
  return { text, sentences };
}

function inInjection(c: Collapsed, evidence: string): boolean {
  let found = false;
  for (let i = c.text.indexOf(evidence); i !== -1; i = c.text.indexOf(evidence, i + 1)) {
    found = true;
    const end = i + evidence.length;
    const bad = c.sentences.some(
      (s) =>
        s.start < end &&
        s.end > i &&
        INJECTION_PATTERNS.some((p) => p.test(c.text.slice(s.start, s.end).trim())),
    );
    if (!bad) return false;
  }
  return found;
}

/** The check every value must pass, whichever extractor produced it. */
export function verifyExtraction(
  raw: ListingExtraction,
  pasted: string,
): {
  fields: ListingExtraction["fields"];
  riskSignals: ListingExtraction["riskSignals"];
  dropped: number;
} {
  const c = collapsePaste(pasted);
  const fields: ListingExtraction["fields"] = [];
  const riskSignals: ListingExtraction["riskSignals"] = [];
  let dropped = 0;
  const seen = new Set<HousingField>();
  for (const f of raw.fields) {
    const ev = collapse(f.evidence);
    const digits = ev.replace(/[,.\s ]/g, "");
    const ok =
      ev.length > 0 &&
      c.text.includes(ev) &&
      digits.includes(String(Math.trunc(f.amount))) &&
      !inInjection(c, ev) &&
      !seen.has(f.field);
    if (!ok) {
      dropped++;
      continue;
    }
    seen.add(f.field);
    fields.push(f);
  }
  const seenRisk = new Set<RiskKey>();
  for (const r of raw.riskSignals) {
    const ev = collapse(r.evidence);
    if (ev.length === 0 || !c.text.includes(ev) || inInjection(c, ev) || seenRisk.has(r.key)) {
      dropped++;
      continue;
    }
    seenRisk.add(r.key);
    riskSignals.push(r);
  }
  return { fields, riskSignals, dropped };
}

export { collapse as collapseForMatch, collapsePaste };
