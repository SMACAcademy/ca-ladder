/**
 * A03 accounting equation: missing figures, the effect of a transaction, the position after several
 * transactions, profit from the change in equity, and a statement of the position. Each `verify`
 * rebuilds the answer from the printed tables.
 */
import type { CommonError, FormatQuestion, FormatRow, McqQuestion, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  STOCK_ASSET,
  WHOLE,
  WHOLE_ANSWER,
  err,
  formatBody,
  formatOk,
  mcqBody,
  mcqOk,
  meta,
  near,
  numericBody,
  pickCast,
  readAmount,
  rupees,
  rupeesIn,
  type Body,
} from './A03.shared';

const cell = (q: { prompt: { tables?: { rows: string[][] }[] } }, r: number, c = 1, t = 0) => readAmount(q.prompt.tables?.[t]?.rows[r]?.[c]);

// ---------------------------------------------------------------- the missing figure

type Missing = 'assets' | 'liabilities' | 'capital';

export const numericEquationMissingTemplate: Template<NumericQuestion> = {
  ...meta('A03.numeric-equation-missing', 'c2', 'numeric', 'easy', 2),
  generate(rng): Body<NumericQuestion> | null {
    const { firm } = pickCast(rng);
    const capital = rng.step(200000, 1500000, 10000);
    const liabilities = rng.step(50000, 600000, 5000);
    const assets = capital + liabilities;
    const missing = rng.pick<Missing>(['assets', 'liabilities', 'capital']);
    const shown = (name: Missing, v: number) => (name === missing ? '?' : rupees(v));
    const answer = { assets, liabilities, capital }[missing];
    const rows = [[shown('assets', assets), shown('liabilities', liabilities), shown('capital', capital)]];
    const known = missing === 'assets' ? [liabilities, capital] : [assets, missing === 'capital' ? liabilities : capital];
    const [x = 0, y = 0] = known;
    const errors: CommonError<number>[] =
      missing === 'assets'
        ? [err(Math.abs(x - y), 'Took one figure from the other.', 'Assets equal capital plus liabilities, so the two are added.', true), err(x, 'Gave the liabilities.', 'Assets are funded by both capital and liabilities.'), err(y, 'Gave the capital.', 'Assets are funded by both capital and liabilities.')]
        : [err(x + y, 'Added the two figures.', `${missing === 'capital' ? 'Capital is' : 'Liabilities are'} what is left after the other claim is taken from the assets.`, true), err(x, 'Gave the assets.', 'Assets are the total of both claims, not one claim.'), err(y, missing === 'capital' ? 'Gave the liabilities.' : 'Gave the capital.', 'That figure is given; the question asks for the other claim.')];
    return numericBody({
      prompt: rich(`The figures of ${firm} on one date are below. Find the missing figure.`, [table(['Assets', 'Liabilities', 'Capital'], rows)]),
      conventions: [WHOLE_ANSWER],
      hints: ['Assets = Liabilities + Capital.'],
      working: [{ title: 'Use the equation', text: `Assets ${rupees(assets)} = Liabilities ${rupees(liabilities)} + Capital ${rupees(capital)}` }],
      explanation: `What the business owns equals what it owes to outsiders and to its owner, so the missing figure for ${missing} is ${rupees(answer)}.`,
      answer,
      errors,
    });
  },
  verify(q) {
    const cells = q.prompt.tables?.[0]?.rows[0] ?? [];
    const [a, l, c] = cells.map(readAmount);
    const at = cells.indexOf('?');
    if (a === undefined || l === undefined || c === undefined) return false;
    const expected = at === 0 ? l + c : at === 1 ? a - c : a - l;
    return near(q.answer, expected);
  },
};

// ---------------------------------------------------------------- the effect of one transaction

type Fx = [number, number, number];

function effectText([a, l, c]: Fx, n: number): string {
  if (a === 0 && l === 0 && c === 0) return 'Total assets, liabilities and capital do not change';
  const say = (name: string, x: number) => `${name} ${x > 0 ? 'up' : 'down'} by ${rupees(n)}`;
  const parts = [a !== 0 ? say('Assets', a) : null, l !== 0 ? say('Liabilities', l) : null, c !== 0 ? say('Capital', c) : null].filter((x) => x !== null);
  return parts.join('; ');
}

