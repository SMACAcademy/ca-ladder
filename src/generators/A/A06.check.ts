/**
 * A06 verify side. Reads an error back from its printed text into two sets of ledger postings: what
 * should have been posted and what was posted (debits positive, credits negative, postings that are
 * right in both left out). The rectification is the difference between the two, account by account;
 * any amount by which that difference does not balance is the Suspense Account. This never looks at
 * the hand-written rectifications of A06.errors.ts.
 */
import type { EntryLine } from '@/content/types';

export type Postings = Record<string, number>;

export interface ReadError {
  correct: Postings;
  recorded: Postings;
  /** Classification read from the wording; null where it is not tested. */
  type: 'omission' | 'commission' | 'principle' | 'compensating' | null;
}

const SUSPENSE = 'Suspense A/c';
const PLA = 'Profit and Loss Adjustment A/c';
const SALES = 'Sales A/c';
const PURCHASES = 'Purchases A/c';

/** Profit and loss items: their balances are closed to the Profit and Loss Account at the year end. */
const NOMINAL = ['Sales', 'Purchases', 'Sales Returns', 'Purchases Returns', 'Repairs', 'Wages', 'Rent', 'Salaries', 'Advertisement', 'Discount Allowed', 'Discount Received'].map((n) => `${n} A/c`);

const num = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
const acc = (name: string | undefined) => `${name ?? ''} A/c`;
const R = '₹ ([\\d,]+)';

type Reader = [RegExp, (m: RegExpExecArray) => ReadError | null];

const read = (correct: Postings, recorded: Postings, type: ReadError['type']): ReadError => ({ correct, recorded, type });

/** The normal side of the ledger account a subsidiary book's total is posted to: +1 debit, -1 credit. */
const BOOK_SIDE: Record<string, [string, 1 | -1]> = {
  sales: [SALES, -1],
  purchases: [PURCHASES, 1],
  'sales returns': ['Sales Returns A/c', 1],
  'purchases returns': ['Purchases Returns A/c', -1],
};

const ASSET_OF: Record<string, string> = { Furniture: 'Furniture A/c', 'Office equipment': 'Office Equipment A/c', 'A machine': 'Machinery A/c' };
const HEADS = '(Rent|Salaries|Wages|Advertisement)';

