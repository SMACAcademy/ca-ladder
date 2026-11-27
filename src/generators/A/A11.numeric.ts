/**
 * A11 numeric templates on single ideas: gross profit and cost of goods sold, net profit from the gross
 * profit, an adjusted expense or income, prepaid insurance by months, the bad debts charge and the debtors
 * shown, interest on capital, abnormal loss, closing capital and the capital missing from a trial balance.
 * Every `verify` reads the figures back from the prompt tables and recomputes by its own route.
 */
import type { CommonError, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  FY_END,
  WHOLE_ANSWER,
  err,
  firstOf,
  meta,
  monthIndex,
  monthsText,
  near,
  numericBody,
  pickTrader,
  pickYear,
  readAmount,
  roundToUnit,
  rupees,
  sumOf,
  yearEnd,
} from './A11.shared';

const AMOUNT_HEAD = ['Item', 'Amount'];

type Rows = string[][];
const rowsOf = (q: NumericQuestion, t = 0): Rows => q.prompt.tables?.[t]?.rows ?? [];
/** The amount on the row whose first cell is `label`, NaN when absent. */
const get = (rows: Rows, label: string) => readAmount(rows.find((r) => r[0] === label)?.[1]);

/** The common verify: the answer equals `want` (whole), the key mistake is there and no error equals the answer. */
function answerIs(q: NumericQuestion, want: number): boolean {
  return Number.isFinite(want) && near(q.answer, want) && q.errors.some((e) => e.key === true) && q.errors.every((e) => !near(e.value, q.answer));
}

const r1000 = (n: number) => roundToUnit(n, 1000);

// ---------------------------------------------------------------- c1: gross profit and cost of goods sold

interface TradingFigures {
  os: number;
  purchases: number;
  pr: number;
  sales: number;
  sr: number;
  wages: number;
  carriageIn: number;
  carriageOut: number;
  salaries: number;
  cs: number;
}

function tradingFigures(rng: Parameters<Template['generate']>[0]): TradingFigures {
  const sales = rng.step(600000, 3000000, 10000);
  return {
    os: r1000((sales * rng.int(8, 14)) / 100),
    purchases: r1000((sales * rng.int(62, 74)) / 100),
    pr: r1000((sales * rng.int(1, 3)) / 100),
    sales,
    sr: r1000((sales * rng.int(1, 3)) / 100),
    wages: r1000((sales * rng.int(2, 5)) / 100),
    carriageIn: rng.step(4000, 25000, 500),
    carriageOut: rng.step(4000, 25000, 500),
    salaries: r1000((sales * rng.int(4, 8)) / 100),
    cs: r1000((sales * rng.int(8, 15)) / 100),
  };
}

const TRADING_LABELS: [keyof TradingFigures, string][] = [
  ['os', 'Opening stock'],
  ['purchases', 'Purchases'],
  ['pr', 'Purchases returns'],
  ['sales', 'Sales'],
  ['sr', 'Sales returns'],
  ['wages', 'Wages'],
  ['carriageIn', 'Carriage inwards'],
  ['carriageOut', 'Carriage outwards'],
  ['salaries', 'Office salaries'],
  ['cs', 'Closing stock'],
];

function readTrading(q: NumericQuestion): TradingFigures {
  const rows = rowsOf(q);
  return Object.fromEntries(TRADING_LABELS.map(([k, label]) => [k, get(rows, label)])) as unknown as TradingFigures;
}

export const grossProfitTemplate: Template<NumericQuestion> = {
  ...meta('A11.gross-profit', 'c1', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const f = tradingFigures(rng);
    const cogs = f.os + f.purchases - f.pr + f.wages + f.carriageIn - f.cs;
    const gp = f.sales - f.sr - cogs;
    if (gp <= 0) return null;
    const shown = TRADING_LABELS.filter(([k]) => k !== 'salaries');
    return numericBody({
      prompt: rich(
        rng.pick([
          `From the figures of ${t.firm} for the year ended ${yearEnd(y)}, find the gross profit.`,
          `${t.owner} deals in ${t.goods}. Work out the gross profit of ${t.firm} for the year ended ${yearEnd(y)} from the figures below.`,
        ]),
        [table(AMOUNT_HEAD, shown.map(([k, label]) => [label, rupees(f[k])]))],
      ),
      conventions: [FY_END, WHOLE_ANSWER],
      hints: ['Only goods and the direct costs of getting them go to the Trading Account.', 'Carriage outwards is a selling expense.'],
      working: [
        { title: 'Net sales', text: `${rupees(f.sales)} - ${rupees(f.sr)} = ${rupees(f.sales - f.sr)}` },
        { title: 'Cost of goods sold', text: `${rupees(f.os)} + ${rupees(f.purchases)} - ${rupees(f.pr)} + ${rupees(f.wages)} + ${rupees(f.carriageIn)} - ${rupees(f.cs)} = ${rupees(cogs)}` },
        { title: 'Gross profit', text: `${rupees(f.sales - f.sr)} - ${rupees(cogs)} = ${rupees(gp)}` },
      ],
      explanation: `Gross profit is net sales less the cost of goods sold: ${rupees(gp)}. Carriage outwards is charged later, in the Profit and Loss Account.`,
      answer: gp,
      errors: [
        err(gp - f.carriageOut, 'Charged carriage outwards in the Trading Account.', 'Carriage outwards is spent on delivering goods to customers, a selling expense of the Profit and Loss Account.', true),
        err(gp - f.cs, 'Left out the closing stock.', 'Goods still in hand on 31 March were not sold; they reduce the cost of goods sold.'),
        err(gp + f.sr - f.pr, 'Ignored both kinds of returns.', 'Sales returns come off sales and purchases returns come off purchases.'),
        err(gp - 2 * f.cs, 'Added the closing stock to the cost of goods instead of deducting it.', 'Closing stock is on the credit side of the Trading Account.'),
      ],
    });
  },
  verify(q) {
    const f = readTrading(q);
    // Credit side less debit side of the Trading Account.
    const credit = f.sales - f.sr + f.cs;
    const debit = f.os + (f.purchases - f.pr) + f.wages + f.carriageIn;
    return answerIs(q, credit - debit);
  },
};