interface Effect {
  text: (a: string) => string;
  fx: Fx;
  note: string;
  slips: { fx: Fx; mistake: string; why: string; key?: true }[];
}

const EFFECTS: Effect[] = [
  {
    text: (a) => `The owner brings in ${a} in cash as further capital.`,
    fx: [1, 0, 1],
    note: 'Cash rises and so does the owner’s claim.',
    slips: [
      { fx: [1, 1, 0], mistake: 'Treated the owner’s money as a loan.', why: 'Money from the owner adds to capital, not to what is owed to outsiders.', key: true },
      { fx: [0, 0, 1], mistake: 'Recorded only the rise in capital.', why: 'Cash rises as well, so both sides of the equation move.' },
      { fx: [-1, 0, -1], mistake: 'Read it as a withdrawal.', why: 'Money came into the business, so assets and capital rise.' },
    ],
  },
  {
    text: (a) => `A loan of ${a} is received in cash from a friend of the owner.`,
    fx: [1, 1, 0],
    note: 'Cash rises and the business owes the lender.',
    slips: [
      { fx: [1, 0, 1], mistake: 'Treated the loan as capital.', why: 'The lender is an outsider who must be repaid.', key: true },
      { fx: [0, 1, 0], mistake: 'Recorded only the liability.', why: 'Cash rises as well, so both sides of the equation move.' },
      { fx: [-1, -1, 0], mistake: 'Read it as repaying a loan.', why: 'The loan was received, so assets and liabilities rise.' },
    ],
  },
  {
    text: (a) => `Furniture is bought for ${a} in cash.`,
    fx: [0, 0, 0],
    note: 'One asset falls and another rises by the same sum.',
    slips: [
      { fx: [-1, 0, -1], mistake: 'Treated the furniture as an expense.', why: 'Furniture is an asset, so what the business owns only changes form.', key: true },
      { fx: [1, 1, 0], mistake: 'Treated it as a credit purchase.', why: 'It was paid for in cash, so nothing is owed.' },
      { fx: [1, 0, 1], mistake: 'Counted the furniture and missed the cash paid.', why: 'Cash fell by the same sum, so total assets stay the same.' },
    ],
  },
  {
    text: (a) => `Goods costing ${a} are bought on credit.`,
    fx: [1, 1, 0],
    note: 'Stock rises and the business owes the supplier.',
    slips: [
      { fx: [0, 0, 0], mistake: 'Treated it as a cash purchase.', why: 'No cash left, so assets rise and so do liabilities.', key: true },
      { fx: [1, 0, 1], mistake: 'Treated the goods as income.', why: 'The goods must be paid for, so a liability arises.' },
      { fx: [0, 1, -1], mistake: 'Treated the goods as an expense.', why: 'Under the stated convention the goods are an asset until sold.' },
    ],
  },
  {
    text: (a) => `A creditor is paid ${a} in cash.`,
    fx: [-1, -1, 0],
    note: 'Cash falls and the debt falls with it.',
    slips: [
      { fx: [-1, 0, -1], mistake: 'Treated the payment as an expense.', why: 'It settles a debt, so liabilities fall and capital stays the same.', key: true },
      { fx: [0, -1, 0], mistake: 'Recorded only the fall in the debt.', why: 'Cash falls as well, so both sides of the equation move.' },
      { fx: [-1, 1, 0], mistake: 'Raised the liability.', why: 'Paying a creditor reduces what is owed.' },
    ],
  },
  {
    text: (a) => `Rent of ${a} is paid in cash.`,
    fx: [-1, 0, -1],
    note: 'Cash falls, and an expense reduces the owner’s claim.',
    slips: [
      { fx: [-1, -1, 0], mistake: 'Treated it as paying off a debt.', why: 'No debt was recorded for this rent; it is an expense, which lowers capital.', key: true },
      { fx: [0, 0, 0], mistake: 'Treated the rent as an asset.', why: 'Nothing is left to show for the rent once the period is used.' },
      { fx: [-1, 0, 0], mistake: 'Recorded only the fall in cash.', why: 'The equation must still balance, so capital falls too.' },
    ],
  },
  {
    text: (a) => `The owner withdraws ${a} in cash for personal use.`,
    fx: [-1, 0, -1],
    note: 'Cash falls and so does the owner’s claim.',
    slips: [
      { fx: [-1, -1, 0], mistake: 'Treated the owner as a creditor being repaid.', why: 'The owner’s claim is capital, so capital falls.', key: true },
      { fx: [1, 0, 1], mistake: 'Read it as capital brought in.', why: 'The money left the business.' },
      { fx: [-1, 0, 0], mistake: 'Recorded only the fall in cash.', why: 'The equation must still balance, so capital falls too.' },
    ],
  },
  {
    text: (a) => `Commission of ${a} is received in cash.`,
    fx: [1, 0, 1],
    note: 'Cash rises, and income adds to the owner’s claim.',
    slips: [
      { fx: [1, 1, 0], mistake: 'Treated the income as a liability.', why: 'The money need not be returned, so it adds to capital through profit.', key: true },
      { fx: [0, 0, 1], mistake: 'Recorded only the rise in capital.', why: 'Cash rises as well, so both sides of the equation move.' },
      { fx: [0, 0, 0], mistake: 'Thought income does not touch the equation.', why: 'Income raises assets and the owner’s claim.' },
    ],
  },
  {
    text: (a) => `A contract is signed to buy goods worth ${a} next year; nothing has been delivered or paid.`,
    fx: [0, 0, 0],
    note: 'Nothing has changed hands yet, so there is no transaction to record.',
    slips: [
      { fx: [1, 1, 0], mistake: 'Recorded the contract as a credit purchase.', why: 'No goods have arrived and nothing is owed yet.', key: true },
      { fx: [-1, -1, 0], mistake: 'Read it as paying a creditor.', why: 'Nothing has been paid.' },
      { fx: [-1, 0, -1], mistake: 'Treated it as an expense.', why: 'Nothing has been spent or used.' },
    ],
  },
  {
    text: (a) => `A debtor pays ${a} in cash.`,
    fx: [0, 0, 0],
    note: 'Cash rises and debtors fall by the same sum.',
    slips: [
      { fx: [1, 0, 1], mistake: 'Treated the receipt as new income.', why: 'The income was counted at the sale. This only changes one asset into another.', key: true },
      { fx: [1, 1, 0], mistake: 'Treated the receipt as a liability.', why: 'The money is owed to nobody; it clears a debtor.' },
      { fx: [-1, 0, -1], mistake: 'Treated the fall in debtors as a loss.', why: 'Debtors fell because cash came in, so total assets stay the same.' },
    ],
  },
];