const READERS: Reader[] = [
  [new RegExp(`^Goods sold on credit to (.+?) for ${R} were not recorded in the books at all\\.$`), (m) => read({ [acc(m[1])]: num(m[2]), [SALES]: -num(m[2]) }, {}, 'omission')],
  [new RegExp(`^Goods bought on credit from (.+?) for ${R} were not recorded in the books at all\\.$`), (m) => read({ [PURCHASES]: num(m[2]), [acc(m[1])]: -num(m[2]) }, {}, 'omission')],
  [new RegExp(`^Cash of ${R} received from (.+?) was credited to the account of (.+)\\.$`), (m) => (m[2] === m[3] ? null : read({ [acc(m[2])]: -num(m[1]) }, { [acc(m[3])]: -num(m[1]) }, 'commission'))],
  [new RegExp(`^Goods sold on credit to (.+?) for ${R} were correctly entered in the sales book but debited to the account of (.+)\\.$`), (m) => (m[1] === m[3] ? null : read({ [acc(m[1])]: num(m[2]) }, { [acc(m[3])]: num(m[2]) }, 'commission'))],
  [new RegExp(`^Goods sold on credit to (.+?) for ${R} were entered in the purchases book\\.$`), (m) => read({ [acc(m[1])]: num(m[2]), [SALES]: -num(m[2]) }, { [PURCHASES]: num(m[2]), [acc(m[1])]: -num(m[2]) }, null)],
  [new RegExp(`^Goods bought on credit from (.+?) for ${R} were entered in the sales book\\.$`), (m) => read({ [PURCHASES]: num(m[2]), [acc(m[1])]: -num(m[2]) }, { [acc(m[1])]: num(m[2]), [SALES]: -num(m[2]) }, null)],
  [new RegExp(`^Goods sold on credit to (.+?) for ${R} were entered in the sales book as ${R}\\.$`), (m) => read({ [acc(m[1])]: num(m[2]), [SALES]: -num(m[2]) }, { [acc(m[1])]: num(m[3]), [SALES]: -num(m[3]) }, 'commission')],
  [new RegExp(`^Goods bought on credit from (.+?) for ${R} were entered in the purchases book as ${R}\\.$`), (m) => read({ [PURCHASES]: num(m[2]), [acc(m[1])]: -num(m[2]) }, { [PURCHASES]: num(m[3]), [acc(m[1])]: -num(m[3]) }, 'commission')],
  [new RegExp(`^(Furniture|Office equipment|A machine) bought on credit from (.+?) for ${R} was entered in the purchases book\\.$`), (m) => read({ [ASSET_OF[m[1] ?? ''] ?? '?']: num(m[3]) }, { [PURCHASES]: num(m[3]) }, 'principle')],
  [
    new RegExp(`^${R} spent in cash on repairs to the (machinery|shop building) was debited to (Machinery|Buildings) A/c\\.$`),
    (m) => ((m[2] === 'machinery') !== (m[3] === 'Machinery') ? null : read({ 'Repairs A/c': num(m[1]) }, { [acc(m[3])]: num(m[1]) }, 'principle')),
  ],
  [new RegExp(`^Wages of ${R} paid for installing a new machine were debited to Wages A/c\\.$`), (m) => read({ 'Machinery A/c': num(m[1]) }, { 'Wages A/c': num(m[1]) }, 'principle')],
  [new RegExp(`^Rent of ${R} for the house of (.+?), the proprietor, was paid from the business cash and debited to Rent A/c\\.$`), (m) => read({ 'Drawings A/c': num(m[1]) }, { 'Rent A/c': num(m[1]) }, 'principle')],
  [new RegExp(`^Old furniture sold for cash at its book value of ${R} was credited to Sales A/c\\.$`), (m) => read({ 'Furniture A/c': -num(m[1]) }, { [SALES]: -num(m[1]) }, 'principle')],
  [
    new RegExp(`^The purchases book was undercast by ${R} and the sales book was also undercast by ${R}\\.$`),
    (m) => (num(m[1]) !== num(m[2]) ? null : read({ [PURCHASES]: num(m[1]), [SALES]: -num(m[2]) }, {}, 'compensating')),
  ],
  [
    new RegExp(`^The (sales|purchases|sales returns|purchases returns) book was (undercast|overcast) by ${R}\\.$`),
    (m) => {
      const [account, side] = BOOK_SIDE[m[1] ?? ''] ?? ['?', 1];
      // Undercast: too little was posted on the normal side; overcast: too much.
      return read({ [account]: side * num(m[3]) * (m[2] === 'undercast' ? 1 : -1) }, {}, 'commission');
    },
  ],
  [new RegExp(`^Goods sold on credit to (.+?) for ${R} were correctly entered in the sales book but not posted to the account of (.+)\\.$`), (m) => (m[1] !== m[3] ? null : read({ [acc(m[1])]: num(m[2]) }, {}, 'omission'))],
  [new RegExp(`^Goods bought on credit from (.+?) for ${R} were correctly entered in the purchases book but not posted to the account of (.+)\\.$`), (m) => (m[1] !== m[3] ? null : read({ [acc(m[1])]: -num(m[2]) }, {}, 'omission'))],
  [
    new RegExp(`^Cash of ${R} received from (.+?) was posted to the debit of the account of (.+)\\.$`),
    (m) => (m[2] === m[3] ? read({ [acc(m[2])]: -num(m[1]) }, { [acc(m[2])]: num(m[1]) }, 'commission') : read({ [acc(m[2])]: -num(m[1]) }, { [acc(m[3])]: num(m[1]) }, null)),
  ],
  [new RegExp(`^Cash of ${R} paid to (.+?) was posted to the credit of the account of (.+)\\.$`), (m) => (m[2] !== m[3] ? null : read({ [acc(m[2])]: num(m[1]) }, { [acc(m[2])]: -num(m[1]) }, 'commission'))],
  [
    new RegExp(`^Goods sold on credit to (.+?) for ${R} were correctly entered in the sales book but posted to the account of (.+?) as ${R}\\.$`),
    (m) => (m[1] !== m[3] ? null : read({ [acc(m[1])]: num(m[2]) }, { [acc(m[1])]: num(m[4]) }, 'commission')),
  ],
  [
    new RegExp(`^Goods bought on credit from (.+?) for ${R} were correctly entered in the purchases book but posted to the account of (.+?) as ${R}\\.$`),
    (m) => (m[1] !== m[3] ? null : read({ [acc(m[1])]: -num(m[2]) }, { [acc(m[1])]: -num(m[4]) }, 'commission')),
  ],
  [new RegExp(`^${HEADS} of ${R} paid in cash (?:was|were) posted to ${HEADS} A/c as ${R}\\.$`), (m) => (m[1] !== m[3] ? null : read({ [acc(m[1])]: num(m[2]) }, { [acc(m[1])]: num(m[4]) }, 'commission'))],
  [new RegExp(`^Discount of ${R} allowed to (.+?) was correctly entered in the cash book but not posted to the account of (.+)\\.$`), (m) => (m[2] !== m[3] ? null : read({ [acc(m[2])]: -num(m[1]) }, {}, 'omission'))],
  [new RegExp(`^${HEADS} of ${R} paid in cash (?:was|were) posted twice to ${HEADS} A/c\\.$`), (m) => (m[1] !== m[3] ? null : read({}, { [acc(m[1])]: num(m[2]) }, 'commission'))],
  [new RegExp(`^${HEADS} of ${R} paid in cash (?:was|were) correctly entered in the cash book but not posted to ${HEADS} A/c\\.$`), (m) => (m[1] !== m[3] ? null : read({ [acc(m[1])]: num(m[2]) }, {}, 'omission'))],
  [new RegExp(`^${R} spent in cash on repairs to the machinery was posted to the debit of Machinery A/c as ${R}\\.$`), (m) => read({ 'Repairs A/c': num(m[1]) }, { 'Machinery A/c': num(m[2]) }, null)],
  [new RegExp(`^Goods sold on credit to (.+?) for ${R} were correctly entered in the sales book but posted to the credit of the account of (.+)\\.$`), (m) => (m[1] === m[3] ? null : read({ [acc(m[1])]: num(m[2]) }, { [acc(m[3])]: -num(m[2]) }, null))],
  [new RegExp(`^Discount of ${R} allowed to (.+?) was credited to Discount Received A/c; the account of (.+) was posted correctly\\.$`), (m) => (m[2] !== m[3] ? null : read({ 'Discount Allowed A/c': num(m[1]) }, { 'Discount Received A/c': -num(m[1]) }, null))],
  [
    new RegExp(`^A credit purchase of ${R} from (.+?) was posted to the credit of Sales A/c instead of the debit of Purchases A/c; the account of (.+) was posted correctly\\.$`),
    (m) => (m[2] !== m[3] ? null : read({ [PURCHASES]: num(m[1]) }, { [SALES]: -num(m[1]) }, null)),
  ],
  [
    new RegExp(`^Goods of ${R} returned to (.+?) were posted to the debit of Sales Returns A/c instead of the credit of Purchases Returns A/c; the account of (.+) was posted correctly\\.$`),
    (m) => (m[2] !== m[3] ? null : read({ 'Purchases Returns A/c': -num(m[1]) }, { 'Sales Returns A/c': num(m[1]) }, null)),
  ],
];

