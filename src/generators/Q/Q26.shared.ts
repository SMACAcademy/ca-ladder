/**
 * Shared pieces for the Q26 index-number templates: the basket of household items, people and
 * towns, the convention sentences every question states, the option formats, the index arithmetic
 * (relatives, aggregates and the weighted formulas) and readers that pull a basket table back out
 * of a printed question for `verify`.
 *
 * The four-option builders (`numericMcq`, `textMcq`) and the generic readers come from the Q05
 * shared file; nothing there is topic-specific apart from its own `mcqMeta`, which is replaced here.
 */
import type { Difficulty, McqQuestion } from '@/content/types';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';
import type { OptionFormat } from '../shared/objective';

export {
  answerText,
  cellsOf,
  count,
  err,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  rowNumbers,
  shows,
  textMcq,
  withRetries,
  COUNT,
  PERCENT,
  RUPEES,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'Q26';

/** Static fields of a Q26 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const BASE_100 = 'Index numbers are to base 100: the base period has an index of 100.';
export const INDEX_2DP = 'Give the index correct to two decimal places.';
export const PERCENT_2DP = 'Give the percentage correct to two decimal places.';
export const NEAREST_RUPEE = 'Give the answer correct to the nearest rupee.';
export const PAISE_2DP = 'Give the answer in rupees correct to two decimal places.';
export const PRICES_PER_UNIT = 'Prices are per unit shown against each item; quantities are in those units.';
export const LASPEYRES_RULE = 'Laspeyres’ index uses base-year quantities as weights.';
export const PAASCHE_RULE = 'Paasche’s index uses current-year quantities as weights.';

// ---------------------------------------------------------------- people, towns and the basket

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
  'Manoj', 'Ritu', 'Anil', 'Shalini', 'Rohan', 'Priya', 'Kiran', 'Ayesha', 'Vikram', 'Divya',
] as const;

export const TOWNS = [
  'Hosapete', 'Karimnagar', 'Bhilwara', 'Sangli', 'Tezpur', 'Palakkad', 'Rewa', 'Jalna', 'Kurnool', 'Hisar',
  'Ratlam', 'Udupi', 'Haldwani', 'Bokaro', 'Siliguri', 'Erode',
] as const;

/** Who keeps or uses the index in a question. */
export const KEEPERS = [
  'a district statistics office', 'a consumer cooperative', 'a researcher at a college', 'a trade association',
  'a municipal planning cell', 'a students’ economics club',
] as const;

export interface Item {
  name: string;
  unit: string;
  /** Base-year price range and the step prices move in. */
  price: [number, number, number];
  /** Monthly household quantity range. */
  qty: [number, number];
}

export const ITEMS: readonly Item[] = [
  { name: 'Rice', unit: 'kg', price: [36, 64, 2], qty: [10, 30] },
  { name: 'Wheat flour', unit: 'kg', price: [28, 48, 2], qty: [8, 25] },
  { name: 'Tur dal', unit: 'kg', price: [90, 160, 5], qty: [2, 6] },
  { name: 'Sugar', unit: 'kg', price: [36, 50, 2], qty: [3, 8] },
  { name: 'Milk', unit: 'litre', price: [44, 66, 2], qty: [20, 45] },
  { name: 'Groundnut oil', unit: 'litre', price: [140, 220, 10], qty: [2, 6] },
  { name: 'Tea', unit: 'kg', price: [280, 480, 20], qty: [1, 4] },
  { name: 'Onions', unit: 'kg', price: [20, 50, 5], qty: [4, 12] },
  { name: 'Potatoes', unit: 'kg', price: [16, 36, 2], qty: [5, 15] },
  { name: 'Soap', unit: 'bar', price: [30, 60, 5], qty: [4, 10] },
];

/** '4 kg', '1 litre', '6 bars'. */
export const qtyText = (n: number, unit: string) => (unit === 'kg' ? `${n} kg` : `${n} ${unit}${n === 1 ? '' : 's'}`);

/** 'Rice (kg)': the price is per kg and the quantity is in kg. */
export const itemLabel = (it: Item) => `${it.name} (${it.unit})`;

export function person(rng: Rng): string {
  return rng.pick(PEOPLE);
}

/** A base year and a later current year, both in the past or this year. */
export function yearPair(rng: Rng): [number, number] {
  const y0 = rng.int(2015, 2020);
  return [y0, y0 + rng.int(3, 6)];
}

/** `n` different items of the basket, in basket order. */
export function pickItems(rng: Rng, n: number): Item[] {
  const chosen = new Set(rng.shuffle(ITEMS.map((_, i) => i)).slice(0, n));
  return ITEMS.filter((_, i) => chosen.has(i));
}

/** A base-year price for an item on its own price grid. */
export function basePrice(rng: Rng, it: Item): number {
  return rng.step(it.price[0], it.price[1], it.price[2]);
}

/** A current-year price: the base price moved by a factor and put back on the item's grid. */
export function laterPrice(rng: Rng, it: Item, p0: number, lo = 0.9, hi = 1.6): number {
  const f = lo + (hi - lo) * rng.next();
  const grid = it.price[2];
  const p1 = Math.max(grid, Math.round((p0 * f) / grid) * grid);
  return p1 === p0 ? p0 + grid : p1;
}

export function baseQty(rng: Rng, it: Item): number {
  return rng.int(it.qty[0], it.qty[1]);
}

/** A current-year quantity: up or down from the base quantity, at least 1. */
export function laterQty(rng: Rng, q0: number, lo = 0.6, hi = 1.5): number {
  const q = Math.round(q0 * (lo + (hi - lo) * rng.next()));
  return Math.max(1, q === q0 ? q0 + 1 : q);
}

// ---------------------------------------------------------------- numbers in prompts

export const rupees = (n: number) => formatRupees(n);
/** An index or relative as printed in a prompt: '125', '108.5' or '112.75'. */
export const idx = (n: number) => String(roundTo(n, 2));
/** A ratio in working, to four decimals at most: '1.215', '0.823'. */
export const ratio4 = (n: number) => String(roundTo(n, 4));
/** An index as an option shows it: always two decimals. */
export const idx2 = (n: number) => roundTo(n, 2).toFixed(2);

// ---------------------------------------------------------------- option formats

export const INDEX: OptionFormat = {
  dp: 2,
  text: (n) => idx2(n),
  roundingNote: 'Index numbers in the options are rounded to two decimal places.',
};

export const PAISE: OptionFormat = {
  dp: 2,
  text: (n) => formatRupees(n, { paise: true }),
  roundingNote: 'Amounts in the options are rounded to two decimal places.',
};

// ---------------------------------------------------------------- arithmetic

export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** Σ a×b over two lists of the same length. */
export const sumProd = (a: readonly number[], b: readonly number[]) => sum(a.map((x, i) => x * (b[i] ?? NaN)));

/** One line of a basket: prices and quantities in the base year (0) and the current year (1). */
export interface Line {
  item: Item;
  p0: number;
  q0: number;
  p1: number;
  q1: number;
}

const col = (rows: readonly Line[], k: 'p0' | 'q0' | 'p1' | 'q1') => rows.map((r) => r[k]);

/** The weighted aggregates of a basket, each to base 100. */
export function aggregates(rows: readonly Line[]) {
  const p0 = col(rows, 'p0');
  const q0 = col(rows, 'q0');
  const p1 = col(rows, 'p1');
  const q1 = col(rows, 'q1');
  const p0q0 = sumProd(p0, q0);
  const p1q0 = sumProd(p1, q0);
  const p0q1 = sumProd(p0, q1);
  const p1q1 = sumProd(p1, q1);
  const laspeyres = (100 * p1q0) / p0q0;
  const paasche = (100 * p1q1) / p0q1;
  return {
    p0q0,
    p1q0,
    p0q1,
    p1q1,
    laspeyres,
    paasche,
    fisher: Math.sqrt(laspeyres * paasche),
    marshall: (100 * (p1q0 + p1q1)) / (p0q0 + p0q1),
    value: (100 * p1q1) / p0q0,
    simple: (100 * sum(p1)) / sum(p0),
    /** Quantity indices: the same formulas with prices and quantities swapped. */
    qLaspeyres: (100 * p0q1) / p0q0,
    qPaasche: (100 * p1q1) / p1q0,
  };
}

/** Simple arithmetic mean of the price relatives. */
export function meanOfRelatives(p0: readonly number[], p1: readonly number[]): number {
  return sum(p1.map((p, i) => (100 * p) / (p0[i] ?? NaN))) / p1.length;
}

/** Simple geometric mean of the price relatives. */
export function geoMeanOfRelatives(p0: readonly number[], p1: readonly number[]): number {
  const logs = p1.map((p, i) => Math.log((100 * p) / (p0[i] ?? NaN)));
  return Math.exp(sum(logs) / logs.length);
}

/** True when two figures would print as different options at two decimals and keep the 0.5% gap. */
export function apart(a: number, b: number): boolean {
  return Math.abs(a - b) >= Math.max(0.02, 0.005 * Math.max(Math.abs(a), Math.abs(b))) + 1e-9;
}

// ---------------------------------------------------------------- basket tables

export const BASKET_HEAD = (y0: number, y1: number) => [
  'Item (unit)',
  `Price ${y0}`,
  `Quantity ${y0}`,
  `Price ${y1}`,
  `Quantity ${y1}`,
];

export function basketRows(rows: readonly Line[]): string[][] {
  return rows.map((r) => [itemLabel(r.item), rupees(r.p0), String(r.q0), rupees(r.p1), String(r.q1)]);
}

/** Build a basket of `n` items with base and current prices and quantities. */
export function basket(rng: Rng, n: number, opts: { priceLo?: number; priceHi?: number; qtyLo?: number; qtyHi?: number } = {}): Line[] {
  return pickItems(rng, n).map((item) => {
    const p0 = basePrice(rng, item);
    const q0 = baseQty(rng, item);
    return {
      item,
      p0,
      q0,
      p1: laterPrice(rng, item, p0, opts.priceLo, opts.priceHi),
      q1: laterQty(rng, q0, opts.qtyLo, opts.qtyHi),
    };
  });
}

/**
 * The basket printed in table 0 of a question, read back cell by cell. Columns are taken by their
 * headings, so a table that leaves out a column (for example current quantities) still reads.
 */
export function readBasket(q: McqQuestion, t = 0): { p0: number[]; q0: number[]; p1: number[]; q1: number[] } {
  const table = q.prompt.tables?.[t];
  const head = table?.head ?? [];
  const rows = table?.rows ?? [];
  const at = (re: RegExp, nth = 0) => head.map((h, i) => (re.test(h) ? i : -1)).filter((i) => i >= 0)[nth] ?? -1;
  const price0 = at(/^Price/, 0);
  const price1 = at(/^Price/, 1);
  const qty0 = at(/^Quantity/, 0);
  const qty1 = at(/^Quantity/, 1);
  const num = (s: string | undefined) => {
    const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
    return m ? Number(m[0].replace(/,/g, '')) : NaN;
  };
  const colOf = (i: number) => (i < 0 ? [] : rows.map((r) => num(r[i])));
  return { p0: colOf(price0), q0: colOf(qty0), p1: colOf(price1), q1: colOf(qty1) };
}

/** Σ x×y worked one row at a time, as the verify routes do it by hand. */
export function crossTotal(x: readonly number[], y: readonly number[]): number {
  let total = 0;
  for (let i = 0; i < x.length; i++) total += (x[i] ?? NaN) * (y[i] ?? NaN);
  return total;
}
