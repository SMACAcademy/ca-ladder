/**
 * A04 trial balance templates: the column each balance takes, building a trial balance, the missing
 * balance, correcting a faulty trial balance, the Suspense Account, the total and balance methods, and
 * a set from journal entries to trial balance. Each `verify` rebuilds the result from the printed table
 * with `naturalSide`, the rule taught for the columns.
 */
import type { FormatQuestion, FormatRow, McqQuestion, NumericQuestion, SetQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ALL_OTHERS,
  BEFORE_CLOSING,
  CARRY,
  GST_GROSS,
  JOURNAL_RIGHT,
  L,
  LEDGER_COLUMNS,
  NO_CLOSING_STOCK,
  ONLY_THESE,
  TB_BY_BALANCE,
  WHOLE,
  WHOLE_ANSWER,
  accountRows,
  accountTotals,
  balancesTable,
  complete,
  draw,
  err,
  firstMonth,
  formatOk,
  journalTable,
  ledgerBody,
  ledgerOk,
  mcqBody,
  mcqOk,
  meta,
  naturalSide,
  near,
  numericBody,
  pickFirm,
  pickYearEnd,
  printedTb,
  readAmount,
  readBalances,
  readJournal,
  readPrinted,
  row,
  rupees,
  sideSum,
  sumOf,
  tbBody,
  tbRows,
  type Bal,
  type Head,
  type JournalLine,
  type Side,
} from './A04.shared';

const tbDate = (y: number) => `31 March ${y}`;
const flip = (s: Side): Side => (s === 'dr' ? 'cr' : 'dr');
const word = (s: Side) => (s === 'dr' ? 'debit' : 'credit');

// ---------------------------------------------------------------- c7: which column

const CREDIT_ITEMS: [string, string][] = [
  ['Sundry Creditors', 'It is money the firm owes, a liability.'],
  ['Bank Overdraft', 'The firm owes this to the bank, so it is a liability, not a bank balance held.'],
  ['Purchases Returns', 'Goods sent back reduce purchases, so this account stands opposite Purchases.'],
  ['Discount Received', 'It is a gain to the firm.'],
  ['Commission Received', 'It is an income.'],
  ['Capital', 'It is what the firm owes the owner.'],
  ['Bills Payable', 'It is a liability.'],
];

const DEBIT_ITEMS: [string, string][] = [
  ['Drawings', 'Drawings reduce what the firm owes the owner, so they stand opposite Capital.'],
  ['Sales Returns', 'Goods coming back reduce sales, so this account stands opposite Sales.'],
  ['Discount Allowed', 'It is an expense of the firm, even though it was given to a customer.'],
  ['Opening Stock', 'It is an asset at the start of the year.'],
  ['Carriage Inwards', 'It is an expense.'],
  ['Sundry Debtors', 'It is money due to the firm, an asset.'],
  ['Bad Debts', 'It is an expense.'],
];

export const mcqTbSideTemplate: Template<McqQuestion> = {
  ...meta('A04.mcq-tb-side', 'c7', 'mcq', 'easy', 1),
  generate(rng) {
    const askCredit = rng.bool();
    const [hit, whyHit] = rng.pick(askCredit ? CREDIT_ITEMS : DEBIT_ITEMS);
    const others = rng.shuffle(askCredit ? DEBIT_ITEMS : CREDIT_ITEMS).slice(0, 3);
    const asked = askCredit ? 'credit' : 'debit';
    const opposite = askCredit ? 'debit' : 'credit';
    return mcqBody(rng, {
      prompt: rich(`Which one of these accounts has a ${asked} balance in the trial balance?`),
      conventions: [],
      hints: ['Debit column: assets, expenses, losses and drawings.', 'Credit column: liabilities, income, gains and capital.'],
      working: [{ title: 'Classify', text: `${hit}: ${whyHit}` }],
      explanation: `${hit} goes in the ${asked} column. ${whyHit} The other three go in the ${opposite} column.`,
      correct: hit,
      errors: others.map(([name, why], i) => err(name, `Took ${name} for a ${asked} balance.`, `${why} It belongs in the ${opposite} column.`, i === 0 ? true : undefined)),
    });
  },
  verify(q) {
    const asked: Side = /credit balance/.test(q.prompt.text) ? 'cr' : 'dr';
    const right = q.options.filter((o) => naturalSide(o.text) === asked);
    return right.length === 1 && mcqOk(q, right[0]?.text);
  },
};

const MISPLACED: Head[] = ['Drawings', 'Sales Returns', 'Purchases Returns', 'Discount Received', 'Bank Overdraft'];

export const mcqMisplacedTemplate: Template<McqQuestion> = {
  ...meta('A04.mcq-misplaced', 'c7', 'mcq', 'medium', 1),
  generate(rng) {
    const y = pickYearEnd(rng);
    const head = rng.pick(MISPLACED);
    const lines = complete(rng, draw(rng, ['Purchases', 'Sundry Debtors', 'Cash in Hand', 'Machinery', 'Furniture', 'Rent', 'Sundry Creditors', head]));
    if (lines === null) return null;
    const printed = lines.map((b) => (b.name === head ? { ...b, side: flip(b.side) } : b));
    const moved = printed.find((b) => b.name === head);
    if (!moved) return null;
    const wrongNames = rng.shuffle(lines.filter((b) => b.name !== head).map((b) => b.name)).slice(0, 3);
    const gap = Math.abs(sideSum(printed, 'dr') - sideSum(printed, 'cr'));
    const proper = word(flip(moved.side));
    return mcqBody(rng, {
      prompt: rich(`${pickFirm(rng)} drew up the trial balance below, and the totals differ. All the amounts are right, but exactly one balance is in the wrong column. Which one?`, [printedTb(printed, `Trial balance on ${tbDate(y)}`)]),
      conventions: [ONLY_THESE],
      hints: ['Check each line against the rule for its column.', 'A balance in the wrong column makes the totals differ by twice that balance.'],
      working: [
        { title: 'Check the columns', text: `${head} belongs in the ${proper} column, but it is printed in the ${word(moved.side)} column.` },
        { title: 'Confirm', text: `The totals differ by ${rupees(gap)}, which is 2 × ${rupees(moved.amount)}.` },
      ],
      explanation: `${head} is on the wrong side. Moving ${rupees(moved.amount)} takes it off one total and adds it to the other, which closes the gap of ${rupees(gap)}.`,
      correct: head,
      errors: wrongNames.map((name, i) => {
        const side = word(naturalSide(name));
        return err(name, `Thought ${name} was misplaced.`, `${name} is correctly in the ${side} column.`, i === 0 ? true : undefined);
      }),
    });
  },
  verify(q) {
    const printed = readPrinted(q.prompt.tables?.[0]);
    const off = printed.filter((b) => b.side !== naturalSide(b.name));
    const gap = Math.abs(sideSum(printed, 'dr') - sideSum(printed, 'cr'));
    return off.length === 1 && near(gap, 2 * (off[0]?.amount ?? NaN)) && mcqOk(q, off[0]?.name);
  },
};

