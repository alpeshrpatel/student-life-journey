import { toMajor } from "@slj/domain";
import type { ChatMessage } from "../core/provider";
import { estimateTokens, type Facts } from "../core/types";
import { redactPii } from "./redact";
import type { UserContext } from "./user-context";

export interface ContextBudget {
  digestTokens: number;
  factsTokens: number;
  summaryTokens: number;
  historyTokens: number;
  messageTokens: number;
}

/** 05 §10: context digest 300, tool facts 400, summary 150, last turns 600, user message 250. */
export const CONCIERGE_BUDGET: ContextBudget = {
  digestTokens: 300,
  factsTokens: 400,
  summaryTokens: 150,
  historyTokens: 600,
  messageTokens: 250,
};

export interface BuiltContext {
  digest: string;
  facts: Facts;
  summary: string | null;
  history: ChatMessage[];
  message: string;
  /** Names every trimming action, for example "history:2". */
  trimmed: string[];
}

/** Keys that never leave the server, wherever they appear in the facts. */
const FORBIDDEN_KEYS = new Set([
  "userid",
  "id",
  "name",
  "displayname",
  "email",
  "homelabel",
  "homeaddress",
  "address",
  "origin",
  "lat",
  "lng",
  "lon",
  "latitude",
  "longitude",
  "coordinates",
  "session",
  "token",
]);

function scrub(value: unknown): unknown {
  if (Array.isArray(value)) return (value as unknown[]).map(scrub);
  if (typeof value === "object" && value !== null) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (!FORBIDDEN_KEYS.has(k.toLowerCase())) out[k] = scrub(v);
    }
    return out;
  }
  if (typeof value === "string") return redactPii(value).text;
  return value;
}

const money = (minor: number | null, currency: string): string =>
  minor === null ? "not set" : `${toMajor(minor, currency)} ${currency}`;

/** A fixed, minimal description of the mover: no id, name, email, address, coordinates or origin. */
export function buildDigest(ctx: UserContext): string {
  const { relocation: r, housing: h, journey: j, tasks: t } = ctx;
  return [
    `Destination: ${redactPii(r.destination).text}`,
    `Journey: ${j.phase}, days until arrival: ${j.daysUntilArrival}`,
    `Late arrival: ${j.lateArrival ? "yes" : "no"}`,
    `Housing: ${h.status}, budget: ${money(h.budgetMinor, ctx.currency)}`,
    `Monthly budget: ${money(r.monthlyBudgetMinor, ctx.currency)}`,
    `Transport: ${r.transportPrefs.length ? r.transportPrefs.join(", ") : "not set"}`,
    `Tasks: ${t.open.length} open, ${t.doneCount} done`,
    `Currency: ${ctx.currency}, locale: ${ctx.locale}`,
  ].join("\n");
}

const tokensOf = (messages: ChatMessage[]): number =>
  messages.reduce((n, m) => n + estimateTokens(m.content), 0);
const LISTS = ["openTasks", "topPriorities"] as const;

export class ContextBuilder {
  build(
    input: {
      userContext: UserContext;
      facts: Facts;
      summary: string | null;
      history: ChatMessage[];
      message: string;
    },
    budget: ContextBudget = CONCIERGE_BUDGET,
  ): BuiltContext {
    const trimmed: string[] = [];

    // History: redact, then drop the oldest turns until it fits.
    let history = input.history.map((m) => ({ role: m.role, content: redactPii(m.content).text }));
    let dropped = 0;
    while (history.length > 0 && tokensOf(history) > budget.historyTokens) {
      history = history.slice(1);
      dropped += 1;
    }
    if (dropped > 0) trimmed.push(`history:${dropped}`);

    // Summary: cut to its budget.
    let summary = input.summary === null ? null : redactPii(input.summary).text;
    if (summary !== null && estimateTokens(summary) > budget.summaryTokens) {
      summary = summary.slice(0, budget.summaryTokens * 4);
      trimmed.push("summary:cut");
    }

    // Facts: scrub, then drop the lowest-ranked list entries until they fit.
    const facts = scrub(input.facts) as Facts;
    let removed = 0;
    while (estimateTokens(JSON.stringify(facts)) > budget.factsTokens) {
      const key = LISTS.find((k) => Array.isArray(facts[k]) && (facts[k] as unknown[]).length > 0);
      if (key === undefined) break;
      (facts[key] as unknown[]).pop();
      removed += 1;
    }
    if (removed > 0) trimmed.push(`facts:${removed}`);

    // The user message is cut last.
    let message = redactPii(input.message).text;
    if (estimateTokens(message) > budget.messageTokens) {
      message = message.slice(0, budget.messageTokens * 4);
      trimmed.push("message:cut");
    }

    return { digest: buildDigest(input.userContext), facts, summary, history, message, trimmed };
  }
}
