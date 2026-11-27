/**
 * Shared pieces for the A17 admission templates: people and firms, conventions, the "deal" by which a
 * new partner's share is given up (with an independent reader that rebuilds it from the prompt text),
 * revaluation items (with a reader for the revaluation table), and body builders for each question kind.
 */
import type {
  CommonError,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  McqQuestion,
  NumericQuestion,
  Question,
  QuestionKind,
  Difficulty,
  TfQuestion,
  Table,
} from '@/content/types';
import { table } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import { isWhole, roundTo } from '@/engine/math/money';
import {
  frac,
  lcm,
  newSharesEqual,
  newSharesOldRatio,
  newSharesSurrenderOwn,
  newSharesSurrenderWhole,
  ratioOf,
  sacrifices,
  sharesOf,
} from '@/engine/accounting/partnership';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { andList, near, ratioText, readAmount, rupees, sumOf } from './partnership.shared';

export const TOPIC = 'A17';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const RATIO_FORM = 'Type the ratio in its lowest terms, in the order the partners are named, for example 3:2.';
export const SIGNED_CASH = 'Enter an amount the partner brings in as a positive amount and an amount the partner withdraws as a negative amount.';
export const FLUCTUATING = 'Capitals are fluctuating: every adjustment goes through the partners’ capital accounts.';
export const NO_GOODWILL_ACCOUNT = 'Goodwill is not to be raised in the books.';
export const PREMIUM_ACCOUNT = 'Premium for goodwill brought in cash is first credited to a Premium for Goodwill Account.';
export const PREMIUM_RETAINED = 'Cash brought in by the new partner stays in the business.';
export const REVALUED_IN_BOOKS = 'Assets and liabilities are revalued in the books through a Revaluation Account.';
export const RESERVES_CLEARED = 'Reserves and accumulated profits or losses shown in the books are not carried into the new firm’s balance sheet.';
export const BY_BANK = 'Cash is received and paid through the bank.';

// ---------------------------------------------------------------- people and firms

const NAMES = [
  'Asha', 'Bala', 'Charu', 'Deepak', 'Esha', 'Farhan', 'Gauri', 'Harish', 'Ishaan', 'Jaya', 'Kiran', 'Lalit', 'Meera',
  'Naveen', 'Omkar', 'Pallavi', 'Rohan', 'Sana', 'Tarun', 'Varun', 'Yamini', 'Zubin', 'Nisha', 'Aditya', 'Kavya',
  'Manoj', 'Ritu', 'Suresh', 'Devika', 'Anil',
] as const;

const FIRMS = [
  'Kaveri Traders', 'Sahyadri Agencies', 'Nilgiri Stores', 'Ganga Enterprises', 'Deccan Distributors', 'Malabar Exports',
  'Konark Furnishings', 'Thar Handicrafts', 'Narmada Foods', 'Vindhya Hardware', 'Godavari Textiles', 'Coromandel Paints',
  'Aravalli Stationers', 'Sundarban Fisheries',
] as const;

export interface Cast {
  olds: string[];
  incoming: string;
  firm: string;
  /** Calendar year of the 31 March balance sheet; admission is on 1 April of the same year. */
  year: number;
}

export function castOf(rng: Rng, nOld: number): Cast {
  const people = rng.shuffle(NAMES).slice(0, nOld + 1);
  return { olds: people.slice(0, nOld), incoming: people[nOld] ?? 'Naveen', firm: rng.pick(FIRMS), year: rng.int(2021, 2026) };
}

export const capitalAc = (name: string) => `${name}'s Capital A/c`;

/** 'Asha, Bala and Charu are partners in Kaveri Traders, sharing profits in the ratio 3:2:1.' */
export const opening = (c: Cast, old: readonly number[]) =>
  `${andList(c.olds)} are partners in ${c.firm}, sharing profits in the ratio ${ratioText(old)}.`;

// ---------------------------------------------------------------- numbers and text