export const costOfGoodsSoldTemplate: Template<NumericQuestion> = {
  ...meta('A11.cost-of-goods-sold', 'c1', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const f = tradingFigures(rng);
    const cogs = f.os + f.purchases - f.pr + f.wages + f.carriageIn - f.cs;
    if (cogs <= 0) return null;
    const shown = TRADING_LABELS.filter(([k]) => k !== 'carriageOut' && k !== 'sales' && k !== 'sr');
    return numericBody({
      prompt: rich(`Find the cost of goods sold of ${t.firm} for the year ended ${yearEnd(y)}.`, [table(AMOUNT_HEAD, shown.map(([k, label]) => [label, rupees(f[k])]))]),
      conventions: [FY_END, WHOLE_ANSWER],
      hints: ['Start with opening stock, add net purchases and direct expenses.', 'Then take off the goods still in hand.'],
      working: [{ title: 'Cost of goods sold', text: `${rupees(f.os)} + ${rupees(f.purchases)} - ${rupees(f.pr)} + ${rupees(f.wages)} + ${rupees(f.carriageIn)} - ${rupees(f.cs)} = ${rupees(cogs)}` }],
      explanation: `Cost of goods sold = opening stock + net purchases + direct expenses - closing stock = ${rupees(cogs)}. Office salaries are an indirect expense.`,
      answer: cogs,
      errors: [
        err(cogs + f.salaries, 'Included office salaries.', 'Office salaries are an indirect expense of the Profit and Loss Account.', true),
        err(cogs + f.cs, 'Did not deduct the closing stock.', 'Goods still in hand were not sold, so their cost is not part of the cost of goods sold.'),
        err(cogs + f.pr, 'Did not deduct the purchases returns.', 'Goods sent back to suppliers are not part of the cost.'),
        err(cogs - f.wages - f.carriageIn, 'Left out the direct expenses.', 'Wages and carriage inwards are costs of getting the goods ready for sale.'),
      ],
    });
  },
  verify(q) {
    const f = readTrading(q);
    // Goods available for sale less goods in hand.
    const available = f.os + f.purchases - f.pr + f.wages + f.carriageIn;
    return answerIs(q, available - f.cs);
  },
};

// ---------------------------------------------------------------- c2: net profit from the gross profit