// ---------------------------------------------------------------- c7: totals and missing balances

export const numTbTotalTemplate: Template<NumericQuestion> = {
  ...meta('A04.num-tb-total', 'c7', 'numeric', 'easy', 2),
  generate(rng) {
    const y = pickYearEnd(rng);
    const lines = complete(rng, draw(rng, ['Purchases', 'Sundry Debtors', 'Cash in Hand', 'Machinery', 'Rent', 'Drawings', 'Sundry Creditors']));
    if (lines === null) return null;
    const shown = rng.shuffle(lines);
    const t = sideSum(lines, 'dr');
    const drawings = lines.find((b) => b.name === 'Drawings')?.amount ?? 0;
    const capital = lines.find((b) => b.name === 'Capital')?.amount ?? 0;
    return numericBody({
      prompt: rich(`The ledger balances of ${pickFirm(rng)} on ${tbDate(y)} are below. What is the total of each column of the trial balance?`, [balancesTable(shown)]),
      conventions: [ONLY_THESE, TB_BY_BALANCE, WHOLE_ANSWER],
      hints: ['Sort the balances into debits and credits.', 'Assets, expenses, losses and drawings are debits.'],
      working: [
        { title: 'Debit column', text: lines.filter((b) => b.side === 'dr').map((b) => `${b.name} ${rupees(b.amount)}`).join(' + ') + ` = ${rupees(t)}` },
        { title: 'Credit column', text: lines.filter((b) => b.side === 'cr').map((b) => `${b.name} ${rupees(b.amount)}`).join(' + ') + ` = ${rupees(t)}` },
      ],
      explanation: `The debits and the credits each come to ${rupees(t)}, so the trial balance agrees.`,
      answer: t,
      errors: [
        err(t - drawings, 'Put Drawings in the credit column and gave the debit total.', 'Drawings are a debit balance; the two columns would then not agree.', true),
        err(2 * t, 'Added all the balances together.', 'Each column is totalled on its own.'),
        err(t - capital, 'Left Capital out of the credit column.', 'Capital is a ledger balance and belongs in the trial balance.'),
      ],
    });
  },
  verify(q) {
    const lines = readBalances(q.prompt.tables?.[0]);
    return near(q.answer, sideSum(lines, 'dr')) && near(q.answer, sideSum(lines, 'cr'));
  },
};

export const numMissingCapitalTemplate: Template<NumericQuestion> = {
  ...meta('A04.num-missing-capital', 'c7', 'numeric', 'medium', 3),
  generate(rng) {
    const y = pickYearEnd(rng);
    const lines = complete(rng, draw(rng, ['Purchases', 'Sundry Debtors', 'Cash in Hand', 'Buildings', 'Furniture', 'Salaries', 'Drawings', 'Sales Returns', 'Sundry Creditors', 'Purchases Returns', 'Bank Overdraft']));
    if (lines === null) return null;
    const amount = (name: string) => lines.find((b) => b.name === name)?.amount ?? 0;
    const c = amount('Capital');
    const others = rng.shuffle(lines.filter((b) => b.name !== 'Capital'));
    const d = sideSum(others, 'dr');
    const k = sideSum(others, 'cr');
    return numericBody({
      prompt: rich(`The ledger of ${pickFirm(rng)} on ${tbDate(y)} shows the balances below. The Capital balance has been lost. The trial balance agrees once it is restored. What is the balance of the Capital Account?`, [balancesTable(others)]),
      conventions: [ALL_OTHERS, TB_BY_BALANCE, WHOLE_ANSWER],
      hints: ['Total the debit balances and the other credit balances.', 'Capital is the credit needed to make the columns equal.'],
      working: [
        { title: 'Debits', text: `Total of the debit balances: ${rupees(d)}` },
        { title: 'Credits without capital', text: `Total of the credit balances: ${rupees(k)}` },
        { title: 'Capital', text: `${rupees(d)} - ${rupees(k)} = ${rupees(c)}` },
      ],
      explanation: `Capital is a credit balance, so it is the amount by which the debits exceed the other credits: ${rupees(c)}.`,
      answer: c,
      errors: [
        err(c - 2 * amount('Drawings'), 'Treated Drawings as a credit.', 'Drawings are a debit balance; the mistake takes them off the debits and adds them to the credits.', true),
        err(c + 2 * amount('Bank Overdraft'), 'Treated Bank Overdraft as a debit.', 'An overdraft is owed to the bank, so it is a credit balance.'),
        err(c + 2 * amount('Purchases Returns'), 'Treated Purchases Returns as a debit.', 'Purchases Returns stand opposite Purchases, so they are a credit balance.'),
        err(c - 2 * amount('Sales Returns'), 'Treated Sales Returns as a credit.', 'Sales Returns stand opposite Sales, so they are a debit balance.'),
      ],
    });
  },
  verify(q) {
    const lines = readBalances(q.prompt.tables?.[0]);
    return near(q.answer, sideSum(lines, 'dr') - sideSum(lines, 'cr'));
  },
};

const CLOSING = /Closing stock on .+? was valued at ₹ ([\d,]+)/;

