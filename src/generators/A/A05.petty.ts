/**
 * A05 templates, part 3: petty cash on the imprest system, and sales through debit and credit cards.
 * Each `verify` adds up the printed table again.
 */
import type { EntryLine, EntryQuestion, FormatQuestion, FormatRow, NumericQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AC,
  DATE_ORDER,
  NO_GST,
  WHOLE,
  WHOLE_ANSWER,
  bookBody,
  bookOk,
  dateIn,
  daysIn,
  drCrBalanced,
  entryOk,
  entryWithSlips,
  err,
  line,
  meta,
  near,
  numericBody,
  pickFirm,
  pickMonth,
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

const HEADS = ['Conveyance', 'Postage', 'Stationery', 'Cartage'] as const;
type Head = (typeof HEADS)[number];

const IMPREST = 'Petty cash is kept on the imprest system: the petty cashier is paid back exactly what was spent.';

interface Voucher {
  day: number;
  head: Head;
  amount: number;
}

function vouchers(rng: Rng, n: number): Voucher[] {
  const days = daysIn(rng, n);
  return days.map((day, i) => ({ day, head: HEADS[i % HEADS.length] as Head, amount: rng.step(40, 900, 10) }));
}

const voucherTable = (m: Month, vs: Voucher[]) => table(['Date', 'Paid for', 'Amount'], vs.map((v) => [dateIn(m, v.day), v.head, rupees(v.amount)]));
const totalsByHead = (vs: { head: string; amount: number }[]) => HEADS.map((h) => [h, sumOf(vs.filter((v) => v.head === h).map((v) => v.amount))] as const);
const fromTable = (rows: string[][]) => rows.map((r) => ({ head: r[1] ?? '', amount: readAmount(r[2]) }));

export const pettyReimbursementTemplate: Template<NumericQuestion> = {
  ...meta('A05.petty-reimbursement', 'c8', 'numeric', 'easy', 2),
  generate(rng) {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const imprest = rng.step(4000, 10000, 500);
    const vs = vouchers(rng, 5);
    const spent = sumOf(vs.map((v) => v.amount));
    const left = imprest - spent;
    if (left <= 0 || left === spent) return null;
    return numericBody({
      prompt: rich(`The petty cashier of ${f.firm} began the period in ${m.name} ${m.year} with an imprest of ${rupees(imprest)} and made the payments below. How much does the main cashier pay at the end of the period?`, [voucherTable(m, vs)]),
      conventions: [IMPREST, WHOLE_ANSWER],
      hints: ['Add up what was spent.', 'The reimbursement brings the petty cash back to the imprest.'],
      working: [
        { title: 'Spent', text: rupees(spent) },
        { title: 'Check', text: `${rupees(left)} in hand + ${rupees(spent)} = ${rupees(imprest)}` },
      ],
      explanation: `The petty cashier is paid back what was spent, ${rupees(spent)}, which restores the imprest of ${rupees(imprest)}.`,
      answer: spent,
      errors: [
        err(left, 'Paid the balance left in hand.', 'The reimbursement equals the amount spent, not the amount left.', true),
        err(imprest, 'Paid the full imprest again.', 'The cashier still holds the unspent balance.'),
        err(imprest + spent, 'Added the spending to the imprest.', 'That would leave the cashier with more than the fixed sum.'),
      ],
    });
  },
  verify(q) {
    return near(q.answer, sumOf((q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[2]))));
  },
};

const tf = (statement: string, answer: boolean, reason: string, mistake: string, why = reason): TfItem => ({ statement, answer, reason, mistake, why });