/** The effect, read from the words of the transaction. */
function fxOf(text: string): Fx | null {
  if (/contract is signed/.test(text)) return [0, 0, 0];
  if (/further capital|Commission/.test(text)) return [1, 0, 1];
  if (/loan|bought on credit/.test(text)) return [1, 1, 0];
  if (/Furniture|debtor pays/.test(text)) return [0, 0, 0];
  if (/creditor is paid/.test(text)) return [-1, -1, 0];
  if (/Rent|withdraws/.test(text)) return [-1, 0, -1];
  return null;
}

export const mcqEffectOnEquationTemplate: Template<McqQuestion> = {
  ...meta('A03.mcq-effect-on-equation', 'c2', 'mcq', 'easy', 1),
  generate(rng) {
    const { firm } = pickCast(rng);
    const e = rng.pick(EFFECTS);
    const n = rng.step(5000, 300000, 1000);
    const correct = effectText(e.fx, n);
    return mcqBody(rng, {
      prompt: rich(`${e.text(rupees(n))}\n\nWhat is the effect on the accounting equation of ${firm}?`),
      conventions: [STOCK_ASSET],
      hints: ['Name the two things that change, then check that assets still equal liabilities plus capital.'],
      working: [{ title: 'Two sides', text: e.note }],
      explanation: `${e.note} ${correct}.`,
      correct,
      errors: e.slips.map((s) => err(effectText(s.fx, n), s.mistake, s.why, s.key)),
    });
  },
  verify(q) {
    const [text = ''] = q.prompt.text.split('\n\n');
    const n = rupeesIn(text)[0];
    const fx = fxOf(text);
    return n !== undefined && fx !== null && mcqOk(q, effectText(fx, n));
  },
};

