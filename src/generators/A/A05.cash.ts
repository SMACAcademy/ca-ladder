/**
 * A05 templates, part 2: the opening entry, the simple, two-column and three-column cash book, cash
 * and trade discount, contra entries, cheques, overdrafts and posting the cash book. Every `verify`
 * rebuilds the answer from the printed table by reading each row's wording.
 */
import type { EntryLine, EntryQuestion, FormatQuestion, FormatRow, LongQuestion, McqQuestion, NumericQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AC,
  CHEQUES_BANKED,
  CUSTOMERS,
  DATE_ORDER,
  GST_RATE,
  NO_GST,
  SEPARATE_DISCOUNTS,
  SIDE_BY_LABEL,
  SUPPLIERS,
  WHOLE,
  WHOLE_ANSWER,
  acc,
  bookBody,
  bookOk,
  dateIn,
  daysIn,
  drCrBalanced,
  entryOk,
  entryWithSlips,
  err,
  line,
  longTemplate,
  mcqBody,
  mcqOk,
  meta,
  near,
  numericBody,
  pickFirm,
  pickMonth,
  pickNames,
  readAmount,
  rupees,
  rupeesIn,
  sideRow,
  sumOf,
  tfTemplate,
  totalRow,
  type Body,
  type Month,
  type TfItem,
} from './A05.shared';

const tf = (statement: string, answer: boolean, reason: string, mistake: string, why = reason): TfItem => ({ statement, answer, reason, mistake, why });

// ---------------------------------------------------------------- opening entry (Journal proper)

export const entryOpeningTemplate: Template<EntryQuestion> = {
  ...meta('A05.entry-opening', 'c4', 'entry', 'medium', 3),
  generate(rng): Body<EntryQuestion> | null {
    const f = pickFirm(rng);
    const y = rng.int(2024, 2026);
    const lender = rng.pick(['Sudha Kamath', 'Rohan Sethi', 'Tanvi Bhatt', 'Uday Mishra']);
    const v = (lo: number, hi: number) => rng.step(lo, hi, 1000);
    const assets: [string, number][] = [
      [AC.cash, v(5000, 30000)],
      [AC.bank, v(40000, 200000)],
      ['Stock A/c', v(100000, 400000)],
      [AC.debtors, v(30000, 150000)],
      ['Furniture A/c', v(20000, 80000)],
    ];
    const creditors = v(30000, 120000);
    const loan = v(50000, 150000);
    const total = sumOf(assets.map((a) => a[1]));
    const capital = total - creditors - loan;
    const debtors = assets[3]?.[1] ?? 0;
    const creditorsAc = 'Sundry Creditors A/c';
    const loanAc = `Loan from ${lender} A/c`;
    const drs = assets.map(([a, n]) => line(a, 'dr', n));
    const answer: EntryLine[] = [...drs, line(creditorsAc, 'cr', creditors), line(loanAc, 'cr', loan), line(AC.capital, 'cr', capital)];
    const slipCapital = capital - 2 * debtors;
    return entryWithSlips(rng, {
      prompt: rich(`On 1 April ${y}, ${f.firm} starts its books for the new year with the balances below. Pass the opening entry in the Journal proper.`, [
        table(['Item', 'Balance'], [
          ['Cash in hand', rupees(assets[0]?.[1] ?? 0)],
          ['Cash at bank', rupees(assets[1]?.[1] ?? 0)],
          ['Stock', rupees(assets[2]?.[1] ?? 0)],
          ['Sundry debtors', rupees(debtors)],
          ['Furniture', rupees(assets[4]?.[1] ?? 0)],
          ['Sundry creditors', rupees(creditors)],
          [`Loan from ${lender}`, rupees(loan)],
        ]),
      ]),
      conventions: ['Capital is the excess of assets over liabilities.', WHOLE],
      hints: ['Assets are debited and liabilities credited.', 'Capital is the figure that makes the entry balance.'],
      working: [
        { title: 'Total assets', text: rupees(total) },
        { title: 'Capital', text: `${rupees(total)} − ${rupees(creditors)} − ${rupees(loan)} = ${rupees(capital)}` },
      ],
      explanation: `The opening entry brings last year’s closing balances into the new books: assets are debited, liabilities credited, and capital of ${rupees(capital)} is the excess of assets over liabilities.`,
      answer,
      narration: 'Being the opening balances brought into the books.',
      distractors: [AC.purchases],
      errors: [
        err([...answer.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) }))], 'Reversed the entry.', 'Assets are debit balances, while liabilities and capital are credit balances.', true),
        err([...drs, line(AC.capital, 'cr', total)], 'Left out the liabilities and took capital as total assets.', 'Creditors and the loan are owed to outsiders, so capital is only the excess.'),
        ...(slipCapital > 0
          ? [
              err(
                [...drs.filter((l) => l.account !== AC.debtors), line(AC.debtors, 'cr', debtors), line(creditorsAc, 'cr', creditors), line(loanAc, 'cr', loan), line(AC.capital, 'cr', slipCapital)],
                'Treated debtors as a liability.',
                'Debtors owe money to the firm, so they are an asset and are debited.',
              ),
            ]
          : []),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const of = (i: number) => readAmount(rows[i]?.[1]);
    const assets = [0, 1, 2, 3, 4].map(of);
    const capital = sumOf(assets) - of(5) - of(6);
    return entryOk(q, [
      line(AC.cash, 'dr', of(0)),
      line(AC.bank, 'dr', of(1)),
      line('Stock A/c', 'dr', of(2)),
      line(AC.debtors, 'dr', of(3)),
      line('Furniture A/c', 'dr', of(4)),
      line('Sundry Creditors A/c', 'cr', of(5)),
      line(`${rows[6]?.[0] ?? ''} A/c`, 'cr', of(6)),
      line(AC.capital, 'cr', capital),
    ]);
  },
};

// ---------------------------------------------------------------- c5: simple cash book

interface SimpleBook {
  month: Month;
  rows: string[][];
  opening: number;
  sales: number;
  fromCustomer: number;
  customer: string;
  electricity: number;
  supplierPaid: number;
  supplier: string;
  equipment: number;
  wages: number;
  rentDue: number;
  creditSale: number;
  creditCustomer: string;
  receipts: number;
  payments: number;
  closing: number;
}

