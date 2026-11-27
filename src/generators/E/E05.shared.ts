/**
 * Shared pieces for the E05 supply and equilibrium templates: template metadata, convention
 * sentences, goods and producers, option formats, the linear market every equilibrium template
 * builds on and readers for `verify`. The option builders come from the shared objective-paper module.
 */
import type { Difficulty, McqQuestion } from '@/content/types';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';
import { asShown, count, type FigureFormat } from '../shared/objective';

export {
  answerText,
  count,
  err,
  figureMcq,
  roundSafe,
  textMcq,
  withRetries,
  type FigureFormat,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'E05';

/** Static fields of an E05 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const PERCENT_METHOD =
  'Use the percentage method: the change in quantity supplied as a share of the original quantity, divided by the change in price as a share of the original price.';
export const ARC_METHOD =
  'Use the arc method: Es = [(Q2 − Q1) ÷ (Q2 + Q1)] × [(P2 + P1) ÷ (P2 − P1)], where P1 and Q1 are the original values.';
export const POINT_METHOD = 'Use the point method: Es = (dQ ÷ dP) × (P ÷ Q), where dQ ÷ dP is the number multiplying P in the supply function.';
export const TWO_DP = 'Give the elasticity correct to two decimal places.';
export const OTHERS_FIXED = 'All determinants of supply other than the good’s own price stay unchanged.';
export const MARKET_FIXED = 'All other determinants of demand and supply stay unchanged.';
export const ORIGINAL_BASE = 'Percentage changes are measured from the original values.';
export const LINEAR_MARKET = 'P is the price in rupees and Q is the quantity in units a week. The market is competitive and clears where the quantity demanded equals the quantity supplied.';
export const NORMAL_CURVES = 'The demand curve slopes downward and the supply curve slopes upward.';
export const NEAREST_RUPEE = 'Amounts in the options are rounded to the nearest rupee.';
export const NEAREST_UNIT = 'Quantities in the options are rounded to the nearest whole unit.';

// ---------------------------------------------------------------- goods and producers

export const PRODUCERS = [
  'Nilgiri Mills', 'Sahyadri Foods', 'Kaveri Agro', 'Malwa Oil Mills', 'Deccan Industries', 'Ganga Agro Products',
  'Konark Manufacturing', 'Teesta Foods', 'Vindhya Mills', 'Godavari Industries', 'Thar Agro', 'Narmada Mills',
] as const;

export const FARMERS = ['Meera', 'Arjun', 'Farah', 'Rohan', 'Kavya', 'Imran', 'Lakshmi', 'Tenzin', 'Gurpreet', 'Joseph'] as const;

export interface Good {
  name: string;
  unit: string;
  units: string;
  /** Counted in its own name ('school bags'), so an amount reads '200 school bags'. */
  countable?: true;
  prices: readonly number[];
}

export const GOODS: readonly Good[] = [
  { name: 'wheat flour', unit: 'kg', units: 'kg', prices: [30, 40, 50, 60, 80] },
  { name: 'mustard oil', unit: 'litre', units: 'litres', prices: [120, 150, 160, 200, 240] },
  { name: 'cotton yarn', unit: 'kg', units: 'kg', prices: [200, 250, 300, 320, 400] },
  { name: 'sugar', unit: 'kg', units: 'kg', prices: [40, 50, 60, 64, 80] },
  { name: 'cement', unit: 'bag', units: 'bags', prices: [300, 320, 350, 400, 450] },
  { name: 'biscuits', unit: 'packet', units: 'packets', prices: [20, 25, 30, 40, 50] },
  { name: 'printing paper', unit: 'ream', units: 'reams', prices: [200, 250, 300, 400, 500] },
  { name: 'school bags', unit: 'bag', units: 'bags', countable: true, prices: [400, 500, 600, 750, 800] },
  { name: 'ceiling fans', unit: 'fan', units: 'fans', countable: true, prices: [1000, 1200, 1500, 1600, 2000] },
  { name: 'steel tubes', unit: 'tube', units: 'tubes', countable: true, prices: [100, 150, 200, 250, 400] },
];

