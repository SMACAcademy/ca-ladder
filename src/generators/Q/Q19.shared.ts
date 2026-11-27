/**
 * Shared pieces for the Q19 templates (statistical description of data and sampling): names and
 * places, number formats, the builders that turn a correct answer and a list of named slips into a
 * four-option question, the builders for classification questions and which-statement questions, and
 * the readers `verify` uses to pull figures back out of a printed question.
 */
import type { CommonError, Difficulty, McqQuestion, RichText, WorkingStep } from '@/content/types';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';

export const TOPIC = 'Q19';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type McqBody = Omit<McqQuestion, StaticKeys>;

/** Static fields of a Q19 multiple-choice template: one mark, four options. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

// ---------------------------------------------------------------- people, firms and places

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

export const FIRMS = [
  'Kaveri Traders', 'Sai Krupa Stores', 'Mehta Hardware', 'Noor Textiles', 'Annapurna Foods',
  'Balaji Electricals', 'Sunrise Mobiles', 'Ganga Fabrics', 'Shree Ram Agencies', 'Nilgiri Tea Company',
  'Patel Seeds', 'Khan Footwear', 'Deccan Paints', 'Lotus Pharma',
] as const;

export const TOWNS = [
  'Hosapete', 'Karimnagar', 'Bhilwara', 'Sangli', 'Tezpur', 'Palakkad', 'Rewa', 'Jalna', 'Kurnool', 'Hisar',
  'Ratlam', 'Udupi', 'Haldwani', 'Bokaro',
] as const;

export const person = (rng: Rng): string => rng.pick(PEOPLE);
export const firm = (rng: Rng): string => rng.pick(FIRMS);
export const town = (rng: Rng): string => rng.pick(TOWNS);

/** Names and places a scenario may use. */
export interface Cast {
  who: string;
  firm: string;
  town: string;
}
export const cast = (rng: Rng): Cast => ({ who: person(rng), firm: firm(rng), town: town(rng) });

// ---------------------------------------------------------------- numbers in prompts and options

export const rupees = (n: number) => formatRupees(n);
/** Indian digit grouping without the rupee sign: 125000 becomes '1,25,000'. */
export const count = (n: number) => formatRupees(n).replace(/^-?₹ /, '');
/** Up to `dp` decimals with trailing zeros trimmed: 14.5, 20, 2.45. */
export const plain = (n: number, dp = 2) => {
  const fixed = roundTo(n, dp).toFixed(dp);
  return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
};
/** '12.5%', '20%'. */
export const pct = (n: number) => `${plain(n, 2)}%`;
export const deg = (n: number) => `${plain(n, 2)}°`;

/** Numbers from `from` to `to` in steps of `step`. */
export function range(from: number, to: number, step = 1): number[] {
  const out: number[] = [];
  for (let x = from; x <= to + 1e-9; x += step) out.push(roundTo(x, 6));
  return out;
}

/** Pick uniformly among the items that satisfy `ok`, or null when none do. */
export function pickWhere<T>(rng: Rng, xs: readonly T[], ok: (x: T) => boolean): T | null {
  const fit = xs.filter(ok);
  return fit.length === 0 ? null : rng.pick(fit);
}

/** Retry a builder with fresh draws inside one attempt, keeping the first question that works. */
export function withRetries<T>(build: (rng: Rng) => T | null, tries = 12): (rng: Rng) => T | null {
  return (rng) => {
    for (let i = 0; i < tries; i++) {
      const out = build(rng);
      if (out !== null) return out;
    }
    return null;
  };
}

/** n choose r, exactly, for the small counts used here (the engine's). */
export { choose } from '@/engine/math/counting';

/** n!/(n − r)!: ordered selections of r from n. */
export function arrange(n: number, r: number): number {
  let out = 1;
  for (let i = 0; i < r; i++) out *= n - i;
  return out;
}

export const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;

// ---------------------------------------------------------------- option formats

export interface OptionFormat {
  /** Decimals an option may show. */
  dp: number;
  text(n: number): string;
  /** Sentence added to the conventions when a shown option had to be rounded. */
  roundingNote: string;
}

export const COUNT: OptionFormat = {
  dp: 0,
  text: (n) => count(n),
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};

export const RUPEES: OptionFormat = {
  dp: 0,
  text: (n) => formatRupees(n),
  roundingNote: 'Amounts in the options are rounded to the nearest rupee.',
};

export const DEGREES: OptionFormat = {
  dp: 1,
  text: (n) => deg(roundTo(n, 1)),
  roundingNote: 'Angles in the options are rounded to one decimal place.',
};

