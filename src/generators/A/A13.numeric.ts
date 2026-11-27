/**
 * A13 numeric templates on single ideas: subscription income (from closing balances only, from all four
 * balances, from the number of members), the cash received for subscriptions, consumables used (with and
 * without creditors), an expense on the accrual basis, the opening capital fund, a special fund's closing
 * balance and the excess of fund spending charged to income. Every `verify` reads the figures back from
 * the prompt table and recomputes by its own route.
 */
import type { NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { buildCase, figuresOf, fundFor, openingTable } from './A13.case';
import { soaFrom } from './A13.check';
import {
  FUND_RULE,
  FY_END,
  WHOLE_ANSWER,
  err,
  lower,
  meta,
  near,
  numericBody,
  pickOrg,
  pickOrgWith,
  pickYear,
  readAmount,
  rupees,
  yearEnd,
  yearLabel,
  yearStart,
  CONSUMABLES,
} from './A13.shared';

const HEAD = ['Item', 'Amount'];
type Rows = string[][];
const rowsOf = (q: NumericQuestion): Rows => q.prompt.tables?.[0]?.rows ?? [];
const get = (rows: Rows, label: string) => readAmount(rows.find((r) => r[0] === label)?.[1]);

/** The answer equals `want`, the key mistake is there and no error equals the answer. */
function answerIs(q: NumericQuestion, want: number): boolean {
  return Number.isFinite(want) && near(q.answer, want) && q.errors.some((e) => e.key === true) && q.errors.every((e) => !near(e.value, q.answer));
}

// ---------------------------------------------------------------- c2: subscriptions

const SUB_RECV = 'Subscriptions received during the year';
const OUT_END = (y: number) => `Subscriptions outstanding on ${yearEnd(y)}`;
const ADV_END = (y: number) => `Subscriptions received in advance on ${yearEnd(y)}`;
const OUT_START = (y: number) => `Subscriptions outstanding on ${yearStart(y)}`;
const ADV_START = (y: number) => `Subscriptions received in advance on ${yearStart(y)}`;
/** The financial year (its starting calendar year) from the first '31 March yyyy' in the prompt or its tables. */
const yearOf = (q: NumericQuestion) => {
  const all = [q.prompt.text, ...(q.prompt.tables ?? []).flatMap((t) => t.rows.flat())].join(' ');
  return Number(/31 March (\d{4})/.exec(all)?.[1] ?? NaN) - 1;
};

export const subscriptionIncomeTemplate: Template<NumericQuestion> = {
  ...meta('A13.subscription-income', 'c2', 'numeric', 'easy', 2),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const recv = rng.step(80000, 360000, 1000);
    const out2 = rng.step(3000, 20000, 500);
    const adv2 = rng.step(2000, 15000, 500);
    if (out2 === adv2) return null;
    const answer = recv + out2 - adv2;
    return numericBody({
      prompt: rich(
        rng.pick([
          `${o.name}, ${o.city}, started on ${yearStart(y)}. From the figures below, find the subscription income to be credited to its Income and Expenditure Account for the year ended ${yearEnd(y)}.`,
          `What amount of subscriptions is income of ${o.name} for the year ended ${yearEnd(y)}, its first year? Use the figures below.`,
        ]),
        [table(HEAD, [[SUB_RECV, rupees(recv)], [OUT_END(y), rupees(out2)], [ADV_END(y), rupees(adv2)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'The subscriptions received during the year include the amount received in advance for next year.'],
      hints: ['Income is the subscription that belongs to this year, received or not.', 'Add what this year’s members still owe; take off what was paid for next year.'],
      working: [{ title: 'Subscription income', text: `${rupees(recv)} + ${rupees(out2)} - ${rupees(adv2)} = ${rupees(answer)}` }],
      explanation: `The cash received includes ${rupees(adv2)} for next year (a liability) and leaves out ${rupees(out2)} still due for this year (an asset), so the income is ${rupees(answer)}.`,
      answer,
      errors: [
        err(recv, 'Took the cash received as the income.', 'The Income and Expenditure Account is on the accrual basis: the subscription of the year, received or not.', true),
        err(recv - out2 + adv2, 'Deducted the outstanding and added the advance.', 'Outstanding subscriptions belong to this year and are added; the advance belongs to next year and is deducted.'),
        err(recv + out2 + adv2, 'Added the advance for next year as well.', 'Subscriptions received for next year are not this year’s income.'),
        err(recv - adv2, 'Left out the subscriptions still outstanding.', 'Subscriptions due for this year are income even though unpaid.'),
      ],
    });
  },
  verify(q) {
    const y = yearOf(q);
    const rows = rowsOf(q);
    // Subscriptions account: received + closing outstanding (credit) - closing advance (debit).
    return answerIs(q, get(rows, SUB_RECV) - get(rows, ADV_END(y)) + get(rows, OUT_END(y)));
  },
};

export const subscriptionFourBalancesTemplate: Template<NumericQuestion> = {
  ...meta('A13.subscription-income-four-balances', 'c2', 'numeric', 'medium', 3),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const recv = rng.step(100000, 400000, 1000);
    const [out1, out2, adv1, adv2] = [rng.step(3000, 20000, 500), rng.step(3000, 20000, 500), rng.step(2000, 12000, 500), rng.step(2000, 12000, 500)];
    if (new Set([out1, out2, adv1, adv2]).size < 4) return null;
    const answer = recv - out1 + out2 + adv1 - adv2;
    return numericBody({
      prompt: rich(
        rng.pick([
          `From the figures of ${o.name} below, find the subscriptions to be credited to the Income and Expenditure Account for the year ended ${yearEnd(y)}.`,
          `The treasurer of ${o.name}, ${o.city}, has the subscription figures below for ${yearLabel(y)}. What is the subscription income of the year?`,
          `Work out the subscription income of ${o.name} for the year ended ${yearEnd(y)} from the balances and the cash received below.`,
        ]),
        [table(HEAD, [[SUB_RECV, rupees(recv)], [OUT_START(y), rupees(out1)], [ADV_START(y), rupees(adv1)], [OUT_END(y), rupees(out2)], [ADV_END(y), rupees(adv2)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'The subscriptions received include the arrears of last year and the advance for next year.', 'Subscriptions outstanding on 31 March include any arrears of earlier years still unpaid.'],
      hints: ['Last year’s arrears received now are not this year’s income; last year’s advance is.', 'Then adjust for the balances at the end, as for any income.', 'A Subscriptions Account with the four balances gives the income as its balancing figure.'],
      working: [{ title: 'Subscription income', text: `${rupees(recv)} - ${rupees(out1)} + ${rupees(out2)} + ${rupees(adv1)} - ${rupees(adv2)} = ${rupees(answer)}` }],
      explanation: `Take off last year’s arrears (${rupees(out1)}) and next year’s advance (${rupees(adv2)}) from the cash; add the amount still due for this year (${rupees(out2)}) and the advance received last year for this year (${rupees(adv1)}): ${rupees(answer)}.`,
      answer,
      errors: [
        err(recv, 'Took the cash received as the income.', 'The cash includes last year’s arrears and next year’s advance, and leaves out this year’s dues.', true),
        err(recv + out1 + out2 - adv1 - adv2, 'Added last year’s arrears and deducted last year’s advance.', 'Arrears received now were last year’s income, so they are deducted; last year’s advance is this year’s income, so it is added.'),
        err(recv + out2 - adv2, 'Ignored the opening balances.', 'The balances on 1 April also change what belongs to this year.'),
        err(recv - out1 + adv1, 'Ignored the closing balances.', 'The balances on 31 March are adjusted too.'),
      ],
    });
  },
  verify(q) {
    const y = yearOf(q);
    const rows = rowsOf(q);
    const credit = get(rows, ADV_START(y)) + get(rows, SUB_RECV) + get(rows, OUT_END(y));
    const debit = get(rows, OUT_START(y)) + get(rows, ADV_END(y));
    return answerIs(q, credit - debit);
  },
};

export const subscriptionFromMembersTemplate: Template<NumericQuestion> = {
  ...meta('A13.subscriptions-outstanding-from-members', 'c2', 'numeric', 'medium', 3),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const members = rng.step(150, 600, 10);
    const rate = rng.step(600, 2400, 100);
    const due = members * rate;
    const unpaid = rng.int(20, 40);
    const thisYear = due - unpaid * rate;
    const last = rng.int(3, 9) * rate;
    const next = rng.int(3, 9) * rate;
    if (last === next) return null;
    const answer = due - thisYear;
    const total = last + thisYear + next;
    return numericBody({
      prompt: rich(
        rng.pick([
          `${o.name} has ${members} ${o.payers}, each paying an annual subscription of ${rupees(rate)}. During the year ended ${yearEnd(y)} it received ${rupees(total)} as subscriptions, made up as below. Find the subscriptions outstanding for ${yearLabel(y)} on ${yearEnd(y)}.`,
          `Each of the ${members} ${o.payers} of ${o.name}, ${o.city}, pays ${rupees(rate)} a year. Subscriptions of ${rupees(total)} were received in ${yearLabel(y)}, as analysed below. How much of this year’s subscription is outstanding on ${yearEnd(y)}?`,
        ]),
        [table(['Subscriptions received for', 'Amount'], [[yearLabel(y - 1), rupees(last)], [yearLabel(y), rupees(thisYear)], [yearLabel(y + 1), rupees(next)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'Every member is due the full annual subscription for the year.'],
      hints: ['First find the subscription due for the year: members times the rate.', 'Only the receipts for this year reduce what is due for this year.'],
      working: [
        { title: 'Due for the year', text: `${members} x ${rupees(rate)} = ${rupees(due)}` },
        { title: 'Outstanding', text: `${rupees(due)} - ${rupees(thisYear)} received for this year = ${rupees(answer)}` },
      ],
      explanation: `The year’s income is ${rupees(due)}; ${rupees(thisYear)} of it was received, so ${rupees(answer)} is outstanding, an asset in the Balance Sheet.`,
      answer,
      errors: [
        err(due - total, 'Deducted everything received, including the arrears and the advance.', 'Receipts for last year and next year do not settle this year’s subscription.', true),
        err(due - thisYear - next, 'Counted the advance for next year as paid for this year.', 'The advance belongs to next year.'),
        err(due - thisYear - last, 'Counted last year’s arrears as paid for this year.', 'Arrears received settle last year’s dues.'),
        err(due, 'Gave the subscription due for the year.', 'The question asks for the part still unpaid.'),
      ],
    });
  },
  verify(q) {
    const nums = /has (\d+) .*?subscription of ₹ ([\d,]+)|Each of the (\d+) .*?pays ₹ ([\d,]+)/.exec(q.prompt.text);
    if (!nums) return false;
    const members = Number(nums[1] ?? nums[3]);
    const rate = readAmount(nums[2] ?? nums[4]);
    const y = yearOf(q);
    const rows = rowsOf(q);
    const thisYear = readAmount(rows.find((r) => r[0] === yearLabel(y))?.[1]);
    return answerIs(q, members * rate - thisYear);
  },
};

const INCOME = (y: number) => `Subscription income for ${yearLabel(y)} (Income and Expenditure Account)`;

export const subscriptionCashTemplate: Template<NumericQuestion> = {
  ...meta('A13.subscriptions-received-in-cash', 'c2', 'numeric', 'complex', 4),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const income = rng.step(150, 500, 10) * rng.step(600, 1200, 100);
    const [out1, out2, adv1, adv2] = [rng.step(3000, 20000, 500), rng.step(3000, 20000, 500), rng.step(2000, 12000, 500), rng.step(2000, 12000, 500)];
    if (new Set([out1, out2, adv1, adv2]).size < 4) return null;
    const answer = income + out1 - out2 - adv1 + adv2;
    return numericBody({
      prompt: rich(
        rng.pick([
          `The Income and Expenditure Account of ${o.name} for the year ended ${yearEnd(y)} shows subscriptions as given below. From the balances, find the subscriptions received in cash during the year, for the Receipts and Payments Account.`,
          `${o.name}, ${o.city}, has lost its cash book. Find the subscriptions received during ${yearLabel(y)} from the income and the balances below.`,
        ]),
        [table(HEAD, [[INCOME(y), rupees(income)], [OUT_START(y), rupees(out1)], [ADV_START(y), rupees(adv1)], [OUT_END(y), rupees(out2)], [ADV_END(y), rupees(adv2)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'Subscriptions outstanding on 1 April were received during the year.', 'No subscription was written off.'],
      hints: ['Work the Subscriptions Account backwards: the cash is now the missing figure.', 'Arrears collected and advances received bring in cash beyond the income; dues not collected and last year’s advance do the opposite.'],
      working: [{ title: 'Cash received', text: `${rupees(income)} + ${rupees(out1)} - ${rupees(out2)} - ${rupees(adv1)} + ${rupees(adv2)} = ${rupees(answer)}` }],
      explanation: `Cash = income + arrears collected (${rupees(out1)}) + advance received for next year (${rupees(adv2)}) - dues not yet collected (${rupees(out2)}) - last year’s advance used up (${rupees(adv1)}) = ${rupees(answer)}.`,
      answer,
      errors: [
        err(income - out1 + out2 + adv1 - adv2, 'Applied the income formula instead of reversing it.', 'Here the income is known and the cash is missing, so every adjustment goes the other way.', true),
        err(income, 'Took the income as the cash received.', 'Income and cash differ by the arrears and the advances.'),
        err(income + out1 - out2, 'Ignored the subscriptions received in advance.', 'Advances received bring in cash for next year; last year’s advance brought none this year.'),
        err(income - adv1 + adv2, 'Ignored the outstanding subscriptions.', 'Arrears collected bring in cash; dues unpaid do not.'),
      ],
    });
  },
  verify(q) {
    const y = yearOf(q);
    const rows = rowsOf(q);
    // Subscriptions account with the cash as the balancing figure on the credit side.
    const debit = get(rows, OUT_START(y)) + get(rows, INCOME(y)) + get(rows, ADV_END(y));
    const otherCredit = get(rows, ADV_START(y)) + get(rows, OUT_END(y));
    return answerIs(q, debit - otherCredit);
  },
};

// ---------------------------------------------------------------- c3: consumables

const STOCK_START = (c: string, y: number) => `Stock of ${lower(c)} on ${yearStart(y)}`;
const STOCK_END = (c: string, y: number) => `Stock of ${lower(c)} on ${yearEnd(y)}`;
const PURCHASES = (c: string) => `Purchases of ${lower(c)} during the year`;
const PAID = (c: string) => `Paid to suppliers of ${lower(c)} during the year`;
const CRED_START = (c: string, y: number) => `Creditors for ${lower(c)} on ${yearStart(y)}`;
const CRED_END = (c: string, y: number) => `Creditors for ${lower(c)} on ${yearEnd(y)}`;
const consumableIn = (q: NumericQuestion) => CONSUMABLES.find((c) => q.prompt.text.includes(`of ${lower(c)} consumed`)) ?? '';

export const consumablesTemplate: Template<NumericQuestion> = {
  ...meta('A13.consumables-consumed', 'c3', 'numeric', 'easy', 2, 2),
  generate(rng) {
    const c = rng.pick(CONSUMABLES);
    const o = pickOrgWith(rng, c);
    const y = pickYear(rng);
    const s1 = rng.step(5000, 40000, 500);
    const p = rng.step(30000, 150000, 1000);
    const s2 = rng.step(5000, 40000, 500);
    if (s1 === s2) return null;
    const answer = s1 + p - s2;
    // A believable consumption, not a sliver of the year's purchases.
    if (answer < 10000) return null;
    return numericBody({
      prompt: rich(
        rng.pick([
          `Find the amount of ${lower(c)} consumed to be charged in the Income and Expenditure Account of ${o.name} for the year ended ${yearEnd(y)}.`,
          `${o.name}, ${o.city}, uses up ${lower(c)} in its work. From the figures below, what is the cost of ${lower(c)} consumed in ${yearLabel(y)}?`,
        ]),
        [table(HEAD, [[STOCK_START(c, y), rupees(s1)], [PURCHASES(c), rupees(p)], [STOCK_END(c, y), rupees(s2)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'All purchases were paid for in cash.'],
      hints: ['Only what was used up is an expense of the year.', 'Opening stock plus purchases, less closing stock.'],
      working: [{ title: `${c} consumed`, text: `${rupees(s1)} + ${rupees(p)} - ${rupees(s2)} = ${rupees(answer)}` }],
      explanation: `The ${lower(c)} available was ${rupees(s1 + p)}; ${rupees(s2)} is still in hand (an asset), so ${rupees(answer)} was consumed.`,
      answer,
      errors: [
        err(p, 'Charged the purchases of the year.', 'Part of the purchases is still in stock, and the opening stock was used too.', true),
        err(p - s2, 'Left out the opening stock.', 'Stock in hand on 1 April was also used during the year.'),
        err(s1 + p + s2, 'Added the closing stock.', 'Stock in hand at the end was not used; it is deducted.'),
        err(s2 + p - s1, 'Swapped the opening and closing stock.', 'Opening stock is added and closing stock deducted.'),
      ],
    });
  },
  verify(q) {
    const c = consumableIn(q);
    const y = yearOf(q);
    const rows = rowsOf(q);
    // Stock account: debit opening + purchases; credit closing; consumed balances it.
    return answerIs(q, get(rows, STOCK_START(c, y)) + get(rows, PURCHASES(c)) - get(rows, STOCK_END(c, y)));
  },
};

export const consumablesCreditorsTemplate: Template<NumericQuestion> = {
  ...meta('A13.consumables-with-creditors', 'c3', 'numeric', 'medium', 3, 2),
  generate(rng) {
    const c = rng.pick(CONSUMABLES);
    const o = pickOrgWith(rng, c);
    const y = pickYear(rng);
    const [s1, s2, c1, c2] = [rng.step(5000, 40000, 500), rng.step(5000, 40000, 500), rng.step(3000, 20000, 500), rng.step(3000, 20000, 500)];
    if (new Set([s1, s2, c1, c2]).size < 4) return null;
    const paid = rng.step(30000, 150000, 1000);
    const purchases = paid - c1 + c2;
    const answer = s1 + purchases - s2;
    // A believable consumption, not a sliver of the year's purchases.
    if (answer < 10000) return null;
    return numericBody({
      prompt: rich(
        rng.pick([
          `${o.name} buys ${lower(c)} on credit. From the figures below, find the cost of ${lower(c)} consumed to be charged in the Income and Expenditure Account for the year ended ${yearEnd(y)}.`,
          `The Receipts and Payments Account of ${o.name}, ${o.city}, shows the payment to suppliers below. Find the cost of ${lower(c)} consumed in ${yearLabel(y)}.`,
        ]),
        [table(HEAD, [[STOCK_START(c, y), rupees(s1)], [CRED_START(c, y), rupees(c1)], [PAID(c), rupees(paid)], [STOCK_END(c, y), rupees(s2)], [CRED_END(c, y), rupees(c2)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'Every purchase was on credit; the payments settle the creditors.'],
      hints: ['First find the purchases: payments less opening creditors plus closing creditors.', 'Then opening stock plus purchases less closing stock.'],
      working: [
        { title: 'Purchases', text: `${rupees(paid)} - ${rupees(c1)} + ${rupees(c2)} = ${rupees(purchases)}` },
        { title: `${c} consumed`, text: `${rupees(s1)} + ${rupees(purchases)} - ${rupees(s2)} = ${rupees(answer)}` },
      ],
      explanation: `The payment includes ${rupees(c1)} owed for last year’s purchases and leaves out ${rupees(c2)} still owed, so purchases are ${rupees(purchases)}; with the stocks, ${rupees(answer)} was consumed.`,
      answer,
      errors: [
        err(s1 + paid - s2, 'Took the cash paid to suppliers as the purchases.', 'Payments settle last year’s creditors and leave this year’s unpaid purchases out.', true),
        err(s1 + paid + c1 - c2 - s2, 'Added the opening creditors and deducted the closing creditors.', 'Opening creditors were last year’s purchases (deduct); closing creditors are this year’s unpaid purchases (add).'),
        err(purchases, 'Gave the purchases, not the amount consumed.', 'The stocks also change what was used up.'),
        err(s2 + purchases - s1, 'Swapped the opening and closing stock.', 'Opening stock is added and closing stock deducted.'),
      ],
    });
  },
  verify(q) {
    const c = consumableIn(q);
    const y = yearOf(q);
    const rows = rowsOf(q);
    // Creditors account gives credit purchases; the stock account gives the consumption.
    const credit = get(rows, PAID(c)) + get(rows, CRED_END(c, y));
    const purchases = credit - get(rows, CRED_START(c, y));
    return answerIs(q, get(rows, STOCK_START(c, y)) + purchases - get(rows, STOCK_END(c, y)));
  },
};

// ---------------------------------------------------------------- c1: an expense on the accrual basis

const EXPENSES = ['Salaries', 'Rent of premises', 'Electricity charges', 'Wages of the groundsman'] as const;

export const accrualExpenseTemplate: Template<NumericQuestion> = {
  ...meta('A13.expense-on-accrual-basis', 'c1', 'numeric', 'easy', 2),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const head = rng.pick(o.kind === 'club' ? EXPENSES : EXPENSES.filter((e) => !e.includes('groundsman')));
    const paid = rng.step(30000, 200000, 1000);
    const o1 = rng.step(2000, 15000, 500);
    const o2 = rng.step(2000, 15000, 500);
    if (o1 === o2) return null;
    const answer = paid - o1 + o2;
    const lh = lower(head);
    return numericBody({
      prompt: rich(
        rng.pick([
          `The Receipts and Payments Account of ${o.name} for the year ended ${yearEnd(y)} shows ${lh} paid as below. Find the amount of ${lh} to be shown in the Income and Expenditure Account.`,
          `How much is charged for ${lh} in the Income and Expenditure Account of ${o.name}, ${o.city}, for ${yearLabel(y)}? Use the figures below.`,
        ]),
        [table(HEAD, [[`${head} paid during the year`, rupees(paid)], [`${head} outstanding on ${yearStart(y)}`, rupees(o1)], [`${head} outstanding on ${yearEnd(y)}`, rupees(o2)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, `The amount paid includes the ${lh} outstanding at the start of the year.`],
      hints: ['The Income and Expenditure Account shows the expense of this year only.', 'Take off what was paid for last year; add what is still owed for this year.'],
      working: [{ title: `${head} for the year`, text: `${rupees(paid)} - ${rupees(o1)} + ${rupees(o2)} = ${rupees(answer)}` }],
      explanation: `Of the ${rupees(paid)} paid, ${rupees(o1)} settled last year’s dues; ${rupees(o2)} of this year’s expense is still unpaid. The expense of the year is ${rupees(answer)}.`,
      answer,
      errors: [
        err(paid, 'Took the amount paid as the expense.', 'The Receipts and Payments Account is on the cash basis; the Income and Expenditure Account needs the expense of the year.', true),
        err(paid + o1 - o2, 'Added last year’s dues and deducted this year’s.', 'Dues of last year paid now are deducted; dues of this year still unpaid are added.'),
        err(paid + o2, 'Did not take off the amount paid for last year.', 'Last year’s outstanding belongs to last year.'),
        err(paid - o1, 'Left out the amount still owed for this year.', 'An expense of the year is charged whether paid or not.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const paid = readAmount(rows.find((r) => (r[0] ?? '').endsWith('paid during the year'))?.[1]);
    const [o1, o2] = rows.filter((r) => (r[0] ?? '').includes('outstanding on')).map((r) => readAmount(r[1]));
    if (o1 === undefined || o2 === undefined) return false;
    return answerIs(q, paid + o2 - o1);
  },
};

// ---------------------------------------------------------------- c5: the opening capital fund

export const capitalFundOpeningTemplate: Template<NumericQuestion> = {
  ...meta('A13.capital-fund-opening', 'c5', 'numeric', 'medium', 3),
  generate(rng) {
    const m = buildCase(rng, { fund: rng.bool(0.6) });
    if (m === null) return null;
    const x = figuresOf(m);
    const cf = x.capitalFund1;
    return numericBody({
      prompt: rich(
        rng.pick([
          `The balances of ${m.org.name} on ${yearStart(m.y)} are given below. Find its capital fund on that date.`,
          `${m.org.name}, ${m.org.city}, wants to open its books for ${yearLabel(m.y)} with a statement of affairs. From the balances below, what is the capital fund on ${yearStart(m.y)}?`,
        ]),
        [openingTable(m, true)],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'The capital fund is the excess of assets over liabilities.', ...(m.fund ? ['A special fund is a liability of the organisation.'] : [])],
      hints: ['List the assets, including amounts due to the organisation.', 'Take off every liability, including subscriptions received in advance and any special fund.'],
      working: [
        { title: 'Assets', text: `${rupees(x.soaTotal)}` },
        { title: 'Capital fund', text: `${rupees(x.soaTotal)} - ${rupees(x.soaTotal - cf)} liabilities = ${rupees(cf)}` },
      ],
      explanation: `Assets of ${rupees(x.soaTotal)} less liabilities of ${rupees(x.soaTotal - cf)} leave a capital fund of ${rupees(cf)}.`,
      answer: cf,
      errors: [
        err(cf + 2 * m.subsAdv1, 'Treated the subscriptions received in advance as an asset.', 'Subscriptions received in advance are owed to the members as service: a liability.', true),
        err(cf - m.subsOut1, 'Left out the subscriptions outstanding.', 'Subscriptions due from members are an asset.'),
        err(cf + 2 * m.outSal1, 'Treated the outstanding salaries as an asset.', 'Salaries owed are a liability.'),
        ...(m.fund ? [err(cf + m.fund.open, `Treated the ${m.fund.name} as part of the capital fund.`, 'A special fund can be used only for its purpose; it is shown separately as a liability.')] : []),
        err(cf - m.cash1, 'Left out the cash and bank balance.', 'Cash and bank are assets.'),
      ],
    });
  },
  verify(q) {
    const rows = soaFrom(q.prompt.tables);
    const cf = rows?.find((r) => r.label === 'Capital Fund')?.cells[0];
    return cf !== undefined && cf !== null && answerIs(q, cf);
  },
};

// ---------------------------------------------------------------- c6: special funds

export const fundClosingTemplate: Template<NumericQuestion> = {
  ...meta('A13.special-fund-closing-balance', 'c6', 'numeric', 'medium', 3),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const f = fundFor(o);
    const open = rng.step(40000, 200000, 5000);
    const interest = (open * rng.int(6, 9)) / 100;
    const donations = rng.step(5000, 40000, 1000);
    const spent = rng.step(5000, Math.floor((open + interest + donations) / 2000) * 1000, 500);
    const answer = open + donations + interest - spent;
    if (spent === donations || spent === interest) return null;
    return numericBody({
      prompt: rich(
        rng.pick([
          `${o.name} keeps a ${f.name}, fully invested. From the figures below for the year ended ${yearEnd(y)}, find the balance of the ${f.name} to be shown in the Balance Sheet.`,
          `What is the balance of the ${f.name} of ${o.name}, ${o.city}, on ${yearEnd(y)}? Use the figures below.`,
        ]),
        [table(HEAD, [[`${f.name} on ${yearStart(y)}`, rupees(open)], [`Donations received for the ${f.name}`, rupees(donations)], [`Interest received on ${f.name} investments`, rupees(interest)], [`${f.spentHead} during the year`, rupees(spent)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, FUND_RULE],
      hints: ['Everything earned or received for the fund is added to it.', 'What is spent on the purpose of the fund comes out of it, not out of income.'],
      working: [{ title: f.name, text: `${rupees(open)} + ${rupees(donations)} + ${rupees(interest)} - ${rupees(spent)} = ${rupees(answer)}` }],
      explanation: `The fund grows by its donations and the interest on its investments, and is reduced by what it pays out: ${rupees(answer)} on the liabilities side.`,
      answer,
      errors: [
        err(answer - interest, 'Credited the interest on the fund investments to the Income and Expenditure Account.', 'Income from the investments of a special fund belongs to the fund.', true),
        err(answer + spent, 'Charged the fund’s spending to the Income and Expenditure Account.', 'Spending on the fund’s purpose is met out of the fund.'),
        err(answer - donations, 'Left out the donations for the fund.', 'Donations given for a stated purpose are added to that fund.'),
        err(open - spent, 'Ignored the interest and the donations.', 'Both are added to the fund.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const v = (start: string) => readAmount(rows.find((r) => (r[0] ?? '').startsWith(start))?.[1]);
    const spentRow = rows.find((r) => (r[0] ?? '').endsWith('during the year'));
    const open = readAmount(rows.find((r) => /on 1 April/.test(r[0] ?? ''))?.[1]);
    return answerIs(q, open + v('Donations received') + v('Interest received') - readAmount(spentRow?.[1]));
  },
};

export const fundExcessTemplate: Template<NumericQuestion> = {
  ...meta('A13.fund-excess-charged-to-income', 'c6', 'numeric', 'complex', 3),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const f = fundFor(o);
    const open = rng.step(20000, 80000, 5000);
    const interest = (open * rng.int(6, 9)) / 100;
    const available = open + interest;
    const answer = rng.step(2000, 20000, 500);
    const spent = available + answer;
    return numericBody({
      prompt: rich(
        rng.pick([
          `${o.name} spent more on ${lower(f.spentHead)} in ${yearLabel(y)} than its ${f.name} could meet. From the figures below, find the amount to be debited to the Income and Expenditure Account for the year ended ${yearEnd(y)}.`,
          `The ${f.name} of ${o.name}, ${o.city}, cannot cover the year’s ${lower(f.spentHead)}. Using the figures below, how much is charged to the Income and Expenditure Account for ${yearLabel(y)}?`,
        ]),
        [table(HEAD, [[`${f.name} on ${yearStart(y)}`, rupees(open)], [`Interest received on ${f.name} investments`, rupees(interest)], [`${f.spentHead} during the year`, rupees(spent)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, FUND_RULE, 'Spending beyond the balance of the fund is an expense of the year.'],
      hints: ['First add the interest to the fund.', 'The fund meets the spending as far as it goes; only the rest is an expense.'],
      working: [
        { title: 'Fund available', text: `${rupees(open)} + ${rupees(interest)} = ${rupees(available)}` },
        { title: 'Excess', text: `${rupees(spent)} - ${rupees(available)} = ${rupees(answer)}` },
      ],
      explanation: `The fund (with its interest) meets ${rupees(available)} and closes at nil; the remaining ${rupees(answer)} is debited to the Income and Expenditure Account.`,
      answer,
      errors: [
        err(spent, `Charged all the ${lower(f.spentHead)} to the Income and Expenditure Account.`, 'The fund was set aside for this spending and meets it first.', true),
        err(spent - open, 'Did not add the interest to the fund first.', 'Interest on the fund investments belongs to the fund.'),
        err(available, 'Gave the amount the fund meets.', 'The question asks for the part charged to income.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const open = readAmount(rows.find((r) => /on 1 April/.test(r[0] ?? ''))?.[1]);
    const interest = readAmount(rows.find((r) => (r[0] ?? '').startsWith('Interest received'))?.[1]);
    const spent = readAmount(rows.find((r) => (r[0] ?? '').endsWith('during the year'))?.[1]);
    return spent > open + interest && answerIs(q, spent - (open + interest));
  },
};

export const numericTemplates: Template[] = [
  subscriptionIncomeTemplate,
  subscriptionFourBalancesTemplate,
  subscriptionFromMembersTemplate,
  subscriptionCashTemplate,
  consumablesTemplate,
  consumablesCreditorsTemplate,
  accrualExpenseTemplate,
  capitalFundOpeningTemplate,
  fundClosingTemplate,
  fundExcessTemplate,
];
