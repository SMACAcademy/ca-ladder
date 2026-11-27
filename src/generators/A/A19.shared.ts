/**
 * Shared pieces for the A19 dissolution templates: firms and partners, A19's own convention sentences, the
 * format and true/false bodies, the facts table that `verify` reads back, and the two piecemeal methods
 * (maximum loss and highest relative capital). Whole-rupee numeric and entry bodies come from
 * `src/generators/shared/accountsBody.ts`, and ratio arithmetic from `src/engine/accounting/partnership.ts`.
 */
import type { CommonError, FormatQuestion, FormatRow, QuestionKind, Table, TfQuestion } from '@/content/types';
import { isWhole } from '@/engine/math/money';
import { lcm, splitWhole } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import type { Body } from '../shared/accountsBody';
import { err, near, sumOf } from '../shared/accountsBody';
import { andList, ratioText, readAmount, rupees } from './partnership.shared';

export const TOPIC = 'A19';

// ---------------------------------------------------------------- conventions

export const BY_BANK = 'All receipts and payments pass through the bank account.';
export const PL_RATIO = 'Profit or loss on realisation is shared in the profit-sharing ratio.';
export const SIGNED_RESULT = 'Enter a profit as a positive amount and a loss as a negative amount.';
export const GARNER = 'The rule in Garner vs. Murray applies: the solvent partners bear an insolvent partner’s deficiency in the ratio of their capitals.';
export const FIXED_CAPITALS = 'Capitals are fixed, so the deficiency is shared in the ratio of the fixed capitals.';
export const FLUCTUATING = 'Capitals are fluctuating, so the capital ratio is taken after reserves and drawings but before the profit or loss on realisation.';
export const BRING_LOSS = 'Each solvent partner brings in cash for that partner’s share of the realisation loss.';
export const NO_FURTHER = 'The insolvent partner’s estate pays nothing more than the amount stated.';
export const WRITE_OFF_CAPITAL = 'A partner’s deficiency at a distribution is written off against the other partners in the ratio of their capitals.';
export const WRITE_OFF_PROFIT = 'A partner’s deficiency at a distribution is written off against the other partners in their profit-sharing ratio.';
export const MAX_LOSS = 'Cash is distributed by the maximum loss method: each time, the unrealised assets are treated as worthless.';
export const HIGHEST_RELATIVE = 'Cash is distributed by the highest relative capital (proportionate capital) method.';
export const NIL_BLANK = 'Leave blank any cell that is nil.';
export const EXPENSES_SET_ASIDE = 'The estimated expenses are set aside from the opening bank balance, and any saving is added to the last instalment.';

// ---------------------------------------------------------------- firms and partners

const FIRMS = [
  'Tapti Traders', 'Cauvery Fabrics', 'Aravalli Stores', 'Sunderban Fisheries', 'Palghat Rice Mills', 'Chilika Exports',
  'Satpura Timbers', 'Mahanadi Agencies', 'Nandi Motors', 'Shivalik Furnishings', 'Periyar Spices', 'Kutch Salt Works',
] as const;

/** Partner names: none is part of another, so a name can be found in a prompt by plain search. */
const NAMES = [
  'Aditi', 'Basant', 'Charan', 'Divya', 'Ehsan', 'Falguni', 'Girish', 'Hemant', 'Indira', 'Jayant',
  'Komal', 'Manav', 'Nandini', 'Omkar', 'Prerna', 'Qasim', 'Ritika', 'Sameer', 'Tanuja', 'Vikram',
] as const;

/** Ratios that keep shares and write-offs to whole rupees at believable amounts. */
export const RATIOS: readonly [number, number, number][] = [
  [3, 2, 1], [2, 2, 1], [5, 3, 2], [2, 1, 1], [1, 1, 1], [3, 1, 1],
];

export interface Firm {
  name: string;
  partners: [string, string, string];
  ratio: [number, number, number];
  /** Calendar year in which the financial year of the question starts (1 April). */
  startYear: number;
}

export function firm(rng: Rng, ratios: readonly [number, number, number][] = RATIOS): Firm {
  const ratio = rng.pick(ratios);
  const partners = rng.shuffle(NAMES).slice(0, 3) as [string, string, string];
  return { name: rng.pick(FIRMS), partners, ratio: [...ratio] as [number, number, number], startYear: rng.int(2021, 2025) };
}

/** Four partners, for the case of a solvent partner with a debit balance. */
export function firm4(rng: Rng): { name: string; partners: string[]; ratio: number[]; startYear: number } {
  const ratio = rng.pick([[4, 3, 2, 1], [3, 3, 2, 2], [5, 2, 2, 1], [2, 2, 1, 1]]);
  return { name: rng.pick(FIRMS), partners: rng.shuffle(NAMES).slice(0, 4), ratio, startYear: rng.int(2021, 2025) };
}

