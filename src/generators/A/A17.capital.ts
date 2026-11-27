/**
 * A17 concepts c6 (adjusting capitals on admission) and c7 (capital accounts and the balance sheet after
 * admission), with the exam-length set. Answers come from the fraction engine; each `verify` reads the
 * printed balance sheet, revaluation table and admission sentences back and rebuilds the figures in
 * floating point before laying out the expected rows.
 */
import type {
  CommonError,
  Difficulty,
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  NumericQuestion,
  SetQuestion,
  Table,
} from '@/content/types';
import { rich, table } from '@/content/rich';
import {
  capitalsInNewRatio,
  frac,
  proportionateCapital,
  splitFloat,
  splitWhole,
  wholeOf,
} from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { WHOLE, WHOLE_RUPEES, andList, near, ratioText, readAmount, rupees, sumOf } from './partnership.shared';
import { balances, revaluationRows } from './A17.revaluation';
import {
  BY_BANK,
  FLUCTUATING,
  NO_GOODWILL_ACCOUNT,
  PREMIUM_ACCOUNT,
  PREMIUM_RETAINED,
  RESERVES_CLEARED,
  REVAL,
  REVAL_HEAD,
  REVALUED_IN_BOOKS,
  SIGNED_CASH,
  alternativesFor,
  balanceSheetTable,
  capitalAc,
  castOf,
  dealSentence,
  effect,
  entryBody,
  entryOk,
  err,
  fracText,
  line,
  makeDeal,
  meta,
  multipleOf,
  numericBody,
  opening,
  profitOrLoss,
  readBalanceSheet,
  readDeal,
  readRevaluation,
  retry,
  revalItem,
  revalLabel,
  revalRow,
  sameRows,
  sameSplit,
  tfTemplate,
  tries,
  wholeRows,
  type Cast,
  type Deal,
  type DealKind,
  type ReadDeal,
  type RevalItem,
  type RevalKind,
  type TfItem,
} from './A17.shared';

const BANK = 'Bank A/c';
const PROPORTION_OLD = (c: Cast) =>
  `${c.incoming} is to bring capital in proportion to ${c.incoming}’s share of profit, on the basis of the old partners’ capitals after all adjustments.`;
const IN_NEW_RATIO = (c: Cast) =>
  `The old partners’ capitals are to be in proportion to the new profit-sharing ratio, on the basis of ${c.incoming}’s capital; any surplus is withdrawn and any shortfall is brought in, in cash.`;

const capTable = (names: string[], caps: number[], head: string) => table(['Partner', head], names.map((n, i) => [n, rupees(caps[i] ?? 0)]));
const tableAmounts = (t: Table | undefined) => (t?.rows ?? []).map((r) => readAmount(r[1]));

// ---------------------------------------------------------------- c6: new partner's capital from the old partners' capitals

