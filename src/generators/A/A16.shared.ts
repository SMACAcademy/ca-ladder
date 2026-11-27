/**
 * Shared pieces for the A16 goodwill templates: people and firms, A16's own convention sentences, profit
 * histories with whole-rupee averages, the annuity factors, stated changes of ratio, readers that rebuild
 * a question from its printed text, and the small bodies (ratio, true/false, long, set items) the
 * accounts body module does not hold.
 */
import type { CommonError, Difficulty, EntryQuestion, LongQuestion, NumericQuestion, Question, QuestionKind, Table, TfQuestion } from '@/content/types';
import { table } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import { lcm, ratioOf, reduced, sacrifices, sharesOf, frac } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, numericBody as rupeeBody, type Body } from '../shared/accountsBody';
import { andList, near, ratioText, rupees, sumOf } from './partnership.shared';

export const TOPIC = 'A16';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const NO_GOODWILL_AC = 'Goodwill is not to be raised in the books; it is adjusted through the partners’ capital accounts.';
export const FLUCTUATING = 'Capitals are fluctuating: every adjustment goes through the partners’ capital accounts.';
export const RATIO_FORM = 'Type the ratio in its lowest terms, in the order the partners are named, for example 3:2.';
export const CAPITAL_EMPLOYED_RULE = 'Capital employed is the assets used in the trade less outside liabilities; non-trade investments and the income from them are left out.';
export const ROUND_RUPEE = 'Use the factor printed and round the answer to the nearest rupee.';
export const NORMAL_RATE = 'Normal profit is capital employed × the normal rate of return.';
export const PREMIUM_DIRECT = 'Pass one entry: the premium is credited straight to the capital accounts of the partners entitled to it, with no Premium for Goodwill Account.';
export const BY_BANK = 'Cash is received and paid through the bank.';
export const TAKEN_OVER = 'Assets and liabilities are taken over at the values given.';
export const WRITE_OFF = 'Goodwill already in the books is written off when the firm is reconstituted.';
export const SIGNED_CREDIT = 'Enter a net credit as a positive amount and a net debit as a negative amount.';

// ---------------------------------------------------------------- people and firms

/** Partner names: none is part of another, so a name can be found in a prompt by plain search. */
const NAMES = [
  'Aarti', 'Bhuvan', 'Chitra', 'Dinesh', 'Ekta', 'Firoz', 'Geeta', 'Hemant', 'Indu', 'Jagdish', 'Komal', 'Lokesh',
  'Madhu', 'Nitin', 'Prerna', 'Qasim', 'Rajat', 'Shalini', 'Tushar', 'Urvi', 'Vinod', 'Waheeda', 'Yash', 'Zoya',
] as const;

const FIRMS = [
  'Mandovi Traders', 'Sabarmati Stores', 'Tapti Agencies', 'Krishna Hardware', 'Periyar Spices', 'Chilika Exports',
  'Hampi Furnishings', 'Satpura Foods', 'Lonavala Paints', 'Ranchi Stationers', 'Shillong Tea House', 'Pushkar Handloom',
] as const;

export interface Cast {
  names: string[];
  firm: string;
  /** The financial year that starts on 1 April of this year is the one in which goodwill is valued. */
  year: number;
}

export function castOf(rng: Rng, n: number): Cast {
  return { names: rng.shuffle(NAMES).slice(0, n), firm: rng.pick(FIRMS), year: rng.int(2024, 2026) };
}

export const capitalAc = (name: string) => `${name}'s Capital A/c`;
export const opening = (c: Cast, old: readonly number[]) =>
  `${andList(c.names.slice(0, old.length))} are partners in ${c.firm}, sharing profits in the ratio ${ratioText(old)}.`;

// ---------------------------------------------------------------- numbers

/** Call `gen` up to `n` times inside one attempt and return the first result that is not null. */
export function tries<T>(gen: (rng: Rng) => T | null, n = 40): (rng: Rng) => T | null {
  return (rng) => {
    for (let i = 0; i < n; i++) {
      const out = gen(rng);
      if (out !== null) return out;
    }
    return null;
  };
}

/** A multiple of `unit` x lcm(divisors) between min and max, or null when none fits. */
export function multipleOf(rng: Rng, divisors: readonly number[], min: number, max: number, unit = 1000): number | null {
  const g = lcm(...divisors) * unit;
  const lo = Math.ceil(min / g);
  const hi = Math.floor(max / g);
  return lo > hi ? null : g * rng.int(lo, hi);
}

export const ones = (n: number) => Array.from({ length: n }, () => 1);
/** Weights 1, 2, 3, ...: the latest year weighs most. */
export const rising = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
export const weightedAverage = (xs: readonly number[], w: readonly number[]) => sumOf(xs.map((x, i) => x * (w[i] ?? NaN))) / sumOf(w);
export const average = (xs: readonly number[]) => sumOf(xs) / xs.length;