// ---------------------------------------------------------------- the position after several transactions

interface Month {
  cash: number;
  stock: number;
  creditors: number;
  capital: number;
  bought: number;
  costSold: number;
  soldFor: number;
  rent: number;
  drawn: number;
  paidCreditors: number;
}

function drawMonth(rng: Rng): Month | null {
  const cash = rng.step(100000, 400000, 10000);
  const stock = rng.step(100000, 400000, 10000);
  const creditors = rng.step(50000, 200000, 10000);
  const bought = rng.step(30000, 150000, 5000);
  const costSold = rng.step(30000, 120000, 5000);
  const soldFor = costSold + rng.step(5000, 40000, 1000);
  const rent = rng.step(5000, 20000, 1000);
  const drawn = rng.step(5000, 30000, 1000);
  const paidCreditors = rng.step(10000, 50000, 5000);
  const m = { cash, stock, creditors, capital: cash + stock - creditors, bought, costSold, soldFor, rent, drawn, paidCreditors };
  return m.capital > 0 && costSold <= stock + bought ? m : null;
}

const openingRows = (m: Month) => [
  ['Cash', rupees(m.cash)],
  ['Stock', rupees(m.stock)],
  ['Creditors', rupees(m.creditors)],
  ['Capital', rupees(m.capital)],
];

const eventRows = (m: Month) => [
  ['Bought goods on credit', rupees(m.bought)],
  ['Goods sold for cash: selling price', rupees(m.soldFor)],
  ['The same goods: cost', rupees(m.costSold)],
  ['Rent paid in cash', rupees(m.rent)],
  ['Owner’s cash drawings', rupees(m.drawn)],
  ['Paid to creditors in cash', rupees(m.paidCreditors)],
];

const closingCash = (m: Month) => m.cash + m.soldFor - m.rent - m.drawn - m.paidCreditors;
const closingStock = (m: Month) => m.stock + m.bought - m.costSold;
const closingCreditors = (m: Month) => m.creditors + m.bought - m.paidCreditors;
const closingCapital = (m: Month) => m.capital + (m.soldFor - m.costSold) - m.rent - m.drawn;

/** The month, read back from the two printed tables. */
function monthOf(q: { prompt: { tables?: { rows: string[][] }[] } }): Month {
  const o = (r: number) => cell(q, r, 1, 0);
  const e = (r: number) => cell(q, r, 1, 1);
  return { cash: o(0), stock: o(1), creditors: o(2), capital: o(3), bought: e(0), soldFor: e(1), costSold: e(2), rent: e(3), drawn: e(4), paidCreditors: e(5) };
}

