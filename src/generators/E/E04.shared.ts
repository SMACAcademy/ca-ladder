/**
 * Shared pieces for the E04 consumer behaviour templates: template metadata, conventions, names and
 * goods, the utility and worth schedules every figure question is built on, the budget-allocation
 * shapes, and the builder for word questions. Marginal utility is the stored list, so total utility
 * follows from it and `verify` can rework a printed table from scratch.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, count, textMcq, withRetries, type FigureFormat, type McqBody } from '../shared/objective';

export {
  answerText,
  count,
  err,
  figureMcq,
  shows,
  textMcq,
  withRetries,
  type FigureFormat,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'E04';

/** Static fields of an E04 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const CONTINUOUS = 'The units are identical and are consumed one after another, with tastes unchanged.';
export const ONE_PRICE = 'The consumer pays the same market price for every unit.';
export const WORTH_MEANS = 'A unit’s worth is the most the consumer would pay for that unit rather than go without it.';
export const BUY_RULE = 'The consumer buys a unit only if it is worth at least the price.';
export const LINEAR = 'The market demand curve is a straight line, so consumer surplus is the triangle below it and above the price.';
export const ALL_SPENT = 'The consumer spends the whole income on the two goods.';
export const WHOLE_UNITS = 'Only whole units can be bought.';
export const SAME_SATISFACTION = 'Every combination in the table gives the consumer the same satisfaction.';
export const MRS_POSITIVE = 'The MRS of X for Y is reported as a positive number: units of Y given up for each extra unit of X.';
export const MORE_IS_BETTER = 'The consumer prefers more of a good to less.';

// ---------------------------------------------------------------- names and goods

export const PEOPLE = [
  'Meera', 'Arjun', 'Farah', 'Rohan', 'Kavya', 'Imran', 'Lakshmi', 'Siddharth', 'Neha', 'Gurpreet',
  'Anil', 'Divya', 'Joseph', 'Pooja', 'Tenzin', 'Asha',
] as const;

/** A good as a learner reads it: the column name, and the words for one unit and for several. */
export interface Good {
  name: string;
  one: string;
  many: string;
}

export const GOODS: readonly Good[] = [
  { name: 'idli', one: 'plate of idli', many: 'plates of idli' },
  { name: 'coffee', one: 'cup of coffee', many: 'cups of coffee' },
  { name: 'juice', one: 'bottle of juice', many: 'bottles of juice' },
  { name: 'samosas', one: 'samosa', many: 'samosas' },
  { name: 'notebooks', one: 'notebook', many: 'notebooks' },
  { name: 'pens', one: 'pen', many: 'pens' },
  { name: 'apples', one: 'kg of apples', many: 'kg of apples' },
  { name: 'mangoes', one: 'kg of mangoes', many: 'kg of mangoes' },
  { name: 'cinema tickets', one: 'cinema ticket', many: 'cinema tickets' },
  { name: 'bus rides', one: 'bus ride', many: 'bus rides' },
];

export const person = (rng: Rng) => rng.pick(PEOPLE);
export const rupees = (n: number) => formatRupees(n);
export const goodPair = (rng: Rng): [Good, Good] => {
  const [x, y] = rng.shuffle(GOODS);
  return [x as Good, y as Good];
};

/** '1 samosa', '3 samosas', '2 kg of apples'. */
export const qty = (n: number, g: Good) => `${count(n)} ${n === 1 ? g.one : g.many}`;
/** '3 samosas and 1 kg of apples'. */
export const bundle = (a: number, x: Good, b: number, y: Good) => `${qty(a, x)} and ${qty(b, y)}`;

export const RUPEE_FIGURE: FigureFormat = { dp: 0, text: (n) => formatRupees(n), signed: false };
export const UTILS: FigureFormat = { dp: 0, text: (n) => `${count(n)} utils`, signed: false };
export const DECIMAL: FigureFormat = { dp: 2, text: (n) => n.toFixed(2), signed: false };
export const goodFigure = (g: Good): FigureFormat => ({ dp: 0, text: (n) => qty(n, g), signed: false });

/** Keeps only the slips that are exact at the decimals shown, so no shown slip was rounded. */
export const exactAt = <E extends { value: number }>(errors: E[], dp: number) =>
  errors.filter((e) => Math.abs(e.value * 10 ** dp - Math.round(e.value * 10 ** dp)) < 1e-9);

// ---------------------------------------------------------------- utility schedules

/** Marginal utility of units 1 to 7: falling, reaching zero at unit 6, negative at unit 7. */
const MU_SHAPES: readonly (readonly number[])[] = [
  [11, 7, 5, 3, 1, 0, -2],
  [12, 9, 7, 4, 2, 0, -3],
  [13, 8, 6, 4, 1, 0, -1],
  [9, 7, 6, 3, 2, 0, -2],
  [14, 10, 7, 5, 2, 0, -4],
  [15, 9, 6, 3, 1, 0, -3],
];

export interface Utility {
  mu: number[];
  tu: number[];
}

export function utilityFrom(mu: readonly number[]): Utility {
  const tu: number[] = [];
  mu.reduce((sum, m, i) => {
    tu[i] = sum + m;
    return sum + m;
  }, 0);
  return { mu: [...mu], tu };
}

export const utility = (rng: Rng) => {
  const k = rng.pick([2, 3, 4, 5, 6]);
  return utilityFrom(rng.pick(MU_SHAPES).map((m) => m * k));
};

