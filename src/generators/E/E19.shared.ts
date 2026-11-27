/**
 * Shared pieces for the E19 templates (trade theories and trade policy instruments): template
 * metadata, the countries and goods of the cost tables, convention sentences and readers for
 * `verify`. The theory banks use the recognition builders of E01 through `own`, which gives a built
 * template its E19 id; the option builders come from the shared objective-paper module.
 */
import type { Difficulty, McqQuestion, Question } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { count, readNumber, type OptionFormat } from '../shared/objective';

export { answerText, count, err, figureMcq, numericMcq, readNumber, rupeesIn, shows, textMcq, withRetries, type FigureFormat, type McqBody } from '../shared/objective';

export const TOPIC = 'E19';

/** Static fields of an E19 multiple-choice template: one mark, four options. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** A template made by a recognition builder of E01, under its E19 id. */
export function own<Q extends Question>(t: Template<Q>): Template<Q> {
  return { ...t, id: t.id.replace(/^E01\./, `${TOPIC}.`), topicId: TOPIC };
}

// ---------------------------------------------------------------- conventions

export const TWO_COUNTRIES = 'There are two countries and two goods, labour is the only cost, labour does not move between the countries and there is no transport cost.';
export const OC_MEANS = 'The opportunity cost of 1 unit of a good is the amount of the other good given up to make it.';
export const TWO_DP = 'Give the answer correct to two decimal places.';
export const RATES_TWO_DP = 'Rates of exchange are shown correct to two decimal places.';
export const DUTY_BASE = 'Ad valorem duty is charged on the stated value of the goods; no other charge applies.';
export const WORLD_PRICE_FIXED = 'The world price does not change, and at the world price the country can import as much as it wants. The domestic price equals the world price plus the tariff.';

// ---------------------------------------------------------------- countries and goods

export const COUNTRIES: readonly [string, string][] = [
  ['Country A', 'Country B'],
  ['Country P', 'Country Q'],
  ['Country M', 'Country N'],
  ['Country R', 'Country S'],
];

export const GOODS: readonly [string, string][] = [
  ['cloth', 'wheat'],
  ['steel', 'rice'],
  ['cement', 'tea'],
  ['shoes', 'sugar'],
  ['paper', 'coffee'],
  ['bicycles', 'cotton'],
];

/** Two countries and two goods, drawn together for one question. */
export function scene(rng: Rng) {
  const [a, b] = rng.pick(COUNTRIES);
  const [g1, g2] = rng.shuffle([...rng.pick(GOODS)]) as [string, string];
  return { a, b, g1, g2 };
}

/** The sentence of an option that says which country exports what. */
export const exportsLine = (x: string, gx: string, y: string, gy: string) => `${x} exports ${gx} and ${y} exports ${gy}`;

export const rupees = (n: number) => formatRupees(n);

export const hoursFormat: OptionFormat = {
  dp: 0,
  text: (n) => `${count(n)} labour hours`,
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};

export const unitsFormat: OptionFormat = {
  dp: 0,
  text: (n) => `${count(n)} units`,
  roundingNote: 'Figures in the options are rounded to the nearest whole number.',
};

// ---------------------------------------------------------------- readers for verify

/** The two-country table of a question: the country names, the goods and the four figures. */
export function costTable(q: McqQuestion) {
  const t = q.prompt.tables?.[0];
  const [r1, r2] = t?.rows ?? [];
  const [, g1, g2] = t?.head ?? [];
  if (r1 === undefined || r2 === undefined || g1 === undefined || g2 === undefined) return null;
  const [a, a1, a2] = r1;
  const [b, b1, b2] = r2;
  if (a === undefined || b === undefined) return null;
  return { a, b, g1, g2, a1: readNumber(a1), a2: readNumber(a2), b1: readNumber(b1), b2: readNumber(b2) };
}