export const fracText = (f: Fraction) => f.toString();
export const profitOrLoss = (n: number) => `${n >= 0 ? 'Profit' : 'Loss'} of ${rupees(Math.abs(n))}`;
/** A whole ratio as one number for numeric answers: 3:2 is 1.5. */
export const ratioValue = (terms: readonly number[]) => (terms[0] ?? NaN) / (terms[1] ?? NaN);

/** Terms of the first ratio written after `after` (or anywhere): '5:3:2' gives [5, 3, 2]. */
export function ratioIn(text: string, after = ''): number[] | null {
  const from = after === '' ? 0 : text.indexOf(after);
  if (from < 0) return null;
  const m = /(\d+(?::\d+)+)/.exec(text.slice(from));
  return m ? (m[1] ?? '').split(':').map(Number) : null;
}

/** Proportional shares (floats) of a list of terms. */
export const floatShares = (terms: readonly number[]) => terms.map((t) => t / sumOf(terms));

/** True when two ratios (as term lists) describe the same split. */
export function sameSplit(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = floatShares(a);
  const sb = floatShares(b);
  return sa.every((x, i) => near(x, sb[i] ?? NaN));
}

/** Pick uniformly among the items that satisfy `ok`, or null when none do. */
export function pickWhere<T>(rng: Rng, xs: readonly T[], ok: (x: T) => boolean): T | null {
  const fit = xs.filter(ok);
  return fit.length === 0 ? null : rng.pick(fit);
}

/** Call `draw` up to `tries` times and return the first non-null result. */
export function retry<T>(tries: number, draw: () => T | null): T | null {
  for (let i = 0; i < tries; i++) {
    const out = draw();
    if (out !== null) return out;
  }
  return null;
}

// ---------------------------------------------------------------- deals: how the new partner's share is given up

export type DealKind = 'oldRatio' | 'equal' | 'ownPart' | 'wholePart' | 'stated';

export interface Deal {
  kind: DealKind;
  old: number[];
  /** New shares, old partners first and the new partner last. */
  shares: Fraction[];
  /** The new partner's share. */
  s: Fraction;
  /** Each old partner's sacrifice (old share less new share). */
  sac: Fraction[];
  /** New ratio in lowest terms, the new partner last. */
  next: number[];
  /** Sacrificing ratio of the old partners, in lowest terms (null when nobody gives anything). */
  sacRatio: number[] | null;
  /** Fractions given up (ownPart: of own share; wholePart: of the firm's profit). */
  parts?: Fraction[];
}