export const newPartnerCapitalTemplate: Template<NumericQuestion> = {
  ...meta('A17.new-partner-capital', 'c6', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    // Total capital of the new firm, a multiple of the share's denominator so both parts are whole.
    const total = multipleOf(rng, [d.s.denominator, d.old.length], 300000, 2400000, 10000);
    if (total === null) return null;
    const k = wholeOf(total, d.s) ?? NaN;
    const oldTotal = total - k;
    const caps = splitOld(rng, oldTotal, d.old.length);
    if (caps === null || !near(proportionateCapital(caps, d.s).toNumber(), k)) return null;
    const s = d.s.toNumber();
    return numericBody({
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} ${PROPORTION_OLD(c)} The old partners’ capitals after all adjustments are shown below. What capital must ${c.incoming} bring?`, [capTable(c.olds, caps, 'Capital after adjustments')]),
      conventions: [WHOLE_RUPEES],
      hints: [`The old partners together will hold ${fracText(frac(1).sub(d.s))} of the profit.`, 'Their capitals cover that share; work out the whole capital first.'],
      working: [
        { title: 'Old partners’ capital', text: `${caps.map(rupees).join(' + ')} = ${rupees(oldTotal)}` },
        { title: 'Total capital of the new firm', text: `${rupees(oldTotal)} ÷ ${fracText(frac(1).sub(d.s))} = ${rupees(total)}` },
        { title: `${c.incoming}’s capital`, text: `${rupees(total)} × ${fracText(d.s)} = ${rupees(k)}` },
      ],
      explanation: `The old partners’ ${rupees(oldTotal)} stands for their combined ${fracText(frac(1).sub(d.s))} share, so the firm’s whole capital is ${rupees(total)} and ${c.incoming}’s ${fracText(d.s)} of it is ${rupees(k)}.`,
      answer: k,
      errors: [
        err(oldTotal * s, `Took ${fracText(d.s)} of the old partners’ capital.`, `The old capital is only ${fracText(frac(1).sub(d.s))} of the whole, so first work out the whole capital.`, true),
        err(oldTotal / d.old.length, 'Gave the new partner the average old capital.', 'The capital follows the profit share, not the number of partners.'),
        err((oldTotal * (1 - s)) / s, 'Turned the fraction upside down.', `${c.incoming}’s capital = old capital × ${fracText(d.s)} ÷ ${fracText(frac(1).sub(d.s))}.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    if (d === null) return false;
    const s = d.shares[d.shares.length - 1] ?? NaN;
    return near(q.answer, (sumOf(tableAmounts(q.prompt.tables?.[0])) * s) / (1 - s)) && q.errors.some((e) => e.key === true);
  },
};

/** Split `total` into `n` capitals in whole ₹ 1,000s, each at least 20% of an equal share. */
function splitOld(rng: Rng, total: number, n: number): number[] | null {
  if (total % 1000 !== 0) return null;
  const out: number[] = [];
  let left = total;
  for (let i = 0; i < n - 1; i++) {
    const even = total / n;
    const x = Math.round((even * (0.6 + rng.next() * 0.8)) / 1000) * 1000;
    out.push(x);
    left -= x;
  }
  out.push(left);
  return out.every((x) => x >= 20000) ? out : null;
}

export const newPartnerCapitalAdjustedTemplate: Template<NumericQuestion> = {
  ...meta('A17.new-partner-capital-adjusted', 'c6', 'numeric', 'complex', 4, 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = makeDeal(rng, 2, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const total = multipleOf(rng, [d.s.denominator], 600000, 3000000, 10000);
    if (total === null) return null;
    const k = wholeOf(total, d.s) ?? NaN;
    const adjusted = total - k;
    const reserve = multipleOf(rng, [sumOf(d.old)], 20000, 150000, 1000);
    const reval = multipleOf(rng, [sumOf(d.old)], 10000, 120000, 1000);
    const g = multipleOf(rng, [d.s.denominator, ...d.sac.map((x) => x.denominator)], 60000, 600000, 1000);
    if (reserve === null || reval === null || g === null) return null;
    const premium = wholeOf(g, d.s) ?? NaN;
    const bsTotal = adjusted - reserve - reval - premium;
    const caps = splitOld(rng, bsTotal, 2);
    if (caps === null || bsTotal < 100000) return null;
    const s = d.s.toNumber();
    const ratio = s / (1 - s);
    return numericBody({
      prompt: rich(
        `${opening(c, d.old)} Their capitals on 31 March ${c.year} are shown below, and the balance sheet also shows a General Reserve of ${rupees(reserve)}. ${dealSentence(c, d)} The goodwill of the firm is valued at ${rupees(g)}, and ${c.incoming} brings the share of goodwill in cash, which is credited to the old partners. Revaluation on admission shows a profit of ${rupees(reval)}. ${PROPORTION_OLD(c)} What capital must ${c.incoming} bring?`,
        [capTable(c.olds, caps, 'Capital in the balance sheet')],
      ),
      conventions: [RESERVES_CLEARED, NO_GOODWILL_ACCOUNT, PREMIUM_RETAINED, FLUCTUATING, WHOLE_RUPEES],
      hints: ['Adjust the old capitals for the reserve, the revaluation profit and the premium first.', `Then divide by the old partners’ combined share, ${fracText(frac(1).sub(d.s))}, and take ${c.incoming}’s ${fracText(d.s)}.`],
      working: [
        { title: 'Premium', text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(premium)}` },
        { title: 'Old capitals after adjustments', text: `${caps.map(rupees).join(' + ')} + ${rupees(reserve)} + ${rupees(reval)} + ${rupees(premium)} = ${rupees(adjusted)}` },
        { title: `${c.incoming}’s capital`, text: `${rupees(adjusted)} ÷ ${fracText(frac(1).sub(d.s))} × ${fracText(d.s)} = ${rupees(k)}` },
      ],
      explanation: `After the reserve, the revaluation profit and the premium, the old partners’ capitals total ${rupees(adjusted)} for a ${fracText(frac(1).sub(d.s))} share, so ${c.incoming}’s capital for a ${fracText(d.s)} share is ${rupees(k)}.`,
      answer: k,
      errors: [
        err(sumOf(caps) * ratio, 'Used the capitals before any adjustment.', 'The reserve, the revaluation profit and the premium all belong to the old partners and are added to their capitals first.', true),
        err((adjusted - premium) * ratio, 'Left out the premium credited to the old partners.', 'The premium is credited to the old partners’ capital accounts, so it is part of their adjusted capitals.'),
        err(adjusted * s, `Took ${fracText(d.s)} of the old partners’ adjusted capital.`, `Their capital is only ${fracText(frac(1).sub(d.s))} of the whole.`),
        err((adjusted - reval) * ratio, 'Left out the revaluation profit.', 'The revaluation profit is credited to the old partners’ capitals before the new capital is fixed.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const reserve = readAmount(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const reval = readAmount(/shows a profit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const g = readAmount(/goodwill of the firm is valued at (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    if (d === null) return false;
    const s = d.shares[d.shares.length - 1] ?? NaN;
    const adjusted = sumOf(tableAmounts(q.prompt.tables?.[0])) + reserve + reval + g * s;
    return near(q.answer, (adjusted / (1 - s)) * s) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c6: old partners' capitals adjusted to the new ratio

interface Adjust {
  d: Deal;
  k: number;
  total: number;
  required: number[];
  adjusted: number[];
}

/** New partner's capital, the required old capitals and adjusted capitals that differ from them by whole ₹ 1,000s. */
function adjustFor(rng: Rng, d: Deal): Adjust | null {
  const total = multipleOf(rng, [d.s.denominator, ...d.shares.map((x) => x.denominator)], 400000, 3000000, 10000);
  if (total === null) return null;
  const k = wholeOf(total, d.s);
  const req = capitalsInNewRatio(k ?? 0, d.shares).slice(0, -1);
  if (k === null || req.some((x) => x.denominator !== 1)) return null;
  const required = req.map((x) => x.numerator);
  const adjusted = required.map((x) => x + rng.pick([-1, 1]) * rng.step(5000, Math.max(5000, Math.round((x * 0.4) / 1000) * 1000), 1000));
  if (adjusted.some((x) => x < 20000)) return null;
  return { d, k, total, required, adjusted };
}

export const oldCapitalAdjustmentTemplate: Template<NumericQuestion> = {
  ...meta('A17.old-capital-adjustment', 'c6', 'numeric', 'complex', 4),
  generate: tries((rng) => {
    const c = castOf(rng, rng.bool(0.7) ? 2 : 3);
    const d = makeDeal(rng, c.olds.length, ['oldRatio', 'equal', 'stated', 'ownPart']);
    if (d === null) return null;
    const a = adjustFor(rng, d);
    if (a === null) return null;
    const i = rng.int(0, d.old.length - 1);
    const who = c.olds[i] ?? '';
    const answer = (a.required[i] ?? 0) - (a.adjusted[i] ?? 0);
    const oldPart = ((a.total - a.k) * (d.old[i] ?? 0)) / sumOf(d.old) - (a.adjusted[i] ?? 0);
    return numericBody({
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} ${c.incoming} brings ${rupees(a.k)} as capital. ${IN_NEW_RATIO(c)} The old partners’ capitals after all adjustments are shown below. How much cash does ${who} bring in or withdraw?`, [capTable(c.olds, a.adjusted, 'Capital after adjustments')]),
      conventions: [SIGNED_CASH, BY_BANK, WHOLE_RUPEES],
      hints: [`Total capital = ${c.incoming}’s capital ÷ ${c.incoming}’s share.`, `${who}’s required capital = total capital × ${who}’s new share.`, 'Compare it with the adjusted capital.'],
      working: [
        { title: 'Total capital', text: `${rupees(a.k)} ÷ ${fracText(d.s)} = ${rupees(a.total)}` },
        { title: `${who}’s required capital`, text: `${rupees(a.total)} × ${fracText(d.shares[i] ?? frac(0))} = ${rupees(a.required[i] ?? 0)}` },
        { title: 'Cash', text: `${rupees(a.required[i] ?? 0)} - ${rupees(a.adjusted[i] ?? 0)} = ${answer > 0 ? `${rupees(answer)} brought in` : `${rupees(-answer)} withdrawn`}` },
      ],
      explanation: `${who} must hold ${rupees(a.required[i] ?? 0)}, the new share of a total capital of ${rupees(a.total)}, but has ${rupees(a.adjusted[i] ?? 0)}, so ${answer > 0 ? `brings in ${rupees(answer)}` : `withdraws ${rupees(-answer)}`}.`,
      answer,
      display: answer > 0 ? `${rupees(answer)} brought in` : `${rupees(-answer)} withdrawn`,
      signed: true,
      errors: [
        err(oldPart, 'Split the old partners’ part of the capital in their old ratio.', 'The capitals are to follow the new ratio, so each partner’s required capital is the total × that partner’s new share.', true),
        err(-answer, 'Reversed the sign.', answer > 0 ? 'The partner holds less than required, so cash is brought in.' : 'The partner holds more than required, so the surplus is withdrawn.'),
        err(a.required[i] ?? NaN, 'Gave the required capital instead of the cash to settle.', 'Only the difference between the required and the adjusted capital changes hands.'),
        err(((a.total - a.k) * (d.shares[i]?.toNumber() ?? NaN)) - (a.adjusted[i] ?? 0), 'Applied the new share to the old partners’ part of the capital only.', `The new share applies to the whole capital of ${rupees(a.total)}.`),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const k = readAmount(/brings (₹ [\d,]+) as capital/.exec(q.prompt.text)?.[1]);
    const who = /How much cash does ([A-Z][a-z]+) bring in or withdraw/.exec(q.prompt.text)?.[1];
    if (d === null || who === undefined) return false;
    const i = d.olds.indexOf(who);
    const caps = tableAmounts(q.prompt.tables?.[0]);
    const s = d.shares[d.shares.length - 1] ?? NaN;
    return i >= 0 && near(q.answer, (k / s) * (d.shares[i] ?? NaN) - (caps[i] ?? NaN)) && q.errors.some((e) => e.key === true);
  },
};

export const entryCapitalAdjustmentTemplate: Template<EntryQuestion> = {
  ...meta('A17.entry-capital-adjustment', 'c6', 'entry', 'complex', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = makeDeal(rng, 2, ['oldRatio', 'equal', 'stated']);
    if (d === null) return null;
    const a = adjustFor(rng, d);
    if (a === null) return null;
    const i = rng.int(0, 1);
    const who = c.olds[i] ?? '';
    const gap = (a.required[i] ?? 0) - (a.adjusted[i] ?? 0);
    const amount = Math.abs(gap);
    const cap = capitalAc(who);
    const answer = gap > 0 ? [line(BANK, 'dr', amount), line(cap, 'cr', amount)] : [line(cap, 'dr', amount), line(BANK, 'cr', amount)];
    const reversed = answer.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }) as EntryLine);
    const req = a.required[i] ?? 0;
    return entryBody(rng, {
      prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} ${c.incoming} brings ${rupees(a.k)} as capital. ${IN_NEW_RATIO(c)} The old partners’ capitals after all adjustments are shown below. Pass the journal entry for ${who}’s adjustment.`, [capTable(c.olds, a.adjusted, 'Capital after adjustments')]),
      conventions: [FLUCTUATING, BY_BANK, WHOLE],
      hints: [`Total capital = ${c.incoming}’s capital ÷ ${c.incoming}’s share.`, `Compare ${who}’s required capital with the adjusted capital.`],
      working: [
        { title: `${who}’s required capital`, text: `${rupees(a.k)} ÷ ${fracText(d.s)} × ${fracText(d.shares[i] ?? frac(0))} = ${rupees(req)}` },
        { title: 'Difference', text: `${rupees(req)} - ${rupees(a.adjusted[i] ?? 0)} = ${gap > 0 ? `${rupees(amount)} short` : `${rupees(amount)} surplus`}` },
      ],
      explanation: gap > 0 ? `${who} is ${rupees(amount)} short of the required capital and brings it in: debit the bank, credit ${cap}.` : `${who} has ${rupees(amount)} more than required and withdraws it: debit ${cap}, credit the bank.`,
      answer,
      narration: gap > 0 ? `Being the shortfall in ${who}’s capital brought in.` : `Being the surplus capital withdrawn by ${who}.`,
      distractors: [capitalAc(c.incoming), capitalAc(c.olds[1 - i] ?? ''), 'Cash A/c'],
      errors: [
        err(reversed, gap > 0 ? 'Treated the shortfall as a surplus.' : 'Treated the surplus as a shortfall.', gap > 0 ? 'The adjusted capital is below the required capital, so cash comes in.' : 'The adjusted capital is above the required capital, so cash goes out.', true),
        err(gap > 0 ? [line(BANK, 'dr', req), line(cap, 'cr', req)] : [line(cap, 'dr', req), line(BANK, 'cr', req)], 'Used the required capital as the amount.', 'Only the difference is brought in or withdrawn.'),
      ],
    });
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    const k = readAmount(/brings (₹ [\d,]+) as capital/.exec(q.prompt.text)?.[1]);
    const who = /Pass the journal entry for ([A-Z][a-z]+)’s adjustment/.exec(q.prompt.text)?.[1];
    if (d === null || who === undefined) return false;
    const i = d.olds.indexOf(who);
    const s = d.shares[d.shares.length - 1] ?? NaN;
    const gap = (k / s) * (d.shares[i] ?? NaN) - (tableAmounts(q.prompt.tables?.[0])[i] ?? NaN);
    const cap = capitalAc(who);
    const n = Math.abs(gap);
    return i >= 0 && entryOk(q, gap > 0 ? [line(BANK, 'dr', n), line(cap, 'cr', n)] : [line(cap, 'dr', n), line(BANK, 'cr', n)]);
  },
};

const tfSurplus = (c: Cast): TfItem => ({
  statement: `On ${c.incoming}’s admission, the old partners’ capitals are to be in the new ratio. A partner whose adjusted capital is more than the required capital must bring in the difference in cash.`,
  answer: false,
  reason: 'A partner holding more than the required capital has a surplus, which is withdrawn (or moved to a current account); cash is brought in only to make up a shortfall.',
  mistake: 'Mixed up a surplus with a shortfall.',
  why: 'More than required means money flows out to the partner.',
  working: 'Adjusted > required: withdraw the surplus.',
});

const tfTotalFromNew = (c: Cast, rng: Rng): TfItem => {
  const [p, q] = rng.pick([[1, 4], [1, 5], [1, 3], [1, 6]] as const);
  const k = rng.step(100000, 500000, 10000);
  return {
    statement: `${c.incoming} brings ${rupees(k)} for a ${p}/${q} share, and the old partners’ capitals are to be fixed on the basis of this capital. The total capital of the new firm is ${rupees(k * q)}.`,
    answer: true,
    reason: `When the new partner’s capital sets the base, the total capital is that capital divided by the new partner’s share: ${rupees(k)} ÷ ${p}/${q} = ${rupees(k * q)}.`,
    mistake: 'Took the new partner’s capital times the share.',
    why: 'The new partner’s capital is only that partner’s share of the whole, so divide by the share.',
    working: `${rupees(k)} ÷ ${p}/${q} = ${rupees(k * q)}`,
  };
};

const tfTimesShare = (c: Cast): TfItem => ({
  statement: `When ${c.incoming}’s capital is to be in proportion to the old partners’ adjusted capitals, it equals the old partners’ total capital multiplied by ${c.incoming}’s share.`,
  answer: false,
  reason: 'The old partners’ capital stands for their combined share only, so it is first grossed up to the whole capital (divided by their combined share) and then multiplied by the new partner’s share.',
  mistake: 'Applied the new share straight to the old partners’ capital.',
  why: 'The old capital is not the whole capital of the new firm.',
  working: 'New capital = old capital ÷ old partners’ combined share × new share.',
});

export const tfCapitalAdjustmentTemplate = tfTemplate({
  id: 'A17.tf-capital-adjustment',
  conceptId: 'c6',
  difficulty: 'medium',
  items: [tfSurplus, tfTotalFromNew, tfTimesShare],
  hints: ['Which capital sets the base: the new partner’s or the old partners’?', 'Compare required capital with adjusted capital.'],
  judge(prompt) {
    if (/more than the required capital must bring in the difference/.test(prompt)) return false;
    if (/multiplied by [A-Z][a-z]+’s share\./.test(prompt)) return false;
    const m = /brings (₹ [\d,]+) for a (\d+)\/(\d+) share.*total capital of the new firm is (₹ [\d,]+)\./.exec(prompt);
    if (m) return near((readAmount(m[1]) * Number(m[3])) / Number(m[2]), readAmount(m[4]));
    return undefined;
  },
});

// ---------------------------------------------------------------- c7: partners' capital accounts

type Mode = 'cash' | 'capital';

interface CapFacts {
  olds: string[];
  incoming: string;
  opening: number[];
  reserve: number[];
  /** Signed revaluation share per old partner. */
  reval: number[];
  /** Goodwill credited to each old partner. */
  goodwill: number[];
  mode: Mode;
  k: number;
}

const colsOf = (f: { olds: string[]; incoming: string }) => [...f.olds, f.incoming].map((n) => `${n} ₹`);

/** Closing capitals: old partners then the new partner. */
export function closingCapitals(f: CapFacts): number[] {
  return [
    ...f.olds.map((_, i) => (f.opening[i] ?? 0) + (f.reserve[i] ?? 0) + (f.reval[i] ?? 0) + (f.goodwill[i] ?? 0)),
    f.k - (f.mode === 'capital' ? sumOf(f.goodwill) : 0),
  ];
}

/** Rows of the columnar capital accounts: debits ('To') first, then credits ('By'), then the total. */
export function capitalRows(f: CapFacts): FormatRow[] {
  const n = f.olds.length;
  const oldCols = (xs: number[]) => [...f.olds.map((_, i) => xs[i] ?? 0), null];
  const newCol = (x: number) => [...f.olds.map(() => null), x];
  const close = closingCapitals(f);
  const rows: FormatRow[] = [];
  const loss = f.reval.some((v) => v < 0);
  if (loss) rows.push({ label: `To ${REVAL}`, cells: oldCols(f.reval.map((v) => -v)) });
  if (f.mode === 'capital') f.olds.forEach((o, i) => rows.push({ label: `To ${capitalAc(o)}`, cells: newCol(f.goodwill[i] ?? 0) }));
  rows.push({ label: 'To Balance c/d', cells: close });
  rows.push({ label: 'By Balance b/d', cells: oldCols(f.opening), given: true });
  if (sumOf(f.reserve) > 0) rows.push({ label: 'By General Reserve A/c', cells: oldCols(f.reserve) });
  if (!loss) rows.push({ label: `By ${REVAL}`, cells: oldCols(f.reval) });
  rows.push({ label: f.mode === 'cash' ? 'By Premium for Goodwill A/c' : `By ${capitalAc(f.incoming)}`, cells: oldCols(f.goodwill) });
  rows.push({ label: 'By Bank A/c', cells: newCol(f.k) });
  const credits = rows.filter((r) => r.label.startsWith('By ')).reduce((acc, r) => acc.map((x, j) => x + (r.cells[j] ?? 0)), Array<number>(n + 1).fill(0));
  rows.push({ label: 'Total', cells: credits, subtotal: true });
  return rows;
}

/** Each column's debits equal its credits, and the total row shows them. */
function columnsBalance(rows: FormatRow[]): boolean {
  const total = rows.find((r) => r.subtotal);
  if (total === undefined) return false;
  return total.cells.every((t, j) => {
    const side = (p: string) => sumOf(rows.filter((r) => !r.subtotal && r.label.startsWith(p)).map((r) => r.cells[j] ?? 0));
    return near(side('To '), side('By ')) && near(t ?? NaN, side('By '));
  });
}

const CAP_SYNONYMS: Record<string, string[]> = {
  'To Balance c/d': ['To Balance carried down', 'To Closing Balance c/d'],
  'By Balance b/d': ['By Balance brought down', 'By Opening Balance b/d'],
  'By Bank A/c': ['By Bank', 'By Cash A/c'],
  'By General Reserve A/c': ['By General Reserve'],
  'By Premium for Goodwill A/c': ['By Premium for Goodwill', 'By Premium A/c'],
  [`To ${REVAL}`]: ['To Revaluation Loss', 'To Revaluation'],
  [`By ${REVAL}`]: ['By Revaluation Profit', 'By Revaluation'],
  Total: ['Totals'],
};

/** `retained` adds that the premium stays in the business (the standalone question; the set states it once for all parts). */
const CAP_CONVENTIONS = (mode: Mode, retained = false) => [
  'Show the capital accounts in columnar form: a To row is a debit and a By row is a credit in each partner’s column; the Total row shows each column’s equal totals.',
  RESERVES_CLEARED,
  NO_GOODWILL_ACCOUNT,
  ...(mode === 'cash' ? [PREMIUM_ACCOUNT, ...(retained ? [PREMIUM_RETAINED] : [])] : []),
  FLUCTUATING,
  BY_BANK,
  WHOLE,
];

/**
 * Format errors for capital accounts. The key mistake sits on the goodwill row when the sacrificing ratio
 * differs, else on the reserve row, else (no reserve in the books) on the revaluation row, so it always
 * points at a row the answer has.
 */
function capitalErrors(f: CapFacts, sacDiffers: boolean): CommonError<string>[] {
  const goodwillRow = f.mode === 'cash' ? 'By Premium for Goodwill A/c' : `By ${capitalAc(f.incoming)}`;
  const hasReserve = sumOf(f.reserve) > 0;
  const revalKey = !sacDiffers && !hasReserve;
  const revalRow = sumOf(f.reval) >= 0 ? `By ${REVAL}` : `To ${REVAL}`;
  const revalMistake = `Shared the revaluation result with ${f.incoming}.`;
  const revalWhy = 'The revaluation result belongs to the old partners in their old ratio.';
  return [
    ...(sacDiffers
      ? [err(goodwillRow, 'Credited goodwill to the old partners in their old ratio.', 'Goodwill compensates each old partner for profit given up, so it is credited in the sacrificing ratio.', true)]
      : hasReserve
        ? [err('By General Reserve A/c', `Gave ${f.incoming} a share of the general reserve.`, `The reserve was built up before ${f.incoming} joined and goes to the old partners in their old ratio.`, true)]
        : []),
    revalKey ? err(revalRow, revalMistake, revalWhy, true) : err(revalRow, revalMistake, revalWhy),
    ...(f.mode === 'capital' ? [err(`To ${capitalAc(f.olds[0] ?? '')}`, `Left out the debit to ${f.incoming}’s capital for goodwill not brought in cash.`, `${f.incoming} pays for the share of goodwill through the capital account.`)] : [err('By Bank A/c', `Credited the premium to ${f.incoming}’s capital as well.`, 'The premium goes to the Premium for Goodwill Account, not to the new partner’s capital.')]),
  ];
}

/** Labels to offer: the answer's plus plausible slips. */
const capitalLabels = (rng: Rng, rows: FormatRow[], f: CapFacts) =>
  rng.shuffle([...new Set([...rows.map((r) => r.label), `To ${REVAL}`, `By ${REVAL}`, 'To General Reserve A/c', 'By General Reserve A/c', 'By Premium for Goodwill A/c', 'To Bank A/c', 'By Bank A/c', 'By Balance c/d', `To ${capitalAc(f.incoming)}`])]);

/** Capital facts read back from a prompt's sentences and capital table (shares as floats). */
function readCapFacts(text: string, caps: number[], reserve: number, revalNet: number, d: ReadDeal): CapFacts | null {
  const k = readAmount(/brings (₹ [\d,]+) as capital/.exec(text)?.[1]);
  const g = readAmount(/goodwill of the firm is valued at (₹ [\d,]+)/.exec(text)?.[1]);
  if (!(k > 0) || !(g > 0) || caps.length !== d.olds.length) return null;
  return {
    olds: d.olds,
    incoming: d.incoming,
    opening: caps,
    reserve: splitFloat(reserve, d.old),
    reval: splitFloat(revalNet, d.old),
    goodwill: d.sac.map((x) => g * x),
    mode: text.includes('cannot bring any premium for goodwill') ? 'capital' : 'cash',
    k,
  };
}

const goodwillClause = (c: Cast, mode: Mode) =>
  mode === 'cash' ? `${c.incoming} also brings the share of goodwill in cash.` : `${c.incoming} cannot bring any premium for goodwill.`;

export const formatCapitalAccountsTemplate: Template<FormatQuestion> = {
  ...meta('A17.format-capital-accounts', 'c7', 'format', 'complex', 5, 3),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = makeDeal(rng, 2, ['oldRatio', 'equal', 'stated', 'ownPart']);
    if (d === null) return null;
    const mode: Mode = rng.bool(0.6) ? 'cash' : 'capital';
    const caps = [rng.step(150000, 700000, 10000), rng.step(150000, 700000, 10000)];
    const reserve = rng.bool(0.8) ? multipleOf(rng, [sumOf(d.old)], 20000, 160000, 1000) : 0;
    const revalAbs = multipleOf(rng, [sumOf(d.old)], 6000, 120000, 1000);
    const g = multipleOf(rng, [d.s.denominator, ...d.sac.map((x) => x.denominator)], 60000, 600000, 1000);
    if (reserve === null || revalAbs === null || g === null) return null;
    const reval = rng.bool(0.65) ? revalAbs : -revalAbs;
    const k = rng.step(100000, 600000, 10000);
    const gw = d.sac.map((x) => wholeOf(g, x));
    const rParts = splitWhole(reserve, d.old);
    const vParts = splitWhole(reval, d.old);
    if (gw.some((x) => x === null) || rParts === null || vParts === null) return null;
    const f: CapFacts = { olds: c.olds, incoming: c.incoming, opening: caps, reserve: rParts, reval: vParts, goodwill: gw as number[], mode, k };
    const close = closingCapitals(f);
    if (close.some((x) => x <= 0)) return null;
    const answer = capitalRows(f);
    if (!wholeRows(answer) || !columnsBalance(answer)) return null;
    const sacDiffers = d.sacRatio !== null && !sameSplit(d.sacRatio, d.old);
    const premium = wholeOf(g, d.s) ?? 0;
    return {
      prompt: rich(
        `${opening(c, d.old)} Their capitals on 31 March ${c.year} are shown below${reserve > 0 ? `, and the balance sheet also shows a General Reserve of ${rupees(reserve)}` : ''}. ${dealSentence(c, d)} ${c.incoming} brings ${rupees(k)} as capital. ${goodwillClause(c, mode)} The goodwill of the firm is valued at ${rupees(g)}. Revaluation on admission shows a ${reval > 0 ? 'profit' : 'loss'} of ${rupees(revalAbs)}. Prepare the partners’ capital accounts.`,
        [capTable(c.olds, caps, 'Capital on 31 March')],
      ),
      conventions: CAP_CONVENTIONS(mode, true),
      hints: [
        'Reserve and revaluation go to the old partners in their old ratio.',
        `Goodwill: ${c.incoming}’s share is ${rupees(premium)}, credited to the old partners in their sacrificing ratio.`,
        'Balance each column; the closing balances are carried down.',
      ],
      working: [
        ...(reserve > 0 ? [{ title: 'Reserve (old ratio)', text: c.olds.map((n, i) => `${n} ${rupees(rParts[i] ?? 0)}`).join(', ') }] : []),
        { title: `Revaluation ${reval > 0 ? 'profit' : 'loss'} (old ratio)`, text: c.olds.map((n, i) => `${n} ${rupees(Math.abs(vParts[i] ?? 0))}`).join(', ') },
        { title: 'Goodwill (sacrificing ratio)', text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(premium)}: ${c.olds.map((n, i) => `${n} ${rupees(gw[i] ?? 0)}`).join(', ')}` },
        { title: 'Closing capitals', text: [...c.olds, c.incoming].map((n, i) => `${n} ${rupees(close[i] ?? 0)}`).join(', ') },
      ],
      explanation: `The old partners’ capitals take the reserve and the revaluation ${reval > 0 ? 'profit' : 'loss'} in the old ratio ${ratioText(d.old)} and goodwill in the sacrificing ratio ${ratioText(d.sacRatio ?? [])}; ${c.incoming}’s capital is the ${rupees(k)} brought in${mode === 'capital' ? `, less the ${rupees(premium)} charged for goodwill` : ''}.`,
      title: 'Partners’ Capital Accounts',
      columns: colsOf(f),
      labels: capitalLabels(rng, answer, f),
      answer,
      alternatives: alternativesFor(answer, CAP_SYNONYMS),
      errors: capitalErrors(f, sacDiffers),
    };
  }),
  verify(q) {
    const d = readDeal(q.prompt.text);
    if (d === null) return false;
    const reserve = readAmount(/General Reserve of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const m = /Revaluation on admission shows a (profit|loss) of (₹ [\d,]+)/.exec(q.prompt.text);
    if (m === null) return false;
    const net = (m[1] === 'profit' ? 1 : -1) * readAmount(m[2]);
    const f = readCapFacts(q.prompt.text, tableAmounts(q.prompt.tables?.[0]), Number.isNaN(reserve) ? 0 : reserve, net, d);
    return f !== null && sameRows(q.answer, capitalRows(f)) && columnsBalance(q.answer) && q.answer.every((r) => r.given === true || q.labels.includes(r.label));
  },
};