function simpleBook(rng: Rng): SimpleBook {
  const month = pickMonth(rng);
  const [customer, creditCustomer] = pickNames(rng, CUSTOMERS, 2) as [string, string];
  const supplier = rng.pick(SUPPLIERS);
  const d = daysIn(rng, 8);
  const v = (lo: number, hi: number) => rng.step(lo, hi, 100);
  const opening = v(15000, 40000);
  const sales = v(20000, 60000);
  const fromCustomer = v(5000, 25000);
  const electricity = v(1000, 5000);
  const supplierPaid = v(8000, 30000);
  const equipment = v(3000, 12000);
  const wages = v(8000, 20000);
  const rentDue = v(4000, 12000);
  const creditSale = v(5000, 20000);
  const row = (i: number, t: string, n: number) => [dateIn(month, d[i] as number), t, rupees(n)];
  const rows = [
    [dateIn(month, 1), 'Cash in hand', rupees(opening)],
    row(0, 'Cash sales', sales),
    row(1, `Sold goods on credit to ${creditCustomer}`, creditSale),
    row(2, `Paid ${supplier} in cash`, supplierPaid),
    row(3, `Received cash from ${customer}`, fromCustomer),
    row(4, 'Bought office equipment for cash', equipment),
    row(5, 'Paid wages in cash', wages),
    row(6, 'Paid electricity charges in cash', electricity),
    row(7, 'Shop rent for the month still owing to the landlord', rentDue),
  ];
  const receipts = sales + fromCustomer;
  const payments = electricity + supplierPaid + equipment + wages;
  return { month, rows, opening, sales, fromCustomer, customer, electricity, supplierPaid, supplier, equipment, wages, rentDue, creditSale, creditCustomer, receipts, payments, closing: opening + receipts - payments };
}

/** The cash movement of a printed row: positive in, negative out, zero when no cash moved. */
function simpleCashMove(text: string, n: number): number {
  if (/^Cash in hand|^Received cash|^Cash sales/.test(text)) return n;
  if (/^Paid .* in cash|^Bought .* for cash/.test(text)) return -n;
  return 0;
}

/** The cash column never runs short: the running balance stays above zero after every row. */
function cashStaysPositive(rows: string[][]): boolean {
  let running = 0;
  for (const r of rows) {
    running += simpleCashMove(r[1] ?? '', readAmount(r[2]));
    if (running <= 0) return false;
  }
  return true;
}

