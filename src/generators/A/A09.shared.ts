/**
 * Shared pieces for the A09 depreciation templates: scenarios, dates in a 1 April to 31 March
 * financial year, cost pickers that guarantee whole rupees, error-list tidying and readers that
 * pull figures back out of a prompt table for `verify`.
 */
import type { CommonError, NumericQuestion, NumericUnit, TfQuestion } from '@/content/types';
import { formatPercent, formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';

export const TOPIC = 'A09';

// ---------------------------------------------------------------- conventions

export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE_RUPEES = 'Give the answer in whole rupees.';
export const MONTHS_IN_USE = 'Depreciation is charged for the months the asset is in use.';
export const PUT_TO_USE = 'Each asset is put to use on the day it is bought.';
export const PROSPECTIVE = 'As per AS 10, the change is applied prospectively.';
export const SIGNED_RESULT = 'Enter a profit as a positive amount and a loss as a negative amount.';
export const SLM = 'Depreciation is charged on the straight-line method.';
export const slmRateConvention = (rate: number) => `Depreciation is charged at ${rate}% of original cost a year on the straight-line method.`;
export const wdvConvention = (rate: number) => `Depreciation is charged at ${rate}% a year on the written-down value method.`;

// ---------------------------------------------------------------- scenarios

export interface AssetName {
  /** With its article: 'a delivery van'. */
  a: string;
  /** Bare noun phrase: 'delivery van'. */
  the: string;
}

const asset = (a: string): AssetName => ({ a, the: a.replace(/^(a|an) /, '') });

interface Business {
  owner: string;
  assets: AssetName[];
}

const BUSINESSES: Business[] = [
  { owner: 'Kaveri Traders', assets: [asset('a delivery van'), asset('a billing computer system'), asset('a set of steel storage racks')] },
  { owner: 'Sahyadri Engineering Works', assets: [asset('a lathe machine'), asset('a welding plant'), asset('an overhead crane')] },
  { owner: 'Deccan Diagnostics', assets: [asset('an ultrasound machine'), asset('an X-ray unit'), asset('an air-conditioning plant')] },
  { owner: 'Ganga Roadways', assets: [asset('a goods truck'), asset('a mini tempo'), asset('a forklift')] },
  { owner: 'Nilgiri Bakers', assets: [asset('a baking oven'), asset('a dough mixer'), asset('a refrigerated display counter')] },
  { owner: 'Patil Printing Press', assets: [asset('an offset printing machine'), asset('a paper cutting machine'), asset('a diesel generator')] },
  { owner: 'Lotus Garments', assets: [asset('a steam pressing unit'), asset('an embroidery machine'), asset('a diesel generator')] },
  { owner: 'Narmada Flour Mills', assets: [asset('a grinding mill'), asset('a packing machine'), asset('a weighbridge')] },
  { owner: 'Konark Furniture Mart', assets: [asset('a showroom lighting system'), asset('a delivery van'), asset('a wood polishing machine')] },
  { owner: 'Malabar Spice Exporters', assets: [asset('a spice grading machine'), asset('a forklift'), asset('a cold storage unit')] },
  { owner: 'Shanti Eye Clinic', assets: [asset('an eye testing unit'), asset('a laser treatment machine'), asset('an air-conditioning plant')] },
  { owner: 'Thar Cold Storage', assets: [asset('a refrigeration plant'), asset('a diesel generator'), asset('a forklift')] },
  { owner: 'Brahmaputra Tea Packers', assets: [asset('a tea sorting machine'), asset('a packing machine'), asset('a goods truck')] },
  { owner: 'Vindhya Tiles', assets: [asset('a tile pressing machine'), asset('a kiln'), asset('a forklift')] },
];

export interface AssetScenario {
  owner: string;
  asset: AssetName;
  /** A second and a third asset of the same business, each different. */
  other: AssetName;
  third: AssetName;
  /** Calendar year in which the first financial year of the question starts (1 April). */
  startYear: number;
}

export function assetScenario(rng: Rng): AssetScenario {
  const b = rng.pick(BUSINESSES);
  const [first, second, third] = rng.shuffle(b.assets) as [AssetName, AssetName, AssetName];
  return { owner: b.owner, asset: first, other: second, third, startYear: rng.int(2017, 2022) };
}

export const OWNER_COUNT = BUSINESSES.length;

// ---------------------------------------------------------------- ledger names for the assets

interface Ledger {
  /** Asset account it is recorded in: 'Delivery Van A/c'. */
  account: string;
  /** The usual extra charge paid to bring it into use, and the expense account a learner might wrongly debit. */
  charge: 'installation charges' | 'registration charges' | 'carriage charges';
  expense: string;
}

const INSTALL = { charge: 'installation charges', expense: 'Installation Expenses A/c' } as const;
const REGISTER = { charge: 'registration charges', expense: 'Registration Expenses A/c' } as const;
const CARRIAGE = { charge: 'carriage charges', expense: 'Carriage Inwards A/c' } as const;

const LEDGERS: Record<string, Ledger> = {
  'delivery van': { account: 'Delivery Van A/c', ...REGISTER },
  'billing computer system': { account: 'Computers A/c', ...INSTALL },
  'set of steel storage racks': { account: 'Furniture and Fittings A/c', ...CARRIAGE },
  'lathe machine': { account: 'Machinery A/c', ...INSTALL },
  'welding plant': { account: 'Plant and Machinery A/c', ...INSTALL },
  'overhead crane': { account: 'Plant and Machinery A/c', ...INSTALL },
  'ultrasound machine': { account: 'Medical Equipment A/c', ...INSTALL },
  'X-ray unit': { account: 'Medical Equipment A/c', ...INSTALL },
  'air-conditioning plant': { account: 'Air-conditioning Plant A/c', ...INSTALL },
  'goods truck': { account: 'Motor Trucks A/c', ...REGISTER },
  'mini tempo': { account: 'Motor Vehicles A/c', ...REGISTER },
  forklift: { account: 'Forklift A/c', ...CARRIAGE },
  'baking oven': { account: 'Machinery A/c', ...INSTALL },
  'dough mixer': { account: 'Machinery A/c', ...CARRIAGE },
  'refrigerated display counter': { account: 'Shop Equipment A/c', ...CARRIAGE },
  'offset printing machine': { account: 'Printing Machinery A/c', ...INSTALL },
  'paper cutting machine': { account: 'Machinery A/c', ...INSTALL },
  'diesel generator': { account: 'Generator A/c', ...INSTALL },
  'steam pressing unit': { account: 'Machinery A/c', ...INSTALL },
  'embroidery machine': { account: 'Machinery A/c', ...CARRIAGE },
  'grinding mill': { account: 'Plant and Machinery A/c', ...INSTALL },
  'packing machine': { account: 'Machinery A/c', ...INSTALL },
  weighbridge: { account: 'Weighbridge A/c', ...INSTALL },
  'showroom lighting system': { account: 'Electrical Fittings A/c', ...INSTALL },
  'wood polishing machine': { account: 'Machinery A/c', ...CARRIAGE },
  'spice grading machine': { account: 'Machinery A/c', ...INSTALL },
  'cold storage unit': { account: 'Plant and Machinery A/c', ...INSTALL },
  'eye testing unit': { account: 'Medical Equipment A/c', ...INSTALL },
  'laser treatment machine': { account: 'Medical Equipment A/c', ...INSTALL },
  'refrigeration plant': { account: 'Plant and Machinery A/c', ...INSTALL },
  'tea sorting machine': { account: 'Machinery A/c', ...INSTALL },
  kiln: { account: 'Plant and Machinery A/c', ...INSTALL },
  'tile pressing machine': { account: 'Machinery A/c', ...INSTALL },
};

/** The account an asset is recorded in and the extra charge that goes with buying it. */
export function ledgerOf(a: AssetName): Ledger {
  return LEDGERS[a.the] ?? { account: 'Machinery A/c', ...INSTALL };
}

/**
 * Vehicles are delivered and (on the road) registered, never installed: installation wording is kept to
 * plant, machinery and equipment.
 */
const VEHICLES = new Set(['delivery van', 'goods truck', 'mini tempo', 'forklift']);
export const isVehicle = (a: AssetName) => VEHICLES.has(a.the);
/** Vehicles that need road registration (a forklift works inside the premises). */
export const isRoadVehicle = (a: AssetName) => isVehicle(a) && a.the !== 'forklift';

/** Every asset named in the scenarios, for tests that check each has a ledger entry. */
export const ALL_ASSETS: string[] = [...new Set(BUSINESSES.flatMap((b) => b.assets.map((x) => x.the)))];
export const hasLedger = (name: string) => name in LEDGERS;

// ---------------------------------------------------------------- dates (financial year from 1 April)

export const MONTHS = [
  'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December', 'January', 'February', 'March',
] as const;

/** Calendar year of month index `i` (0 = April) in the financial year starting 1 April `y`. */
const calendarYear = (y: number, i: number) => (i < 9 ? y : y + 1);

/** '2025-26' */
export const fyLabel = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
/** '31 March 2026' for the financial year starting 1 April 2025. */
export const yearEnd = (y: number) => `31 March ${y + 1}`;
/** '1 April 2025' */
export const yearStart = (y: number) => `1 April ${y}`;
/** '1 October 2025': the first day of month `i` (0 = April) of the financial year starting `y`. */
export const firstOf = (y: number, i: number) => `1 ${MONTHS[i]} ${calendarYear(y, i)}`;

/** '30 September 2025': the last day of month `i` of the financial year starting `y`. */
export function endOf(y: number, i: number): string {
  const cy = calendarYear(y, i);
  const leap = (cy % 4 === 0 && cy % 100 !== 0) || cy % 400 === 0;
  const days = [30, 31, 30, 31, 31, 30, 31, 30, 31, 31, leap ? 29 : 28, 31][i];
  return `${days} ${MONTHS[i]} ${cy}`;
}

/** Month index (0 = April) named in a date such as '1 October 2025'; -1 if none. */
export function monthIndexIn(date: string): number {
  return MONTHS.findIndex((m) => date.includes(m));
}

/** Last four-digit year in a string. */
export function yearIn(s: string): number {
  const all = s.match(/\d{4}/g);
  return all ? Number(all[all.length - 1]) : NaN;
}

/** Financial year (by its starting calendar year) that contains the date. */
export function fyOf(date: string): number {
  const i = monthIndexIn(date);
  const cy = yearIn(date);
  return i >= 9 ? cy - 1 : cy;
}

// ---------------------------------------------------------------- numbers

export const rupees = (n: number) => formatRupees(n);
/** 'delivery van' becomes 'Delivery van'. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const pct = (n: number) => formatPercent(n);
export const residualCell = (n: number) => (n === 0 ? 'Nil' : rupees(n));
export const years = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`;
export const months = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`;

/** Read an amount back from a cell: '₹ 1,20,000', '15%', '8 years', 'Nil'. */
export function readAmount(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  if (cell.trim() === 'Nil') return 0;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/**
 * A cost from `min` to `max` such that cost x f is a whole number of rupees for every factor f.
 * Costs are multiples of `unit`; the smallest workable multiple is found first, so the choice is
 * always uniform over the workable costs. Null when no workable cost fits the range.
 */
export function costFor(rng: Rng, factors: number[], min = 50000, max = 2000000, unit = 10000): number | null {
  const g = costGrain(factors, max, unit);
  if (g === null) return null;
  const lo = Math.ceil(min / g);
  const hi = Math.floor(max / g);
  return lo > hi ? null : g * rng.int(lo, hi);
}

/** Smallest multiple of `unit` (up to `max`) that makes every g x f whole, or null. */
export function costGrain(factors: number[], max = 2000000, unit = 10000): number | null {
  let g = unit;
  while (g <= max && !factors.every((f) => isWhole(g * f))) g += unit;
  return g > max ? null : g;
}

/** Pick uniformly among the items that satisfy `ok`, or null when none do. */
export function pickWhere<T>(rng: Rng, xs: readonly T[], ok: (x: T) => boolean): T | null {
  const fit = xs.filter(ok);
  return fit.length === 0 ? null : rng.pick(fit);
}

/** Whole numbers from `from` to `to` in steps of `step`. */
export function range(from: number, to: number, step = 1): number[] {
  const out: number[] = [];
  for (let x = from; x <= to + 1e-9; x += step) out.push(x);
  return out;
}

// ---------------------------------------------------------------- errors and bodies

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

/**
 * Tidy numeric errors: round each value as a learner would type it (whole rupees, or 2 decimals
 * for percentages), drop any that equal the answer, keep the first of equal values (a key mistake
 * wins). Null when the key mistake is lost or fewer than three remain, so the seed is rejected.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[], dp = 0): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, dp);
    if (!Number.isFinite(value) || Math.abs(value - answer) < 1e-9) continue;
    const at = out.findIndex((x) => Math.abs(x.value - value) < 1e-9);
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

type NumericBody = Omit<NumericQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

/** Assemble a numeric body with a zero tolerance; null when the errors cannot be tidied. */
export function numericBody(p: {
  prompt: NumericBody['prompt'];
  conventions: string[];
  hints: string[];
  working: NumericBody['working'];
  explanation: string;
  answer: number;
  errors: CommonError<number>[];
  unit?: NumericUnit;
  display?: string;
}): NumericBody | null {
  const unit = p.unit ?? 'rupees';
  if (unit === 'rupees' && !isWhole(p.answer)) return null;
  const answer = unit === 'rupees' ? Math.round(p.answer) : roundTo(p.answer, 2);
  const errors = tidyErrors(answer, p.errors, unit === 'percent' ? 2 : 0);
  if (errors === null) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit,
    answer,
    tolerance: 0,
    display: p.display ?? (unit === 'percent' ? pct(answer) : rupees(answer)),
    errors,
  };
}

/** Signed profit or loss as a display string: 'Profit of ₹ 4,000' / 'Loss of ₹ 4,000'. */
export const profitOrLoss = (n: number) => `${n >= 0 ? 'Profit' : 'Loss'} of ${rupees(Math.abs(n))}`;

// ---------------------------------------------------------------- true/false templates

/** One true/false item built for a scene. */
export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
  working: string;
}

type TfBody = Omit<TfQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

/**
 * A true/false template drawing one statement builder per seed. `judge` is an independent rule list
 * that decides the verdict from the prompt text alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Template['difficulty'];
  items: ((s: AssetScenario, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    id: p.id,
    topicId: TOPIC,
    conceptId: p.conceptId,
    kind: 'tf',
    difficulty: p.difficulty,
    version: p.version ?? 1,
    marks: 2,
    generate(rng): TfBody | null {
      const item = rng.pick(p.items)(assetScenario(rng), rng);
      if (item === null) return null;
      return {
        prompt: { text: `State whether the statement is true or false, and give a reason.\n\n${item.statement}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.working }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const verdict = p.judge(q.prompt.text);
      return verdict === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}
