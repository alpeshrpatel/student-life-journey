/** Number of minor-unit digits for a currency, from Intl (USD 2, JPY 0, KWD 3). */
export function currencyDigits(currency: string): number {
  return (
    new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  );
}

function separators(locale: string): { decimal: string; group: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  return {
    decimal: parts.find((part) => part.type === "decimal")?.value ?? ".",
    group: parts.find((part) => part.type === "group")?.value ?? ",",
  };
}

const SPACES = /[\s  ']/g;

/** True when `digits` is grouped in threes by `mark` ("1,100", "12,345,678"). */
function isGrouped(text: string, mark: string): boolean {
  const pieces = text.split(mark);
  return (
    pieces.length > 1 &&
    /^\d{1,3}$/.test(pieces[0] ?? "") &&
    pieces.slice(1).every((piece) => /^\d{3}$/.test(piece))
  );
}

/**
 * Parses what a person types ("1,100", "1100.50", "1.100,50") into minor units.
 * Returns null for empty or invalid text (letters, negatives, too many decimals).
 */
export function parseMoneyInput(text: string, currency: string, locale: string): number | null {
  const cleaned = text.replace(SPACES, "");
  if (cleaned === "" || !/^[\d.,]+$/.test(cleaned)) return null;
  const { decimal } = separators(locale);
  const other = decimal === "," ? "." : ",";

  let integer = cleaned;
  let fraction = "";
  const lastDecimal = cleaned.lastIndexOf(decimal);
  if (lastDecimal >= 0) {
    integer = cleaned.slice(0, lastDecimal);
    fraction = cleaned.slice(lastDecimal + 1);
  } else if (cleaned.includes(other) && !isGrouped(cleaned, other)) {
    // "1100.50" typed under a comma-decimal locale (or "12,5" under a dot-decimal one).
    const lastOther = cleaned.lastIndexOf(other);
    integer = cleaned.slice(0, lastOther);
    fraction = cleaned.slice(lastOther + 1);
  }

  if (integer.includes(decimal)) return null;
  if (integer.includes(other) || integer.includes(",") || integer.includes(".")) {
    const mark = integer.includes(other) ? other : decimal === "," ? "." : ",";
    if (!isGrouped(integer, mark)) return null;
    integer = integer.split(mark).join("");
  }
  if (integer === "" && fraction === "") return null;
  if (!/^\d*$/.test(integer) || !/^\d*$/.test(fraction)) return null;

  const digits = currencyDigits(currency);
  if (fraction.length > digits) return null;
  const minor = Number((integer === "" ? "0" : integer) + fraction.padEnd(digits, "0"));
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Minor units back to editable text: "1100" or "1100.50", no grouping. */
export function minorToInputText(amountMinor: number, currency: string): string {
  const digits = currencyDigits(currency);
  const divisor = 10 ** digits;
  const whole = Math.trunc(amountMinor / divisor);
  const rest = Math.abs(amountMinor % divisor);
  return rest === 0 ? String(whole) : `${String(whole)}.${String(rest).padStart(digits, "0")}`;
}
