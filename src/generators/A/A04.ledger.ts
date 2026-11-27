/**
 * A04 ledger templates: posting a journal line, finding a balance, the missing figure in an account,
 * posting and balancing a personal account, and closing a nominal account to the Profit and Loss
 * Account. Each `verify` works from the printed journal or table.
 */
import type { CommonError, EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  CARRY,
  FY_END,
  J,
  JOURNAL_RIGHT,
  L,
  LEDGER_COLUMNS,
  WHOLE,
  WHOLE_ANSWER,
  accountRows,
  entryBody,
  entryOk,
  err,
  journalTable,
  ledgerBody,
  ledgerOk,
  line,
  mcqBody,
  mcqOk,
  meta,
  near,
  numericBody,
  openingText,
  pickCustomer,
  pickFirm,
  pickSupplier,
  pickYearEnd,
  readAmount,
  readJournal,
  readOpening,
  rupees,
  sumOf,
  type JournalLine,
  type Opening,
} from './A04.shared';

// ---------------------------------------------------------------- c2: posting one entry

const PAIRS: ((s: string) => [string, string])[] = [
  () => ['Furniture A/c', 'Bank A/c'],
  () => ['Rent A/c', 'Cash A/c'],
  () => ['Drawings A/c', 'Cash A/c'],
  () => ['Cash A/c', 'Capital A/c'],
  () => ['Bank A/c', 'Sales A/c'],
  (s) => ['Purchases A/c', `${s} A/c`],
];

const POST_ASK = /Debit: (.+?), ₹ .*Credit: (.+?), ₹ ([\d,]+)\. How is this entry shown in (.+?)\?/;

function postingCorrect(debit: string, credit: string, target: string, x: number) {
  return target === debit ? `Debit side: To ${credit} ${rupees(x)}` : `Credit side: By ${debit} ${rupees(x)}`;
}

export const mcqPostingTemplate: Template<McqQuestion> = {
  ...meta('A04.mcq-posting', 'c2', 'mcq', 'easy', 1),
  generate(rng) {
    const [debit, credit] = rng.pick(PAIRS)(pickSupplier(rng));
    const x = rng.step(5000, 80000, 500);
    const isDebit = rng.bool();
    const target = isDebit ? debit : credit;
    const other = isDebit ? credit : debit;
    const right = isDebit ? 'Debit' : 'Credit';
    const wrong = isDebit ? 'Credit' : 'Debit';
    const rw = isDebit ? 'To' : 'By';
    const ww = isDebit ? 'By' : 'To';
    return mcqBody(rng, {
      prompt: rich(`A journal entry reads as follows. Debit: ${debit}, ${rupees(x)}. Credit: ${credit}, ${rupees(x)}. How is this entry shown in ${target}?`),
      conventions: [JOURNAL_RIGHT],
      hints: [`Was ${target} debited or credited in the journal? It takes the same side in the ledger.`, 'The particulars column names the other account.'],
      working: [
        { title: 'Side', text: `${target} was ${isDebit ? 'debited' : 'credited'} in the journal, so the amount goes on its ${right.toLowerCase()} side.` },
        { title: 'Particulars', text: `The entry names the other account: ${rw} ${other}.` },
      ],
      explanation: `An account keeps its journal side in the ledger and its particulars name the other account, so ${target} shows ${rw} ${other} on the ${right.toLowerCase()} side.`,
      correct: postingCorrect(debit, credit, target, x),
      errors: [
        err(`${right} side: ${rw} ${target} ${rupees(x)}`, 'Wrote the account’s own name in the particulars.', 'The side is right, but the particulars must name the other account.', true),
        err(`${wrong} side: ${ww} ${other} ${rupees(x)}`, 'Put the amount on the wrong side.', 'The particulars name the right account, but the amount must stay on the side the journal gave it.'),
        err(`${wrong} side: ${ww} ${target} ${rupees(x)}`, 'Took the wrong side and the wrong name.', 'The journal side is kept, and an account is never entered against itself.'),
      ],
    });
  },
  verify(q) {
    const m = POST_ASK.exec(q.prompt.text);
    if (!m) return false;
    const [, debit, credit, amount, target] = m;
    if (debit === undefined || credit === undefined || target === undefined) return false;
    return mcqOk(q, postingCorrect(debit, credit, target, Number((amount ?? '').replace(/,/g, ''))));
  },
};

