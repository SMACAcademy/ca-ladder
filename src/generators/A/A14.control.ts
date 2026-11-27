/**
 * A14 templates on the total debtors and total creditors accounts and the cash and bank summary: credit
 * sales and credit purchases as balancing figures, cash collected, the two total accounts as formats,
 * missing figures found through the bills receivable and bills payable accounts, the closing cash and bank
 * balance, a missing cash item, and the cash and bank summary as a format. Every `verify` posts the printed
 * figures to the sides of the account and takes the difference.
 */
import type { CommonError, FormatQuestion, FormatRow, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  DR_CR,
  FY_END,
  NO_OTHER,
  T_FORM,
  WHOLE,
  WHOLE_ANSWER,
  answerIs,
  err,
  formatBody,
  formatOk,
  get,
  left,
  meta,
  numericBody,
  pickTrader,
  pickYear,
  right,
  rowsOf,
  rupees,
  sumOf,
  totalRow,
  yearEnd,
  type Rows,
  type Trader,
} from './A14.shared';

const HEAD = ['Item', 'Amount'];
const amountRows = (pairs: [string, number][]) => pairs.map(([l, v]) => [l, rupees(v)]);

const D_OPEN = 'Debtors on 1 April';
const D_CLOSE = 'Debtors on 31 March';
const CASH_IN = 'Cash received from debtors';
const DISC_A = 'Discount allowed';
const RET_IN = 'Sales returns';
const BAD = 'Bad debts written off';
const CASH_SALES = 'Cash sales';
const TOTAL_SALES = 'Total sales (cash and credit)';
const CREDIT_SALES = 'Credit sales';
const BR_IN = 'Bills receivable received from debtors';
const BR_OPEN = 'Bills receivable on 1 April';
const BR_CLOSE = 'Bills receivable on 31 March';
const BR_MET = 'Bills receivable collected on maturity';
const BR_DIS = 'Bills receivable dishonoured';

const C_OPEN = 'Creditors on 1 April';
const C_CLOSE = 'Creditors on 31 March';
const CASH_OUT = 'Cash paid to creditors';
const DISC_R = 'Discount received';
const RET_OUT = 'Purchases returns';
const BP_ACC = 'Bills payable accepted';
const CASH_PURCH = 'Cash purchases';
const TOTAL_PURCH = 'Total purchases (cash and credit)';
const CREDIT_PURCH = 'Credit purchases';
const BP_OPEN = 'Bills payable on 1 April';
const BP_CLOSE = 'Bills payable on 31 March';
const BP_MET = 'Bills payable met on maturity';

const intro = (t: Trader, y: number) => `${t.firm} keeps incomplete records for the year ended ${yearEnd(y)}.`;

// ---------------------------------------------------------------- c4: credit sales from the total debtors account

export const creditSalesFromDebtorsTemplate: Template<NumericQuestion> = {
  ...meta('A14.credit-sales-from-debtors', 'c4', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const open = rng.step(40000, 250000, 1000);
    const cs = rng.step(300000, 1500000, 5000);
    const disc = rng.step(2000, 20000, 500);
    const ret = rng.step(3000, 30000, 500);
    const bad = rng.step(1000, 15000, 500);
    const close = rng.step(40000, 300000, 1000);
    const cash = open + cs - disc - ret - bad - close;
    const cashSales = rng.step(50000, 400000, 5000);
    if (cash < cs / 2) return null;
    const pairs = rng.shuffle<[string, number]>([[CASH_IN, cash], [DISC_A, disc], [RET_IN, ret], [BAD, bad], [CASH_SALES, cashSales]]);
    return numericBody({
      prompt: rich(`${intro(t, y)} From the figures below, find the credit sales for the year by preparing a total debtors account.`, [table(HEAD, amountRows([[D_OPEN, open], ...pairs, [D_CLOSE, close]]))]),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER],
      hints: ['Debit side: opening debtors and credit sales. Credit side: everything that reduced the debtors, and the closing balance.', 'Cash sales never pass through the debtors.'],
      working: [
        { title: 'Credit side', text: `${rupees(cash)} + ${rupees(disc)} + ${rupees(ret)} + ${rupees(bad)} + ${rupees(close)} = ${rupees(cash + disc + ret + bad + close)}` },
        { title: 'Credit sales', text: `${rupees(cash + disc + ret + bad + close)} - ${rupees(open)} = ${rupees(cs)}` },
      ],
      explanation: `Credit sales are the balancing figure of the total debtors account: ${rupees(cs)}.`,
      answer: cs,
      errors: [
        err(cs - disc - ret - bad, 'Counted only the cash received on the credit side.', 'Discount allowed, sales returns and bad debts also reduce what debtors owe.', true),
        err(cs + cashSales, 'Added the cash sales.', 'Cash sales are not owed by anyone, so they never enter the debtors account.'),
        err(cs + 2 * open, 'Put the opening debtors on the credit side.', 'Opening debtors are owed to the business: a debit balance brought down.'),
        err(cs - 2 * close, 'Put the closing debtors on the debit side.', 'The closing balance is carried down from the credit side.'),
      ],
    });
  },
  verify(q) {
    const r = rowsOf(q);
    const credits = get(r, CASH_IN) + get(r, DISC_A) + get(r, RET_IN) + get(r, BAD) + get(r, D_CLOSE);
    return answerIs(q, credits - get(r, D_OPEN));
  },
};