export const numericEquationAfterTemplate: Template<NumericQuestion> = {
  ...meta('A03.numeric-equation-after', 'c2', 'numeric', 'medium', 3),
  generate(rng): Body<NumericQuestion> | null {
    const { firm } = pickCast(rng);
    const m = drawMonth(rng);
    if (m === null) return null;
    const wantCapital = rng.bool();
    const profit = m.soldFor - m.costSold;
    const assets = closingCash(m) + closingStock(m);
    if (closingCash(m) <= 0) return null;
    const answer = wantCapital ? closingCapital(m) : assets;
    return numericBody({
      prompt: rich(`The opening position of ${firm} and the events of a month are below. Find ${wantCapital ? 'the closing capital' : 'the closing total assets'}.`, [
        table(['Opening position', 'Amount'], openingRows(m)),
        table(['Event', 'Amount'], eventRows(m)),
      ]),
      conventions: [STOCK_ASSET, 'Stock falls by the cost of the goods sold.', WHOLE_ANSWER],
      hints: ['Take each event in turn and ask which two items change.', wantCapital ? 'Only profit items and drawings change capital.' : 'Assets = Liabilities + Capital is a useful check.'],
      working: wantCapital
        ? [
            { title: 'Profit on the sale', text: `${rupees(m.soldFor)} − ${rupees(m.costSold)} = ${rupees(profit)}` },
            { title: 'Closing capital', text: `${rupees(m.capital)} + ${rupees(profit)} − ${rupees(m.rent)} − ${rupees(m.drawn)} = ${rupees(answer)}` },
          ]
        : [
            { title: 'Closing cash', text: `${rupees(m.cash)} + ${rupees(m.soldFor)} − ${rupees(m.rent)} − ${rupees(m.drawn)} − ${rupees(m.paidCreditors)} = ${rupees(closingCash(m))}` },
            { title: 'Closing stock', text: `${rupees(m.stock)} + ${rupees(m.bought)} − ${rupees(m.costSold)} = ${rupees(closingStock(m))}` },
            { title: 'Total assets', text: `${rupees(closingCash(m))} + ${rupees(closingStock(m))} = ${rupees(answer)}` },
          ],
      explanation: wantCapital
        ? `Capital moves only with the profit on sale, the expense and the drawings, giving ${rupees(answer)}.`
        : `Assets are the closing cash and stock, ${rupees(answer)}, which equal closing creditors of ${rupees(closingCreditors(m))} plus closing capital of ${rupees(closingCapital(m))}.`,
      answer,
      errors: wantCapital
        ? [
            err(answer + m.drawn, 'Left out the drawings.', 'Drawings reduce the owner’s claim, even though they are not an expense.', true),
            err(answer + m.costSold, 'Took the whole selling price as profit.', 'Only the excess of the selling price over cost adds to capital.'),
            err(answer + m.rent, 'Left out the rent.', 'An expense reduces capital.'),
            err(answer + m.bought, 'Added the credit purchase to capital.', 'Buying goods on credit raises assets and liabilities; capital is untouched.'),
          ]
        : [
            err(answer - m.bought, 'Left out the credit purchase.', 'The goods came in, so stock rises even though no cash left.', true),
            err(answer + m.costSold, 'Did not reduce stock for the goods sold.', 'Goods sold leave the stock at cost.'),
            err(answer + m.paidCreditors, 'Left out the payment to creditors.', 'That payment reduces cash.'),
            err(answer + m.drawn, 'Left out the drawings.', 'Drawings reduce cash.'),
          ],
    });
  },
  verify(q) {
    const m = monthOf(q);
    const capital = closingCapital(m);
    const creditors = closingCreditors(m);
    const expected = /closing capital/.test(q.prompt.text) ? capital : capital + creditors; // assets by way of the equation
    return near(q.answer, expected);
  },
};