// ---------------------------------------------------------------- c3: finding a balance

interface Sides {
  account: string;
  dr: [string, number][];
  cr: [string, number][];
}

function drawSides(rng: Rng): Sides {
  if (rng.bool()) {
    const open = rng.step(8000, 30000, 500);
    const sold = rng.step(20000, 60000, 500);
    const got = rng.step(15000, 40000, 500);
    const rent = rng.step(4000, 12000, 500);
    const paid = rng.step(5000, 25000, 500);
    return {
      account: 'Cash A/c',
      dr: [['To Balance b/d', open], ['To Sales A/c', sold], [`To ${pickCustomer(rng)} A/c`, got]],
      cr: [['By Rent A/c', rent], [`By ${pickSupplier(rng)} A/c`, paid]],
    };
  }
  const open = rng.step(10000, 40000, 500);
  const bought = rng.step(30000, 80000, 500);
  const paid = rng.step(10000, 25000, 500);
  const back = rng.step(1000, 5000, 500);
  return {
    account: `${pickSupplier(rng)} A/c`,
    dr: [['To Bank A/c', paid], ['To Purchases Returns A/c', back]],
    cr: [['By Balance b/d', open], ['By Purchases A/c', bought]],
  };
}

function sidesTable(s: Sides): Table {
  const n = Math.max(s.dr.length, s.cr.length);
  const cell = (xs: [string, number][], i: number) => {
    const x = xs[i];
    return x ? [x[0], rupees(x[1])] : ['—', '—'];
  };
  return table(['Debit side', 'Dr ₹', 'Credit side', 'Cr ₹'], Array.from({ length: n }, (_, i) => [...cell(s.dr, i), ...cell(s.cr, i)]), s.account);
}

function totalsOf(tb: Table | undefined): { d: number; c: number } {
  const add = (col: number) => sumOf((tb?.rows ?? []).map((r) => (r[col] === '—' ? 0 : readAmount(r[col]))));
  return { d: add(1), c: add(3) };
}

export const numBalanceAmountTemplate: Template<NumericQuestion> = {
  ...meta('A04.num-balance-amount', 'c3', 'numeric', 'easy', 2),
  generate(rng) {
    const s = drawSides(rng);
    const d = sumOf(s.dr.map((x) => x[1]));
    const c = sumOf(s.cr.map((x) => x[1]));
    const bal = Math.abs(d - c);
    const big = d > c ? 'debit' : 'credit';
    return numericBody({
      prompt: rich(`The entries in ${s.account} for April are shown below. What amount is written as the balance carried down on 30 April?`, [sidesTable(s)]),
      conventions: [WHOLE_ANSWER],
      hints: ['Total each side.', 'The balance is the bigger total less the smaller total.'],
      working: [
        { title: 'Debit side', text: `Total ${rupees(d)}` },
        { title: 'Credit side', text: `Total ${rupees(c)}` },
        { title: 'Balance', text: `${rupees(Math.max(d, c))} - ${rupees(Math.min(d, c))} = ${rupees(bal)}` },
      ],
      explanation: `The ${big} side is bigger by ${rupees(bal)}, and that difference is the balance.`,
      answer: bal,
      errors: [
        err(Math.max(d, c), 'Gave the bigger total.', 'The total of a side is not the balance; the balance is the difference between the sides.', true),
        err(Math.min(d, c), 'Gave the smaller total.', 'The balance is the difference between the two totals.'),
        err(d + c, 'Added the two sides.', 'One side is set against the other, so the smaller total is taken from the bigger one.'),
      ],
    });
  },
  verify(q) {
    const { d, c } = totalsOf(q.prompt.tables?.[0]);
    return near(q.answer, Math.abs(d - c)) && q.errors.some((e) => e.key === true);
  },
};

function balanceAnswer(big: 'debit' | 'credit', x: number) {
  return big === 'debit' ? `Debit balance of ${rupees(x)}; write By Balance c/d on the credit side` : `Credit balance of ${rupees(x)}; write To Balance c/d on the debit side`;
}