export const numMissingBankTemplate: Template<NumericQuestion> = {
  ...meta('A04.num-missing-bank', 'c7', 'numeric', 'complex', 4),
  generate(rng) {
    const y = pickYearEnd(rng);
    const bank = rng.step(120000, 250000, 1000);
    const base = draw(rng, ['Purchases', 'Opening Stock', 'Sundry Debtors', 'Cash in Hand', 'Furniture', 'Machinery', 'Salaries', 'Drawings', 'Sales Returns', 'Sundry Creditors', 'Bank Loan', 'Purchases Returns', 'Commission Received']);
    const lines = complete(rng, [...base, { name: 'Cash at Bank', side: 'dr', amount: bank }]);
    if (lines === null) return null;
    const amount = (name: string) => lines.find((b) => b.name === name)?.amount ?? 0;
    const others = rng.shuffle(lines.filter((b) => b.name !== 'Cash at Bank'));
    const closing = rng.step(20000, 60000, 1000);
    const d = sideSum(others, 'dr');
    const k = sideSum(others, 'cr');
    return numericBody({
      prompt: rich(`The balances below are from the ledger of ${pickFirm(rng)} on ${tbDate(y)}. Closing stock on that date was valued at ${rupees(closing)}. The balance of Cash at Bank, a debit balance, is missing. What must it be for the trial balance to agree?`, [balancesTable(others)]),
      conventions: [ALL_OTHERS, NO_CLOSING_STOCK, TB_BY_BALANCE, WHOLE_ANSWER],
      hints: ['Leave out any figure that is not a ledger balance.', 'The bank balance is the debit needed to make the columns equal.'],
      working: [
        { title: 'Credits', text: `Total of the credit balances: ${rupees(k)}` },
        { title: 'Debits without bank', text: `Total of the debit balances: ${rupees(d)}` },
        { title: 'Bank', text: `${rupees(k)} - ${rupees(d)} = ${rupees(bank)}` },
      ],
      explanation: `Opening stock is in the ledger and closing stock is not, so only opening stock counts. The bank balance is ${rupees(bank)}.`,
      answer: bank,
      errors: [
        err(bank - closing, 'Added closing stock to the debits.', 'Closing stock is not yet a ledger balance, so it is not in the trial balance.', true),
        err(bank + amount('Opening Stock'), 'Left out opening stock.', 'Opening stock is a ledger balance and a debit.'),
        err(bank + 2 * amount('Drawings'), 'Treated Drawings as a credit.', 'Drawings are a debit balance.'),
        err(bank + closing, 'Added closing stock to the credits.', 'Closing stock is not yet a ledger balance on either side.'),
      ],
    });
  },
  verify(q) {
    const lines = readBalances(q.prompt.tables?.[0]);
    return CLOSING.test(q.prompt.text) && near(q.answer, sideSum(lines, 'cr') - sideSum(lines, 'dr'));
  },
};

// ---------------------------------------------------------------- c7: building a trial balance

const verifyBuilt = (q: FormatQuestion): boolean => {
  const given = new Set(q.answer.filter((r) => r.given === true).map((r) => r.label));
  const lines = readBalances(q.prompt.tables?.[0]);
  return formatOk(q, tbRows(lines, given)) && q.errors.every((e) => q.labels.includes(e.value));
};

const tbWorking = (lines: Bal[]) => {
  const t = sideSum(lines, 'dr');
  return [
    { title: 'Debit column', text: `Assets, expenses, losses and drawings total ${rupees(t)}.` },
    { title: 'Credit column', text: `Liabilities, income, gains and capital total ${rupees(t)}.` },
  ];
};

export const formatTbGivenTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-tb-given', 'c7', 'format', 'easy', 3),
  generate(rng) {
    const y = pickYearEnd(rng);
    const lines = complete(rng, draw(rng, ['Purchases', 'Sundry Debtors', 'Cash in Hand', 'Machinery', 'Rent', 'Sundry Creditors']));
    if (lines === null) return null;
    const t = sideSum(lines, 'dr');
    return tbBody(rng, {
      prompt: rich(`Complete the trial balance of ${pickFirm(rng)} on ${tbDate(y)} from the balances below. Capital, Sales and Purchases are already entered.`, [balancesTable(lines)]),
      conventions: [ONLY_THESE, TB_BY_BALANCE, WHOLE],
      hints: ['Enter each remaining balance in its column.', 'Assets and expenses are debits; liabilities and income are credits.', 'Then total each column; the totals must agree.'],
      working: tbWorking(lines),
      explanation: `With every balance in its column, both totals come to ${rupees(t)}.`,
      title: `Trial balance on ${tbDate(y)}`,
      columns: LEDGER_COLUMNS,
      answer: tbRows(lines, new Set(['Capital', 'Sales', 'Purchases'])),
      distractors: ['Closing Stock', 'Suspense A/c', 'Drawings'],
      errors: [
        err('Rent', 'Put Rent in the credit column.', 'Rent paid is an expense, so it is a debit balance.', true),
        err('Sundry Creditors', 'Put Sundry Creditors in the debit column.', 'Creditors are owed money, a liability, so the balance is a credit.'),
        err('Sundry Debtors', 'Put Sundry Debtors in the credit column.', 'Debtors owe the firm, an asset, so the balance is a debit.'),
      ],
    });
  },
  verify: verifyBuilt,
};