export const netProfitFromGpTemplate: Template<NumericQuestion> = {
  ...meta('A11.net-profit-from-gross-profit', 'c2', 'numeric', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const gp = rng.step(200000, 900000, 5000);
    const salaries = r1000((gp * rng.int(25, 40)) / 100);
    const rent = rng.step(24000, 96000, 3000);
    const insurance = rng.step(6000, 24000, 500);
    const general = rng.step(5000, 30000, 500);
    const commission = rng.step(6000, 30000, 500);
    const out = rng.step(2000, 15000, 500);
    const pre = rng.step(1000, Math.max(1000, Math.floor(insurance / 3 / 500) * 500), 500);
    const acc = rng.step(1000, 8000, 500);
    const np = gp + commission + acc - (salaries + out) - rent - (insurance - pre) - general;
    if (np <= 0) return null;
    return numericBody({
      prompt: rich(`The gross profit of ${t.firm} for the year ended ${yearEnd(y)} is ${rupees(gp)}. From the other balances and the adjustments below, find the net profit.`, [
        table(AMOUNT_HEAD, [['Salaries', rupees(salaries)], ['Rent', rupees(rent)], ['Insurance', rupees(insurance)], ['General expenses', rupees(general)], ['Commission received', rupees(commission)]], 'Balances in the trial balance'),
        table(['No.', 'Adjustment'], [['1', `Salaries outstanding: ${rupees(out)}`], ['2', `Insurance prepaid: ${rupees(pre)}`], ['3', `Commission earned but not received: ${rupees(acc)}`]], 'Adjustments'),
      ]),
      conventions: [FY_END, WHOLE_ANSWER],
      hints: ['Adjust each balance first: add what is outstanding or accrued, take off what is prepaid.', 'Then net profit = gross profit + incomes - expenses.'],
      working: [
        { title: 'Expenses', text: `${rupees(salaries)} + ${rupees(out)} + ${rupees(rent)} + ${rupees(insurance)} - ${rupees(pre)} + ${rupees(general)} = ${rupees(salaries + out + rent + insurance - pre + general)}` },
        { title: 'Incomes', text: `${rupees(gp)} + ${rupees(commission)} + ${rupees(acc)} = ${rupees(gp + commission + acc)}` },
        { title: 'Net profit', text: `${rupees(gp + commission + acc)} - ${rupees(salaries + out + rent + insurance - pre + general)} = ${rupees(np)}` },
      ],
      explanation: `With each item adjusted to the amount that belongs to this year, the net profit is ${rupees(np)}.`,
      answer: np,
      errors: [
        err(np + out, 'Left out the outstanding salaries.', 'Salaries for the year are charged whether or not they have been paid.', true),
        err(np - 2 * pre, 'Added the prepaid insurance to the expense.', 'The prepaid part belongs to next year, so it is taken off.'),
        err(np - 2 * acc, 'Deducted the commission still to be received.', 'Income earned this year is added even before it is received.'),
        err(np + out - pre - acc, 'Ignored all three adjustments.', 'Each balance must be brought to the amount that belongs to this year.'),
      ],
    });
  },
  verify(q) {
    const gp = readAmount(/is (₹ [\d,]+)\./.exec(q.prompt.text)?.[1]);
    const b = rowsOf(q, 0);
    const adj = rowsOf(q, 1).map((r) => readAmount(r[1]));
    const [out, pre, acc] = adj;
    if (out === undefined || pre === undefined || acc === undefined) return false;
    const incomes = gp + get(b, 'Commission received') + acc;
    const expenses = get(b, 'Salaries') + out + get(b, 'Rent') + get(b, 'Insurance') - pre + get(b, 'General expenses');
    return answerIs(q, incomes - expenses);
  },
};

// ---------------------------------------------------------------- c4: an adjusted expense or income

export const expenseChargedTemplate: Template<NumericQuestion> = {
  ...meta('A11.expense-charged', 'c4', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const outstanding = rng.bool();
    const head = outstanding ? rng.pick(['Rent', 'Salaries', 'Wages'] as const) : rng.pick(['Insurance', 'Rent'] as const);
    const paid = rng.step(24000, 240000, 1000);
    const x = rng.step(2000, Math.min(30000, Math.floor(paid / 4 / 500) * 500), 500);
    const charged = outstanding ? paid + x : paid - x;
    const account = head === 'Wages' ? 'Trading Account' : 'Profit and Loss Account';
    const adj = outstanding ? `${head} of ${rupees(x)} for the year is still unpaid.` : `${rupees(x)} of the ${head.toLowerCase()} paid relates to the next year.`;
    return numericBody({
      prompt: rich(`${head} paid by ${t.firm} during the year ended ${yearEnd(y)}, as shown in the trial balance, is ${rupees(paid)}. ${adj} What amount of ${head.toLowerCase()} is charged in the ${account}?`),
      conventions: [FY_END, WHOLE_ANSWER],
      hints: ['The account carries the expense of this year, paid or not.', outstanding ? 'An unpaid amount of this year is added.' : 'An amount paid for next year is taken off.'],
      working: [{ title: `${head} charged`, text: `${rupees(paid)} ${outstanding ? '+' : '-'} ${rupees(x)} = ${rupees(charged)}` }],
      explanation: outstanding
        ? `The unpaid ${rupees(x)} is an expense of this year, so it is added: ${rupees(charged)}. It is also shown as a current liability.`
        : `The ${rupees(x)} paid for next year is prepaid, so it is taken off: ${rupees(charged)}. It is also shown as a current asset.`,
      answer: charged,
      errors: [
        err(outstanding ? paid - x : paid + x, outstanding ? 'Deducted the outstanding amount instead of adding it.' : 'Added the prepaid amount instead of deducting it.', outstanding ? 'An expense still to be paid adds to this year’s charge.' : 'A payment for next year is not this year’s expense.', true),
        err(paid, 'Used the trial balance figure without the adjustment.', 'The trial balance shows what was paid, not the expense of the year.'),
        err(x, 'Gave only the adjustment.', 'The question asks for the whole charge of the year.'),
      ],
    });
  },
  verify(q) {
    const s = q.prompt.text;
    const paid = readAmount(/as shown in the trial balance, is (₹ [\d,]+)\./.exec(s)?.[1]);
    const out = /of (₹ [\d,]+) for the year is still unpaid\./.exec(s);
    const pre = /(₹ [\d,]+) of the \w+ paid relates to the next year\./.exec(s);
    if (out) return answerIs(q, paid + readAmount(out[1]));
    if (pre) return answerIs(q, paid - readAmount(pre[1]));
    return false;
  },
};

