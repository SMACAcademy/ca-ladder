/**
 * A13 templates built on the case model: the Income and Expenditure Account, the closing Balance Sheet and
 * the opening statement of affairs as formats, the two final statements as a set (exam size), and the
 * closing cash, the surplus, the closing capital fund and the Balance Sheet total as figures. Each `verify`
 * reads the printed tables back through A13.check.ts and rebuilds the statements by its own route.
 */
import type { CommonError, FormatQuestion, NumericQuestion, SetQuestion, Table } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  BS_COLUMNS,
  IE_COLUMNS,
  L,
  alternativesFor,
  bsErrors,
  bsRows,
  buildCase,
  caseConventions,
  closingTable,
  figuresOf,
  ieErrors,
  ieRows,
  openingTable,
  rpTable,
  soaRows,
  workingNotes,
  type CaseModel,
  type CaseOptions,
  type Figures,
} from './A13.case';
import { booksFrom, rebuild, soaFrom, type Rebuilt } from './A13.check';
import {
  FY_END,
  T_FORM,
  TOPIC,
  WHOLE_ANSWER,
  err,
  formatBody,
  formatOk,
  meta,
  near,
  numericBody,
  readAmount,
  rupees,
  sumOf,
  yearEnd,
  yearStart,
  type Body,
} from './A13.shared';

/** Build a case, trying a few draws so an awkward one does not reject the whole attempt. */
function caseFor(rng: Rng, opts: CaseOptions = {}, ok: (m: CaseModel, x: Figures) => boolean = () => true): CaseModel | null {
  for (let i = 0; i < 6; i++) {
    const m = buildCase(rng, opts);
    if (m !== null && ok(m, figuresOf(m))) return m;
  }
  return null;
}

const tablesOf = (q: { prompt: { tables?: Table[] } }) => q.prompt.tables;

function rebuilt(q: { prompt: { tables?: Table[] }; conventions: string[] }): Rebuilt | null {
  const b = booksFrom(tablesOf(q), q.conventions);
  return b === null ? null : rebuild(b);
}

type FormatBody = Body<FormatQuestion>;

const IE_DISTRACTORS = ['By Legacy', 'To Purchase of Furniture', 'By Sale of Old Furniture', 'By Life Membership Fees', 'To Balance c/d', 'By Balance b/d'];
const BS_DISTRACTORS = ['Legacy', 'Excess of Income over Expenditure', 'Depreciation on Furniture', 'Subscriptions Received', 'Sale of Old Furniture'];
const SOA_DISTRACTORS = ['Legacy', 'Excess of Income over Expenditure', 'Subscriptions Received', 'Depreciation on Furniture'];

/** A format body with the A13 label synonyms. */
function a13Format(rng: Rng, p: Parameters<typeof formatBody>[1]): FormatBody | null {
  const body = formatBody(rng, p);
  return body === null ? null : { ...body, alternatives: alternativesFor(body.answer) };
}

function ieBody(rng: Rng, m: CaseModel, x: Figures, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  return a13Format(rng, {
    prompt,
    conventions,
    hints: [
      'Only revenue items of this year go in: leave out capital receipts and payments, and the cash balances.',
      'Adjust subscriptions, salaries and the consumable for the balances at the start and the end.',
      'Rows already filled in need no adjustment; the surplus or deficit balances the account.',
    ],
    working: workingNotes(m, x).filter((w) => !/Capital fund|Fund$/.test(w.title) && w.title !== m.fund?.name),
    explanation: `Income of ${rupees(x.income)} against expenditure of ${rupees(x.expenditure)} gives ${x.surplus > 0 ? 'a surplus' : 'a deficit'} of ${rupees(Math.abs(x.surplus))}, carried to the capital fund.`,
    title: `Income and Expenditure Account of ${m.org.name} for the year ended ${yearEnd(m.y)}`,
    columns: IE_COLUMNS,
    answer: ieRows(m, x),
    distractors: IE_DISTRACTORS,
    errors: ieErrors(m),
  });
}