export const OLD2: number[][] = [[3, 2], [2, 1], [5, 3], [1, 1], [3, 1], [4, 3], [7, 3], [5, 4], [5, 2], [4, 1], [3, 5], [2, 3]];
export const OLD3: number[][] = [[3, 2, 1], [2, 2, 1], [5, 3, 2], [4, 3, 2], [1, 1, 1], [3, 3, 2], [4, 2, 1], [2, 1, 1], [5, 4, 1], [2, 3, 1]];
const SHARES: [number, number][] = [[1, 3], [1, 4], [1, 5], [1, 6], [1, 8], [1, 10], [3, 10], [2, 7], [2, 9], [1, 7]];
const OWN_PARTS: [number, number][] = [[1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [2, 5], [1, 8], [1, 10], [3, 10]];
const WHOLE_PARTS: [number, number][] = [[1, 10], [1, 20], [1, 15], [1, 12], [1, 8], [1, 6], [3, 20], [1, 5], [2, 15], [1, 30]];
/** Weights for splitting a stated new ratio's sacrifice between two or three old partners. */
const SPLITS2: number[][] = [[1, 1], [2, 1], [1, 2], [3, 1], [1, 3], [3, 2], [2, 3]];
const SPLITS3: number[][] = [[1, 1, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2], [3, 2, 1], [1, 2, 3], [2, 2, 1]];

/** Largest sum of new-ratio terms allowed, so ratios stay readable. */
const TIDY = 60;

/**
 * Draw a deal of one of `kinds` for `nOld` old partners, or null for an awkward draw (a partner left with
 * no share, a ratio too long to read). `old` may be fixed by the caller.
 */
export function makeDeal(rng: Rng, nOld: number, kinds: readonly DealKind[], old?: number[]): Deal | null {
  const kind = rng.pick(kinds);
  const o = old ?? rng.pick(nOld === 2 ? OLD2 : OLD3);
  let shares: Fraction[];
  let parts: Fraction[] | undefined;
  if (kind === 'oldRatio' || kind === 'equal') {
    const [p, q] = rng.pick(SHARES);
    shares = (kind === 'oldRatio' ? newSharesOldRatio : newSharesEqual)(o, frac(p, q));
  } else if (kind === 'ownPart') {
    parts = o.map(() => {
      const [p, q] = rng.pick(OWN_PARTS);
      return frac(p, q);
    });
    shares = newSharesSurrenderOwn(o, parts);
  } else if (kind === 'wholePart') {
    parts = o.map(() => {
      const [p, q] = rng.pick(WHOLE_PARTS);
      return frac(p, q);
    });
    shares = newSharesSurrenderWhole(o, parts);
  } else {
    const [p, q] = rng.pick(SHARES);
    const s = frac(p, q);
    const w = rng.pick(nOld === 2 ? SPLITS2 : SPLITS3);
    const wTotal = sumOf(w);
    shares = [...sharesOf(o).map((x, i) => x.sub(s.mul(frac(w[i] ?? 0, wTotal)))), s];
  }
  if (shares.some((x) => x.numerator <= 0)) return null;
  const next = ratioOf(shares);
  if (next === null || sumOf(next) > TIDY) return null;
  const sac = sacrifices(o, shares);
  if (sac.some((x) => x.numerator < 0)) return null;
  const s = shares[shares.length - 1] ?? frac(0);
  if (s.toNumber() > 0.4) return null;
  // Each old partner keeps at least two-fifths of the old share, so no partner is nearly bought out.
  const oldShares = sharesOf(o);
  if (shares.slice(0, -1).some((x, i) => x.toNumber() < 0.4 * (oldShares[i]?.toNumber() ?? 0))) return null;
  const deal: Deal = { kind, old: [...o], shares, s, sac, next, sacRatio: ratioOf(sac) };
  return parts === undefined ? deal : { ...deal, parts };
}

/** The sentence that tells the learner how the new partner's share is given up. Parsed back by `readDeal`. */
export function dealSentence(c: Cast, d: Deal): string {
  const n = c.incoming;
  const tail = c.olds.length === 2 ? 'both' : 'all';
  switch (d.kind) {
    case 'oldRatio':
      return `${n} is admitted for a ${fracText(d.s)} share of future profits, given up by the old partners in their old ratio.`;
    case 'equal':
      return `${n} is admitted for a ${fracText(d.s)} share of future profits, given up equally by the old partners.`;
    case 'ownPart':
      return `${n} is admitted as a partner. ${andList(c.olds.map((a, i) => `${a} gives up ${fracText(d.parts?.[i] ?? frac(0))} of ${a}’s own share`))}, ${tail} in favour of ${n}.`;
    case 'wholePart':
      return `${n} is admitted as a partner. ${andList(c.olds.map((a, i) => `${a} gives up a ${fracText(d.parts?.[i] ?? frac(0))} share of the firm’s profit`))}, ${tail} in favour of ${n}.`;
    case 'stated':
      return `${n} is admitted as a partner, and the new profit-sharing ratio of ${andList([...c.olds, n])} is agreed at ${ratioText(d.next)}.`;
  }
}

/** Facts about the admission read back from the prompt alone, worked in floating point. */
export interface ReadDeal {
  olds: string[];
  incoming: string;
  old: number[];
  /** New shares, old partners first, the new partner last. */
  shares: number[];
  /** Old share less new share for each old partner. */
  sac: number[];
}

/**
 * Rebuild the admission from the opening and deal sentences: a route independent of the fraction
 * engine (shares worked as floats straight from the wording).
 */
export function readDeal(text: string): ReadDeal | null {
  const head = /([A-Z][a-z]+(?:, [A-Z][a-z]+)*(?: and [A-Z][a-z]+)) are partners in [^,]+, sharing profits in the ratio (\d+(?::\d+)+)\./.exec(text);
  if (!head) return null;
  const olds = (head[1] ?? '').split(/, | and /);
  const old = (head[2] ?? '').split(':').map(Number);
  if (olds.length !== old.length) return null;
  const oldShares = floatShares(old);
  const incoming = /([A-Z][a-z]+) is admitted/.exec(text)?.[1];
  if (incoming === undefined) return null;
  const shareMatch = /admitted for a (\d+)\/(\d+) share of future profits, given up (by the old partners in their old ratio|equally by the old partners)/.exec(text);
  let shares: number[];
  if (shareMatch) {
    const s = Number(shareMatch[1]) / Number(shareMatch[2]);
    shares = shareMatch[3]?.startsWith('equally')
      ? [...oldShares.map((x) => x - s / old.length), s]
      : [...oldShares.map((x) => x - x * s), s];
  } else if (text.includes('of the firm’s profit')) {
    const given = olds.map((a) => {
      const m = new RegExp(`${a} gives up a (\\d+)/(\\d+) share of the firm’s profit`).exec(text);
      return m ? Number(m[1]) / Number(m[2]) : NaN;
    });
    shares = [...oldShares.map((x, i) => x - (given[i] ?? NaN)), sumOf(given)];
  } else if (text.includes('’s own share')) {
    const given = olds.map((a, i) => {
      const m = new RegExp(`${a} gives up (\\d+)/(\\d+) of ${a}’s own share`).exec(text);
      return m ? ((oldShares[i] ?? NaN) * Number(m[1])) / Number(m[2]) : NaN;
    });
    shares = [...oldShares.map((x, i) => x - (given[i] ?? NaN)), sumOf(given)];
  } else {
    const stated = ratioIn(text, 'is agreed at');
    if (stated === null || stated.length !== olds.length + 1) return null;
    shares = floatShares(stated);
  }
  if (shares.some((x) => !Number.isFinite(x))) return null;
  const sac = oldShares.map((x, i) => x - (shares[i] ?? NaN));
  return { olds, incoming, old, shares, sac };
}

/** True when every value is (within float noise) a whole number. */
export const allWhole = (xs: readonly number[]) => xs.every((x) => isWhole(x));

// ---------------------------------------------------------------- revaluation items

export type RevalKind = 'up' | 'down' | 'revalue' | 'provision' | 'newLiability' | 'newAsset' | 'liabilityDown';

export interface RevalItem {
  kind: RevalKind;
  /** Ledger name without 'A/c': 'Land and Building'. */
  name: string;
  /** Book value, or null for an item not in the books. */
  book: number | null;
  /** Size of the change, always positive. */
  change: number;
  gain: boolean;
  /** The 'Change agreed' cell. */
  detail: string;
  /** Percentage used, when the change is a percentage. */
  pct?: number;
}

export const REVAL_HEAD = ['Item', 'Book value', 'Change agreed'];

const DOWN_ASSETS = ['Machinery', 'Furniture', 'Motor Van', 'Office Equipment'];
const NEW_LIABILITIES = ['Outstanding Salary', 'Outstanding Rent', 'Outstanding Electricity Bill'];
const NEW_ASSETS = ['Investments', 'Prepaid Insurance', 'Accrued Commission'];

/** Liabilities in the revaluation table; anything else listed with a book value is an asset. */
export const LIABILITY_NAMES = new Set(['Sundry Creditors', 'Bills Payable', ...NEW_LIABILITIES]);

/** The ledger account a revalued item sits in. Provision items post to the provision account. */
export function revalAccount(i: RevalItem): string {
  return i.kind === 'provision' ? 'Provision for Doubtful Debts A/c' : `${i.name} A/c`;
}

/** Label of the item's row in the Revaluation Account. */
export const revalLabel = (i: RevalItem) => `${i.gain ? 'By' : 'To'} ${revalAccount(i)}`;

/** The journal entry recording one revaluation item. */
export function revalEntry(i: RevalItem): EntryLine[] {
  return i.gain
    ? [line(revalAccount(i), 'dr', i.change), line(REVAL, 'cr', i.change)]
    : [line(REVAL, 'dr', i.change), line(revalAccount(i), 'cr', i.change)];
}

export const REVAL = 'Revaluation A/c';

export const revalRow = (i: RevalItem): string[] => [i.name, i.book === null ? '—' : rupees(i.book), i.detail];

/** Signed effect of an item on the revaluation result. */
export const effect = (i: RevalItem) => (i.gain ? i.change : -i.change);

interface ItemSpec {
  kind: RevalKind;
  name?: string;
  /** Book value; drawn when not given. */
  book?: number;
}

/** Draw one revaluation item of the given kind. Book values are whole multiples of ₹ 10,000. */
export function revalItem(rng: Rng, spec: ItemSpec): RevalItem {
  const k = spec.kind;
  switch (k) {
    case 'up': {
      const book = spec.book ?? rng.step(200000, 1200000, 10000);
      const pct = rng.pick([10, 15, 20, 25]);
      return { kind: k, name: spec.name ?? 'Land and Building', book, change: (book * pct) / 100, gain: true, detail: `Increase by ${pct}%`, pct };
    }
    case 'down': {
      const book = spec.book ?? rng.step(80000, 600000, 10000);
      const pct = rng.pick([5, 10, 15, 20]);
      return { kind: k, name: spec.name ?? rng.pick(DOWN_ASSETS), book, change: (book * pct) / 100, gain: false, detail: `Reduce by ${pct}%`, pct };
    }
    case 'revalue': {
      const book = spec.book ?? rng.step(60000, 400000, 10000);
      const cut = rng.step(2000, Math.max(2000, Math.round(book * 0.15 / 1000) * 1000), 1000);
      return { kind: k, name: spec.name ?? 'Stock', book, change: cut, gain: false, detail: `Revalue at ${rupees(book - cut)}` };
    }
    case 'provision': {
      const book = spec.book ?? rng.step(50000, 400000, 10000);
      const pct = rng.pick([2, 4, 5, 10]);
      return { kind: k, name: 'Sundry Debtors', book, change: (book * pct) / 100, gain: false, detail: `Provide ${pct}% for doubtful debts`, pct };
    }
    case 'newLiability': {
      const amount = rng.step(3000, 30000, 1000);
      return { kind: k, name: spec.name ?? rng.pick(NEW_LIABILITIES), book: null, change: amount, gain: false, detail: `Record an unrecorded liability of ${rupees(amount)}` };
    }
    case 'newAsset': {
      const amount = rng.step(5000, 60000, 1000);
      return { kind: k, name: spec.name ?? rng.pick(NEW_ASSETS), book: null, change: amount, gain: true, detail: `Record an unrecorded asset of ${rupees(amount)}` };
    }
    case 'liabilityDown': {
      const book = spec.book ?? rng.step(40000, 300000, 10000);
      const cut = rng.step(2000, Math.max(2000, Math.round(book * 0.1 / 1000) * 1000), 1000);
      return { kind: k, name: 'Sundry Creditors', book, change: cut, gain: true, detail: `Reduce by ${rupees(cut)} no longer payable` };
    }
  }
}

/** One item read back from a revaluation table row: its ledger name and signed effect, worked from the wording. */
export interface ReadItem {
  name: string;
  book: number | null;
  effect: number;
  /** True for the provision for doubtful debts. */
  provision: boolean;
  /** Figure after revaluation (for assets and liabilities in the books), or the new item's amount. */
  after: number;
  liability: boolean;
}

/** Read a revaluation table back into signed effects, independently of how the items were drawn. */
export function readRevaluation(t: Table | undefined): ReadItem[] | null {
  if (t === undefined) return null;
  const out: ReadItem[] = [];
  for (const [name = '', bookCell = '', detail = ''] of t.rows) {
    const book = bookCell === '—' ? null : readAmount(bookCell);
    const liability = LIABILITY_NAMES.has(name);
    let m: RegExpExecArray | null;
    let delta: number; // change in the item's own balance
    if ((m = /^Increase by (\d+)%$/.exec(detail)) && book !== null) delta = (book * Number(m[1])) / 100;
    else if ((m = /^Reduce by (\d+)%$/.exec(detail)) && book !== null) delta = -(book * Number(m[1])) / 100;
    else if ((m = /^Revalue at (₹ [\d,]+)$/.exec(detail)) && book !== null) delta = readAmount(m[1]) - book;
    else if ((m = /^Reduce by (₹ [\d,]+) no longer payable$/.exec(detail)) && book !== null) delta = -readAmount(m[1]);
    else if ((m = /^Provide (\d+)% for doubtful debts$/.exec(detail)) && book !== null) {
      const p = (book * Number(m[1])) / 100;
      out.push({ name, book, effect: -p, provision: true, after: book - p, liability: false });
      continue;
    } else if ((m = /^Record an unrecorded liability of (₹ [\d,]+)$/.exec(detail)) && book === null) {
      const a = readAmount(m[1]);
      out.push({ name, book, effect: -a, provision: false, after: a, liability: true });
      continue;
    } else if ((m = /^Record an unrecorded asset of (₹ [\d,]+)$/.exec(detail)) && book === null) {
      const a = readAmount(m[1]);
      out.push({ name, book, effect: a, provision: false, after: a, liability: false });
      continue;
    } else return null;
    // A rise in an asset or a fall in a liability is a gain.
    out.push({ name, book, effect: liability ? -delta : delta, provision: false, after: book + delta, liability });
  }
  return out;
}

// ---------------------------------------------------------------- errors and bodies

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

type Body<Q extends Question> = Omit<Q, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;
export type NumericBody = Body<NumericQuestion>;
export type EntryBody = Body<EntryQuestion>;
export type FormatBody = Body<FormatQuestion>;
export type McqBody = Body<McqQuestion>;
export type TfBody = Body<TfQuestion>;

/**
 * Tidy numeric errors: rupee values rounded as a learner would type them; drop non-finite values, values
 * equal to the answer, non-positive values (unless the answer is signed) and repeats (a key mistake wins). Null when the key mistake is lost or fewer than
 * three remain.
 */
function tidyErrors(answer: number, errors: CommonError<number>[], unit: 'rupees' | 'ratio', signed: boolean): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = unit === 'rupees' ? roundTo(e.value, 0) : e.value;
    if (!Number.isFinite(value) || (!signed && !(value > 0)) || near(value, answer)) continue;
    const at = out.findIndex((x) => near(x.value, value));
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

/** Numeric body in rupees (whole) or as a two-term ratio (answer a/b, display 'a:b'). */
export function numericBody(p: {
  prompt: NumericBody['prompt'];
  conventions: string[];
  hints: string[];
  working: NumericBody['working'];
  explanation: string;
  answer: number;
  errors: CommonError<number>[];
  unit?: 'rupees' | 'ratio';
  /** Ratio terms (unit 'ratio'), or the display text for rupees. */
  terms?: number[];
  display?: string;
  /** The answer may be negative (a stated sign convention); otherwise non-positive wrong values are dropped. */
  signed?: boolean;
}): NumericBody | null {
  const unit = p.unit ?? 'rupees';
  if (unit === 'rupees' && !isWhole(p.answer)) return null;
  const answer = unit === 'rupees' ? Math.round(p.answer) : p.answer;
  const errors = tidyErrors(answer, p.errors, unit, p.signed === true);
  if (errors === null) return null;
  const display = unit === 'ratio' ? ratioText(p.terms ?? []) : (p.display ?? rupees(answer));
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit,
    answer,
    tolerance: 0,
    display,
    errors,
  };
}

