/**
 * Shared pieces for the E18 money supply and monetary policy templates: template metadata, option
 * formats for multipliers and ₹ crore amounts, the convention sentences the numeric questions state,
 * people and settings, and a builder for word-option questions drawn from a bank of items.
 * The generic MCQ builders and readers come from the shared objective-paper module and are re-exported here.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, count, err, textMcq, withRetries, type McqBody, type OptionFormat } from '../shared/objective';

export {
  answerText,
  asShown,
  cellsOf,
  count,
  err,
  near,
  numericMcq,
  readNumber,
  roundSafe,
  rowNumbers,
  textMcq,
  withRetries,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'E18';

/** Static fields of an E18 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- formats

/** A multiplier or ratio shown to two decimal places, such as 4.80. */
export const MULT: OptionFormat = {
  dp: 2,
  text: (n) => roundTo(n, 2).toFixed(2),
  roundingNote: 'Figures in the options are rounded to two decimal places.',
};

/** An amount in ₹ crore with Indian grouping, such as ₹ 12,450 crore. */
export const CRORE: OptionFormat = {
  dp: 0,
  text: (n) => `₹ ${count(roundTo(n, 0))} crore`,
  roundingNote: 'Amounts in the options are rounded to the nearest whole ₹ crore.',
};

/** '₹ 12,450 crore' */
export const crore = (n: number) => CRORE.text(n);
/** A ratio printed with two decimals: 0.25 becomes '0.25'. */
export const r2 = (x: number) => roundTo(x, 2).toFixed(2);
/** A ratio as a whole percentage: 0.25 becomes '25%'. */
export const pc = (x: number) => `${roundTo(x * 100, 2)}%`;

/** Every amount written as '₹ 12,450 crore' in a string, in order. */
export function croresIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+) crore/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

// ---------------------------------------------------------------- conventions

export const MULTIPLIER_RULE =
  'Money supply M = m × H, where H is high-powered money and the money multiplier m = (1 + c) ÷ (c + r).';
export const RATIO_MEANING =
  'c is the currency–deposit ratio (currency held by the public ÷ bank deposits) and r is the reserve–deposit ratio (bank reserves ÷ deposits).';
export const H_MEANING = 'High-powered money H = currency held by the public + reserves of the banks.';
export const ILLUSTRATIVE = 'The ratios are illustrative figures for the question, not the RBI’s current ones.';
export const NO_EXCESS = 'Banks keep no reserves beyond those required.';
export const NEAREST_CRORE = 'Round the final answer to the nearest whole ₹ crore; do not round the multiplier first.';
export const MULT_2DP = 'Give the multiplier correct to two decimal places.';

// ---------------------------------------------------------------- people and settings

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

/** Imaginary economies for numeric questions, so no figure is read as India's. */
export const ECONOMIES = [
  'Avantika', 'Suvarna Desh', 'Kalinga Pradesh', 'Saptagiri', 'Nilambur Republic', 'Indravati', 'Tamraparni',
  'Vidarbha Union', 'Charumati', 'Sonbhadra',
] as const;

export const person = (rng: Rng) => rng.pick(PEOPLE);
export const economy = (rng: Rng) => rng.pick(ECONOMIES);

// ---------------------------------------------------------------- word-option questions from a bank

export interface Wrong {
  text: string;
  mistake: string;
  why: string;
  key?: true;
}

export interface BankItem {
  /** Text that appears in every prompt built from this item and in no other item's prompt. */
  marker: string;
  /** Question stems; each must contain the marker. */
  stems: string[];
  correct: string;
  /** At least three wrong options, exactly one marked `key`. */
  wrong: Wrong[];
  hint: string;
  working: string;
  explanation: string;
}

/** Openings that put the stem in a setting; '' leaves the stem alone. */
export const FRAMES = [
  (who: string) => `${who} is revising for the Business Economics paper.`,
  (who: string) => `In a class quiz, ${who} is asked this.`,
  (who: string) => `${who} reads a newspaper report on the RBI and wants to check one point.`,
  (who: string) => `${who} is preparing revision notes on money supply and monetary policy.`,
  () => '',
] as const;

/** The item of `bank` whose marker the prompt carries, when exactly one does. */
export function itemOf(bank: BankItem[], prompt: string): BankItem | undefined {
  const hits = bank.filter((b) => prompt.includes(b.marker));
  return hits.length === 1 ? hits[0] : undefined;
}

/**
 * A word-option template over a bank of items. `generate` picks an item, a stem and a frame, and
 * offers the correct text with three of the item's wrong texts (the key always among them).
 * `verify` finds the item from the marker in the prompt and checks the answer and every wrong
 * option against the bank, not against the generator's choices.
 */
export function bankTemplate(
  name: string,
  conceptId: string,
  difficulty: Difficulty,
  bank: BankItem[],
  conventions: string[] = [],
  version = 1,
): Template<McqQuestion> {
  for (const item of bank) {
    for (const stem of item.stems) {
      if (itemOf(bank, stem) !== item) throw new Error(`${TOPIC}.${name}: stem does not name its item alone: ${stem}`);
    }
    if (item.wrong.filter((x) => x.key === true).length !== 1) throw new Error(`${TOPIC}.${name}: item ${item.marker} needs exactly one key mistake`);
  }
  return {
    ...mcqMeta(name, conceptId, difficulty, version),
    generate: withRetries((rng): McqBody | null => {
      const item = rng.pick(bank);
      const frame = rng.pick(FRAMES)(person(rng));
      const stem = rng.pick(item.stems);
      const errors: CommonError<string>[] = item.wrong.map((w) => err(w.text, w.mistake, w.why, w.key));
      return textMcq(rng, {
        prompt: rich(frame === '' ? stem : `${frame} ${stem}`),
        conventions,
        hints: [item.hint],
        working: [{ title: 'Reasoning', text: item.working }],
        explanation: item.explanation,
        correct: item.correct,
        errors,
      });
    }),
    verify(q) {
      const item = itemOf(bank, q.prompt.text);
      if (!item) return false;
      if (answerText(q) !== item.correct) return false;
      const wrongTexts = new Set(item.wrong.map((w) => w.text));
      return q.options.every((o) => o.id === q.answer || wrongTexts.has(o.text));
    },
  };
}