// ---------------------------------------------------------------- c7: the whole admission (balance sheet before, revaluation, goodwill, capital)

interface Full {
  c: Cast;
  d: Deal;
  mode: Mode;
  g: number;
  k: number;
  premium: number;
  liabilities: [string, number][];
  assets: [string, number][];
  items: RevalItem[];
  caps: CapFacts;
  revalRows: FormatRow[];
  capRows: FormatRow[];
  bsRows: FormatRow[];
}

const L = { creditors: 'Sundry Creditors', reserve: 'General Reserve', land: 'Land and Building', stock: 'Stock', debtors: 'Sundry Debtors', bank: 'Cash at Bank' };
const NET_DEBTORS = 'Sundry Debtors less provision for doubtful debts';
const capLabel = (n: string) => `${n}'s Capital`;

/** Rows of the balance sheet after admission: liabilities in the Liabilities column, assets in the Assets column. */
function bsRows(liabilities: [string, number][], assets: [string, number][], given: Set<string>): FormatRow[] {
  const total = sumOf(liabilities.map((x) => x[1]));
  const row = (label: string, cells: (number | null)[]): FormatRow => (given.has(label) ? { label, cells, given: true } : { label, cells });
  return [
    ...liabilities.map(([l, x]) => row(l, [x, null])),
    ...assets.map(([l, x]) => row(l, [null, x])),
    { label: 'Total', cells: [total, sumOf(assets.map((x) => x[1]))], subtotal: true },
  ];
}

