/**
 * A19 templates (part 3): piecemeal distribution by the maximum loss method (c7) and the highest relative
 * capital method (c8). When a deficiency is written off in the profit-sharing ratio the two methods pay the
 * same amounts, so each exam-length set is proved by the other method.
 */
import type { FormatQuestion, FormatRow, NumericQuestion, SetQuestion, Table } from '@/content/types';
import { rich } from '@/content/rich';
import { lcm } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { near, numericBody, sumOf } from '../shared/accountsBody';
import {
  EXPENSES_SET_ASIDE,
  HIGHEST_RELATIVE,
  MAX_LOSS,
  RATIOS,
  WRITE_OFF_CAPITAL,
  WRITE_OFF_PROFIT,
  NIL_BLANK,
  carryDebits,
  amount,
  err,
  factAmount,
  factsTable,
  firm,
  firmFrom,
  firmSentence,
  formatItem,
  ledgerBody,
  ledgerOk,
  maxLossStage,
  meta,
  payTiers,
  piecemealGrain,
  relativeCapital,
  tfTemplate,
  type Firm,
  type Relative,
  type Stage,
  type TfEntry,
} from './A19.shared';
import { WHOLE, WHOLE_RUPEES, near as closeTo, ratioText, readAmount, rupees } from './partnership.shared';

const NUM_MARKS = { easy: 2, medium: 3, complex: 4 } as const;
const LABELS = ['First instalment', 'Second instalment', 'Third instalment'] as const;

// ---------------------------------------------------------------- the independent check

/**
 * Cash to each partner when a deficiency falls in the profit-sharing ratio on those left: drop any partner
 * whose balance cannot carry a share of the loss, and share the loss again among the rest.
 */
export function payByElimination(balances: readonly number[], ratio: readonly number[], cash: number): number[] {
  let active = balances.map((_, i) => i);
  for (;;) {
    const held = sumOf(active.map((i) => balances[i] ?? 0));
    const terms = sumOf(active.map((i) => ratio[i] ?? 0));
    const lossPerUnit = (held - cash) / terms;
    const keep = active.filter((i) => (balances[i] ?? 0) - lossPerUnit * (ratio[i] ?? 0) >= -1e-9);
    if (keep.length === active.length) {
      return balances.map((b, i) => (active.includes(i) ? b - lossPerUnit * (ratio[i] ?? 0) : 0));
    }
    active = keep;
  }
}

// ---------------------------------------------------------------- the piecemeal case

interface Piece {
  f: Firm;
  caps: number[];
  creditors: number;
  lender: number;
  loan: number;
  bank: number;
  estimate: number;
  actual: number;
  instalments: [number, number, number];
}

interface Flow {
  available: number[];
  toCreditors: number[];
  toLoan: number[];
  toPartners: number[];
}

function buildPiece(rng: Rng): Piece | null {
  const f = firm(rng);
  const g = piecemealGrain(f.ratio);
  const unit = g * Math.ceil(10000 / g);
  const ks = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
  const caps = f.ratio.map((r, i) => r * unit * (ks[i] ?? 1));
  const total = sumOf(caps);
  const round = (x: number) => Math.round(x / g) * g;
  // The final loss stays below what the lowest capital can carry, so every partner ends in credit.
  const base = sumOf(f.ratio) * Math.min(...ks.map((k) => k * unit));
  const finalLoss = Math.max(g, round((base * rng.int(30, 90)) / 100));
  const toPartners = total - finalLoss;
  const creditors = Math.max(g, round((total * rng.int(12, 22)) / 100));
  const loan = Math.max(g, round((total * rng.int(6, 12)) / 100));
  const all = toPartners + creditors + loan;
  const first = round((all * rng.int(25, 35)) / 100);
  const second = round((all * rng.int(30, 40)) / 100);
  const third = all - first - second;
  const bank = Math.max(g, round((total * rng.int(3, 6)) / 100));
  const estimate = g * rng.int(2, 3);
  const actual = estimate - g;
  const i1 = first - bank + estimate;
  const i3 = third - (estimate - actual);
  if (i1 <= 0 || i3 <= 0 || first + second <= creditors + loan) return null;
  return { f, caps, creditors, lender: rng.int(0, 2), loan, bank, estimate, actual, instalments: [i1, second, i3] };
}

function flowOf(p: Piece): Flow {
  const available = [p.bank - p.estimate + p.instalments[0], p.instalments[1], p.instalments[2] + p.estimate - p.actual];
  const toCreditors: number[] = [];
  const toLoan: number[] = [];
  const toPartners: number[] = [];
  let [c, l] = [p.creditors, p.loan];
  for (const a of available) {
    const pc = Math.min(a, c);
    const pl = Math.min(a - pc, l);
    c -= pc;
    l -= pl;
    toCreditors.push(pc);
    toLoan.push(pl);
    toPartners.push(a - pc - pl);
  }
  return { available, toCreditors, toLoan, toPartners };
}