export const mcqBalanceSideTemplate: Template<McqQuestion> = {
  ...meta('A04.mcq-balance-side', 'c3', 'mcq', 'easy', 1),
  generate(rng) {
    const s = drawSides(rng);
    const d = sumOf(s.dr.map((x) => x[1]));
    const c = sumOf(s.cr.map((x) => x[1]));
    const debitBig = d > c;
    const big = debitBig ? 'debit' : 'credit';
    const small = debitBig ? 'credit' : 'debit';
    const x = Math.abs(d - c);
    const top = Math.max(d, c);
    const onBig = debitBig ? 'To Balance c/d on the debit side' : 'By Balance c/d on the credit side';
    const onSmall = debitBig ? 'By Balance c/d on the credit side' : 'To Balance c/d on the debit side';
    const name = debitBig ? 'Debit' : 'Credit';
    const otherName = debitBig ? 'Credit' : 'Debit';
    return mcqBody(rng, {
      prompt: rich(`The entries in ${s.account} for April are shown below. What kind of balance does the account have on 30 April, and where is the balance carried down written?`, [sidesTable(s)]),
      conventions: [WHOLE],
      hints: ['The bigger side names the balance.', 'The balance carried down goes on the smaller side, to make the two sides equal.'],
      working: [
        { title: 'Totals', text: `Debit side ${rupees(d)}; credit side ${rupees(c)}` },
        { title: 'Balance', text: `The ${big} side is bigger by ${rupees(x)}, so this is a ${big} balance.` },
        { title: 'Where', text: `It is carried down on the ${small} side so that both sides total ${rupees(top)}.` },
      ],
      explanation: `A ${big} balance of ${rupees(x)} is written on the ${small} side as the balance carried down, then brought down on the ${big} side to open the next month.`,
      correct: balanceAnswer(big, x),
      errors: [
        err(`${name} balance of ${rupees(x)}; write ${onBig}`, 'Wrote the balance carried down on the bigger side.', 'The kind of balance and the amount are right, but the line goes on the smaller side; on the bigger side it would widen the gap.', true),
        err(`${otherName} balance of ${rupees(x)}; write ${onSmall}`, 'Named the balance after the side the carried-down line is on.', 'The line and the amount are right, but the balance takes its name from the bigger side.'),
        err(`${name} balance of ${rupees(top)}; write ${onSmall}`, 'Took the bigger total as the balance.', 'The kind of balance and the line are right, but the amount is the difference between the totals.'),
      ],
    });
  },
  verify(q) {
    const { d, c } = totalsOf(q.prompt.tables?.[0]);
    return mcqOk(q, balanceAnswer(d > c ? 'debit' : 'credit', Math.abs(d - c)));
  },
};

// ---------------------------------------------------------------- c3: the missing figure in an account

export const numMissingLedgerTemplate: Template<NumericQuestion> = {
  ...meta('A04.num-missing-ledger', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const customerCase = rng.bool();
    const name = customerCase ? pickCustomer(rng) : pickSupplier(rng);
    const open = rng.step(20000, 60000, 500);
    const flow = rng.step(50000, 120000, 500);
    const disc = rng.step(500, 3000, 100);
    const settled = rng.step(40000, 90000, 500);
    const close = open + flow - disc - settled;
    if (close < 5000) return null;
    const flowWord = customerCase ? 'Goods sold on credit' : 'Goods bought on credit';
    const discWord = customerCase ? 'Discount allowed' : 'Discount received';
    const side = customerCase ? 'debit' : 'credit';
    const ask = customerCase ? `How much did ${name} pay the firm in April?` : `How much did the firm pay ${name} in April?`;
    return numericBody({
      prompt: rich(`The figures below come from the account of ${name} in the books of ${pickFirm(rng)}. The account has a ${side} balance at both dates. ${ask}`, [
        table(['Item', 'Amount ₹'], [['Opening balance on 1 April', rupees(open)], [flowWord, rupees(flow)], [discWord, rupees(disc)], ['Closing balance on 30 April', rupees(close)]], `${name} A/c`),
      ]),
      conventions: ['The only other entry in the account is the money paid.', WHOLE_ANSWER],
      hints: ['The opening balance plus the new credit transactions is what the account must explain.', 'That amount leaves as money or as discount, or stays as the closing balance.'],
      working: [
        { title: 'To account for', text: `${rupees(open)} + ${rupees(flow)} = ${rupees(open + flow)}` },
        { title: 'Less discount and closing balance', text: `${rupees(open + flow)} - ${rupees(disc)} - ${rupees(close)} = ${rupees(settled)}` },
      ],
      explanation: `The two sides of the account must be equal, so the money paid is the figure that closes the gap: ${rupees(settled)}.`,
      answer: settled,
      errors: [
        err(open + flow - close, 'Left out the discount.', 'A discount also clears part of the debt, so it reduces the money paid.', true),
        err(flow - disc - close, 'Left out the opening balance.', 'The opening balance was owed as well and is part of what the account must explain.'),
        err(open + flow - disc + close, 'Added the closing balance.', 'The closing balance is what is still unpaid, so it comes off.'),
        err(open + flow - 2 * disc - close, 'Took the discount off twice.', 'The discount is deducted once.'),
      ],
    });
  },
  verify(q) {
    const [open, flow, disc, close] = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readAmount(r[1]));
    if (open === undefined || flow === undefined || disc === undefined || close === undefined) return false;
    return near(q.answer + disc + close, open + flow);
  },
};