// ---------------------------------------------------------------- worth schedules

/** Falls in worth from one unit to the next. */
const FALLS: readonly (readonly number[])[] = [
  [8, 6, 5, 4, 3, 2],
  [7, 6, 4, 3, 3, 2],
  [9, 7, 5, 4, 2, 2],
  [6, 5, 5, 3, 3, 2],
  [10, 7, 6, 4, 3, 2],
];

/** Worth in rupees of each of `n` units, strictly falling and ending at `last`. */
export function worthFrom(rng: Rng, n: number, last: number, unit: number): number[] {
  const falls = rng.pick(FALLS);
  const out = [last];
  for (let i = 0; i < n - 1; i++) out.unshift((out[0] as number) + (falls[falls.length - 1 - i] as number) * unit);
  return out;
}

/** Sum of the first `n` values. */
export const sumTo = (xs: readonly number[], n: number) => xs.slice(0, n).reduce((a, b) => a + b, 0);

/** Consumer surplus on a worth list at a price: the sum of worth above price over the units bought. */
export const surplusAt = (worth: readonly number[], price: number) => worth.reduce((s, w) => s + Math.max(0, w - price), 0);

/** Units bought at a price: those worth at least the price. */
export const unitsAt = (worth: readonly number[], price: number) => worth.filter((w) => w >= price).length;

// ---------------------------------------------------------------- budget allocation

/**
 * Marginal utility per rupee of units 1 to 5 of two goods, with Y costing `k` times X. The best
 * bundle `best` spends the income exactly at equal ratios; `equalMu` costs the same but sets the
 * marginal utilities equal, so a learner who ignores prices lands on a real bundle. Ratios one step
 * up and one step down also match, which gives the two wrong bundles with equal ratios.
 */
export interface Allocation {
  k: number;
  rx: readonly number[];
  ry: readonly number[];
  best: readonly [number, number];
  equalMu: readonly [number, number];
}

export const ALLOCATIONS: readonly Allocation[] = [
  { k: 2, rx: [9, 6, 5, 4, 3], ry: [8, 6, 5, 4, 3], best: [4, 4], equalMu: [2, 5] },
  { k: 2, rx: [8, 7, 5, 4, 3], ry: [9, 7, 5, 4, 2], best: [3, 3], equalMu: [1, 4] },
  { k: 2, rx: [8, 6, 5, 4, 1], ry: [7, 6, 5, 4, 3], best: [3, 3], equalMu: [1, 4] },
  { k: 2, rx: [6, 5, 4, 3, 1], ry: [8, 7, 5, 4, 3], best: [3, 4], equalMu: [1, 5] },
  { k: 3, rx: [9, 8, 6, 4, 3], ry: [9, 6, 4, 3, 1], best: [4, 3], equalMu: [1, 4] },
  { k: 3, rx: [9, 7, 6, 4, 3], ry: [6, 4, 3, 2, 1], best: [4, 2], equalMu: [1, 3] },
  { k: 3, rx: [6, 5, 4, 3, 2], ry: [7, 5, 4, 3, 2], best: [4, 4], equalMu: [1, 5] },
];

// ---------------------------------------------------------------- readers for verify

export function rowsOf(q: McqQuestion, t = 0): string[][] {
  return q.prompt.tables?.[t]?.rows ?? [];
}

/** First number in a string such as '₹ 1,250', '12 utils' or 'IC2'. */
export function amount(s: string | undefined): number {
  const m = /\d[\d,]*(?:\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** Every number in a string, in order. */
export function numbersIn(s: string): number[] {
  return [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
}

/** Every rupee amount in a string, in order. */
export function amountsIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+(?:\.\d+)?)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/** Column `c` of a table, read as numbers. */
export const columnOf = (q: McqQuestion, c: number, t = 0) => rowsOf(q, t).map((r) => amount(r[c]));

/** True when the option marked as the answer is the only one with this text. */
export const answerIs = (q: McqQuestion, text: string) => answerText(q) === text && q.options.filter((o) => o.text === text).length === 1;

// ---------------------------------------------------------------- word questions

/** One word question: a stem, its right option and at least three wrong ones, each a named slip. */
export interface WordItem {
  stem: string;
  correct: string;
  wrong: CommonError<string>[];
  hints: string[];
  working: string;
  explanation: string;
}

/**
 * A template over a list of word questions. Each stem is printed exactly, so `verify` finds the
 * stem again and checks that the marked option is that stem's own right answer.
 */
export function wordTemplate(
  name: string,
  conceptId: string,
  difficulty: Difficulty,
  items: readonly WordItem[],
  conventions: readonly string[] = [],
  version = 1,
): Template<McqQuestion> {
  return {
    ...mcqMeta(name, conceptId, difficulty, version),
    generate: withRetries((rng): McqBody | null => {
      const item = rng.pick(items);
      return textMcq(rng, {
        prompt: rich(item.stem),
        conventions: [...conventions],
        hints: item.hints,
        working: [{ title: 'Reasoning', text: item.working }],
        explanation: item.explanation,
        correct: item.correct,
        errors: item.wrong,
      });
    }),
    verify(q) {
      const item = items.find((i) => i.stem === q.prompt.text);
      return item !== undefined && answerIs(q, item.correct);
    },
  };
}