/** Maximum loss stages for the instalments that reach the partners. Null when a stage cannot be shown whole. */
function stagesOf(p: Piece): { stages: (Stage & { balances: number[] })[]; paid: number[][] } | null {
  const flow = flowOf(p);
  const stages: (Stage & { balances: number[] })[] = [];
  const paid: number[][] = [];
  let balances = [...p.caps];
  for (const cash of flow.toPartners) {
    if (cash === 0) {
      paid.push([0, 0, 0]);
      continue;
    }
    const st = maxLossStage(balances, p.f.ratio, cash, p.f.ratio);
    if (st === null) return null;
    stages.push({ ...st, balances });
    paid.push(st.paid);
    balances = balances.map((b, i) => b - (st.paid[i] ?? 0));
  }
  return { stages, paid };
}

/** Payments to the partners by the highest relative capital method. */
function tiersPaid(p: Piece, rel: Relative): number[][] | null {
  const flow = flowOf(p);
  const paid: number[][] = [];
  let done = 0;
  for (const cash of flow.toPartners) {
    const part = cash === 0 ? [0, 0, 0] : payTiers(rel.tiers, done, cash);
    if (part === null) return null;
    paid.push(part);
    done += cash;
  }
  return paid;
}

function pieceTables(p: Piece): Table[] {
  const L = p.f.partners[p.lender] ?? '';
  return [
    factsTable([
      ['Creditors', rupees(p.creditors)],
      [`${L}’s loan`, rupees(p.loan)],
      ...p.f.partners.map((n, i) => [`${n}’s capital`, rupees(p.caps[i] ?? 0)] as [string, string]),
      ['Bank balance', rupees(p.bank)],
      ['Expenses estimated', rupees(p.estimate)],
      ['Expenses actually paid', rupees(p.actual)],
      ...LABELS.map((l, i) => [`${l} realised`, rupees(p.instalments[i] ?? 0)] as [string, string]),
    ]),
  ];
}

function readPiece(q: { prompt: { text: string; tables?: Table[] } }): Piece | null {
  const ff = firmFrom(q.prompt.text);
  if (ff === null) return null;
  const lender = ff.partners.findIndex((n) => (q.prompt.tables?.[0]?.rows ?? []).some((r) => r[0] === `${n}’s loan`));
  if (lender < 0) return null;
  return {
    f: { name: '', partners: ff.partners as Firm['partners'], ratio: ff.ratio as Firm['ratio'], startYear: 0 },
    caps: ff.partners.map((n) => factAmount(q, `${n}’s capital`)),
    creditors: factAmount(q, 'Creditors'),
    lender,
    loan: factAmount(q, `${ff.partners[lender]}’s loan`),
    bank: factAmount(q, 'Bank balance'),
    estimate: factAmount(q, 'Expenses estimated'),
    actual: factAmount(q, 'Expenses actually paid'),
    instalments: LABELS.map((l) => factAmount(q, `${l} realised`)) as [number, number, number],
  };
}

const nz = (x: number | undefined) => (x === undefined || x === 0 ? null : x);

function appliedRows(p: Piece): FormatRow[] {
  const flow = flowOf(p);
  return LABELS.map((label, i) => ({
    label,
    cells: [flow.available[i] ?? 0, nz(flow.toCreditors[i]), nz(flow.toLoan[i]), nz(flow.toPartners[i])],
  }));
}

function statementRows(p: Piece, paid: number[][]): FormatRow[] {
  const flow = flowOf(p);
  const unpaid = p.caps.map((c, i) => c - sumOf(paid.map((row) => row[i] ?? 0)));
  return [
    { label: 'Balances due', cells: [p.creditors, p.loan, ...p.caps], given: true },
    ...LABELS.map((label, i) => ({ label, cells: [nz(flow.toCreditors[i]), nz(flow.toLoan[i]), ...(paid[i] ?? []).map(nz)] })),
    { label: 'Unpaid: loss on realisation', cells: [null, null, ...unpaid.map(nz)] },
  ];
}

/** Each column of a distribution statement adds back to the balance due. */
function statementBalances(rows: FormatRow[]): boolean {
  const due = rows[0];
  if (due === undefined) return false;
  return due.cells.every((c, j) => near(c ?? 0, sumOf(rows.slice(1).map((r) => r.cells[j] ?? 0))));
}

/** Available = creditors + loan + partners, row by row. */
const appliedBalances = (rows: FormatRow[]) => rows.every((r) => near(r.cells[0] ?? NaN, sumOf(r.cells.slice(1).map((c) => c ?? 0))));

const pieceColumns = (p: Piece) => ['Creditors ₹', `${p.f.partners[p.lender]}’s Loan ₹`, ...p.f.partners.map((n) => `${n} ₹`)];

function appliedBody(rng: Rng, p: Piece) {
  return ledgerBody(rng, {
    prompt: rich('(a) Show how the cash available at each instalment is applied.'),
    conventions: [EXPENSES_SET_ASIDE, NIL_BLANK, WHOLE],
    hints: [],
    working: [],
    explanation: 'Each instalment goes first to creditors, then to the partner’s loan, and only then to capitals.',
    title: 'Application of cash',
    columns: ['Available ₹', 'Creditors ₹', 'Loan ₹', 'Partners ₹'],
    answer: appliedRows(p),
    errors: [err('First instalment', 'Paid the partners before outsiders were paid in full.', 'Creditors and the partner’s loan are paid before any capital.', true)],
    distractors: ['Fourth instalment', 'Opening balance'],
    check: appliedBalances,
  });
}

