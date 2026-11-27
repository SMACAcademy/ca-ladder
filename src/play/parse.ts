/**
 * Parsing of learner-typed numeric and ratio answers.
 * Pure functions; no rounding is applied.
 */

// Western (120,000) or Indian (1,20,000) grouping, or plain digits; optional decimals.
const INTEGER_PART = String.raw`(?:\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+|\d+)`;
const NUMBER_BODY = String.raw`(?:${INTEGER_PART}(?:\.\d*)?|\.\d+)`;
const NUMBER_PATTERN = new RegExp(
  String.raw`^([+-])?\s*(?:₹|rs\.?)?\s*([+-])?\s*(${NUMBER_BODY})\s*(?:%|/-)?$`,
  'i',
);

/**
 * Parses a typed number. Accepts a leading currency marker (₹, Rs., Rs), a sign (+, -, or the
 * Unicode minus), Indian or Western digit grouping, a trailing % or "/-", and accounting
 * negatives such as (4,500). Returns null for anything else, including empty input.
 */
export function parseNumber(input: string): number | null {
  let s = input.replace(/[−–]/g, '-').trim();
  if (s === '') return null;

  let negative = false;
  const paren = /^\(\s*(.*?)\s*\)\s*(%?)$/.exec(s);
  if (paren) {
    negative = true;
    s = (paren[1] ?? '') + (paren[2] ?? '');
  }

  const m = NUMBER_PATTERN.exec(s);
  if (!m) return null;

  const [, signBefore, signAfter, body] = m;
  if (signBefore && signAfter) return null;
  const sign = signBefore ?? signAfter;
  if (negative && sign) return null;

  const value = Number((body ?? '').replace(/,/g, ''));
  if (!Number.isFinite(value)) return null;
  if (negative || sign === '-') return value === 0 ? 0 : -value;
  return value;
}

/** Parses "3:2", "3 : 2" or "3/2" into [3, 2]. Both parts must be positive. Not reduced. */
export function parseRatio(input: string): [number, number] | null {
  const parts = input.replace(/[−–]/g, '-').split(/[:/]/);
  if (parts.length !== 2) return null;
  const a = parseNumber(parts[0] ?? '');
  const b = parseNumber(parts[1] ?? '');
  if (a === null || b === null || a <= 0 || b <= 0) return null;
  return [a, b];
}

/** True when a:b and c:d are the same ratio (cross-multiplication). */
export function ratioEquals(a: [number, number], b: [number, number]): boolean {
  const left = a[0] * b[1];
  const right = a[1] * b[0];
  return Math.abs(left - right) <= 1e-9 * Math.max(1, Math.abs(left), Math.abs(right));
}