/** Assemble an MCQ body from the correct text and named mistakes; null when three distinct wrong options are not available. */
export function mcqBody(rng: Rng, p: Omit<McqBody, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] }): McqBody | null {
  const pool = p.errors.filter((e) => e.value !== p.correct);
  if (!pool.some((e) => e.key === true)) return null;
  const distinct = new Set(pool.map((e) => e.value));
  if (distinct.size < 3) return null;
  const { options, answer, errors } = mcqFromErrors(rng, p.correct, pool);
  return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, options, answer, errors };
}

/** Text of the option marked correct. */
export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

// ---------------------------------------------------------------- entries

export const line = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });
const sideTotal = (lines: EntryLine[], side: 'dr' | 'cr') => sumOf(lines.filter((l) => l.side === side).map((l) => l.amount));
const lineKey = (l: EntryLine) => `${l.account}|${l.side}|${Math.round(l.amount)}`;
export const sameLines = (a: EntryLine[], b: EntryLine[]) =>
  a.length === b.length && a.map(lineKey).sort().join() === b.map(lineKey).sort().join();

/** Lines that credit (or debit) several capital accounts with the given amounts, skipping zeros. */
export const capitalLines = (names: readonly string[], amounts: readonly number[], side: 'dr' | 'cr') =>
  names.flatMap((n, i) => ((amounts[i] ?? 0) > 0 ? [line(capitalAc(n), side, amounts[i] ?? 0)] : []));

