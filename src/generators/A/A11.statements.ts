/**
 * A11 templates built on the case model: the full final accounts as a set of three formats (exam size),
 * the Trading Account, the Profit and Loss Account and the Balance Sheet one at a time, and the gross
 * profit, net profit and Balance Sheet total of a case. Each `verify` reads the printed tables back
 * through A11.check.ts and compares the ledger's statements with the answer.
 */
import type { CommonError, FormatQuestion, NumericQuestion, SetQuestion, Table } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  GP_LINE,
  L,
  NP_LINE,
  adjTable,
  adjustmentTexts,
  bsSlips,
  buildCase,
  caseConventions,
  depLabel,
  gpSlips,
  npSlips,
  outstandingLabel,
  statementsOf,
  tbExtract,
  tbTable,
  workingNotes,
  type AdjKey,
  type CaseModel,
  type Statements,
} from './A11.case';
import { bsFrom, ledgerFrom, plFrom, tradingFrom, type Ledger } from './A11.check';
import {
  DR_CR,
  LIAB_ASSET,
  T_FORM,
  TOPIC,
  err,
  formatBody,
  formatOk,
  meta,
  near,
  numericBody,
  rupees,
  sumOf,
  yearEnd,
  type Body,
} from './A11.shared';

// ---------------------------------------------------------------- picking adjustments

/** Draw `n` adjustment keys from `pool`, never two that clash (two outstanding items, two prepaid items). */
function drawPicks(rng: Rng, pool: AdjKey[], lo: number, hi: number): AdjKey[] {
  const out: AdjKey[] = [];
  const n = rng.int(lo, hi);
  for (const k of rng.shuffle(pool)) {
    if (out.length >= n) break;
    if ((k === 'outstanding' && out.includes('outstandingWages')) || (k === 'outstandingWages' && out.includes('outstanding'))) continue;
    if ((k === 'prepaid' && out.includes('prepaidMonths')) || (k === 'prepaidMonths' && out.includes('prepaid'))) continue;
    out.push(k);
  }
  return out;
}

/** Build a case, trying a few draws so an awkward one does not reject the whole attempt. */
function caseFor(rng: Rng, pool: AdjKey[], lo: number, hi: number): CaseModel | null {
  for (let i = 0; i < 4; i++) {
    const m = buildCase(rng, drawPicks(rng, pool, lo, hi));
    if (m !== null) return m;
  }
  return null;
}

const tables = (q: { prompt: { tables?: Table[] } }) => q.prompt.tables;

// ---------------------------------------------------------------- rows, labels and errors for each statement

const TRADING_DISTRACTORS = ['To Carriage Outwards', 'To Salaries', 'By Opening Stock', 'To Closing Stock', 'To Drawings', 'By Commission Received'];
const PL_DISTRACTORS = ['To Wages', 'To Drawings', 'By Closing Stock', 'To Carriage Inwards', 'By Interest on Capital', 'To Interest on Drawings', 'To Purchases'];
const BS_DISTRACTORS = ['Drawings', 'Opening Stock', 'Net Profit', 'Provision for Doubtful Debts', 'Gross Profit', 'Prepaid Rent', 'Outstanding Insurance'];

function tradingErrors(m: CaseModel): CommonError<string>[] {
  const out: CommonError<string>[] = [];
  if (m.withdrawn !== undefined) out.push(err(L.purchases, 'Left the goods withdrawn in purchases.', 'Goods taken by the proprietor were not sold; their cost comes off purchases and goes to drawings.'));
  if (m.samples !== undefined) out.push(err(L.purchases, 'Left the free samples in purchases.', 'Goods given away as samples are an advertising expense, so their cost comes off purchases.'));
  if (m.fire) out.push(err(L.fire, 'Left the goods lost by fire out of the Trading Account.', 'Goods lost by fire were bought but neither sold nor in stock, so their cost is credited to the Trading Account.'));
  if (m.outstanding?.head === 'Wages') out.push(err(L.wages, 'Left out the outstanding wages.', 'Wages for March belong to this year even though they are unpaid.'));
  const c = m.closingStock;
  if (c.cost !== undefined && c.nrv !== undefined) out.push(err(L.closing, 'Valued the closing stock at the higher figure.', 'Stock is valued at the lower of cost and net realisable value.'));
  out.push(err(L.sales, 'Did not deduct the sales returns.', 'Goods returned by customers are not sales.'));
  out.push(err(L.gpCd, 'Charged a selling expense such as carriage outwards in the Trading Account.', 'Only direct expenses of buying goods and bringing them to the place of sale go to the Trading Account.'));
  out[0] = { ...(out[0] as CommonError<string>), key: true };
  return out;
}