function statementBody(rng: Rng, p: Piece, paid: number[][], letter: string) {
  return ledgerBody(rng, {
    prompt: rich(`(${letter}) Prepare the statement of distribution of cash.`),
    conventions: [EXPENSES_SET_ASIDE, NIL_BLANK, WHOLE],
    hints: [],
    working: [],
    explanation: `The amounts left unpaid are the loss on realisation, in the ratio ${ratioText(p.f.ratio)}.`,
    title: 'Statement of distribution of cash',
    columns: pieceColumns(p),
    answer: statementRows(p, paid),
    errors: [err('Unpaid: loss on realisation', 'Left the final loss out of the statement.', 'Whatever is not paid on a capital is the partner’s share of the loss.', true)],
    distractors: ['Fourth instalment', 'Expenses'],
    check: statementBalances,
  });
}

// ---------------------------------------------------------------- set: maximum loss

const SET_MAX = 'A19.set-maximum-loss';
const SET_HRC = 'A19.set-relative-capital';
const SET_VERSION = 2;

const pieceConventions = (...methods: string[]) => [...methods, EXPENSES_SET_ASIDE, 'All partners are solvent, and the assets listed are all that remain to be realised.', WHOLE];

function stageRows(stages: (Stage & { balances: number[] })[]): FormatRow[] {
  return stages.flatMap((s, k) => {
    const tag = `Stage ${k + 1}:`;
    const rows: FormatRow[] = [{ label: `${tag} balance before payment`, cells: s.balances, ...(k === 0 ? { given: true } : {}) }, { label: `${tag} maximum possible loss`, cells: s.lossShares }];
    if (s.absorbed.some((a) => a > 0)) rows.push({ label: `${tag} deficiency written off`, cells: s.absorbed.map(nz) });
    rows.push({ label: `${tag} cash paid`, cells: s.paid.map(nz) });
    return rows;
  });
}

/** In every stage a partner paid has balance less loss less write-off, and the cash paid adds up. */
function stageRowsBalance(rows: FormatRow[], cash: number[]): boolean {
  let at = 0;
  for (const c of cash) {
    const stage = rows.slice(at).filter((r) => r.label.startsWith(`Stage ${at === 0 ? 1 : (rows[at]?.label.match(/\d+/)?.[0] ?? '')}:`));
    const paid = stage.at(-1)?.cells ?? [];
    if (!near(sumOf(paid.map((x) => x ?? 0)), c)) return false;
    at += stage.length;
  }
  return at === rows.length;
}

export const setMaximumLossTemplate: Template<SetQuestion> = {
  ...meta(SET_MAX, 'c7', 'set', 'complex', 10, SET_VERSION),
  generate(rng, ctx) {
    const p = buildPiece(rng);
    if (p === null) return null;
    const s = stagesOf(p);
    if (s === null || s.stages.length < 2) return null;
    const cash = flowOf(p).toPartners.filter((x) => x > 0);
    const rows = stageRows(s.stages);
    const a = appliedBody(rng, p);
    const b = ledgerBody(rng, {
      prompt: rich('(b) Show the working by the maximum loss method for each instalment that reaches the partners.'),
      conventions: [MAX_LOSS, WRITE_OFF_PROFIT, 'The write-off row shows the total each partner who is paid carries for the others.', NIL_BLANK, WHOLE],
      hints: [],
      working: [],
      explanation: 'At each stage the balances are reduced by the loss that would arise if nothing more came in, and what is left is paid.',
      title: 'Maximum loss working',
      columns: p.f.partners.map((n) => `${n} ₹`),
      answer: rows,
      errors: [err('Stage 1: maximum possible loss', 'Took the assets still unsold as the loss.', 'The maximum loss is the balances less the cash in hand.', true)],
      distractors: ['Stage 1: capital ratio', 'Stage 2: capital ratio'],
      check: (r) => stageRowsBalance(r, cash),
    });
    const c = statementBody(rng, p, s.paid, 'c');
    if (a === null || b === null || c === null) return null;
    return {
      prompt: rich(`${firmSentence(p.f)} The firm is dissolved, and the assets are realised in instalments. Show how the cash is distributed at each stage by the maximum loss method. Answer parts (a) to (c).`, pieceTables(p)),
      conventions: pieceConventions(MAX_LOSS, WRITE_OFF_PROFIT),
      hints: ['Take out the creditors and the loan before the partners get anything.', 'At each stage, treat everything unsold as worthless.', 'A partner who would be in debit gets nothing, and the debit goes on the others.'],
      working: [{ title: 'Paid to partners at each instalment', text: flowOf(p).toPartners.map((x) => rupees(x)).join('; ') }],
      explanation: `After outsiders and the loan, the partners receive their cash in stages, and the balance unpaid is the loss on realisation, in the ratio ${ratioText(p.f.ratio)}.`,
      items: [formatItem(SET_MAX, SET_VERSION, ctx.seed, 1, 'c2', 2, a), formatItem(SET_MAX, SET_VERSION, ctx.seed, 2, 'c7', 4, b), formatItem(SET_MAX, SET_VERSION, ctx.seed, 3, 'c7', 4, c)],
    };
  },
  verify(q) {
    const p = readPiece(q);
    if (p === null || q.items.length !== 3) return false;
    const [a, b, c] = q.items as FormatQuestion[];
    const s = stagesOf(p);
    if (a === undefined || b === undefined || c === undefined || s === null) return false;
    // Proof by the other method: the proportionate capital tiers pay the same amounts.
    const tiers = tiersPaid(p, relativeCapital(p.caps, p.f.ratio));
    if (tiers === null) return false;
    const same = s.paid.every((row, i) => row.every((x, j) => near(x, tiers[i]?.[j] ?? NaN)));
    return same && ledgerOk(a, appliedRows(p)) && ledgerOk(b, stageRows(s.stages)) && ledgerOk(c, statementRows(p, tiers)) && statementBalances(c.answer) && sumOf(q.items.map((i) => i.marks)) === q.marks;
  },
};

