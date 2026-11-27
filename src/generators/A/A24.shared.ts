/**
 * Shared pieces for the A24 redemption of debentures templates: companies and classes of company, the
 * rule 18(7) figures read through fact(), convention sentences, ledger names and the readers that
 * pull figures back out of a prompt for `verify`.
 *
 * Every question states the class. A listed company is always shown on a public issue and an unlisted
 * NBFC or housing finance company always on a private placement, the cases on which the current rule
 * and the taught treatment agree.
 */
import { fact, factEntry } from '@/content/facts';
import type { CommonError, Difficulty, NumericQuestion, QuestionKind, Table, TfQuestion } from '@/content/types';
import { table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, readAmount, rupees } from '../shared/accountsBody';

export { entryBody, entryOk, err, formatBody, formatOk, line, near, numericBody, readAmount, roundToUnit, rupees, sumOf } from '../shared/accountsBody';

export const TOPIC = 'A24';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

export const AC = {
  bank: 'Bank A/c',
  pl: 'Profit and Loss A/c',
  drr: 'Debenture Redemption Reserve A/c',
  dri: 'Debenture Redemption Reserve Investment A/c',
  intDri: 'Interest on Debenture Redemption Reserve Investment A/c',
  holders: 'Debentureholders A/c',
  premium: 'Premium on Redemption of Debentures A/c',
  gr: 'General Reserve A/c',
  capital: 'Equity Share Capital A/c',
  sp: 'Securities Premium A/c',
  capRes: 'Capital Redemption Reserve A/c',
} as const;
export const debAc = (rate: number) => `${rate}% Debentures A/c`;

// ---------------------------------------------------------------- classes of company

export interface Cls {
  words: string;
  drr: boolean;
  invest: boolean;
  /** Names that fit a financial class; a class without names takes any company. */
  names?: readonly string[];
}

const BANKS = ['Konkan Bank Ltd.', 'Malwa Bank Ltd.'] as const;
const NBFCS = ['Narmada Finance Ltd.', 'Vindhya Capital Ltd.'] as const;
const HFCS = ['Sahyadri Home Finance Ltd.', 'Aravalli Housing Finance Ltd.'] as const;

export const AIFI: Cls = { words: 'An All India Financial Institution regulated by the RBI', drr: false, invest: false, names: ['Deccan Development Finance Institution', 'Konkan Export Finance Institution'] };
export const BANK: Cls = { words: 'A banking company', drr: false, invest: false, names: BANKS };
export const LISTED_NBFC: Cls = { words: 'A listed NBFC registered with the RBI; these debentures were a public issue', drr: false, invest: true, names: NBFCS };
export const LISTED_HFC: Cls = { words: 'A listed housing finance company registered with the National Housing Bank; these debentures were a public issue', drr: false, invest: true, names: HFCS };
export const LISTED_OTHER: Cls = { words: 'A listed company, not a bank, NBFC, housing finance company or AIFI; these debentures were a public issue', drr: false, invest: true };
export const UNLISTED_NBFC: Cls = { words: 'An unlisted NBFC registered with the RBI; these debentures were privately placed', drr: false, invest: false, names: NBFCS };
export const UNLISTED_HFC: Cls = { words: 'An unlisted housing finance company registered with the National Housing Bank; these debentures were privately placed', drr: false, invest: false, names: HFCS };
export const UNLISTED_OTHER: Cls = { words: 'An unlisted company, not a bank, NBFC, housing finance company or AIFI', drr: true, invest: true };

export const EXEMPT_ALL = [AIFI, BANK, UNLISTED_NBFC, UNLISTED_HFC];
export const LISTED = [LISTED_NBFC, LISTED_HFC, LISTED_OTHER];

/** The class decided again from its printed words, by a route that does not read the Cls flags. */
export function ruleFor(words: string | undefined): { drr: boolean; invest: boolean } | null {
  if (words === undefined) return null;
  if (/^An unlisted company, not a bank/.test(words)) return { drr: true, invest: true };
  if (/^A listed .*public issue$/.test(words)) return { drr: false, invest: true };
  if (/All India Financial|banking company|^An unlisted (NBFC|housing).*privately placed$/.test(words)) return { drr: false, invest: false };
  return null;
}

