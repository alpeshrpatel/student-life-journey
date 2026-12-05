import type { Intent } from "../schemas/intent";

export type GuardrailStage = "input" | "output";
export type GuardrailVerdict =
  | { action: "pass"; flags?: string[] }
  | { action: "repair"; text: string; reason: string }
  | { action: "block"; reason: string; safeReply: string };
export interface GuardrailInput {
  text: string;
  intent?: Intent;
  facts?: Record<string, unknown>;
  locale: string;
  countryCode: string | null;
}
export interface Guardrail {
  readonly name: string;
  readonly stage: GuardrailStage;
  check(input: GuardrailInput): GuardrailVerdict;
}

export interface ChainResult {
  text: string;
  blocked: null | { by: string; reason: string; safeReply: string; intent: Intent };
  fired: string[];
  flags: string[];
}

const BLOCK_INTENT: Record<string, Intent> = {
  EmergencyGuardrail: "EMERGENCY",
  ScopeGuardrail: "OUT_OF_SCOPE",
};

/** A repair whose reason starts with `flag:<name>` also raises that flag. */
const FLAG_REASON = /^flag:([A-Za-z]+)/;

/** Chain of responsibility: repairs rewrite the text for the next guardrail; the first block stops the chain. */
export class GuardrailChain {
  constructor(private readonly guardrails: Guardrail[]) {}

  run(input: GuardrailInput): ChainResult {
    let text = input.text;
    const fired: string[] = [];
    const flags: string[] = [];
    for (const g of this.guardrails) {
      const v = g.check({ ...input, text });
      if (v.action === "block") {
        fired.push(g.name);
        return {
          text,
          blocked: {
            by: g.name,
            reason: v.reason,
            safeReply: v.safeReply,
            intent: BLOCK_INTENT[g.name] ?? "GENERAL",
          },
          fired,
          flags,
        };
      }
      if (v.action === "repair") {
        text = v.text;
        fired.push(g.name);
        const flag = FLAG_REASON.exec(v.reason)?.[1];
        if (flag !== undefined) flags.push(flag);
      } else if (v.flags !== undefined && v.flags.length > 0) {
        fired.push(g.name);
        flags.push(...v.flags);
      }
    }
    return { text, blocked: null, fired, flags };
  }
}