function plErrors(m: CaseModel): CommonError<string>[] {
  const out: CommonError<string>[] = [];
  if (m.oldProvision > 0) out.push(err(L.badDebts, 'Charged the new provision in full without taking off the old provision.', 'Only the change in the provision is charged this year.'));
  out.push(err(L.badDebts, 'Worked out the provision before writing off the further bad debts.', 'The provision is a percentage of the debtors that remain after the further bad debts.'));
  if (m.outstanding && m.outstanding.head !== 'Wages') out.push(err(`To ${m.outstanding.head}`, `Left out the outstanding ${m.outstanding.head.toLowerCase()}.`, 'An expense of the year is charged whether or not it has been paid.'));
  if (m.prepaid) out.push(err('To Insurance', 'Added the prepaid insurance instead of deducting it.', 'The prepaid part belongs to next year.'));
  if (m.accrued !== undefined) out.push(err('By Commission Received', 'Left out the commission still to be received.', 'Income earned this year counts before the cash comes in.'));
  if (m.advance !== undefined) out.push(err('By Rent Received', 'Did not deduct the rent received in advance.', 'Rent received for next year is a liability, not income of this year.'));
  if (m.samples !== undefined) out.push(err('To Advertisement', 'Did not add the free samples to advertisement.', 'Goods given away as samples are an advertising expense.'));
  if (m.fire && m.fire.claim > 0) out.push(err(L.loss, 'Charged the whole cost of the goods lost, ignoring the claim.', 'Only the part the insurer will not pay is a loss.'));
  const add = m.fixed.find((f) => f.addition);
  if (add) out.push(err(depLabel(add.head), 'Charged a full year of depreciation on the item bought during the year.', 'The new item is depreciated only for the months it was in use.'));
  if (m.ioc !== undefined) out.push(err(L.ioc, 'Credited the interest on capital as an income.', 'Interest on capital is an expense of the business, debited to the Profit and Loss Account.'));
  out[0] = { ...(out[0] as CommonError<string>), key: true };
  return out;
}

function bsErrors(m: CaseModel): CommonError<string>[] {
  const out: CommonError<string>[] = [];
  if (m.withdrawn !== undefined) out.push(err(L.capital, 'Did not deduct the goods withdrawn from the capital.', 'Goods taken for personal use are drawings.'));
  out.push(err(L.debtors, 'Did not deduct the provision for doubtful debts from the debtors.', 'Debtors are shown at the amount expected to be collected.'));
  out.push(err(L.capital, 'Did not deduct the drawings from the capital.', 'Drawings reduce what the business owes the proprietor.'));
  if (m.outstanding) out.push(err(outstandingLabel(m.outstanding.head), `Did not show the outstanding ${m.outstanding.head.toLowerCase()} as a liability.`, 'The amount is owed on 31 March.'));
  if (m.prepaid) out.push(err(L.prepaid, 'Did not show the prepaid insurance as an asset.', 'Insurance paid for next year is a benefit still to come.'));
  if (m.fire && m.fire.claim > 0) out.push(err(L.claim, 'Did not show the insurance claim as an asset.', 'The claim admitted is money due to the business.'));
  out.push(err(L.stock, 'Left the closing stock out of the Balance Sheet.', 'Closing stock is credited in the Trading Account and also shown as an asset.'));
  out[0] = { ...(out[0] as CommonError<string>), key: true };
  return out;
}

type FormatBody = Body<FormatQuestion>;

