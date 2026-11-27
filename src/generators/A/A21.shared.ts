/**
 * Shared pieces for the A21 debenture templates: companies, the terms of an issue (issue and redemption
 * each at par, a premium or a discount, as a percentage of face value), convention sentences, ledger
 * names, readers that pull figures back out of a prompt for `verify`, and the allotment entry under the
 * six terms of issue and redemption. Whole-rupee bodies come from the shared Accounts module.
 */
import type { Difficulty, EntryLine, LongQuestion, QuestionKind, Table, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, line, readAmount, sumOf } from '../shared/accountsBody';

export const TOPIC = 'A21';

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const FY_END = 'The financial year ends on 31 March.';
export const BY_BANK = 'All money is received and paid through the bank.';
export const FULL_ON_APPLICATION = 'The whole issue price is payable on application, and the application money has been received.';
export const SUBSCRIBED = 'The issue was fully subscribed and every debenture applied for was allotted.';
export const DISCOUNT_RULE = 'A discount on issue is debited to the Discount on Issue of Debentures Account.';
export const LOSS_RULE = 'A premium payable on redemption is provided for on allotment: debit the Loss on Issue of Debentures Account and credit the Premium on Redemption of Debentures Account.';
export const COMBINED_RULE = 'The discount on issue and the premium payable on redemption are both debited to the Loss on Issue of Debentures Account.';
export const ON_FACE = 'Interest is worked on the face value of the debentures at the coupon rate.';
/** The rate of tax deducted at source is a given of each question, not a figure to remember. */
export const TDS_PCT = 10;
export const TDS_RULE = `Tax is deducted at source at ${TDS_PCT}% of the interest, the rate given for this question.`;
export const GROSS_RULE = 'The full interest is credited to the Debenture Holders Account when it falls due, and the tax is deducted when it is paid.';
export const METHOD_ONE = 'No entry is made for the collateral debentures; the fact is only noted under the loan.';
export const METHOD_TWO = 'The company records collateral debentures through a Debentures Suspense Account.';

// ---------------------------------------------------------------- ledger names

export const AC = {
  bank: 'Bank A/c',
  app: 'Debenture Application A/c',
  allot: 'Debenture Allotment A/c',
  premium: 'Securities Premium A/c',
  discount: 'Discount on Issue of Debentures A/c',
  loss: 'Loss on Issue of Debentures A/c',
  redeem: 'Premium on Redemption of Debentures A/c',
  suspense: 'Debentures Suspense A/c',
  interest: 'Debenture Interest A/c',
  holders: 'Debenture Holders A/c',
  tds: 'TDS Payable A/c',
  pl: 'Profit and Loss A/c',
  capital: 'Equity Share Capital A/c',
  capRes: 'Capital Reserve A/c',
  genRes: 'General Reserve A/c',
  loan: 'Bank Loan A/c',
} as const;

/** The ledger account of a class of debentures: '9% Debentures A/c'. */
export const debenturesAc = (rate: number) => `${rate}% Debentures A/c`;

// ---------------------------------------------------------------- names and numbers

const COMPANIES = [
  'Godavari Sugar Ltd.',
  'Tapti Chemicals Ltd.',
  'Shivalik Hotels Ltd.',
  'Mahanadi Power Ltd.',
  'Nilgiri Textiles Ltd.',
  'Sahyadri Cements Ltd.',
  'Kaveri Polymers Ltd.',
  'Deccan Pharma Ltd.',
  'Vindhya Steel Ltd.',
  'Konark Paper Mills Ltd.',
  'Aravali Motors Ltd.',
  'Thar Solar Power Ltd.',
] as const;

const VENDORS = ['Sangam Machine Tools', 'Poorna Engineering Works', 'Indus Builders', 'Saraswati Plastics', 'Amrit Dairy Farms', 'Lakshmi Traders'] as const;
const ASSETS = ['Machinery A/c', 'Land and Building A/c', 'Plant A/c', 'Furniture A/c'] as const;

export const pickCompany = (rng: Rng): string => rng.pick(COMPANIES);
export const pickVendor = (rng: Rng): string => rng.pick(VENDORS);
export const pickAsset = (rng: Rng): string => rng.pick(ASSETS);
export const pickYear = (rng: Rng): number => rng.int(2023, 2026);
export const pickRate = (rng: Rng): number => rng.pick([8, 9, 10, 11, 12, 13, 14]);
export const pickFace = (rng: Rng): number => rng.pick([100, 100, 100, 500, 1000]);

export const rupees = (n: number) => formatRupees(n);
/** A count with Indian grouping: 1,20,000. */
export const grouped = (n: number) => formatRupees(n).replace('₹ ', '');
export const debentures = (n: number) => `${grouped(n)} ${n === 1 ? 'debenture' : 'debentures'}`;

/** A number of debentures of a believable size for the face value: the base lot × `multiple` × a draw. */
export function pickCount(rng: Rng, face: number, multiple = 1, top = 40): number {
  const lot = face === 100 ? 1000 : face === 500 ? 200 : 100;
  return lot * multiple * rng.int(2, Math.max(3, top));
}

// ---------------------------------------------------------------- issue and redemption terms