/** Drop errors that equal the answer or an earlier error, or carry an amount that is not a positive whole rupee. */
function entryErrors(answer: EntryLine[], errors: CommonError<EntryLine[]>[]): CommonError<EntryLine[]>[] | null {
  const out: CommonError<EntryLine[]>[] = [];
  for (const e of errors) {
    if (e.value.length === 0 || e.value.some((l) => !(l.amount > 0) || !isWhole(l.amount))) continue;
    if (sameLines(e.value, answer) || out.some((x) => sameLines(x.value, e.value))) continue;
    out.push(e);
  }
  return out.some((e) => e.key === true) ? out : null;
}

/** Assemble an entry body; the accounts offered are the answer's plus the distractors, shuffled. */
export function entryBody(
  rng: Rng,
  p: Omit<EntryBody, 'accounts' | 'errors'> & { distractors: string[]; errors: CommonError<EntryLine[]>[] },
): EntryBody | null {
  if (p.answer.some((l) => !(l.amount > 0) || !isWhole(l.amount))) return null;
  if (!near(sideTotal(p.answer, 'dr'), sideTotal(p.answer, 'cr'))) return null;
  const errors = entryErrors(p.answer, p.errors);
  if (errors === null) return null;
  const { distractors, ...rest } = p;
  const accounts = rng.shuffle([...new Set([...p.answer.map((l) => l.account), ...distractors])]);
  return { ...rest, accounts, errors };
}