// ---------------------------------------------------------------- c3 and c2: post and balance

function postFormat(rng: Rng, p: { account: string; rows: JournalLine[]; opening: Opening; lead: string; extraHint: string; distractors: string[]; errors: CommonError<string>[] }) {
  const answer = accountRows(p.rows, p.account, p.opening, 'carry');
  const total = answer.find((r) => r.subtotal === true)?.cells[0] ?? 0;
  const bal = answer[answer.length - 1]?.cells.find((x) => x !== null) ?? 0;
  return ledgerBody(rng, {
    prompt: rich(`In the ledger of ${p.lead}, ${p.account} has an ${openingText(p.opening)} on 1 April. Post the entries below to this account and balance it on 30 April.`, [journalTable(p.rows)]),
    conventions: [JOURNAL_RIGHT, CARRY, 'The opening balance is already entered as a given row.', WHOLE],
    hints: ['Find each line that names this account; it keeps its journal side.', 'The particulars name the other account, with To on the debit side and By on the credit side.', p.extraHint],
    working: [
      { title: 'Post', text: `Each journal line naming ${p.account} goes on the side the journal gave it.` },
      { title: 'Balance', text: `The difference between the two sides is ${rupees(bal)}. It is carried down on the smaller side, so both sides total ${rupees(total)}.` },
      { title: 'Bring down', text: `${rupees(bal)} is brought down on the other side to open May.` },
    ],
    explanation: `After posting, the account closes with a balance of ${rupees(bal)}, which opens the next month.`,
    title: p.account,
    columns: LEDGER_COLUMNS,
    answer,
    distractors: p.distractors,
    errors: p.errors,
  });
}

function postOk(q: FormatQuestion): boolean {
  const opening = readOpening(q.prompt.text);
  return opening !== null && ledgerOk(q, accountRows(readJournal(q.prompt.tables?.[0]), q.title, opening, 'carry'));
}

export const formatPostSimpleTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-post-simple', 'c3', 'format', 'easy', 3),
  generate(rng) {
    const account = `${pickCustomer(rng)} A/c`;
    const open = rng.step(6000, 25000, 500);
    const sold = rng.step(20000, 50000, 500);
    const got = rng.step(10000, 20000, 500);
    const back = rng.step(1000, 4000, 500);
    return postFormat(rng, {
      account,
      rows: [J('6 April', account, 'Sales A/c', sold), J('12 April', 'Sales Returns A/c', account, back), J('24 April', 'Bank A/c', account, got)],
      opening: { side: 'dr', amount: open },
      lead: pickFirm(rng),
      extraHint: 'This customer’s debit side will be the bigger one, so the balance carried down goes on the credit side.',
      distractors: [L.cdTo, L.bdBy, 'To Bank A/c', 'By Sales A/c', 'To Sales Returns A/c'],
      errors: [
        err(L.cdTo, 'Wrote the balance carried down on the debit side.', 'The debit side is the bigger one, so the line goes on the credit side.', true),
        err('By Sales A/c', 'Posted the sale to the credit side.', 'The journal debits the customer, so the sale is on the debit side.'),
        err('To Bank A/c', 'Posted the money received to the debit side.', 'The journal credits the customer, so the receipt is on the credit side.'),
      ],
    });
  },
  verify: postOk,
};

