/**
 * Shared pieces for the Q05 interest templates: people and lenders and the convention sentences
 * every question states. The generic MCQ builders and readers live in `shared/objective` and are
 * re-exported here, so Q05's own files keep importing everything from one place.
 */
import type { Difficulty } from '@/content/types';
import type { Compounding } from '@/engine/finance/interest';
import { formatPercent, formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';

export * from '../shared/objective';

export const TOPIC = 'Q05';


/** Static fields of a Q05 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const SIMPLE = 'Interest is simple interest, worked out on the original principal only.';
export const FREQUENCY: Record<Compounding, string> = { 1: 'annually', 2: 'half-yearly', 4: 'quarterly', 12: 'monthly' };
export const PERIOD: Record<Compounding, string> = { 1: 'year', 2: 'half-year', 4: 'quarter', 12: 'month' };
export const compounded = (m: Compounding) => `Interest is compounded ${FREQUENCY[m]}.`;
export const YEAR_DAYS = 'A year is taken as 365 days.';
export const YEAR_MONTHS = 'A year has 12 months.';
export const NEAREST_RUPEE = 'Give the answer correct to the nearest rupee.';
export const RATE_2DP = 'Give the rate correct to two decimal places.';
export const NO_WITHDRAWAL = 'Nothing is withdrawn or repaid before the end of the period.';

// ---------------------------------------------------------------- people, lenders and places

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
  'Manoj', 'Ritu', 'Anil', 'Shalini', 'Rohan', 'Priya', 'Kiran', 'Ayesha', 'Vikram', 'Divya',
] as const;

export const TRADERS = [
  'Kaveri Traders', 'Sai Krupa Stores', 'Mehta Hardware', 'Noor Textiles', 'Annapurna Kirana',
  'Balaji Electricals', 'Sunrise Mobiles', 'Ganga Fabrics', 'Shree Ram Agencies', 'Lakshmi Fancy Stores',
  'Patel Seeds and Fertilisers', 'Khan Footwear',
] as const;

/** Places that take deposits or lend, written as a learner would read them. */
export const LENDERS = [
  'a cooperative credit society', 'a small finance bank', 'a district cooperative bank',
  'a nationalised bank', 'a regional rural bank', 'a housing finance company',
] as const;

export const TOWNS = [
  'Hosapete', 'Karimnagar', 'Bhilwara', 'Sangli', 'Tezpur', 'Palakkad', 'Rewa', 'Jalna', 'Kurnool', 'Hisar',
  'Ratlam', 'Udupi', 'Haldwani', 'Bokaro',
] as const;

export function person(rng: Rng): string {
  return rng.pick(PEOPLE);
}

/** Two different people. */
export function twoPeople(rng: Rng): [string, string] {
  const [a, b] = rng.shuffle(PEOPLE);
  return [a as string, b as string];
}

/** Two different lenders. */
export function twoLenders(rng: Rng): [string, string] {
  const [a, b] = rng.shuffle(LENDERS);
  return [a as string, b as string];
}

/** 'a cooperative credit society' becomes 'A cooperative credit society'. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- numbers in prompts

export const rupees = (n: number) => formatRupees(n);
/** '8%', '7.5%'. */
export const pct = (n: number) => formatPercent(n);
export const yearRate = (r: number) => `${pct(r)} a year`;
export const years = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`;
export const months = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`;

/** Pick uniformly among the items that satisfy `ok`, or null when none do. */
export function pickWhere<T>(rng: Rng, xs: readonly T[], ok: (x: T) => boolean): T | null {
  const fit = xs.filter(ok);
  return fit.length === 0 ? null : rng.pick(fit);
}

/** Numbers from `from` to `to` in steps of `step`. */
export function range(from: number, to: number, step = 1): number[] {
  const out: number[] = [];
  for (let x = from; x <= to + 1e-9; x += step) out.push(roundTo(x, 6));
  return out;
}

/**
 * A round principal from `min` to `max` (a multiple of `unit`) such that principal x f is a whole
 * number for every factor f. Null when no such principal fits.
 */
export function principalFor(rng: Rng, factors: number[], min = 10000, max = 1000000, unit = 1000): number | null {
  const fit = range(Math.ceil(min / unit) * unit, max, unit).filter((p) => factors.every((f) => isWhole(p * f)));
  return fit.length === 0 ? null : rng.pick(fit);
}


/** Grow `p` period by period at `ratePct` per period: an iteration, not the closed form. */
export function growBySteps(p: number, ratePct: number, periods: number): number {
  let balance = p;
  for (let i = 0; i < periods; i++) balance += (balance * ratePct) / 100;
  return balance;
}

/** Effective yearly rate found by compounding ₹100 for one year, one period at a time. */
export function effectiveBy100(nominalPct: number, m: number): number {
  return growBySteps(100, nominalPct / m, m) - 100;
}


/** The compounding frequency named in a text, or null. */
export function frequencyIn(text: string): Compounding | null {
  if (/compounded half-yearly/.test(text)) return 2;
  if (/compounded quarterly/.test(text)) return 4;
  if (/compounded monthly/.test(text)) return 12;
  if (/compounded annually/.test(text)) return 1;
  return null;
}