export const cashFromDebtorsTemplate: Template<NumericQuestion> = {
  ...meta('A14.cash-from-debtors', 'c4', 'numeric', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const open = rng.step(40000, 250000, 1000);
    const cs = rng.step(300000, 1500000, 5000);
    const cashSales = rng.step(50000, 400000, 5000);
    const disc = rng.step(2000, 20000, 500);
    const ret = rng.step(3000, 30000, 500);
    const bad = rng.step(1000, 15000, 500);
    const br = rng.step(20000, 150000, 1000);
    const close = rng.step(40000, 300000, 1000);
    const cash = open + cs - disc - ret - bad - br - close;
    if (cash < cs / 3) return null;
    return numericBody({
      prompt: rich(`${intro(t, y)} Find the cash received from debtors during the year.`, [
        table(HEAD, amountRows([[TOTAL_SALES, cs + cashSales], [CASH_SALES, cashSales], [D_OPEN, open], [D_CLOSE, close], [DISC_A, disc], [RET_IN, ret], [BAD, bad], [BR_IN, br]])),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER],
      hints: ['Credit sales = total sales - cash sales.', 'Cash received is the balancing figure on the credit side of the total debtors account.'],
      working: [
        { title: 'Credit sales', text: `${rupees(cs + cashSales)} - ${rupees(cashSales)} = ${rupees(cs)}` },
        { title: 'Cash received', text: `${rupees(open)} + ${rupees(cs)} - ${rupees(disc)} - ${rupees(ret)} - ${rupees(bad)} - ${rupees(br)} - ${rupees(close)} = ${rupees(cash)}` },
      ],
      explanation: `After the other credits and the closing balance, the cash received from debtors is ${rupees(cash)}.`,
      answer: cash,
      errors: [
        err(cash + cashSales, 'Used the total sales instead of the credit sales.', 'Only credit sales are debited to the debtors.', true),
        err(cash + br, 'Left out the bills receivable.', 'Bills accepted by debtors settle their accounts, as cash does.'),
        err(cash + disc + ret + bad, 'Left out the discount, returns and bad debts.', 'Each of them reduces what debtors owe without any cash.'),
        err(cash + 2 * (close - open), 'Swapped the opening and closing debtors.', 'Opening debtors are on the debit side; closing debtors are carried down from the credit side.'),
      ],
    });
  },
  verify(q) {
    const r = rowsOf(q);
    const debits = get(r, D_OPEN) + get(r, TOTAL_SALES) - get(r, CASH_SALES);
    const otherCredits = get(r, DISC_A) + get(r, RET_IN) + get(r, BAD) + get(r, BR_IN) + get(r, D_CLOSE);
    return answerIs(q, debits - otherCredits);
  },
};

// The total debtors account as a format.

type DebtorsMissing = 'close' | 'cash';

function debtorsRows(r: Rows, missing: DebtorsMissing): FormatRow[] {
  const open = get(r, D_OPEN);
  const credit = get(r, TOTAL_SALES) - get(r, CASH_SALES);
  const disc = get(r, DISC_A);
  const ret = get(r, RET_IN);
  const bad = get(r, BAD);
  const debit = open + credit;
  const cash = missing === 'cash' ? debit - disc - ret - bad - get(r, D_CLOSE) : get(r, CASH_IN);
  const close = missing === 'close' ? debit - disc - ret - bad - cash : get(r, D_CLOSE);
  return [
    left('To Balance b/d', open, true),
    left('To Credit Sales', credit),
    right('By Cash and Bank', cash, missing !== 'cash'),
    right('By Discount Allowed', disc, true),
    right('By Sales Returns', ret, true),
    right('By Bad Debts', bad, true),
    right('By Balance c/d', close, missing !== 'close'),
    totalRow(debit),
  ];
}

export const formatTotalDebtorsTemplate: Template<FormatQuestion> = {
  ...meta('A14.format-total-debtors', 'c4', 'format', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const missing: DebtorsMissing = rng.bool() ? 'close' : 'cash';
    const open = rng.step(40000, 250000, 1000);
    const cs = rng.step(300000, 1500000, 5000);
    const cashSales = rng.step(50000, 400000, 5000);
    const disc = rng.step(2000, 20000, 500);
    const ret = rng.step(3000, 30000, 500);
    const bad = rng.step(1000, 15000, 500);
    const close = rng.step(40000, 300000, 1000);
    const cash = open + cs - disc - ret - bad - close;
    if (cash < cs / 2) return null;
    const pairs: [string, number][] = [[TOTAL_SALES, cs + cashSales], [CASH_SALES, cashSales], [D_OPEN, open], missing === 'cash' ? [D_CLOSE, close] : [CASH_IN, cash], [DISC_A, disc], [RET_IN, ret], [BAD, bad]];
    const rows = amountRows(pairs);
    const answer = debtorsRows(rows, missing);
    const ask = missing === 'cash' ? 'the cash received from debtors' : 'the debtors on 31 March';
    return formatBody(rng, {
      prompt: rich(`${intro(t, y)} Prepare the total debtors account for the year and find ${ask}. The figures already known are filled in.`, [table(HEAD, rows)]),
      conventions: [FY_END, WHOLE, NO_OTHER, T_FORM, 'Show cash and cheques received in one row, By Cash and Bank.'],
      hints: ['Credit sales = total sales - cash sales.', `${missing === 'cash' ? 'Cash received' : 'The closing balance'} is the figure that balances the account.`],
      working: [
        { title: 'Credit sales', text: `${rupees(cs + cashSales)} - ${rupees(cashSales)} = ${rupees(cs)}` },
        {
          title: missing === 'cash' ? 'Cash received' : 'Closing debtors',
          text: `${rupees(open + cs)} - ${rupees(disc)} - ${rupees(ret)} - ${rupees(bad)} - ${rupees(missing === 'cash' ? close : cash)} = ${rupees(missing === 'cash' ? cash : close)}`,
        },
      ],
      explanation: `The debit side (opening debtors and credit sales of ${rupees(cs)}) totals ${rupees(open + cs)}; ${missing === 'cash' ? `the cash received, ${rupees(cash)},` : `the closing balance, ${rupees(close)},`} makes the credit side equal it.`,
      title: `Total Debtors Account of ${t.firm} for the year ended ${yearEnd(y)}`,
      columns: DR_CR,
      answer,
      distractors: ['To Cash Sales', 'By Credit Sales', 'To Discount Allowed', 'By Discount Received'],
      errors: [
        err('To Credit Sales', 'Entered the total sales instead of the credit sales.', 'Cash sales never pass through the debtors.', true),
        err(missing === 'cash' ? 'By Cash and Bank' : 'By Balance c/d', 'Left out the discount, returns or bad debts.', 'Each of them reduces what debtors owe.'),
      ],
    });
  },
  verify(q) {
    const r = rowsOf(q);
    const missing: DebtorsMissing = r.some((x) => x[0] === CASH_IN) ? 'close' : 'cash';
    return formatOk(q, debtorsRows(r, missing));
  },
};

export const creditSalesViaBillsTemplate: Template<NumericQuestion> = {
  ...meta('A14.credit-sales-via-bills', 'c4', 'numeric', 'complex', 4),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const dOpen = rng.step(40000, 250000, 1000);
    const dClose = rng.step(40000, 300000, 1000);
    const cash = rng.step(250000, 1000000, 1000);
    const disc = rng.step(2000, 20000, 500);
    const brOpen = rng.step(10000, 80000, 1000);
    const brIn = rng.step(60000, 250000, 1000);
    const dis = rng.step(2000, 20000, 1000);
    const brClose = rng.step(5000, 60000, 1000);
    // Bills collected and credit sales are the figures that make each account balance.
    const met = brOpen + brIn - dis - brClose;
    const cs = cash + disc + brIn + dClose - dOpen - dis;
    if (met < 10000 || cs < 300000) return null;
    return numericBody({
      prompt: rich(`${intro(t, y)} Find the credit sales for the year. All bills receivable were received from debtors.`, [
        table(HEAD, amountRows([[D_OPEN, dOpen], [D_CLOSE, dClose], [CASH_IN, cash], [DISC_A, disc], [BR_OPEN, brOpen], [BR_CLOSE, brClose], [BR_MET, met], [BR_DIS, dis]])),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER],
      hints: ['First find the bills received from the bills receivable account: it is the balancing figure there.', 'A dishonoured bill is owed by the debtor again.', 'Then credit sales balance the total debtors account.'],
      working: [
        { title: 'Bills received', text: `${rupees(brClose)} + ${rupees(met)} + ${rupees(dis)} - ${rupees(brOpen)} = ${rupees(brIn)}` },
        { title: 'Credit side of the debtors account', text: `${rupees(cash)} + ${rupees(disc)} + ${rupees(brIn)} + ${rupees(dClose)} = ${rupees(cash + disc + brIn + dClose)}` },
        { title: 'Credit sales', text: `${rupees(cash + disc + brIn + dClose)} - ${rupees(dOpen)} - ${rupees(dis)} = ${rupees(cs)}` },
      ],
      explanation: `Bills of ${rupees(brIn)} were received from debtors, and the dishonoured bills of ${rupees(dis)} are debited back to them, so the credit sales are ${rupees(cs)}.`,
      answer: cs,
      errors: [
        err(cs - brIn, 'Left the bills received out of the debtors account.', 'A bill accepted by a debtor settles the debt, so it is credited to the debtors.', true),
        err(cs + dis, 'Did not debit the dishonoured bills back to the debtors.', 'When a bill is dishonoured the debtor owes the amount again.'),
        err(cs - brIn + met, 'Took the bills collected as the bills received.', 'Bills collected come off the bills receivable account; the bills received are its balancing figure.'),
        err(cs + 2 * dOpen, 'Put the opening debtors on the credit side.', 'Opening debtors are a debit balance brought down.'),
      ],
    });
  },
  verify(q) {
    const r = rowsOf(q);
    // Bills receivable account: opening + received = collected + dishonoured + closing.
    const brIn = get(r, BR_MET) + get(r, BR_DIS) + get(r, BR_CLOSE) - get(r, BR_OPEN);
    // Debtors account: opening + credit sales + dishonoured = cash + discount + bills + closing.
    return answerIs(q, get(r, CASH_IN) + get(r, DISC_A) + brIn + get(r, D_CLOSE) - get(r, D_OPEN) - get(r, BR_DIS));
  },
};

// ---------------------------------------------------------------- c5: credit purchases from the total creditors account

export const creditPurchasesFromCreditorsTemplate: Template<NumericQuestion> = {
  ...meta('A14.credit-purchases-from-creditors', 'c5', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const open = rng.step(30000, 200000, 1000);
    const cp = rng.step(250000, 1200000, 5000);
    const disc = rng.step(1000, 15000, 500);
    const ret = rng.step(2000, 25000, 500);
    const bp = rng.step(20000, 120000, 1000);
    const close = rng.step(30000, 220000, 1000);
    const paid = open + cp - disc - ret - bp - close;
    const cashP = rng.step(30000, 250000, 5000);
    if (paid < cp / 3) return null;
    const pairs = rng.shuffle<[string, number]>([[CASH_OUT, paid], [DISC_R, disc], [RET_OUT, ret], [BP_ACC, bp], [CASH_PURCH, cashP]]);
    return numericBody({
      prompt: rich(`${intro(t, y)} From the figures below, find the credit purchases for the year by preparing a total creditors account.`, [table(HEAD, amountRows([[C_OPEN, open], ...pairs, [C_CLOSE, close]]))]),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER],
      hints: ['Credit side: opening creditors and credit purchases. Debit side: everything that reduced the creditors, and the closing balance.', 'Cash purchases never pass through the creditors.'],
      working: [
        { title: 'Debit side', text: `${rupees(paid)} + ${rupees(disc)} + ${rupees(ret)} + ${rupees(bp)} + ${rupees(close)} = ${rupees(paid + disc + ret + bp + close)}` },
        { title: 'Credit purchases', text: `${rupees(paid + disc + ret + bp + close)} - ${rupees(open)} = ${rupees(cp)}` },
      ],
      explanation: `Credit purchases are the balancing figure of the total creditors account: ${rupees(cp)}.`,
      answer: cp,
      errors: [
        err(cp - bp, 'Left out the bills payable accepted.', 'A bill accepted settles the creditor’s account, so it is debited to the creditors.', true),
        err(cp + cashP, 'Added the cash purchases.', 'Cash purchases are not owed to anyone, so they never enter the creditors account.'),
        err(cp + 2 * open, 'Put the opening creditors on the debit side.', 'Opening creditors are owed by the business: a credit balance brought down.'),
        err(cp - disc - ret - bp, 'Counted only the cash paid on the debit side.', 'Discount received, purchases returns and bills accepted also reduce what is owed.'),
      ],
    });
  },
  verify(q) {
    const r = rowsOf(q);
    const debits = get(r, CASH_OUT) + get(r, DISC_R) + get(r, RET_OUT) + get(r, BP_ACC) + get(r, C_CLOSE);
    return answerIs(q, debits - get(r, C_OPEN));
  },
};

