export const REDACTED = "[redacted]";

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi;
const LONG_DIGITS = /(?<![\d.,])\d{9,}(?![\d])/g;
const PHONE = /(?<![\w$.,])\+?\(?\d[\d\s().-]{5,}\d(?![\w])/g;
const ISO_DATE = /\d{4}-\d{2}-\d{2}/g;
const MASK = "\u0001";

/**
 * Replaces email addresses, phone numbers (7+ digits with common separators) and long digit runs
 * (9+ digits: passports, accounts, cards). Amounts, ISO dates and clock times are left alone.
 */
export function redactPii(text: string): { text: string; redactions: number } {
  let redactions = 0;
  const hit = (): string => {
    redactions += 1;
    return REDACTED;
  };
  // Hide ISO dates so that "2026-11-16 2026-11-20" is not read as one phone number.
  const dates: string[] = [];
  let out = text.replace(ISO_DATE, (d) => {
    dates.push(d);
    return `${MASK}${dates.length - 1}${MASK}`;
  });
  out = out.replace(EMAIL, hit).replace(LONG_DIGITS, hit);
  out = out.replace(PHONE, (m) => (m.replace(/\D/g, "").length >= 7 ? hit() : m));
  out = out.replace(
    new RegExp(`${MASK}(\\d+)${MASK}`, "g"),
    (_, i: string) => dates[Number(i)] ?? "",
  );
  return { text: out, redactions };
}