export const ratioSum = (f: { ratio: readonly number[] }) => sumOf(f.ratio);

/** Opening sentence that names the firm, its partners and their ratio. */
export const firmSentence = (f: { name: string; partners: readonly string[]; ratio: readonly number[] }) =>
  `${andList(f.partners)} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}.`;

/** The partners and ratio from the opening sentence of a prompt. */
export function firmFrom(text: string): { partners: string[]; ratio: number[] } | null {
  const m = /^(.+?) are partners in .+?, sharing profits in the ratio (\d+(?::\d+)+)\./m.exec(text);
  if (!m) return null;
  const partners = (m[1] ?? '').split(/, | and /);
  const ratio = (m[2] ?? '').split(':').map(Number);
  return partners.length === ratio.length ? { partners, ratio } : null;
}

/** Share of `amount` for partner `i`, as an exact number (may be fractional). */
export const partOf = (amount: number, ratio: readonly number[], i: number) => (amount * (ratio[i] ?? 0)) / sumOf(ratio);

/** A multiple of `grain` from `min` to `max`, or null when none fits. */
export function amount(rng: Rng, min: number, max: number, grain: number): number | null {
  const lo = Math.ceil(min / grain);
  const hi = Math.floor(max / grain);
  return lo > hi ? null : grain * rng.int(lo, hi);
}

/** `-₹ 4,000` or `₹ 4,000`. */
export const signedRupees = (n: number) => (n < 0 ? `-${rupees(-n)}` : rupees(n));

// ---------------------------------------------------------------- accounts

export const capAc = (name: string) => `${name}’s Capital A/c`;
export const loanAc = (name: string) => `${name}’s Loan A/c`;

// ---------------------------------------------------------------- the facts table

/** A two-column table of labelled facts, read back by `fact` in `verify`. */
export const factsTable = (rows: [string, string][], caption?: string): Table =>
  caption === undefined ? { head: ['Item', 'Detail'], rows } : { caption, head: ['Item', 'Detail'], rows };

type WithPrompt = { prompt: { text: string; tables?: Table[] } };

/** The detail cell of the first fact row whose label starts with `label` (any table). */
export function fact(q: WithPrompt, label: string): string | undefined {
  for (const t of q.prompt.tables ?? []) {
    const row = t.rows.find((r) => (r[0] ?? '').startsWith(label));
    if (row) return row[1];
  }
  return undefined;
}

export const factAmount = (q: WithPrompt, label: string) => readAmount(fact(q, label));

// ---------------------------------------------------------------- formats

export const drRow = (label: string, n: number): FormatRow => ({ label, cells: [n, null] });
export const crRow = (label: string, n: number): FormatRow => ({ label, cells: [null, n] });
export const totalRow = (cells: (number | null)[]): FormatRow => ({ label: 'Total', cells, subtotal: true });
export const given = (row: FormatRow): FormatRow => ({ ...row, given: true });
export const DR_CR = ['Dr ₹', 'Cr ₹'];

/** A two-column account balances: each side adds up to the total row, and the two totals agree. */
export function twoSidedBalances(rows: FormatRow[]): boolean {
  const body = rows.filter((r) => !r.subtotal);
  const total = rows.at(-1);
  if (total?.subtotal !== true || rows.filter((r) => r.subtotal).length !== 1) return false;
  const left = sumOf(body.map((r) => r.cells[0] ?? 0));
  const right = sumOf(body.map((r) => r.cells[1] ?? 0));
  return near(left, right) && near(total.cells[0] ?? NaN, left) && near(total.cells[1] ?? NaN, right);
}

/** Columnar capital accounts balance: in each column the To rows and the By rows both reach the total. */
export function columnarBalances(rows: FormatRow[], columns: number): boolean {
  const total = rows.find((r) => r.subtotal);
  if (total === undefined || total.cells.length !== columns) return false;
  for (let c = 0; c < columns; c++) {
    let [dr, cr] = [0, 0];
    for (const row of rows) {
      if (row.subtotal) continue;
      if (row.label.startsWith('To ')) dr += row.cells[c] ?? 0;
      else if (row.label.startsWith('By ')) cr += row.cells[c] ?? 0;
      else return false;
    }
    if (!near(dr, total.cells[c] ?? NaN) || !near(cr, total.cells[c] ?? NaN)) return false;
  }
  return true;
}

/** Other spellings a learner may type for a row label. */
export function altsFor(labels: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const label of new Set(labels)) {
    const alts = [label.replace(/Realisation/g, 'Realization'), label.replace(/A\/c/g, 'Account'), label.replace(/’/g, "'")].filter((a) => a !== label);
    if (alts.length > 0) out[label] = [...new Set(alts)];
  }
  return out;
}

export type FormatBody = Body<FormatQuestion>;