type CreditorsMissing = 'close' | 'paid';

function creditorsRows(r: Rows, missing: CreditorsMissing): FormatRow[] {
  const open = get(r, C_OPEN);
  const credit = get(r, TOTAL_PURCH) - get(r, CASH_PURCH);
  const disc = get(r, DISC_R);
  const ret = get(r, RET_OUT);
  const bp = get(r, BP_ACC);
  const total = open + credit;
  const paid = missing === 'paid' ? total - disc - ret - bp - get(r, C_CLOSE) : get(r, CASH_OUT);
  const close = missing === 'close' ? total - disc - ret - bp - paid : get(r, C_CLOSE);
  return [
    left('To Cash and Bank', paid, missing !== 'paid'),
    left('To Discount Received', disc, true),
    left('To Purchases Returns', ret, true),
    left('To Bills Payable', bp, true),
    left('To Balance c/d', close, missing !== 'close'),
    right('By Balance b/d', open, true),
    right('By Credit Purchases', credit),
    totalRow(total),
  ];
}

export const formatTotalCreditorsTemplate: Template<FormatQuestion> = {
  ...meta('A14.format-total-creditors', 'c5', 'format', 'medium', 3),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const missing: CreditorsMissing = rng.bool() ? 'close' : 'paid';
    const open = rng.step(30000, 200000, 1000);
    const cp = rng.step(250000, 1200000, 5000);
    const cashP = rng.step(30000, 250000, 5000);
    const disc = rng.step(1000, 15000, 500);
    const ret = rng.step(2000, 25000, 500);
    const bp = rng.step(20000, 120000, 1000);
    const close = rng.step(30000, 220000, 1000);
    const paid = open + cp - disc - ret - bp - close;
    if (paid < cp / 3) return null;
    const pairs: [string, number][] = [[TOTAL_PURCH, cp + cashP], [CASH_PURCH, cashP], [C_OPEN, open], missing === 'paid' ? [C_CLOSE, close] : [CASH_OUT, paid], [DISC_R, disc], [RET_OUT, ret], [BP_ACC, bp]];
    const rows = amountRows(pairs);
    const answer = creditorsRows(rows, missing);
    const ask = missing === 'paid' ? 'the cash paid to creditors' : 'the creditors on 31 March';
    return formatBody(rng, {
      prompt: rich(`${intro(t, y)} Prepare the total creditors account for the year and find ${ask}. The figures already known are filled in.`, [table(HEAD, rows)]),
      conventions: [FY_END, WHOLE, NO_OTHER, T_FORM, 'Show cash and cheques paid in one row, To Cash and Bank.'],
      hints: ['Credit purchases = total purchases - cash purchases.', `${missing === 'paid' ? 'Cash paid' : 'The closing balance'} is the figure that balances the account.`],
      working: [
        { title: 'Credit purchases', text: `${rupees(cp + cashP)} - ${rupees(cashP)} = ${rupees(cp)}` },
        {
          title: missing === 'paid' ? 'Cash paid' : 'Closing creditors',
          text: `${rupees(open + cp)} - ${rupees(disc)} - ${rupees(ret)} - ${rupees(bp)} - ${rupees(missing === 'paid' ? close : paid)} = ${rupees(missing === 'paid' ? paid : close)}`,
        },
      ],
      explanation: `The credit side (opening creditors and credit purchases of ${rupees(cp)}) totals ${rupees(open + cp)}; ${missing === 'paid' ? `the cash paid, ${rupees(paid)},` : `the closing balance, ${rupees(close)},`} makes the debit side equal it.`,
      title: `Total Creditors Account of ${t.firm} for the year ended ${yearEnd(y)}`,
      columns: DR_CR,
      answer,
      distractors: ['By Cash Purchases', 'To Credit Purchases', 'By Discount Received', 'To Discount Allowed'],
      errors: [
        err('By Credit Purchases', 'Entered the total purchases instead of the credit purchases.', 'Cash purchases never pass through the creditors.', true),
        err(missing === 'paid' ? 'To Cash and Bank' : 'To Balance c/d', 'Left out the bills payable, discount or returns.', 'Each of them reduces what is owed to creditors.'),
      ],
    });
  },
  verify(q) {
    const r = rowsOf(q);
    const missing: CreditorsMissing = r.some((x) => x[0] === CASH_OUT) ? 'close' : 'paid';
    return formatOk(q, creditorsRows(r, missing));
  },
};