/** Liabilities and assets of the new firm, laid out the same way whether built or read back. */
function newBalanceSheet(p: {
  liabilities: Map<string, number>;
  assets: Map<string, number>;
  /** Changes to items in the books, by name (signed change in the item's balance). */
  changes: Map<string, number>;
  provision: number;
  newLiabilities: [string, number][];
  newAssets: [string, number][];
  capitals: [string, number][];
  cashIn: number;
}): { liabilities: [string, number][]; assets: [string, number][]; given: Set<string> } {
  const given = new Set<string>();
  const liabilities: [string, number][] = [];
  for (const [name, x] of p.liabilities) {
    if (name === L.reserve || name.endsWith("'s Capital")) continue;
    const change = p.changes.get(name);
    if (change === undefined) given.add(name);
    liabilities.push([name, x + (change ?? 0)]);
  }
  liabilities.push(...p.newLiabilities, ...p.capitals);
  const assets: [string, number][] = [];
  for (const [name, x] of p.assets) {
    if (name === L.bank) continue;
    if (name === L.debtors && p.provision > 0) {
      assets.push([NET_DEBTORS, x - p.provision]);
      continue;
    }
    const change = p.changes.get(name);
    if (change === undefined) given.add(name);
    assets.push([name, x + (change ?? 0)]);
  }
  assets.push(...p.newAssets, [L.bank, (p.assets.get(L.bank) ?? 0) + p.cashIn]);
  return { liabilities, assets, given };
}