export type PriceKind = 'par' | 'premium' | 'discount';
export interface Price {
  kind: PriceKind;
  /** Percentage of face value; 0 at par. */
  pct: number;
}

const PCTS = [2, 4, 5, 6, 8, 10];

export const PAR: Price = { kind: 'par', pct: 0 };
export const atPremium = (rng: Rng, top = 10): Price => ({ kind: 'premium', pct: rng.pick(PCTS.filter((x) => x <= top)) });
export const atDiscount = (rng: Rng, top = 10): Price => ({ kind: 'discount', pct: rng.pick(PCTS.filter((x) => x <= top)) });

/** Rupees per debenture above (+) or below (-) face value. */
export const delta = (face: number, p: Price) => ((p.kind === 'premium' ? 1 : p.kind === 'discount' ? -1 : 0) * face * p.pct) / 100;
export const priceOf = (face: number, p: Price) => face + delta(face, p);
/** Rupees per debenture of the premium or discount, always positive (0 at par). */
export const gap = (face: number, p: Price) => Math.abs(delta(face, p));

export const priceCell = (p: Price) => (p.kind === 'par' ? 'At par' : `At a ${p.kind} of ${p.pct}%`);
export function readPrice(cell: string | undefined): Price | null {
  if (cell === undefined) return null;
  if (cell === 'At par') return PAR;
  const m = /^At a (premium|discount) of (\d+)%$/.exec(cell);
  return m ? { kind: m[1] as PriceKind, pct: Number(m[2]) } : null;
}

export interface Issue {
  n: number;
  face: number;
  rate: number;
  issue: Price;
  redeem: Price;
}

const L = { n: 'Debentures', face: 'Face value of each debenture', rate: 'Coupon rate a year', issue: 'Issued', redeem: 'Redeemable' } as const;

export const factRows = (i: Issue): [string, string][] => [
  [L.n, grouped(i.n)],
  [L.face, rupees(i.face)],
  [L.rate, `${i.rate}%`],
  [L.issue, priceCell(i.issue)],
  [L.redeem, priceCell(i.redeem)],
];

/** A facts table of label and value rows. */
export const factsTable = (rows: [string, string][]) => table(['Detail', 'Figure'], rows, 'Details');
export const factOf = (tb: Table | undefined, label: string) => readAmount(tb?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1]);
export const factText = (tb: Table | undefined, label: string) => tb?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1];

/** Read an issue back from its details table. */
export function readIssue(tb: Table | undefined): Issue | null {
  const issue = readPrice(factText(tb, L.issue));
  const redeem = readPrice(factText(tb, L.redeem));
  const n = factOf(tb, L.n);
  const face = factOf(tb, L.face);
  const rate = factOf(tb, L.rate);
  if (issue === null || redeem === null || ![n, face, rate].every(Number.isFinite)) return null;
  return { n, face, rate, issue, redeem };
}

export const compact = (lines: EntryLine[]) => lines.filter((l) => l.amount !== 0);
export const dr = (account: string, amount: number) => line(account, 'dr', amount);
export const cr = (account: string, amount: number) => line(account, 'cr', amount);

/**
 * The entry on allotment when the whole price came with the application: the application money, any
 * discount and any redemption premium on the debit side; face value, any issue premium and any
 * redemption premium on the credit side. A redemption discount is not recorded at issue.
 */
export function allotLines(i: Issue): EntryLine[] {
  const { n, face, rate, issue, redeem } = i;
  const rp = redeem.kind === 'premium' ? gap(face, redeem) : 0;
  return compact([
    dr(AC.app, n * priceOf(face, issue)),
    dr(AC.discount, issue.kind === 'discount' ? n * gap(face, issue) : 0),
    dr(AC.loss, n * rp),
    cr(debenturesAc(rate), n * face),
    cr(AC.premium, issue.kind === 'premium' ? n * gap(face, issue) : 0),
    cr(AC.redeem, n * rp),
  ]);
}

// ---------------------------------------------------------------- true/false

type Static = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';

export interface TfItem {
  statement: (co: string) => string;
  answer: boolean;
  reason: string;
  /** The misconception behind the wrong verdict. */
  mistake: string;
  why: string;
}

export const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/** A true/false template drawing one item per seed; `judge` decides the verdict from the prompt alone. */
export function tfTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; items: TfItem[]; hints: string[]; judge: (prompt: string) => boolean | undefined }): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2),
    generate(rng): Omit<TfQuestion, Static> {
      const item = rng.pick(p.items);
      return {
        prompt: { text: `${TF_ASK}\n\n${item.statement(pickCompany(rng))}` },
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
      return p.judge(q.prompt.text) === q.answer && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

/** A judge from [pattern, verdict] rules: the first pattern that matches decides. */
export function byRules(rules: [RegExp, boolean][]): (t: string) => boolean | undefined {
  return (t) => rules.find(([re]) => re.test(t))?.[1];
}

// ---------------------------------------------------------------- long answers

export function longTemplate(p: { id: string; conceptId: string; difficulty: Difficulty; prompts: ((co: string) => string)[]; steps: string[]; checks: RegExp[]; hints: string[]; working: string; explanation: string }): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng): Omit<LongQuestion, Static> {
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