export const creditPurchasesViaBillsTemplate: Template<NumericQuestion> = {
  ...meta('A14.total-purchases-via-bills', 'c5', 'numeric', 'complex', 4),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const cOpen = rng.step(30000, 200000, 1000);
    const cClose = rng.step(30000, 220000, 1000);
    const paid = rng.step(200000, 900000, 1000);
    const cashP = rng.step(30000, 250000, 5000);
    const disc = rng.step(1000, 15000, 500);
    const bpOpen = rng.step(10000, 80000, 1000);
    const acc = rng.step(50000, 200000, 1000);
    const bpClose = rng.step(5000, 60000, 1000);
    // Bills met and credit purchases are the figures that make each account balance.
    const met = bpOpen + acc - bpClose;
    const cp = paid + disc + acc + cClose - cOpen;
    if (met < 10000 || cp < 200000) return null;
    const total = cp + cashP;
    return numericBody({
      prompt: rich(`${intro(t, y)} Find the total purchases (cash and credit) for the year. All bills payable were accepted in favour of creditors.`, [
        table(HEAD, amountRows([[C_OPEN, cOpen], [C_CLOSE, cClose], [CASH_OUT, paid], [DISC_R, disc], [BP_OPEN, bpOpen], [BP_CLOSE, bpClose], [BP_MET, met], [CASH_PURCH, cashP]])),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER],
      hints: ['First find the bills accepted from the bills payable account.', 'Then credit purchases balance the total creditors account.', 'Add the cash purchases.'],
      working: [
        { title: 'Bills accepted', text: `${rupees(bpClose)} + ${rupees(met)} - ${rupees(bpOpen)} = ${rupees(acc)}` },
        { title: 'Credit purchases', text: `${rupees(paid)} + ${rupees(disc)} + ${rupees(acc)} + ${rupees(cClose)} - ${rupees(cOpen)} = ${rupees(cp)}` },
        { title: 'Total purchases', text: `${rupees(cp)} + ${rupees(cashP)} = ${rupees(total)}` },
      ],
      explanation: `Bills of ${rupees(acc)} were accepted, so the credit purchases are ${rupees(cp)}; with cash purchases of ${rupees(cashP)} the total purchases are ${rupees(total)}.`,
      answer: total,
      errors: [
        err(total - acc, 'Left the bills accepted out of the creditors account.', 'A bill accepted settles the creditor’s account, so it is debited to the creditors.', true),
        err(cp, 'Gave the credit purchases only.', 'The question asks for cash and credit purchases together.'),
        err(total - acc + met, 'Took the bills met as the bills accepted.', 'Bills met come off the bills payable account; the bills accepted are its balancing figure.'),
        err(total + 2 * cOpen, 'Put the opening creditors on the debit side.', 'Opening creditors are a credit balance brought down.'),
      ],
    });
  },
  verify(q) {
    const r = rowsOf(q);
    const acc = get(r, BP_CLOSE) + get(r, BP_MET) - get(r, BP_OPEN);
    const credit = get(r, CASH_OUT) + get(r, DISC_R) + acc + get(r, C_CLOSE) - get(r, C_OPEN);
    return answerIs(q, credit + get(r, CASH_PURCH));
  },
};