export const incomeCreditedTemplate: Template<NumericQuestion> = {
  ...meta('A11.income-credited', 'c4', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const accrued = rng.bool();
    const head = accrued ? rng.pick(['Commission', 'Interest on investments'] as const) : rng.pick(['Rent', 'Commission'] as const);
    const got = rng.step(12000, 120000, 1000);
    const x = rng.step(1000, Math.min(20000, Math.floor(got / 4 / 500) * 500), 500);
    const credited = accrued ? got + x : got - x;
    const adj = accrued ? `A further ${rupees(x)} was earned during the year but has not been received.` : `Of this, ${rupees(x)} relates to the next year.`;
    return numericBody({
      prompt: rich(`${head} received by ${t.firm} during the year ended ${yearEnd(y)} is ${rupees(got)}. ${adj} What amount is credited to the Profit and Loss Account as ${head.toLowerCase()} for the year?`),
      conventions: [FY_END, WHOLE_ANSWER],
      hints: ['Only income earned this year is credited.', accrued ? 'Income earned but not received is added.' : 'Income received for next year is taken off.'],
      working: [{ title: 'Income credited', text: `${rupees(got)} ${accrued ? '+' : '-'} ${rupees(x)} = ${rupees(credited)}` }],
      explanation: accrued
        ? `The ${rupees(x)} was earned this year, so it is added: ${rupees(credited)}. It is also shown as a current asset.`
        : `The ${rupees(x)} belongs to next year, so it is taken off: ${rupees(credited)}. It is also shown as a current liability.`,
      answer: credited,
      errors: [
        err(accrued ? got - x : got + x, accrued ? 'Deducted the income still to be received.' : 'Added the income received in advance.', accrued ? 'Income earned this year counts whether or not it has been received.' : 'Income received for next year is not this year’s income.', true),
        err(got, 'Used the amount received without the adjustment.', 'The account carries the income earned in the year, not the cash received.'),
        err(x, 'Gave only the adjustment.', 'The question asks for the whole income of the year.'),
      ],
    });
  },
  verify(q) {
    const s = q.prompt.text;
    const got = readAmount(/during the year ended .+? is (₹ [\d,]+)\./.exec(s)?.[1]);
    const acc = /A further (₹ [\d,]+) was earned/.exec(s);
    const adv = /Of this, (₹ [\d,]+) relates to the next year\./.exec(s);
    if (acc) return answerIs(q, got + readAmount(acc[1]));
    if (adv) return answerIs(q, got - readAmount(adv[1]));
    return false;
  },
};

export const insuranceChargedTemplate: Template<NumericQuestion> = {
  ...meta('A11.insurance-charged-by-months', 'c4', 'numeric', 'medium', 2, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const month = rng.pick([3, 4, 5, 7, 8, 9, 10, 11]);
    const premium = rng.step(12000, 60000, 1200);
    const other = rng.step(2000, 15000, 500);
    const total = premium + other;
    const used = 12 - month;
    const charged = other + (premium * used) / 12;
    return numericBody({
      prompt: rich(
        `Insurance in the trial balance of ${t.firm} on ${yearEnd(y)} is ${rupees(total)}. It includes a premium of ${rupees(premium)} paid on ${firstOf(y, month)} for one year from that date; the rest is for policies that ran exactly from 1 April to 31 March. What amount of insurance is charged to the Profit and Loss Account?`,
        [table(['Insurance in the trial balance', 'Premium in it', 'Paid on'], [[rupees(total), rupees(premium), firstOf(y, month)]])],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'Insurance is spread evenly over the months it covers.'],
      hints: [`Count the months from ${firstOf(y, month)} to 31 March: those are used this year.`, 'The other months of that premium are prepaid.'],
      working: [
        { title: 'Prepaid part', text: `${rupees(premium)} × ${month}/12 = ${rupees((premium * month) / 12)}` },
        { title: 'Charged', text: `${rupees(total)} - ${rupees((premium * month) / 12)} = ${rupees(charged)}` },
      ],
      explanation: `${monthsText(used)} of the premium ${used === 1 ? 'falls' : 'fall'} in this year and ${month} in the next, so ${rupees((premium * month) / 12)} is prepaid and ${rupees(charged)} is charged.`,
      answer: charged,
      errors: [
        err(other + (premium * month) / 12, 'Took the months after 31 March as this year’s share.', `Only the ${monthsText(used)} from the date of payment to 31 March ${used === 1 ? 'belongs' : 'belong'} to this year.`, true),
        err(total, 'Charged the whole trial balance figure.', 'Part of the premium pays for next year.'),
        err((premium * used) / 12, 'Left out the other policies.', 'The other insurance in the trial balance is wholly an expense of this year.'),
      ],
    });
  },
  verify(q) {
    const row = rowsOf(q)[0] ?? [];
    const total = readAmount(row[0]);
    const premium = readAmount(row[1]);
    const month = monthIndex(/^1 (\w+) /.exec(row[2] ?? '')?.[1] ?? '');
    if (month < 0) return false;
    // Month by month: the premium covers twelve months from the payment month; count those up to March.
    let usedThisYear = 0;
    for (let i = month; i < 12; i++) usedThisYear += premium / 12;
    return answerIs(q, total - premium + usedThisYear);
  },
};