/** The entry equals `expected`, balances, offers its accounts and keeps a key mistake that differs from it. */
export function entryOk(q: EntryQuestion, expected: EntryLine[]): boolean {
  return (
    expected.every((l) => isWhole(l.amount) && l.amount > 0) &&
    sameLines(q.answer, expected) &&
    near(sideTotal(q.answer, 'dr'), sideTotal(q.answer, 'cr')) &&
    expected.every((l) => q.accounts.includes(l.account)) &&
    q.errors.some((e) => e.key === true) &&
    q.errors.every((e) => !sameLines(e.value, q.answer))
  );
}

// ---------------------------------------------------------------- formats

/** Same label written with a typographic apostrophe, so either is accepted. */
const curly = (s: string) => s.replace(/'/g, '’');

/** Alternatives for the labels the answer uses: fixed synonyms, plus the curly-apostrophe spelling. */
export function alternativesFor(rows: FormatRow[], synonyms: Record<string, string[]> = {}): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const label of new Set(rows.map((r) => r.label))) {
    const alts = [...(synonyms[label] ?? [])];
    if (label.includes("'")) alts.push(curly(label));
    if (alts.length > 0) out[label] = alts;
  }
  return out;
}

/** The answer rows equal `expected` cell for cell (labels, given and subtotal flags too). */
export function sameRows(answer: FormatRow[], expected: FormatRow[]): boolean {
  return (
    answer.length === expected.length &&
    answer.every((row, i) => {
      const want = expected[i];
      return (
        want !== undefined &&
        row.label === want.label &&
        row.given === want.given &&
        row.subtotal === want.subtotal &&
        row.cells.length === want.cells.length &&
        row.cells.every((c, j) => (c === null ? want.cells[j] === null : near(c, want.cells[j] ?? NaN)))
      );
    })
  );
}