// ---------------------------------------------------------------- c6: the cash and bank summary

const RECEIPTS = new Set(['Opening balance', 'Cash sales', 'Received from debtors', 'Capital introduced', 'Commission received']);
const PAYMENTS = new Set(['Paid to creditors', 'Expenses paid', 'Drawings', 'Furniture bought', 'Cash purchases']);

export const closingCashBalanceTemplate: Template<NumericQuestion> = {
  ...meta('A14.closing-cash-balance', 'c6', 'numeric', 'easy', 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const open = rng.step(10000, 80000, 1000);
    const cashSales = rng.step(80000, 250000, 5000);
    const cap = rng.step(20000, 100000, 5000);
    const toCreditors = rng.step(300000, 700000, 5000);
    const expenses = rng.step(40000, 200000, 1000);
    const drawings = rng.step(24000, 120000, 1000);
    const furniture = rng.step(10000, 60000, 1000);
    const close = open + rng.step(5000, 120000, 1000);
    // Receipts from debtors are what the payments and the closing balance need beyond the other receipts.
    const fromDebtors = close + toCreditors + expenses + drawings + furniture - open - cashSales - cap;
    if (fromDebtors < 100000) return null;
    const rows: [string, number][] = [
      ['Opening balance', open],
      ...rng.shuffle<[string, number]>([['Cash sales', cashSales], ['Received from debtors', fromDebtors], ['Capital introduced', cap]]),
      ...rng.shuffle<[string, number]>([['Paid to creditors', toCreditors], ['Expenses paid', expenses], ['Drawings', drawings], ['Furniture bought', furniture]]),
    ];
    return numericBody({
      prompt: rich(`${intro(t, y)} ${t.owner} has summarised the cash and bank transactions (cash in hand and at bank taken together) as below. Find the cash and bank balance on ${yearEnd(y)}.`, [table(HEAD, amountRows(rows))]),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER],
      hints: ['Receipts, with the opening balance, go on the debit side; payments on the credit side.', 'The closing balance is the difference.'],
      working: [
        { title: 'Receipts with the opening balance', text: rupees(open + cashSales + fromDebtors + cap) },
        { title: 'Payments', text: rupees(toCreditors + expenses + drawings + furniture) },
        { title: 'Closing balance', text: `${rupees(open + cashSales + fromDebtors + cap)} - ${rupees(toCreditors + expenses + drawings + furniture)} = ${rupees(close)}` },
      ],
      explanation: `The closing cash and bank balance is ${rupees(close)}.`,
      answer: close,
      errors: [
        err(close - open, 'Left out the opening balance.', 'The cash in hand and at bank at the start is available for the year’s payments.', true),
        err(close + drawings, 'Did not deduct the drawings.', 'Cash taken by the proprietor leaves the business like any payment.'),
        err(close - 2 * cap, 'Treated the capital introduced as a payment.', 'Capital brought in is a receipt.'),
        err(close + furniture, 'Left out the furniture bought.', 'Capital payments are paid out of cash just as expenses are.'),
      ],
    });
  },
  verify(q) {
    let net = 0;
    for (const [label, cell] of rowsOf(q)) {
      const v = Number((cell ?? '').replace(/[^\d]/g, ''));
      if (RECEIPTS.has(label ?? '')) net += v;
      else if (PAYMENTS.has(label ?? '')) net -= v;
      else return false;
    }
    return answerIs(q, net);
  },
};