/** A format body: whole, non-negative cells that pass `check`; labels are the scored ones plus distractors. */
export function ledgerBody(
  rng: Rng,
  p: Omit<FormatBody, 'labels' | 'alternatives'> & { distractors: string[]; check: (rows: FormatRow[]) => boolean },
): FormatBody | null {
  if (p.answer.some((r) => r.cells.some((c) => c !== null && (!isWhole(c) || c < 0)))) return null;
  const answer = p.answer.map((r) => ({ ...r, cells: r.cells.map((c) => (c === null ? null : Math.round(c) + 0)) }));
  if (!p.check(answer)) return null;
  const needed = answer.filter((r) => r.given !== true).map((r) => r.label);
  const labels = rng.shuffle([...new Set([...needed, ...p.distractors.filter((d) => !answer.some((r) => r.label === d))])]);
  const { prompt, conventions, hints, working, explanation, title, columns, errors } = p;
  return { prompt, conventions, hints, working, explanation, title, columns, answer, labels, alternatives: altsFor(needed), errors };
}

/** The answer equals the rows rebuilt from the prompt and every scored label is offered. */
export function ledgerOk(q: FormatQuestion, expected: FormatRow[]): boolean {
  return (
    q.answer.length === expected.length &&
    q.answer.every((row, i) => {
      const want = expected[i];
      return (
        want !== undefined &&
        row.label === want.label &&
        row.given === want.given &&
        row.subtotal === want.subtotal &&
        row.cells.length === want.cells.length &&
        row.cells.every((c, j) => (c === null ? (want.cells[j] ?? null) === null : near(c, want.cells[j] ?? NaN)))
      );
    }) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label))
  );
}

/** A format item of a set. */
export function formatItem(setId: string, version: number, seed: number, n: number, conceptId: string, marks: number, body: FormatBody): FormatQuestion {
  return {
    ...body,
    id: `gen:${setId}:${version}:${seed}#${n}`,
    templateId: setId,
    topicId: TOPIC,
    conceptId,
    kind: 'format',
    difficulty: 'complex',
    marks,
    hints: [],
    working: [],
  };
}

export function meta<K extends QuestionKind>(id: string, conceptId: string, kind: K, difficulty: Template['difficulty'], marks: number, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind, difficulty, version, marks } as const;
}

// ---------------------------------------------------------------- true/false

export interface TfEntry {
  /** `{firm}`, `{a}`, `{b}` and `{c}` are filled from the firm. */
  text: string;
  answer: boolean;
  reason: string;
  mistake: string;
  why: string;
}

const fill = (text: string, f: Firm) =>
  text.replaceAll('{firm}', f.name).replaceAll('{a}', f.partners[0]).replaceAll('{b}', f.partners[1]).replaceAll('{c}', f.partners[2]);

/** The entry a printed statement came from: the fixed words of the entry must all be there. */
const matches = (e: TfEntry, prompt: string) => e.text.split(/\{\w+\}/).every((piece) => prompt.includes(piece));