function tradingBody(rng: Rng, m: CaseModel, s: Statements, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  return formatBody(rng, {
    prompt,
    conventions,
    hints: [
      'Only goods and the direct costs of buying them go to the Trading Account.',
      'Take goods withdrawn, samples and returns off purchases before entering the figure.',
      'Gross profit is the figure that makes the two sides equal.',
    ],
    working: workingNotes(m, s).filter((w) => /Closing stock|Purchases/.test(w.title)).concat([{ title: 'Gross profit', text: `${rupees(sumOf(s.trading.filter((r) => !r.subtotal).map((r) => r.cells[1] ?? 0)))} - ${rupees(sumOf(s.trading.filter((r) => !r.subtotal && r.label !== L.gpCd).map((r) => r.cells[0] ?? 0)))} = ${rupees(s.gp)}` }]),
    explanation: `The credit side (net sales${m.fire ? ', goods lost by fire' : ''} and closing stock) exceeds the cost of goods on the debit side by ${rupees(s.gp)}, the gross profit carried down to the Profit and Loss Account.`,
    title: `Trading Account of ${m.trader.firm} for the year ended ${yearEnd(m.y)}`,
    columns: DR_CR,
    answer: s.trading,
    distractors: TRADING_DISTRACTORS,
    errors: tradingErrors(m),
  });
}

function plBody(rng: Rng, m: CaseModel, s: Statements, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  return formatBody(rng, {
    prompt,
    conventions,
    hints: [
      'Adjust each expense and income for what is outstanding, prepaid, accrued or received in advance.',
      'Work out the new provision on the debtors left after the further bad debts.',
      'Net profit is the figure that makes the two sides equal.',
    ],
    working: workingNotes(m, s).filter((w) => !/Closing stock|Purchases|Closing capital/.test(w.title)),
    explanation: `After charging every indirect expense of the year and adding the other incomes to the gross profit of ${rupees(s.gp)}, the net profit is ${rupees(s.np)}, transferred to the capital.`,
    title: `Profit and Loss Account of ${m.trader.firm} for the year ended ${yearEnd(m.y)}`,
    columns: DR_CR,
    answer: s.pl,
    distractors: PL_DISTRACTORS,
    errors: plErrors(m),
  });
}

function bsBody(rng: Rng, m: CaseModel, s: Statements, prompt: FormatBody['prompt'], conventions: string[]): FormatBody | null {
  return formatBody(rng, {
    prompt,
    conventions,
    hints: [
      'Every adjustment has a second effect: look for it here.',
      'Capital: opening capital plus net profit and interest on capital, less drawings, goods withdrawn and interest on drawings.',
      'Both sides must total the same.',
    ],
    working: workingNotes(m, s).filter((w) => /Closing capital|Bad debts|Depreciation|Prepaid|Interest on loan/.test(w.title)),
    explanation: `The capital closes at ${rupees(s.closingCapital)}; with the outside liabilities and every asset at its adjusted figure, both sides total ${rupees(s.bsTotal)}.`,
    title: `Balance Sheet of ${m.trader.firm} as at ${yearEnd(m.y)}`,
    columns: LIAB_ASSET,
    answer: s.bs,
    distractors: BS_DISTRACTORS,
    errors: bsErrors(m),
  });
}

// ---------------------------------------------------------------- the full final accounts as a set

const FULL_POOL: AdjKey[] = ['outstanding', 'outstandingWages', 'prepaid', 'prepaidMonths', 'accrued', 'advance', 'addition', 'ioc', 'iod', 'withdrawn', 'samples', 'fire', 'loan', 'nrv'];
const CORE_POOL: AdjKey[] = ['outstanding', 'outstandingWages', 'prepaid', 'accrued', 'advance', 'ioc', 'withdrawn'];

interface SetSpec {
  id: string;
  conceptId: string;
  difficulty: 'medium' | 'complex';
  version: number;
  pool: AdjKey[];
  lo: number;
  hi: number;
  marks: [number, number, number];
}