function bsBody(rng: Rng, m: CaseModel, x: Figures, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  return a13Format(rng, {
    prompt,
    conventions,
    hints: [
      'Capital fund: opening capital fund plus capital receipts plus the surplus (or less the deficit).',
      'Every balance on 31 March is here: outstanding and advance subscriptions, creditors, stock, prepaid items.',
      'Cash and bank is the closing balance of the Receipts and Payments Account.',
    ],
    working: workingNotes(m, x).filter((w) => /Capital fund|Depreciation/.test(w.title) || w.title === m.fund?.name),
    explanation: `The capital fund closes at ${rupees(x.capitalFund2)}; with the other liabilities and every asset on 31 March, both sides total ${rupees(x.bsTotal)}.`,
    title: `Balance Sheet of ${m.org.name} as at ${yearEnd(m.y)}`,
    columns: BS_COLUMNS,
    answer: bsRows(m, x),
    distractors: BS_DISTRACTORS,
    errors: bsErrors(m),
  });
}

const caseText = (rng: Rng, m: CaseModel, what: string) =>
  rng.pick([
    `From the Receipts and Payments Account of ${m.org.name}, ${m.org.city}, for the year ended ${yearEnd(m.y)}, its balances on ${yearStart(m.y)} and the information below, ${what}`,
    `The treasurer of ${m.org.name} gives you the balances on ${yearStart(m.y)}, the Receipts and Payments Account for the year ended ${yearEnd(m.y)} and the closing information below. ${what.charAt(0).toUpperCase()}${what.slice(1)}`,
  ]);

// ---------------------------------------------------------------- the Income and Expenditure Account