export const tfPettyTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A05.tf-petty-cash',
  conceptId: 'c8',
  difficulty: 'easy',
  hints: ['Is the balance still the firm’s money?', 'What brings the petty cashier back to the fixed sum?'],
  items: [
    (f) => tf(`The balance with the petty cashier of ${f.firm} is an asset.`, true, 'It is cash the firm still holds, so it is shown as part of the cash balance.', 'Treated petty cash as an expense.'),
    (f) => tf(`The balance with the petty cashier of ${f.firm} is an expense.`, false, 'It is cash still held. Only the amounts spent are expenses.', 'Treated petty cash as an expense.'),
    (f) => tf(`On the imprest system, the petty cashier of ${f.firm} is paid back the amount spent in the period.`, true, 'That restores the fixed sum for the next period.', 'Thought the full imprest is paid each time.'),
    (f) => tf(`On the imprest system, the petty cashier of ${f.firm} is handed the full imprest again at the start of each period.`, false, 'Only the amount spent is paid back, which restores the fixed sum.', 'Thought the full imprest is paid each time.'),
    (f) => tf(`The petty cashier of ${f.firm} may accept cash from customers.`, false, 'A petty cashier receives cash only as reimbursement from the main cashier.', 'Thought a petty cashier works like the main cashier.'),
    (f) => tf(`Petty Cash A/c of ${f.firm} is debited when money is given to the petty cashier.`, true, 'The petty cashier now holds that money, so the account is debited.', 'Thought handing over the money is already an expense.'),
    (f) => tf(`Reimbursement to the petty cashier of ${f.firm} should be supported by vouchers for the payments made.`, true, 'The petty cashier’s statement of payments is backed by documents, and the reimbursement is limited to actual payments.', 'Thought small payments need no evidence.'),
  ],
  judge: [
    [/is an asset/, true],
    [/is an expense/, false],
    [/paid back the amount spent/, true],
    [/full imprest again/, false],
    [/accept cash from customers/, false],
    [/is debited when money is given/, true],
    [/supported by vouchers/, true],
  ],
});

// ---------------------------------------------------------------- format: petty cash book

function pettyRows(imprest: number, vs: { head: string; amount: number }[]): FormatRow[] {
  const heads = totalsByHead(vs);
  const spent = sumOf(heads.map(([, n]) => n));
  const left = imprest - spent;
  return [
    sideRow('To Cash A/c', imprest),
    ...heads.filter(([, n]) => n > 0).map(([h, n]) => sideRow(`By ${h} A/c`, n)),
    sideRow('By Balance c/d', left),
    totalRow(imprest),
    sideRow('To Balance b/d', left),
    sideRow('To Cash A/c', spent),
  ];
}

export const formatPettyTemplate: Template<FormatQuestion> = {
  ...meta('A05.format-petty-cash-book', 'c8', 'format', 'medium', 5),
  generate(rng) {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const imprest = rng.step(4000, 10000, 500);
    const vs = vouchers(rng, 7);
    const spent = sumOf(vs.map((v) => v.amount));
    if (imprest <= spent) return null;
    return bookBody(rng, {
      prompt: rich(`${f.firm} gave its petty cashier an imprest of ${rupees(imprest)} in cash at the start of ${m.name} ${m.year}, and the payments below were made. Prepare the Petty Cash Book, with one payment row for each head, balance it, and show the reimbursement received from the main cashier at the start of the next period.`, [voucherTable(m, vs)]),
      conventions: [IMPREST, DATE_ORDER, 'Show the receipts and payments totals on one Total row.', WHOLE],
      hints: ['Add the payments under each head.', 'The balance is imprest less total payments.', 'The next period opens with the balance, then the reimbursement.'],
      working: [
        ...totalsByHead(vs).map(([h, n]) => ({ title: h, text: rupees(n) })),
        { title: 'Balance', text: `${rupees(imprest)} − ${rupees(spent)} = ${rupees(imprest - spent)}` },
        { title: 'Reimbursement', text: `${rupees(spent)}, which restores the imprest of ${rupees(imprest)}` },
      ],
      explanation: `Each head’s total is later debited to its own account. The balance of ${rupees(imprest - spent)} plus the reimbursement of ${rupees(spent)} restores the imprest.`,
      title: 'Petty Cash Book',
      columns: ['Receipts ₹', 'Payments ₹'],
      answer: pettyRows(imprest, vs),
      distractors: ['By Cash A/c', 'To Conveyance A/c', 'By Petty Cash A/c'],
      errors: [
        err('To Cash A/c', 'Reimbursed the balance in hand.', 'The reimbursement equals the amount spent.', true),
        err('By Balance c/d', 'Carried down the amount spent.', 'The balance is what is left in hand.'),
        err('By Cash A/c', 'Showed the imprest as a payment.', 'Money from the main cashier is a receipt of the petty cashier.'),
      ],
      balanced: drCrBalanced,
    });
  },
  verify(q) {
    const [imprest] = rupeesIn(q.prompt.text);
    return imprest !== undefined && bookOk(q, pettyRows(imprest, fromTable(q.prompt.tables?.[0]?.rows ?? [])), drCrBalanced);
  },
};

