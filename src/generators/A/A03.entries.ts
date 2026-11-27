/**
 * A03 journal entries without GST: opening a business, goods, expenses, choosing the account, compound
 * entries, discounts, goods not sold, bad debts and a month's journal as a set.
 */
import type { EntryQuestion, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { readPrompt } from './A03.check';
import * as deal from './A03.deals';
import {
  entryOk,
  entryTemplate,
  meta,
  pickCast,
  rupees,
  specBody,
  sumOf,
  type Body,
  type Cast,
  type Spec,
} from './A03.shared';

function template(id: string, conceptId: string, difficulty: EntryQuestion['difficulty'], hints: string[], make: (rng: Rng, c: Cast) => Spec | null) {
  return entryTemplate({ id, conceptId, difficulty, hints, make, read: readPrompt, fmt: rupees });
}

const amount = (rng: Rng) => rng.step(5000, 200000, 1000);

export const entryStartTemplate = template(
  'A03.entry-start-and-bank',
  'c5',
  'easy',
  ['Ask what came in and what went out, or who received and who gave.'],
  (rng, c) =>
    rng.pick([
      () => deal.capitalIn(rng.step(200000, 1500000, 50000)),
      () => deal.cashFromBank(rng.step(5000, 50000, 1000)),
      () => deal.loanIn(rng.step(100000, 800000, 50000), c.lender),
    ])(),
);

export const entryGoodsTemplate = template(
  'A03.entry-goods',
  'c5',
  'easy',
  ['Goods for resale go to Purchases A/c or Sales A/c.', 'Was the deal for money now, or on credit?'],
  (rng, c) =>
    rng.pick([
      () => deal.buyCash(amount(rng)),
      () => deal.buyCredit(amount(rng), c.supplier),
      () => deal.sellCheque(amount(rng)),
      () => deal.sellCredit(amount(rng), c.customer),
    ])(),
);

export const entryExpenseIncomeTemplate = template(
  'A03.entry-expense-income',
  'c5',
  'easy',
  ['Expenses are debited and incomes are credited.'],
  (rng, c) =>
    rng.pick([
      () => deal.payExpense(rng.pick(deal.EXPENSE_NAMES), rng.step(2000, 80000, 500), rng.bool()),
      () => deal.receiveIncome(rng.pick(['interest', 'commission'] as const), rng.step(2000, 80000, 500), rng.bool()),
      () => deal.receiveFromCustomer(amount(rng), c.customer),
      () => deal.payToSupplier(amount(rng), c.supplier),
    ])(),
);

export const entryWhichAccountTemplate = template(
  'A03.entry-which-account',
  'c5',
  'medium',
  ['The purpose of a payment decides the account, not its name.', 'Is it kept for use, kept for resale, or used up?'],
  (rng) =>
    rng.pick([
      () => deal.erectionWages(rng.step(2000, 40000, 500)),
      () => deal.ownerTax(rng.step(5000, 90000, 1000)),
      () => deal.routineRepairs(rng.step(1000, 30000, 500)),
      () => deal.buyComputer(rng.step(30000, 150000, 1000)),
      () => deal.tablesForResale(amount(rng)),
      () => deal.buyFurniture(amount(rng)),
    ])(),
);

export const entryCompoundTemplate = template(
  'A03.entry-compound',
  'c6',
  'medium',
  ['An entry can have several debits or credits, but both sides must add up to the same total.'],
  (rng) => {
    if (rng.bool()) return deal.rentAndSalaries(rng.step(5000, 60000, 1000), rng.step(10000, 90000, 1000));
    const total = rng.step(40000, 200000, 2000);
    return deal.salariesPartPaid(total, total - rng.step(4000, Math.floor(total / 2000) * 1000, 2000));
  },
);

export const entrySettlementTemplate = template(
  'A03.entry-settlement',
  'c6',
  'medium',
  ['The whole debt goes, so the personal account takes the amount owed, not the amount paid.', 'A discount given is a loss; a discount received is a gain.'],
  (rng, c) => {
    const owed = rng.step(20000, 300000, 1000);
    const paid = owed - rng.step(200, Math.min(5000, Math.floor(owed / 20)), 100);
    return rng.bool() ? deal.customerSettles(owed, paid, c.customer) : deal.supplierSettled(owed, paid, c.supplier);
  },
);

export const entryTradeDiscountTemplate = template(
  'A03.entry-trade-discount',
  'c6',
  'medium',
  ['Trade discount is taken off before the entry is made.', 'Only cash discount gets its own account.'],
  (rng, c) => {
    const list = rng.step(20000, 500000, 10000);
    const pct = rng.pick([5, 10, 15, 20]);
    return rng.pick([
      () => deal.buyAtTradeDiscount(list, pct, c.supplier),
      () => deal.sellAtTradeDiscount(list, pct, c.customer),
      () => deal.buyBothDiscounts(list, pct, rng.step(200, Math.max(200, Math.floor(list / 40)), 100)),
    ])();
  },
);

export const entryGoodsNotSoldTemplate = template(
  'A03.entry-goods-not-sold',
  'c6',
  'medium',
  ['Goods that leave without a sale leave at cost.', 'Who got the benefit: the owner, or possible customers?'],
  (rng) =>
    rng.pick([
      () => deal.goodsDrawn(rng.step(2000, 50000, 500)),
      () => deal.freeSamples(rng.step(2000, 30000, 500)),
      () => deal.cashDrawn(rng.step(2000, 50000, 500)),
    ])(),
);

export const entryBadDebtsTemplate = template(
  'A03.entry-bad-debts',
  'c6',
  'medium',
  ['A debt that cannot be collected is a loss.', 'Once written off, the customer’s account is closed.'],
  (rng, c) => {
    const owed = rng.step(10000, 200000, 1000);
    const paid = rng.step(1000, owed - 1000, 1000);
    return rng.pick([
      () => deal.debtLost(owed, c.customer),
      () => deal.debtPartLost(owed, paid, c.customer),
      () => deal.debtRecovered(owed, paid, c.customer),
    ])();
  },
);

// ---------------------------------------------------------------- journalise a month

const SET_ID = 'A03.set-journalise-month';
const MONTHS = ['April', 'May', 'June', 'July'] as const;

export function setItem(rng: Rng, setId: string, seed: string | number, n: number, s: Spec, date: string, difficulty: EntryQuestion['difficulty'], conceptId: string): EntryQuestion | null {
  const label = String.fromCharCode(96 + n);
  const body = specBody(rng, s, `(${label}) ${date}: ${s.text}`, { hints: [], working: [] });
  if (body === null) return null;
  return { ...body, id: `gen:${setId}:1:${seed}#${n}`, templateId: setId, topicId: 'A03', conceptId, kind: 'entry', difficulty, marks: 2 };
}

/** The screen shows a set's conventions, not its parts', so a set prints every convention its parts rely on. */
export const partConventions = (specs: Spec[]) =>
  [...new Set(specs.flatMap((x) => x.conventions))].map((c) => c.replace('on these goods', 'on goods taken by the owner'));

export const setJournaliseMonthTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c6', 'set', 'complex', 18),
  generate(rng, ctx): Body<SetQuestion> | null {
    const c = pickCast(rng);
    const month = rng.pick(MONTHS);
    const capital = rng.step(400000, 1200000, 50000);
    const drawnFromBank = rng.step(10000, 50000, 5000);
    const bought = rng.step(60000, 250000, 5000);
    const sold = rng.step(40000, 200000, 5000);
    const allowed = rng.step(200, 2000, 100);
    const received = rng.step(200, 2000, 100);
    const specs: [number, Spec][] = [
      [1, deal.capitalIn(capital)],
      [3, deal.cashFromBank(drawnFromBank)],
      [6, deal.buyCredit(bought, c.supplier)],
      [9, deal.sellCredit(sold, c.customer)],
      [12, deal.customerSettles(sold, sold - allowed, c.customer)],
      [16, deal.supplierSettled(bought, bought - received, c.supplier)],
      [20, deal.goodsDrawn(rng.step(2000, 12000, 500))],
      [24, deal.freeSamples(rng.step(1000, 8000, 500))],
      [30, (() => { const total = rng.step(30000, 90000, 2000); return deal.salariesPartPaid(total, total - rng.step(4000, 12000, 2000)); })()],
    ];
    const items = specs.map(([day, s], i) => setItem(rng, SET_ID, ctx.seed, i + 1, s, `${day} ${month}`, 'complex', 'c6'));
    if (items.some((x) => x === null)) return null;
    return {
      prompt: rich(`Journalise the following transactions of ${c.firm}, which begins business this month.`),
      conventions: partConventions(specs.map(([, x]) => x)),
      hints: ['Take one line at a time and ask which accounts move and on which side.', 'Part (e) and part (f) clear debts in full, so a discount must be recorded.'],
      working: [{ title: 'Method', text: 'Name the accounts, class each one, apply the rule of debit and credit, and check that the two sides agree.' }],
      explanation: 'Each part stands alone, but the debts run across them: the sale on credit is settled in part (e) and the credit purchase in part (f).',
      items: items as EntryQuestion[],
    };
  },
  verify(q) {
    return (
      q.items.length === 9 &&
      q.items.every((it) => {
        if (it.kind !== 'entry') return false;
        const expected = readPrompt(it.prompt.text);
        return expected !== null && entryOk(it, expected);
      }) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

export const entryTemplates: Template[] = [
  entryStartTemplate,
  entryGoodsTemplate,
  entryExpenseIncomeTemplate,
  entryWhichAccountTemplate,
  entryCompoundTemplate,
  entrySettlementTemplate,
  entryTradeDiscountTemplate,
  entryGoodsNotSoldTemplate,
  entryBadDebtsTemplate,
  setJournaliseMonthTemplate,
];
