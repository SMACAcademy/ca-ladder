import { roundTo } from './round';

export { isWhole, roundTo } from './round';

/** Group digits the Indian way: the last three, then pairs. '12345678' becomes '1,23,45,678'. */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${head},${digits.slice(-3)}`;
}

/**
 * Format an amount in rupees with Indian digit grouping, for example 120000 becomes '₹ 1,20,000'.
 * Without `paise` the amount is rounded half away from zero to the rupee; with `paise` it always shows
 * two decimals. Negatives read '-₹ 4,500', or '(₹ 4,500)' with `brackets`.
 */
export function formatRupees(n: number, opts: { paise?: boolean; brackets?: boolean } = {}): string {
  if (!Number.isFinite(n)) throw new RangeError(`formatRupees needs a finite number, got ${n}`);
  const paise = opts.paise === true;
  const rounded = roundTo(n, paise ? 2 : 0);
  const abs = Math.abs(rounded);
  const text = paise ? abs.toFixed(2) : BigInt(abs).toString();
  const [whole = '0', fraction] = text.split('.');
  const body = `₹ ${groupIndian(whole)}${fraction === undefined ? '' : `.${fraction}`}`;
  if (rounded >= 0) return body;
  return opts.brackets === true ? `(${body})` : `-${body}`;
}

/** Format a percentage with up to `dp` decimals, trimming trailing zeros: 12.5 becomes '12.5%'. */
export function formatPercent(n: number, dp = 2): string {
  if (!Number.isFinite(n)) throw new RangeError(`formatPercent needs a finite number, got ${n}`);
  const fixed = roundTo(n, dp).toFixed(dp);
  const trimmed = fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
  return `${trimmed}%`;
}