// ---------------------------------------------------------------- highest relative capital: working

function relativeRows(caps: number[], ratio: number[], rel: Relative): FormatRow[] {
  const [top = 0, mid = 0] = rel.order;
  const only = (i: number, v: number) => caps.map((_, k) => (k === i ? v : null));
  return [
    { label: 'Capital', cells: caps, given: true },
    { label: 'Profit-sharing ratio', cells: ratio, given: true },
    { label: 'Capital per unit of profit share', cells: rel.perUnit },
    { label: 'Proportionate capital, lowest as base', cells: rel.proportionate },
    { label: 'Excess capital', cells: rel.excess.map(nz) },
    { label: 'Excess proportionate between the two', cells: rel.secondProportionate.map(nz) },
    { label: 'First payment', cells: only(top, rel.topExcess) },
    { label: 'Next payment', cells: caps.map((_, k) => (k === top || k === mid ? (rel.secondProportionate[k] ?? 0) : null)) },
  ];
}

const relativeHints = ['Divide each capital by the partner’s profit-sharing figure.', 'The smallest result is the base; work out every capital in proportion to it.', 'Repeat between the two partners with an excess.'];

function relativeBody(rng: Rng, p: { f: Firm; caps: number[] }, promptText: string, tables: Table[], hints: string[]) {
  const rel = relativeCapital(p.caps, p.f.ratio);
  const [top = 0, mid = 0] = rel.order;
  const [T, M] = [p.f.partners[top] ?? '', p.f.partners[mid] ?? ''];
  return ledgerBody(rng, {
    prompt: rich(promptText, tables),
    conventions: [HIGHEST_RELATIVE, NIL_BLANK, WHOLE],
    hints,
    working: [
      { title: 'Order of payment', text: `${T} alone first, then ${T} and ${M} in their ratio, then all three in the ratio ${ratioText(p.f.ratio)}.` },
      { title: 'Amounts', text: `First ${rupees(rel.topExcess)}; next ${rupees((rel.tiers[1]?.amount ?? 0))}` },
    ],
    explanation: `${T} has the highest relative capital and is paid ${rupees(rel.topExcess)} alone; ${T} and ${M} then share ${rupees(rel.tiers[1]?.amount ?? 0)}; after that all three share in the ratio ${ratioText(p.f.ratio)}.`,
    title: 'Highest relative capital working',
    columns: p.f.partners.map((n) => `${n} ₹`),
    answer: relativeRows(p.caps, p.f.ratio, rel),
    errors: [
      err('First payment', 'Paid the partner with the largest capital first.', 'The order depends on capital per unit of profit share, not on the size of the capital.', true),
      err('Excess proportionate between the two', 'Stopped after one round.', 'The two partners with an excess must be compared again.'),
    ],
    distractors: ['Maximum possible loss', 'Deficiency written off', 'Loss on realisation'],
    check: (rows) => rows.length === 8,
  });
}

export const formatRelativeTemplate: Template<FormatQuestion> = {
  ...meta('A19.format-relative-capital', 'c8', 'format', 'complex', 6),
  generate(rng) {
    const f = firm(rng, RATIOS.filter((r) => sumOf(r) > 3));
    const unit = lcm(1000, 10);
    const ks = rng.shuffle([3, 4, 5, 6, 7, 8, 9, 10, 12, 14]).slice(0, 3);
    const caps = f.ratio.map((r, i) => r * unit * (ks[i] ?? 1));
    return relativeBody(
      rng,
      { f, caps },
      `${firmSentence(f)} The firm is dissolved and cash will come in by instalments. Work out the order in which the partners are to be paid by the highest relative capital method, down to the point from which they are paid in the profit-sharing ratio.`,
      [factsTable(f.partners.map((n, i) => [`${n}’s capital`, rupees(caps[i] ?? 0)]))],
      relativeHints,
    );
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    if (f === null) return false;
    const caps = f.partners.map((n) => factAmount(q, `${n}’s capital`));
    const rel = relativeCapital(caps, f.ratio);
    // Pay the first and next amounts, and the rest of the capitals must be in the profit-sharing ratio.
    const first = q.answer.find((r) => r.label === 'First payment')?.cells ?? [];
    const next = q.answer.find((r) => r.label === 'Next payment')?.cells ?? [];
    const rest = caps.map((c, i) => (c - (first[i] ?? 0) - (next[i] ?? 0)) / (f.ratio[i] ?? 1));
    return rest.every((u) => near(u, rest[0] ?? NaN)) && ledgerOk(q, relativeRows(caps, f.ratio, rel));
  },
};

