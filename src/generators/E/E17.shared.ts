/**
 * Shared pieces for the E17 demand for money templates: template metadata, option formats, the
 * convention sentences, people and settings, and a builder for word-option questions drawn from a
 * bank of items. The generic MCQ builders and readers come from the shared objective-paper module.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, count, err, textMcq, withRetries, type McqBody, type OptionFormat } from '../shared/objective';

export { answerText, count, err, numericMcq, readNumber, RUPEES, withRetries, type McqBody, type OptionFormat } from '../shared/objective';

export const TOPIC = 'E17';

/** Static fields of an E17 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- formats

/** A plain figure to two decimals, such as a velocity, Cambridge k or price index. */
export const FIGURE: OptionFormat = {
  dp: 2,
  text: (n) => roundTo(n, 2).toFixed(2),
  roundingNote: 'Figures in the options are rounded to two decimal places.',
};

/** A price in rupees and paise, such as ₹ 12.50. */
export const PRICE: OptionFormat = {
  dp: 2,
  text: (n) => `₹ ${roundTo(n, 2).toFixed(2)}`,
  roundingNote: 'Prices in the options are rounded to two decimal places.',
};

/** An amount in ₹ crore with Indian grouping, such as ₹ 12,450 crore. */
export const CRORE: OptionFormat = {
  dp: 0,
  text: (n) => `₹ ${count(roundTo(n, 0))} crore`,
  roundingNote: 'Amounts in the options are rounded to the nearest whole ₹ crore.',
};

/** '₹ 12,450 crore' */
export const crore = (n: number) => CRORE.text(n);

// ---------------------------------------------------------------- conventions

export const FISHER_RULE = 'Equation of exchange: MV = PT.';
export const FISHER_EXPANDED_RULE = 'Equation of exchange with bank deposits: MV + M′V′ = PT, where M′ is credit money and V′ its velocity.';
export const CAMBRIDGE_RULE = 'Cambridge cash balance equation: Md = kPY, where PY is nominal income and k the share of it held as money.';
export const SQUARE_ROOT_RULE =
  'Square root rule: C = √(2bY ÷ r), where C is the cost-minimising amount of each cash withdrawal (the withdrawals being equal, this is also the average withdrawal), b the broker’s fee for each transfer, Y the income for the period and r the interest rate for the same period, as a decimal.';
export const ILLUSTRATIVE = 'The figures are for the question only, not those of any real economy.';

// ---------------------------------------------------------------- people and settings

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

/** Imaginary economies for numeric questions, so no figure is read as India’s. */
export const ECONOMIES = [
  'Avantika', 'Suvarna Desh', 'Kalinga Pradesh', 'Saptagiri', 'Nilambur Republic', 'Indravati', 'Tamraparni',
  'Vidarbha Union', 'Charumati', 'Sonbhadra',
] as const;

export const person = (rng: Rng) => rng.pick(PEOPLE);
export const economy = (rng: Rng) => rng.pick(ECONOMIES);

// ---------------------------------------------------------------- reading a printed table

/** The value in the row of the prompt's tables whose first cell is `label`. */
export function given(q: McqQuestion, label: string): number {
  for (const t of q.prompt.tables ?? []) {
    const row = t.rows.find((r) => r[0] === label);
    if (row) {
      const m = /\d[\d,]*(\.\d+)?/.exec(row[1] ?? '');
      return m ? Number(m[0].replace(/,/g, '')) : NaN;
    }
  }
  return NaN;
}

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
  (who: string) => `${who} is making revision notes on why people hold cash.`,
  (who: string) => `${who} wants to check one point before a test.`,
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
export function bankTemplate(name: string, conceptId: string, difficulty: Difficulty, bank: BankItem[], version = 1): Template<McqQuestion> {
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
        conventions: [],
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