/** Read one printed error; null unless exactly one reading fits and every amount is a positive whole rupee. */
export function readError(text: string): ReadError | null {
  const found: ReadError[] = [];
  for (const [re, f] of READERS) {
    const m = re.exec(text);
    if (m === null) continue;
    const r = f(m);
    if (r !== null) found.push(r);
  }
  if (found.length !== 1) return null;
  const r = found[0] as ReadError;
  const values = [...Object.values(r.correct), ...Object.values(r.recorded)];
  if (values.some((v) => !Number.isInteger(v) || v === 0)) return null;
  if (Object.keys(r.correct).some((k) => k.includes('?'))) return null;
  return r;
}

/** What should have been posted less what was posted, account by account, zeros dropped. */
export function difference(e: ReadError): Map<string, number> {
  const d = new Map<string, number>();
  for (const [k, v] of Object.entries(e.correct)) d.set(k, (d.get(k) ?? 0) + v);
  for (const [k, v] of Object.entries(e.recorded)) d.set(k, (d.get(k) ?? 0) - v);
  for (const [k, v] of [...d]) if (v === 0) d.delete(k);
  return d;
}

/** Net of every account's difference: negative when the debit total of the trial balance came out too high. */
export function trialBalanceGap(e: ReadError): number {
  return [...difference(e).values()].reduce((a, b) => a + b, 0);
}

/**
 * The rectifying entry: each account's difference, with Suspense A/c taking whatever does not balance.
 * In the next year, nominal accounts are already closed, so their differences go to the Profit and Loss
 * Adjustment Account instead.
 */
export function rectifyFrom(e: ReadError, stage: 'same-year' | 'next-year'): EntryLine[] {
  const d = new Map<string, number>();
  for (const [k, v] of difference(e)) {
    const account = stage === 'next-year' && NOMINAL.includes(k) ? PLA : k;
    d.set(account, (d.get(account) ?? 0) + v);
  }
  const gap = [...d.values()].reduce((a, b) => a + b, 0);
  if (gap !== 0) d.set(SUSPENSE, (d.get(SUSPENSE) ?? 0) - gap);
  return [...d.entries()].filter(([, v]) => v !== 0).map(([account, v]) => ({ account, side: v > 0 ? ('dr' as const) : ('cr' as const), amount: Math.abs(v) }));
}

/** Change in the net profit from rectifying the error: a missing credit to an income or expense raises it. */
export function profitChange(e: ReadError): number {
  let change = 0;
  for (const [k, v] of difference(e)) if (NOMINAL.includes(k)) change -= v;
  return change;
}

/** Accounts other than Suspense A/c that the rectification touches. */
export const accountsTouched = (e: ReadError) => [...difference(e).keys()];