export const PERCENT: OptionFormat = {
  dp: 2,
  text: (n) => pct(n),
  roundingNote: 'Percentages in the options are rounded to two decimal places.',
};

/** A measured value such as a mark, weight or wage, shown with up to two decimals. */
export const VALUE: OptionFormat = {
  dp: 2,
  text: (n) => plain(n, 2),
  roundingNote: 'Values in the options are rounded to two decimal places.',
};

const ROUNDING_STATED = /nearest|decimal place/;

/** Smallest distance allowed between the answer and a wrong option: two display units or 0.5% of the answer. */
export function minimumGap(answer: number, dp: number, extra = 0): number {
  return Math.max(extra, 2 * 10 ** -dp, 0.005 * Math.abs(answer));
}

/** A wrong option is believable when it is within ten times the answer either way. */
export function withinTenTimes(value: number, answer: number): boolean {
  return answer === 0 || value === 0 || (value <= 10 * answer && value >= answer / 10);
}

/** Round as an option shows it, taking a hair-below-half binary value up as by hand. */
export function asShown(v: number, dp: number): number {
  return roundTo(roundTo(v, dp + 6), dp);
}

export interface BodyParts {
  prompt: RichText;
  conventions: string[];
  hints: string[];
  working: WorkingStep[];
  explanation: string;
}

/**
 * A four-option question whose options are figures in one format. A slip is dropped when it is not
 * positive (zero allowed with `allowZero`), repeats an earlier value (a key slip wins), sits closer to
 * the answer than `minimumGap`, or lies outside ten times the answer either way. The three wrong
 * options are kept apart from one another too. Null, so the attempt is rejected, when the key slip is
 * dropped or fewer than three slips remain. The answer's place among the sorted options is drawn
 * evenly from the places the pool allows.
 */
export function numericMcq(
  rng: Rng,
  p: BodyParts & { answer: number; errors: CommonError<number>[]; format: OptionFormat; allowZero?: boolean; minGap?: number },
): McqBody | null {
  const f = p.format;
  const answer = asShown(p.answer, f.dp);
  const usable = (v: number) => Number.isFinite(v) && (v > 0 || (v === 0 && p.allowZero === true));
  if (!usable(answer)) return null;
  const gap = minimumGap(answer, f.dp, p.minGap);

  const kept: { e: CommonError<number>; rounded: boolean }[] = [];
  for (const e of p.errors) {
    const value = asShown(e.value, f.dp);
    const fits = usable(value) && Math.abs(value - answer) >= gap - 1e-9 && withinTenTimes(value, answer);
    if (!fits) {
      if (e.key === true) return null;
      continue;
    }
    const item = { e: { ...e, value }, rounded: Math.abs(value - e.value) > 1e-9 };
    const at = kept.findIndex((k) => Math.abs(k.e.value - value) < 1e-9);
    if (at === -1) kept.push(item);
    else if (e.key === true && kept[at]?.e.key !== true) kept[at] = item;
  }
  const key = kept.find((k) => k.e.key === true);
  if (key === undefined) return null;
  const apart = (a: number, b: number) => Math.abs(a - b) >= gap - 1e-9;
  const others = kept.filter((k) => k.e.key !== true && apart(k.e.value, key.e.value));
  const pairs: [number, number][] = [];
  for (let i = 0; i < others.length; i++) {
    for (let j = i + 1; j < others.length; j++) {
      if (apart(others[i]?.e.value ?? 0, others[j]?.e.value ?? 0)) pairs.push([i, j]);
    }
  }
  if (pairs.length === 0) return null;
  const rankOf = ([i, j]: [number, number]) => [key, others[i], others[j]].filter((k) => (k?.e.value ?? 0) < answer).length;
  const ranks = [...new Set(pairs.map(rankOf))].sort();
  const rank = rng.pick(ranks);
  const [i, j] = rng.pick(pairs.filter((pair) => rankOf(pair) === rank));
  const shown = [key, others[i], others[j]] as typeof kept;

  const rounded = new Map<string, boolean>(shown.map((k) => [f.text(k.e.value), k.rounded]));
  const built = mcqFromErrors(rng, f.text(answer), shown.map((k) => ({ ...k.e, value: f.text(k.e.value) })));
  const conventions = [...p.conventions];
  if (built.options.some((o) => rounded.get(o.text) === true) && !conventions.some((c) => ROUNDING_STATED.test(c))) {
    conventions.push(f.roundingNote);
  }
  return {
    prompt: p.prompt,
    conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    options: built.options,
    answer: built.answer,
    errors: built.errors,
  };
}