export const simpleCashBalanceTemplate: Template<NumericQuestion> = {
  ...meta('A05.simple-cash-balance', 'c5', 'numeric', 'easy', 2),
  generate(rng) {
    const f = pickFirm(rng);
    const b = simpleBook(rng);
    if (!cashStaysPositive(b.rows)) return null;
    return numericBody({
      prompt: rich(`${f.firm} keeps a simple Cash Book. From the records below, find the cash balance at the end of ${b.month.name} ${b.month.year}.`, [table(['Date', 'Transaction', 'Amount'], b.rows)]),
      conventions: [WHOLE_ANSWER],
      hints: ['Only money that really came in or went out enters the Cash Book.', 'Opening balance + receipts − payments.'],
      working: [
        { title: 'Receipts', text: `${rupees(b.opening)} + ${rupees(b.receipts)} = ${rupees(b.opening + b.receipts)}` },
        { title: 'Payments', text: rupees(b.payments) },
        { title: 'Balance', text: `${rupees(b.opening + b.receipts)} − ${rupees(b.payments)} = ${rupees(b.closing)}` },
      ],
      explanation: `The credit sale and the unpaid rent move no cash, so they stay out of the Cash Book. The balance is ${rupees(b.closing)}.`,
      answer: b.closing,
      errors: [
        err(b.closing - b.rentDue, 'Treated the unpaid rent as paid.', 'Rent due but not paid moves no cash, so it goes through the Journal proper.', true),
        err(b.closing + b.creditSale, 'Counted the credit sale as a receipt.', 'A credit sale brings in no cash yet.'),
        err(b.closing + 2 * b.payments, 'Added the payments.', 'Payments reduce the balance.'),
        err(b.closing - b.opening, 'Left out the opening balance.', 'The cash in hand at the start is part of the receipts side.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    return near(q.answer, sumOf(rows.map((r) => simpleCashMove(r[1] ?? '', readAmount(r[2])))));
  },
};

const simpleRows = (rows: string[][]): FormatRow[] => {
  const body: FormatRow[] = [];
  let net = 0;
  for (const r of rows) {
    const text = r[1] ?? '';
    const n = readAmount(r[2]);
    net += simpleCashMove(text, n);
    if (/^Cash in hand/.test(text)) body.push({ ...sideRow('To Balance b/d', n), given: true });
    else if (/^Cash sales/.test(text)) body.push(sideRow('To Sales A/c', n));
    else if (/^Received cash from (.+)$/.test(text)) body.push(sideRow(`To ${acc(text.replace('Received cash from ', ''))}`, n));
  }
  for (const r of rows) {
    const text = r[1] ?? '';
    const n = readAmount(r[2]);
    if (/electricity/.test(text)) body.push(sideRow('By Electricity Charges A/c', n));
    else if (/^Paid wages/.test(text)) body.push(sideRow('By Wages A/c', n));
    else if (/^Bought office equipment/.test(text)) body.push(sideRow('By Office Equipment A/c', n));
    else if (/^Paid (.+) in cash$/.test(text)) body.push(sideRow(`By ${acc(text.replace(/^Paid | in cash$/g, ''))}`, n));
  }
  const dr = sumOf(body.map((b) => b.cells[0] ?? 0));
  return [...body, sideRow('By Balance c/d', net), totalRow(dr), sideRow('To Balance b/d', net)];
};

export const formatSimpleCashBookTemplate: Template<FormatQuestion> = {
  ...meta('A05.format-simple-cash-book', 'c5', 'format', 'medium', 5),
  generate(rng) {
    const f = pickFirm(rng);
    const b = simpleBook(rng);
    if (!cashStaysPositive(b.rows)) return null;
    return bookBody(rng, {
      prompt: rich(`Prepare the simple Cash Book of ${f.firm} for ${b.month.name} ${b.month.year}, and bring down the balance.`, [table(['Date', 'Transaction', 'Amount'], b.rows)]),
      conventions: [DATE_ORDER, 'Show each side’s total on one Total row.', WHOLE],
      hints: ['Leave out what moved no cash.', 'Receipts go on the debit side and payments on the credit side.', 'The balance is written on the credit side, then brought down on the debit side.'],
      working: [
        { title: 'Debit side', text: `${rupees(b.opening)} + ${rupees(b.receipts)} = ${rupees(b.opening + b.receipts)}` },
        { title: 'Balance', text: `${rupees(b.opening + b.receipts)} − ${rupees(b.payments)} = ${rupees(b.closing)}` },
      ],
      explanation: `The balance of ${rupees(b.closing)} is the difference between the two sides. The credit sale and the unpaid rent are left out.`,
      title: 'Cash Book',
      columns: ['Dr ₹', 'Cr ₹'],
      answer: simpleRows(b.rows),
      distractors: [`To ${acc(b.creditCustomer)}`, 'By Rent A/c', 'To Balance c/d', 'By Sales A/c'],
      errors: [
        err('By Balance c/d', 'Forgot to carry the balance down on the credit side.', 'The balance goes on the smaller side so that both sides total the same.', true),
        err(`To ${acc(b.creditCustomer)}`, 'Entered the credit sale.', 'A credit sale brings in no cash.'),
        err('By Rent A/c', 'Entered the unpaid rent.', 'Rent due but not paid moves no cash.'),
      ],
      balanced: drCrBalanced,
    });
  },
  verify(q) {
    return bookOk(q, simpleRows(q.prompt.tables?.[0]?.rows ?? []), drCrBalanced);
  },
};

// ---------------------------------------------------------------- c5: discounts

export const discountCashTemplate: Template<NumericQuestion> = {
  ...meta('A05.discount-cash-received', 'c5', 'numeric', 'easy', 2),
  generate(rng) {
    const f = pickFirm(rng);
    const due = rng.step(5000, 90000, 1000);
    const rate = rng.pick([2, 3, 5]);
    const y = (due * rate) / 100;
    const receive = rng.bool();
    const name = rng.pick(receive ? CUSTOMERS : SUPPLIERS);
    const text = receive
      ? `${name} owes ${f.firm} ${rupees(due)} and pays within the discount period, earning a cash discount of ${rate}%. How much cash does ${f.firm} receive?`
      : `${f.firm} owes ${name} ${rupees(due)} and pays within the discount period, earning a cash discount of ${rate}%. How much cash does ${f.firm} pay?`;
    return numericBody({
      prompt: rich(text),
      conventions: [NO_GST, WHOLE_ANSWER],
      hints: ['Find the discount on the amount owed.', 'Only the rest changes hands.'],
      working: [
        { title: 'Discount', text: `${rupees(due)} × ${rate}% = ${rupees(y)}` },
        { title: 'Cash', text: `${rupees(due)} − ${rupees(y)} = ${rupees(due - y)}` },
      ],
      explanation: `${rupees(due - y)} goes in the cash column and ${rupees(y)} in the discount column; together they settle ${rupees(due)}.`,
      answer: due - y,
      errors: [
        err(due, 'Ignored the discount.', 'The debt is settled for less because payment came within the discount period.', true),
        err(y, 'Gave the discount instead of the cash.', 'The discount is the part that does not change hands.'),
        err(due + y, 'Added the discount.', 'A discount reduces the cash paid.'),
      ],
    });
  },
  verify(q) {
    const [due] = rupeesIn(q.prompt.text);
    const r = /discount of (\d+)%/.exec(q.prompt.text);
    return due !== undefined && r !== null && near(q.answer, (due * (100 - Number(r[1]))) / 100);
  },
};

export const mcqTradeVsCashTemplate: Template<McqQuestion> = {
  ...meta('A05.mcq-trade-vs-cash-discount', 'c5', 'mcq', 'medium', 2),
  generate(rng) {
    const f = pickFirm(rng);
    const c = rng.pick(CUSTOMERS);
    const list = rng.step(10000, 200000, 10000);
    const t = rng.pick([5, 10, 20]);
    const cd = rng.pick([2, 3, 5]);
    const sales = (list * (100 - t)) / 100;
    const allowed = (sales * cd) / 100;
    const show = (s: number, a: number) => `Sales A/c ${rupees(s)}; Discount Allowed A/c ${rupees(a)}`;
    const tradeAmount = list - sales;
    return mcqBody(rng, {
      prompt: { text: `${f.firm} sold goods with a list price of ${rupees(list)} on credit to ${c}, at ${t}% trade discount, with a further ${cd}% cash discount for payment within 10 days. ${c} paid within 10 days. What amounts reach Sales A/c and Discount Allowed A/c?` },
      conventions: [NO_GST, SEPARATE_DISCOUNTS, 'Cash discount is worked out on the amount the customer owes.'],
      hints: ['Trade discount never reaches a ledger account.', 'Cash discount is on the amount owed after trade discount.'],
      working: [
        { title: 'Sales', text: `${rupees(list)} − ${t}% = ${rupees(sales)}` },
        { title: 'Cash discount', text: `${rupees(sales)} × ${cd}% = ${rupees(allowed)}` },
      ],
      explanation: `Trade discount reduces the invoice, so Sales A/c gets ${rupees(sales)}. Cash discount is earned on payment, so it is recorded: ${rupees(allowed)} to Discount Allowed A/c.`,
      correct: show(sales, allowed),
      errors: [
        err(show(list, tradeAmount + allowed), 'Recorded trade discount in Discount Allowed A/c.', 'Trade discount is taken off the invoice and is not recorded in any ledger account.', true),
        err(show(sales, (list * cd) / 100), 'Worked out cash discount on the list price.', 'The customer owes only the amount after trade discount.'),
        err(show(list, tradeAmount), 'Recorded only the trade discount.', 'Trade discount is not recorded; the cash discount is.'),
        err(show(sales - allowed, allowed), 'Took the cash discount off sales as well.', 'Cash discount does not change the sale; it has its own account.'),
      ],
    });
  },
  verify(q) {
    const [list] = rupeesIn(q.prompt.text);
    const t = /at (\d+)% trade/.exec(q.prompt.text);
    const c = /further (\d+)% cash/.exec(q.prompt.text);
    if (list === undefined || t === null || c === null) return false;
    const sales = (list * (100 - Number(t[1]))) / 100;
    return mcqOk(q, `Sales A/c ${rupees(sales)}; Discount Allowed A/c ${rupees((sales * Number(c[1])) / 100)}`);
  },
};

export const tfCashBookTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A05.tf-cash-book',
  conceptId: 'c5',
  difficulty: 'easy',
  hints: ['Is the Cash Book also an account?', 'Which columns are memorandum only?'],
  items: [
    (f) => tf(`The Cash Book of ${f.firm} is a book of first entry and, at the same time, does the work of a ledger account.`, true, 'Cash transactions are first recorded in it, and it also serves as the cash and bank accounts, so its balances go straight to the trial balance.', 'Thought a book can only be one or the other.'),
    (f) => tf(`The Cash Book of ${f.firm} is only a subsidiary book.`, false, 'It also serves as the cash and bank accounts, so it is a principal book too.', 'Forgot that the Cash Book takes the place of the ledger accounts for cash and bank.'),
    (f) => tf(`The discount columns of the Cash Book of ${f.firm} are balanced at the end of the month.`, false, 'Discount columns are only totalled; each total goes to its own discount account.', 'Treated the discount columns like the cash column.'),
    (f) => tf(`The discount columns of the Cash Book of ${f.firm} are totalled but not balanced.`, true, 'They are memorandum columns, and each total is posted to its own discount account.', 'Treated the discount columns like the cash column.'),
    (f) => tf(`A two-column Cash Book of ${f.firm} may hold cash and discount columns, or cash and bank columns.`, true, 'Either pair makes a two-column Cash Book.', 'Thought only one pair of columns is allowed.'),
    (f) => tf(`Trade discount shown on the invoices of ${f.firm} is entered in the discount column of its Cash Book.`, false, 'It records cash discount. Trade discount is taken off the invoice and is not recorded in the accounts.', 'Mixed up trade discount and cash discount.'),
    (f) => tf(`Credit sales of ${f.firm} are recorded in its Cash Book.`, false, 'The Cash Book records only cash and bank transactions.', 'Thought every sale goes through the Cash Book.'),
  ],
  judge: [
    [/does the work of a ledger account/, true],
    [/only a subsidiary book/, false],
    [/are balanced at the end/, false],
    [/totalled but not balanced/, true],
    [/may hold cash and discount columns/, true],
    [/Trade discount shown on the invoices/, false],
    [/Credit sales of/, false],
  ],
});

// ---------------------------------------------------------------- c7: posting

export const entrySettleTemplate: Template<EntryQuestion> = {
  ...meta('A05.entry-settle-with-discount', 'c7', 'entry', 'easy', 2),
  generate(rng): Body<EntryQuestion> | null {
    const f = pickFirm(rng);
    const due = rng.step(5000, 80000, 1000);
    const rate = rng.pick([2, 5]);
    const y = (due * rate) / 100;
    const net = due - y;
    if (rng.bool()) {
      const c = rng.pick(CUSTOMERS);
      return entryWithSlips(rng, {
        prompt: rich(`${c} owes ${f.firm} ${rupees(due)} and settles the amount in cash, after a ${rate}% cash discount. Show the effect on the accounts as one entry.`),
        conventions: [SEPARATE_DISCOUNTS, WHOLE],
        hints: ['The customer’s whole debt is cleared.', 'Cash plus discount equals the debt.'],
        working: [{ title: 'Entry', text: `${AC.cash} Dr ${rupees(net)}; ${AC.discountAllowed} Dr ${rupees(y)}; ${acc(c)} Cr ${rupees(due)}` }],
        explanation: `The customer is credited with both the cash and the discount, ${rupees(due)}.`,
        answer: [line(AC.cash, 'dr', net), line(AC.discountAllowed, 'dr', y), line(acc(c), 'cr', due)],
        narration: 'Being cash received and cash discount allowed in full settlement.',
        distractors: [],
        errors: [
          err([line(AC.cash, 'dr', net), line(acc(c), 'cr', net)], 'Credited the customer with the cash only.', 'That leaves the discount as a false debt in the customer’s account.', true),
          err([line(AC.cash, 'dr', net), line(AC.discountReceived, 'dr', y), line(acc(c), 'cr', due)], 'Used the Discount Received A/c.', 'The firm allowed this discount.'),
          err([line(acc(c), 'dr', due), line(AC.cash, 'cr', net), line(AC.discountAllowed, 'cr', y)], 'Reversed the entry.', 'Cash came in, so Cash A/c is debited.'),
        ],
      });
    }
    const s = rng.pick(SUPPLIERS);
    return entryWithSlips(rng, {
      prompt: rich(`${f.firm} owes ${s} ${rupees(due)} and settles the amount by cheque, after a ${rate}% cash discount. Show the effect on the accounts as one entry.`),
      conventions: [SEPARATE_DISCOUNTS, WHOLE],
      hints: ['The firm’s whole debt is cleared.', 'Cheque plus discount equals the debt.'],
      working: [{ title: 'Entry', text: `${acc(s)} Dr ${rupees(due)}; ${AC.bank} Cr ${rupees(net)}; ${AC.discountReceived} Cr ${rupees(y)}` }],
      explanation: `The supplier is debited with both the cheque and the discount, ${rupees(due)}.`,
      answer: [line(acc(s), 'dr', due), line(AC.bank, 'cr', net), line(AC.discountReceived, 'cr', y)],
      narration: 'Being a cheque paid and cash discount received in full settlement.',
      distractors: [],
      errors: [
        err([line(acc(s), 'dr', net), line(AC.bank, 'cr', net)], 'Debited the supplier with the cheque only.', 'That leaves the discount as a false debt to the supplier.', true),
        err([line(acc(s), 'dr', due), line(AC.bank, 'cr', net), line(AC.discountAllowed, 'cr', y)], 'Used the Discount Allowed A/c.', 'The firm received this discount.'),
        err([line(AC.bank, 'dr', net), line(AC.discountReceived, 'dr', y), line(acc(s), 'cr', due)], 'Reversed the entry.', 'A cheque was paid, so Bank A/c is credited.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const [due] = rupeesIn(t);
    const r = /a (\d+)% cash discount/.exec(t);
    if (due === undefined || r === null) return false;
    const y = (due * Number(r[1])) / 100;
    const inCash = /^(.+?) owes .* settles the amount in cash/.exec(t);
    if (inCash) return entryOk(q, [line(AC.cash, 'dr', due - y), line(AC.discountAllowed, 'dr', y), line(acc(inCash[1] ?? ''), 'cr', due)]);
    const s = / owes (.+?) ₹/.exec(t)?.[1] ?? '';
    return entryOk(q, [line(acc(s), 'dr', due), line(AC.bank, 'cr', due - y), line(AC.discountReceived, 'cr', y)]);
  },
};

// ---------------------------------------------------------------- c6: three-column cash book

const CONTRA = {
  deposit: 'Bank column on the debit side and cash column on the credit side, marked C',
  withdraw: 'Cash column on the debit side and bank column on the credit side, marked C',
  personal: 'Bank column on the credit side only, against Drawings A/c',
  cashOnly: 'Cash column on the debit side only',
} as const;

export const mcqContraTemplate: Template<McqQuestion> = {
  ...meta('A05.mcq-contra-entry', 'c6', 'mcq', 'easy', 1),
  generate(rng) {
    const f = pickFirm(rng);
    const n = rng.step(2000, 50000, 500);
    const scene = rng.int(0, 2);
    const stem = [`deposited ${rupees(n)} of office cash into the bank`, `withdrew ${rupees(n)} from the bank for office use`, `withdrew ${rupees(n)} from the bank for the proprietor’s personal use`][scene] as string;
    const reason = [
      'The bank receives and is debited; cash goes out and is credited. Both sides are inside the Cash Book, so it is a contra entry.',
      'Cash comes in and is debited; the bank gives and is credited. Both sides are inside the Cash Book, so it is a contra entry.',
      'Money left the bank but did not reach office cash. Drawings A/c is the other side, so it is not a contra entry.',
    ][scene] as string;
    const correct = [CONTRA.deposit, CONTRA.withdraw, CONTRA.personal][scene] as string;
    const errors =
      scene === 2
        ? [
            err(CONTRA.withdraw, 'Treated the withdrawal as a contra entry.', 'The cash never reached the office; it was drawn for personal use.', true),
            err('Cash column on the credit side only, against Drawings A/c', 'Credited the cash column.', 'The money left the bank, so the bank column is credited.'),
            err('Bank column on the debit side only, against Drawings A/c', 'Debited the bank column.', 'A withdrawal is a payment out of the bank.'),
          ]
        : [
            err(scene === 0 ? CONTRA.withdraw : CONTRA.deposit, 'Reversed the two columns.', 'The receiver is debited and the giver is credited.', true),
            err(CONTRA.cashOnly, 'Made a one-sided entry.', 'Both cash and bank change, so both columns are used.'),
            err(CONTRA.personal, 'Treated the movement as drawings.', 'The money stayed in the business.'),
          ];
    return mcqBody(rng, {
      prompt: { text: `${f.firm} keeps a three-column Cash Book. It ${stem}. How is this entered?` },
      conventions: [],
      hints: ['Who receives, and who gives?', 'Is the other side of the entry also inside the Cash Book?'],
      working: [{ title: 'Entry', text: reason }],
      explanation: reason,
      correct,
      errors,
    });
  },
  verify(q) {
    const t = q.prompt.text;
    return mcqOk(q, /personal use/.test(t) ? CONTRA.personal : /deposited/.test(t) ? CONTRA.deposit : /for office use/.test(t) ? CONTRA.withdraw : undefined);
  },
};

export const tfChequesTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A05.tf-cheques',
  conceptId: 'c6',
  difficulty: 'medium',
  hints: ['Has money really moved through the bank?', 'Which side of the bank column shows money leaving?'],
  conventions: ['A cheque received is banked on the day received and entered in the bank column, unless the statement says otherwise.'],
  items: [
    (f) => tf(`${f.firm} receives a cheque dated ten days ahead. It enters the cheque in the Cash Book on the date of the cheque, not the date of receipt.`, true, 'A post-dated cheque cannot be presented until its date, so no receipt has taken place before then.', 'Thought a cheque is recorded when it arrives.'),
    (f) => tf(`${f.firm} receives a cheque dated ten days ahead. It enters the cheque in the Cash Book on the date of receipt.`, false, 'A post-dated cheque is recorded on the date of the cheque, because nothing has been received before then.', 'Thought a cheque is recorded when it arrives.'),
    (f) => tf(`A customer’s cheque banked by ${f.firm} is dishonoured. The amount is entered in the bank column on the credit side, against the customer’s name.`, true, 'The earlier debit to the bank is cancelled, and the customer again owes the amount.', 'Thought a dishonour is a receipt.'),
    (f) => tf(`A customer’s cheque banked by ${f.firm} is dishonoured. The amount is entered in the bank column on the debit side, against the customer’s name.`, false, 'The bank did not collect the money, so the amount goes on the credit side.', 'Thought a dishonour is a receipt.'),
    (f) => tf(`A cheque issued by ${f.firm} is not paid when presented. The amount is entered in the bank column on the debit side, against the payee’s name.`, true, 'The money did not leave the bank, so the earlier credit is cancelled.', 'Thought the entry repeats the payment.'),
    (f) => tf(`On the day a customer’s cheque arrives, ${f.firm} endorses it to a supplier, and it writes the amount in the bank column on the debit side and again on the credit side.`, false, 'A cheque passed on the same day neither enters the cash nor reaches the bank, so it goes through the Journal proper.', 'Thought every cheque passes through the Cash Book.'),
    (f) => tf(`${f.firm} enters cheques received in the cash column first. When such a cheque is paid into the bank, the entry is a contra entry.`, true, 'The cheque is treated as cash, so banking it is the same as sending cash to the bank.', 'Thought a cheque first entered as cash needs no further entry.'),
    (f) => tf(`Cash withdrawn from the bank by the proprietor of ${f.firm} for personal use is a contra entry.`, false, 'Drawings A/c is the other side, which is outside the Cash Book.', 'Thought every bank withdrawal is a contra entry.'),
    (f) => tf(`An opening overdraft of ${f.firm} is shown in the bank column on the credit side of its Cash Book.`, true, 'An overdraft is an amount owed to the bank, so it is a credit balance.', 'Thought every opening balance goes on the debit side.'),
  ],
  judge: [
    [/on the date of the cheque, not/, true],
    [/on the date of receipt/, false],
    [/dishonoured\. The amount is entered in the bank column on the credit side/, true],
    [/dishonoured\. The amount is entered in the bank column on the debit side/, false],
    [/not paid when presented/, true],
    [/endorses it/, false],
    [/cash column first/, true],
    [/personal use is a contra/, false],
    [/opening overdraft/, true],
  ],
});

export const bankBalanceTemplate: Template<NumericQuestion> = {
  ...meta('A05.bank-column-balance', 'c6', 'numeric', 'medium', 3),
  generate(rng) {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const [c1, c2] = pickNames(rng, CUSTOMERS, 2) as [string, string];
    const s = rng.pick(SUPPLIERS);
    const d = daysIn(rng, 8);
    const v = (lo: number, hi: number) => rng.step(lo, hi, 500);
    const open = v(60000, 150000);
    const [a, b, c, e, g, p, card] = [v(10000, 40000), v(10000, 30000), v(5000, 20000), v(10000, 40000), v(5000, 15000), v(2000, 8000), v(5000, 30000)];
    if (b === c) return null;
    const row = (i: number, t: string, n: number) => [dateIn(m, d[i] as number), t, rupees(n)];
    const rows = [
      [dateIn(m, 1), 'Balance at bank', rupees(open)],
      row(0, `Received a cheque from ${c1}`, a),
      row(1, 'Deposited office cash into the bank', b),
      row(2, 'Withdrew cash from the bank for office use', c),
      row(3, `Paid ${s} by cheque`, e),
      row(4, `Received a cheque from ${c2}`, g),
      row(5, `The cheque received from ${c2} was dishonoured`, g),
      row(6, 'Withdrew cash from the bank for personal use', p),
      row(7, 'Sales by debit and credit cards, with no commission charged', card),
    ];
    const answer = open + a + b - c - e + g - g - p + card;
    return numericBody({
      prompt: rich(`${f.firm} keeps a three-column Cash Book. Find the closing balance of the bank column for ${m.name} ${m.year}. The firm has no overdraft at any time in the month.`, [table(['Date', 'Transaction', 'Amount'], rows)]),
      conventions: [CHEQUES_BANKED, WHOLE_ANSWER],
      hints: ['Mark each row as bank in, bank out or no change.', 'A dishonoured cheque cancels its earlier receipt.'],
      working: [
        { title: 'Bank in', text: `${rupees(open)} + ${rupees(a)} + ${rupees(b)} + ${rupees(g)} + ${rupees(card)} = ${rupees(open + a + b + g + card)}` },
        { title: 'Bank out', text: `${rupees(c)} + ${rupees(e)} + ${rupees(g)} + ${rupees(p)} = ${rupees(c + e + g + p)}` },
        { title: 'Balance', text: rupees(answer) },
      ],
      explanation: `Card sales reach the bank like cash sales, the dishonoured cheque comes off again, and the closing balance is ${rupees(answer)}.`,
      answer,
      errors: [
        err(answer - 2 * b + 2 * c, 'Reversed the two contra entries.', 'A deposit increases the bank column and an office withdrawal reduces it.', true),
        err(answer + g, 'Ignored the dishonoured cheque.', 'The bank did not collect it, so it comes off the bank column.'),
        err(answer - card, 'Left out the card sales.', 'Card sales are credited to the seller’s bank account.'),
        err(answer + p, 'Left out the personal withdrawal.', 'Money drawn for personal use still left the bank.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    let bal = 0;
    for (const r of rows) {
      const t = r[1] ?? '';
      const n = readAmount(r[2]);
      if (/^Balance at bank|^Received a cheque|^Deposited|^Sales by/.test(t)) bal += n;
      else if (/^Withdrew|^Paid .* by cheque|dishonoured/.test(t)) bal -= n;
      else return false;
    }
    return near(q.answer, bal);
  },
};

const describeBank = (v: number) =>
  v < 0 ? `Overdraft of ${rupees(-v)}, written as To Balance c/d on the debit side` : `Favourable balance of ${rupees(v)}, written as By Balance c/d on the credit side`;

export const mcqOverdraftTemplate: Template<McqQuestion> = {
  ...meta('A05.mcq-closing-overdraft', 'c6', 'mcq', 'complex', 2),
  generate(rng) {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const od = rng.step(10000, 60000, 1000);
    const dep = rng.step(5000, 30000, 1000);
    const rec = rng.step(10000, 60000, 1000);
    const pay = dep + rec + rng.step(-5000, 40000, 1000);
    const closing = -od + dep + rec - pay;
    if (closing >= 0 || pay <= 0) return null;
    const v1 = closing + 2 * od;
    const v2 = closing - 2 * dep;
    const v3 = closing - dep;
    if ([v1, v2, v3].some((x) => x === 0 || x === closing)) return null;
    const rows = [
      ['Opening overdraft at the bank', rupees(od)],
      ['Office cash deposited into the bank', rupees(dep)],
      ['Cheques received and banked', rupees(rec)],
      ['Cheques issued and paid', rupees(pay)],
    ];
    const wrongSide = `Overdraft of ${rupees(-closing)}, written as By Balance c/d on the credit side`;
    return mcqBody(rng, {
      prompt: rich(`From these figures for the bank column of the three-column Cash Book of ${f.firm} for ${m.name} ${m.year}, what is the closing position, and how is it written when the column is balanced?`, [table(['Item', 'Amount'], rows)]),
      conventions: [WHOLE],
      hints: ['An opening overdraft sits on the credit side.', 'If the credit side is larger, the balance is written on the debit side.'],
      working: [
        { title: 'Debit side', text: `${rupees(dep)} + ${rupees(rec)} = ${rupees(dep + rec)}` },
        { title: 'Credit side', text: `${rupees(od)} + ${rupees(pay)} = ${rupees(od + pay)}` },
        { title: 'Difference', text: `${rupees(od + pay)} − ${rupees(dep + rec)} = ${rupees(-closing)}, written on the debit side` },
      ],
      explanation: `The credit side is larger by ${rupees(-closing)}, so the firm owes the bank. The balance is written on the debit side as To Balance c/d and brought down on the credit side.`,
      correct: describeBank(closing),
      errors: [
        err(wrongSide, 'Wrote the balance on the larger side.', 'A balancing figure goes on the smaller side, which here is the debit side.', true),
        err(describeBank(v1), 'Treated the opening overdraft as money in the bank.', 'An overdraft is owed to the bank, so it opens on the credit side.'),
        err(describeBank(v2), 'Treated the deposit as money out.', 'Cash deposited into the bank is a receipt in the bank column.'),
        err(describeBank(v3), 'Left out the contra deposit.', 'A contra entry still changes the bank column.'),
      ],
    });
  },
  verify(q) {
    const n = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    const [od, dep, rec, pay] = n as [number, number, number, number];
    return n.length === 4 && mcqOk(q, describeBank(dep + rec - od - pay));
  },
};

export const gstInclusiveTemplate: Template<NumericQuestion> = {
  ...meta('A05.gst-inclusive-cash-sale', 'c6', 'numeric', 'medium', 3),
  generate(rng) {
    const f = pickFirm(rng);
    const c = rng.pick(CUSTOMERS);
    const rate = rng.pick([12, 18]);
    const sale = 5000 * rng.int(1, 30);
    if (sale === 80000) return null;
    const gst = (sale * rate) / 100;
    const total = sale + gst;
    return numericBody({
      prompt: rich(`${f.firm} received ${rupees(total)} in cash from ${c} for goods sold. This amount includes CGST and SGST at ${rate / 2}% each. What amount is credited to the Sales A/c?`),
      conventions: ['Sales are recorded without GST; GST goes to its own output accounts.', GST_RATE, WHOLE_ANSWER],
      hints: [`The amount received is ${100 + rate}% of the sale value.`, `Multiply by 100 and divide by ${100 + rate}.`],
      working: [
        { title: 'Sales', text: `${rupees(total)} × 100 ÷ ${100 + rate} = ${rupees(sale)}` },
        { title: 'Check', text: `${rupees(sale)} + ${rate}% = ${rupees(total)}` },
      ],
      explanation: `The ${rupees(total)} already includes GST, so the sale value is ${rupees(sale)}. CGST and SGST of ${rupees(gst / 2)} each go to their output accounts.`,
      answer: sale,
      errors: [
        err(total, 'Credited the full amount to sales.', 'GST collected is owed to the government; it is not sales.', true),
        err((total * (100 - rate)) / 100, `Took ${rate}% off the amount received.`, 'The rate applies to the sale value, not to the amount that already includes GST.'),
        err(sale + gst / 2, 'Took out only one of the two taxes.', 'Both CGST and SGST are inside the amount received.'),
      ],
    });
  },
  verify(q) {
    const [total] = rupeesIn(q.prompt.text);
    const r = /at (\d+)% each/.exec(q.prompt.text);
    return total !== undefined && r !== null && near(q.answer, (total * 100) / (100 + 2 * Number(r[1])));
  },
};

// ---------------------------------------------------------------- format: three-column cash book

const THREE = ['Discount ₹', 'Cash ₹', 'Bank ₹'];
const TOTAL_DR = 'Total of debit side';
const TOTAL_CR = 'Total of credit side';

const cells = (disc: number | null, cash: number | null, bank: number | null): (number | null)[] => [disc, cash, bank];

/** Each side adds to its total, and the cash and bank totals agree across the two sides. */
function threeBalanced(rows: FormatRow[]): boolean {
  const at = rows.findIndex((r) => r.subtotal === true);
  const dr = rows[at];
  const cr = rows[at + 1];
  if (dr?.label !== TOTAL_DR || cr?.label !== TOTAL_CR) return false;
  const body = rows.slice(0, at);
  const sum = (prefix: string, i: number) => sumOf(body.filter((r) => r.label.startsWith(prefix)).map((r) => r.cells[i] ?? 0));
  return (
    [0, 1, 2].every((i) => near(sum('To ', i), dr.cells[i] ?? 0) && near(sum('By ', i), cr.cells[i] ?? 0)) &&
    near(dr.cells[1] ?? NaN, cr.cells[1] ?? NaN) &&
    near(dr.cells[2] ?? NaN, cr.cells[2] ?? NaN)
  );
}

/** Rebuild the Cash Book from the printed transactions, by the wording of each row. */
function threeRowsFrom(rows: string[][]): FormatRow[] | null {
  const to: FormatRow[] = [];
  const by: FormatRow[] = [];
  let cash = 0;
  let bank = 0;
  const full = (t: string) => rupeesIn(t)[0] ?? NaN;
  for (const r of rows) {
    const t = r[1] ?? '';
    const n = readAmount(r[2]);
    let m: RegExpExecArray | null;
    if (/^Cash in hand/.test(t)) {
      cash += n;
    } else if (/^Balance at bank/.test(t)) {
      bank += n;
    } else if (/^Overdraft at bank/.test(t)) {
      bank -= n;
    } else if (/^Cash sales/.test(t)) {
      to.push({ label: 'To Sales A/c', cells: cells(null, n, null) });
      cash += n;
    } else if (/^Sales by debit and credit cards/.test(t)) {
      to.push({ label: 'To Sales A/c', cells: cells(null, null, n) });
      bank += n;
    } else if (/^Deposited office cash/.test(t)) {
      to.push({ label: 'To Cash A/c', cells: cells(null, null, n) });
      by.push({ label: 'By Bank A/c', cells: cells(null, n, null) });
      cash -= n;
      bank += n;
    } else if (/for office use/.test(t)) {
      to.push({ label: 'To Bank A/c', cells: cells(null, n, null) });
      by.push({ label: 'By Cash A/c', cells: cells(null, null, n) });
      cash += n;
      bank -= n;
    } else if (/for personal use/.test(t)) {
      by.push({ label: 'By Drawings A/c', cells: cells(null, null, n) });
      bank -= n;
    } else if ((m = /^Received a cheque from (.+?) in full settlement of/.exec(t))) {
      to.push({ label: `To ${acc(m[1] ?? '')}`, cells: cells(full(t) - n, null, n) });
      bank += n;
    } else if ((m = /^Received cash from (.+?) in full settlement of/.exec(t))) {
      to.push({ label: `To ${acc(m[1] ?? '')}`, cells: cells(full(t) - n, n, null) });
      cash += n;
    } else if ((m = /^Received a cheque from (.+?) on account/.exec(t))) {
      to.push({ label: `To ${acc(m[1] ?? '')}`, cells: cells(null, null, n) });
      bank += n;
    } else if ((m = /^Paid (.+?) by cheque in full settlement of/.exec(t))) {
      by.push({ label: `By ${acc(m[1] ?? '')}`, cells: cells(full(t) - n, null, n) });
      bank -= n;
    } else if (/^Paid salaries in cash/.test(t)) {
      by.push({ label: 'By Salaries A/c', cells: cells(null, n, null) });
      cash -= n;
    } else if ((m = /^The cheque from (.+?) was dishonoured/.exec(t))) {
      by.push({ label: `By ${acc(m[1] ?? '')}`, cells: cells(null, null, n) });
      bank -= n;
    } else if (/commission/.test(t)) {
      by.push({ label: 'By Commission A/c', cells: cells(null, null, n) });
      bank -= n;
    } else {
      return null;
    }
  }
  const openCash = readAmount(rows[0]?.[2]);
  const openBank = readAmount(rows[1]?.[2]);
  const overdrawn = /^Overdraft/.test(rows[1]?.[1] ?? '');
  const head: FormatRow[] = overdrawn
    ? [{ label: 'To Balance b/d', cells: cells(null, openCash, null), given: true }]
    : [{ label: 'To Balance b/d', cells: cells(null, openCash, openBank), given: true }];
  const byHead: FormatRow[] = overdrawn ? [{ label: 'By Balance b/d', cells: cells(null, null, openBank), given: true }] : [];
  const close: FormatRow[] =
    bank < 0
      ? [
          { label: 'To Balance c/d', cells: cells(null, null, -bank) },
          { label: 'By Balance c/d', cells: cells(null, cash, null) },
        ]
      : [{ label: 'By Balance c/d', cells: cells(null, cash, bank) }];
  const body = [...head, ...to, ...byHead, ...by, ...close];
  const total = (prefix: string, i: number) => sumOf(body.filter((r) => r.label.startsWith(prefix)).map((r) => r.cells[i] ?? 0));
  const tot = (label: string, prefix: string): FormatRow => ({ label, cells: [total(prefix, 0), total(prefix, 1), total(prefix, 2)], subtotal: true });
  const again: FormatRow[] =
    bank < 0
      ? [
          { label: 'To Balance b/d', cells: cells(null, cash, null) },
          { label: 'By Balance b/d', cells: cells(null, null, -bank) },
        ]
      : [{ label: 'To Balance b/d', cells: cells(null, cash, bank) }];
  return [...body, tot(TOTAL_DR, 'To '), tot(TOTAL_CR, 'By '), ...again];
}

export const formatThreeColumnTemplate: Template<FormatQuestion> = {
  ...meta('A05.format-three-column', 'c6', 'format', 'complex', 10),
  generate(rng) {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const [c1, c2, c3] = pickNames(rng, CUSTOMERS, 3) as [string, string, string];
    const s = rng.pick(SUPPLIERS);
    const d = daysIn(rng, 12);
    const v = (lo: number, hi: number) => rng.step(lo, hi, 500);
    const k = (lo: number, hi: number) => rng.step(lo, hi, 1000);
    const openCash = v(8000, 25000);
    const overdrawn = rng.bool(0.3);
    const openBank = overdrawn ? v(5000, 20000) : v(20000, 80000);
    const dueC1 = k(10000, 50000);
    const dueS = k(10000, 50000);
    const dueC2 = k(5000, 30000);
    const rate = rng.pick([2, 5]);
    const netC1 = (dueC1 * (100 - rate)) / 100;
    const netS = (dueS * (100 - rate)) / 100;
    const netC2 = (dueC2 * (100 - rate)) / 100;
    const sales = v(20000, 60000);
    const deposit = v(10000, 25000);
    const cheque = v(4000, 20000);
    const salaries = v(5000, 15000);
    const card = k(10000, 50000);
    const cardRate = rng.pick([1, 2]);
    const commission = (card * cardRate) / 100;
    const office = v(3000, 12000);
    const personal = v(2000, 8000);
    const row = (i: number, t: string, n: number) => [dateIn(m, d[i] as number), t, rupees(n)];
    const rows = [
      [dateIn(m, 1), 'Cash in hand', rupees(openCash)],
      [dateIn(m, 1), overdrawn ? 'Overdraft at bank' : 'Balance at bank', rupees(openBank)],
      row(0, 'Cash sales', sales),
      row(1, 'Deposited office cash into the bank', deposit),
      row(2, `Received a cheque from ${c1} in full settlement of ${rupees(dueC1)}`, netC1),
      row(3, `Paid ${s} by cheque in full settlement of ${rupees(dueS)}`, netS),
      row(4, `Received cash from ${c2} in full settlement of ${rupees(dueC2)}`, netC2),
      row(5, `Received a cheque from ${c3} on account`, cheque),
      row(6, 'Paid salaries in cash', salaries),
      row(7, 'Sales by debit and credit cards', card),
      row(8, `The cheque from ${c3} was dishonoured`, cheque),
      row(9, 'Withdrew cash from the bank for office use', office),
      row(10, 'Withdrew cash from the bank for personal use', personal),
      row(11, `Bank charged commission on the card sales at ${cardRate}%`, commission),
    ];
    const answer = threeRowsFrom(rows);
    if (answer === null) return null;
    // Cash is lowest just after the salaries, so the cash column stays positive throughout.
    if (openCash + sales - deposit <= 0 || openCash + sales - deposit + netC2 - salaries <= 0) return null;
    const closeCash = openCash + sales - deposit + netC2 - salaries + office;
    const closeBank = (overdrawn ? -openBank : openBank) + deposit + netC1 - netS + cheque + card - cheque - office - personal - commission;
    if (closeBank === 0) return null;
    const body = bookBody(rng, {
      prompt: rich(`Prepare the three-column Cash Book of ${f.firm} for ${m.name} ${m.year} and balance it. The amount shown for each settlement is what actually changed hands.`, [table(['Date', 'Transaction', 'Amount'], rows)]),
      conventions: [SIDE_BY_LABEL, DATE_ORDER, CHEQUES_BANKED, 'Discount columns are totalled, not balanced.', 'Show each side’s totals on its own total row.', NO_GST, WHOLE],
      hints: ['Enter the opening balances first; an overdraft sits on the credit side.', 'For each settlement, the amount paid goes in cash or bank, and the rest of the debt in the discount column.', 'A contra entry uses one row on each side.'],
      working: [
        { title: 'Closing cash', text: rupees(closeCash) },
        { title: 'Closing bank', text: closeBank < 0 ? `Overdraft ${rupees(-closeBank)}, written as To Balance c/d` : `${rupees(closeBank)}, written as By Balance c/d` },
        { title: 'Discount columns', text: `Allowed ${rupees(dueC1 - netC1 + dueC2 - netC2)}; received ${rupees(dueS - netS)}. Both are totalled only.` },
      ],
      explanation: 'Contra entries use both sides, the dishonoured cheque goes on the credit side of the bank column, and the personal withdrawal goes against Drawings A/c. Commission on card sales is a selling expense paid through the bank.',
      title: 'Cash Book',
      columns: THREE,
      answer,
      distractors: ['By Purchases A/c', 'To Discount Allowed A/c', 'By Discount Received A/c', 'To Drawings A/c', 'By Sales A/c', TOTAL_DR, TOTAL_CR],
      alternatives: {
        'To Bank A/c': ['To Bank A/c (C)', 'To Bank'],
        'By Bank A/c': ['By Bank A/c (C)', 'By Bank'],
        'To Cash A/c': ['To Cash A/c (C)', 'To Cash'],
        'By Cash A/c': ['By Cash A/c (C)', 'By Cash'],
      },
      errors: [
        err('By Drawings A/c', 'Treated the personal withdrawal as a contra entry.', 'The cash never reached the office, so only the bank column changes, against Drawings A/c.', true),
        err('To Cash A/c', 'Reversed a contra entry.', 'The receiver is debited: a deposit goes on the debit side of the bank column.'),
        err(TOTAL_DR, 'Balanced the discount column.', 'Discount columns are only totalled.'),
      ],
      balanced: threeBalanced,
    });
    if (body === null) return null;
    // Offer both overdraft labels every time, so the list does not show which way the bank closes.
    const labels = [...new Set([...body.labels, 'To Balance c/d', 'By Balance b/d'])];
    return { ...body, labels: rng.shuffle(labels) };
  },
  verify(q) {
    const expected = threeRowsFrom(q.prompt.tables?.[0]?.rows ?? []);
    return expected !== null && bookOk(q, expected, threeBalanced);
  },
};

// ---------------------------------------------------------------- long answer

export const longCashBookTemplate: Template<LongQuestion> = longTemplate({
  id: 'A05.long-cash-book',
  conceptId: 'c6',
  difficulty: 'medium',
  prompts: [
    (f) => `${f.firm} is choosing a form of Cash Book. Explain the kinds of Cash Book, why a Cash Book is both a subsidiary book and a principal book, and the advantages of a three-column Cash Book.`,
    (f) => `The bookkeeper of ${f.firm} asks what a three-column Cash Book would add. Explain the kinds of Cash Book, why a Cash Book is both a subsidiary book and a principal book, and the advantages of the three-column form.`,
  ],
  steps: [
    'Kinds: a simple Cash Book has one amount column on each side; a two-column book adds a discount or a bank column; a three-column book has discount, cash and bank columns.',
    'Subsidiary book: cash and bank transactions are first recorded here, and ledger accounts are prepared from it.',
    'Principal book: it also serves as the cash and bank accounts, and its balances go straight to the trial balance.',
    'Advantage: cash and bank accounts are written up together, so contra entries complete the double entry inside the Cash Book and can be cross-checked.',
    'Advantage: cash in hand and bank balance can be found quickly, with no separate bank account in the ledger.',
  ],
  checks: [/^Kinds/, /^Subsidiary book/, /^Principal book/, /contra entries/, /cash in hand/i],
  hints: ['Start with the columns of each kind.', 'Say what makes it subsidiary, then what makes it principal.'],
  working: 'Take the kinds first, then the two roles of the Cash Book, then the two advantages.',
  explanation: 'The Cash Book is a book of first record that also does the work of the cash and bank accounts. The three-column form brings both together and handles contra entries inside the Cash Book.',
});

export const cashTemplates: Template[] = [
  entryOpeningTemplate,
  simpleCashBalanceTemplate,
  formatSimpleCashBookTemplate,
  discountCashTemplate,
  mcqTradeVsCashTemplate,
  tfCashBookTemplate,
  entrySettleTemplate,
  mcqContraTemplate,
  tfChequesTemplate,
  bankBalanceTemplate,
  mcqOverdraftTemplate,
  gstInclusiveTemplate,
  formatThreeColumnTemplate,
  longCashBookTemplate,
] as Template[];