export const formatPositionTemplate: Template<FormatQuestion> = {
  ...meta('A03.format-position-after', 'c2', 'format', 'complex', 5),
  generate(rng): Body<FormatQuestion> | null {
    const { firm } = pickCast(rng);
    const m = drawMonth(rng);
    if (m === null || closingCash(m) <= 0 || closingCreditors(m) <= 0 || closingCapital(m) <= 0 || closingStock(m) <= 0) return null;
    const total = closingCash(m) + closingStock(m);
    const rows: FormatRow[] = [
      { label: 'Capital', cells: [closingCapital(m), null] },
      { label: 'Creditors', cells: [closingCreditors(m), null] },
      { label: 'Cash', cells: [null, closingCash(m)] },
      { label: 'Stock', cells: [null, closingStock(m)] },
      { label: 'Total', cells: [total, total], subtotal: true },
    ];
    return formatBody(rng, {
      prompt: rich(`Prepare the statement of the position of ${firm} at the end of the month, so that the two sides of the accounting equation agree.`, [
        table(['Opening position', 'Amount'], openingRows(m)),
        table(['Event', 'Amount'], eventRows(m)),
      ]),
      conventions: [STOCK_ASSET, 'Stock falls by the cost of the goods sold.', WHOLE],
      hints: ['Work out cash, stock, creditors and capital one at a time.', 'The two totals must agree; if they do not, an event has been missed.'],
      working: [
        { title: 'Cash', text: `${rupees(m.cash)} + ${rupees(m.soldFor)} − ${rupees(m.rent)} − ${rupees(m.drawn)} − ${rupees(m.paidCreditors)} = ${rupees(closingCash(m))}` },
        { title: 'Stock', text: `${rupees(m.stock)} + ${rupees(m.bought)} − ${rupees(m.costSold)} = ${rupees(closingStock(m))}` },
        { title: 'Creditors', text: `${rupees(m.creditors)} + ${rupees(m.bought)} − ${rupees(m.paidCreditors)} = ${rupees(closingCreditors(m))}` },
        { title: 'Capital', text: `${rupees(m.capital)} + ${rupees(m.soldFor - m.costSold)} − ${rupees(m.rent)} − ${rupees(m.drawn)} = ${rupees(closingCapital(m))}` },
      ],
      explanation: `Both sides come to ${rupees(total)}, which is the check that every event was taken on both sides.`,
      title: 'Position at the end of the month',
      columns: ['Capital and liabilities ₹', 'Assets ₹'],
      answer: rows,
      distractors: ['Sales', 'Drawings', 'Rent'],
      errors: [
        err('Capital', 'Left drawings out of closing capital.', 'Drawings reduce the owner’s claim.', true),
        err('Stock', 'Did not reduce stock for the goods sold.', 'Goods sold leave the stock at cost.'),
        err('Creditors', 'Forgot the credit purchase or the payment.', 'Creditors rise with credit purchases and fall with payments.'),
      ],
    });
  },
  verify(q) {
    const m = monthOf(q);
    const a = closingCash(m) + closingStock(m);
    const expected: FormatRow[] = [
      { label: 'Capital', cells: [a - closingCreditors(m), null] },
      { label: 'Creditors', cells: [closingCreditors(m), null] },
      { label: 'Cash', cells: [null, closingCash(m)] },
      { label: 'Stock', cells: [null, closingStock(m)] },
      { label: 'Total', cells: [a, a], subtotal: true },
    ];
    return formatOk(q, expected) && near(a - closingCreditors(m), closingCapital(m));
  },
};

// ---------------------------------------------------------------- profit from the change in equity

const verdict = (x: number) => (x >= 0 ? `Profit of ${rupees(x)}` : `Loss of ${rupees(-x)}`);

export const mcqProfitOrLossTemplate: Template<McqQuestion> = {
  ...meta('A03.mcq-profit-or-loss', 'c2', 'mcq', 'medium', 2),
  generate(rng) {
    const { firm } = pickCast(rng);
    const liab0 = rng.step(100000, 500000, 10000);
    const assets0 = liab0 + rng.step(300000, 1200000, 10000);
    const liab1 = rng.step(100000, 500000, 10000);
    const change = rng.step(-300000, 300000, 10000); // change in equity
    const equity0 = assets0 - liab0;
    const equity1 = equity0 + change;
    const assets1 = equity1 + liab1;
    const added = rng.step(20000, 150000, 10000);
    const drawn = rng.step(20000, 150000, 10000);
    const result = change + drawn - added;
    if (result === 0 || change === 0 || added === drawn || change === added || change + drawn + added === 0) return null;
    const rows = [
      ['Assets at the start of the year', rupees(assets0)],
      ['Liabilities at the start of the year', rupees(liab0)],
      ['Assets at the end of the year', rupees(assets1)],
      ['Liabilities at the end of the year', rupees(liab1)],
      ['Further capital brought in during the year', rupees(added)],
      ['Drawings during the year', rupees(drawn)],
    ];
    return mcqBody(rng, {
      prompt: rich(`From the figures of ${firm} below, find the result of the year.`, [table(['Item', 'Amount'], rows)]),
      conventions: ['Capital at any date is assets less liabilities.'],
      hints: ['Find capital at each date.', 'Drawings took capital out, and fresh capital put it in; neither is part of the year’s result.'],
      working: [
        { title: 'Capital at each date', text: `Start ${rupees(equity0)}; end ${rupees(equity1)}` },
        { title: 'Result', text: `${rupees(equity1)} − ${rupees(equity0)} + ${rupees(drawn)} − ${rupees(added)} = ${result >= 0 ? rupees(result) : `−${rupees(-result)}`}` },
      ],
      explanation: `The rise or fall in capital, with drawings added back and fresh capital taken off, leaves the ${verdict(result).toLowerCase()}.`,
      correct: verdict(result),
      errors: [
        err(verdict(change - added), 'Did not add back the drawings.', 'Drawings lowered closing capital, but they are not a loss of the business.', true),
        err(verdict(-result), 'Got the amount right but swapped profit and loss.', 'After the adjustments, a rise is a profit and a fall is a loss.'),
        err(verdict(change), 'Used only the change in capital.', 'The change must be corrected for drawings and any fresh capital.'),
        err(verdict(change + drawn + added), 'Added the fresh capital.', 'Fresh capital raised closing capital without any profit, so it is taken off.'),
      ],
    });
  },
  verify(q) {
    const r = (i: number) => cell(q, i);
    const expected = r(2) - r(3) - (r(0) - r(1)) + r(5) - r(4);
    return mcqOk(q, verdict(expected));
  },
};

