/**
 * A06 error catalogue, generate side. Each scenario prints one error in the books of a trader and gives,
 * by hand, the entry that rectifies it in the same year after the trial balance (a Suspense Account
 * holding any difference), the classification of the error and the named slips behind wrong entries.
 * The verify side (A06.check.ts) reads the printed error back and rebuilds the rectification
 * independently, by netting what should have been posted against what was posted.
 */
import type { CommonError, EntryLine } from '@/content/types';
import type { Rng } from '../rng';
import { CUSTOMERS, SUPPLIERS, err, line, reversed, rupees } from './A06.shared';

// ---------------------------------------------------------------- accounts

export const AC = {
  sales: 'Sales A/c',
  purchases: 'Purchases A/c',
  salesReturns: 'Sales Returns A/c',
  purchasesReturns: 'Purchases Returns A/c',
  suspense: 'Suspense A/c',
  pla: 'Profit and Loss Adjustment A/c',
  cash: 'Cash A/c',
  capital: 'Capital A/c',
  drawings: 'Drawings A/c',
  furniture: 'Furniture A/c',
  machinery: 'Machinery A/c',
  buildings: 'Buildings A/c',
  officeEquipment: 'Office Equipment A/c',
  repairs: 'Repairs A/c',
  wages: 'Wages A/c',
  rent: 'Rent A/c',
  salaries: 'Salaries A/c',
  advertisement: 'Advertisement A/c',
  discountAllowed: 'Discount Allowed A/c',
  discountReceived: 'Discount Received A/c',
  debtors: 'Sundry Debtors A/c',
  creditors: 'Sundry Creditors A/c',
} as const;

/** Accounts of incomes, expenses, gains and losses: closed to the Profit and Loss Account each year. */
export const NOMINAL_ACCOUNTS: ReadonlySet<string> = new Set<string>([
  AC.sales,
  AC.purchases,
  AC.salesReturns,
  AC.purchasesReturns,
  AC.repairs,
  AC.wages,
  AC.rent,
  AC.salaries,
  AC.advertisement,
  AC.discountAllowed,
  AC.discountReceived,
]);

export const personal = (name: string) => `${name} A/c`;

// ---------------------------------------------------------------- scenarios

export type ErrorType = 'omission' | 'commission' | 'principle' | 'compensating';
export type Group = 'two-sided' | 'principle' | 'book-amount' | 'wrong-book' | 'compensating' | 'casting' | 'posting' | 'mixed';

export const TYPE_NAME: Record<ErrorType, string> = {
  omission: 'Error of omission',
  commission: 'Error of commission',
  principle: 'Error of principle',
  compensating: 'Compensating error',
};

export interface BuiltError {
  key: string;
  group: Group;
  /** Null where the classification is not clear-cut enough to test. */
  type: ErrorType | null;
  text: string;
  /** The main amount of the error. */
  amount: number;
  /** The rectifying entry in the same year, after the trial balance. */
  rectify: EntryLine[];
  /** Wrong rectifying entries, each the result of a named slip; one is the key. */
  slips: CommonError<EntryLine[]>[];
}

/** Names already used in one question, so two errors never share a party. */
export interface Ctx {
  used: Set<string>;
  owner: string;
}

interface Scenario {
  key: string;
  group: Group;
  build(rng: Rng, ctx: Ctx): BuiltError | null;
}

const amountOf = (rng: Rng) => rng.step(1200, 36000, 100);

function nameFrom(rng: Rng, list: readonly string[], ctx: Ctx): string | null {
  const free = list.filter((n) => !ctx.used.has(n));
  if (free.length === 0) return null;
  const n = rng.pick(free);
  ctx.used.add(n);
  return n;
}

/** A wrong figure for `a`: two neighbouring digits swapped, or a slip of a few hundred or thousand rupees. */
export function wrongFigure(rng: Rng, a: number): number | null {
  if (rng.bool()) {
    const d = String(a).split('');
    const spots = d.map((_, i) => i).filter((i) => i < d.length - 1 && d[i] !== d[i + 1] && !(i === 0 && d[1] === '0'));
    if (spots.length === 0) return null;
    const i = rng.pick(spots);
    [d[i], d[i + 1]] = [d[i + 1] as string, d[i] as string];
    const b = Number(d.join(''));
    return b === a ? null : b;
  }
  // A slip of at most a quarter of the amount, in hundreds.
  const most = Math.max(100, Math.min(5000, Math.floor(a / 400) * 100));
  const b = a + (rng.bool() ? 1 : -1) * rng.step(100, most, 100);
  return b > 0 && b !== a ? b : null;
}

const REVERSED = 'Corrected in the wrong direction.';

/** A rectification and its reverse as the key slip, plus further slips. */
function withReverse(rect: EntryLine[], why: string, others: CommonError<EntryLine[]>[] = [], reverseIsKey = true): CommonError<EntryLine[]>[] {
  return [err(reversed(rect), REVERSED, why, reverseIsKey ? true : undefined), ...others];
}