const FULL_KINDS: RevalKind[] = ['up', 'down', 'revalue', 'provision', 'newLiability', 'newAsset', 'liabilityDown'];

function fullAdmission(rng: Rng, kinds: DealKind[] = ['oldRatio', 'equal', 'stated']): Full | null {
  const c = castOf(rng, 2);
  const d = makeDeal(rng, 2, kinds);
  if (d === null) return null;
  const mode: Mode = rng.bool(0.65) ? 'cash' : 'capital';
  const machName = rng.pick(['Machinery', 'Furniture', 'Plant and Machinery']);
  const land = rng.step(300000, 1500000, 10000);
  const mach = rng.step(100000, 600000, 10000);
  const stock = rng.step(60000, 400000, 10000);
  const debtors = rng.step(60000, 400000, 10000);
  const bank = rng.step(20000, 200000, 10000);
  const creditors = rng.step(50000, 400000, 10000);
  const reserve = multipleOf(rng, [sumOf(d.old)], 20000, 150000, 1000);
  if (reserve === null) return null;
  const capTotal = land + mach + stock + debtors + bank - creditors - reserve;
  if (capTotal < 300000) return null;
  const capA = Math.round((capTotal * (0.35 + rng.next() * 0.3)) / 10000) * 10000;
  const caps = [capA, capTotal - capA];
  // Revaluation: three or four changes, at least one gain and one loss.
  const pickKinds = rng.shuffle(FULL_KINDS).slice(0, rng.int(3, 4));
  const books: Partial<Record<RevalKind, { name: string; book: number }>> = {
    up: { name: L.land, book: land },
    down: { name: machName, book: mach },
    revalue: { name: L.stock, book: stock },
    provision: { name: L.debtors, book: debtors },
    liabilityDown: { name: L.creditors, book: creditors },
  };
  const items = pickKinds.map((kind) => revalItem(rng, { kind, ...(books[kind] ?? {}) }));
  if (!items.some((i) => i.gain) || !items.some((i) => !i.gain)) return null;
  const net = sumOf(items.map(effect));
  const vParts = splitWhole(net, d.old);
  const rParts = splitWhole(reserve, d.old);
  const g = multipleOf(rng, [d.s.denominator, ...d.sac.map((x) => x.denominator)], 60000, 600000, 1000);
  if (net === 0 || vParts === null || rParts === null || vParts.some((x) => x === 0) || g === null) return null;
  const premium = wholeOf(g, d.s) ?? NaN;
  const gw = d.sac.map((x) => wholeOf(g, x) ?? NaN);
  const k = rng.step(Math.max(100000, Math.ceil((premium + 50000) / 10000) * 10000), 700000, 10000);
  const capFacts: CapFacts = { olds: c.olds, incoming: c.incoming, opening: caps, reserve: rParts, reval: vParts, goodwill: gw, mode, k };
  const close = closingCapitals(capFacts);
  if (close.some((x) => x <= 0) || gw.some((x) => !Number.isInteger(x))) return null;

  const liabilities: [string, number][] = [[L.creditors, creditors], [L.reserve, reserve], ...c.olds.map((n, i): [string, number] => [capLabel(n), caps[i] ?? 0])];
  const assets: [string, number][] = [[L.land, land], [machName, mach], [L.stock, stock], [L.debtors, debtors], [L.bank, bank]];
  const changes = new Map<string, number>();
  for (const i of items) if (i.book !== null && i.kind !== 'provision') changes.set(i.name, i.gain === (i.kind !== 'liabilityDown') ? i.change : -i.change);
  const nb = newBalanceSheet({
    liabilities: new Map(liabilities),
    assets: new Map(assets),
    changes,
    provision: items.find((i) => i.kind === 'provision')?.change ?? 0,
    newLiabilities: items.filter((i) => i.kind === 'newLiability').map((i): [string, number] => [i.name, i.change]),
    newAssets: items.filter((i) => i.kind === 'newAsset').map((i): [string, number] => [i.name, i.change]),
    capitals: [...c.olds, c.incoming].map((n, i): [string, number] => [capLabel(n), close[i] ?? 0]),
    cashIn: k + (mode === 'cash' ? premium : 0),
  });
  const bs = bsRows(nb.liabilities, nb.assets, nb.given);
  const total = bs[bs.length - 1];
  if (total === undefined || !near(total.cells[0] ?? NaN, total.cells[1] ?? NaN)) return null;
  const revalRows = revaluationRows(items.map((i) => ({ label: revalLabel(i), amount: i.change, gain: i.gain })), c.olds, vParts, net);
  const capRows = capitalRows(capFacts);
  if (![revalRows, capRows, bs].every(wholeRows) || !balances(revalRows) || !columnsBalance(capRows)) return null;
  return { c, d, mode, g, k, premium, liabilities, assets, items, caps: capFacts, revalRows, capRows, bsRows: bs };
}

const fullText = (f: Full, ask: string) =>
  `${opening(f.c, f.d.old)} Their balance sheet on 31 March ${f.c.year} is shown below. ${dealSentence(f.c, f.d)} ${f.c.incoming} brings ${rupees(f.k)} as capital. ${goodwillClause(f.c, f.mode)} The goodwill of the firm is valued at ${rupees(f.g)}. On admission the items in the second table are revalued. ${ask}`;

const fullTables = (f: Full) => [
  balanceSheetTable(f.liabilities, f.assets, `Balance sheet on 31 March ${f.c.year}`),
  table(REVAL_HEAD, f.items.map(revalRow), 'Revaluation agreed on admission'),
];

const FULL_CONVENTIONS = (mode: Mode) => [
  REVALUED_IN_BOOKS,
  RESERVES_CLEARED,
  NO_GOODWILL_ACCOUNT,
  ...(mode === 'cash' ? [PREMIUM_ACCOUNT, PREMIUM_RETAINED] : []),
  FLUCTUATING,
  BY_BANK,
  WHOLE,
];