type MissingItem = 'Cash sales' | 'Drawings' | 'Paid to creditors';
const OPEN_CASH = 'Cash in hand on 1 April';
const OPEN_BANK = 'Cash at bank on 1 April';
const CLOSE_CASH = 'Cash in hand on 31 March';
const CLOSE_BANK = 'Cash at bank on 31 March';

export const missingCashItemTemplate: Template<NumericQuestion> = {
  ...meta('A14.missing-cash-item', 'c6', 'numeric', 'medium', 3, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const missing: MissingItem = rng.pick(['Cash sales', 'Drawings', 'Paid to creditors'] as const);
    const oc = rng.step(5000, 30000, 500);
    const ob = rng.step(20000, 120000, 1000);
    const cc = rng.step(5000, 30000, 500);
    const cb = rng.step(20000, 150000, 1000);
    const openT = oc + ob;
    const closeT = cc + cb;
    const items: Record<string, number> = {
      'Cash sales': rng.step(150000, 350000, 5000),
      'Paid to creditors': rng.step(400000, 800000, 5000),
      'Expenses paid': rng.step(40000, 200000, 1000),
      Drawings: rng.step(24000, 120000, 1000),
    };
    const isReceipt = (k: string) => k === 'Cash sales' || k === 'Received from debtors';
    // Receipts from debtors are what the year's payments and the closing balance need beyond the rest.
    items['Received from debtors'] = closeT + (items['Paid to creditors'] ?? 0) + (items['Expenses paid'] ?? 0) + (items.Drawings ?? 0) - openT - (items['Cash sales'] ?? 0);
    if ((items['Received from debtors'] ?? 0) < 60000) return null;
    const x = items[missing] ?? 0;
    const others = Object.entries(items).filter(([k]) => k !== missing);
    const rec = sumOf(others.filter(([k]) => isReceipt(k)).map(([, v]) => v));
    const pay = sumOf(others.filter(([k]) => !isReceipt(k)).map(([, v]) => v));
    const what = missing === 'Cash sales' ? 'cash sales' : missing === 'Drawings' ? 'drawings' : 'cash paid to creditors';
    // 'Cash sales' and 'drawings' take a plural verb; 'cash paid to creditors' is one sum and takes a singular one.
    const plural = missing !== 'Paid to creditors';
    const errors: CommonError<number>[] = isReceipt(missing)
      ? [
          err(x - closeT, 'Ignored the closing balance.', 'The closing balance is carried down on the payments side, so the receipts must cover it too.', true),
          err(x + openT, 'Ignored the opening balance.', 'The opening balance was available for the year’s payments, so less had to come from sales.'),
          err(x - cb + ob, 'Used the cash in hand balances only.', 'The summary takes cash in hand and at bank together.'),
          err(x - 2 * closeT, 'Put the closing balance on the receipts side.', 'The closing balance is what is left over: it balances the payments side.'),
        ]
      : [
          err(x + closeT, 'Ignored the closing balance.', 'Part of the money was still in hand and at bank at the year end.', true),
          err(x - openT, 'Ignored the opening balance.', 'The opening balance was available to pay out.'),
          err(x - ob + cb, 'Used the cash in hand balances only.', 'The summary takes cash in hand and at bank together.'),
          err(x + 2 * closeT, 'Put the closing balance on the receipts side.', 'The closing balance is what is left over: it balances the payments side.'),
        ];
    return numericBody({
      prompt: rich(`${intro(t, y)} The ${what} for the year ${plural ? 'were' : 'was'} not recorded; every other cash and bank item is given below. Find the ${what}.`, [
        table(HEAD, amountRows([[OPEN_CASH, oc], [OPEN_BANK, ob], ...others, [CLOSE_CASH, cc], [CLOSE_BANK, cb]])),
      ]),
      conventions: [FY_END, WHOLE_ANSWER, NO_OTHER, 'Cash in hand and cash at bank are taken together as one cash and bank summary.'],
      hints: ['Put the opening balances and receipts on one side, payments and the closing balances on the other.', `The ${what} ${plural ? 'make' : 'makes'} the two sides equal.`],
      working: [
        { title: 'Opening and closing balances', text: `${rupees(oc)} + ${rupees(ob)} = ${rupees(openT)}; ${rupees(cc)} + ${rupees(cb)} = ${rupees(closeT)}` },
        { title: 'Known receipts and payments', text: `Receipts ${rupees(rec)}; payments ${rupees(pay)}` },
        {
          title: capitalise(what),
          text: isReceipt(missing) ? `${rupees(pay)} + ${rupees(closeT)} - ${rupees(openT)} - ${rupees(rec)} = ${rupees(x)}` : `${rupees(openT)} + ${rupees(rec)} - ${rupees(pay)} - ${rupees(closeT)} = ${rupees(x)}`,
        },
      ],
      explanation: `The ${what} ${plural ? 'are' : 'is'} the balancing figure of the cash and bank summary: ${rupees(x)}.`,
      answer: x,
      errors,
    });
  },
  verify(q) {
    const r = rowsOf(q);
    const what = /The (cash sales|drawings|cash paid to creditors) for the year (?:were|was) not recorded/.exec(q.prompt.text)?.[1];
    const v = (label: string) => r.reduce((s, row) => (row[0] === label ? s + Number((row[1] ?? '').replace(/[^\d]/g, '')) : s), 0);
    const debit = v(OPEN_CASH) + v(OPEN_BANK) + v('Cash sales') + v('Received from debtors');
    const credit = v('Paid to creditors') + v('Expenses paid') + v('Drawings') + v(CLOSE_CASH) + v(CLOSE_BANK);
    if (what === undefined) return false;
    return answerIs(q, what === 'cash sales' ? credit - debit : debit - credit);
  },
};

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// The cash and bank summary as a format.

