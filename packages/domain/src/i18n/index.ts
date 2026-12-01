import { en } from "./en.js";
import type { DomainMessages } from "./types.js";

/** "es" and "zh-Hans" are added by S-R3-033. */
export type DomainLocale = "en";
export type { DomainMessages } from "./types.js";

const CATALOGUES: Record<DomainLocale, DomainMessages> = { en };

/** Looks up a message, falling back to English, and replaces `{name}` variables. */
export function domainMessage(
  locale: string,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const catalogue = (CATALOGUES as Record<string, DomainMessages | undefined>)[locale];
  const template = catalogue?.[key] ?? en[key] ?? key;
  if (vars === undefined) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}