/** Years’ purchase of an average profit, kept to about two years (house rule). */
export const YEARS_AVERAGE = [1.5, 2, 2.5] as const;
/** Years’ purchase of a super profit, which is a small part of the profit. */
export const YEARS_SUPER = [2, 3, 4, 5] as const;
export const RATES = [10, 12, 15, 20] as const;

/** Present value of ₹ 1 a year: rate, then years, to four places. */
export const ANNUITY: Record<number, Record<number, number>> = {
  10: { 3: 2.4869, 4: 3.1699, 5: 3.7908 },
  12: { 3: 2.4018, 4: 3.0373, 5: 3.6048 },
  15: { 3: 2.2832, 4: 2.855, 5: 3.3522 },
  20: { 3: 2.1065, 4: 2.5887, 5: 2.9906 },
};

/** A factor as it is printed: always four places, so 2.855 reads 2.8550. */
export const factorText = (f: number) => f.toFixed(4);

/** Whole thousands, with a weighted average in whole ₹ 500s so that 1.5 or 2.5 years’ purchase stays whole. */
export function drawProfits(rng: Rng, n: number, p: { lo: number; hi: number; weights?: readonly number[]; trend?: 1 | -1 }): number[] | null {
  const w = p.weights ?? ones(n);
  for (let k = 0; k < 400; k++) {
    let xs = Array.from({ length: n }, () => rng.step(p.lo, p.hi, 1000));
    if (p.trend !== undefined) {
      const dir = p.trend;
      xs = [...xs].sort((a, b) => dir * (a - b));
      if (xs.some((x, i) => i > 0 && Math.abs(x - (xs[i - 1] ?? 0)) < 8000)) continue;
    }
    const avg = weightedAverage(xs, w);
    if (Number.isInteger(avg / 500)) return xs;
  }
  return null;
}

/** n whole-rupee profits averaging exactly `avg`, spread a little around it. */
export function aroundAverage(rng: Rng, avg: number, n: number): number[] {
  const offsets = Array.from({ length: n - 1 }, () => rng.step(-40, 40, 2) * 1000);
  return [...offsets, -sumOf(offsets)].map((x) => avg + x);
}

/** A capital employed and normal rate leaving a super profit of 10% to 45% of the average profit, or null. */
export function normalBasis(rng: Rng, avg: number, rates: readonly number[] = RATES): { ce: number; r: number; normal: number; sp: number } | null {
  const r = rng.pick(rates);
  const lo = Math.ceil((avg * 0.55 * 100) / r / 10000) * 10000;
  const hi = Math.floor((avg * 0.9 * 100) / r / 10000) * 10000;
  if (lo > hi) return null;
  const ce = rng.step(lo, hi, 10000);
  const normal = (ce * r) / 100;
  return { ce, r, normal, sp: avg - normal };
}

// ---------------------------------------------------------------- profit tables

export const yearLabel = (y: number) => `${y}-${String(y + 1).slice(2)}`;
const money = (p: number) => (p < 0 ? `Loss of ${rupees(-p)}` : rupees(p));

/** Profits (a negative figure is a loss) of the years ending just before 1 April `year`, oldest first. */
export function profitTable(year: number, profits: readonly number[], weights?: readonly number[]): Table {
  const rows = profits.map((p, i) => {
    const row = [yearLabel(year - profits.length + i), money(p)];
    return weights === undefined ? row : [...row, String(weights[i] ?? 0)];
  });
  return table(weights === undefined ? ['Year', 'Profit'] : ['Year', 'Profit', 'Weight'], rows);
}

const cellMoney = (cell: string | undefined) => Number(/[\d,]+/.exec(cell ?? '')?.[0]?.replace(/,/g, '') ?? NaN);

export function profitsIn(t: Table | undefined): number[] {
  return (t?.rows ?? []).map((r) => (r[1] ?? '').startsWith('Loss') ? -cellMoney(r[1]) : cellMoney(r[1]));
}
export const weightsIn = (t: Table | undefined) => (t?.rows ?? []).map((r) => Number(r[2]));
export const yearsIn = (text: string) => Number(/([\d.]+) years’ purchase/.exec(text)?.[1] ?? NaN);
/** The amount written straight after `before`: read('of ₹ 5,000', 'of') is 5000. */
export function amountAfter(text: string, before: string): number {
  const at = text.indexOf(before);
  if (at < 0) return NaN;
  return cellMoney(/₹ [\d,]+/.exec(text.slice(at))?.[0]);
}
export const rateIn = (text: string, before = 'rate of return') => {
  const at = text.indexOf(before);
  return at < 0 ? NaN : Number(/(\d+)%/.exec(text.slice(at))?.[1] ?? NaN);
};
export const ratioAfter = (text: string, before: string): number[] => {
  const at = text.indexOf(before);
  return at < 0 ? [] : (/\d+(?::\d+)+/.exec(text.slice(at))?.[0] ?? '').split(':').map(Number);
};
export const shareFloats = (terms: readonly number[]) => terms.map((t) => t / sumOf(terms));

// ---------------------------------------------------------------- stated changes of ratio