export const numericOpeningAssetsTemplate: Template<NumericQuestion> = {
  ...meta('A03.numeric-opening-assets', 'c2', 'numeric', 'complex', 3),
  generate(rng): Body<NumericQuestion> | null {
    const { firm } = pickCast(rng);
    const closingCap = rng.step(800000, 3000000, 10000);
    const profit = rng.step(100000, 500000, 10000);
    const drawn = rng.step(50000, 200000, 10000);
    const added = rng.step(50000, 300000, 10000);
    const openLiab = rng.step(200000, 900000, 10000);
    const closeTotal = closingCap + rng.step(200000, 900000, 10000);
    const openCap = closingCap - profit + drawn - added;
    const answer = openCap + openLiab;
    if (openCap <= 0) return null;
    return numericBody({
      prompt: rich(`From the figures of ${firm} below, find the assets at the start of the year.`, [
        table(['Item', 'Amount'], [
          ['Capital at the end of the year', rupees(closingCap)],
          ['Liabilities and capital together at the end of the year', rupees(closeTotal)],
          ['Profit for the year', rupees(profit)],
          ['Drawings during the year', rupees(drawn)],
          ['Further capital brought in during the year', rupees(added)],
          ['Liabilities at the start of the year', rupees(openLiab)],
        ]),
      ]),
      conventions: ['Capital at the end = capital at the start + further capital + profit − drawings.', WHOLE_ANSWER],
      hints: ['Work back from closing capital to opening capital.', 'Then add the opening liabilities.'],
      working: [
        { title: 'Opening capital', text: `${rupees(closingCap)} − ${rupees(profit)} − ${rupees(added)} + ${rupees(drawn)} = ${rupees(openCap)}` },
        { title: 'Opening assets', text: `${rupees(openCap)} + ${rupees(openLiab)} = ${rupees(answer)}` },
      ],
      explanation: `Opening assets equal opening capital plus opening liabilities: ${rupees(answer)}. The closing total of liabilities and capital is not needed here.`,
      answer,
      errors: [
        err(openCap, 'Stopped at opening capital.', 'Assets are funded by liabilities as well as capital.', true),
        err(answer - 2 * drawn, 'Took the drawings off instead of adding them back.', 'Drawings reduced capital during the year, so working backwards adds them.'),
        err(answer + added, 'Did not take off the further capital.', 'That capital arrived during the year, so it was not there at the start.'),
        err(answer + 2 * profit, 'Added the profit.', 'Profit was earned during the year, so working backwards takes it off.'),
      ],
    });
  },
  verify(q) {
    const r = (i: number) => cell(q, i);
    return near(q.answer, r(5) + (r(0) + r(3) - r(2) - r(4)));
  },
};

export const equationTemplates: Template[] = [
  numericEquationMissingTemplate,
  mcqEffectOnEquationTemplate,
  numericEquationAfterTemplate,
  mcqProfitOrLossTemplate,
  numericOpeningAssetsTemplate,
  formatPositionTemplate,
];
