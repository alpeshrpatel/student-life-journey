import { en } from "./en.js";

/** "es" and "zh-Hans" are added by S-R3-033. */
export type DomainLocale = "en";
export type DomainMessages = Record<string, string>;

const CATALOGUES: Record<DomainLocale, DomainMessages> = { en };

function catalogueFor(locale: string): DomainMessages {
  const base = locale.split("-")[0] ?? "en";
  return (CATALOGUES as Record<string, DomainMessages | undefined>)[base] ?? en;
}

/** Looks up `key` in the locale (falling back to English) and replaces `{name}` placeholders. */
export function domainMessage(
  locale: string,
  key: string,
  vars: Record<string, string | number> = {},
): string {
  const template = catalogueFor(locale)[key] ?? en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}
