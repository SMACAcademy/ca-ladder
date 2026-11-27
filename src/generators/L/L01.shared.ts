/**
 * Shared pieces for the L01 Indian regulatory framework templates: the framework convention, the six
 * bodies and what each does, names, token filling, and the bank-driven multiple-choice and true/false
 * builders.
 *
 * A bank entry is written with tokens such as `{co}` or `{p}`; each seed fills them with names. The
 * answer or verdict is kept in a separate key table, so `verify` reads the statement back, finds the
 * one entry it matches and checks the shown answer against that key rather than against the generator.
 */
import type { CommonError, Difficulty, QuestionKind } from '@/content/types';
import type { Rng } from '../rng';
import { err, TF_ASK, type Body, sumOf, bankBuilders } from './law.shared';

export const TOPIC = 'L01';

export { err, TF_ASK, type Body, sumOf };
export { fill, readBack, mcqBody, optionText, mcqOk, type McqScenario, type TfEntry } from './law.shared';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

/** Every L01 question names its frame first, as the Act-based topics name their Act. */
export const FRAME = 'Answer on the Indian regulatory framework as it stands now.';

// ---------------------------------------------------------------- the six bodies

export type BodyId = 'mof' | 'mca' | 'sebi' | 'rbi' | 'ibbi' | 'mlj';

export const BODY_IDS: readonly BodyId[] = ['mof', 'mca', 'sebi', 'rbi', 'ibbi', 'mlj'];

export const BODY: Record<BodyId, string> = {
  mof: 'Ministry of Finance',
  mca: 'Ministry of Corporate Affairs',
  sebi: 'Securities and Exchange Board of India (SEBI)',
  rbi: 'Reserve Bank of India (RBI)',
  ibbi: 'Insolvency and Bankruptcy Board of India (IBBI)',
  mlj: 'Ministry of Law and Justice',
};

/** What each body does, in one clause, for the `why` of a wrong option. */
export const ROLE: Record<BodyId, string> = {
  mof: 'the Ministry of Finance runs the Union’s finances: the Budget, taxes, public spending, disinvestment and policy for the financial sector',
  mca: 'the Ministry of Corporate Affairs administers the Companies Act, 2013, the LLP Act, 2008 and the Insolvency and Bankruptcy Code, 2016, and registers companies and LLPs through the Registrars of Companies',
  sebi: 'SEBI regulates the securities market: stock exchanges, intermediaries such as brokers and mutual funds, public issues, and trading in listed securities',
  rbi: 'the RBI is the central bank: it issues bank notes, conducts monetary policy, regulates banks and non-banking financial companies, and manages foreign exchange',
  ibbi: 'the IBBI regulates insolvency professionals, their agencies and information utilities, and frames regulations for the processes under the Insolvency and Bankruptcy Code, 2016',
  mlj: 'the Ministry of Law and Justice drafts central legislation, advises the other ministries on law, conducts the Central Government’s cases and looks after the administration of justice',
};

/** A wrong option naming another body; its `why` says what that body does instead. */
export function bodyErr(id: BodyId, mistake: string, key?: true): CommonError<string> {
  return err(BODY[id], mistake, `Not this body: ${ROLE[id]}.`, key);
}

// ---------------------------------------------------------------- names

export const PEOPLE = [
  'Ritu Sharma',
  'Anil Mehta',
  'Farhan Qureshi',
  'Lakshmi Iyer',
  'Gurpreet Singh',
  'Meenakshi Rao',
  'Arjun Nair',
  'Sneha Kulkarni',
  'Vikram Joshi',
  'Zoya Khan',
  'Harish Patel',
  'Deepa Menon',
  'Kunal Bose',
  'Nirmala Das',
] as const;

export const FIRMS = [
  'Nilgiri',
  'Kaveri',
  'Sahyadri',
  'Ganga',
  'Deccan',
  'Malabar',
  'Thar',
  'Konkan',
  'Vindhya',
  'Aravalli',
  'Narmada',
  'Godavari',
  'Chilika',
  'Shivalik',
] as const;

/** Two different picks from a list. */
export function pickTwo<T>(rng: Rng, xs: readonly T[]): [T, T] {
  const [a, b] = rng.shuffle(xs);
  if (a === undefined || b === undefined) throw new Error('pickTwo needs two items');
  return [a, b];
}

/** Default token values: a business name stem (`co`) and two people (`p`, `q`). */
export function pickVars(rng: Rng): Record<string, string> {
  const [p, q] = pickTwo(rng, PEOPLE);
  return { co: rng.pick(FIRMS), p, q };
}

// ---------------------------------------------------------------- bank-driven multiple choice and true/false

/** Bank-driven templates from law.shared's `bankBuilders`, with this topic's frame and names. */
export const { bankMcq, bankTf } = bankBuilders({ topic: TOPIC, frame: FRAME, pickVars });

// ---------------------------------------------------------------- ordering

export const ROMAN = ['(i)', '(ii)', '(iii)', '(iv)', '(v)', '(vi)'] as const;

/** The labels of `shown` (items in prompt order) listed in the order of `sequence`. */
export function sequenceText(shown: readonly string[], sequence: readonly string[]): string {
  return sequence.map((s) => ROMAN[shown.indexOf(s)] ?? '?').join(', ');
}

/** The labelled list of a prompt, read back: label text in prompt order. */
export function readLabelled(text: string): string[] {
  return [...text.matchAll(/^\((?:i|ii|iii|iv|v|vi)\) (.+)$/gm)].map((m) => m[1] ?? '');
}