/** Everything about the admission rebuilt from the prompt alone (floats), in the same layouts. */
function rebuildFull(text: string, tables: Table[] | undefined): { reval: FormatRow[]; caps: FormatRow[]; bs: FormatRow[] } | null {
  const d = readDeal(text);
  const before = readBalanceSheet(tables?.[0]);
  const items = readRevaluation(tables?.[1]);
  if (d === null || before === null || items === null) return null;
  const net = sumOf(items.map((i) => i.effect));
  const reserve = before.liabilities.get(L.reserve) ?? 0;
  const caps = d.olds.map((n) => before.liabilities.get(capLabel(n)) ?? NaN);
  const f = readCapFacts(text, caps, reserve, net, d);
  if (f === null) return null;
  const close = closingCapitals(f);
  const label = (r: (typeof items)[number]) => `${r.effect > 0 ? 'By' : 'To'} ${r.provision ? 'Provision for Doubtful Debts' : r.name} A/c`;
  const reval = revaluationRows(items.map((r) => ({ label: label(r), amount: Math.abs(r.effect), gain: r.effect > 0 })), d.olds, splitFloat(net, d.old), net);
  const changes = new Map<string, number>();
  for (const r of items) if (r.book !== null && !r.provision) changes.set(r.name, r.after - r.book);
  const s = d.shares[d.shares.length - 1] ?? NaN;
  const g = readAmount(/goodwill of the firm is valued at (₹ [\d,]+)/.exec(text)?.[1]);
  const nb = newBalanceSheet({
    liabilities: before.liabilities,
    assets: before.assets,
    changes,
    provision: -sumOf(items.filter((r) => r.provision).map((r) => r.effect)),
    newLiabilities: items.filter((r) => r.book === null && r.liability).map((r): [string, number] => [r.name, r.after]),
    newAssets: items.filter((r) => r.book === null && !r.liability).map((r): [string, number] => [r.name, r.after]),
    capitals: [...d.olds, d.incoming].map((n, i): [string, number] => [capLabel(n), close[i] ?? NaN]),
    cashIn: f.k + (f.mode === 'cash' ? g * s : 0),
  });
  return { reval, caps: capitalRows(f), bs: bsRows(nb.liabilities, nb.assets, nb.given) };
}

const BS_SYNONYMS: Record<string, string[]> = {
  [NET_DEBTORS]: ['Sundry Debtors (net)', 'Sundry Debtors less provision'],
  [L.bank]: ['Bank', 'Bank Balance', 'Cash at Bank A/c'],
  Total: ['Totals'],
};

/** Labels for the balance sheet: the answer's plus items that should not appear any more. */
const bsLabels = (rng: Rng, rows: FormatRow[]) =>
  rng.shuffle([...new Set([...rows.filter((r) => !r.given).map((r) => r.label), L.reserve, 'Goodwill', 'Revaluation Account', 'Premium for Goodwill', L.debtors])]);

const bsErrors = (f: Full): CommonError<string>[] => [
  err(L.bank, `Left out the cash ${f.c.incoming} brought in${f.mode === 'cash' ? ', capital and premium' : ''}.`, `Cash brought in by ${f.c.incoming} stays in the business and adds to the bank balance.`, true),
  err(capLabel(f.c.olds[0] ?? ''), 'Showed the old capitals before the adjustments.', 'The reserve, the revaluation result and goodwill all change the old partners’ capitals before the balance sheet is drawn up.'),
  ...(f.items.some((i) => i.kind === 'provision') ? [err(NET_DEBTORS, 'Showed the debtors without deducting the provision.', 'The new provision is deducted from the debtors on the assets side.')] : []),
];

export const formatBalanceSheetTemplate: Template<FormatQuestion> = {
  ...meta('A17.format-balance-sheet', 'c7', 'format', 'complex', 6),
  generate: tries((rng) => {
    const f = fullAdmission(rng);
    if (f === null) return null;
    const close = closingCapitals(f.caps);
    return {
      prompt: rich(fullText(f, `Prepare the balance sheet of the new firm on 1 April ${f.c.year}.`), fullTables(f)),
      conventions: FULL_CONVENTIONS(f.mode),
      hints: [
        'Work out the revaluation result and share it in the old ratio.',
        'Build each partner’s closing capital: opening + reserve ± revaluation + goodwill credit (the new partner: cash brought in, less any goodwill charged).',
        'Bank = old balance + all cash brought in.',
      ],
      working: [
        { title: 'Revaluation', text: profitOrLoss(sumOf(f.items.map(effect))) },
        { title: 'Closing capitals', text: [...f.c.olds, f.c.incoming].map((n, i) => `${n} ${rupees(close[i] ?? 0)}`).join(', ') },
        { title: 'Cash at Bank', text: `${rupees(f.assets.find((a) => a[0] === L.bank)?.[1] ?? 0)} + ${rupees(f.k)}${f.mode === 'cash' ? ` + ${rupees(f.premium)}` : ''}` },
      ],
      explanation: `The new balance sheet shows the assets and liabilities at their revalued figures, no reserve, the three capitals after every adjustment and a bank balance that includes the cash ${f.c.incoming} brought in.`,
      title: `Balance sheet of ${f.c.firm} on 1 April ${f.c.year}`,
      columns: ['Liabilities ₹', 'Assets ₹'],
      labels: bsLabels(rng, f.bsRows),
      answer: f.bsRows,
      alternatives: alternativesFor(f.bsRows, BS_SYNONYMS),
      errors: bsErrors(f),
    };
  }),
  verify(q) {
    const r = rebuildFull(q.prompt.text, q.prompt.tables);
    return r !== null && sameRows(q.answer, r.bs) && q.answer.every((x) => x.given === true || q.labels.includes(x.label));
  },
};

// ---------------------------------------------------------------- c7: the exam-length set (10 marks)

const FULL_SET_ID = 'A17.set-full-admission';
const FULL_SET_VERSION = 1;

