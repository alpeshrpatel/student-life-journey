import type { PlanEnhancement } from "../schemas/plan-enhancement";
import { SCOPE_PATTERNS } from "../guardrails/input-guardrails";
import { createOutputChain } from "../guardrails/output-guardrails";

export interface PlanBaseline {
  summary: string;
  tasks: { templateKey: string; title: string; reason: string; phase: string; category: string }[];
}

const URL = /https?:\/\/|\bwww\./i;
const CURRENCY_AMOUNT = /[$€£¥₹]\s?\d|\d\s?(?:USD|EUR|GBP|CAD|AUD|NZD|INR|JPY|CHF|CNY)\b/i;
const norm = (s: string): string => s.trim().toLowerCase();

/**
 * Business rules that run after Zod (05 §9). Offending items are dropped, never truncated, and listed
 * as "reason:<key>" or "task:<title>". A summary the output guardrails block is replaced by the baseline's.
 */
export function applyPlanEnhancementRules(
  raw: PlanEnhancement,
  baseline: PlanBaseline,
): { clean: PlanEnhancement; dropped: string[] } {
  const dropped: string[] = [];
  const keys = new Set(baseline.tasks.map((t) => t.templateKey));
  const titles = new Set(baseline.tasks.map((t) => norm(t.title)));

  const reasons = raw.reasons.filter((r) => {
    if (keys.has(r.templateKey)) return true;
    dropped.push(`reason:${r.templateKey}`);
    return false;
  });

  const extraTasks = raw.extraTasks.filter((t) => {
    const text = `${t.title} ${t.reason}`;
    const bad =
      titles.has(norm(t.title)) ||
      URL.test(text) ||
      CURRENCY_AMOUNT.test(text) ||
      SCOPE_PATTERNS.some((p) => p.test(t.title));
    if (bad) dropped.push(`task:${t.title}`);
    return !bad;
  });

  const checked = createOutputChain().run({
    text: raw.summary,
    facts: { baseline },
    locale: "en",
    countryCode: null,
  });
  const summary = checked.blocked ? baseline.summary : checked.text;
  if (checked.blocked) dropped.push("summary");

  return { clean: { summary, reasons, extraTasks }, dropped };
}