// ---------------------------------------------------------------- c5: bad debts and the provision

interface DebtorFacts {
  debtors: number;
  bad: number;
  old: number;
  further: number;
  rate: number;
}

function debtorFacts(rng: Parameters<Template['generate']>[0]): DebtorFacts | null {
  const further = rng.step(1000, 8000, 500);
  const remaining = rng.step(80000, 500000, 1000);
  const rate = rng.pick([2, 5, 10]);
  const wanted = (remaining * rate) / 100;
  const old = roundToUnit((wanted * rng.int(50, 150)) / 100, 100);
  const bad = rng.step(1000, 10000, 500);
  if (old <= 0 || old === wanted) return null;
  return { debtors: remaining + further, bad, old, further, rate };
}

const DEBTOR_HEAD = ['Sundry debtors', 'Bad debts', 'Provision for doubtful debts', 'Further bad debts', 'New provision'];
const debtorRow = (f: DebtorFacts) => [rupees(f.debtors), rupees(f.bad), rupees(f.old), rupees(f.further), `${f.rate}% of the remaining debtors`];
const readDebtors = (q: NumericQuestion): DebtorFacts => {
  const [debtors, bad, old, further, rate] = (rowsOf(q)[0] ?? []).map(readAmount);
  return { debtors: debtors ?? NaN, bad: bad ?? NaN, old: old ?? NaN, further: further ?? NaN, rate: rate ?? NaN };
};