export const formatIeTemplate: Template<FormatQuestion> = {
  ...meta('A13.format-income-and-expenditure', 'c1', 'format', 'medium', 5, 2),
  generate(rng) {
    const m = caseFor(rng);
    if (m === null) return null;
    const x = figuresOf(m);
    const text = caseText(rng, m, `prepare the Income and Expenditure Account for the year ended ${yearEnd(m.y)}.`);
    return ieBody(rng, m, x, rich(text, [openingTable(m), rpTable(m, x), closingTable(m)]), [...caseConventions(m), T_FORM]);
  },
  verify(q) {
    const r = rebuilt(q);
    return r !== null && formatOk(q, r.ie) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- the closing Balance Sheet

const surplusSentence = (m: CaseModel, x: Figures) =>
  `The Income and Expenditure Account for the year shows ${x.surplus > 0 ? 'a surplus' : 'a deficit'} of ${rupees(Math.abs(x.surplus))}.`;

export const formatBsTemplate: Template<FormatQuestion> = {
  ...meta('A13.format-balance-sheet', 'c7', 'format', 'complex', 5),
  generate(rng) {
    const m = caseFor(rng, { capitalReceipts: rng.bool(0.7) });
    if (m === null) return null;
    const x = figuresOf(m);
    const text = `${caseText(rng, m, `prepare the Balance Sheet as at ${yearEnd(m.y)}.`)} ${surplusSentence(m, x)}`;
    return bsBody(rng, m, x, rich(text, [openingTable(m), rpTable(m, x), closingTable(m)]), [...caseConventions(m), T_FORM]);
  },
  verify(q) {
    const r = rebuilt(q);
    const printed = /shows a (surplus|deficit) of ₹ ([\d,]+)/.exec(q.prompt.text);
    if (r === null || printed === null) return false;
    const surplus = (printed[1] === 'surplus' ? 1 : -1) * readAmount(printed[2]);
    return near(surplus, r.surplus) && formatOk(q, r.bs) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- both statements, exam size

export const setFinalStatementsTemplate: Template<SetQuestion> = {
  ...meta('A13.set-final-statements', 'c7', 'set', 'complex', 10),
  generate(rng, ctx) {
    const m = caseFor(rng, { capitalReceipts: rng.bool(0.6) }, (c) => c.incomes.length + c.expenses.length >= 2);
    if (m === null) return null;
    const x = figuresOf(m);
    const end = yearEnd(m.y);
    const text = caseText(rng, m, `prepare the Income and Expenditure Account for the year ended ${end} and the Balance Sheet as at that date.`);
    const parts = [
      ieBody(rng, m, x, rich(`(a) Prepare the Income and Expenditure Account for the year ended ${end}.`), caseConventions(m, { bs: false })),
      bsBody(rng, m, x, rich(`(b) Prepare the Balance Sheet as at ${end}.`), caseConventions(m)),
    ];
    if (parts.some((p) => p === null)) return null;
    const items = (parts as FormatBody[]).map((b, i) => ({
      ...b,
      id: `gen:A13.set-final-statements:1:${ctx.seed}#${i + 1}`,
      templateId: 'A13.set-final-statements',
      topicId: TOPIC,
      conceptId: i === 0 ? 'c1' : 'c7',
      kind: 'format' as const,
      difficulty: 'complex' as const,
      marks: 5,
      hints: [],
      working: [],
    }));
    return {
      prompt: rich(text, [openingTable(m), rpTable(m, x), closingTable(m)]),
      conventions: [...caseConventions(m), T_FORM],
      hints: [
        'Work out the opening capital fund first: assets less liabilities on 1 April.',
        'Sort every receipt and payment: revenue items go to the Income and Expenditure Account, capital items to the Balance Sheet.',
        'The surplus or deficit goes to the capital fund; the Balance Sheet must then agree.',
      ],
      working: [{ title: 'Opening capital fund', text: `Assets ${rupees(x.soaTotal)} - liabilities ${rupees(x.soaTotal - x.capitalFund1)} = ${rupees(x.capitalFund1)}` }, ...workingNotes(m, x)],
      explanation: `${x.surplus > 0 ? 'Surplus' : 'Deficit'} ${rupees(Math.abs(x.surplus))}; capital fund ${rupees(x.capitalFund1)} on ${yearStart(m.y)} rises to ${rupees(x.capitalFund2)}; the Balance Sheet totals ${rupees(x.bsTotal)} on both sides.`,
      items,
    };
  },
  verify(q) {
    const r = rebuilt(q);
    const [a, b] = q.items;
    return (
      r !== null &&
      q.items.length === 2 &&
      a?.kind === 'format' &&
      b?.kind === 'format' &&
      formatOk(a, r.ie) &&
      formatOk(b, r.bs) &&
      q.items.every((i) => i.kind === 'format' && i.errors.some((e) => e.key === true)) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- the opening statement of affairs

export const formatSoaTemplate: Template<FormatQuestion> = {
  ...meta('A13.format-statement-of-affairs', 'c5', 'format', 'medium', 4),
  generate(rng) {
    const m = caseFor(rng, { fund: rng.bool(0.6) });
    if (m === null) return null;
    const x = figuresOf(m);
    const text = rng.pick([
      `Prepare the statement of affairs of ${m.org.name} on ${yearStart(m.y)} from the balances below, to find its capital fund on that date.`,
      `${m.org.name}, ${m.org.city}, has not kept a capital fund account. Prepare its opening statement of affairs on ${yearStart(m.y)} from the balances given.`,
    ]);
    const errors: CommonError<string>[] = [
      err(L.capitalFund, 'Did not take the capital fund as the balancing figure.', 'The capital fund is what is left after every liability is set against the assets.', true),
      err(L.advance, 'Showed the subscriptions received in advance as an asset.', 'They are owed to the members as service next year: a liability.'),
      err(L.outstanding, 'Left out the subscriptions outstanding.', 'Subscriptions due from members are an asset.'),
    ];
    if (m.fund) errors.push(err(m.fund.name, `Added the ${m.fund.name} to the capital fund.`, 'A special fund is shown separately on the liabilities side.'));
    return a13Format(rng, {
      prompt: rich(text, [openingTable(m, true)]),
      conventions: [FY_END, 'The capital fund is the excess of assets over liabilities.', T_FORM],
      hints: ['List every asset on the right, including subscriptions due.', 'List every liability on the left, including advances and any special fund.', 'The capital fund balances the statement.'],
      working: [{ title: 'Capital fund', text: `Assets ${rupees(x.soaTotal)} - other liabilities ${rupees(x.soaTotal - x.capitalFund1)} = ${rupees(x.capitalFund1)}` }],
      explanation: `The assets total ${rupees(x.soaTotal)}; after the liabilities of ${rupees(x.soaTotal - x.capitalFund1)}, the capital fund is ${rupees(x.capitalFund1)}.`,
      title: `Statement of Affairs of ${m.org.name} as at ${yearStart(m.y)}`,
      columns: BS_COLUMNS,
      answer: soaRows(m, x),
      distractors: SOA_DISTRACTORS,
      errors,
    });
  },
  verify(q) {
    const rows = soaFrom(tablesOf(q));
    return rows !== null && formatOk(q, rows) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- figures from a case

type NumBody = Body<NumericQuestion>;

function answerIs(q: NumericQuestion, want: number | undefined): boolean {
  return want !== undefined && Number.isFinite(want) && near(q.answer, want) && q.errors.some((e) => e.key === true) && q.errors.every((e) => !near(e.value, q.answer));
}

export const closingCashTemplate: Template<NumericQuestion> = {
  ...meta('A13.closing-cash-balance', 'c1', 'numeric', 'easy', 2),
  generate(rng): NumBody | null {
    const m = caseFor(rng, {}, (c, x) => x.cash2 > c.cash1 + 2000);
    if (m === null) return null;
    const x = figuresOf(m);
    const capital = (m.legacy ?? 0) + (m.life ?? 0);
    return numericBody({
      prompt: rich(
        rng.pick([
          `The Receipts and Payments Account of ${m.org.name} for the year ended ${yearEnd(m.y)} is given below without its closing balance. Find the cash and bank balance on ${yearEnd(m.y)}.`,
          `What is the closing cash and bank balance of ${m.org.name}, ${m.org.city}, on ${yearEnd(m.y)}? Use its Receipts and Payments Account below.`,
        ]),
        [rpTable(m, x, false)],
      ),
      conventions: [FY_END, WHOLE_ANSWER, 'Cash and bank balances are shown together.'],
      hints: ['The Receipts and Payments Account is a summary of the cash book.', 'Opening balance plus all receipts, capital or revenue, less all payments.'],
      working: [{ title: 'Closing balance', text: `${rupees(m.cash1)} + ${rupees(x.receipts)} - ${rupees(x.payments)} = ${rupees(x.cash2)}` }],
      explanation: `Every receipt and payment of the year counts, whatever year or kind it relates to: ${rupees(x.cash2)} is carried down, and shown in the Balance Sheet.`,
      answer: x.cash2,
      errors: [
        err(x.cash2 - m.cash1, 'Left out the opening balance.', 'The account starts with the cash and bank brought down from last year.', true),
        err(m.cash1 + x.receipts, 'Gave the total of the receipts side.', 'The closing balance is what remains after the payments are taken off.'),
        ...(capital > 0 ? [err(x.cash2 - capital, 'Left out the capital receipts such as a legacy or life membership fees.', 'All cash received is recorded, capital or revenue.')] : []),
        ...(m.furnitureBought !== undefined ? [err(x.cash2 + m.furnitureBought, 'Left out the furniture bought.', 'Capital payments are recorded in the Receipts and Payments Account too.')] : []),
        err(x.cash2 - 2 * m.cash1, 'Deducted the opening balance instead of adding it.', 'The opening balance is cash in hand at the start: a debit, on the receipts side.'),
      ],
    });
  },
  verify(q) {
    const t = tablesOf(q)?.[0];
    if (!t) return false;
    let total = 0;
    for (const [a = '—', b, c = '—', d] of t.rows) {
      if (a !== '—') total += readAmount(b);
      if (c !== '—') total -= readAmount(d);
    }
    return answerIs(q, total);
  },
};

const caseNumericConventions = (m: CaseModel, signed = false) => [...caseConventions(m), WHOLE_ANSWER, ...(signed ? ['Give a deficit as a negative number.'] : [])];

export const surplusTemplate: Template<NumericQuestion> = {
  ...meta('A13.surplus-or-deficit', 'c1', 'numeric', 'complex', 4),
  generate(rng) {
    const m = caseFor(rng);
    if (m === null) return null;
    const x = figuresOf(m);
    const capital = x.capitalAdds;
    const s = x.surplus;
    return numericBody({
      prompt: rich(caseText(rng, m, `find the surplus or deficit for the year ended ${yearEnd(m.y)}.`), [openingTable(m), rpTable(m, x), closingTable(m)]),
      conventions: caseNumericConventions(m, true),
      hints: ['Leave out capital receipts, capital payments and the cash balances.', 'Adjust subscriptions, salaries and the consumable to this year’s figures.', 'Remember depreciation, which is not in the Receipts and Payments Account.'],
      working: [...workingNotes(m, x).filter((w) => w.title !== 'Capital fund' && w.title !== m.fund?.name), { title: 'Result', text: `Income ${rupees(x.income)} - expenditure ${rupees(x.expenditure)} = ${s > 0 ? '' : '-'}${rupees(Math.abs(s))}` }],
      explanation: `Revenue income of ${rupees(x.income)} less revenue expenditure of ${rupees(x.expenditure)} gives ${s > 0 ? 'a surplus' : 'a deficit'} of ${rupees(Math.abs(s))}.`,
      answer: s,
      display: s > 0 ? rupees(s) : `-${rupees(-s)}`,
      signed: true,
      errors: [
        err(s - x.subscriptions + m.subsRecv, 'Took the subscriptions received in cash as the income.', 'Subscriptions are adjusted for the balances at the start and the end.', true),
        err(s + x.dep, 'Left out the depreciation on furniture.', 'Depreciation is an expense of the year though no cash is paid.'),
        err(s + x.consumed - m.consumablePaid, `Charged the cash paid for ${m.org.consumable.toLowerCase()} instead of the amount consumed.`, 'Only what was used up is an expense.'),
        ...(capital > 0 ? [err(s + capital, 'Credited capital receipts as income.', 'Legacies, life membership fees and capitalised entrance fees go to the capital fund.')] : []),
        ...(m.furnitureBought !== undefined ? [err(s - m.furnitureBought, 'Charged the furniture bought as an expense.', 'Furniture is a capital payment.')] : []),
        ...(m.fund ? [err(s + m.fund.interest, 'Credited the interest on the fund investments as income.', 'It is added to the special fund.')] : []),
      ],
    });
  },
  verify(q) {
    const r = rebuilt(q);
    return r !== null && answerIs(q, r.surplus);
  },
};

export const capitalFundClosingTemplate: Template<NumericQuestion> = {
  ...meta('A13.capital-fund-closing', 'c5', 'numeric', 'complex', 4),
  generate(rng) {
    const m = caseFor(rng, { capitalReceipts: true });
    if (m === null) return null;
    const x = figuresOf(m);
    return numericBody({
      prompt: rich(`${caseText(rng, m, `find the capital fund on ${yearEnd(m.y)}.`)} ${surplusSentence(m, x)}`, [openingTable(m), rpTable(m, x), closingTable(m)]),
      conventions: caseNumericConventions(m),
      hints: ['Opening capital fund: assets less liabilities on 1 April.', 'Add the capital receipts of the year and the surplus (or take off the deficit).'],
      working: [{ title: 'Opening capital fund', text: `${rupees(x.soaTotal)} - ${rupees(x.soaTotal - x.capitalFund1)} = ${rupees(x.capitalFund1)}` }, ...workingNotes(m, x).filter((w) => w.title === 'Capital fund')],
      explanation: `The capital fund of ${rupees(x.capitalFund1)} grows by the capital receipts of ${rupees(x.capitalAdds)} and ${x.surplus > 0 ? 'the surplus' : 'falls by the deficit'} of ${rupees(Math.abs(x.surplus))}: ${rupees(x.capitalFund2)}.`,
      answer: x.capitalFund2,
      errors: [
        err(x.capitalFund2 - x.capitalAdds, 'Did not add the capital receipts to the capital fund.', 'Legacies and life membership fees (and capitalised entrance fees) are added to the capital fund.', true),
        err(x.capitalFund1 + x.capitalAdds, 'Left out the surplus or deficit.', 'The result of the year is carried to the capital fund.'),
        err(x.capitalFund2 - 2 * x.surplus, x.surplus > 0 ? 'Deducted the surplus.' : 'Added the deficit.', 'A surplus increases the capital fund and a deficit reduces it.'),
        ...(m.fund ? [err(x.capitalFund2 + m.fund.open, `Treated the opening ${m.fund.name} as part of the capital fund.`, 'A special fund is a separate liability.')] : []),
        err(x.capitalFund2 + 2 * m.subsAdv1, 'Treated the opening subscriptions received in advance as an asset.', 'They were a liability on 1 April.'),
      ],
    });
  },
  verify(q) {
    const r = rebuilt(q);
    const printed = /shows a (surplus|deficit) of ₹ ([\d,]+)/.exec(q.prompt.text);
    if (r === null || printed === null) return false;
    return near((printed[1] === 'surplus' ? 1 : -1) * readAmount(printed[2]), r.surplus) && answerIs(q, r.capitalFund2);
  },
};

export const bsTotalTemplate: Template<NumericQuestion> = {
  ...meta('A13.balance-sheet-total', 'c7', 'numeric', 'complex', 4),
  generate(rng) {
    const m = caseFor(rng);
    if (m === null) return null;
    const x = figuresOf(m);
    return numericBody({
      prompt: rich(caseText(rng, m, `find the total of the Balance Sheet as at ${yearEnd(m.y)}.`), [openingTable(m), rpTable(m, x), closingTable(m)]),
      conventions: caseNumericConventions(m),
      hints: ['Adding up the assets is quicker than working out the capital fund.', 'Cash and bank is the closing balance of the Receipts and Payments Account; furniture is after depreciation.'],
      working: [...workingNotes(m, x).filter((w) => w.title === 'Depreciation'), { title: 'Assets', text: `Total ${rupees(x.bsTotal)}` }],
      explanation: `Furniture ${rupees(x.furniture2)}, stock, subscriptions outstanding${m.insurance ? ', prepaid insurance' : ''}${m.fund ? ', fund investments' : ''} and cash ${rupees(x.cash2)} add up to ${rupees(x.bsTotal)}, which the capital fund and the liabilities must equal.`,
      answer: x.bsTotal,
      errors: [
        err(x.bsTotal - x.cash2 + m.cash1, 'Took the opening cash and bank balance.', 'The Balance Sheet shows the cash on 31 March, the closing balance of the Receipts and Payments Account.', true),
        err(x.bsTotal + x.dep, 'Showed the furniture before depreciation.', 'Fixed assets are shown after depreciation.'),
        err(x.bsTotal - m.subsOut2, 'Left out the subscriptions outstanding.', 'They are due to the organisation on 31 March: an asset.'),
        err(x.bsTotal + m.subsAdv2, 'Showed the subscriptions received in advance as an asset.', 'They are a liability, not an asset.'),
      ],
    });
  },
  verify(q) {
    const r = rebuilt(q);
    return r !== null && answerIs(q, r.bs.find((row) => row.subtotal)?.cells[1] ?? undefined);
  },
};

export const statementTemplates: Template[] = [
  formatIeTemplate,
  formatBsTemplate,
  setFinalStatementsTemplate,
  formatSoaTemplate,
  closingCashTemplate,
  surplusTemplate,
  capitalFundClosingTemplate,
  bsTotalTemplate,
];
