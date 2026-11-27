/**
 * Shared pieces for the A07 bank reconciliation templates: firms and parties, dates, conventions,
 * rupee formatting, error tidying and the bodies of numeric and multiple-choice questions.
 */
import type { CommonError, Difficulty, NumericQuestion, QuestionKind } from '@/content/types';
import { formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Rng } from '../rng';

export const TOPIC = 'A07';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type Body<Q> = Omit<Q, StaticKeys>;

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Difficulty, marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- conventions

export const WHOLE = 'Amounts are in whole rupees.';
export const WHOLE_ANSWER = 'Give the answer in whole rupees.';
export const NOT_ADJUSTED = 'The cash book has not yet been adjusted for any of the items listed.';

// ---------------------------------------------------------------- firms and parties

export interface Firm {
  /** 'Meera & Co.' */
  name: string;
  /** 'Kochi' */
  city: string;
}

const FIRMS: Firm[] = [
  { name: 'Meera & Co.', city: 'Kochi' },
  { name: 'Arjun Traders', city: 'Surat' },
  { name: 'Kaveri Agencies', city: 'Madurai' },
  { name: 'Sahil Electricals', city: 'Ludhiana' },
  { name: 'Tara Book House', city: 'Kolkata' },
  { name: 'Vikram Paints', city: 'Jaipur' },
  { name: 'Nandini Footwear', city: 'Mysuru' },
  { name: 'Imran Crockery House', city: 'Lucknow' },
  { name: 'Gurpreet Auto Spares', city: 'Amritsar' },
  { name: 'Lakshmi Silk Emporium', city: 'Kanchipuram' },
  { name: 'Rohan Sports Corner', city: 'Pune' },
  { name: 'Fatima Dry Fruits', city: 'Hyderabad' },
  { name: 'Anil Plywood Centre', city: 'Indore' },
  { name: 'Priya Toy World', city: 'Thrissur' },
  { name: 'Deepak Steel Traders', city: 'Raipur' },
  { name: 'Sunita Kitchenware', city: 'Nagpur' },
];

/** Customers who pay the firm. */
const CUSTOMERS = [
  'Ravi Stores',
  'Kiran Enterprises',
  'Joshi Brothers',
  'Asha Retail',
  'Mohan & Sons',
  'Neha Fashions',
  'Bhatt Distributors',
  'Selvam Agencies',
  'Pooja Mart',
  'Dutta Brothers',
] as const;

/** Suppliers the firm pays. */
const SUPPLIERS = [
  'Gill Traders',
  'Rao & Co.',
  'Kapoor Mills',
  'Naidu Suppliers',
  'Verma Wholesale',
  'Sen Industries',
  'Patel Packaging',
  'Iyer Brothers',
  'Khan Textiles',
  'Reddy Agencies',
] as const;

export const pickFirm = (rng: Rng): Firm => rng.pick(FIRMS);
export const pickCustomer = (rng: Rng): string => rng.pick(CUSTOMERS);
export const pickSupplier = (rng: Rng): string => rng.pick(SUPPLIERS);
/** The customer named in a printed text, if any. */
export const customerIn = (text: string): string | undefined => CUSTOMERS.find((c) => text.includes(c));

/** A financial year starting 1 April, 2022 to 2025; statements are drawn up on 31 March of the next calendar year. */
export const pickYear = (rng: Rng) => rng.int(2022, 2025);
export const statementDate = (y: number) => `31 March ${y + 1}`;

// ---------------------------------------------------------------- numbers

export const rupees = (n: number) => formatRupees(n);
export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export const sumOf = (xs: Iterable<number>) => [...xs].reduce((a, b) => a + b, 0);

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export function rupeesIn(s: string): number[] {
  return [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
}

/** 'favourable balance of ₹ 4,500' or 'overdraft of ₹ 4,500' for a signed balance (overdraft negative). */
export const balanceText = (v: number) => (v >= 0 ? `favourable balance of ${rupees(v)}` : `overdraft of ${rupees(-v)}`);
/** The same with its article: 'a favourable balance of ₹ 4,500' or 'an overdraft of ₹ 4,500'. */
export const aBalanceText = (v: number) => `${v >= 0 ? 'a' : 'an'} ${balanceText(v)}`;
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- errors

export function err<V>(value: V, mistake: string, why: string, key?: true): CommonError<V> {
  return key ? { value, mistake, why, key } : { value, mistake, why };
}

/**
 * Tidy numeric errors: round each value to whole rupees, drop any that equal the answer or are not
 * positive, keep the first of equal values (a key mistake wins). Null when the key mistake is lost or
 * fewer than three remain, so the seed is rejected.
 */
export function tidyErrors(answer: number, errors: CommonError<number>[]): CommonError<number>[] | null {
  const out: CommonError<number>[] = [];
  for (const e of errors) {
    const value = roundTo(e.value, 0);
    if (!Number.isFinite(value) || near(value, answer) || value <= 0) continue;
    const at = out.findIndex((x) => near(x.value, value));
    const tidy = { ...e, value };
    if (at === -1) out.push(tidy);
    else if (e.key === true && out[at]?.key !== true) out[at] = tidy;
  }
  if (!out.some((e) => e.key === true) || out.length < 3) return null;
  return out;
}

/** Assemble a numeric body in whole rupees with a zero tolerance; null when the errors cannot be tidied. */
export function numericBody(p: {
  prompt: NumericQuestion['prompt'];
  conventions: string[];
  hints: string[];
  working: NumericQuestion['working'];
  explanation: string;
  answer: number;
  errors: CommonError<number>[];
}): Body<NumericQuestion> | null {
  if (!isWhole(p.answer) || p.answer <= 0) return null;
  const answer = Math.round(p.answer);
  const errors = tidyErrors(answer, p.errors);
  if (errors === null) return null;
  return {
    prompt: p.prompt,
    conventions: p.conventions,
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    unit: 'rupees',
    answer,
    tolerance: 0,
    display: rupees(answer),
    errors,
  };
}