export const setFullAdmissionTemplate: Template<SetQuestion> = {
  ...meta(FULL_SET_ID, 'c7', 'set', 'complex', 10, FULL_SET_VERSION),
  generate(rng, ctx) {
    return retry(12, () => {
      const f = fullAdmission(rng, ['oldRatio', 'equal', 'stated', 'ownPart']);
      if (f === null) return null;
      const net = sumOf(f.items.map(effect));
      const conv = FULL_CONVENTIONS(f.mode);
      const sacDiffers = f.d.sacRatio !== null && !sameSplit(f.d.sacRatio, f.d.old);
      const item = (n: number, marks: number, p: { text: string; title: string; columns: string[]; answer: FormatRow[]; labels: string[]; alternatives: Record<string, string[]>; errors: CommonError<string>[]; conventions: string[]; explanation: string }): FormatQuestion => ({
        id: `gen:${FULL_SET_ID}:${FULL_SET_VERSION}:${ctx.seed}#${n}`,
        templateId: FULL_SET_ID,
        topicId: 'A17',
        conceptId: n === 1 ? 'c2' : 'c7',
        kind: 'format',
        difficulty: 'complex',
        marks,
        prompt: rich(p.text),
        conventions: p.conventions,
        hints: [],
        working: [],
        explanation: p.explanation,
        title: p.title,
        columns: p.columns,
        labels: p.labels,
        answer: p.answer,
        alternatives: p.alternatives,
        errors: p.errors,
      });
      const close = closingCapitals(f.caps);
      const items = [
        item(1, 3, {
          text: '(a) Prepare the Revaluation Account.',
          title: 'Revaluation Account',
          columns: ['Dr ₹', 'Cr ₹'],
          answer: f.revalRows,
          labels: rng.shuffle([...new Set([...f.revalRows.map((r) => r.label), ...f.items.map((i) => `${i.gain ? 'To' : 'By'} ${i.kind === 'provision' ? 'Provision for Doubtful Debts' : i.name} A/c`), `To ${capitalAc(f.c.incoming)}`, `By ${capitalAc(f.c.incoming)}`])]),
          alternatives: alternativesFor(f.revalRows, { Total: ['Totals'] }),
          errors: [err(f.revalRows.find((r) => r.label.includes(capitalAc(f.c.olds[0] ?? '')))?.label ?? 'Total', `Shared the revaluation ${net > 0 ? 'profit' : 'loss'} with ${f.c.incoming}.`, 'It belongs to the old partners in their old ratio.', true)],
          conventions: [REVALUED_IN_BOOKS, 'Show each partner’s share of the result on its own row.', WHOLE],
          explanation: `Revaluation shows a ${net > 0 ? 'profit' : 'loss'} of ${rupees(Math.abs(net))}, shared ${ratioText(f.d.old)} by ${andList(f.c.olds)}.`,
        }),
        item(2, 4, {
          text: '(b) Prepare the partners’ capital accounts.',
          title: 'Partners’ Capital Accounts',
          columns: colsOf(f.caps),
          answer: f.capRows,
          labels: capitalLabels(rng, f.capRows, f.caps),
          alternatives: alternativesFor(f.capRows, CAP_SYNONYMS),
          errors: capitalErrors(f.caps, sacDiffers),
          conventions: CAP_CONVENTIONS(f.mode),
          explanation: `Closing capitals: ${[...f.c.olds, f.c.incoming].map((n, i) => `${n} ${rupees(close[i] ?? 0)}`).join(', ')}.`,
        }),
        item(3, 3, {
          text: `(c) Prepare the balance sheet of the new firm on 1 April ${f.c.year}.`,
          title: `Balance sheet of ${f.c.firm} on 1 April ${f.c.year}`,
          columns: ['Liabilities ₹', 'Assets ₹'],
          answer: f.bsRows,
          labels: bsLabels(rng, f.bsRows),
          alternatives: alternativesFor(f.bsRows, BS_SYNONYMS),
          errors: bsErrors(f),
          conventions: [REVALUED_IN_BOOKS, RESERVES_CLEARED, ...(f.mode === 'cash' ? [PREMIUM_RETAINED] : []), WHOLE],
          explanation: `Total of the new balance sheet: ${rupees(f.bsRows[f.bsRows.length - 1]?.cells[0] ?? 0)}.`,
        }),
      ];
      return {
        prompt: rich(fullText(f, 'Prepare the Revaluation Account, the partners’ capital accounts and the balance sheet of the new firm.'), fullTables(f)),
        conventions: conv,
        hints: ['Start with the Revaluation Account: its result goes to the old partners in the old ratio.', 'Goodwill is credited to the old partners in their sacrificing ratio.', 'Bank in the new balance sheet includes every rupee brought in.'],
        working: [
          { title: 'Revaluation', text: `${f.items.map((i) => `${i.gain ? '+' : '-'} ${rupees(i.change)} (${i.name})`).join(' ')} = ${profitOrLoss(net)}` },
          { title: 'Goodwill', text: `${rupees(f.g)} × ${fracText(f.d.s)} = ${rupees(f.premium)}; sacrifices ${f.c.olds.map((n, i) => `${n} ${fracText(f.d.sac[i] ?? frac(0))}`).join(', ')}` },
          { title: 'Closing capitals', text: [...f.c.olds, f.c.incoming].map((n, i) => `${n} ${rupees(close[i] ?? 0)}`).join(', ') },
        ],
        explanation: `Revalue, clear the reserve, adjust goodwill in the sacrificing ratio and record ${f.c.incoming}’s capital; the new balance sheet then shows revised figures and capitals of ${[...f.c.olds, f.c.incoming].map((n, i) => `${n} ${rupees(close[i] ?? 0)}`).join(', ')}.`,
        items,
      };
    });
  },
  verify(q) {
    const r = rebuildFull(q.prompt.text, q.prompt.tables);
    const [a, b, c] = q.items;
    return (
      r !== null &&
      q.items.length === 3 &&
      a?.kind === 'format' && sameRows(a.answer, r.reval) &&
      b?.kind === 'format' && sameRows(b.answer, r.caps) && columnsBalance(b.answer) &&
      c?.kind === 'format' && sameRows(c.answer, r.bs) &&
      q.items.every((x) => x.kind === 'format' && x.answer.every((row) => row.given === true || x.labels.includes(row.label))) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c7: journalising an admission (set of entries)

const JOURNAL_SET_ID = 'A17.set-journalise-admission';
const JOURNAL_SET_VERSION = 1;

export const setJournaliseAdmissionTemplate: Template<SetQuestion> = {
  ...meta(JOURNAL_SET_ID, 'c7', 'set', 'medium', 8, JOURNAL_SET_VERSION),
  generate(rng, ctx) {
    return retry(12, () => {
      const c = castOf(rng, 2);
      const d = makeDeal(rng, 2, ['equal', 'stated', 'ownPart']);
      if (d === null || d.sacRatio === null || sameSplit(d.sacRatio, d.old)) return null;
      const reserve = multipleOf(rng, [sumOf(d.old), sumOf(d.next)], 20000, 150000, 1000);
      const revalAbs = multipleOf(rng, [sumOf(d.old), sumOf(d.next)], 6000, 120000, 1000);
      const g = multipleOf(rng, [d.s.denominator * sumOf(d.old), d.s.denominator * sumOf(d.next), ...d.sac.map((x) => x.denominator)], 60000, 600000, 1000);
      if (reserve === null || revalAbs === null || g === null) return null;
      const profit = rng.bool(0.65);
      const k = rng.step(100000, 600000, 10000);
      const premium = wholeOf(g, d.s) ?? NaN;
      const gw = d.sac.map((x) => wholeOf(g, x) ?? NaN);
      const rParts = splitWhole(reserve, d.old);
      const vParts = splitWhole(revalAbs, d.old);
      const rNew = splitWhole(reserve, d.next);
      const vNew = splitWhole(revalAbs, d.next);
      const gOld = splitWhole(premium, d.old);
      if (rParts === null || vParts === null || gw.some((x) => !Number.isInteger(x))) return null;
      const all = [...c.olds, c.incoming];
      let n = 0;
      const part = (p: { text: string; conceptId: string; conventions: string[]; explanation: string; answer: EntryLine[]; narration: string; distractors: string[]; errors: CommonError<EntryLine[]>[] }): EntryQuestion | null => {
        n += 1;
        const body = entryBody(rng, { ...p, prompt: rich(p.text), hints: [], working: [] });
        if (body === null) return null;
        return {
          id: `gen:${JOURNAL_SET_ID}:${JOURNAL_SET_VERSION}:${ctx.seed}#${n}`,
          templateId: JOURNAL_SET_ID,
          topicId: 'A17',
          conceptId: p.conceptId,
          kind: 'entry',
          difficulty: 'medium',
          marks: 2,
          ...body,
        };
      };
      const caps = (names: string[], xs: number[], side: 'dr' | 'cr') => names.map((x, i) => line(capitalAc(x), side, xs[i] ?? NaN));
      const closeReval = (names: string[], xs: number[]) =>
        profit ? [line(REVAL, 'dr', revalAbs), ...caps(names, xs, 'cr')] : [...caps(names, xs, 'dr'), line(REVAL, 'cr', revalAbs)];
      const items = [
        part({
          text: `(a) Close the Revaluation Account, which shows a ${profit ? 'profit' : 'loss'} of ${rupees(revalAbs)}.`,
          conceptId: 'c2',
          conventions: [FLUCTUATING, WHOLE],
          explanation: `The ${profit ? 'profit' : 'loss'} goes to ${andList(c.olds)} in their old ratio ${ratioText(d.old)}.`,
          answer: closeReval(c.olds, vParts),
          narration: `Being the revaluation ${profit ? 'profit' : 'loss'} transferred to the old partners.`,
          distractors: [capitalAc(c.incoming), 'General Reserve A/c'],
          errors: [err(vNew === null ? [] : closeReval(all, vNew), `Shared it in the new ratio, including ${c.incoming}.`, `${c.incoming} was not a partner when the values changed.`, true)],
        }),
        part({
          text: `(b) Transfer the General Reserve of ${rupees(reserve)}.`,
          conceptId: 'c3',
          conventions: [RESERVES_CLEARED, FLUCTUATING, WHOLE],
          explanation: `The reserve is credited to ${andList(c.olds)} in their old ratio.`,
          answer: [line('General Reserve A/c', 'dr', reserve), ...caps(c.olds, rParts, 'cr')],
          narration: 'Being the general reserve transferred to the old partners.',
          distractors: [capitalAc(c.incoming), REVAL],
          errors: [err(rNew === null ? [] : [line('General Reserve A/c', 'dr', reserve), ...caps(all, rNew, 'cr')], `Shared it in the new ratio, including ${c.incoming}.`, 'The reserve was built up before the admission.', true)],
        }),
        part({
          text: `(c) Record the cash ${c.incoming} brings: ${rupees(k)} as capital and the share of goodwill as premium.`,
          conceptId: 'c4',
          conventions: [PREMIUM_ACCOUNT, BY_BANK, WHOLE],
          explanation: `The bank receives ${rupees(k + premium)}; ${rupees(premium)} (${rupees(g)} × ${fracText(d.s)}) is the premium.`,
          answer: [line(BANK, 'dr', k + premium), line(capitalAc(c.incoming), 'cr', k), line('Premium for Goodwill A/c', 'cr', premium)],
          narration: `Being capital and premium brought in by ${c.incoming}.`,
          distractors: ['Goodwill A/c', 'Cash A/c'],
          errors: [err([line(BANK, 'dr', k + premium), line(capitalAc(c.incoming), 'cr', k + premium)], `Credited the premium to ${capitalAc(c.incoming)}.`, 'The premium is paid for goodwill and belongs to the old partners.', true)],
        }),
        part({
          text: '(d) Transfer the premium for goodwill to the partners entitled to it.',
          conceptId: 'c4',
          conventions: [PREMIUM_ACCOUNT, NO_GOODWILL_ACCOUNT, FLUCTUATING, WHOLE],
          explanation: `The premium of ${rupees(premium)} is credited in the sacrificing ratio ${ratioText(d.sacRatio)}.`,
          answer: [line('Premium for Goodwill A/c', 'dr', premium), ...caps(c.olds, gw, 'cr')],
          narration: 'Being the premium credited to the sacrificing partners.',
          distractors: [capitalAc(c.incoming), 'Goodwill A/c'],
          errors: [err(gOld === null ? [] : [line('Premium for Goodwill A/c', 'dr', premium), ...caps(c.olds, gOld, 'cr')], 'Shared the premium in the old ratio.', 'The premium follows the sacrificing ratio, which differs from the old ratio here.', true)],
        }),
      ];
      if (items.some((x) => x === null)) return null;
      return {
        prompt: rich(`${opening(c, d.old)} ${dealSentence(c, d)} The goodwill of the firm is valued at ${rupees(g)}. Journalise the four parts below on ${c.incoming}’s admission on 1 April ${c.year}.`),
        conventions: [FLUCTUATING, NO_GOODWILL_ACCOUNT, PREMIUM_ACCOUNT, BY_BANK, WHOLE],
        hints: ['Revaluation and reserves: old ratio.', 'Premium for goodwill: sacrificing ratio.', `${c.incoming}’s share of goodwill = goodwill × ${c.incoming}’s share.`],
        working: [
          { title: 'Old ratio and sacrificing ratio', text: `${ratioText(d.old)}; ${ratioText(d.sacRatio)}` },
          { title: 'Premium', text: `${rupees(g)} × ${fracText(d.s)} = ${rupees(premium)}` },
        ],
        explanation: `Items that arose before the admission (revaluation and reserve) go to the old partners in the old ratio ${ratioText(d.old)}; the premium compensates them in the sacrificing ratio ${ratioText(d.sacRatio)}.`,
        items: items as EntryQuestion[],
      };
    });
  },
  verify(q) {
    const d = readDeal(q.prompt.text);
    const g = readAmount(/goodwill of the firm is valued at (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const [a, b, c, e] = q.items;
    if (d === null || a?.kind !== 'entry' || b?.kind !== 'entry' || c?.kind !== 'entry' || e?.kind !== 'entry') return false;
    const ra = /shows a (profit|loss) of (₹ [\d,]+)/.exec(a.prompt.text);
    const reserve = readAmount(/General Reserve of (₹ [\d,]+)/.exec(b.prompt.text)?.[1]);
    const k = readAmount(/(₹ [\d,]+) as capital/.exec(c.prompt.text)?.[1]);
    if (ra === null) return false;
    const v = readAmount(ra[2]);
    const s = d.shares[d.shares.length - 1] ?? NaN;
    const caps = (xs: number[], side: 'dr' | 'cr') => d.olds.map((n, i) => line(capitalAc(n), side, xs[i] ?? NaN));
    const vParts = splitFloat(v, d.old);
    const premium = g * s;
    return (
      entryOk(a, ra[1] === 'profit' ? [line(REVAL, 'dr', v), ...caps(vParts, 'cr')] : [...caps(vParts, 'dr'), line(REVAL, 'cr', v)]) &&
      entryOk(b, [line('General Reserve A/c', 'dr', reserve), ...caps(splitFloat(reserve, d.old), 'cr')]) &&
      entryOk(c, [line(BANK, 'dr', k + premium), line(capitalAc(d.incoming), 'cr', k), line('Premium for Goodwill A/c', 'cr', premium)]) &&
      entryOk(e, [line('Premium for Goodwill A/c', 'dr', premium), ...caps(d.sac.map((x) => g * x), 'cr')]) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- long answers

type LongBody = Omit<LongQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

interface LongSpec {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((c: Cast) => string)[];
  steps: ((c: Cast) => string)[];
  /** One pattern per step, in order: verify checks each step says what its mark is for. */
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
}

function longTemplate(p: LongSpec): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng): LongBody {
      const c = castOf(rng, 2);
      return {
        prompt: rich(rng.pick(p.prompts)(c)),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((step) => ({ text: step(c), marks: 1 })),
      };
    },
    verify(q) {
      return (
        q.steps.length === p.checks.length &&
        q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) &&
        sumOf(q.steps.map((s) => s.marks)) === q.marks
      );
    },
  };
}

export const longAdjustmentsTemplate = longTemplate({
  id: 'A17.long-adjustments-on-admission',
  conceptId: 'c7',
  difficulty: 'medium',
  prompts: [
    (c) => `${andList(c.olds)} are partners in ${c.firm} and are about to admit ${c.incoming}. Explain the adjustments that must be made in the books on the admission of a new partner.`,
    (c) => `${c.firm} is admitting ${c.incoming} as a new partner. List and explain the matters the partners must settle in the accounts at the time of admission.`,
    (c) => `What adjustments are needed in the books of ${c.firm} when ${c.incoming} is admitted as a partner? Explain each briefly.`,
  ],
  steps: [
    () => 'New ratio and sacrificing ratio: work out the new profit-sharing ratio of all partners and the ratio in which the old partners give up the new partner’s share.',
    () => 'Revaluation: revalue the assets and liabilities through a Revaluation Account and share its profit or loss among the old partners in their old ratio.',
    () => 'Reserves and accumulated profits or losses: transfer them to the old partners’ capital accounts in their old ratio, because they arose before the admission.',
    (c) => `Goodwill: ${c.incoming}’s share of goodwill, brought in cash as a premium or charged to ${c.incoming}’s capital, is credited to the old partners in their sacrificing ratio; goodwill is not raised in the books.`,
    () => 'Capitals: record the new partner’s capital and, where agreed, adjust the capitals to the new ratio, with any surplus withdrawn or shortfall brought in.',
  ],
  checks: [/^New ratio and sacrificing ratio: /, /^Revaluation: .*old ratio/, /^Reserves and accumulated profits or losses: .*old ratio/, /^Goodwill: .*sacrificing ratio/, /^Capitals: /],
  hints: ['Think of the order in which an admission question is worked.', 'Ratio, revaluation, reserves, goodwill, capital.'],
  working: 'Give one point for each adjustment, naming the ratio it uses.',
  explanation: 'On admission the partners fix the new and sacrificing ratios, revalue assets and liabilities, clear reserves and past profits or losses to the old partners, settle goodwill in the sacrificing ratio and record or adjust capitals.',
});

export const longWhyRevalueTemplate = longTemplate({
  id: 'A17.long-why-revalue',
  conceptId: 'c2',
  difficulty: 'easy',
  prompts: [
    (c) => `${c.incoming} is joining ${c.firm}. Explain why the assets and liabilities of the firm are revalued at the time of admission.`,
    (c) => `The partners of ${c.firm} ask why they must revalue the firm’s assets and liabilities before ${c.incoming} joins. Give four reasons.`,
    (c) => `Explain to ${c.incoming}, who is being admitted to ${c.firm}, why assets and liabilities are revalued on admission.`,
  ],
  steps: [
    () => 'Book values are out of date: assets and liabilities stand at historical figures that may differ from their present worth.',
    () => 'Gains and losses belong to the old partners: changes in value arose while the old partners ran the firm, so they share them in their old ratio.',
    (c) => `Fairness to the new partner: ${c.incoming} should neither gain from a rise nor suffer from a fall in value that happened before joining.`,
    () => 'True position for the new firm: the new balance sheet starts with realistic figures, so future profits and capitals are measured correctly.',
  ],
  checks: [/^Book values are out of date: /, /^Gains and losses belong to the old partners: .*old ratio/, /^Fairness to the new partner: /, /^True position for the new firm: /],
  hints: ['Who owned the firm while the values changed?', 'What would the new partner gain or lose without revaluation?'],
  working: 'Give four reasons, each in a line.',
  explanation: 'Revaluation brings book values up to date, gives changes in value to the old partners who earned them, protects the new partner, and starts the new firm from a true position.',
});

export const capitalTemplates: Template[] = [
  newPartnerCapitalTemplate,
  newPartnerCapitalAdjustedTemplate,
  oldCapitalAdjustmentTemplate,
  entryCapitalAdjustmentTemplate,
  tfCapitalAdjustmentTemplate,
  formatCapitalAccountsTemplate,
  formatBalanceSheetTemplate,
  setFullAdmissionTemplate,
  setJournaliseAdmissionTemplate,
  longAdjustmentsTemplate,
  longWhyRevalueTemplate,
] as Template[];