function finalAccountsSet(p: SetSpec): Template<SetQuestion> {
  const total = sumOf(p.marks);
  return {
    ...meta(p.id, p.conceptId, 'set', p.difficulty, total, p.version),
    generate(rng, ctx): Body<SetQuestion> | null {
      const m = caseFor(rng, p.pool, p.lo, p.hi);
      if (m === null) return null;
      const s = statementsOf(m);
      const end = yearEnd(m.y);
      const t = m.trader;
      const text = rng.pick([
        `From the trial balance of ${t.firm}, a ${t.goods} business in ${t.city} owned by ${t.owner}, and the adjustments below, prepare the Trading Account and the Profit and Loss Account for the year ended ${end}, and the Balance Sheet as at that date.`,
        `${t.owner} runs ${t.firm}, dealing in ${t.goods}. Using the trial balance and the adjustments below, prepare the final accounts for the year ended ${end}: the Trading Account, the Profit and Loss Account and the Balance Sheet.`,
        `The trial balance of ${t.firm} (proprietor ${t.owner}) on ${end} and the adjustments are given below. Prepare the Trading and Profit and Loss Account for the year ended ${end} and the Balance Sheet as at that date.`,
      ]);
      const conventions = [...caseConventions(m, { trading: true, pl: true, bs: true }), T_FORM];
      const parts = [
        tradingBody(rng, m, s, rich(`(a) Prepare the Trading Account for the year ended ${end}.`), caseConventions(m, { trading: true })),
        plBody(rng, m, s, rich(`(b) Prepare the Profit and Loss Account for the year ended ${end}.`), caseConventions(m, { pl: true })),
        bsBody(rng, m, s, rich(`(c) Prepare the Balance Sheet as at ${end}.`), caseConventions(m, { bs: true })),
      ];
      if (parts.some((x) => x === null)) return null;
      const items = (parts as FormatBody[]).map((b, i) => ({
        ...b,
        id: `gen:${p.id}:${p.version}:${ctx.seed}#${i + 1}`,
        templateId: p.id,
        topicId: TOPIC,
        conceptId: (['c1', 'c2', 'c3'] as const)[i] ?? 'c3',
        kind: 'format' as const,
        difficulty: p.difficulty,
        marks: p.marks[i] ?? 1,
        hints: [],
        working: [],
      }));
      return {
        prompt: rich(text, [tbTable(m), adjTable(adjustmentTexts(m))]),
        conventions,
        hints: [
          'Work through the adjustments first: write the two effects of each before drawing up any account.',
          'The gross profit of the Trading Account opens the credit side of the Profit and Loss Account.',
          'The net profit goes to the capital; the Balance Sheet must then agree.',
        ],
        working: workingNotes(m, s),
        explanation: `Gross profit ${rupees(s.gp)}, net profit ${rupees(s.np)}, closing capital ${rupees(s.closingCapital)}, and the Balance Sheet totals ${rupees(s.bsTotal)} on both sides.`,
        items,
      };
    },
    verify(q) {
      const l = ledgerFrom(tables(q));
      if (l === null) return false;
      const t = tradingFrom(l);
      const pl = plFrom(l);
      const bs = bsFrom(l);
      const [a, b, c] = q.items;
      return (
        t !== null &&
        pl !== null &&
        bs !== null &&
        q.items.length === 3 &&
        a?.kind === 'format' &&
        b?.kind === 'format' &&
        c?.kind === 'format' &&
        formatOk(a, t.rows) &&
        formatOk(b, pl.rows) &&
        formatOk(c, bs.rows) &&
        q.items.every((x) => x.kind === 'format' && x.errors.some((e) => e.key === true)) &&
        sumOf(q.items.map((x) => x.marks)) === q.marks
      );
    },
  };
}

export const setFinalAccountsTemplate = finalAccountsSet({
  id: 'A11.set-final-accounts',
  conceptId: 'c3',
  difficulty: 'complex',
  version: 2,
  pool: FULL_POOL,
  lo: 4,
  hi: 5,
  marks: [4, 5, 6],
});

export const setFinalAccountsCoreTemplate = finalAccountsSet({
  id: 'A11.set-final-accounts-core',
  conceptId: 'c2',
  difficulty: 'medium',
  version: 2,
  pool: CORE_POOL,
  lo: 2,
  hi: 3,
  marks: [3, 4, 5],
});

// ---------------------------------------------------------------- one statement at a time

/** Carriage outwards is printed when the case has it, so the slip of charging it in the Trading Account can be made from the figures shown. */
const TRADING_TB = new Set(['Opening Stock', 'Purchases', 'Purchases Returns', 'Sales', 'Sales Returns', 'Wages', 'Carriage Inwards', 'Carriage Outwards']);
const TRADING_ADJ = new Set(['closing', 'outstanding', 'withdrawn', 'samples', 'fire']);
const TRADING_POOL: AdjKey[] = ['outstandingWages', 'withdrawn', 'samples', 'fire', 'nrv'];

