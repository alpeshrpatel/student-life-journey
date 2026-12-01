/** Money as an integer amount in minor units plus an ISO 4217 currency code. */
export interface Money {
  readonly amountMinor: number;
  readonly currency: string;
}

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

const ZERO_DIGIT_CURRENCIES = new Set([
  "JPY",
  "KRW",
  "VND",
  "CLP",
  "ISK",
  "UGX",
  "XAF",
  "XOF",
  "PYG",
  "RWF",
  "KMF",
  "GNF",
  "DJF",
  "BIF",
  "VUV",
  "XPF",
]);

const THREE_DIGIT_CURRENCIES = new Set(["BHD", "KWD", "OMR", "JOD", "TND", "IQD", "LYD"]);

/** Builds a Money value; throws `RangeError` on a non-integer amount or a bad currency code. */
export function money(amountMinor: number, currency: string): Money {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, got ${String(amountMinor)}`);
  }
  if (!CURRENCY_PATTERN.test(currency)) {
    throw new RangeError(`currency must be three upper-case letters, got "${currency}"`);
  }
  return Object.freeze({ amountMinor, currency });
}

/** Adds two amounts of the same currency; throws `RangeError` on different currencies. */
export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new RangeError(`cannot add ${a.currency} to ${b.currency}`);
  }
  return money(a.amountMinor + b.amountMinor, a.currency);
}

/** Integer sum of minor amounts; throws `RangeError` on a non-integer. */
export function sumMinor(amounts: readonly number[]): number {
  let total = 0;
  for (const amount of amounts) {
    if (!Number.isSafeInteger(amount)) {
      throw new RangeError(`amount must be a safe integer, got ${String(amount)}`);
    }
    total += amount;
  }
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("sum exceeds the safe integer range");
  }
  return total;
}

/** `amountMinor * numerator / denominator`, rounded half up; integer arguments only. */
export function scaleMinor(amountMinor: number, numerator: number, denominator: number): number {
  for (const value of [amountMinor, numerator, denominator]) {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`scaleMinor takes integers only, got ${String(value)}`);
    }
  }
  if (denominator === 0) {
    throw new RangeError("denominator must not be 0");
  }
  return Math.round((amountMinor * numerator) / denominator);
}

/** `partMinor` as a whole percent of `wholeMinor`, rounded; `null` when `wholeMinor <= 0`. */
export function percentOf(partMinor: number, wholeMinor: number): number | null {
  if (wholeMinor <= 0) {
    return null;
  }
  return Math.round((partMinor * 100) / wholeMinor);
}

/** Number of minor-unit digits for a currency (ISO 4217 exponent). */
export function minorUnitDigits(currency: string): 0 | 2 | 3 {
  if (ZERO_DIGIT_CURRENCIES.has(currency)) {
    return 0;
  }
  if (THREE_DIGIT_CURRENCIES.has(currency)) {
    return 3;
  }
  return 2;
}

/** Converts a major-unit amount (for example dollars) to minor units; rejects `NaN` and `Infinity`. */
export function toMinor(major: number, currency: string): number {
  if (!Number.isFinite(major)) {
    throw new RangeError(`major amount must be finite, got ${String(major)}`);
  }
  return Math.round(major * 10 ** minorUnitDigits(currency));
}

/** Converts minor units back to a major-unit number (for inputs, never for arithmetic). */
export function toMajor(amountMinor: number, currency: string): number {
  return amountMinor / 10 ** minorUnitDigits(currency);
}