export const formatTbBalancesTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-tb-balances', 'c7', 'format', 'medium', 5),
  generate(rng) {
    const y = pickYearEnd(rng);
    const lines = complete(rng, draw(rng, ['Drawings', 'Purchases', 'Sales Returns', 'Purchases Returns', 'Sundry Debtors', 'Sundry Creditors', 'Cash at Bank', 'Salaries', 'Rent', 'Machinery', 'Discount Allowed', 'Commission Received']));
    if (lines === null) return null;
    const shown = rng.shuffle(lines);
    const t = sideSum(lines, 'dr');
    return tbBody(rng, {
      prompt: rich(`Prepare the trial balance of ${pickFirm(rng)} on ${tbDate(y)} from the ledger balances below.`, [balancesTable(shown)]),
      conventions: [ONLY_THESE, TB_BY_BALANCE, WHOLE],
      hints: ['Take each balance in turn and name what it is: asset, liability, income, expense, gain or loss.', 'Returns stand opposite the account they reduce.', 'Drawings stand opposite Capital.'],
      working: tbWorking(lines),
      explanation: `Sorted by the rule, each column totals ${rupees(t)}.`,
      title: `Trial balance on ${tbDate(y)}`,
      columns: LEDGER_COLUMNS,
      answer: tbRows(shown),
      distractors: ['Closing Stock', 'Suspense A/c', 'Profit and Loss A/c'],
      errors: [
        err('Drawings', 'Put Drawings in the credit column beside Capital.', 'Drawings reduce what the firm owes the owner, so they are a debit.', true),
        err('Purchases Returns', 'Put Purchases Returns in the debit column beside Purchases.', 'They reduce purchases, so they stand opposite Purchases, in the credit column.'),
        err('Sales Returns', 'Put Sales Returns in the credit column beside Sales.', 'They reduce sales, so they stand opposite Sales, in the debit column.'),
        err('Discount Allowed', 'Put Discount Allowed in the credit column.', 'It is an expense of the firm, so it is a debit.'),
      ],
    });
  },
  verify: verifyBuilt,
};

export const formatTbGstTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-tb-gst', 'c7', 'format', 'complex', 6),
  generate(rng) {
    const y = pickYearEnd(rng);
    const input = rng.step(4000, 12000, 500);
    const output = rng.step(6000, 18000, 500);
    const igst = rng.step(2000, 6000, 500);
    const closing = rng.step(20000, 60000, 1000);
    const gst: Bal[] = [
      { name: 'Input CGST', side: 'dr', amount: input },
      { name: 'Input SGST', side: 'dr', amount: input },
      { name: 'Input IGST', side: 'dr', amount: igst },
      { name: 'Output CGST', side: 'cr', amount: output },
      { name: 'Output SGST', side: 'cr', amount: output },
    ];
    const lines = complete(rng, [...draw(rng, ['Opening Stock', 'Purchases', 'Sundry Debtors', 'Sundry Creditors', 'Cash in Hand', 'Bank Overdraft', 'Buildings', 'Wages', 'Drawings', 'Bills Payable']), ...gst]);
    if (lines === null) return null;
    const shown = rng.shuffle(lines);
    const t = sideSum(lines, 'dr');
    return tbBody(rng, {
      prompt: rich(`Prepare the trial balance of ${pickFirm(rng)} on ${tbDate(y)} from the ledger balances below. Closing stock on that date was valued at ${rupees(closing)}.`, [balancesTable(shown)]),
      conventions: [ONLY_THESE, NO_CLOSING_STOCK, GST_GROSS, TB_BY_BALANCE, WHOLE],
      hints: ['Only ledger balances go in, so check which stock figure is one.', 'Input GST can be claimed from the government; output GST is owed to it.', 'An overdraft is owed to the bank.'],
      working: [...tbWorking(lines), { title: 'Left out', text: `Closing stock of ${rupees(closing)} is not a ledger balance yet.` }],
      explanation: `Input GST is a debit and output GST a credit; closing stock stays out, and each column totals ${rupees(t)}.`,
      title: `Trial balance on ${tbDate(y)}`,
      columns: LEDGER_COLUMNS,
      answer: tbRows(shown),
      distractors: ['Closing Stock', 'Suspense A/c', 'Cash at Bank', 'GST Payable'],
      errors: [
        err('Closing Stock', 'Entered closing stock.', 'It is not yet a ledger balance, and the columns would no longer agree.', true),
        err('Bank Overdraft', 'Put Bank Overdraft in the debit column.', 'An overdraft is owed to the bank, so it is a credit.'),
        err('Input CGST', 'Put Input CGST in the credit column.', 'Input tax is claimed from the government, so it is a debit.'),
        err('Output CGST', 'Put Output CGST in the debit column.', 'Output tax is owed to the government, so it is a credit.'),
        err('GST Payable', 'Netted the GST balances into one line.', 'Each GST balance goes in as it stands in the ledger, before any set-off.'),
        err('Cash at Bank', 'Wrote the overdraft as a bank balance.', 'The ledger shows an overdraft, which is owed to the bank, so it keeps its own name in the credit column.'),
      ],
    });
  },
  verify: verifyBuilt,
};

// ---------------------------------------------------------------- c7: a trial balance that agrees but is wrong

export const formatTbCorrectedTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-tb-corrected', 'c7', 'format', 'complex', 5),
  generate(rng) {
    const y = pickYearEnd(rng);
    const x = rng.step(3000, 12000, 500);
    const z = rng.step(14000, 30000, 1000);
    const pairs: Bal[] = [
      { name: 'Sales Returns', side: 'dr', amount: x },
      { name: 'Purchases Returns', side: 'cr', amount: x },
      { name: 'Drawings', side: 'dr', amount: z },
      { name: 'Commission Received', side: 'cr', amount: z },
    ];
    const lines = complete(rng, [...draw(rng, ['Purchases', 'Sundry Debtors', 'Sundry Creditors', 'Cash at Bank', 'Salaries', 'Machinery']), ...pairs]);
    if (lines === null) return null;
    const moved = new Set(pairs.map((b) => b.name));
    const printed = rng.shuffle(lines).map((b) => (moved.has(b.name) ? { ...b, side: flip(b.side) } : b));
    const t = sideSum(lines, 'dr');
    return tbBody(rng, {
      prompt: rich(`The trial balance below was drawn up for ${pickFirm(rng)} on ${tbDate(y)}. Its totals agree, but some balances are in the wrong column. All the amounts are right. Draw up the corrected trial balance.`, [printedTb(printed, 'Trial balance as drawn up')]),
      conventions: [ONLY_THESE, TB_BY_BALANCE, WHOLE],
      hints: ['Agreement of the totals does not prove each line is right.', 'Check every line against the rule for its column.'],
      working: [
        { title: 'Lines moved', text: `Sales Returns and Drawings move to the debit column; Purchases Returns and Commission Received move to the credit column.` },
        { title: 'Totals', text: `The moves cancel out, so each column still totals ${rupees(t)}.` },
      ],
      explanation: `The misplaced lines happened to offset each other, which is why the totals agreed. The corrected trial balance also totals ${rupees(t)}.`,
      title: `Corrected trial balance on ${tbDate(y)}`,
      columns: LEDGER_COLUMNS,
      answer: tbRows(printed.map((b) => ({ ...b, side: naturalSide(b.name) }))),
      distractors: ['Suspense A/c', 'Closing Stock'],
      errors: [
        err('Drawings', 'Left Drawings in the credit column because the totals agreed.', 'Agreement proves nothing about a single line; Drawings are a debit.', true),
        err('Commission Received', 'Left Commission Received in the debit column.', 'It is an income, so it is a credit.'),
        err('Suspense A/c', 'Opened a Suspense Account.', 'Nothing is left to park; moving the lines corrects the trial balance.'),
      ],
    });
  },
  verify(q) {
    const printed = readPrinted(q.prompt.tables?.[0]);
    const corrected = printed.map((b) => ({ ...b, side: naturalSide(b.name) }));
    return near(sideSum(printed, 'dr'), sideSum(printed, 'cr')) && printed.some((b) => b.side !== naturalSide(b.name)) && formatOk(q, tbRows(corrected)) && q.errors.every((e) => q.labels.includes(e.value));
  },
};