export const amountOf = (good: Good, n: number) => (good.countable ? `${count(n)} ${good.name}` : `${count(n)} ${good.units} of ${good.name}`);
export const producer = (rng: Rng) => rng.pick(PRODUCERS);
export const rupees = (n: number) => formatRupees(n);

// ---------------------------------------------------------------- figures and formats

export const fixed2 = (n: number) => asShown(n, 2).toFixed(2);
export const ELASTICITY: FigureFormat = { dp: 2, text: (n) => fixed2(n), signed: false };
export const PCT: FigureFormat = { dp: 2, text: (n) => `${fixed2(n)}%`, signed: false };
export const RUPEES: FigureFormat = { dp: 0, text: (n) => formatRupees(n), signed: false, roundingNote: NEAREST_RUPEE };
export const unitsFormat = (units: string): FigureFormat => ({
  dp: 0,
  text: (n) => `${count(n)} ${units}`,
  signed: false,
  roundingNote: NEAREST_UNIT,
});

/** '20%' or '12.5%': a percentage printed with no trailing zeros. */
export const pctText = (x: number) => `${String(roundTo(x, 4))}%`;
export const isWhole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

// ---------------------------------------------------------------- functions as printed

/** 'Qs = −200 + 8P', 'Qs = 150 + 3P' or 'Qs = 6P'. */
export function supplyText(intercept: number, d: number): string {
  if (intercept === 0) return `Qs = ${d}P`;
  return intercept < 0 ? `Qs = −${count(-intercept)} + ${d}P` : `Qs = ${count(intercept)} + ${d}P`;
}
export const demandText = (a: number, b: number) => `Qd = ${count(a)} − ${b}P`;

const whole = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));

/** Reads [intercept, d] back from a printed supply function. */
export function readSupply(t: string): [number, number] {
  const m = /Qs = (−)?([\d,]+) \+ (\d+)P/.exec(t);
  if (m) return [(m[1] ? -1 : 1) * whole(m[2]), whole(m[3])];
  return [0, whole(/Qs = (\d+)P/.exec(t)?.[1])];
}

/** Reads [a, b] back from a printed demand function. */
export function readDemand(t: string): [number, number] {
  const m = /Qd = ([\d,]+) − (\d+)P/.exec(t);
  return [whole(m?.[1]), whole(m?.[2])];
}

// ---------------------------------------------------------------- a linear market

/** Qd = a − bP and Qs = −c + dP meeting at a whole price pe and whole quantity qe. */
export interface Market {
  a: number;
  b: number;
  c: number;
  d: number;
  pe: number;
  qe: number;
}

/** A market with c above zero, so that sellers offer nothing below a positive price. */
export function market(rng: Rng, good: Good): Market | null {
  const pe = rng.pick(good.prices);
  const b = rng.int(2, 12);
  const d = rng.int(3, 15);
  const qe = d * pe * rng.pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.8]);
  const c = d * pe - qe;
  if (!isWhole(qe) || qe < 50) return null;
  return { a: qe + b * pe, b, c, d, pe, qe };
}

// ---------------------------------------------------------------- readers for verify

/** First signed number in a string: '−0.80', '1,250 units', '₹ 2,400', '12.50%'. */
export function readSigned(s: string | undefined): number {
  const m = /([−-])?(\d[\d,]*(?:\.\d+)?)/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number((m[2] ?? '').replace(/,/g, ''));
  return m[1] ? -v : v;
}

/** Cells of row `r` of the first table, read as numbers. */
export function rowOf(q: McqQuestion, r = 0, t = 0): number[] {
  return (q.prompt.tables?.[t]?.rows[r] ?? []).map(readSigned);
}

/** True when the answer option shows `value` at the decimals it is printed with. */
export function showsValue(q: McqQuestion, value: number): boolean {
  const text = q.options.find((o) => o.id === q.answer)?.text ?? '';
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  if (!m || !Number.isFinite(value)) return false;
  const dp = (m[1] ?? '').length;
  return Math.abs(readSigned(text) - roundTo(roundTo(value, dp + 6), dp)) < 1e-9;
}