export const wholeRows = (rows: FormatRow[]) => rows.every((r) => r.cells.every((c) => c === null || isWhole(c)));

// ---------------------------------------------------------------- true/false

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

/**
 * A true/false template drawing one statement builder per seed. `judge` is an independent rule list that
 * decides the verdict from the prompt text alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((c: Cast, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
  version?: number;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): TfBody | null {
      const item = rng.pick(p.items)(castOf(rng, rng.bool(0.7) ? 2 : 3), rng);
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

/** A balance-sheet style table (Liabilities | ₹ | Assets | ₹), padding the shorter side with dashes. */
export function balanceSheetTable(liabilities: [string, number][], assets: [string, number][], caption: string): Table {
  const n = Math.max(liabilities.length, assets.length);
  const rows: string[][] = [];
  for (let i = 0; i < n; i++) {
    const l = liabilities[i];
    const a = assets[i];
    rows.push([l?.[0] ?? '—', l === undefined ? '—' : rupees(l[1]), a?.[0] ?? '—', a === undefined ? '—' : rupees(a[1])]);
  }
  const total = (xs: [string, number][]) => rupees(sumOf(xs.map((x) => x[1])));
  rows.push(['Total', total(liabilities), 'Total', total(assets)]);
  return table(['Liabilities', '₹', 'Assets', '₹'], rows, caption);
}