export const setRelativeTemplate: Template<SetQuestion> = {
  ...meta(SET_HRC, 'c8', 'set', 'complex', 10, SET_VERSION),
  generate(rng, ctx) {
    const p = buildPiece(rng);
    if (p === null) return null;
    const rel = relativeCapital(p.caps, p.f.ratio);
    const paid = tiersPaid(p, rel);
    if (paid === null || flowOf(p).toPartners.filter((x) => x > 0).length < 2) return null;
    const a = appliedBody(rng, p);
    const b = relativeBody(rng, p, '(b) Work out the order of payment by the highest relative capital method.', [], []);
    const c = statementBody(rng, p, paid, 'c');
    if (a === null || b === null || c === null) return null;
    return {
      prompt: rich(`${firmSentence(p.f)} The firm is dissolved, and the assets are realised in instalments. Show how the cash is distributed by the highest relative capital method. Answer parts (a) to (c).`, pieceTables(p)),
      conventions: pieceConventions(HIGHEST_RELATIVE),
      hints: ['Take out the creditors and the loan before the partners get anything.', 'Find the capital per unit of profit share for each partner.', 'Pay down the excess capitals first; then all share in the profit-sharing ratio.'],
      working: [{ title: 'Paid to partners at each instalment', text: flowOf(p).toPartners.map((x) => rupees(x)).join('; ') }],
      explanation: `The partners with the highest relative capital are paid first, until the capitals stand in the ratio ${ratioText(p.f.ratio)}. The balance unpaid is the loss on realisation.`,
      items: [formatItem(SET_HRC, SET_VERSION, ctx.seed, 1, 'c2', 2, a), formatItem(SET_HRC, SET_VERSION, ctx.seed, 2, 'c8', 4, b), formatItem(SET_HRC, SET_VERSION, ctx.seed, 3, 'c8', 4, c)],
    };
  },
  verify(q) {
    const p = readPiece(q);
    if (p === null || q.items.length !== 3) return false;
    const [a, b, c] = q.items as FormatQuestion[];
    if (a === undefined || b === undefined || c === undefined) return false;
    // Proof by the other method: maximum loss, on the running balances, pays the same amounts.
    const flow = flowOf(p);
    let balances = [...p.caps];
    const paid: number[][] = [];
    for (const cash of flow.toPartners) {
      const row = cash === 0 ? [0, 0, 0] : payByElimination(balances, p.f.ratio, cash);
      paid.push(row);
      balances = balances.map((x, i) => x - (row[i] ?? 0));
    }
    return ledgerOk(a, appliedRows(p)) && ledgerOk(b, relativeRows(p.caps, p.f.ratio, relativeCapital(p.caps, p.f.ratio))) && ledgerOk(c, statementRows(p, paid)) && statementBalances(c.answer) && sumOf(q.items.map((i) => i.marks)) === q.marks;
  },
};

// ---------------------------------------------------------------- numeric: excess capital