// ---------------------------------------------------------------- c9: suspense

/** Lines with one unexplained shortfall and, as printed, one balance in the wrong column. */
interface Faulty {
  printed: Bal[];
  /** Every line in its proper column, with the shortfall still in it. */
  placed: Bal[];
  short: Side;
  residual: number;
  misplaced: Bal;
}

function drawFaulty(rng: Rng): Faulty | null {
  const head = rng.pick(['Drawings', 'Sales Returns', 'Purchases Returns', 'Discount Received'] as Head[]);
  const lines = complete(rng, draw(rng, ['Purchases', 'Sundry Debtors', 'Sundry Creditors', 'Cash in Hand', 'Machinery', 'Furniture', 'Rent', head]));
  if (lines === null) return null;
  const short: Side = rng.bool() ? 'dr' : 'cr';
  const residual = rng.step(300, 2400, 100);
  const cut = short === 'dr' ? 'Purchases' : 'Sales';
  const placed = rng.shuffle(lines.map((b) => (b.name === cut ? { ...b, amount: b.amount - residual } : b)));
  const printed = placed.map((b) => (b.name === head ? { ...b, side: flip(b.side) } : b));
  const misplaced = placed.find((b) => b.name === head);
  if (!misplaced) return null;
  // The printed totals must differ, and each named slip must give its own figure.
  const printedGap = sideSum(printed, 'dr') - sideSum(printed, 'cr');
  const oneTotal = Math.abs(printedGap + (misplaced.side === 'dr' ? misplaced.amount : -misplaced.amount));
  const clash = [Math.abs(printedGap), oneTotal].some((x) => x === 0 || x === residual || x === 2 * residual);
  return clash ? null : { printed, placed, short, residual, misplaced };
}

const suspenseConvention = 'First move any balance that is in the wrong column; any difference that then remains cannot be traced in time and goes to a Suspense Account.';

export const numSuspenseResidualTemplate: Template<NumericQuestion> = {
  ...meta('A04.num-suspense-residual', 'c9', 'numeric', 'medium', 3),
  generate(rng) {
    const y = pickYearEnd(rng);
    const f = drawFaulty(rng);
    if (f === null) return null;
    const pd = sideSum(f.printed, 'dr');
    const pc = sideSum(f.printed, 'cr');
    const m = f.misplaced.amount;
    const raw = Math.abs(pd - pc);
    const e = sideSum(f.placed, 'dr') - sideSum(f.placed, 'cr');
    const half = Math.abs(pd - pc + (f.misplaced.side === 'dr' ? m : -m));
    return numericBody({
      prompt: rich(`The trial balance of ${pickFirm(rng)} on ${tbDate(y)} is below. One balance, ${f.misplaced.name}, is in the wrong column. What amount goes to the Suspense Account to make the corrected trial balance agree?`, [printedTb(f.printed, 'Trial balance as drawn up')]),
      conventions: [ONLY_THESE, suspenseConvention, WHOLE_ANSWER],
      hints: ['Move the balance to its proper column first.', 'A move changes both totals.', 'Suspense takes only what is left.'],
      working: [
        { title: 'As printed', text: `Debit ${rupees(pd)}; credit ${rupees(pc)}` },
        { title: 'After the move', text: `Debit ${rupees(sideSum(f.placed, 'dr'))}; credit ${rupees(sideSum(f.placed, 'cr'))}` },
        { title: 'Suspense', text: `The remaining difference is ${rupees(f.residual)}, on the ${word(f.short)} side.` },
      ],
      explanation: `Moving ${f.misplaced.name} leaves the ${word(f.short)} column short by ${rupees(f.residual)}, and only that amount goes to the Suspense Account.`,
      answer: Math.abs(e),
      errors: [
        err(raw, 'Took the difference as printed.', 'The misplaced balance causes part of that gap, and it is corrected by moving the line.', true),
        err(half, 'Changed only one total when moving the balance.', 'The move comes off one column and goes on the other.'),
        err(2 * f.residual, 'Doubled the remaining difference.', 'The Suspense Account takes the difference once.'),
      ],
    });
  },
  verify(q) {
    const printed = readPrinted(q.prompt.tables?.[0]).map((b) => ({ ...b, side: naturalSide(b.name) }));
    return near(q.answer, Math.abs(sideSum(printed, 'dr') - sideSum(printed, 'cr')));
  },
};