export const formatPostCompoundTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-post-compound', 'c2', 'format', 'medium', 4),
  generate(rng) {
    const open = rng.step(15000, 40000, 500);
    const flow = rng.step(40000, 90000, 500);
    const small = rng.step(1000, 5000, 500);
    const disc = rng.step(300, 1500, 100);
    const paid = open - disc;
    if (rng.bool()) {
      const account = `${pickSupplier(rng)} A/c`;
      return postFormat(rng, {
        account,
        rows: [J('7 April', 'Purchases A/c', account, flow), J('11 April', account, 'Purchases Returns A/c', small), J('19 April', account, 'Bank A/c', paid), J('19 April', account, 'Discount Received A/c', disc)],
        opening: { side: 'cr', amount: open },
        lead: pickFirm(rng),
        extraHint: 'The payment on 19 April came with a discount, so two lines debit the supplier.',
        distractors: [L.cdBy, L.bdTo, 'By Bank A/c', 'To Purchases A/c', 'By Discount Received A/c', 'To Discount Allowed A/c'],
        errors: [
          err(L.cdBy, 'Wrote the balance carried down on the credit side.', 'The credit side is the bigger one, so the line goes on the debit side.', true),
          err('By Discount Received A/c', 'Posted the discount to the credit side.', 'The discount reduces what is owed, so it is debited to the supplier with the payment.'),
          err('To Purchases A/c', 'Posted the purchase to the debit side.', 'The journal credits the supplier, so the purchase is on the credit side.'),
        ],
      });
    }
    const account = `${pickCustomer(rng)} A/c`;
    return postFormat(rng, {
      account,
      rows: [J('7 April', account, 'Sales A/c', flow), J('19 April', 'Bank A/c', account, paid), J('19 April', 'Discount Allowed A/c', account, disc), J('26 April', 'Bad Debts A/c', account, small)],
      opening: { side: 'dr', amount: open },
      lead: pickFirm(rng),
      extraHint: 'The receipt on 19 April came with a discount, so two lines credit the customer.',
      distractors: [L.cdTo, L.bdBy, 'To Bank A/c', 'By Sales A/c', 'To Discount Allowed A/c', 'By Discount Received A/c'],
      errors: [
        err(L.cdTo, 'Wrote the balance carried down on the debit side.', 'The debit side is the bigger one, so the line goes on the credit side.', true),
        err('To Discount Allowed A/c', 'Posted the discount to the debit side.', 'The discount clears part of the debt, so it is credited to the customer with the receipt.'),
        err('By Sales A/c', 'Posted the sale to the credit side.', 'The journal debits the customer, so the sale is on the debit side.'),
      ],
    });
  },
  verify: postOk,
};

// ---------------------------------------------------------------- c4: closing nominal accounts

const EXPENSES = ['Rent A/c', 'Salaries A/c', 'Advertisement A/c', 'Insurance A/c'] as const;
const INCOMES = ['Commission Received A/c', 'Interest Received A/c'] as const;

