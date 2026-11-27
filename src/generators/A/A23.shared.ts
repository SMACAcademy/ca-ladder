/**
 * Shared pieces for the A23 redemption templates: companies, preference share and fresh issue terms,
 * A23's own convention sentences, ledger names, readers that pull figures back out of a prompt for
 * `verify`, and the small bodies (count answers, true/false, multiple choice, long, set parts) that
 * the accounts body module does not hold.
 *
 * Basis throughout: the company is in the prescribed class under Section 133, so the premium on
 * redemption comes out of profits and never out of the Securities Premium Account.
 */
import type { CommonError, Difficulty, EntryLine, EntryQuestion, LongQuestion, McqQuestion, NumericQuestion, Question, QuestionKind, Table, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { formatRupees } from '@/engine/math/money';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { entryBody, err, numericBody, rupees, sumOf, type Body } from '../shared/accountsBody';

export { entryOk, err, line, near, rupees, rupeesIn, sumOf } from '../shared/accountsBody';

export const TOPIC = 'A23';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const S133 =
  'The company is in the prescribed class whose financial statements comply with the Accounting Standards under Section 133 of the Companies Act, 2013, and the preference shares were issued after that Act came into force, so the premium on redemption is provided out of profits, not out of the Securities Premium Account.';
export const PROCEEDS = 'Proceeds of a fresh issue means the amount credited to share capital; any securities premium received is not counted.';
export const CRR_ORDER = 'The transfer to Capital Redemption Reserve is made from General Reserve first, then from the Profit and Loss Account.';
export const PREMIUM_PL = 'The premium on redemption is written off against the Profit and Loss Account.';
export const MIXED = 'Where a company has both fully paid and partly paid preference shares, only the fully paid shares are redeemed and the partly paid shares are left as they are.';
export const ROUND_UP = 'Part shares cannot be issued, so a part share is rounded up to the next whole share.';
export const BY_BANK = 'All money is received and paid through the bank.';
export const WHOLE = 'Amounts are in whole rupees.';
export const NO_APPLICATION = 'The whole amount is received with the issue, so no application account is used.';
export const PROFITS_OK = 'The company has enough divisible profits for any transfer needed.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const COUNT_ANSWER = 'Give the answer as a whole number of shares.';
export const SCHEDULE_III = 'The extract follows Schedule III, Division I, to the Companies Act, 2013.';

// ---------------------------------------------------------------- ledger names

export const AC = {
  bank: 'Bank A/c',
  pref: 'Redeemable Preference Share Capital A/c',
  holders: 'Preference Shareholders A/c',
  redPrem: 'Premium on Redemption of Preference Shares A/c',
  crr: 'Capital Redemption Reserve A/c',
  equity: 'Equity Share Capital A/c',
  secPrem: 'Securities Premium A/c',
  genRes: 'General Reserve A/c',
  pl: 'Profit and Loss A/c',
  capRes: 'Capital Reserve A/c',
  invest: 'Investments A/c',
  arrears: 'Calls in Arrears A/c',
  forfeit: 'Share Forfeiture A/c',
  finalCall: 'Preference Share Final Call A/c',
  debentures: 'Debentures A/c',
} as const;

// ---------------------------------------------------------------- companies and terms

const COMPANIES = [
  'Tapti Glassworks Ltd.',
  'Sundarban Marine Foods Ltd.',
  'Chilika Salt Works Ltd.',
  'Hampi Granite Ltd.',
  'Periyar Rubber Ltd.',
  'Kosi Jute Mills Ltd.',
  'Palghat Coir Ltd.',
  'Shivalik Ceramics Ltd.',
  'Mahanadi Alloys Ltd.',
  'Godavari Sugar Ltd.',
  'Nallamala Minerals Ltd.',
  'Rann Chemicals Ltd.',
] as const;

export const pickCompany = (rng: Rng): string => rng.pick(COMPANIES);

/** Calendar year in which the financial year of the question starts (1 April). */
export const pickYear = (rng: Rng): number => rng.int(2022, 2025);
export const yearEnd = (y: number) => `31 March ${y + 1}`;

export interface Pref {
  /** Shares redeemed. */
  n: number;
  face: number;
  /** Premium on redemption, per cent of face value. */
  pct: number;
  /** Dividend rate, per cent. */
  rate: number;
}

export const nominalOf = (p: Pref) => p.n * p.face;
export const premiumOf = (p: Pref) => (p.n * p.face * p.pct) / 100;
export const payableOf = (p: Pref) => nominalOf(p) + premiumOf(p);

/** Draw redeemable preference shares; the nominal value is a whole number of lakhs from 2 to 12. */
export function pickPref(rng: Rng, premium: 'none' | 'some' = 'some'): Pref {
  const face = rng.pick([10, 100]);
  const n = (face === 100 ? 1000 : 10000) * rng.int(2, 12);
  return { n, face, pct: premium === 'none' ? 0 : rng.pick([5, 10]), rate: rng.pick([8, 9, 10, 12]) };
}

export const prefWords = (p: Pref) => `${grouped(p.n)} ${p.rate}% redeemable preference shares of ${rupees(p.face)} each, fully paid`;
export const atWords = (p: Pref) => (p.pct > 0 ? `at a premium of ${p.pct}%` : 'at par');

export interface Fresh {
  n: number;
  face: number;
  /** Securities premium per share. */
  premium: number;
}

export const freshCapital = (f: Fresh) => f.n * f.face;
export const freshCash = (f: Fresh) => f.n * (f.face + f.premium);
export const freshWords = (f: Fresh) => `${grouped(f.n)} equity shares of ${rupees(f.face)} each ${f.premium > 0 ? `at a premium of ${rupees(f.premium)} per share` : 'at par'}`;

/** A fresh issue whose capital is `tenths`/10 of the nominal redeemed; the amount divides by either face value. */
export function pickFresh(rng: Rng, p: Pref, tenths: number, premium: 'none' | 'some' = 'some'): Fresh {
  const face = rng.pick([10, 100]);
  const n = (nominalOf(p) * tenths) / 10 / face;
  const per = premium === 'none' ? 0 : face === 10 ? rng.pick([1, 2, 3, 5]) : rng.pick([10, 20, 25]);
  return { n, face, premium: per };
}

// ---------------------------------------------------------------- numbers and tables

/** A per-share amount, with paise only when it has them: ₹ 110 or ₹ 10.50. */
export const perShare = (n: number) => (Number.isInteger(n) ? rupees(n) : formatRupees(n, { paise: true }));
/** A count with Indian grouping: 1,20,000. */
export const grouped = (n: number) => rupees(n).replace('₹ ', '');
export const shares = (n: number) => `${grouped(n)} ${n === 1 ? 'share' : 'shares'}`;

/** Read an amount or a count back from a cell such as '₹ 1,20,000', '1,200' or '10%'. */
export function readAmount(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

export const factsTable = (rows: [string, string][]) => table(['Detail', 'Figure'], rows, 'Details');

/** The value cell of the first row whose label starts with `label`, read as a number. */
export function factOf(tb: Table | undefined, label: string): number {
  return readAmount(tb?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1]);
}

/** The details table of a question, read by label. */
export const details = (q: Pick<Question, 'prompt'>) => (label: string) => factOf(q.prompt.tables?.[0], label);

/** Common rows for the shares being redeemed, and the reader that gets them back. */
export const prefRows = (p: Pref): [string, string][] => [
  ['Preference shares redeemed', grouped(p.n)],
  ['Face value per preference share', rupees(p.face)],
  ['Premium on redemption', `${p.pct}%`],
];

export function readPref(f: (label: string) => number): { nominal: number; premium: number } {
  const nominal = f('Preference shares redeemed') * f('Face value per preference share');
  return { nominal, premium: (nominal / 100) * f('Premium on redemption') };
}

// ---------------------------------------------------------------- numeric bodies

/** A numeric body counted in shares; null when the errors cannot be tidied. */
export function countBody(p: Parameters<typeof numericBody>[0]): Body<NumericQuestion> | null {
  const body = numericBody(p);
  return body === null ? null : { ...body, unit: 'count', display: shares(body.answer) };
}

// ---------------------------------------------------------------- entries

export const dr = (account: string, amount: number): EntryLine => ({ account, side: 'dr', amount });
export const cr = (account: string, amount: number): EntryLine => ({ account, side: 'cr', amount });
/** Drop zero lines (an amount that does not arise in this seed). */
export const compact = (lines: EntryLine[]) => lines.filter((l) => l.amount !== 0);

/** The transfer to Capital Redemption Reserve: General Reserve first, then Profit and Loss. */
export function crrLines(crr: number, genRes: number): EntryLine[] {
  const fromGen = Math.min(crr, genRes);
  return compact([dr(AC.genRes, fromGen), dr(AC.pl, crr - fromGen), cr(AC.crr, crr)]);
}

export interface Part {
  text: string;
  conventions: string[];
  explanation: string;
  answer: EntryLine[];
  narration: string;
  distractors: string[];
  errors: CommonError<EntryLine[]>[];
  marks: number;
}

/** Build the entry items of a set; null when any part cannot be built. */
export function buildParts(rng: Rng, setId: string, version: number, seed: number, conceptId: string, difficulty: Difficulty, parts: Part[]): EntryQuestion[] | null {
  const out: EntryQuestion[] = [];
  for (const [i, { text, marks, ...p }] of parts.entries()) {
    const body = entryBody(rng, { ...p, prompt: rich(text), hints: [], working: [] });
    if (body === null) return null;
    out.push({ id: `gen:${setId}:${version}:${seed}#${i + 1}`, templateId: setId, topicId: TOPIC, conceptId, kind: 'entry', difficulty, marks, ...body });
  }
  return out;
}

// ---------------------------------------------------------------- multiple choice

/** An mcq body from the correct text and a pool of named mistakes; null when fewer than three wrong texts remain. */
export function mcqBody(rng: Rng, p: Omit<Body<McqQuestion>, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] }): Body<McqQuestion> | null {
  const distinct = new Set(p.errors.map((e) => e.value).filter((v) => v !== p.correct));
  if (distinct.size < 3 || !p.errors.some((e) => e.key === true && e.value !== p.correct)) return null;
  const { correct, errors, ...rest } = p;
  return { ...rest, ...mcqFromErrors(rng, correct, errors) };
}