const OLD3 = [[3, 2, 1], [2, 2, 1], [5, 3, 2], [4, 3, 2], [4, 3, 3], [5, 4, 3], [3, 3, 2], [1, 1, 1], [2, 1, 1], [5, 4, 1]];
const OLD2 = [[3, 2], [2, 1], [5, 3], [1, 1], [3, 1], [4, 3], [7, 3], [5, 4]];
export const oldRatios = (n: number) => (n === 2 ? OLD2 : OLD3);

export interface Admission {
  old: number[];
  /** New ratio in lowest terms, the new partner last. */
  next: number[];
  /** New shares, the new partner last. */
  shares: Fraction[];
  s: Fraction;
  sac: Fraction[];
  sacRatio: number[];
}

/**
 * The new partner's share taken from the old partners by a stated new ratio. With `zero`, one old partner
 * gives up nothing. Null for an awkward draw.
 */
export function statedAdmission(rng: Rng, nOld: number, zero = false): Admission | null {
  const old = rng.pick(oldRatios(nOld));
  const k = rng.int(2, 4);
  const giveUp = old.map((t) => rng.int(0, Math.max(1, Math.floor((t * k) / 3))));
  if (zero) giveUp[rng.int(0, nOld - 1)] = 0;
  const incoming = sumOf(giveUp);
  if (incoming === 0 || giveUp.filter((g) => g > 0).length < (zero ? 1 : nOld)) return null;
  const shares = sharesOf([...old.map((t, i) => t * k - (giveUp[i] ?? 0)), incoming]);
  const s = shares[shares.length - 1] ?? frac(0);
  if (s.toNumber() > 0.4 || s.toNumber() < 0.1 || shares.some((x) => x.numerator <= 0)) return null;
  const next = ratioOf(shares);
  const sac = sacrifices(old, shares);
  const sacRatio = ratioOf(sac);
  if (next === null || sacRatio === null || sumOf(next) > 32) return null;
  return { old, next, shares, s, sac, sacRatio };
}

export const sameSplit = (a: readonly number[], b: readonly number[]) => {
  const [x, y] = [shareFloats(a), shareFloats(b)];
  return a.length === b.length && x.every((v, i) => near(v, y[i] ?? NaN));
};

// ---------------------------------------------------------------- bodies

/** A two-term ratio question; null when the key mistake is lost or fewer than three mistakes remain. */
export function ratioBody(p: {
  prompt: NumericQuestion['prompt'];
  conventions: string[];
  hints: string[];
  working: NumericQuestion['working'];
  explanation: string;
  terms: [number, number];
  errors: CommonError<number>[];
}): Body<NumericQuestion> | null {
  const [a, b] = reduced(p.terms[0], p.terms[1]);
  const answer = a / b;
  const errors: CommonError<number>[] = [];
  for (const e of p.errors) {
    if (!Number.isFinite(e.value) || !(e.value > 0) || near(e.value, answer) || errors.some((x) => near(x.value, e.value))) continue;
    errors.push(e);
  }
  if (!errors.some((e) => e.key === true) || errors.length < 3) return null;
  return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, unit: 'ratio', answer, tolerance: 0, display: `${a}:${b}`, errors };
}

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
  working: string;
}

/**
 * A true/false template drawing one statement builder per seed; `judge` decides the verdict from the
 * printed text alone, by its own rules, and verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((c: Cast, rng: Rng) => TfItem | null)[];
  hints: string[];
  conventions?: string[];
  judge: (prompt: string) => boolean | undefined;
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2),
    generate: tries((rng) => {
      const item = rng.pick(p.items)(castOf(rng, 3), rng);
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
    }),
    verify(q) {
      return p.judge(q.prompt.text) === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

export function longTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((c: Cast) => string)[];
  steps: string[];
  /** One pattern per step: verify checks each step says what its mark is for. */
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
}): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng) {
      return {
        prompt: { text: rng.pick(p.prompts)(castOf(rng, 3)) },
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return q.steps.length === p.checks.length && q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) && sumOf(q.steps.map((s) => s.marks)) === q.marks;
    },
  };
}

// ---------------------------------------------------------------- set items

/** Numeric part of a set: no hints or working of its own. */
export function numericItem(setId: string, seed: number, n: number, conceptId: string, marks: number, p: Omit<Parameters<typeof rupeeBody>[0], 'hints' | 'working'>): Extract<Question, { kind: 'numeric' }> | null {
  const body = rupeeBody({ ...p, hints: [], working: [] });
  if (body === null) return null;
  return { id: `gen:${setId}:1:${seed}#${n}`, templateId: setId, topicId: TOPIC, conceptId, kind: 'numeric', difficulty: 'complex', marks, ...body };
}

export function entryItem(setId: string, seed: number, n: number, conceptId: string, marks: number, body: Body<EntryQuestion> | null): EntryQuestion | null {
  if (body === null) return null;
  return { id: `gen:${setId}:1:${seed}#${n}`, templateId: setId, topicId: TOPIC, conceptId, kind: 'entry', difficulty: 'complex', marks, ...body };
}
