/**
 * A06 numeric and format templates: the difference one error makes to the trial balance, the opening
 * and the remaining balance of the Suspense Account, the corrected net profit, and the Suspense Account
 * itself. Each `verify` reads the errors back from the printed table and works from the netting rules of
 * A06.check.ts.
 */
import type { CommonError, FormatQuestion, FormatRow, NumericQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { accountsTouched, profitChange, readError, rectifyFrom, trialBalanceGap, type ReadError } from './A06.check';
import { errorLineOf, ERROR_PREFIX } from './A06.entries';
import { AC, buildError, buildErrors, keysOf, profitEffect, suspenseIn, type BuiltError } from './A06.errors';
import {
  AFTER_TB,
  BEFORE_FINAL,
  DR_CR,
  FY_END,
  NO_DEPRECIATION,
  STOCK_RIGHT,
  WHOLE,
  WHOLE_ANSWER,
  err,
  formatBody,
  formatOk,
  meta,
  near,
  numericBody,
  partLabel,
  pickFirm,
  pickYear,
  rupees,
  rupeesIn,
  sumOf,
  toRow,
  totalRow,
  yearEnd,
  type Body,
} from './A06.shared';

export const ONLY_ERRORS = 'The errors listed are the only errors in the books.';

export const errorTable = (errors: BuiltError[]): Table => table(['No.', 'Error'], errors.map((e, i) => [partLabel(i), e.text]));

/** Read every error back from the first prompt table; null if any row cannot be read. */
export function readTable(t: Table | undefined): ReadError[] | null {
  if (t === undefined || t.rows.length === 0) return null;
  const out: ReadError[] = [];
  for (const row of t.rows) {
    const r = readError(row[1] ?? '');
    if (r === null) return null;
    out.push(r);
  }
  return out;
}

export const WRONG_SIDE = ['receipt-wrong-side', 'payment-wrong-side'];
export const SIMPLE_ONE_SIDED = keysOf('casting', 'posting').filter((k) => !WRONG_SIDE.includes(k));
export const PERSONAL_ONE_SIDED = ['sale-not-posted', 'purchase-not-posted', 'posted-wrong-amount', 'discount-not-posted'];
export const EXPENSE_ONE_SIDED = ['expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted'];
export const TWO_SIDED = keysOf('two-sided', 'principle');

/** '(a) Suspense A/c Dr ₹ 1,200' or '(c) not through Suspense A/c'. */
function suspenseStep(rects: number[]): string {
  return rects
    .map((u, i) => `${partLabel(i)} ${u === 0 ? 'not through Suspense A/c' : `Suspense A/c ${u > 0 ? 'Dr' : 'Cr'} ${rupees(Math.abs(u))}`}`)
    .join('; ');
}

// ---------------------------------------------------------------- c2: difference caused by one wrong posting

export const differenceTemplate: Template<NumericQuestion> = {
  ...meta('A06.difference-from-wrong-amount', 'c2', 'numeric', 'easy', 2),
  generate(rng) {
    const f = pickFirm(rng);
    const e = buildError(rng, ['posted-wrong-amount', 'expense-wrong-amount'], { used: new Set(), owner: f.owner });
    if (e === null) return null;
    const [a, b] = rupeesIn(e.text);
    if (a === undefined || b === undefined) return null;
    const d = Math.abs(suspenseIn(e.rectify));
    return numericBody({
      prompt: rich(`The error below was made in the books of ${f.firm}. By how much will the debit total and the credit total of the trial balance differ because of this error alone?\n\n${ERROR_PREFIX}${e.text}`),
      conventions: [WHOLE_ANSWER, 'Apart from this error, the books are correct.'],
      hints: ['Which account is wrong, and by how much?', 'When two digits are swapped, the difference divides exactly by 9.'],
      working: [{ title: 'Difference', text: `${rupees(Math.max(a, b))} - ${rupees(Math.min(a, b))} = ${rupees(d)}` }],
      explanation: `Only one account is wrong, and only by the gap between the right figure and the figure posted, so the totals differ by ${rupees(d)}.`,
      answer: d,
      errors: [
        err(a, 'Took the full amount of the transaction as the difference.', 'The account holds most of the amount already; only the gap between the two figures upsets the totals.', true),
        err(b, 'Took the figure posted as the difference.', 'The figure posted is in the books; only its gap from the right figure upsets the totals.'),
        err(2 * d, 'Doubled the difference as if the posting had been on the wrong side.', 'The posting is on the right side; it is wrong only by the gap between the figures.'),
      ],
    });
  },
  verify(q) {
    const r = readError(errorLineOf(q.prompt.text));
    return r !== null && near(Math.abs(trialBalanceGap(r)), q.answer) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c4: the difference placed in the Suspense Account

export const suspenseOpeningTemplate: Template<NumericQuestion> = {
  ...meta('A06.suspense-opening-balance', 'c4', 'numeric', 'medium', 3),
  generate(rng) {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const errors = buildErrors(rng, rng.shuffle([WRONG_SIDE, SIMPLE_ONE_SIDED, SIMPLE_ONE_SIDED, TWO_SIDED]), f.owner);
    if (errors === null) return null;
    const u = errors.map((e) => suspenseIn(e.rectify));
    const opening = -sumOf(u);
    if (opening === 0) return null;
    const ws = errors.findIndex((e) => WRONG_SIDE.includes(e.key));
    const two = errors.find((e) => suspenseIn(e.rectify) === 0);
    const wsU = u[ws] ?? 0;
    // A debit balance in Suspense A/c means the debit total of the trial balance was short.
    const side = opening > 0 ? 'debit' : 'credit';
    const short = side;
    return numericBody({
      prompt: rich(
        `The trial balance of ${f.firm} on ${yearEnd(y)} did not agree, and the difference was placed in a Suspense Account. The errors below were found later. Once they were rectified, the Suspense Account was closed. What was the difference placed in the Suspense Account?`,
        [errorTable(errors)],
      ),
      conventions: [FY_END, ONLY_ERRORS, WHOLE_ANSWER],
      hints: ['Pass each rectifying entry and note only its effect on Suspense A/c.', 'An error that does not upset the trial balance never touches Suspense A/c.', 'The opening balance is whatever closes the account.'],
      working: [
        { title: 'Suspense A/c in each rectification', text: suspenseStep(u) },
        { title: 'Opening balance', text: `Debits ${rupees(sumOf(u.filter((x) => x > 0)))}, credits ${rupees(-sumOf(u.filter((x) => x < 0)))}; the account opened with a ${side} balance of ${rupees(Math.abs(opening))}.` },
      ],
      explanation: `For Suspense A/c to close, it must have opened with a ${side} balance of ${rupees(Math.abs(opening))}: the ${short} total of the trial balance was short by that amount.`,
      answer: Math.abs(opening),
      errors: [
        err(Math.abs(opening + wsU / 2), 'Corrected the posting on the wrong side by the amount once.', 'A posting on the wrong side leaves the account wrong by twice the amount.', true),
        err(Math.abs(opening) + (two?.amount ?? 0), 'Counted an error that does not upset the trial balance.', 'An error with equal debits and credits never goes through Suspense A/c.'),
        err(sumOf(u.map(Math.abs)), 'Added the amounts without regard to their sides.', 'Debits and credits to Suspense A/c offset each other.'),
      ],
    });
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    if (rs === null) return false;
    // Each rectification's Suspense line is minus that error's gap, so the opening balance is the sum of the gaps.
    const opening = sumOf(rs.map(trialBalanceGap));
    return opening !== 0 && near(Math.abs(opening), q.answer) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c4: what is left in the Suspense Account

export const suspenseRemainingTemplate: Template<NumericQuestion> = {
  ...meta('A06.suspense-remaining', 'c4', 'numeric', 'complex', 4),
  generate(rng) {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const errors = buildErrors(rng, rng.shuffle([WRONG_SIDE, PERSONAL_ONE_SIDED, EXPENSE_ONE_SIDED, ['casting'], TWO_SIDED]), f.owner);
    if (errors === null) return null;
    const u = errors.map((e) => suspenseIn(e.rectify));
    const left = (rng.bool() ? 1 : -1) * rng.step(300, 6000, 100);
    const opening = left - sumOf(u);
    if (opening === 0) return null;
    const ws = errors.findIndex((e) => WRONG_SIDE.includes(e.key));
    const wsU = u[ws] ?? 0;
    const shortSide = opening > 0 ? 'debit' : 'credit';
    const sideOf = (n: number) => (n > 0 ? 'debit' : 'credit');
    return numericBody({
      prompt: rich(
        `The ${shortSide} total of the trial balance of ${f.firm} on ${yearEnd(y)} was short by ${rupees(Math.abs(opening))}, and the difference was placed in a Suspense Account. The errors below have been found so far. What balance will remain in the Suspense Account after they are rectified?`,
        [errorTable(errors)],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'Give the amount of the remaining balance; its side is shown in the working.'],
      hints: ['Open Suspense A/c on the side that was short.', 'Post the Suspense line of each rectifying entry.', 'A posting on the wrong side is out by twice the amount.'],
      working: [
        { title: 'Opening balance', text: `A ${sideOf(opening)} balance of ${rupees(Math.abs(opening))}, since the ${shortSide} side was short.` },
        { title: 'Suspense A/c in each rectification', text: suspenseStep(u) },
        { title: 'Remaining balance', text: `A ${sideOf(left)} balance of ${rupees(Math.abs(left))}, still to be traced.` },
      ],
      explanation: `After the corrections found so far, Suspense A/c still shows a ${sideOf(left)} balance of ${rupees(Math.abs(left))}, so some error is still undiscovered.`,
      answer: Math.abs(left),
      errors: [
        err(Math.abs(left - wsU / 2), 'Corrected the posting on the wrong side by the amount once.', 'A posting on the wrong side leaves the account wrong by twice the amount.', true),
        err(Math.abs(-opening + sumOf(u)), 'Opened the Suspense Account on the wrong side.', `The ${shortSide} side was short, so the difference is placed on the ${shortSide} side of Suspense A/c.`),
        err(Math.abs(Math.abs(opening) - sumOf(u.map(Math.abs))), 'Set every correction against the opening balance, whatever its side.', 'A correction on the same side as the opening balance adds to it.'),
      ],
    });
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    const m = /^The (debit|credit) total of the trial balance of .+? was short by ₹ ([\d,]+),/.exec(q.prompt.text);
    if (rs === null || m === null) return false;
    const opening = (m[1] === 'debit' ? 1 : -1) * Number((m[2] ?? '').replace(/,/g, ''));
    // Each rectification's Suspense line is minus that error's gap.
    const remaining = opening - sumOf(rs.map(trialBalanceGap));
    return remaining !== 0 && near(Math.abs(remaining), q.answer) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c7: corrected net profit

export const effectText = (n: number) => (n === 0 ? 'no effect' : n > 0 ? `+ ${rupees(n)}` : `- ${rupees(-n)}`);

function profitWorking(errors: BuiltError[], p: number, corrected: number) {
  return [
    { title: 'Effect of each rectification on profit', text: errors.map((e, i) => `${partLabel(i)} ${effectText(profitEffect(e.rectify))}`).join('; ') },
    { title: 'Corrected net profit', text: `${rupees(p)} ${errors.map((e) => profitEffect(e.rectify)).filter((n) => n !== 0).map((n) => (n > 0 ? `+ ${rupees(n)}` : `- ${rupees(-n)}`)).join(' ')} = ${rupees(corrected)}` },
  ];
}

const PROFIT_HINTS = [
  'Pass each rectifying entry and look only at the nominal accounts in it.',
  'A credit to an income or expense account raises the profit; a debit lowers it.',
  'Corrections between personal, real or suspense accounts leave the profit alone.',
];

export const correctedProfitTemplate: Template<NumericQuestion> = {
  ...meta('A06.corrected-net-profit', 'c7', 'numeric', 'medium', 3, 2),
  generate(rng) {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const errors = buildErrors(rng, rng.shuffle([keysOf('principle'), keysOf('two-sided'), keysOf('book-amount', 'wrong-book')]), f.owner);
    if (errors === null) return null;
    const p = rng.step(120000, 900000, 1000);
    const effects = errors.map((e) => profitEffect(e.rectify));
    const total = sumOf(effects);
    const corrected = p + total;
    const extra: CommonError<number>[] = [];
    errors.forEach((e, i) => {
      const n = effects[i] ?? 0;
      if (e.group === 'wrong-book') extra.push(err(corrected - n / 2, 'Corrected only one of the two nominal accounts in the wrong-book error.', 'Entering the goods in the wrong book put both Sales A/c and Purchases A/c wrong, so the profit moves by twice the amount.'));
      if (e.group === 'book-amount') extra.push(err(corrected - n + Math.sign(n) * e.amount, 'Used the full amount instead of the difference.', 'The book of original entry already holds the wrong figure; only the difference is missing.'));
      if (e.group === 'principle') extra.push(err(corrected - n, 'Thought an error of principle does not change the profit.', 'Moving an amount between a revenue account and a capital account changes the profit.'));
      if (n === 0) extra.push(err(corrected + e.amount, 'Treated a correction between personal accounts as a change in profit.', 'No income or expense account is touched, so the profit does not change.'));
    });
    return numericBody({
      prompt: rich(
        `The draft Profit and Loss Account of ${f.firm} for the year ended ${yearEnd(y)} shows a net profit of ${rupees(p)}. The errors below are found before the final accounts are completed. What is the corrected net profit?`,
        [errorTable(errors)],
      ),
      conventions: [FY_END, BEFORE_FINAL, NO_DEPRECIATION, STOCK_RIGHT, WHOLE_ANSWER],
      hints: PROFIT_HINTS,
      working: profitWorking(errors, p, corrected),
      explanation: `The rectifications change the profit by ${effectText(total)} in all, so the corrected net profit is ${rupees(corrected)}.`,
      answer: corrected,
      errors: [err(p - total, 'Took each effect the wrong way round.', 'A rectification that credits an income or expense account raises the profit; one that debits it lowers the profit.', true), ...extra],
    });
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    const m = /shows a net profit of ₹ ([\d,]+)\./.exec(q.prompt.text);
    if (rs === null || m === null) return false;
    const p = Number((m[1] ?? '').replace(/,/g, ''));
    return near(p + sumOf(rs.map(profitChange)), q.answer) && q.errors.some((e) => e.key === true);
  },
};

export const MIXED_NOMINAL = ['repairs-wrong-account-amount', 'discount-wrong-account', 'purchase-credited-to-sales', 'returns-wrong-account'];
export const PERSONAL_ALL = [...WRONG_SIDE, ...PERSONAL_ONE_SIDED];

export const correctedProfitSuspenseTemplate: Template<NumericQuestion> = {
  ...meta('A06.corrected-net-profit-with-suspense', 'c7', 'numeric', 'complex', 4),
  generate(rng) {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const errors = buildErrors(rng, rng.shuffle([['casting'], EXPENSE_ONE_SIDED, PERSONAL_ALL, MIXED_NOMINAL, keysOf('principle')]), f.owner);
    if (errors === null) return null;
    const p = rng.step(150000, 900000, 1000);
    const effects = errors.map((e) => profitEffect(e.rectify));
    const total = sumOf(effects);
    const corrected = p + total;
    const viaSuspense = sumOf(errors.map((e, i) => (suspenseIn(e.rectify) !== 0 ? (effects[i] ?? 0) : 0)));
    const extra: CommonError<number>[] = [];
    errors.forEach((e, i) => {
      const n = effects[i] ?? 0;
      const nominalLines = e.rectify.filter((l) => l.account !== AC.suspense && profitEffect([l]) !== 0).length;
      if (e.group === 'mixed' && nominalLines === 2) extra.push(err(corrected - n / 2, 'Corrected only one of the two nominal accounts.', 'Both nominal accounts were wrong, so the profit moves by twice the amount.'));
    });
    return numericBody({
      prompt: rich(
        `The draft Profit and Loss Account of ${f.firm} for the year ended ${yearEnd(y)} shows a net profit of ${rupees(p)}. The trial balance had not agreed and the difference was placed in a Suspense Account. The errors below are then found. What is the corrected net profit?`,
        [errorTable(errors)],
      ),
      conventions: [FY_END, AFTER_TB, NO_DEPRECIATION, STOCK_RIGHT, WHOLE_ANSWER],
      hints: PROFIT_HINTS,
      working: profitWorking(errors, p, corrected),
      explanation: `The rectifications change the profit by ${effectText(total)} in all, including those passed through Suspense A/c, so the corrected net profit is ${rupees(corrected)}.`,
      answer: corrected,
      errors: [
        err(corrected - viaSuspense, 'Left out the errors rectified through the Suspense Account.', 'A one-sided error in an income or expense account changes the profit even though its other side is Suspense A/c.', true),
        err(p - total, 'Took each effect the wrong way round.', 'A rectification that credits an income or expense account raises the profit; one that debits it lowers the profit.'),
        ...extra,
      ],
    });
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    const m = /shows a net profit of ₹ ([\d,]+)\./.exec(q.prompt.text);
    if (rs === null || m === null) return false;
    const p = Number((m[1] ?? '').replace(/,/g, ''));
    return near(p + sumOf(rs.map(profitChange)), q.answer) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c4: the Suspense Account

export const DIFFERENCE_DR = 'To Difference in Trial Balance';
export const DIFFERENCE_CR = 'By Difference in Trial Balance';
export const SUSPENSE_ALTERNATIVES: Record<string, string[]> = {
  [DIFFERENCE_DR]: ['To Balance b/d', 'To Difference as per Trial Balance'],
  [DIFFERENCE_CR]: ['By Balance b/d', 'By Difference as per Trial Balance'],
  Total: ['Totals'],
};

/**
 * Rows of the Suspense Account from rectifying entries that each have Suspense A/c and one other account
 * (or none): the opening difference that closes it, one row per Suspense line, and the total. Null when a
 * rectification has more than one other account beside Suspense A/c.
 */
export function suspenseRows(rects: { account: string; side: 'dr' | 'cr'; amount: number }[][]): FormatRow[] | null {
  const rows: FormatRow[] = [];
  let net = 0;
  for (const rect of rects) {
    const s = rect.find((l) => l.account === AC.suspense);
    if (s === undefined) continue;
    const others = rect.filter((l) => l.account !== AC.suspense);
    if (others.length !== 1) return null;
    const other = others[0]?.account ?? '';
    rows.push(toRow(`${s.side === 'dr' ? 'To' : 'By'} ${other}`, s.amount));
    net += s.side === 'dr' ? s.amount : -s.amount;
  }
  if (net === 0 || rows.length === 0) return null;
  // The opening difference sits on the side that makes the account close.
  const opening = net < 0 ? toRow(DIFFERENCE_DR, -net) : toRow(DIFFERENCE_CR, net);
  const debit = sumOf([opening, ...rows].map((r) => r.cells[0] ?? 0));
  return [opening, ...rows, totalRow(debit)];
}

export function suspenseFormatErrors(rows: FormatRow[], wrongSideLabel: string | undefined): CommonError<string>[] {
  const first = rows[0]?.label ?? DIFFERENCE_DR;
  return [
    ...(wrongSideLabel ? [err(wrongSideLabel, 'Corrected the posting on the wrong side by the amount once.', 'A posting on the wrong side leaves the account wrong by twice the amount, so Suspense A/c takes twice the amount.', true)] : []),
    err(first, 'Put the difference in the trial balance on the wrong side.', 'The difference is placed on the side of the trial balance that was short, and the account must close once every error is rectified.', wrongSideLabel ? undefined : true),
  ];
}

export const formatSuspenseTemplate: Template<FormatQuestion> = {
  ...meta('A06.format-suspense-account', 'c4', 'format', 'medium', 4),
  generate(rng): Body<FormatQuestion> | null {
    const f = pickFirm(rng);
    const y = pickYear(rng);
    const errors = buildErrors(rng, rng.shuffle([['casting'], WRONG_SIDE, PERSONAL_ONE_SIDED, EXPENSE_ONE_SIDED, TWO_SIDED]), f.owner);
    if (errors === null) return null;
    const rows = suspenseRows(errors.map((e) => e.rectify));
    if (rows === null) return null;
    const ws = errors.find((e) => WRONG_SIDE.includes(e.key));
    // The row is named from the Suspense side: Suspense A/c debited means 'To' the other account.
    const wsLine = ws?.rectify.find((l) => l.account !== AC.suspense);
    const wsLabel = wsLine ? `${wsLine.side === 'cr' ? 'To' : 'By'} ${wsLine.account}` : undefined;
    const opening = rows[0];
    return formatBody(rng, {
      prompt: rich(
        `The trial balance of ${f.firm} on ${yearEnd(y)} did not agree, and the difference was placed in a Suspense Account. The errors below were found and rectified, after which the Suspense Account was closed. Prepare the Suspense Account.`,
        [errorTable(errors)],
      ),
      conventions: [AFTER_TB, ONLY_ERRORS, 'Show the difference in the trial balance as the first entry, and name each other entry after the account on the other side of its rectifying entry.', FY_END, WHOLE],
      hints: ['Pass each rectifying entry first; only those with Suspense A/c are posted to it.', 'The difference in the trial balance is the figure that makes the account close.'],
      working: [
        { title: 'Entries through Suspense A/c', text: rows.slice(1, -1).map((r) => `${r.label} ${rupees((r.cells[0] ?? r.cells[1]) as number)}`).join('; ') },
        { title: 'Difference in the trial balance', text: `${opening?.label ?? ''} ${rupees((opening?.cells[0] ?? opening?.cells[1]) as number)}, the figure that closes the account.` },
      ],
      explanation: `Only the errors that upset the trial balance pass through Suspense A/c; the difference in the trial balance is the balancing figure, and the account totals ${rupees(rows.at(-1)?.cells[0] ?? 0)} on each side.`,
      title: 'Suspense Account',
      columns: DR_CR,
      answer: rows,
      alternatives: Object.fromEntries(Object.entries(SUSPENSE_ALTERNATIVES).filter(([k]) => rows.some((r) => r.label === k))),
      distractors: [DIFFERENCE_DR, DIFFERENCE_CR, ...errors.flatMap((e) => e.rectify.filter((l) => l.account !== AC.suspense).map((l) => `${l.side === 'dr' ? 'By' : 'To'} ${l.account}`))].slice(0, 12),
      errors: suspenseFormatErrors(rows, rows.some((r) => r.label === wsLabel) ? wsLabel : undefined),
    });
  },
  verify(q) {
    const rs = readTable(q.prompt.tables?.[0]);
    if (rs === null) return false;
    if (rs.some((r) => accountsTouched(r).length > 1 && trialBalanceGap(r) !== 0)) return false;
    const rows = suspenseRows(rs.map((r) => rectifyFrom(r, 'same-year')));
    return rows !== null && formatOk(q, rows) && q.errors.some((e) => e.key === true);
  },
};

export const numericTemplates: Template[] = [
  differenceTemplate,
  suspenseOpeningTemplate,
  suspenseRemainingTemplate,
  correctedProfitTemplate,
  correctedProfitSuspenseTemplate,
  formatSuspenseTemplate,
];