export const badDebtChargeTemplate: Template<NumericQuestion> = {
  ...meta('A11.bad-debts-and-provision-charge', 'c5', 'numeric', 'medium', 2, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const f = debtorFacts(rng);
    if (f === null) return null;
    const remaining = f.debtors - f.further;
    const wanted = (remaining * f.rate) / 100;
    const charge = f.bad + f.further + wanted - f.old;
    if (charge <= 0) return null;
    return numericBody({
      prompt: rich(`The trial balance of ${t.firm} on ${yearEnd(y)} and the adjustments for debtors are below. What net amount is charged to the Profit and Loss Account for bad debts and the provision for doubtful debts?`, [
        table(DEBTOR_HEAD, [debtorRow(f)]),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, 'Bad debts and the change in the provision are shown as one net figure.'],
      hints: ['Write off the further bad debts first, then work out the new provision on what is left.', 'The old provision is already in the books: only the change is charged.'],
      working: [
        { title: 'New provision', text: `(${rupees(f.debtors)} - ${rupees(f.further)}) × ${f.rate}% = ${rupees(wanted)}` },
        { title: 'Net charge', text: `${rupees(f.bad)} + ${rupees(f.further)} + ${rupees(wanted)} - ${rupees(f.old)} = ${rupees(charge)}` },
      ],
      explanation: `Bad debts of ${rupees(f.bad + f.further)} plus the new provision of ${rupees(wanted)}, less the old provision of ${rupees(f.old)}, give a net charge of ${rupees(charge)}.`,
      answer: charge,
      errors: [
        err(charge + f.old, 'Ignored the old provision.', 'The old provision already covers part of the new one, so it is taken off.', true),
        err(charge + (f.further * f.rate) / 100, 'Worked out the provision before writing off the further bad debts.', 'The provision is on the debtors that remain after the bad debts.'),
        err(charge - f.further, 'Worked out the provision on the remaining debtors but did not charge the further bad debts.', 'Debts written off at the year end are a loss of this year as well as coming off the debtors.'),
        err(charge + 2 * f.old, 'Added the old provision instead of deducting it.', 'The old provision reduces the amount needed this year.'),
      ],
    });
  },
  verify(q) {
    const f = readDebtors(q);
    const provisionNeeded = ((f.debtors - f.further) * f.rate) / 100;
    // Through a provision account: opening credit, bad debts debited, closing balance carried down.
    const charged = f.bad + f.further + (provisionNeeded - f.old);
    return answerIs(q, charged);
  },
};

export const debtorsShownTemplate: Template<NumericQuestion> = {
  ...meta('A11.debtors-in-balance-sheet', 'c5', 'numeric', 'medium', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const f = debtorFacts(rng);
    if (f === null) return null;
    const remaining = f.debtors - f.further;
    const wanted = (remaining * f.rate) / 100;
    const shown = remaining - wanted;
    return numericBody({
      prompt: rich(`At what net figure are sundry debtors shown in the Balance Sheet of ${t.firm} as at ${yearEnd(y)}?`, [table(DEBTOR_HEAD, [debtorRow(f)])]),
      conventions: [FY_END, WHOLE_ANSWER, 'Debtors are shown after deducting the further bad debts and the new provision.'],
      hints: ['Take off the further bad debts first.', 'Then deduct the new provision, not the old one.'],
      working: [
        { title: 'Remaining debtors', text: `${rupees(f.debtors)} - ${rupees(f.further)} = ${rupees(remaining)}` },
        { title: 'Net debtors', text: `${rupees(remaining)} - ${rupees(wanted)} = ${rupees(shown)}` },
      ],
      explanation: `The debtors left after the further bad debts, ${rupees(remaining)}, less the new provision of ${rupees(wanted)}, give ${rupees(shown)}.`,
      answer: shown,
      errors: [
        err(remaining - f.old, 'Deducted the old provision instead of the new one.', 'The Balance Sheet shows the provision needed at the year end.', true),
        err(remaining, 'Did not deduct the provision.', 'Debtors are shown at the amount expected to be collected.'),
        err(f.debtors - (f.debtors * f.rate) / 100, 'Did not write off the further bad debts.', 'Debts that will never be paid are removed before the provision is worked out.'),
        err(remaining - wanted - f.bad, 'Deducted the bad debts in the trial balance again.', 'Those debts were written off during the year and are already out of the debtors figure.'),
      ],
    });
  },
  verify(q) {
    const f = readDebtors(q);
    const left = f.debtors - f.further;
    return answerIs(q, (left * (100 - f.rate)) / 100);
  },
};

// ---------------------------------------------------------------- c6: interest on capital

export const interestOnCapitalTemplate: Template<NumericQuestion> = {
  ...meta('A11.interest-on-capital', 'c6', 'numeric', 'medium', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const capital = rng.step(200000, 1500000, 10000);
    const extra = rng.step(24000, 300000, 12000);
    const month = rng.pick([2, 3, 4, 5, 7, 8, 9, 10]);
    const rate = rng.pick([5, 6, 8, 10, 12]);
    const months = 12 - month;
    const ioc = (capital * rate) / 100 + (extra * rate * months) / 1200;
    return numericBody({
      prompt: rich(`${t.owner} had a capital of ${rupees(capital)} in ${t.firm} on ${`1 April ${y}`} and brought in a further ${rupees(extra)} on ${firstOf(y, month)}. Interest on capital is allowed at ${rate}% a year. Find the interest on capital for the year ended ${yearEnd(y)}.`, [
        table(['Capital on 1 April', 'Further capital', 'Brought in on', 'Rate'], [[rupees(capital), rupees(extra), firstOf(y, month), `${rate}%`]]),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, 'Interest is allowed on capital for the months it was in the business.'],
      hints: ['The opening capital earns interest for the full year.', 'The further capital earns interest only from the date it was brought in.'],
      working: [
        { title: 'On the opening capital', text: `${rupees(capital)} × ${rate}% = ${rupees((capital * rate) / 100)}` },
        { title: 'On the further capital', text: `${rupees(extra)} × ${rate}% × ${months}/12 = ${rupees((extra * rate * months) / 1200)}` },
      ],
      explanation: `Interest on capital is ${rupees(ioc)}, charged to the Profit and Loss Account and credited to the capital.`,
      answer: ioc,
      errors: [
        err(((capital + extra) * rate) / 100, 'Allowed a full year on the further capital.', `It was in the business for only ${months} months.`, true),
        err((capital * rate) / 100, 'Left out the further capital.', 'Capital brought in during the year earns interest from that date.'),
        err((capital * rate) / 100 + (extra * rate * month) / 1200, 'Counted the months before the capital came in.', `Interest runs from ${firstOf(y, month)} to 31 March.`),
      ],
    });
  },
  verify(q) {
    const [capital, extra, date, rate] = rowsOf(q)[0] ?? [];
    const from = monthIndex(/^1 (\w+) /.exec(date ?? '')?.[1] ?? '');
    if (from < 0) return false;
    let ioc = 0;
    for (let i = 0; i < 12; i++) ioc += ((readAmount(capital) + (i >= from ? readAmount(extra) : 0)) * readAmount(rate)) / 1200;
    return answerIs(q, Math.round(ioc * 100) / 100);
  },
};

// ---------------------------------------------------------------- c7: abnormal loss

export const abnormalLossTemplate: Template<NumericQuestion> = {
  ...meta('A11.abnormal-loss-charged', 'c7', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const cost = rng.step(20000, 150000, 1000);
    const price = roundToUnit((cost * rng.int(120, 140)) / 100, 1000);
    const claim = roundToUnit((cost * rng.int(40, 85)) / 100, 1000);
    if (claim >= cost || claim <= 0) return null;
    const cause = rng.pick(['a fire in the godown', 'a flood in the shop', 'a theft from the store']);
    return numericBody({
      prompt: rich(`${t.firm} lost goods through ${cause} during the year ended ${yearEnd(y)}. The insurer admitted a claim, not yet received. How much is charged to the Profit and Loss Account as the loss?`, [
        table(['Cost of goods lost', 'Selling price of those goods', 'Claim admitted'], [[rupees(cost), rupees(price), rupees(claim)]]),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, 'Goods lost are taken out of the Trading Account at cost.'],
      hints: ['The goods are taken out of the trading figures at cost.', 'The insurer bears part of the loss.'],
      working: [{ title: 'Loss charged', text: `${rupees(cost)} - ${rupees(claim)} = ${rupees(cost - claim)}` }],
      explanation: `The loss to the business is the cost of the goods less the claim the insurer will pay: ${rupees(cost - claim)}. The claim is shown as a current asset.`,
      answer: cost - claim,
      errors: [
        err(cost, 'Charged the whole cost and ignored the claim.', 'The insurer will pay the claim, so it is not a loss.', true),
        err(price - claim, 'Used the selling price.', 'Goods lost are valued at cost; the profit on them was never earned.'),
        err(claim, 'Gave the claim instead of the loss.', 'The claim is an asset; the loss is the part not covered.'),
      ],
    });
  },
  verify(q) {
    const [cost, , claim] = (rowsOf(q)[0] ?? []).map(readAmount);
    return cost !== undefined && claim !== undefined && claim < cost && answerIs(q, cost - claim);
  },
};

// ---------------------------------------------------------------- c3: closing capital and missing capital

export const closingCapitalTemplate: Template<NumericQuestion> = {
  ...meta('A11.closing-capital', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const capital = rng.step(300000, 1500000, 10000);
    const rate = rng.pick([5, 6, 8, 10]);
    const ioc = (capital * rate) / 100;
    const np = rng.step(60000, 400000, 500);
    const drawings = rng.step(30000, 180000, 1000);
    const goods = rng.step(2000, 20000, 500);
    const iod = rng.step(500, 5000, 100);
    const closing = capital + ioc + np - drawings - goods - iod;
    if (closing <= 0) return null;
    return numericBody({
      prompt: rich(`Find the capital of ${t.owner} in ${t.firm} on ${yearEnd(y)}. The net profit below is after charging interest on capital and crediting interest on drawings.`, [
        table(AMOUNT_HEAD, [
          ['Capital on 1 April', rupees(capital)],
          ['Interest on capital', `${rate}% a year on the opening capital`],
          ['Net profit for the year', rupees(np)],
          ['Cash drawings', rupees(drawings)],
          ['Goods taken for personal use, at cost', rupees(goods)],
          ['Interest on drawings', rupees(iod)],
        ]),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, 'No capital was brought in during the year.'],
      hints: ['Add what the business owes the proprietor: profit and interest on capital.', 'Take off everything the proprietor took or is charged with.'],
      working: [
        { title: 'Interest on capital', text: `${rupees(capital)} × ${rate}% = ${rupees(ioc)}` },
        { title: 'Closing capital', text: `${rupees(capital)} + ${rupees(ioc)} + ${rupees(np)} - ${rupees(drawings)} - ${rupees(goods)} - ${rupees(iod)} = ${rupees(closing)}` },
      ],
      explanation: `Interest on capital and the net profit are credited to the capital; cash drawings, goods taken and interest on drawings are debited: ${rupees(closing)}.`,
      answer: closing,
      errors: [
        err(closing + goods, 'Did not deduct the goods taken for personal use.', 'Goods taken by the proprietor are drawings.', true),
        err(closing - ioc, 'Left out the interest on capital.', 'Interest on capital is credited to the capital as well as charged against the profit.'),
        err(closing + 2 * iod, 'Added the interest on drawings.', 'Interest on drawings is charged to the proprietor and reduces the capital.'),
        err(closing + drawings, 'Did not deduct the cash drawings.', 'Drawings reduce the capital.'),
      ],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    const capital = get(rows, 'Capital on 1 April');
    const rate = get(rows, 'Interest on capital');
    const credits = capital + (capital * rate) / 100 + get(rows, 'Net profit for the year');
    const debits = get(rows, 'Cash drawings') + get(rows, 'Goods taken for personal use, at cost') + get(rows, 'Interest on drawings');
    return answerIs(q, credits - debits);
  },
};

/** Whether a balance of this name is a debit in a trial balance (independent of how `generate` sorted it). */
const DEBIT_NAMES = new Set(['Drawings', 'Furniture', 'Machinery', 'Opening stock', 'Purchases', 'Sales returns', 'Wages', 'Salaries', 'Rent', 'Sundry debtors', 'Cash in hand', 'Cash at bank', 'Bills receivable', 'Bad debts']);
const CREDIT_NAMES = new Set(['Sales', 'Purchases returns', 'Sundry creditors', 'Bills payable', 'Provision for doubtful debts', 'Discount received', 'Commission received']);

export const missingCapitalTemplate: Template<NumericQuestion> = {
  ...meta('A11.capital-missing-from-trial-balance', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const sales = rng.step(800000, 2500000, 10000);
    const p = (lo: number, hi: number) => r1000((sales * rng.int(lo, hi)) / 100);
    const debits: [string, number][] = [
      ['Drawings', p(2, 4)],
      ['Furniture', rng.step(30000, 150000, 5000)],
      ['Machinery', rng.step(100000, 500000, 10000)],
      ['Opening stock', p(8, 14)],
      ['Purchases', p(60, 70)],
      ['Sales returns', p(1, 3)],
      ['Wages', p(2, 4)],
      ['Salaries', p(5, 8)],
      ['Rent', rng.step(36000, 96000, 3000)],
      ['Bad debts', rng.step(1000, 8000, 500)],
      ['Sundry debtors', p(8, 14)],
      ['Cash at bank', rng.step(20000, 150000, 1000)],
    ];
    const credits: [string, number][] = [
      ['Sales', sales],
      ['Purchases returns', p(1, 3)],
      ['Sundry creditors', p(6, 10)],
      ['Provision for doubtful debts', rng.step(1000, 9000, 500)],
      ['Discount received', rng.step(2000, 10000, 500)],
    ];
    const capital = sumOf(debits.map((d) => d[1])) - sumOf(credits.map((c) => c[1]));
    if (capital < 150000) return null;
    const cs = p(8, 14);
    const listed = rng.shuffle([...debits, ...credits]);
    const at = (name: string) => [...debits, ...credits].find((x) => x[0] === name)?.[1] ?? 0;
    return numericBody({
      prompt: rich(`The ledger balances of ${t.firm} on ${yearEnd(y)} are listed below without their sides. The capital account balance is missing. Closing stock, valued at ${rupees(cs)}, has not yet been brought into the books. Find the capital.`, [
        table(['Account', 'Balance'], listed.map(([n, v]) => [n, rupees(v)])),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, 'The capital is the figure that makes the trial balance agree.'],
      hints: ['Decide the side of each balance: assets, expenses and drawings are debits.', 'Closing stock outside the books is not part of the trial balance.'],
      working: [
        { title: 'Debit balances', text: rupees(sumOf(debits.map((d) => d[1]))) },
        { title: 'Credit balances other than capital', text: rupees(sumOf(credits.map((c) => c[1]))) },
        { title: 'Capital', text: `${rupees(sumOf(debits.map((d) => d[1])))} - ${rupees(sumOf(credits.map((c) => c[1])))} = ${rupees(capital)}` },
      ],
      explanation: `The debit balances total ${rupees(sumOf(debits.map((d) => d[1])))} and the other credit balances ${rupees(sumOf(credits.map((c) => c[1])))}, so the capital (a credit) is ${rupees(capital)}.`,
      answer: capital,
      errors: [
        err(capital + cs, 'Put the closing stock in the trial balance.', 'Closing stock not yet in the books is an adjustment, not a ledger balance.', true),
        err(capital - 2 * at('Drawings'), 'Treated drawings as a credit balance.', 'Drawings are amounts taken out by the proprietor: a debit.'),
        err(capital + 2 * at('Provision for doubtful debts'), 'Treated the provision for doubtful debts as a debit balance.', 'A provision is a credit balance, deducted from debtors.'),
        err(capital - 2 * at('Sales returns'), 'Treated sales returns as a credit balance.', 'Goods returned by customers reduce sales: a debit.'),
      ] as CommonError<number>[],
    });
  },
  verify(q) {
    const rows = rowsOf(q);
    let net = 0;
    for (const [name, cell] of rows) {
      const v = readAmount(cell);
      if (DEBIT_NAMES.has(name ?? '')) net += v;
      else if (CREDIT_NAMES.has(name ?? '')) net -= v;
      else return false;
    }
    return answerIs(q, net);
  },
};

export const numericTemplates: Template[] = [
  grossProfitTemplate,
  costOfGoodsSoldTemplate,
  netProfitFromGpTemplate,
  expenseChargedTemplate,
  incomeCreditedTemplate,
  insuranceChargedTemplate,
  badDebtChargeTemplate,
  debtorsShownTemplate,
  interestOnCapitalTemplate,
  abnormalLossTemplate,
  closingCapitalTemplate,
  missingCapitalTemplate,
];