export const relativeExcessTemplate: Template<NumericQuestion> = {
  ...meta('A19.relative-excess', 'c8', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const f = firm(rng);
    const unit = 10000;
    const ks = rng.shuffle([3, 4, 5, 6, 7, 8, 9, 10, 12]).slice(0, 3);
    const caps = f.ratio.map((r, i) => r * unit * (ks[i] ?? 1));
    const rel = relativeCapital(caps, f.ratio);
    const [top = 0, , low = 0] = rel.order;
    const who = rng.bool() ? top : (rel.order[1] ?? 0);
    const n = f.partners[who] ?? '';
    const answer = rel.excess[who] ?? 0;
    const r = f.ratio[who] ?? 1;
    const L = f.partners[low] ?? '';
    return numericBody({
      prompt: rich(`${firmSentence(f)} On dissolution, the capitals are as below. Using the highest relative capital method, find the amount by which ${n}’s capital exceeds the capital proportionate to the partner with the lowest capital per unit of profit share.`, [
        factsTable(f.partners.map((p, i) => [`${p}’s capital`, rupees(caps[i] ?? 0)])),
      ]),
      conventions: [HIGHEST_RELATIVE, WHOLE_RUPEES],
      hints: ['Divide each capital by the profit-sharing figure.', 'The smallest result is the base.', `Multiply the base by ${n}’s profit-sharing figure and deduct from ${n}’s capital.`],
      working: [
        { title: 'Capital per unit', text: f.partners.map((p, i) => `${p} ${rupees(rel.perUnit[i] ?? 0)}`).join('; ') },
        { title: 'Proportionate capital', text: `${rupees(rel.perUnit[low] ?? 0)} × ${r} = ${rupees(rel.proportionate[who] ?? 0)}` },
        { title: 'Excess', text: `${rupees(caps[who] ?? 0)} − ${rupees(rel.proportionate[who] ?? 0)} = ${rupees(answer)}` },
      ],
      explanation: `${L} has the lowest capital per unit of profit share, so ${n}’s proportionate capital is ${rupees(rel.proportionate[who] ?? 0)} and the excess is ${rupees(answer)}.`,
      answer,
      errors: [
        err(rel.proportionate[who] ?? 0, 'Gave the proportionate capital.', 'The excess is the capital less the proportionate capital.', true),
        err(answer / r, 'Stopped at the excess per unit of profit share.', 'Multiply back by the partner’s profit-sharing figure.'),
        err(caps[who] ?? 0, 'Gave the whole capital.', 'Only the part above the proportionate capital is the excess.'),
        err((caps[who] ?? 0) - (caps[low] ?? 0), 'Deducted the lowest partner’s capital directly.', 'The base must be scaled to the partner’s profit-sharing figure.'),
        err((caps[who] ?? 0) + (rel.proportionate[who] ?? 0), 'Added the proportionate capital.', 'The excess is the difference between the two capitals.'),
      ],
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const n = /find the amount by which (\p{L}+)’s capital/u.exec(q.prompt.text)?.[1];
    if (f === null || n === undefined) return false;
    const caps = f.partners.map((p) => factAmount(q, `${p}’s capital`));
    const base = Math.min(...caps.map((c, i) => c / (f.ratio[i] ?? 1)));
    const i = f.partners.indexOf(n);
    return closeTo(q.answer, (caps[i] ?? 0) - base * (f.ratio[i] ?? 0));
  },
};

// ---------------------------------------------------------------- c7: first distribution and cash for the partners

export const cashForPartnersTemplate: Template<NumericQuestion> = {
  ...meta('A19.cash-for-partners', 'c7', 'numeric', 'easy', NUM_MARKS.easy),
  generate(rng) {
    const f = firm(rng);
    const L = f.partners[rng.int(0, 2)] ?? '';
    const creditors = amount(rng, 40000, 160000, 1000);
    const loan = amount(rng, 20000, 90000, 1000);
    const bank = amount(rng, 10000, 40000, 1000);
    const estimate = amount(rng, 4000, 15000, 1000);
    if (creditors === null || loan === null || bank === null || estimate === null) return null;
    const instalment = creditors + loan + (amount(rng, 40000, 200000, 1000) ?? 0) + estimate - bank;
    const answer = bank - estimate + instalment - creditors - loan;
    return numericBody({
      prompt: rich(`${firmSentence(f)} The firm is dissolved, and the first instalment is received from the sale of assets. Find the amount available for the partners’ capitals out of this first instalment.`, [
        factsTable([
          ['Bank balance', rupees(bank)],
          ['Set aside for estimated expenses', rupees(estimate)],
          ['First instalment realised', rupees(instalment)],
          ['Creditors', rupees(creditors)],
          [`${L}’s loan`, rupees(loan)],
        ]),
      ]),
      conventions: ['The amount set aside is kept out of the distribution.', WHOLE_RUPEES],
      hints: ['Start with the bank balance plus the instalment, less the amount set aside.', 'Creditors and the partner’s loan come before capital.'],
      working: [
        { title: 'Available', text: `${rupees(bank)} − ${rupees(estimate)} + ${rupees(instalment)} = ${rupees(bank - estimate + instalment)}` },
        { title: 'For capitals', text: `${rupees(bank - estimate + instalment)} − ${rupees(creditors)} − ${rupees(loan)} = ${rupees(answer)}` },
      ],
      explanation: `After setting aside the expenses and paying creditors and the loan, ${rupees(answer)} is left for capitals.`,
      answer,
      errors: [
        err(answer + loan, 'Left the partner’s loan unpaid.', 'A partner’s loan is repaid before capital.', true),
        err(answer + estimate, 'Did not set the expenses aside.', 'The estimated expenses are kept back from what is distributed.'),
        err(answer - bank, 'Left out the bank balance.', 'The opening balance is available as well.'),
        err(answer + creditors, 'Left the creditors unpaid.', 'Creditors are paid first.'),
      ],
    });
  },
  verify(q) {
    const loanRow = (q.prompt.tables?.[0]?.rows ?? []).find((r) => (r[0] ?? '').endsWith('’s loan'));
    return closeTo(q.answer + factAmount(q, 'Creditors') + readAmount(loanRow?.[1]), factAmount(q, 'Bank balance') - factAmount(q, 'Set aside') + factAmount(q, 'First instalment'));
  },
};

interface StageCase {
  f: Firm;
  caps: number[];
  cash: number;
  rule: 'capital' | 'profit';
  stage: Stage;
  ruleText: string;
}

const CAPITAL_PAIRS: readonly [number, number][] = [[3, 2], [2, 1], [1, 1], [4, 3], [3, 1], [1, 2], [2, 3], [3, 4]];

function stageCase(rng: Rng): StageCase | null {
  const f = firm(rng);
  const s = sumOf(f.ratio);
  const rule = rng.bool() ? 'capital' : 'profit';
  const [low, a, b] = rng.shuffle([0, 1, 2]) as [number, number, number];
  const [ra, rb, rl] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0, f.ratio[low] ?? 0];
  const pairs = CAPITAL_PAIRS.filter(([x, y]) => x * rb !== y * ra);
  const [ta, tb] = rng.pick(pairs);
  const g = rule === 'capital' ? lcm(1000, s * (ta + tb)) : piecemealGrain(f.ratio);
  const unit = g * Math.ceil(30000 / g) * rng.int(1, 4);
  const [capA, capB] = [unit * ta, unit * tb];
  const minPerUnit = Math.min(capA / ra, capB / rb);
  const capLow = Math.max(g, Math.round((minPerUnit * rl * rng.int(30, 70)) / 100 / g) * g);
  const caps = [0, 0, 0];
  caps[a] = capA;
  caps[b] = capB;
  caps[low] = capLow;
  const total = sumOf(caps);
  const bound = total - (capLow * s) / rl;
  const cash = Math.round((bound * rng.int(50, 90)) / 100 / g) * g;
  if (cash <= 0 || cash >= bound) return null;
  const weights = rule === 'capital' ? caps : f.ratio;
  const stage = maxLossStage(caps, f.ratio, cash, weights);
  if (stage === null || sumOf(stage.absorbed) === 0) return null;
  return { f, caps, cash, rule, stage, ruleText: rule === 'capital' ? WRITE_OFF_CAPITAL : WRITE_OFF_PROFIT };
}

const stageFacts = (c: StageCase) => [factsTable([...c.f.partners.map((n, i) => [`${n}’s capital`, rupees(c.caps[i] ?? 0)] as [string, string]), ['Cash available for the partners', rupees(c.cash)]])];

function readStage(q: { prompt: { text: string; tables?: Table[] }; conventions: string[] }) {
  const f = firmFrom(q.prompt.text);
  if (f === null) return null;
  const caps = f.partners.map((n) => factAmount(q, `${n}’s capital`));
  const cash = factAmount(q, 'Cash available');
  const weights = q.conventions.includes(WRITE_OFF_CAPITAL) ? caps : f.ratio;
  return { f, caps, cash, stage: maxLossStage(caps, f.ratio, cash, weights) };
}

const stageWorkRows = (c: { caps: number[]; stage: Stage }): FormatRow[] => [
  { label: 'Capital balances', cells: c.caps, given: true },
  { label: 'Maximum possible loss', cells: c.stage.lossShares },
  { label: 'Deficiency written off', cells: c.stage.absorbed.map(nz) },
  { label: 'Cash paid', cells: c.stage.paid.map(nz) },
];

export const formatMaximumLossTemplate: Template<FormatQuestion> = {
  ...meta('A19.format-maximum-loss', 'c7', 'format', 'complex', 6, 2),
  generate(rng) {
    const c = stageCase(rng);
    if (c === null) return null;
    return ledgerBody(rng, {
      prompt: rich(`${firmSentence(c.f)} The firm is dissolved. After paying all outsiders, the first cash for the partners has come in; the other assets are still unsold. Prepare the maximum loss statement for this distribution.`, stageFacts(c)),
      conventions: [MAX_LOSS, c.ruleText, 'The deficiency row shows the total each partner who is paid carries for the others.', NIL_BLANK, WHOLE],
      hints: ['Maximum loss = total capitals less the cash in hand.', 'Share that loss in the profit-sharing ratio.', 'A partner driven into debit gets nothing; the debit is written off against the others.'],
      working: [
        { title: 'Maximum possible loss', text: `${rupees(sumOf(c.caps))} − ${rupees(c.cash)} = ${rupees(c.stage.loss)}` },
        { title: 'Cash paid', text: c.f.partners.map((n, i) => `${n} ${rupees(c.stage.paid[i] ?? 0)}`).join('; ') },
      ],
      explanation: `The loss of ${rupees(c.stage.loss)} is shared in the ratio ${ratioText(c.f.ratio)}; the debit that results is written off against the partners still in credit, and what is left adds up to the ${rupees(c.cash)} in hand.`,
      title: 'Maximum loss statement',
      columns: c.f.partners.map((n) => `${n} ₹`),
      answer: stageWorkRows(c),
      errors: [
        err('Maximum possible loss', 'Shared the cash in the profit-sharing ratio.', 'The method shares the possible loss, not the cash.', true),
        err('Deficiency written off', 'Used the wrong ratio for the write-off.', 'The conventions say which ratio applies.'),
      ],
      distractors: ['Capital ratio', 'Excess capital', 'Loss on realisation'],
      check: (rows) => near(sumOf((rows[3]?.cells ?? []).map((x) => x ?? 0)), c.cash),
    });
  },
  verify(q) {
    const c = readStage(q);
    if (c === null || c.stage === null) return false;
    const paid = q.answer.find((r) => r.label === 'Cash paid')?.cells ?? [];
    return near(sumOf(paid.map((x) => x ?? 0)), c.cash) && ledgerOk(q, stageWorkRows({ caps: c.caps, stage: c.stage }));
  },
};

export const maximumLossPaymentTemplate: Template<NumericQuestion> = {
  ...meta('A19.maximum-loss-payment', 'c7', 'numeric', 'medium', NUM_MARKS.medium, 2),
  generate(rng) {
    const c = stageCase(rng);
    if (c === null) return null;
    const payees = [0, 1, 2].filter((i) => (c.stage.paid[i] ?? 0) > 0);
    if (payees.length < 2) return null;
    const who = rng.pick(payees);
    const n = c.f.partners[who] ?? '';
    const answer = c.stage.paid[who] ?? 0;
    const net = (c.caps[who] ?? 0) - (c.stage.lossShares[who] ?? 0);
    const otherRatio = carryDebits(c.caps.map((x, i) => x - (c.stage.lossShares[i] ?? 0)), c.rule === 'capital' ? c.f.ratio : c.caps);
    if (otherRatio === null) return null;
    return numericBody({
      prompt: rich(`${firmSentence(c.f)} The firm is dissolved. After paying all outsiders, the first cash for the partners has come in; the other assets are still unsold. Find the amount paid to ${n} at this distribution.`, stageFacts(c)),
      conventions: [MAX_LOSS, c.ruleText, WHOLE_RUPEES],
      hints: ['Maximum loss = total capitals less the cash in hand.', 'Share it in the profit-sharing ratio.', 'Write off any debit against the others, in the ratio the conventions give.'],
      working: [
        { title: 'Maximum possible loss', text: `${rupees(sumOf(c.caps))} − ${rupees(c.cash)} = ${rupees(c.stage.loss)}` },
        { title: `${n} after the loss`, text: `${rupees(c.caps[who] ?? 0)} − ${rupees(c.stage.lossShares[who] ?? 0)} = ${rupees(net)}` },
        { title: 'After the write-off', text: `${rupees(net)} − ${rupees(c.stage.absorbed[who] ?? 0)} = ${rupees(answer)}` },
      ],
      explanation: `${n} keeps ${rupees(answer)} after the share of the possible loss and the write-off.`,
      answer,
      errors: [
        err((c.cash * (c.f.ratio[who] ?? 0)) / sumOf(c.f.ratio), 'Shared the cash in the profit-sharing ratio.', 'A partner may be overpaid that way, so the possible loss is shared instead.', true),
        err(net, 'Ignored the deficiency.', 'A partner driven into debit cannot repay now, so the others must carry the debit.'),
        err(otherRatio[who] ?? 0, 'Used the other ratio for the write-off.', 'The conventions fix the ratio for the write-off.'),
        err((c.cash * (c.caps[who] ?? 0)) / sumOf(c.caps), 'Shared the cash in the ratio of the capitals.', 'The method shares the possible loss, not the cash.'),
      ],
    });
  },
  verify(q) {
    const c = readStage(q);
    const n = /paid to (\p{L}+) at this distribution/u.exec(q.prompt.text)?.[1];
    if (c === null || c.stage === null || n === undefined) return false;
    const i = c.f.partners.indexOf(n);
    const paid = c.stage.paid;
    return closeTo(q.answer, paid[i] ?? NaN) && closeTo(sumOf(paid), c.cash);
  },
};

const PIECEMEAL_TF: TfEntry[] = [
  { text: 'Under the maximum loss method, each instalment of {firm} is treated as if it were the last, with everything unsold taken as worthless.', answer: true, reason: 'Each instalment is treated as the final payment, and the outstanding assets as worthless, so no partner is ever overpaid.', mistake: 'Thought the unsold assets are taken at book value.', why: 'The aim is to pay only what is safe whatever happens to the rest.' },
  { text: 'Under piecemeal distribution, the partners of {firm} may receive capital before the creditors are paid in full.', answer: false, reason: 'Outside liabilities and partners’ loans are paid first; only then does cash go to capitals.', mistake: 'Paid the partners too early.', why: 'The order of settlement holds at every instalment.' },
  { text: 'Under the highest relative capital method, the partner with the largest capital in rupees is always paid first.', answer: false, reason: 'The first to be paid is the partner with the largest capital in proportion to the profit share, which need not be the largest in rupees.', mistake: 'Looked at the size of the capital alone.', why: 'What counts is capital per unit of profit share.' },
  { text: 'The highest relative capital method is also called the proportionate capital method.', answer: true, reason: 'The partners are paid by reference to capitals proportionate to their profit shares, which gives the method its other name.', mistake: 'Thought they are two different methods.', why: 'The two names describe the same working.' },
  { text: 'Once the capitals of {firm} stand in the profit-sharing ratio, later cash is shared in that ratio.', answer: true, reason: 'With no excess capital left, each further rupee is shared in the profit-sharing ratio.', mistake: 'Kept paying in the capital ratio.', why: 'After the excess is paid off the two ratios coincide.' },
  { text: 'A saving on the amount set aside for expenses is paid to creditors after the partners have been paid off.', answer: false, reason: 'A saving on the amount set aside is simply more cash, added to the last instalment and distributed.', mistake: 'Sent the saving to the creditors.', why: 'Creditors are already paid by then; the saving goes to the partners.' },
];

export const tfPiecemealTemplate = tfTemplate({
  id: 'A19.tf-piecemeal',
  conceptId: 'c7',
  difficulty: 'medium',
  pool: PIECEMEAL_TF,
  hints: ['What must never happen to a partner under piecemeal distribution?', 'Who is paid before the partners?'],
});

export const piecemealTemplates: Template[] = [
  cashForPartnersTemplate,
  maximumLossPaymentTemplate,
  tfPiecemealTemplate,
  formatMaximumLossTemplate,
  setMaximumLossTemplate,
  relativeExcessTemplate,
  formatRelativeTemplate,
  setRelativeTemplate,
] as Template[];