/**
 * A four-option question whose options are words, intervals or points. Exactly one slip must be the
 * key. Null when the key slip equals the correct text or fewer than three distinct wrong texts exist.
 */
export function textMcq(rng: Rng, p: BodyParts & { correct: string; errors: CommonError<string>[] }): McqBody | null {
  if (p.errors.filter((e) => e.key === true).length !== 1) return null;
  if (p.errors.some((e) => e.key === true && e.value === p.correct)) return null;
  const wrong = new Set(p.errors.filter((e) => e.value !== p.correct).map((e) => e.value));
  if (wrong.size < 3) return null;
  const built = mcqFromErrors(rng, p.correct, p.errors);
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    options: built.options,
    answer: built.answer,
    errors: built.errors,
  };
}

// ---------------------------------------------------------------- classification questions

/** One situation to classify, with its right label and the label a learner most often picks instead. */
export interface Scenario {
  /** A phrase that appears in the printed situation and in no other situation of the template. */
  marker: string;
  text: (c: Cast) => string;
  answer: string;
  key: string;
  /** Why the key label does not fit this situation. */
  keyWhy: string;
  /** Labels never offered with this situation, because they could be argued to fit. */
  exclude?: string[];
}

/** What each label means, used to say why a plain wrong pick does not fit. */
export type Meanings = Record<string, string>;

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * A classification question: the situation's label is right, its key label is always shown, and the
 * other two wrong options are drawn from the remaining labels (less any excluded ones).
 */
export function classifyMcq(
  rng: Rng,
  p: {
    scenarios: Scenario[];
    meanings: Meanings;
    ask: (situation: string, c: Cast) => string;
    hints: string[];
    conventions?: string[];
    mistake: (label: string) => string;
  },
): McqBody | null {
  const s = rng.pick(p.scenarios);
  const c = cast(rng);
  const situation = s.text(c);
  const pool = Object.keys(p.meanings).filter((l) => l !== s.answer && l !== s.key && !(s.exclude ?? []).includes(l));
  if (pool.length < 2) return null;
  const [o1, o2] = rng.shuffle(pool) as [string, string];
  const meaning = p.meanings[s.answer] ?? '';
  const errors = [
    err(s.key, p.mistake(s.key), s.keyWhy, true),
    err(o1, p.mistake(o1), `${o1}: ${lower(p.meanings[o1] ?? '')}`),
    err(o2, p.mistake(o2), `${o2}: ${lower(p.meanings[o2] ?? '')}`),
  ];
  return textMcq(rng, {
    prompt: { text: p.ask(situation, c) },
    conventions: p.conventions ?? [],
    hints: p.hints,
    working: [{ title: 'Match the situation', text: `${s.answer}: ${lower(meaning)}` }],
    explanation: `${s.answer}. ${meaning}`,
    correct: s.answer,
    errors,
  });
}

/** The scenario whose marker appears in `text`, when exactly one does. */
export function scenarioIn(scenarios: Scenario[], text: string): Scenario | undefined {
  const hits = scenarios.filter((s) => text.includes(s.marker));
  return hits.length === 1 ? hits[0] : undefined;
}

/** Verify a classification question: the situation is found, its label is the answer, and no other option repeats it. */
export function classifyOk(q: McqQuestion, scenarios: Scenario[]): boolean {
  const s = scenarioIn(scenarios, q.prompt.text);
  if (s === undefined) return false;
  const hits = q.options.filter((o) => o.text === s.answer);
  return hits.length === 1 && hits[0]?.id === q.answer && q.options.some((o) => o.text === s.key);
}

// ---------------------------------------------------------------- which statement is (not) correct

export interface Statement {
  text: string;
  truth: boolean;
  reason: string;
  /** The slip of a learner who gives the statement the other verdict (picks it when it is wrong to). */
  mistake: string;
  why: string;
}

export const ASK_CORRECT = 'Which of these statements is correct?';
export const ASK_NOT_CORRECT = 'Which of these statements is not correct?';

/**
 * A one-mark, four-option question over a pool of true and false statements, in the all-MCQ form of
 * the paper: either one true statement among three false ones ("which is correct?") or one false
 * statement among three true ones ("which is not correct?"), the two asks drawn evenly. Picking a
 * wrong option is the slip recorded on that statement; one of the three is drawn as the key.
 */