export const formatTbSuspenseTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-tb-suspense', 'c9', 'format', 'complex', 5),
  generate(rng) {
    const y = pickYearEnd(rng);
    const f = drawFaulty(rng);
    if (f === null) return null;
    const final = [...f.placed, { name: 'Suspense A/c', side: f.short, amount: f.residual }];
    const t = sideSum(final, 'dr');
    return tbBody(rng, {
      prompt: rich(`The trial balance of ${pickFirm(rng)} on ${tbDate(y)} is below, and its totals differ. Draw up the corrected trial balance. All the amounts are as they stand in the ledger.`, [printedTb(f.printed, 'Trial balance as drawn up')]),
      conventions: [ONLY_THESE, suspenseConvention, WHOLE],
      hints: ['Check each line against the rule for its column.', 'Move what is misplaced, then total both columns.', 'The Suspense Account goes in the column that is short.'],
      working: [
        { title: 'Move', text: `${f.misplaced.name} goes to the ${word(f.misplaced.side)} column.` },
        { title: 'Suspense', text: `The ${word(f.short)} column is then short by ${rupees(f.residual)}, so Suspense A/c goes there.` },
        { title: 'Totals', text: `Each column totals ${rupees(t)}.` },
      ],
      explanation: `After the move, Suspense A/c of ${rupees(f.residual)} in the ${word(f.short)} column makes both totals ${rupees(t)}. It stays until the error is found.`,
      title: `Corrected trial balance on ${tbDate(y)}`,
      columns: LEDGER_COLUMNS,
      answer: tbRows(final),
      distractors: ['Profit and Loss A/c', 'Closing Stock'],
      errors: [
        err('Suspense A/c', 'Put the whole printed difference in Suspense A/c.', 'First move the misplaced balance; only what remains is suspense.', true),
        err(f.misplaced.name, `Left ${f.misplaced.name} where it was.`, `${f.misplaced.name} belongs in the ${word(f.misplaced.side)} column.`),
      ],
    });
  },
  verify(q) {
    const placed = readPrinted(q.prompt.tables?.[0]).map((b) => ({ ...b, side: naturalSide(b.name) }));
    const gap = sideSum(placed, 'dr') - sideSum(placed, 'cr');
    const final: Bal[] = [...placed, { name: 'Suspense A/c', side: gap < 0 ? 'dr' : 'cr', amount: Math.abs(gap) }];
    return formatOk(q, tbRows(final)) && q.errors.every((e) => q.labels.includes(e.value));
  },
};

const suspenseAnswer = (x: number, column: string) => `Suspense A/c ${rupees(x)} in the ${column} column`;

export const mcqSuspenseSideTemplate: Template<McqQuestion> = {
  ...meta('A04.mcq-suspense-side', 'c9', 'mcq', 'easy', 1),
  generate(rng) {
    const big = rng.step(200000, 600000, 1000);
    const gap = rng.step(400, 6000, 200);
    const debitShort = rng.bool();
    const d = debitShort ? big - gap : big;
    const c = debitShort ? big : big - gap;
    const short = debitShort ? 'debit' : 'credit';
    const long = debitShort ? 'credit' : 'debit';
    return mcqBody(rng, {
      prompt: rich(`The trial balance of ${pickFirm(rng)} shows a debit total of ${rupees(d)} and a credit total of ${rupees(c)}. The error cannot be found in time. How is the trial balance made to agree so that the work can go on?`),
      conventions: ['All ledger balances, including cash and bank, have been transferred, and the difference cannot be traced before the final accounts are due.'],
      hints: ['Which column is short?', 'A temporary account takes the difference in the short column.'],
      working: [
        { title: 'Difference', text: `${rupees(big)} - ${rupees(big - gap)} = ${rupees(gap)}` },
        { title: 'Column', text: `The ${short} column is short, so Suspense A/c goes in the ${short} column.` },
      ],
      explanation: `The ${short} total is short by ${rupees(gap)}, so a Suspense Account of that amount is placed in the ${short} column until the error is found.`,
      correct: suspenseAnswer(gap, short),
      errors: [
        err(suspenseAnswer(gap, long), 'Put the Suspense Account in the bigger column.', 'The amount is right, but it must go in the short column; in the bigger one it widens the gap.', true),
        err(suspenseAnswer(gap / 2, short), 'Used half the difference.', 'The column is right, but half the difference would still leave the totals apart.'),
        err(`Capital ${rupees(gap)} added in the ${short} column`, 'Forced the difference into Capital.', 'A difference is never absorbed in an existing account; it stays visible in a temporary account.'),
      ],
    });
  },
  verify(q) {
    const [d, c] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    if (d === undefined || c === undefined) return false;
    return mcqOk(q, suspenseAnswer(Math.abs(d - c), d < c ? 'debit' : 'credit'));
  },
};

// ---------------------------------------------------------------- c6: methods

const both = (d: number, c: number) => `Debit column ${rupees(d)} and credit column ${rupees(c)}`;
const only = (column: string, x: number) => `${column} column only: ${rupees(x)}`;