export const answerText = (q: Pick<McqQuestion, 'options' | 'answer'>) => q.options.find((o) => o.id === q.answer)?.text ?? '';

// ---------------------------------------------------------------- true/false

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

export const item = (statement: string, answer: boolean, reason: string, mistake: string, why: string): TfItem => ({ statement, answer, reason, mistake, why });

/**
 * A true/false template drawing one item per seed. `judge` is an independent rule list that decides the
 * verdict from the prompt alone; verify fails when it disagrees or cannot decide.
 */
export function tfTemplate(p: {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  items: ((company: string) => TfItem)[];
  hints: string[];
  conventions?: string[];
  judge: [RegExp, boolean][];
}): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2),
    generate(rng) {
      const it = rng.pick(p.items)(pickCompany(rng));
      return {
        prompt: { text: `${TF_ASK}\n\n${it.statement}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: it.reason }],
        explanation: `${it.answer ? 'True' : 'False'}. ${it.reason}`,
        answer: it.answer,
        reason: it.reason,
        errors: [err(!it.answer, it.mistake, it.why, true)],
      };
    },
    verify(q) {
      const rule = p.judge.find(([re]) => re.test(q.prompt.text));
      return rule !== undefined && rule[1] === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- long answers

export function longTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; prompts: ((co: string) => string)[]; steps: string[]; checks: RegExp[]; hints: string[]; working: string; explanation: string }): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng) {
      return {
        prompt: rich(rng.pick(p.prompts)(pickCompany(rng))),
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