export const formatCloseNominalTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-close-nominal', 'c4', 'format', 'medium', 3),
  generate(rng) {
    const y = pickYearEnd(rng);
    const expense = rng.bool();
    const account = expense ? rng.pick(EXPENSES) : rng.pick(INCOMES);
    const a = expense ? rng.step(8000, 40000, 500) : rng.step(4000, 16000, 500);
    const b = expense ? rng.step(4000, 24000, 500) : rng.step(2000, 8000, 500);
    const rows = expense
      ? [J(`12 June ${y - 1}`, account, 'Bank A/c', a), J(`20 January ${y}`, account, 'Cash A/c', b)]
      : [J(`12 June ${y - 1}`, 'Bank A/c', account, a), J(`20 January ${y}`, 'Cash A/c', account, b)];
    const total = a + b;
    return ledgerBody(rng, {
      prompt: rich(`Post the entries below to ${account} for the year ended 31 March ${y} and close the account for the year.`, [journalTable(rows)]),
      conventions: [FY_END, JOURNAL_RIGHT, 'This account has no opening balance.', WHOLE],
      hints: ['First post the two lines.', 'Is this an asset or liability to carry forward, or an income or expense of the year?'],
      working: [
        { title: 'Post', text: `Two entries, ${rupees(a)} and ${rupees(b)}, total ${rupees(total)}.` },
        { title: 'Close', text: `A nominal account is not carried forward: ${rupees(total)} is transferred to the Profit and Loss Account.` },
      ],
      explanation: `${account} is nominal, so its whole ${rupees(total)} goes to the Profit and Loss Account and nothing is brought down.`,
      title: account,
      columns: LEDGER_COLUMNS,
      answer: accountRows(rows, account, null, 'pl'),
      distractors: expense ? [L.cdBy, L.plTo, 'By Bank A/c', 'By Cash A/c', L.bdTo] : [L.cdTo, L.plBy, 'To Bank A/c', 'To Cash A/c', L.bdBy],
      errors: expense
        ? [err(L.cdBy, 'Carried the expense forward.', 'An expense belongs to the year and is closed to the Profit and Loss Account.', true), err(L.plTo, 'Put the transfer on the debit side.', 'The debit side is the bigger one, so the transfer goes on the credit side.')]
        : [err(L.cdTo, 'Carried the income forward.', 'An income belongs to the year and is closed to the Profit and Loss Account.', true), err(L.plBy, 'Put the transfer on the credit side.', 'The credit side is the bigger one, so the transfer goes on the debit side.')],
    });
  },
  verify(q) {
    return ledgerOk(q, accountRows(readJournal(q.prompt.tables?.[0]), q.title, null, 'pl'));
  },
};

const PL = 'Profit and Loss A/c';
const CLOSE_ASK = /The (.+? A\/c) shows a (debit|credit) balance of ₹ ([\d,]+)/;

export const entryCloseNominalTemplate: Template<EntryQuestion> = {
  ...meta('A04.entry-close-nominal', 'c4', 'entry', 'easy', 2),
  generate(rng) {
    const y = pickYearEnd(rng);
    const expense = rng.bool();
    const x = expense ? rng.step(6000, 90000, 500) : rng.step(3000, 24000, 500);
    const account = expense ? rng.pick(EXPENSES) : rng.pick(INCOMES);
    const clearing = (other: string, reverse = false) => {
      const expenseLike = expense !== reverse;
      return expenseLike ? [line(other, 'dr', x), line(account, 'cr', x)] : [line(account, 'dr', x), line(other, 'cr', x)];
    };
    return entryBody(rng, {
      prompt: rich(`The ${account} shows a ${expense ? 'debit' : 'credit'} balance of ${rupees(x)} on 31 March ${y}. Pass the entry that closes this account for the year.`),
      conventions: [FY_END, WHOLE],
      hints: ['A nominal account ends the year at nil.', 'To clear a debit balance, credit the account; to clear a credit balance, debit it.'],
      working: [{ title: 'Close', text: `${account} is nominal, so its balance of ${rupees(x)} moves to the Profit and Loss Account.` }],
      explanation: `The entry clears ${account} and takes its ${rupees(x)} to the Profit and Loss Account, where the result of the year is worked out.`,
      answer: clearing(PL),
      narration: `Being ${account} transferred to the Profit and Loss Account.`,
      distractors: ['Capital A/c', 'Bank A/c'],
      errors: [
        err(clearing(PL, true), 'Reversed the entry.', 'That doubles the balance instead of clearing it.', true),
        err(clearing('Capital A/c'), 'Closed the account directly to capital.', 'The account goes to the Profit and Loss Account first; only the net result reaches capital.'),
        err(clearing('Bank A/c', true), 'Recorded the transaction again.', 'The money has already been recorded; this step only moves the balance.'),
      ],
    });
  },
  verify(q) {
    const m = CLOSE_ASK.exec(q.prompt.text);
    if (!m) return false;
    const account = m[1] ?? '';
    const x = Number((m[3] ?? '').replace(/,/g, ''));
    return entryOk(q, m[2] === 'debit' ? [line(PL, 'dr', x), line(account, 'cr', x)] : [line(account, 'dr', x), line(PL, 'cr', x)]);
  },
};

export const ledgerTemplates = [
  mcqPostingTemplate,
  mcqBalanceSideTemplate,
  numBalanceAmountTemplate,
  numMissingLedgerTemplate,
  formatPostSimpleTemplate,
  formatPostCompoundTemplate,
  formatCloseNominalTemplate,
  entryCloseNominalTemplate,
] as Template[];
