/**
 * Shared pieces for the E21 exchange-rate templates: template metadata, option formats, the convention
 * sentences, the currencies and places of the scenarios, and a builder for word-option questions drawn
 * from a bank of items. Every rate in this topic is question data, printed as such, never a claim about
 * the market today. The generic MCQ builders and readers come from the shared objective-paper module.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, count, err, textMcq, withRetries, type McqBody, type OptionFormat } from '../shared/objective';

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
  rupeesIn,
  textMcq,
  withRetries,
  PERCENT,
  RUPEES,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'E21';

/** Static fields of an E21 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- formats

/** Up to two decimals with no trailing zeros: 80, 80.5, 1.25. */
export const trim = (n: number) => String(Number(n.toFixed(6)));

/** A rate in rupees, always with two decimals when it is not whole: '₹ 80', '₹ 80.50'. */
export const rate = (n: number) => `₹ ${Number.isInteger(n) ? String(n) : n.toFixed(2)}`;

/** A plain ratio to `dp` places. */
export function ratioFormat(dp: number): OptionFormat {
  return {
    dp,
    text: (n) => n.toFixed(dp),
    roundingNote: `Figures in the options are rounded to ${dp === 2 ? 'two' : 'three'} decimal places.`,
  };
}

/** An amount of a foreign currency to two decimals, such as '$ 1.25' or '€ 3.40'. */
export function foreignFormat(symbol: string): OptionFormat {
  return {
    dp: 2,
    text: (n) => `${symbol} ${n.toFixed(2)}`,
    roundingNote: 'Amounts in the options are rounded to two decimal places.',
  };
}

/** A rate in rupees per dollar, as an option. */
export const PER_DOLLAR: OptionFormat = {
  dp: 0,
  text: (n) => `₹ ${n} per dollar`,
  roundingNote: 'Rates in the options are rounded to the nearest rupee.',
};

/** A dollar amount with Indian grouping, for a prompt. */
export const dollars = (n: number) => `$ ${count(n)}`;

// ---------------------------------------------------------------- conventions

export const GIVEN = 'Every rate and price here is given data for this exercise, not a current market figure.';
export const CETERIS = 'Other things remain equal apart from the change stated.';
export const HOME = 'India is the home country, so the rupee is the domestic currency.';
export const PERCENT_RULE = 'The percentage change in a currency’s value is the change in its own price in the other currency ÷ its old price.';
export const ROUND_2 = 'Percentages are rounded to two decimal places.';
export const REAL_RULE = 'Real exchange rate = nominal exchange rate × domestic price level ÷ foreign price level.';
export const NOMINAL_FORM = 'The nominal rate is stated as units of foreign currency per one unit of domestic currency.';

// ---------------------------------------------------------------- people and places

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

export const FIRMS = [
  'Sahyadri Foods', 'Narmada Plastics', 'Kaveri Ceramics', 'Malabar Spices', 'Vindhya Paints', 'Godavari Textiles',
  'Aravalli Tiles', 'Konkan Crafts', 'Teesta Beverages', 'Nilgiri Soaps',
] as const;

export const person = (rng: Rng) => rng.pick(PEOPLE);
export const firm = (rng: Rng) => rng.pick(FIRMS);

export interface Currency {
  name: string;
  symbol: string;
}

export const DOLLAR: Currency = { name: 'dollar', symbol: '$' };
export const EURO: Currency = { name: 'euro', symbol: '€' };
export const POUND: Currency = { name: 'pound', symbol: '£' };
export const FOREIGN = [DOLLAR, EURO, POUND] as const;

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
  (who: string) => `${who} is revising for the economics paper.`,
  (who: string) => `In a class quiz, ${who} is asked this.`,
  (who: string) => `${who} is writing revision notes.`,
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
 * `verify` finds the item from the marker in the prompt and checks the answer and every wrong option
 * against the bank, not against the generator's choices.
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
