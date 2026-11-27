/**
 * Shared pieces for the E08 markets, revenue and price determination templates: template metadata,
 * option formats, the convention sentences, the straight-line market solver, people and settings,
 * and a builder for word-option questions drawn from a bank of items. The generic MCQ builders and
 * readers come from the shared objective-paper module and are re-exported here.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, count, err, textMcq, withRetries, type FigureFormat, type McqBody, type OptionFormat } from '../shared/objective';

export {
  answerText,
  cellsOf,
  count,
  err,
  figureMcq,
  near,
  numericMcq,
  readNumber,
  rowNumbers,
  rupeesIn,
  textMcq,
  withRetries,
  COUNT,
  RUPEES,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'E08';

/** Static fields of an E08 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- formats

/** An elasticity shown to two decimal places, such as 1.50. */
export const ELASTICITY: OptionFormat = {
  dp: 2,
  text: (n) => n.toFixed(2),
  roundingNote: 'Figures in the options are rounded to two decimal places.',
};

/** A rupee figure that may be negative: marginal revenue below zero prints as '−₹ 120'. */
export const SIGNED_RUPEES: FigureFormat = {
  dp: 0,
  text: (n) => (n < 0 ? `−${formatRupees(-n)}` : formatRupees(n)),
  signed: true,
  roundingNote: 'Amounts in the options are rounded to the nearest rupee.',
};

/** An output in units with Indian grouping. */
export const UNITS: OptionFormat = {
  dp: 0,
  text: (n) => `${count(n)} units`,
  roundingNote: 'Figures in the options are rounded to the nearest whole unit.',
};

// ---------------------------------------------------------------- conventions

export const MR_RULE = 'MR = AR × (e − 1) ÷ e, where e is the price elasticity of demand.';
export const IGNORE_SIGN = 'Elasticity is stated as a positive number (ignore the minus sign).';
export const MR_STEP = 'Marginal revenue is the change in total revenue ÷ the change in units sold.';
export const LINEAR_MR = 'For a straight-line AR = a − bQ, MR = a − 2bQ.';
export const CETERIS = 'Other things remain equal apart from the change stated.';

// ---------------------------------------------------------------- straight-line markets

/** Qd = a − bP and Qs = c + dP. */
export interface Market {
  a: number;
  b: number;
  c: number;
  d: number;
}

export const eqPrice = (m: Market) => (m.a - m.c) / (m.b + m.d);
export const eqQuantity = (m: Market) => m.c + (m.d * (m.a - m.c)) / (m.b + m.d);

const signedTerm = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);
export const demandText = (m: Market) => `Qd = ${m.a} − ${m.b}P`;
export const supplyText = (m: Market) => (m.c === 0 ? `Qs = ${m.d}P` : `Qs = ${m.d}P ${signedTerm(m.c)}`);

/** Reads 'Qd = 200 − 5P' and 'Qs = 3P + 40' back out of a printed prompt; null when either is missing. */
export function marketIn(text: string): Market | null {
  const d = /Qd = (\d+) − (\d+)P/.exec(text);
  const s = /Qs = (\d+)P(?: ([+−]) (\d+))?/.exec(text);
  if (!d || !s) return null;
  const tail = s[3] === undefined ? 0 : Number(s[3]) * (s[2] === '−' ? -1 : 1);
  return { a: Number(d[1]), b: Number(d[2]), c: tail, d: Number(s[1]) };
}

// ---------------------------------------------------------------- people and goods

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

export const FIRMS = [
  'Sahyadri Foods', 'Narmada Plastics', 'Kaveri Ceramics', 'Malabar Spices', 'Vindhya Paints', 'Godavari Textiles',
  'Aravalli Tiles', 'Konkan Crafts', 'Teesta Beverages', 'Nilgiri Soaps',
] as const;

export const GOODS = ['tomatoes', 'onions', 'green gram', 'jaggery', 'groundnut oil', 'bananas', 'potatoes', 'turmeric'] as const;

export const person = (rng: Rng) => rng.pick(PEOPLE);
export const firm = (rng: Rng) => rng.pick(FIRMS);
export const good = (rng: Rng) => rng.pick(GOODS);

// ---------------------------------------------------------------- word-option questions from a bank

export interface Wrong {
  text: string;
  mistake: string;
  why: string;
  key?: true;
}

export const w = (text: string, mistake: string, why: string, key?: true): Wrong => (key ? { text, mistake, why, key } : { text, mistake, why });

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
  (who: string) => `${who} is preparing revision notes on markets and prices.`,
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
      const errors: CommonError<string>[] = item.wrong.map((x) => err(x.text, x.mistake, x.why, x.key));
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
      const wrongTexts = new Set(item.wrong.map((x) => x.text));
      return q.options.every((o) => o.id === q.answer || wrongTexts.has(o.text));
    },
  };
}