/** A true/false template that draws one statement per seed; `verify` looks the verdict up in the pool. */
export function tfTemplate(p: { id: string; conceptId: string; difficulty: Template['difficulty']; pool: TfEntry[]; hints: string[]; conventions?: string[]; version?: number }): Template<TfQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'tf', p.difficulty, 2, p.version ?? 1),
    generate(rng): Body<TfQuestion> {
      const f = firm(rng);
      const e = rng.pick(p.pool);
      const reason = fill(e.reason, f);
      return {
        prompt: { text: `State whether the statement is true or false, and give a reason.\n\n${fill(e.text, f)}` },
        conventions: p.conventions ?? [],
        hints: p.hints,
        working: [{ title: 'Check the statement', text: reason }],
        explanation: `${e.answer ? 'True' : 'False'}. ${reason}`,
        answer: e.answer,
        reason,
        errors: [err(!e.answer, fill(e.mistake, f), fill(e.why, f), true)],
      };
    },
    verify(q) {
      const hits = p.pool.filter((e) => matches(e, q.prompt.text));
      return hits.length === 1 && hits[0]?.answer === q.answer && q.errors.length === 1 && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

// ---------------------------------------------------------------- piecemeal: amounts that stay whole

/** Grain that keeps every share and write-off whole under the maximum loss and proportionate capital methods. */
export function piecemealGrain(ratio: readonly number[]): number {
  const s = sumOf(ratio);
  const pairs = ratio.map((r) => s - r);
  return lcm(1000, ...pairs.map((p) => s * p));
}

// ---------------------------------------------------------------- piecemeal: maximum loss

export interface Stage {
  /** Maximum possible loss: balances less the cash in hand. */
  loss: number;
  lossShares: number[];
  /** What each partner absorbs of the others' deficiencies. */
  absorbed: number[];
  paid: number[];
}

/** Write each debit off against the partners left in credit, in the ratio of `weights`, until nobody is in debit. */
export function carryDebits(net: readonly number[], weights: readonly number[]): number[] | null {
  const left = [...net];
  // Each pass takes at least one partner out, so three partners need at most two passes.
  for (let pass = 0; pass < 3 && left.some((x) => x < -1e-6); pass++) {
    const inCredit = left.flatMap((x, i) => (x > 1e-6 ? [i] : []));
    if (inCredit.length === 0) return null;
    const total = sumOf(inCredit.map((i) => weights[i] ?? 0));
    const deficit = -sumOf(left.filter((x) => x < 0));
    left.forEach((x, i) => {
      left[i] = inCredit.includes(i) ? x - (deficit * (weights[i] ?? 0)) / total : 0;
    });
  }
  return left;
}

/**
 * One distribution by the maximum loss method. The loss is shared in the profit-sharing ratio; each debit
 * that results is written off against the partners left in credit, in the ratio of `weights`, until nobody
 * is in debit. `absorbed` is what each partner who is paid carries for the others. Null when a figure is not
 * a whole rupee.
 */
export function maxLossStage(balances: readonly number[], ratio: readonly number[], cash: number, weights: readonly number[]): Stage | null {
  const loss = sumOf(balances) - cash;
  if (loss < 0) return null;
  const lossShares = splitWhole(loss, ratio);
  if (lossShares === null) return null;
  const net = balances.map((b, i) => b - (lossShares[i] ?? 0));
  const left = carryDebits(net, weights);
  if (left === null) return null;
  const paid = left.map((x) => Math.round(x));
  if (left.some((x, i) => !near(x, paid[i] ?? NaN))) return null;
  const absorbed = net.map((n, i) => ((paid[i] ?? 0) > 0 ? n - (paid[i] ?? 0) : 0));
  return { loss, lossShares, absorbed, paid };
}

// ---------------------------------------------------------------- piecemeal: highest relative capital

export interface Tier {
  amount: number;
  /** Profit-sharing terms of the partners paid in this tier (zero for the others). */
  terms: number[];
}

export interface Relative {
  /** Capital per unit of profit share. */
  perUnit: number[];
  /** Partner indices, highest relative capital first. */
  order: number[];
  /** Capitals proportionate to the lowest partner's. */
  proportionate: number[];
  /** Excess over the proportionate capital. */
  excess: number[];
  /** Second round, between the two partners with an excess. */
  secondProportionate: number[];
  /** What the highest partner holds above the second. */
  topExcess: number;
  tiers: Tier[];
}

/** The working of the highest relative capital method. Needs three different capitals per unit. */
export function relativeCapital(caps: readonly number[], ratio: readonly number[]): Relative {
  const perUnit = caps.map((c, i) => c / (ratio[i] ?? 1));
  const order = [0, 1, 2].sort((x, y) => (perUnit[y] ?? 0) - (perUnit[x] ?? 0));
  const [top = 0, mid = 0, low = 0] = order;
  const base = perUnit[low] ?? 0;
  const proportionate = ratio.map((r) => r * base);
  const excess = caps.map((c, i) => c - (proportionate[i] ?? 0));
  const midUnit = (excess[mid] ?? 0) / (ratio[mid] ?? 1);
  const secondProportionate = ratio.map((r, i) => (i === low ? 0 : r * midUnit));
  const topExcess = (excess[top] ?? 0) - (secondProportionate[top] ?? 0);
  const twoTerms = ratio.map((r, i) => (i === low ? 0 : r));
  const onlyTop = ratio.map((r, i) => (i === top ? r : 0));
  const tiers: Tier[] = [
    { amount: topExcess, terms: onlyTop },
    { amount: (excess[top] ?? 0) + (excess[mid] ?? 0) - topExcess, terms: twoTerms },
    { amount: Infinity, terms: [...ratio] },
  ];
  return { perUnit, order, proportionate, excess, secondProportionate, topExcess, tiers };
}

/** Pay `cash` down the tiers, after `alreadyPaid` has gone. Null when a part is not a whole rupee. */
export function payTiers(tiers: readonly Tier[], alreadyPaid: number, cash: number): number[] | null {
  const out = [0, 0, 0];
  let [skip, left] = [alreadyPaid, cash];
  for (const t of tiers) {
    const room = t.amount - skip;
    if (room <= 0) {
      skip -= t.amount;
      continue;
    }
    skip = 0;
    const take = Math.min(room, left);
    if (take > 0) {
      const parts = splitWhole(take, t.terms);
      if (parts === null) return null;
      parts.forEach((x, i) => {
        out[i] = (out[i] ?? 0) + x;
      });
    }
    left -= take;
    if (left <= 0) break;
  }
  return out;
}

export { err };
export type { CommonError };