/** The trial balance lines and adjustments a Trading Account needs. */
function tradingPrompt(rng: Rng, m: CaseModel): FormatBody['prompt'] {
  const t = m.trader;
  const end = yearEnd(m.y);
  const text = rng.pick([
    `From the extract of the trial balance of ${t.firm} and the adjustments below, prepare the Trading Account for the year ended ${end}.`,
    `${t.owner} deals in ${t.goods} as ${t.firm}. Prepare the Trading Account for the year ended ${end} from the figures and adjustments below.`,
    `Prepare the Trading Account of ${t.firm}, ${t.city}, for the year ended ${end}, using the trial balance extract and the adjustments given.`,
  ]);
  return rich(text, [tbExtract(m, (lb) => TRADING_TB.has(lb)), adjTable(adjustmentTexts(m, TRADING_ADJ))]);
}

export const formatTradingTemplate: Template<FormatQuestion> = {
  ...meta('A11.format-trading', 'c1', 'format', 'medium', 4, 3),
  generate(rng) {
    const m = caseFor(rng, TRADING_POOL, 2, 3);
    if (m === null) return null;
    const s = statementsOf(m);
    return tradingBody(rng, m, s, tradingPrompt(rng, m), [...caseConventions(m, { trading: true }), T_FORM]);
  },
  verify(q) {
    const l = ledgerFrom(tables(q));
    const t = l && tradingFrom(l);
    return !!t && formatOk(q, t.rows) && q.errors.some((e) => e.key === true);
  },
};

const PL_POOL: AdjKey[] = ['outstanding', 'prepaid', 'prepaidMonths', 'accrued', 'advance', 'ioc', 'iod', 'loan', 'addition'];
const PL_ADJ = (m: CaseModel) => new Set(['outstanding', 'prepaid', 'accrued', 'advance', 'provision', 'loan', 'ioc', 'iod', ...m.fixed.map((f) => `dep:${f.head}`)]);

/** P&L items of the trial balance, plus the balances the adjustments work on. */
function plKeep(m: CaseModel) {
  const keep = new Set<string>([...m.expenses.map((e) => e.head), ...m.incomes.map((i) => i.head), 'Interest on Loan', 'Bad Debts', 'Provision for Doubtful Debts', 'Sundry Debtors', ...m.fixed.map((f) => f.head)]);
  if (m.ioc !== undefined) keep.add('Capital');
  if (m.loan && m.loan.paidMonths < 12) keep.add('Bank Loan');
  return (label: string) => keep.has(label);
}

export const formatPlTemplate: Template<FormatQuestion> = {
  ...meta('A11.format-profit-and-loss', 'c2', 'format', 'medium', 5, 2),
  generate(rng) {
    const m = caseFor(rng, PL_POOL, 2, 3);
    if (m === null) return null;
    const s = statementsOf(m, { gpGiven: true });
    const t = m.trader;
    const end = yearEnd(m.y);
    const text = rng.pick([
      `The Trading Account of ${t.firm} for the year ended ${end} shows the gross profit below. From the trial balance extract and the adjustments, prepare the Profit and Loss Account for that year.`,
      `Prepare the Profit and Loss Account of ${t.firm} for the year ended ${end}, starting from the gross profit and using the extract and adjustments given.`,
      `${t.owner} has finished the Trading Account of ${t.firm} for the year ended ${end}. Prepare the Profit and Loss Account from the figures and adjustments below.`,
    ]);
    const prompt = rich(text, [tbExtract(m, plKeep(m), [{ label: GP_LINE, side: 'cr', amount: s.gp }]), adjTable(adjustmentTexts(m, PL_ADJ(m)))]);
    return plBody(rng, m, s, prompt, [...caseConventions(m, { pl: true }), T_FORM]);
  },
  verify(q) {
    const l = ledgerFrom(tables(q));
    const p = l && plFrom(l);
    return !!p && formatOk(q, p.rows) && q.errors.some((e) => e.key === true);
  },
};