const CB_OPEN = 'Cash and bank balance on 1 April';
const CB_CLOSE = 'Cash and bank balance on 31 March';
const EXPENSES = 'Expenses paid';

function cashRows(dc: Rows, cash: Rows): FormatRow[] {
  const received = get(dc, D_OPEN) + get(dc, CREDIT_SALES) - get(dc, DISC_A) - get(dc, D_CLOSE);
  const paid = get(dc, C_OPEN) + get(dc, CREDIT_PURCH) - get(dc, DISC_R) - get(dc, C_CLOSE);
  const debit = get(cash, CB_OPEN) + get(cash, CASH_SALES) + received;
  const drawings = debit - paid - get(cash, EXPENSES) - get(cash, CB_CLOSE);
  return [
    left('To Balance b/d', get(cash, CB_OPEN), true),
    left('To Cash Sales', get(cash, CASH_SALES), true),
    left('To Received from Debtors', received),
    right('By Paid to Creditors', paid),
    right('By Expenses', get(cash, EXPENSES), true),
    right('By Drawings', drawings),
    right('By Balance c/d', get(cash, CB_CLOSE), true),
    totalRow(debit),
  ];
}

export const formatCashSummaryTemplate: Template<FormatQuestion> = {
  ...meta('A14.format-cash-summary', 'c6', 'format', 'complex', 5),
  generate(rng) {
    const t = pickTrader(rng);
    const y = pickYear(rng);
    const dOpen = rng.step(40000, 200000, 1000);
    const dClose = rng.step(40000, 250000, 1000);
    const cs = rng.step(300000, 1200000, 5000);
    const discA = rng.step(2000, 15000, 500);
    const cOpen = rng.step(30000, 150000, 1000);
    const cClose = rng.step(30000, 180000, 1000);
    const discR = rng.step(1000, 12000, 500);
    const open = rng.step(10000, 80000, 1000);
    const close = rng.step(10000, 100000, 1000);
    const cashSales = rng.step(50000, 300000, 5000);
    const expenses = rng.step(40000, 200000, 1000);
    const draw = rng.step(24000, 150000, 1000);
    // Credit purchases are set so the payments to creditors leave the chosen drawings.
    const paidTarget = open + cashSales + (dOpen + cs - discA - dClose) - expenses - draw - close;
    const cp = paidTarget - cOpen + discR + cClose;
    if (paidTarget < 80000 || cp < 100000) return null;
    const dc = amountRows([[D_OPEN, dOpen], [CREDIT_SALES, cs], [DISC_A, discA], [D_CLOSE, dClose], [C_OPEN, cOpen], [CREDIT_PURCH, cp], [DISC_R, discR], [C_CLOSE, cClose]]);
    const cash = amountRows([[CB_OPEN, open], [CASH_SALES, cashSales], [EXPENSES, expenses], [CB_CLOSE, close]]);
    const answer = cashRows(dc, cash);
    const received = answer[2]?.cells[0] ?? 0;
    const paid = answer[3]?.cells[1] ?? 0;
    const drawings = answer[5]?.cells[1] ?? 0;
    if (received < 100000 || paid < 80000 || drawings < 20000 || drawings > 250000) return null;
    return formatBody(rng, {
      prompt: rich(
        `${intro(t, y)} The cash received from debtors, the cash paid to creditors and the drawings were not recorded. From the figures below, prepare the cash and bank summary for the year (cash in hand and at bank taken together). The figures already known are filled in.`,
        [table(HEAD, dc, 'Debtors and creditors'), table(HEAD, cash, 'Cash and bank')],
      ),
      conventions: [FY_END, WHOLE, NO_OTHER, T_FORM, 'The drawings were the only cash item not listed besides the receipts from debtors and the payments to creditors.'],
      hints: ['Cash from debtors = opening debtors + credit sales - discount allowed - closing debtors.', 'Cash to creditors = opening creditors + credit purchases - discount received - closing creditors.', 'The drawings then balance the summary.'],
      working: [
        { title: 'Received from debtors', text: `${rupees(dOpen)} + ${rupees(cs)} - ${rupees(discA)} - ${rupees(dClose)} = ${rupees(received)}` },
        { title: 'Paid to creditors', text: `${rupees(cOpen)} + ${rupees(cp)} - ${rupees(discR)} - ${rupees(cClose)} = ${rupees(paid)}` },
        { title: 'Drawings', text: `${rupees(open + cashSales + received)} - ${rupees(paid)} - ${rupees(expenses)} - ${rupees(close)} = ${rupees(drawings)}` },
      ],
      explanation: `The receipts side totals ${rupees(open + cashSales + received)}; after the payments to creditors, the expenses and the closing balance, the drawings come to ${rupees(drawings)}.`,
      title: `Cash and Bank Summary of ${t.firm} for the year ended ${yearEnd(y)}`,
      columns: DR_CR,
      answer,
      distractors: ['To Credit Sales', 'By Credit Purchases', 'By Discount Allowed', 'To Discount Received', 'To Drawings'],
      errors: [
        err('To Received from Debtors', 'Did not deduct the discount allowed.', 'Discount allowed settles part of the debt without any cash coming in.', true),
        err('By Paid to Creditors', 'Did not deduct the discount received.', 'Discount received settles part of the debt without any cash going out.'),
        err('By Drawings', 'Left out the opening balance.', 'The opening balance is part of the money available in the year.'),
      ],
    });
  },
  verify(q) {
    return formatOk(q, cashRows(rowsOf(q, 0), rowsOf(q, 1)));
  },
};

export const controlTemplates: Template[] = [
  creditSalesFromDebtorsTemplate,
  cashFromDebtorsTemplate,
  formatTotalDebtorsTemplate,
  creditSalesViaBillsTemplate,
  creditPurchasesFromCreditorsTemplate,
  formatTotalCreditorsTemplate,
  creditPurchasesViaBillsTemplate,
  closingCashBalanceTemplate,
  missingCashItemTemplate,
  formatCashSummaryTemplate,
];

// Exported for the tests: the label of each printed figure.
export const LABELS = { D_OPEN, D_CLOSE, CASH_IN, DISC_A, RET_IN, BAD, CASH_SALES, TOTAL_SALES, BR_IN, BR_OPEN, BR_CLOSE, BR_MET, BR_DIS, C_OPEN, C_CLOSE, CASH_OUT, DISC_R, RET_OUT, BP_ACC, CASH_PURCH, BP_OPEN, BP_CLOSE, BP_MET };