export const entryPettyAnalysisTemplate: Template<EntryQuestion> = {
  ...meta('A05.entry-petty-analysis', 'c8', 'entry', 'medium', 3),
  generate(rng): Body<EntryQuestion> | null {
    const f = pickFirm(rng);
    const heads = HEADS.map((h) => [h, rng.step(200, 2500, 50)] as const);
    const total = sumOf(heads.map(([, n]) => n));
    const drs: EntryLine[] = heads.map(([h, n]) => line(`${h} A/c`, 'dr', n));
    return entryWithSlips(rng, {
      prompt: rich(`The analysis columns of the Petty Cash Book of ${f.firm} show the totals below for the period. Pass the journal entry that records these payments in the ledger.`, [
        table(['Column', 'Total'], heads.map(([h, n]) => [h, rupees(n)])),
      ]),
      conventions: ['The ledger has a Petty Cash A/c, and the Petty Cash Book is posted by a journal entry.', WHOLE],
      hints: ['Each expense column is debited to its own account.', 'The money came out of petty cash, not the main cash.'],
      working: [{ title: 'Entry', text: `Debit each head; credit ${AC.pettyCash} with ${rupees(total)}.` }],
      explanation: `Each expense is debited to its own account, and Petty Cash A/c, which held the money, is credited with ${rupees(total)}.`,
      answer: [...drs, line(AC.pettyCash, 'cr', total)],
      narration: 'Being the analysis of the Petty Cash Book for the period.',
      distractors: [],
      errors: [
        err([...drs, line(AC.cash, 'cr', total)], 'Credited Cash A/c.', 'The payments came out of petty cash. Cash A/c changes only when the main cashier hands money over.', true),
        err([line(AC.pettyCash, 'dr', total), ...heads.map(([h, n]) => line(`${h} A/c`, 'cr', n))], 'Reversed the entry.', 'Expenses are debited and the petty cash is reduced.'),
        err([line('Sundry Expenses A/c', 'dr', total), line(AC.pettyCash, 'cr', total)], 'Debited all the heads to one account.', 'The purpose of the columns is to debit each head to its own account.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const drs = rows.map((r) => line(`${r[0] ?? ''} A/c`, 'dr', readAmount(r[1])));
    return entryOk(q, [...drs, line(AC.pettyCash, 'cr', sumOf(drs.map((l) => l.amount)))]);
  },
};

// ---------------------------------------------------------------- c9: card sales

export const cardNetTemplate: Template<NumericQuestion> = {
  ...meta('A05.card-net-receipt', 'c9', 'numeric', 'medium', 3),
  generate(rng) {
    const f = pickFirm(rng);
    const debit = rng.step(10000, 60000, 1000);
    const credit = rng.step(10000, 60000, 1000);
    const cash = rng.step(5000, 30000, 1000);
    const rate = rng.pick([1, 2, 3]);
    const cards = debit + credit;
    const commission = (cards * rate) / 100;
    const answer = cards - commission;
    return numericBody({
      prompt: rich(`During a week, ${f.firm} made the sales below. The bank charges commission of ${rate}% on card sales and debits it at once. By how much do these sales increase the bank column of the Cash Book?`, [
        table(['Sales by', 'Amount'], [['Debit card', rupees(debit)], ['Credit card', rupees(credit)], ['Cash, kept in the office', rupees(cash)]]),
      ]),
      conventions: [NO_GST, 'The commission rate is the one stated in the question.', WHOLE_ANSWER],
      hints: ['Card sales go to the bank; office cash does not.', 'Commission comes off card sales only.'],
      working: [
        { title: 'Card sales', text: `${rupees(debit)} + ${rupees(credit)} = ${rupees(cards)}` },
        { title: 'Commission', text: `${rupees(cards)} × ${rate}% = ${rupees(commission)}` },
        { title: 'Net', text: `${rupees(cards)} − ${rupees(commission)} = ${rupees(answer)}` },
      ],
      explanation: `A card sale is treated like a cash sale received through the bank, and the commission is a selling expense: ${rupees(answer)} net.`,
      answer,
      errors: [
        err(cards, 'Left out the commission.', 'The bank debits its commission at once.', true),
        err(cards + cash - ((cards + cash) * rate) / 100, 'Treated the office cash as a card sale.', 'Cash kept in the office goes to the cash column and bears no commission.'),
        err(commission, 'Gave the commission instead of the net increase.', 'The commission is the part the bank keeps.'),
        err(cards + commission, 'Added the commission.', 'Commission is a charge, so it reduces the bank balance.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const r = /commission of (\d+)%/.exec(q.prompt.text);
    const cards = readAmount(rows[0]?.[1]) + readAmount(rows[1]?.[1]);
    return r !== null && near(q.answer, (cards * (100 - Number(r[1]))) / 100);
  },
};

export const entryCardSaleTemplate: Template<EntryQuestion> = {
  ...meta('A05.entry-card-sale', 'c9', 'entry', 'medium', 3),
  generate(rng): Body<EntryQuestion> | null {
    const f = pickFirm(rng);
    const sales = rng.step(20000, 200000, 1000);
    const rate = rng.pick([1, 2, 3]);
    const c = (sales * rate) / 100;
    const net = sales - c;
    return entryWithSlips(rng, {
      prompt: rich(`${f.firm} sold goods for ${rupees(sales)} to customers paying by debit and credit cards. The bank credited the amount and at once charged commission of ${rate}%. Pass one combined journal entry.`),
      conventions: [NO_GST, 'Record the sale and the commission in one combined entry.', WHOLE],
      hints: ['Sales are recorded in full.', 'Commission is a selling expense, and the bank holds the rest.'],
      working: [
        { title: 'Commission', text: `${rupees(sales)} × ${rate}% = ${rupees(c)}` },
        { title: 'Entry', text: `${AC.bank} Dr ${rupees(net)}; ${AC.commission} Dr ${rupees(c)}; ${AC.sales} Cr ${rupees(sales)}` },
      ],
      explanation: `From the seller’s side a card sale is like a cash sale, so Sales A/c gets the full ${rupees(sales)}, and the commission of ${rupees(c)} is an expense.`,
      answer: [line(AC.bank, 'dr', net), line(AC.commission, 'dr', c), line(AC.sales, 'cr', sales)],
      narration: 'Being sales through debit and credit cards, and the commission charged by the bank.',
      distractors: [],
      errors: [
        err([line(AC.bank, 'dr', net), line(AC.sales, 'cr', net)], 'Recorded sales net of commission.', 'Sales are recorded in full, and the commission is a separate expense.', true),
        err([line(AC.debtors, 'dr', net), line(AC.commission, 'dr', c), line(AC.sales, 'cr', sales)], 'Treated the card sale as a credit sale.', 'From the seller’s side a card sale is like a cash sale, and the bank credits the amount.'),
        err([line(AC.cash, 'dr', net), line(AC.commission, 'dr', c), line(AC.sales, 'cr', sales)], 'Debited Cash A/c.', 'The money reaches the seller’s bank account.'),
      ],
    });
  },
  verify(q) {
    const [sales] = rupeesIn(q.prompt.text);
    const r = /commission of (\d+)%/.exec(q.prompt.text);
    if (sales === undefined || r === null) return false;
    const c = (sales * Number(r[1])) / 100;
    return entryOk(q, [line(AC.bank, 'dr', sales - c), line(AC.commission, 'dr', c), line(AC.sales, 'cr', sales)]);
  },
};

export const pettyTemplates: Template[] = [
  pettyReimbursementTemplate,
  tfPettyTemplate,
  formatPettyTemplate,
  entryPettyAnalysisTemplate,
  cardNetTemplate,
  entryCardSaleTemplate,
] as Template[];