export function statementTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  /** Lead-in naming the subject of the statements, as in 'Pooja is revising the parts of a table.' */
  leads: ((c: Cast) => string)[];
  statements: Statement[];
  hints: string[];
  version: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const askCorrect = rng.bool();
      const right = rng.pick(p.statements.filter((x) => x.truth === askCorrect));
      const wrong = rng.shuffle(p.statements.filter((x) => x.truth !== askCorrect)).slice(0, 3);
      const lead = rng.pick(p.leads)(cast(rng));
      return textMcq(rng, {
        prompt: { text: `${lead} ${askCorrect ? ASK_CORRECT : ASK_NOT_CORRECT}` },
        conventions: [],
        hints: p.hints,
        working: [{ title: askCorrect ? 'The correct statement' : 'The statement that is not correct', text: `${right.text} ${right.reason}` }],
        explanation: `“${right.text.replace(/\.$/, '')}” is ${askCorrect ? 'correct' : 'not correct'}. ${right.reason}`,
        correct: right.text,
        errors: wrong.map((s, i) => err(s.text, s.mistake, s.reason, i === 0 ? true : undefined)),
      });
    }),
    verify(q) {
      const askCorrect = q.prompt.text.endsWith(ASK_CORRECT);
      if (!askCorrect && !q.prompt.text.endsWith(ASK_NOT_CORRECT)) return false;
      const found = q.options.map((o) => p.statements.find((s) => s.text === o.text));
      if (found.some((s) => s === undefined)) return false;
      const fits = q.options.filter((_, i) => found[i]?.truth === askCorrect);
      return fits.length === 1 && fits[0]?.id === q.answer;
    },
  };
}

// ---------------------------------------------------------------- frequency tables

/** A class with its limits as printed. */
export interface Klass {
  lo: number;
  hi: number;
}

/** '20–30' or '2.0–2.4'. */
export const classText = (k: Klass, dp = 0) => `${k.lo.toFixed(dp)}–${k.hi.toFixed(dp)}`;

/** Read a class written '20–30', '2.0–2.4' or '10–19'. */
export function readClass(s: string | undefined): Klass | null {
  const m = /^(\d+(?:\.\d+)?)–(\d+(?:\.\d+)?)$/.exec(s ?? '');
  return m ? { lo: Number(m[1]), hi: Number(m[2]) } : null;
}

/** Equal exclusive classes from `start` in steps of `width`. */
export function exclusiveClasses(start: number, width: number, n: number): Klass[] {
  return Array.from({ length: n }, (_, i) => ({ lo: start + i * width, hi: start + (i + 1) * width }));
}

/** Running totals of `fs`: less-than cumulative frequencies. */
export function cumulative(fs: number[]): number[] {
  const out: number[] = [];
  let run = 0;
  for (const f of fs) {
    run += f;
    out.push(run);
  }
  return out;
}

/** `n` frequencies from `min` to `max` (each a multiple of `step`) that rise then fall, peaking at a random class. */
export function humpFrequencies(rng: Rng, n: number, min: number, max: number, step = 1): number[] {
  const peak = rng.int(1, n - 2);
  const raw = Array.from({ length: n }, () => rng.step(min, max, step));
  const up = raw.slice(0, peak + 1).sort((a, b) => a - b);
  const down = raw.slice(peak + 1).sort((a, b) => b - a);
  return [...up, ...down];
}

// ---------------------------------------------------------------- readers for verify

/** First number in a string such as '₹ 1,20,000', '72°', '12.5%' or '14.5'. */
export function readNumber(s: string | undefined): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** Every number in a string, in order. */
export function numbersIn(s: string): number[] {
  return [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
}

export const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** Rows of table `t` of the prompt. */
export function rowsOf(q: { prompt: RichText }, t = 0): string[][] {
  return q.prompt.tables?.[t]?.rows ?? [];
}

/** True when the answer option shows `value` at the decimals it is printed with. */
export function shows(q: McqQuestion, value: number): boolean {
  const text = answerText(q);
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  if (!m || !Number.isFinite(value)) return false;
  const dp = (m[1] ?? '').length;
  return Math.abs(Number(m[0].replace(/,/g, '')) - roundTo(value, dp)) < 1e-9;
}

/** True when the answer option shows `value` and no other option shows the same figure. */
export function showsOnly(q: McqQuestion, value: number): boolean {
  if (!shows(q, value)) return false;
  return q.options.filter((o) => o.id !== q.answer).every((o) => !near(readNumber(o.text), readNumber(answerText(q))));
}