// ---------------------------------------------------------------- rule figures and conventions

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function isoWords(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
export const onDate = (y: number) => `${y}-04-01`;
export const drrPct = (y: number) => fact('drrAdequacyPct', onDate(y));
export const investPct = (y: number) => fact('drrInvestmentPct', onDate(y));
export const ruleFrom = (y: number) => isoWords(factEntry('drrAdequacyPct', onDate(y)).from);

/** The two rule figures with the date they took effect. */
export const RULE = (y: number) =>
  `Where rule 18(7) of the Companies (Share Capital and Debentures) Rules, 2014 applies to the class of company, the Debenture Redemption Reserve is ${drrPct(y)}% of the debentures outstanding and the sum invested or deposited is ${investPct(y)}% of the debentures maturing during the year ending on the next 31 March; both figures are those of the rule as substituted on ${ruleFrom(y)}.`;
export const FY_END = 'The financial year ends on 31 March.';
export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const NIL_OK = 'Enter 0 if the class of company needs none.';
export const PREMIUM_PL = 'No provision was made earlier for the premium on redemption; it is charged to the Profit and Loss Account on redemption.';
export const AT_BOOK = 'The investment is realised at its book value.';
export const INT_PL = 'Interest on the investment is received in cash, is not reinvested and is taken to the Profit and Loss Account.';
export const DRR_TO_GR = 'After redemption the reserve on the debentures redeemed is transferred to General Reserve.';
export const TOPPED_UP = 'Any shortfall in the reserve is made good from the Profit and Loss Account before redemption.';
export const SIMPLE_MONTHS = 'Debenture interest is simple interest worked by complete months.';

// ---------------------------------------------------------------- scenes

const COMPANIES = [
  'Godavari Cables Ltd.',
  'Palghat Rubber Ltd.',
  'Mandovi Shipping Ltd.',
  'Satpura Minerals Ltd.',
  'Tungabhadra Sugars Ltd.',
  'Chenab Woollens Ltd.',
  'Nagarjuna Glass Ltd.',
  'Sundarban Foods Ltd.',
  'Kosi Ceramics Ltd.',
  'Shivalik Bearings Ltd.',
] as const;
export const pickCompany = (rng: Rng): string => rng.pick(COMPANIES);
/** A name that fits the class: a bank is not called a cable maker. */
export const pickFor = (rng: Rng, c: Cls): string => rng.pick(c.names ?? COMPANIES);
/** Calendar year in which the financial year of the question starts (1 April). */
export const pickYear = (rng: Rng): number => rng.int(2023, 2026);
export const FACE = 100;
/** A number of debentures of ₹ 100 that makes a whole number of lakhs of rupees. */
export const pickCount = (rng: Rng): number => 1000 * rng.step(2, 40, 2);
export const pickRate = (rng: Rng): number => rng.pick([8, 9, 12, 13]);
export const pickPremium = (rng: Rng): number => rng.pick([2, 3, 5, 6, 10]);
export const count = (n: number) => rupees(n).replace('₹ ', '');
export const debWords = (n: number, rate: number) => `${count(n)} ${rate}% debentures of ${rupees(FACE)} each`;
export const pct = (n: number) => `${n}%`;

export const detailsTable = (rows: [string, string][]): Table => table(['Detail', 'Figure'], rows, 'Details');
export const cell = (q: { prompt: { tables?: Table[] } }, label: string) => q.prompt.tables?.[0]?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1];
export const amt = (q: { prompt: { tables?: Table[] } }, label: string) => readAmount(cell(q, label));
/** The financial year a question's rule figures belong to, read from its details table. */
export const yearIn = (q: { prompt: { tables?: Table[] } }) => Number(cell(q, 'Financial year starts')?.slice(-4));
export const yearRow = (y: number): [string, string] => ['Financial year starts', `1 April ${y}`];

// ---------------------------------------------------------------- bodies not in whole rupees

type Static = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';

/** A numeric body of a count or a ratio; null unless a key mistake survives and three mistakes remain. */
export function otherNumericBody(p: Omit<NumericQuestion, Static | 'tolerance'>): Omit<NumericQuestion, Static> | null {
  const seen = new Set<number>([p.answer]);
  const errors: CommonError<number>[] = [];
  for (const e of p.errors) {
    if (seen.has(e.value) || !(e.value > 0)) continue;
    seen.add(e.value);
    errors.push(e);
  }
  if (errors.length < 3 || !errors.some((e) => e.key === true)) return null;
  return { ...p, tolerance: 0, errors };
}

// ---------------------------------------------------------------- true/false

export interface TfItem {
  statement: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
}
export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/** A true/false template; `rules` decide the verdict again from the prompt alone. */
export function tfTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; items: ((company: string) => TfItem)[]; hints: string[]; rules: [RegExp, boolean][] }): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2),
    generate(rng) {
      const item = rng.pick(p.items)(pickCompany(rng));
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement}` },
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: item.reason }],
        explanation: `${item.answer ? 'True' : 'False'}. ${item.reason}`,
        answer: item.answer,
        reason: item.reason,
        errors: [err(!item.answer, item.mistake, item.why, true)],
      };
    },
    verify(q) {
      const hit = p.rules.find(([re]) => re.test(q.prompt.text));
      return hit !== undefined && hit[1] === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}