const BS_POOL: AdjKey[] = ['outstanding', 'prepaid', 'prepaidMonths', 'accrued', 'advance', 'ioc', 'iod', 'withdrawn', 'fire', 'loan', 'addition'];
const BS_TB = new Set(['Capital', 'Drawings', 'Buildings', 'Machinery', 'Furniture and Fittings', 'Motor Van', 'Sundry Debtors', 'Provision for Doubtful Debts', 'Sundry Creditors', 'Bills Payable', 'Bank Loan', 'Interest on Loan', 'Cash in Hand', 'Cash at Bank']);

export const formatBalanceSheetTemplate: Template<FormatQuestion> = {
  ...meta('A11.format-balance-sheet', 'c3', 'format', 'complex', 6, 2),
  generate(rng) {
    const m = caseFor(rng, BS_POOL, 3, 4);
    if (m === null) return null;
    const s = statementsOf(m);
    const t = m.trader;
    const end = yearEnd(m.y);
    const keep = (lb: string) => BS_TB.has(lb) && (lb !== 'Interest on Loan' || (m.loan !== undefined && m.loan.paidMonths < 12));
    const text = rng.pick([
      `The Profit and Loss Account of ${t.firm} for the year ended ${end} has been prepared after every adjustment below, giving the net profit shown. Prepare the Balance Sheet as at ${end}.`,
      `${t.owner}’s accountant has worked out the net profit of ${t.firm} for the year ended ${end} after the adjustments below. Using the balances and adjustments given, prepare the Balance Sheet as at that date.`,
    ]);
    const prompt = rich(text, [tbExtract(m, keep, [{ label: NP_LINE, side: 'cr', amount: s.np }]), adjTable(adjustmentTexts(m))]);
    return bsBody(rng, m, s, prompt, [...caseConventions(m, { bs: true }), T_FORM]);
  },
  verify(q) {
    const l = ledgerFrom(tables(q));
    const b = l && bsFrom(l);
    return !!b && formatOk(q, b.rows) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- figures from a case

type NumBody = Body<NumericQuestion>;

/** A numeric question on a case; `answerOf` recomputes the answer from the ledger for verify. */
function caseNumeric(p: {
  id: string;
  conceptId: string;
  difficulty: 'medium' | 'complex';
  marks: number;
  version: number;
  pool: AdjKey[];
  lo: number;
  hi: number;
  build: (rng: Rng, m: CaseModel, s: Statements) => NumBody | null;
  answerOf: (l: Ledger) => number | undefined;
}): Template<NumericQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'numeric', p.difficulty, p.marks, p.version),
    generate(rng) {
      const m = caseFor(rng, p.pool, p.lo, p.hi);
      return m === null ? null : p.build(rng, m, statementsOf(m));
    },
    verify(q) {
      const l = ledgerFrom(tables(q));
      const want = l === null ? undefined : p.answerOf(l);
      return (
        want !== undefined &&
        near(q.answer, want) &&
        q.errors.some((e) => e.key === true) &&
        q.errors.every((e) => !near(e.value, q.answer))
      );
    },
  };
}

export const gpCaseTemplate = caseNumeric({
  id: 'A11.gross-profit-after-adjustments',
  conceptId: 'c1',
  difficulty: 'complex',
  marks: 3,
  version: 3,
  pool: TRADING_POOL,
  lo: 2,
  hi: 4,
  build(rng, m, s) {
    const t = m.trader;
    const end = yearEnd(m.y);
    const text = rng.pick([
      `From the trial balance extract of ${t.firm} and the adjustments below, find the gross profit for the year ended ${end}.`,
      `What is the gross profit of ${t.firm} for the year ended ${end}? Use the extract and adjustments given.`,
    ]);
    return numericBody({
      prompt: rich(text, [tbExtract(m, (lb) => TRADING_TB.has(lb)), adjTable(adjustmentTexts(m, TRADING_ADJ))]),
      conventions: [...caseConventions(m, { trading: true }), 'Give the answer in whole rupees.'],
      hints: ['List the debit side: opening stock, net purchases and direct expenses.', 'List the credit side: net sales, any goods lost by fire, and closing stock.'],
      working: [
        ...workingNotes(m, s).filter((w) => /Closing stock|Purchases/.test(w.title)),
        { title: 'Gross profit', text: `Credit side ${rupees(s.gp + sumOf(s.trading.filter((r) => !r.subtotal && r.label !== L.gpCd).map((r) => r.cells[0] ?? 0)))} - debit side ${rupees(sumOf(s.trading.filter((r) => !r.subtotal && r.label !== L.gpCd).map((r) => r.cells[0] ?? 0)))} = ${rupees(s.gp)}` },
      ],
      explanation: `The gross profit is net sales${m.fire ? ' plus goods lost by fire' : ''} plus closing stock, less opening stock, net purchases and direct expenses: ${rupees(s.gp)}.`,
      answer: s.gp,
      errors: gpSlips(m, s),
    });
  },
  answerOf: (l) => tradingFrom(l)?.balance,
});