/** Read a balance-sheet table back: liabilities and assets by name (the Total row is skipped). */
export function readBalanceSheet(t: Table | undefined): { liabilities: Map<string, number>; assets: Map<string, number> } | null {
  if (t === undefined) return null;
  const liabilities = new Map<string, number>();
  const assets = new Map<string, number>();
  for (const [ln = '—', la = '—', an = '—', aa = '—'] of t.rows) {
    if (ln === 'Total') continue;
    if (ln !== '—') liabilities.set(ln, readAmount(la));
    if (an !== '—') assets.set(an, readAmount(aa));
  }
  return { liabilities, assets };
}

/** Wrap a generator so an awkward draw is retried a few times inside one attempt (same rng, so still deterministic). */
export function tries<T>(gen: (rng: Rng) => T | null, n = 12): (rng: Rng) => T | null {
  return (rng) => retry(n, () => gen(rng));
}

/** A multiple of `unit` x lcm(divisors) between min and max, or null when none fits. */
export function multipleOf(rng: Rng, divisors: readonly number[], min: number, max: number, unit = 1000): number | null {
  const g = lcm(...divisors) * unit;
  const lo = Math.ceil(min / g);
  const hi = Math.floor(max / g);
  return lo > hi ? null : g * rng.int(lo, hi);
}