export const mcqTbMethodTemplate: Template<McqQuestion> = {
  ...meta('A04.mcq-tb-method', 'c6', 'mcq', 'easy', 1),
  generate(rng) {
    const a = rng.step(30000, 90000, 1000);
    const b = rng.step(5000, 25000, 1000);
    const cash = rng.bool();
    const d = cash ? a : b;
    const c = cash ? b : a;
    const account = cash ? 'Cash A/c' : 'Sundry Creditors A/c';
    const totalMethod = rng.bool();
    const x = a - b;
    const big = cash ? 'Debit' : 'Credit';
    const small = cash ? 'Credit' : 'Debit';
    const correct = totalMethod ? both(d, c) : only(big, x);
    return mcqBody(rng, {
      prompt: rich(`In the ledger, the debit side of ${account} totals ${rupees(d)} and the credit side totals ${rupees(c)}. What is entered for this account in a trial balance prepared by the ${totalMethod ? 'total' : 'balance'} method?`),
      conventions: [WHOLE],
      hints: ['The total method copies the total of each side.', 'The balance method enters only the difference, in the column of the bigger side.'],
      working: [
        { title: 'Totals', text: both(d, c) },
        { title: 'Balance', text: `${rupees(a)} - ${rupees(b)} = ${rupees(x)}, a ${big.toLowerCase()} balance` },
      ],
      explanation: totalMethod ? `The total method enters both side totals: ${rupees(d)} and ${rupees(c)}.` : `The balance method enters the single balance of ${rupees(x)} in the ${big.toLowerCase()} column.`,
      correct,
      errors: totalMethod
        ? [
            err(only(big, x), 'Used the balance method.', 'That is the balance; the total method enters the total of each side.', true),
            err(both(c, d), 'Swapped the columns.', 'The amounts are right, but each total stays on its own side.'),
            err(only(big, a), 'Entered only the bigger total.', 'The total method needs both totals.'),
          ]
        : [
            err(both(d, c), 'Used the total method.', 'Those are the side totals; the balance method enters one figure.', true),
            err(only(small, x), 'Put the balance in the smaller side’s column.', 'The amount is right, but the balance belongs with the bigger side.'),
            err(only(big, a), 'Entered the bigger total as the balance.', 'The column is right, but the balance is the difference between the totals.'),
          ],
    });
  },
  verify(q) {
    const [d, c] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    if (d === undefined || c === undefined) return false;
    return mcqOk(q, / total method/.test(q.prompt.text) ? both(d, c) : only(d > c ? 'Debit' : 'Credit', Math.abs(d - c)));
  },
};

const totalsTable = (rows: JournalLine[]): Table =>
  table(['Account', 'Debit side total ₹', 'Credit side total ₹'], accountTotals(rows).map((t) => [t.account, t.dr > 0 ? rupees(t.dr) : '—', t.cr > 0 ? rupees(t.cr) : '—']), 'Totals of the ledger accounts');

const readTotals = (tb: Table | undefined) =>
  (tb?.rows ?? []).map((r) => ({ account: r[0] ?? '', dr: r[1] === '—' ? 0 : readAmount(r[1]), cr: r[2] === '—' ? 0 : readAmount(r[2]) }));

export const numTbMethodsTemplate: Template<NumericQuestion> = {
  ...meta('A04.num-tb-methods', 'c6', 'numeric', 'medium', 3),
  generate(rng) {
    const { rows } = firstMonth(rng);
    const totals = accountTotals(rows);
    const totalMethod = sumOf(totals.map((t) => t.dr));
    const balanceMethod = sumOf(totals.map((t) => Math.max(t.dr - t.cr, 0)));
    const larger = sumOf(totals.map((t) => Math.max(t.dr, t.cr)));
    const asked = rng.bool();
    const answer = asked ? totalMethod : balanceMethod;
    const name = asked ? 'total' : 'balance';
    return numericBody({
      prompt: rich(`The ledger accounts of ${pickFirm(rng)} on 30 April have the totals below, before any balance is written in. What is the total of each column of the trial balance prepared by the ${name} method?`, [totalsTable(rows)]),
      conventions: ['No account has been balanced yet, so the figures shown exclude any balance carried down.', WHOLE_ANSWER],
      hints: asked ? ['Copy the side totals across.', 'Add the debit side totals.'] : ['Find the balance of each account first.', 'Add the debit balances.'],
      working: asked
        ? [{ title: 'Debit column', text: `The debit side totals add up to ${rupees(totalMethod)}; so do the credit side totals.` }]
        : [{ title: 'Balances', text: `${totals.map((t) => `${t.account} ${rupees(Math.abs(t.dr - t.cr))} ${t.dr > t.cr ? 'Dr' : 'Cr'}`).join('; ')}` }, { title: 'Debit column', text: `The debit balances add up to ${rupees(balanceMethod)}; so do the credit balances.` }],
      explanation: `The ${name} method gives a total of ${rupees(answer)} in each column.`,
      answer,
      errors: [
        err(asked ? balanceMethod : totalMethod, asked ? 'Used the balance method.' : 'Used the total method.', asked ? 'The total method copies the side totals, not the balances.' : 'The balance method enters only each account’s difference.', true),
        err(larger, 'Added the bigger side of every account.', 'That mixes debit and credit figures, so it is neither method.'),
        err(2 * answer, 'Added both columns together.', 'Each column is totalled on its own.'),
      ],
    });
  },
  verify(q) {
    const totals = readTotals(q.prompt.tables?.[0]);
    const want = / total method/.test(q.prompt.text) ? sumOf(totals.map((t) => t.dr)) : sumOf(totals.map((t) => Math.max(t.dr - t.cr, 0)));
    return near(q.answer, want);
  },
};

const FOUR = ['Dr balance ₹', 'Cr balance ₹', 'Dr total ₹', 'Cr total ₹'];

function fourRows(totals: { account: string; dr: number; cr: number }[]): FormatRow[] {
  const rows = totals.map((t) => row(t.account, [t.dr > t.cr ? t.dr - t.cr : null, t.cr > t.dr ? t.cr - t.dr : null, t.dr > 0 ? t.dr : null, t.cr > 0 ? t.cr : null]));
  const add = (i: number) => sumOf(rows.map((r) => r.cells[i] ?? 0));
  return [...rows, row(L.total, [add(0), add(1), add(2), add(3)], { subtotal: true })];
}

export const formatTotalAndBalanceTemplate: Template<FormatQuestion> = {
  ...meta('A04.format-total-and-balance', 'c6', 'format', 'complex', 6),
  generate(rng) {
    const { rows } = firstMonth(rng);
    const answer = fourRows(accountTotals(rows));
    const total = answer[answer.length - 1]?.cells ?? [];
    return ledgerBody(rng, {
      prompt: rich(`Using the totals below, prepare the trial balance of ${pickFirm(rng)} on 30 April by the total and balance method. The first two columns take each account’s balance and the last two take its side totals.`, [totalsTable(rows)]),
      conventions: ['No account has been balanced yet, so the figures shown exclude any balance carried down.', 'Leave a cell blank when an account has no figure for it.', WHOLE],
      hints: ['Copy the side totals into the last two columns.', 'Each account’s difference goes in the balance column of its bigger side.', 'Check each pair of columns agrees.'],
      working: [
        { title: 'Balance columns', text: `Debit balances and credit balances each total ${rupees(total[0] ?? 0)}.` },
        { title: 'Total columns', text: `Debit totals and credit totals each total ${rupees(total[2] ?? 0)}.` },
      ],
      explanation: `The total columns agree at ${rupees(total[2] ?? 0)} and the balance columns at ${rupees(total[0] ?? 0)}: the method shows both checks on one statement.`,
      title: 'Trial balance on 30 April',
      columns: FOUR,
      answer,
      distractors: ['Closing Stock', 'Suspense A/c'],
      errors: [err('Bank A/c', 'Put the Bank A/c side total in the balance column.', 'The balance is the difference between the two side totals.', true)],
    });
  },
  verify(q) {
    return ledgerOk(q, fourRows(readTotals(q.prompt.tables?.[0])));
  },
};