const SUSPENSE_NOT_NEEDED = 'Equal debits and credits were posted, so the trial balance is not affected and nothing is held in the Suspense Account.';

const EXPENSE_HEADS = [
  { head: 'Rent', acc: AC.rent, verb: 'was' },
  { head: 'Salaries', acc: AC.salaries, verb: 'were' },
  { head: 'Wages', acc: AC.wages, verb: 'were' },
  { head: 'Advertisement', acc: AC.advertisement, verb: 'was' },
] as const;

const ASSETS = [
  { text: 'Furniture', acc: AC.furniture },
  { text: 'Office equipment', acc: AC.officeEquipment },
  { text: 'A machine', acc: AC.machinery },
] as const;

const BOOKS = [
  { book: 'sales', acc: AC.sales, debit: false, party: AC.debtors },
  { book: 'purchases', acc: AC.purchases, debit: true, party: AC.creditors },
  { book: 'sales returns', acc: AC.salesReturns, debit: true, party: AC.debtors },
  { book: 'purchases returns', acc: AC.purchasesReturns, debit: false, party: AC.creditors },
] as const;

export const SCENARIOS: Scenario[] = [
  // ------------------------------------------------ two-sided errors between personal, real and trading accounts
  {
    key: 'omit-sale',
    group: 'two-sided',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null) return null;
      const a = amountOf(rng);
      const rect = [line(personal(x), 'dr', a), line(AC.sales, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'omission',
        text: `Goods sold on credit to ${x} for ${rupees(a)} were not recorded in the books at all.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, 'The customer owes the amount, so the customer is debited and Sales A/c is credited.', [
          err([line(personal(x), 'dr', a), line(AC.suspense, 'cr', a)], 'Used the Suspense Account.', 'A transaction left out altogether does not upset the trial balance, so nothing is held in the Suspense Account.'),
        ]),
      };
    },
  },
  {
    key: 'omit-purchase',
    group: 'two-sided',
    build(rng, ctx) {
      const y = nameFrom(rng, SUPPLIERS, ctx);
      if (y === null) return null;
      const a = amountOf(rng);
      const rect = [line(AC.purchases, 'dr', a), line(personal(y), 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'omission',
        text: `Goods bought on credit from ${y} for ${rupees(a)} were not recorded in the books at all.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, 'The purchase is debited to Purchases A/c and the supplier, who is owed the amount, is credited.', [
          err([line(AC.suspense, 'dr', a), line(personal(y), 'cr', a)], 'Used the Suspense Account.', 'A transaction left out altogether does not upset the trial balance, so nothing is held in the Suspense Account.'),
        ]),
      };
    },
  },
  {
    key: 'receipt-wrong-person',
    group: 'two-sided',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      const z = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null || z === null) return null;
      const a = amountOf(rng);
      const rect = [line(personal(z), 'dr', a), line(personal(x), 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `Cash of ${rupees(a)} received from ${x} was credited to the account of ${z}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `The account of ${z} was credited by mistake, so it is debited; ${x}, who paid, is credited.`, [
          err([line(AC.cash, 'dr', a), line(personal(x), 'cr', a)], 'Recorded the receipt again.', 'The cash book is right; only the credit went to the wrong account.'),
        ]),
      };
    },
  },
  {
    key: 'sale-wrong-person',
    group: 'two-sided',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      const z = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null || z === null) return null;
      const a = amountOf(rng);
      const rect = [line(personal(x), 'dr', a), line(personal(z), 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `Goods sold on credit to ${x} for ${rupees(a)} were correctly entered in the sales book but debited to the account of ${z}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `${x} bought the goods and is debited; the account of ${z}, debited by mistake, is credited.`, [
          err([line(personal(x), 'dr', a), line(AC.sales, 'cr', a)], 'Recorded the sale again.', 'Sales A/c already includes the sale through the total of the sales book.'),
        ]),
      };
    },
  },
  // ------------------------------------------------ a wrong figure in the book of original entry
  {
    key: 'sale-book-amount',
    group: 'book-amount',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null) return null;
      const a = amountOf(rng);
      const b = wrongFigure(rng, a);
      if (b === null) return null;
      const d = Math.abs(a - b);
      const short = a > b;
      const rect = short ? [line(personal(x), 'dr', d), line(AC.sales, 'cr', d)] : [line(AC.sales, 'dr', d), line(personal(x), 'cr', d)];
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `Goods sold on credit to ${x} for ${rupees(a)} were entered in the sales book as ${rupees(b)}.`,
        amount: a,
        rectify: rect,
        slips: [
          err(reversed(rect), REVERSED, short ? 'The sale was recorded short, so the customer is debited and Sales A/c credited with the difference.' : 'The sale was recorded too high, so Sales A/c is debited and the customer credited with the excess.', true),
          short
            ? err([line(personal(x), 'dr', a), line(AC.sales, 'cr', a)], 'Passed the full amount instead of the difference.', `The books already hold ${rupees(b)}; only the difference is missing.`)
            : err([line(AC.sales, 'dr', b), line(personal(x), 'cr', b)], 'Cancelled the whole wrong figure instead of the excess.', `Only the excess over ${rupees(a)} has to be taken out.`),
          err(short ? [line(personal(x), 'dr', d), line(AC.suspense, 'cr', d)] : [line(AC.suspense, 'dr', d), line(personal(x), 'cr', d)], 'Used the Suspense Account.', 'Both accounts carry the same wrong figure, so the trial balance still agrees.'),
        ],
      };
    },
  },
  {
    key: 'purchase-book-amount',
    group: 'book-amount',
    build(rng, ctx) {
      const y = nameFrom(rng, SUPPLIERS, ctx);
      if (y === null) return null;
      const a = amountOf(rng);
      const b = wrongFigure(rng, a);
      if (b === null) return null;
      const d = Math.abs(a - b);
      const short = a > b;
      const rect = short ? [line(AC.purchases, 'dr', d), line(personal(y), 'cr', d)] : [line(personal(y), 'dr', d), line(AC.purchases, 'cr', d)];
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `Goods bought on credit from ${y} for ${rupees(a)} were entered in the purchases book as ${rupees(b)}.`,
        amount: a,
        rectify: rect,
        slips: [
          err(reversed(rect), REVERSED, short ? 'The purchase was recorded short, so Purchases A/c is debited and the supplier credited with the difference.' : 'The purchase was recorded too high, so the supplier is debited and Purchases A/c credited with the excess.', true),
          short
            ? err([line(AC.purchases, 'dr', a), line(personal(y), 'cr', a)], 'Passed the full amount instead of the difference.', `The books already hold ${rupees(b)}; only the difference is missing.`)
            : err([line(personal(y), 'dr', b), line(AC.purchases, 'cr', b)], 'Cancelled the whole wrong figure instead of the excess.', `Only the excess over ${rupees(a)} has to be taken out.`),
          err(short ? [line(AC.purchases, 'dr', d), line(AC.suspense, 'cr', d)] : [line(AC.suspense, 'dr', d), line(AC.purchases, 'cr', d)], 'Used the Suspense Account.', 'Both accounts carry the same wrong figure, so the trial balance still agrees.'),
        ],
      };
    },
  },
  // ------------------------------------------------ a transaction entered in the wrong subsidiary book
  {
    key: 'sale-in-purchases-book',
    group: 'wrong-book',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null) return null;
      const a = amountOf(rng);
      const rect = [line(personal(x), 'dr', 2 * a), line(AC.purchases, 'cr', a), line(AC.sales, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: null,
        text: `Goods sold on credit to ${x} for ${rupees(a)} were entered in the purchases book.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(personal(x), 'dr', a), line(AC.sales, 'cr', a)], 'Recorded the sale but did not cancel the wrong purchase.', `Purchases A/c was debited and ${x} credited by mistake; both must be reversed as well, so ${x} is debited with twice the amount.`, true),
          err([line(personal(x), 'dr', a), line(AC.purchases, 'cr', a)], 'Cancelled the wrong entry but did not record the sale.', 'The sale itself must still be credited to Sales A/c and debited to the customer.'),
          err(reversed(rect), REVERSED, `${x} was credited instead of debited, so the account is debited; Purchases A/c and Sales A/c are both credited.`),
        ],
      };
    },
  },
  {
    key: 'purchase-in-sales-book',
    group: 'wrong-book',
    build(rng, ctx) {
      const y = nameFrom(rng, SUPPLIERS, ctx);
      if (y === null) return null;
      const a = amountOf(rng);
      const rect = [line(AC.purchases, 'dr', a), line(AC.sales, 'dr', a), line(personal(y), 'cr', 2 * a)];
      return {
        key: this.key,
        group: this.group,
        type: null,
        text: `Goods bought on credit from ${y} for ${rupees(a)} were entered in the sales book.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(AC.purchases, 'dr', a), line(personal(y), 'cr', a)], 'Recorded the purchase but did not cancel the wrong sale.', `Sales A/c was credited and ${y} debited by mistake; both must be reversed as well, so ${y} is credited with twice the amount.`, true),
          err([line(AC.sales, 'dr', a), line(personal(y), 'cr', a)], 'Cancelled the wrong sale but did not record the purchase.', 'The purchase itself must still be debited to Purchases A/c and credited to the supplier.'),
          err(reversed(rect), REVERSED, `${y} was debited instead of credited, so the account is credited; Purchases A/c and Sales A/c are both debited.`),
        ],
      };
    },
  },
  // ------------------------------------------------ errors of principle
  {
    key: 'asset-to-purchases',
    group: 'principle',
    build(rng, ctx) {
      const y = nameFrom(rng, SUPPLIERS, ctx);
      if (y === null) return null;
      const asset = rng.pick(ASSETS);
      const a = rng.step(8000, 90000, 500);
      const rect = [line(asset.acc, 'dr', a), line(AC.purchases, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'principle',
        text: `${asset.text} bought on credit from ${y} for ${rupees(a)} was entered in the purchases book.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(asset.acc, 'dr', a), line(personal(y), 'cr', a)], 'Credited the supplier again.', 'The supplier was rightly credited through the purchases book; only the debit is in the wrong account.', true),
          err(reversed(rect), REVERSED, `The asset bought is debited to ${asset.acc}; Purchases A/c, debited by mistake, is credited.`),
          err([line(asset.acc, 'dr', a), line(AC.suspense, 'cr', a)], 'Used the Suspense Account.', SUSPENSE_NOT_NEEDED),
        ],
      };
    },
  },
  {
    key: 'repairs-capitalised',
    group: 'principle',
    build(rng) {
      const v = rng.pick([
        { item: 'machinery', acc: AC.machinery },
        { item: 'shop building', acc: AC.buildings },
      ] as const);
      const a = rng.step(1500, 25000, 100);
      const rect = [line(AC.repairs, 'dr', a), line(v.acc, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'principle',
        text: `${rupees(a)} spent in cash on repairs to the ${v.item} was debited to ${v.acc}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `Repairs are a revenue expense, so Repairs A/c is debited; ${v.acc}, debited by mistake, is credited.`, [
          err([line(AC.repairs, 'dr', a), line(AC.cash, 'cr', a)], 'Recorded the payment again.', 'The cash book is right; only the debit went to the wrong account.'),
        ]),
      };
    },
  },
  {
    key: 'installation-to-wages',
    group: 'principle',
    build(rng) {
      const a = rng.step(1500, 20000, 100);
      const rect = [line(AC.machinery, 'dr', a), line(AC.wages, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'principle',
        text: `Wages of ${rupees(a)} paid for installing a new machine were debited to Wages A/c.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, 'Wages spent on installing a machine are part of its cost, so Machinery A/c is debited and Wages A/c credited.', [
          err([line(AC.machinery, 'dr', a), line(AC.cash, 'cr', a)], 'Recorded the payment again.', 'The cash book is right; only the debit went to the wrong account.'),
        ]),
      };
    },
  },
  {
    key: 'private-rent',
    group: 'principle',
    build(rng, ctx) {
      const a = rng.step(3000, 30000, 500);
      const rect = [line(AC.drawings, 'dr', a), line(AC.rent, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'principle',
        text: `Rent of ${rupees(a)} for the house of ${ctx.owner}, the proprietor, was paid from the business cash and debited to Rent A/c.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, 'Rent of the proprietor’s house is drawings, so Drawings A/c is debited; Rent A/c, debited by mistake, is credited.', [
          err([line(AC.drawings, 'dr', a), line(AC.cash, 'cr', a)], 'Recorded the payment again.', 'The cash book is right; only the debit went to the wrong account.'),
        ]),
      };
    },
  },
  {
    key: 'asset-sale-to-sales',
    group: 'principle',
    build(rng) {
      const a = rng.step(2000, 30000, 500);
      const rect = [line(AC.sales, 'dr', a), line(AC.furniture, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'principle',
        text: `Old furniture sold for cash at its book value of ${rupees(a)} was credited to Sales A/c.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, 'Sales A/c was credited by mistake, so it is debited; the furniture that left the business is credited.', [
          err([line(AC.cash, 'dr', a), line(AC.furniture, 'cr', a)], 'Recorded the sale of the furniture again.', 'The cash was rightly debited; only the credit went to the wrong account.'),
        ]),
      };
    },
  },
  // ------------------------------------------------ compensating errors
  {
    key: 'compensating',
    group: 'compensating',
    build(rng) {
      const a = rng.step(500, 9000, 100);
      const rect = [line(AC.purchases, 'dr', a), line(AC.sales, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'compensating',
        text: `The purchases book was undercast by ${rupees(a)} and the sales book was also undercast by ${rupees(a)}.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(AC.purchases, 'dr', a), line(AC.suspense, 'cr', a)], 'Corrected only the purchases book.', 'Both books were undercast; the two errors cancel in the trial balance and both accounts need correcting.', true),
          err([line(AC.suspense, 'dr', a), line(AC.sales, 'cr', a)], 'Corrected only the sales book.', 'Both books were undercast; the two errors cancel in the trial balance and both accounts need correcting.'),
          err(reversed(rect), REVERSED, 'An undercast purchases book posted too little to the debit of Purchases A/c, and an undercast sales book too little to the credit of Sales A/c.'),
        ],
      };
    },
  },
  // ------------------------------------------------ one-sided errors: casting of a subsidiary book
  {
    key: 'casting',
    group: 'casting',
    build(rng) {
      const b = rng.pick(BOOKS);
      const under = rng.bool();
      const a = rng.step(500, 15000, 100);
      const debitIt = b.debit === under;
      const rect = debitIt ? [line(b.acc, 'dr', a), line(AC.suspense, 'cr', a)] : [line(AC.suspense, 'dr', a), line(b.acc, 'cr', a)];
      const party = debitIt ? [line(b.acc, 'dr', a), line(b.party, 'cr', a)] : [line(b.party, 'dr', a), line(b.acc, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `The ${b.book} book was ${under ? 'undercast' : 'overcast'} by ${rupees(a)}.`,
        amount: a,
        rectify: rect,
        slips: [
          err(reversed(rect), REVERSED, `An ${under ? 'undercast' : 'overcast'} ${b.book} book posted too ${under ? 'little' : 'much'} to the ${b.debit ? 'debit' : 'credit'} of ${b.acc}, so ${b.acc} is ${debitIt ? 'debited' : 'credited'} now.`, true),
          err(party, 'Corrected the parties’ accounts as well.', 'Each party was posted correctly from the subsidiary book; only the total posted to the ledger account is wrong, so the other side is Suspense A/c.'),
        ],
      };
    },
  },
  // ------------------------------------------------ one-sided errors: postings to one account
  {
    key: 'sale-not-posted',
    group: 'posting',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null) return null;
      const a = amountOf(rng);
      const rect = [line(personal(x), 'dr', a), line(AC.suspense, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'omission',
        text: `Goods sold on credit to ${x} for ${rupees(a)} were correctly entered in the sales book but not posted to the account of ${x}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `The account of ${x} is short of a debit, so it is debited now; the other side is Suspense A/c.`, [
          err([line(personal(x), 'dr', a), line(AC.sales, 'cr', a)], 'Passed the whole sale again.', 'Sales A/c already includes the sale through the total of the sales book; only the customer’s account is short.', true),
        ], false),
      };
    },
  },
  {
    key: 'purchase-not-posted',
    group: 'posting',
    build(rng, ctx) {
      const y = nameFrom(rng, SUPPLIERS, ctx);
      if (y === null) return null;
      const a = amountOf(rng);
      const rect = [line(AC.suspense, 'dr', a), line(personal(y), 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'omission',
        text: `Goods bought on credit from ${y} for ${rupees(a)} were correctly entered in the purchases book but not posted to the account of ${y}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `The account of ${y} is short of a credit, so it is credited now; the other side is Suspense A/c.`, [
          err([line(AC.purchases, 'dr', a), line(personal(y), 'cr', a)], 'Passed the whole purchase again.', 'Purchases A/c already includes the purchase through the total of the purchases book; only the supplier’s account is short.', true),
        ], false),
      };
    },
  },
  {
    key: 'receipt-wrong-side',
    group: 'posting',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null) return null;
      const a = amountOf(rng);
      const rect = [line(AC.suspense, 'dr', 2 * a), line(personal(x), 'cr', 2 * a)];
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `Cash of ${rupees(a)} received from ${x} was posted to the debit of the account of ${x}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `The account of ${x} needs credits to cancel the wrong debit and to record the receipt.`, [
          err([line(AC.suspense, 'dr', a), line(personal(x), 'cr', a)], 'Corrected by the amount once.', `A debit of ${rupees(a)} in place of a credit of ${rupees(a)} leaves the account wrong by twice the amount.`, true),
        ], false),
      };
    },
  },
  {
    key: 'payment-wrong-side',
    group: 'posting',
    build(rng, ctx) {
      const y = nameFrom(rng, SUPPLIERS, ctx);
      if (y === null) return null;
      const a = amountOf(rng);
      const rect = [line(personal(y), 'dr', 2 * a), line(AC.suspense, 'cr', 2 * a)];
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `Cash of ${rupees(a)} paid to ${y} was posted to the credit of the account of ${y}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `The account of ${y} needs debits to cancel the wrong credit and to record the payment.`, [
          err([line(personal(y), 'dr', a), line(AC.suspense, 'cr', a)], 'Corrected by the amount once.', `A credit of ${rupees(a)} in place of a debit of ${rupees(a)} leaves the account wrong by twice the amount.`, true),
        ], false),
      };
    },
  },
  {
    key: 'posted-wrong-amount',
    group: 'posting',
    build(rng, ctx) {
      const sale = rng.bool();
      const who = nameFrom(rng, sale ? CUSTOMERS : SUPPLIERS, ctx);
      if (who === null) return null;
      const a = amountOf(rng);
      const b = wrongFigure(rng, a);
      if (b === null) return null;
      const d = Math.abs(a - b);
      // A customer is debited, a supplier credited; the account needs more when it was posted short.
      const moreNeeded = a > b;
      const debitParty = sale === moreNeeded;
      const shape = (n: number) => (debitParty ? [line(personal(who), 'dr', n), line(AC.suspense, 'cr', n)] : [line(AC.suspense, 'dr', n), line(personal(who), 'cr', n)]);
      const rect = shape(d);
      const text = sale
        ? `Goods sold on credit to ${who} for ${rupees(a)} were correctly entered in the sales book but posted to the account of ${who} as ${rupees(b)}.`
        : `Goods bought on credit from ${who} for ${rupees(a)} were correctly entered in the purchases book but posted to the account of ${who} as ${rupees(b)}.`;
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text,
        amount: a,
        rectify: rect,
        slips: [
          err(shape(a), 'Used the full amount instead of the difference.', `The account already holds ${rupees(b)}; it is wrong only by the difference of ${rupees(d)}.`, true),
          err(reversed(rect), REVERSED, `The account was posted ${moreNeeded ? 'short' : 'too high'}, so it is ${debitParty ? 'debited' : 'credited'} with the difference.`),
        ],
      };
    },
  },
  {
    key: 'expense-wrong-amount',
    group: 'posting',
    build(rng) {
      const h = rng.pick(EXPENSE_HEADS);
      const a = amountOf(rng);
      const b = wrongFigure(rng, a);
      if (b === null) return null;
      const d = Math.abs(a - b);
      const short = a > b;
      const shape = (n: number) => (short ? [line(h.acc, 'dr', n), line(AC.suspense, 'cr', n)] : [line(AC.suspense, 'dr', n), line(h.acc, 'cr', n)]);
      const rect = shape(d);
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `${h.head} of ${rupees(a)} paid in cash ${h.verb} posted to ${h.acc} as ${rupees(b)}.`,
        amount: a,
        rectify: rect,
        slips: [
          err(shape(a), 'Used the full amount instead of the difference.', `${h.acc} already holds ${rupees(b)}; it is wrong only by the difference of ${rupees(d)}.`, true),
          err(reversed(rect), REVERSED, `${h.acc} was posted ${short ? 'short, so it is debited' : 'too high, so it is credited'} with the difference.`),
        ],
      };
    },
  },
  {
    key: 'discount-not-posted',
    group: 'posting',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null) return null;
      const a = rng.step(100, 2500, 50);
      const rect = [line(AC.suspense, 'dr', a), line(personal(x), 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'omission',
        text: `Discount of ${rupees(a)} allowed to ${x} was correctly entered in the cash book but not posted to the account of ${x}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `The account of ${x} is short of a credit for the discount, so it is credited now; the other side is Suspense A/c.`, [
          err([line(AC.discountAllowed, 'dr', a), line(personal(x), 'cr', a)], 'Recorded the discount again.', 'Discount Allowed A/c already holds it through the total of the discount column; only the customer’s account is short.', true),
        ], false),
      };
    },
  },
  {
    key: 'expense-posted-twice',
    group: 'posting',
    build(rng) {
      const h = rng.pick(EXPENSE_HEADS);
      const a = amountOf(rng);
      const rect = [line(AC.suspense, 'dr', a), line(h.acc, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'commission',
        text: `${h.head} of ${rupees(a)} paid in cash ${h.verb} posted twice to ${h.acc}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `${h.acc} carries one debit too many, so it is credited; the other side is Suspense A/c.`, [
          err([line(AC.cash, 'dr', a), line(h.acc, 'cr', a)], 'Corrected through Cash A/c.', 'The cash book is right; only the extra debit in the expense account is wrong.'),
        ]),
      };
    },
  },
  {
    key: 'expense-not-posted',
    group: 'posting',
    build(rng) {
      const h = rng.pick(EXPENSE_HEADS);
      const a = amountOf(rng);
      const rect = [line(h.acc, 'dr', a), line(AC.suspense, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: 'omission',
        text: `${h.head} of ${rupees(a)} paid in cash ${h.verb} correctly entered in the cash book but not posted to ${h.acc}.`,
        amount: a,
        rectify: rect,
        slips: withReverse(rect, `${h.acc} is short of a debit, so it is debited now; the other side is Suspense A/c.`, [
          err([line(h.acc, 'dr', a), line(AC.cash, 'cr', a)], 'Recorded the payment again through Cash A/c.', 'The cash book already shows the payment; only the expense account is short.', true),
        ], false),
      };
    },
  },
  // ------------------------------------------------ two accounts wrong and the trial balance upset
  {
    key: 'repairs-wrong-account-amount',
    group: 'mixed',
    build(rng) {
      const a = rng.step(1500, 25000, 100);
      const b = wrongFigure(rng, a);
      if (b === null) return null;
      const rect = b > a
        ? [line(AC.repairs, 'dr', a), line(AC.suspense, 'dr', b - a), line(AC.machinery, 'cr', b)]
        : [line(AC.repairs, 'dr', a), line(AC.machinery, 'cr', b), line(AC.suspense, 'cr', a - b)];
      return {
        key: this.key,
        group: this.group,
        type: null,
        text: `${rupees(a)} spent in cash on repairs to the machinery was posted to the debit of Machinery A/c as ${rupees(b)}.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(AC.repairs, 'dr', a), line(AC.machinery, 'cr', a)], 'Took out the right amount but ignored the wrong figure posted.', `Machinery A/c holds ${rupees(b)}, so the whole ${rupees(b)} must come out of it; the difference goes to Suspense A/c.`, true),
          err([line(AC.repairs, 'dr', b), line(AC.machinery, 'cr', b)], 'Moved the wrong figure to Repairs A/c.', `Repairs A/c must show what was actually spent, ${rupees(a)}.`),
          err(reversed(rect), REVERSED, 'Repairs A/c is debited with what was spent and Machinery A/c credited with what was posted to it.'),
        ],
      };
    },
  },
  {
    key: 'receipt-to-debit-other',
    group: 'mixed',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      const z = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null || z === null) return null;
      const a = amountOf(rng);
      const rect = [line(AC.suspense, 'dr', 2 * a), line(personal(x), 'cr', a), line(personal(z), 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: null,
        text: `Cash of ${rupees(a)} received from ${x} was posted to the debit of the account of ${z}.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(AC.suspense, 'dr', a), line(personal(x), 'cr', a)], `Credited ${x} but left the wrong debit in the account of ${z}.`, `The account of ${z} was debited by mistake and must be credited too.`, true),
          err([line(AC.suspense, 'dr', a), line(personal(z), 'cr', a)], `Cancelled the wrong debit but did not credit ${x}.`, `${x} paid the cash, so that account must be credited.`),
          err(reversed(rect), REVERSED, 'Both personal accounts need a credit: one to cancel the wrong debit, one to record the receipt.'),
        ],
      };
    },
  },
  {
    key: 'sale-to-credit-other',
    group: 'mixed',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      const z = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null || z === null) return null;
      const a = amountOf(rng);
      const rect = [line(personal(x), 'dr', a), line(personal(z), 'dr', a), line(AC.suspense, 'cr', 2 * a)];
      return {
        key: this.key,
        group: this.group,
        type: null,
        text: `Goods sold on credit to ${x} for ${rupees(a)} were correctly entered in the sales book but posted to the credit of the account of ${z}.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(personal(x), 'dr', a), line(AC.suspense, 'cr', a)], `Debited ${x} but left the wrong credit in the account of ${z}.`, `The account of ${z} was credited by mistake and must be debited too.`, true),
          err([line(personal(z), 'dr', a), line(AC.suspense, 'cr', a)], `Cancelled the wrong credit but did not debit ${x}.`, `${x} bought the goods, so that account must be debited.`),
          err(reversed(rect), REVERSED, 'Both personal accounts need a debit: one to record the sale, one to cancel the wrong credit.'),
        ],
      };
    },
  },
  {
    key: 'discount-wrong-account',
    group: 'mixed',
    build(rng, ctx) {
      const x = nameFrom(rng, CUSTOMERS, ctx);
      if (x === null) return null;
      const a = rng.step(100, 2500, 50);
      const rect = [line(AC.discountAllowed, 'dr', a), line(AC.discountReceived, 'dr', a), line(AC.suspense, 'cr', 2 * a)];
      return {
        key: this.key,
        group: this.group,
        type: null,
        text: `Discount of ${rupees(a)} allowed to ${x} was credited to Discount Received A/c; the account of ${x} was posted correctly.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(AC.discountAllowed, 'dr', a), line(AC.suspense, 'cr', a)], 'Recorded the discount allowed but left the wrong credit in Discount Received A/c.', 'Discount Received A/c was credited by mistake and must be debited too.', true),
          err([line(AC.discountReceived, 'dr', a), line(AC.suspense, 'cr', a)], 'Cancelled the wrong credit but did not record the discount allowed.', 'Discount allowed is a loss to be debited to Discount Allowed A/c.'),
          err(reversed(rect), REVERSED, 'Discount Allowed A/c needs a debit and Discount Received A/c a debit to cancel the wrong credit.'),
        ],
      };
    },
  },
  {
    key: 'purchase-credited-to-sales',
    group: 'mixed',
    build(rng, ctx) {
      const y = nameFrom(rng, SUPPLIERS, ctx);
      if (y === null) return null;
      const a = amountOf(rng);
      const rect = [line(AC.purchases, 'dr', a), line(AC.sales, 'dr', a), line(AC.suspense, 'cr', 2 * a)];
      return {
        key: this.key,
        group: this.group,
        type: null,
        text: `A credit purchase of ${rupees(a)} from ${y} was posted to the credit of Sales A/c instead of the debit of Purchases A/c; the account of ${y} was posted correctly.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(AC.purchases, 'dr', a), line(AC.suspense, 'cr', a)], 'Debited Purchases A/c but left the wrong credit in Sales A/c.', 'Sales A/c was credited by mistake and must be debited too.', true),
          err([line(AC.purchases, 'dr', a), line(AC.sales, 'dr', a), line(personal(y), 'cr', 2 * a)], 'Credited the supplier again.', 'The supplier was posted correctly; the difference sits in Suspense A/c.'),
          err(reversed(rect), REVERSED, 'Purchases A/c needs a debit and Sales A/c a debit to cancel the wrong credit.'),
        ],
      };
    },
  },
  {
    key: 'returns-wrong-account',
    group: 'mixed',
    build(rng, ctx) {
      const y = nameFrom(rng, SUPPLIERS, ctx);
      if (y === null) return null;
      const a = rng.step(500, 12000, 100);
      const rect = [line(AC.suspense, 'dr', 2 * a), line(AC.salesReturns, 'cr', a), line(AC.purchasesReturns, 'cr', a)];
      return {
        key: this.key,
        group: this.group,
        type: null,
        text: `Goods of ${rupees(a)} returned to ${y} were posted to the debit of Sales Returns A/c instead of the credit of Purchases Returns A/c; the account of ${y} was posted correctly.`,
        amount: a,
        rectify: rect,
        slips: [
          err([line(AC.suspense, 'dr', a), line(AC.purchasesReturns, 'cr', a)], 'Recorded the return but left the wrong debit in Sales Returns A/c.', 'Sales Returns A/c was debited by mistake and must be credited too.', true),
          err([line(AC.suspense, 'dr', a), line(AC.salesReturns, 'cr', a)], 'Cancelled the wrong debit but did not record the purchases return.', 'Goods returned to a supplier are credited to Purchases Returns A/c.'),
          err(reversed(rect), REVERSED, 'Both returns accounts need a credit: one to cancel the wrong debit, one to record the return.'),
        ],
      };
    },
  },
];

export const scenario = (key: string): Scenario => {
  const s = SCENARIOS.find((x) => x.key === key);
  if (!s) throw new Error(`no scenario ${key}`);
  return s;
};

export const keysOf = (...groups: Group[]) => SCENARIOS.filter((s) => groups.includes(s.group)).map((s) => s.key);

/** Build one error from one of `keys`; null when the draw is awkward. */
export function buildError(rng: Rng, keys: readonly string[], ctx: Ctx): BuiltError | null {
  return scenario(rng.pick(keys)).build(rng, ctx);
}

/** Build `n` errors, one from each of `keyLists` in turn, with no party shared; null on a clash. */
export function buildErrors(rng: Rng, keyLists: readonly (readonly string[])[], owner: string): BuiltError[] | null {
  const ctx: Ctx = { used: new Set(), owner };
  const out: BuiltError[] = [];
  for (const keys of keyLists) {
    const e = buildError(rng, keys, ctx);
    if (e === null) return null;
    out.push(e);
  }
  return out;
}

// ---------------------------------------------------------------- what follows from a rectification (generate side)

/** The same rectification passed in the next year: nominal accounts give way to the Profit and Loss Adjustment Account. */
export function nextYearOf(rect: EntryLine[]): EntryLine[] {
  const merged = new Map<string, number>();
  for (const l of rect) {
    const account = NOMINAL_ACCOUNTS.has(l.account) ? AC.pla : l.account;
    merged.set(account, (merged.get(account) ?? 0) + (l.side === 'dr' ? l.amount : -l.amount));
  }
  return [...merged.entries()].filter(([, n]) => n !== 0).map(([account, n]) => line(account, n > 0 ? 'dr' : 'cr', Math.abs(n)));
}

export const touchesNominal = (rect: EntryLine[]) => rect.some((l) => NOMINAL_ACCOUNTS.has(l.account));

/** Fixed assets that carry depreciation: a next-year correction to one of them depends on how depreciation is treated. */
export const ASSET_ACCOUNTS: ReadonlySet<string> = new Set<string>([AC.furniture, AC.machinery, AC.buildings, AC.officeEquipment]);
export const touchesAsset = (rect: EntryLine[]) => rect.some((l) => ASSET_ACCOUNTS.has(l.account));

/** Change in the net profit when the rectification is passed: credits to nominal accounts raise it, debits lower it. */
export function profitEffect(rect: EntryLine[]): number {
  return rect.filter((l) => NOMINAL_ACCOUNTS.has(l.account)).reduce((s, l) => s + (l.side === 'cr' ? l.amount : -l.amount), 0);
}

/** Signed suspense line of the rectification (debit positive); zero when the trial balance was not affected. */
export function suspenseIn(rect: EntryLine[]): number {
  return rect.filter((l) => l.account === AC.suspense).reduce((s, l) => s + (l.side === 'dr' ? l.amount : -l.amount), 0);
}

/** One-sided: apart from Suspense A/c, the rectification touches a single account. */
export const isOneSided = (rect: EntryLine[]) => new Set(rect.filter((l) => l.account !== AC.suspense).map((l) => l.account)).size === 1;