export const npCaseTemplate = caseNumeric({
  id: 'A11.net-profit-after-adjustments',
  conceptId: 'c2',
  difficulty: 'complex',
  marks: 4,
  version: 2,
  pool: FULL_POOL,
  lo: 3,
  hi: 4,
  build(rng, m, s) {
    const t = m.trader;
    const end = yearEnd(m.y);
    const text = rng.pick([
      `From the trial balance of ${t.firm} and the adjustments below, find the net profit for the year ended ${end}.`,
      `${t.owner} wants to know the net profit of ${t.firm} for the year ended ${end} after all the adjustments below. Work it out.`,
    ]);
    return numericBody({
      prompt: rich(text, [tbTable(m), adjTable(adjustmentTexts(m))]),
      conventions: [...caseConventions(m, { trading: true, pl: true }), 'Give the answer in whole rupees.'],
      hints: ['Find the gross profit first.', 'Then charge the adjusted indirect expenses and add the adjusted other incomes.', 'Check the second effect of each adjustment is not double counted.'],
      working: [...workingNotes(m, s).filter((w) => w.title !== 'Closing capital'), { title: 'Gross and net profit', text: `Gross profit ${rupees(s.gp)}; net profit ${rupees(s.np)}` }],
      explanation: `Gross profit ${rupees(s.gp)}, less the adjusted indirect expenses, plus the adjusted other incomes, gives a net profit of ${rupees(s.np)}.`,
      answer: s.np,
      errors: npSlips(m, s),
    });
  },
  answerOf: (l) => plFrom(l)?.balance,
});

export const bsTotalCaseTemplate = caseNumeric({
  id: 'A11.balance-sheet-total',
  conceptId: 'c3',
  difficulty: 'complex',
  marks: 4,
  version: 2,
  pool: FULL_POOL,
  lo: 3,
  hi: 4,
  build(rng, m, s) {
    const t = m.trader;
    const end = yearEnd(m.y);
    const text = rng.pick([
      `From the trial balance of ${t.firm} and the adjustments below, find the total of the Balance Sheet as at ${end}.`,
      `After making the adjustments below, what does each side of the Balance Sheet of ${t.firm} total on ${end}?`,
    ]);
    return numericBody({
      prompt: rich(text, [tbTable(m), adjTable(adjustmentTexts(m))]),
      conventions: [...caseConventions(m, { trading: true, pl: true, bs: true }), 'Give the answer in whole rupees.'],
      hints: ['Add up the assets at their adjusted figures: it is quicker than the liabilities side.', 'Remember the assets that arise only from adjustments: closing stock, prepaid and accrued items, an insurance claim.'],
      working: [...workingNotes(m, s), { title: 'Balance Sheet total', text: `Assets ${rupees(s.bsTotal)} = liabilities ${rupees(s.bsTotal)}` }],
      explanation: `Every asset at its adjusted figure adds up to ${rupees(s.bsTotal)}, which equals the closing capital of ${rupees(s.closingCapital)} plus the outside liabilities.`,
      answer: s.bsTotal,
      errors: bsSlips(m, s),
    });
  },
  answerOf: (l) => bsFrom(l)?.rows.find((r) => r.subtotal)?.cells[1] ?? undefined,
});

export const statementTemplates: Template[] = [
  setFinalAccountsTemplate,
  setFinalAccountsCoreTemplate,
  formatTradingTemplate,
  formatPlTemplate,
  formatBalanceSheetTemplate,
  gpCaseTemplate,
  npCaseTemplate,
  bsTotalCaseTemplate,
];
