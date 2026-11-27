/**
 * Generator-level pieces the partnership topics share: the convention sentences that read the same in
 * every topic, dates in a 1 April to 31 March financial year, month counting, and small text and number
 * helpers. The arithmetic lives in `src/engine/accounting/partnership.ts`; sentences that belong to one
 * topic stay in that topic's own shared file.
 */
import { formatRupees } from '@/engine/math/money';

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_RUPEES = 'Give the answer in whole rupees.';
export const SIGNED_PROFIT_LOSS = 'Enter a profit as a positive amount and a loss as a negative amount.';

// ---------------------------------------------------------------- dates (financial year from 1 April)

export const MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
] as const;

const calendarYear = (y: number, i: number) => (i < 9 ? y : y + 1);
/** '31 March 2026' for the financial year starting 1 April 2025. */
export const yearEnd = (y: number) => `31 March ${y + 1}`;
/** '1 April 2025' */
export const yearStart = (y: number) => `1 April ${y}`;
/** '1 October 2025': the first day of month `i` (0 = April) of the financial year starting `y`. */
export const firstOf = (y: number, i: number) => `1 ${MONTHS[i]} ${calendarYear(y, i)}`;

/** '30 June 2025': the last day of month i (0 = April) of the financial year starting y. */
export function endOf(y: number, i: number): string {
  const cy = calendarYear(y, i);
  const leap = (cy % 4 === 0 && cy % 100 !== 0) || cy % 400 === 0;
  const days = [30, 31, 30, 31, 31, 30, 31, 30, 31, 31, leap ? 29 : 28, 31][i];
  return `${days} ${MONTHS[i]} ${cy}`;
}

/** Month index (0 = April) named in a date such as '1 October 2025'; -1 if none. */
export const monthIndexIn = (date: string) => MONTHS.findIndex((m) => date.includes(m));

// ---------------------------------------------------------------- counting months
// A date on the first of a month and a date on the last day of a month count differently: from 1 October
// to 31 March is 6 months, from 31 October to 31 March is 5.

/** Complete months from the first of month `i` to 31 March: 1 April gives 12, 1 March gives 1. */
export const monthsToYearEnd = (i: number) => 12 - i;
/** Months from a date on the first of a month to 31 March: '1 October 2025' gives 6. */
export const monthsLeftAfter = (date: string) => 12 - monthIndexIn(date);
/** Months from the day after a date on the last day of a month to 31 March: '30 June 2025' gives 9. */
export const monthsAfterEndOf = (date: string) => 11 - monthIndexIn(date);
/** Whole months from 1 April to the end of the month named in a date on the last day of a month: '30 June 2025' gives 3. */
export const monthsToEndOf = (date: string) => monthIndexIn(date) + 1;

// ---------------------------------------------------------------- text and numbers

export const months = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`;
/** '5:3:2' */
export const ratioText = (terms: readonly number[]) => terms.join(':');
export const sumOf = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);
export const rupees = (n: number) => formatRupees(n);

/** 'Asha and Bimal' or 'Asha, Bimal and Chitra'. */
export function andList(xs: readonly string[]): string {
  if (xs.length <= 1) return xs[0] ?? '';
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

// ---------------------------------------------------------------- reading amounts back (for verify)

export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/**
 * Read an amount back from a cell: '₹ 1,20,000', '8%', '6 months', 'Nil' and '—' (zero). A debit
 * ('(Dr) ₹ 4,000') or a minus sign ('-₹ 4,000', '-4,000') makes it negative; NaN when there is none.
 */
export function readAmount(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const t = cell.trim();
  if (t === 'Nil' || t === '—') return 0;
  const m = /[\d,]+(\.\d+)?/.exec(t);
  if (!m) return NaN;
  const n = Number(m[0].replace(/,/g, ''));
  return /\(Dr\)|^-/.test(t) ? -n : n;
}

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}
