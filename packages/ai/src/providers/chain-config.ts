export interface ChainEntry {
  providerKey: string;
  model: string | null;
}

export interface ProviderSecrets {
  OPENAI_API_KEY?: string;
  GEMINI_API_KEY?: string;
  WORKERS_AI_API_TOKEN?: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
}

export interface EndpointConfig {
  baseUrl: (cfg: ProviderSecrets) => string | null;
  apiKey: (cfg: ProviderSecrets) => string | undefined;
  jsonSchema: boolean;
}

/** Endpoint table from ADR-0008. A missing secret makes the endpoint unusable, so the entry is skipped. */
export const ENDPOINTS: Record<string, EndpointConfig> = {
  openai: {
    baseUrl: () => "https://api.openai.com/v1",
    apiKey: (c) => c.OPENAI_API_KEY,
    jsonSchema: true,
  },
  gemini: {
    baseUrl: () => "https://generativelanguage.googleapis.com/v1beta/openai",
    apiKey: (c) => c.GEMINI_API_KEY,
    jsonSchema: false,
  },
  "workers-ai": {
    baseUrl: (c) =>
      c.CLOUDFLARE_ACCOUNT_ID
        ? `https://api.cloudflare.com/client/v4/accounts/${c.CLOUDFLARE_ACCOUNT_ID}/ai/v1`
        : null,
    apiKey: (c) => c.WORKERS_AI_API_TOKEN,
    jsonSchema: false,
  },
};

const HEURISTIC: ChainEntry = { providerKey: "heuristic", model: null };

/**
 * "openai:gpt-5-mini,heuristic" → entries. Always ends with `heuristic` (appended if missing);
 * entries after `heuristic` are dropped. A model may contain `:` or `/`: only the first colon splits.
 */
export function parseChain(value: string | undefined): ChainEntry[] {
  const out: ChainEntry[] = [];
  for (const raw of (value ?? "").split(",")) {
    const part = raw.trim();
    if (part === "") continue;
    if (part === "heuristic") break;
    const colon = part.indexOf(":");
    if (colon <= 0 || colon === part.length - 1) {
      out.push({ providerKey: part, model: null });
    } else {
      out.push({ providerKey: part.slice(0, colon), model: part.slice(colon + 1) });
    }
  }
  return [...out, HEURISTIC];
}