// ---------------------------------------------------------------- c7: from journal to trial balance

const SET_ID = 'A04.set-journal-to-tb';

function monthLines(rows: JournalLine[]): Bal[] {
  return accountTotals(rows).map((t) => ({ name: t.account, side: t.dr > t.cr ? 'dr' : 'cr', amount: Math.abs(t.dr - t.cr) }));
}

export const setJournalToTbTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c7', 'set', 'complex', 10),
  generate(rng, ctx) {
    const firm = pickFirm(rng);
    const { rows, supplier } = firstMonth(rng);
    const bank = accountRows(rows, 'Bank A/c', null, 'carry');
    const tb = monthLines(rows);
    const owed = tb.find((b) => b.name === supplier)?.amount ?? 0;
    const bought = rows.find((r) => r.credit === supplier)?.amount ?? 0;
    const paid = rows.find((r) => r.debit === supplier)?.amount ?? 0;
    const t = sideSum(tb, 'dr');
    const base = (n: number) => ({ id: `gen:${SET_ID}:1:${ctx.seed}#${n}`, templateId: SET_ID, topicId: 'A04', conceptId: 'c7', difficulty: 'complex' as const });
    const a = ledgerBody(rng, {
      prompt: rich('(a) Post the entries to Bank A/c and balance it on 30 April.'),
      conventions: [CARRY],
      hints: [],
      working: [],
      explanation: 'Money in is on the debit side and money out on the credit side; the debit side is bigger, so the balance carried down goes on the credit side.',
      title: 'Bank A/c',
      columns: LEDGER_COLUMNS,
      answer: bank,
      distractors: [L.cdTo, L.bdBy, 'By Capital A/c', 'To Rent A/c'],
      errors: [err(L.cdTo, 'Wrote the balance carried down on the debit side.', 'The debit side is the bigger one.', true)],
    });
    const b = numericBody({
      prompt: rich(`(b) What is the balance of ${supplier} on 30 April?`),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `${rupees(bought)} was bought on credit and ${rupees(paid)} paid, so ${rupees(owed)} is still owed.`,
      answer: owed,
      errors: [
        err(bought, 'Gave the purchases.', 'The payment comes off.', true),
        err(paid, 'Gave the payment.', 'The balance is what is still owed.'),
        err(bought + paid, 'Added the payment.', 'A payment reduces what is owed.'),
      ],
    });
    const c = tbBody(rng, {
      prompt: rich('(c) Prepare the trial balance on 30 April by the balance method.'),
      conventions: [BEFORE_CLOSING],
      hints: [],
      working: [],
      explanation: `Every account’s balance goes in by its side, and each column totals ${rupees(t)}.`,
      title: 'Trial balance on 30 April',
      columns: LEDGER_COLUMNS,
      answer: tbRows(tb),
      distractors: ['Suspense A/c', 'Closing Stock'],
      errors: [err('Drawings A/c', 'Put Drawings A/c in the credit column.', 'Drawings are a debit balance.', true)],
    });
    if (a === null || b === null || c === null) return null;
    const items: SetQuestion['items'] = [
      { ...base(1), kind: 'format', marks: 4, ...a },
      { ...base(2), kind: 'numeric', marks: 2, ...b },
      { ...base(3), kind: 'format', marks: 4, ...c },
    ];
    return {
      prompt: rich(`${firm} started business on 1 April. The journal entries for April are below.`, [journalTable(rows)]),
      conventions: [JOURNAL_RIGHT, WHOLE],
      hints: ['Post first; the trial balance comes from the balanced accounts.', 'Each person’s account is opened in that person’s name.'],
      working: [
        { title: 'Bank', text: `The balance carried down is ${rupees(tb.find((x) => x.name === 'Bank A/c')?.amount ?? 0)}.` },
        { title: 'Trial balance', text: `Each column totals ${rupees(t)}.` },
      ],
      explanation: 'The journal feeds the ledger, the ledger gives the balances, and the balances make the trial balance.',
      items,
    };
  },
  verify(q) {
    const rows = readJournal(q.prompt.tables?.[0]);
    const [a, b, c] = q.items;
    if (a?.kind !== 'format' || b?.kind !== 'numeric' || c?.kind !== 'format') return false;
    const owner = /of (.+? A\/c) on/.exec(b.prompt.text)?.[1] ?? '';
    const tb = monthLines(rows);
    return ledgerOk(a, accountRows(rows, 'Bank A/c', null, 'carry')) && near(b.answer, tb.find((x) => x.name === owner)?.amount ?? NaN) && formatOk(c, tbRows(tb)) && sumOf(q.items.map((i) => i.marks)) === q.marks;
  },
};

export const trialTemplates = [
  mcqTbSideTemplate,
  mcqMisplacedTemplate,
  numTbTotalTemplate,
  numMissingCapitalTemplate,
  numMissingBankTemplate,
  formatTbGivenTemplate,
  formatTbBalancesTemplate,
  formatTbGstTemplate,
  formatTbCorrectedTemplate,
  numSuspenseResidualTemplate,
  formatTbSuspenseTemplate,
  mcqSuspenseSideTemplate,
  mcqTbMethodTemplate,
  numTbMethodsTemplate,
  formatTotalAndBalanceTemplate,
  setJournalToTbTemplate,
] as Template[];
