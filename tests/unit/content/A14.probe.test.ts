/**
 * Examiner probe for A14. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions) with plain arithmetic written here, for seeds 50 to 349 of every template; no
 * call is made into the A14 helpers or the case model. Each wrong answer is recomputed from its named
 * mistake. Each test also records which branch every seed took (wording, basis, rate, missing figure,
 * verdict) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A14';

const SEEDS = Array.from({ length: 300 }, (_, i) => 50 + i);

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

/** '₹ 1,20,000' as a number; NaN for '—' or a missing cell. */
function num(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rows = (q: Question, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
/** The amount on the row of table `t` whose first cell is `label` (column `col`); 0 when the row is absent. */
const tv = (q: Question, label: string, t = 0, col = 1) => {
  const r = rows(q, t).find((x) => x[0] === label);
  return r === undefined ? 0 : num(r[col]);
};
const has = (q: Question, label: string, t = 0) => rows(q, t).some((x) => x[0] === label);
/** The rupee amount right after `before` in the prompt text. */
const after = (s: string, before: string) => {
  const at = s.indexOf(before);
  if (at < 0) throw new Error(`no '${before}' in ${s}`);
  return num(/₹ ([\d,]+)/.exec(s.slice(at))?.[1]);
};
const round = (n: number) => Math.round(n);

function seen(branches: Set<string>, expected: string[], id: string) {
  for (const b of expected) expect(branches.has(b), `${id}: branch ${b} never seen`).toBe(true);
}

function checkSlips(q: NumericQuestion, slips: [RegExp, number][], label: string) {
  expect(q.errors.some((e) => e.key === true), `${label}: key`).toBe(true);
  for (const e of q.errors) {
    const s = slips.find(([re]) => re.test(e.mistake));
    expect(s, `${label}: unexpected mistake '${e.mistake}'`).toBeDefined();
    expect(e.value, `${label}: '${e.mistake}'`).toBe(round(s?.[1] ?? NaN));
    expect(e.value, `${label}: '${e.mistake}' equals the answer`).not.toBe(q.answer);
  }
}

const optText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The answer option reads `correct` under `read`; each wrong option is the value of its named mistake. */
function checkMcq<T>(q: McqQuestion, read: (s: string) => T, correct: T, slips: [RegExp, T][], label: string) {
  expect(read(optText(q, q.answer)), `${label}: answer`).toEqual(correct);
  expect(q.errors.some((e) => e.key === true), `${label}: key`).toBe(true);
  for (const e of q.errors) {
    const s = slips.find(([re]) => re.test(e.mistake));
    expect(s, `${label}: unexpected mistake '${e.mistake}'`).toBeDefined();
    expect(read(optText(q, e.value)), `${label}: '${e.mistake}'`).toEqual(s?.[1]);
  }
}

/** Each non-given row of the format has the value computed here; every scored label is offered. */
function checkFormat(q: FormatQuestion, want: Record<string, (number | null)[]>, label: string) {
  for (const r of q.answer) {
    if (r.given === true) continue;
    expect(want[r.label], `${label}: unexpected row ${r.label}`).toBeDefined();
    expect(r.cells.map((c) => (c === null ? null : round(c))), `${label}: ${r.label}`).toEqual((want[r.label] ?? []).map((c) => (c === null ? null : round(c))));
    expect(q.labels, `${label}: ${r.label} offered`).toContain(r.label);
  }
  expect(q.errors.some((e) => e.key === true), `${label}: key`).toBe(true);
}

// Which side of a position a printed label is on (my own classification).
const ASSET = new Set(['Cash in hand', 'Cash at bank', 'Cash and bank', 'Sundry debtors', 'Stock', 'Furniture', 'Prepaid rent']);
const LIAB = new Set(['Sundry creditors', 'Outstanding expenses', 'Bank overdraft', 'Bills payable']);
function worth(q: Question, t = 0, col = 1) {
  let a = 0;
  let l = 0;
  for (const r of rows(q, t)) {
    const label = r[0] ?? '';
    if (ASSET.has(label)) a += num(r[col]);
    else if (LIAB.has(label)) l += num(r[col]);
    else throw new Error(`unclassified ${label}`);
  }
  return { a, l, cap: a - l };
}

// Gross profit rates: '33⅓% on cost' as a fraction.
function rateOf(s: string): { f: number; basis: 'cost' | 'sales'; text: string } {
  const m = /(\d+)(⅓|⅔)?% on (cost|sales)/.exec(s);
  if (!m) throw new Error(`no rate in ${s}`);
  const f = (Number(m[1]) + (m[2] === '⅓' ? 1 / 3 : m[2] === '⅔' ? 2 / 3 : 0)) / 100;
  return { f, basis: m[3] === 'cost' ? 'cost' : 'sales', text: `${m[1]}${m[2] ?? ''}` };
}
/** A percentage option such as '16⅔%' as a fraction. */
function pctOpt(s: string): number {
  const m = /^(\d+)(⅓|⅔)?%$/.exec(s);
  if (!m) return NaN;
  return round(((Number(m[1]) + (m[2] === '⅓' ? 1 / 3 : m[2] === '⅔' ? 2 / 3 : 0)) / 100) * 1e9) / 1e9;
}
const frac = (f: number) => round(f * 1e9) / 1e9;
const cogsFrom = (sales: number, f: number, basis: 'cost' | 'sales') => (basis === 'sales' ? sales * (1 - f) : sales / (1 + f));

// ---------------------------------------------------------------- c2 statement of affairs

describe('A14 probe: statement of affairs', () => {
  it('capital-from-affairs', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.capital-from-affairs', seed);
      const s = q.prompt.text;
      const w = worth(q);
      const od = tv(q, 'Bank overdraft');
      const oe = tv(q, 'Outstanding expenses');
      const drawings = /withdrew/.test(s) ? after(s, 'withdrew') : after(s, 'drawings for the year were');
      br.add(od > 0 ? 'overdraft' : 'bank').add(/withdrew/.test(s) ? 'wording-a' : 'wording-b');
      expect(q.answer, `seed ${seed}`).toBe(w.cap);
      const key = q.errors.find((e) => e.key === true);
      expect(key?.mistake, `seed ${seed}: key`).toMatch(od > 0 ? /overdraft/ : /outstanding expenses/);
      checkSlips(q, [
        [/overdraft as an asset/, w.cap + 2 * od],
        [/outstanding expenses as an asset/, w.cap + 2 * oe],
        [/Left out the liabilities/, w.a],
        [/Deducted the drawings/, w.cap - drawings],
        [/prepaid rent/, w.cap - tv(q, 'Prepaid rent')],
      ], `seed ${seed}`);
    }
    seen(br, ['overdraft', 'bank', 'wording-a', 'wording-b'], 'capital-from-affairs');
  });

  it('mcq-capital-from-affairs', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A14.mcq-capital-from-affairs', seed);
      const adj = rows(q, 1).map((r) => r[1] ?? '').join(' ');
      const depR = Number(/depreciated by (\d+)%/.exec(adj)?.[1]);
      const provR = Number(/doubtful debts of (\d+)%/.exec(adj)?.[1]);
      br.add(`dep${depR}`).add(`prov${provR}`);
      const dep = (tv(q, 'Furniture') * depR) / 100;
      const prov = (tv(q, 'Sundry debtors') * provR) / 100;
      const cap = worth(q).cap - dep - prov;
      checkMcq(q, num, round(cap), [
        [/depreciation on furniture/, round(cap + dep)],
        [/provision for doubtful debts/, round(cap + prov)],
        [/Ignored both/, round(cap + dep + prov)],
        [/outstanding expenses as an asset/, round(cap + 2 * tv(q, 'Outstanding expenses'))],
        [/prepaid rent as a liability/, round(cap - 2 * tv(q, 'Prepaid rent'))],
      ], `seed ${seed}`);
    }
    seen(br, ['dep5', 'dep10', 'dep15', 'dep20', 'prov2', 'prov4', 'prov5'], 'mcq-capital-from-affairs');
  });

  it('format-statement-of-affairs', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A14.format-statement-of-affairs', seed);
      const adj = rows(q, 1).map((r) => r[1] ?? '').join(' ');
      const depR = Number(/depreciated by (\d+)%/.exec(adj)?.[1]);
      const provR = Number(/doubtful debts of (\d+)%/.exec(adj)?.[1]);
      br.add(/keeps incomplete records/.test(q.prompt.text) ? 'wording-a' : 'wording-b');
      const furn = tv(q, 'Furniture') * (1 - depR / 100);
      const debt = tv(q, 'Sundry debtors') * (1 - provR / 100);
      const assets = tv(q, 'Cash in hand') + tv(q, 'Cash at bank') + debt + tv(q, 'Stock') + furn + tv(q, 'Prepaid rent');
      const cap = assets - tv(q, 'Sundry creditors') - tv(q, 'Outstanding expenses');
      expect(q.conventions.join(' '), `seed ${seed}`).toMatch(/each in one row/);
      checkFormat(q, { 'Capital (balancing figure)': [cap, null], 'Sundry Debtors less Provision': [null, debt], 'Furniture less Depreciation': [null, furn], Total: [assets, assets] }, `seed ${seed}`);
    }
    seen(br, ['wording-a', 'wording-b'], 'format-statement-of-affairs');
  });

  it('tf-statement-of-affairs: verdict from the statement', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('A14.tf-statement-of-affairs', seed);
      const s = q.prompt.text;
      let want: boolean | undefined;
      const m = /assets of (₹ [\d,]+) and outside liabilities of (₹ [\d,]+)\. Its capital by the statement of affairs is (₹ [\d,]+)\./.exec(s);
      if (m) {
        want = num(m[1]) - num(m[2]) === num(m[3]);
        br.add(`figures-${want}`);
      } else {
        // An overdraft is a liability; capital balances the statement; the statement rests partly on estimates.
        const RULES: [RegExp, boolean, string][] = [
          [/overdraft is shown on the liabilities side/, true, 'overdraft'],
          [/overdraft is shown on the assets side/, false, 'overdraft'],
          [/the capital is the balancing figure/, true, 'balancing'],
          [/capital is copied from the capital account/, false, 'balancing'],
          [/drawn up partly from estimates/, true, 'estimates'],
          [/from the balances of a complete ledger/, false, 'estimates'],
        ];
        const hit = RULES.find(([re]) => re.test(s));
        want = hit?.[1];
        br.add(`${hit?.[2]}-${want}`);
      }
      expect(want, `seed ${seed}: unrecognised ${s}`).toBeDefined();
      expect(q.answer, `seed ${seed}`).toBe(want);
      expect(q.errors[0]?.value, `seed ${seed}`).toBe(!q.answer);
    }
    seen(br, ['figures-true', 'figures-false', 'overdraft-true', 'overdraft-false', 'balancing-true', 'balancing-false', 'estimates-true', 'estimates-false'], 'tf-statement-of-affairs');
  });
});

// ---------------------------------------------------------------- c3 capital comparison

describe('A14 probe: capital comparison', () => {
  const L_OPEN = 'Capital at the beginning of the year';
  const L_CLOSE = 'Capital at the end of the year';
  const L_DRAW = 'Drawings during the year';
  const L_ADD = 'Additional capital introduced';

  it('profit-by-capital-comparison', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.profit-by-capital-comparison', seed);
      br.add(/single entry system/.test(q.prompt.text) ? 'wording-a' : 'wording-b');
      const [o, c, d, a] = [tv(q, L_OPEN), tv(q, L_CLOSE), tv(q, L_DRAW), tv(q, L_ADD)];
      const p = c + d - a - o;
      expect(q.answer, `seed ${seed}`).toBe(p);
      checkSlips(q, [
        [/Did not add back the drawings/, c - a - o],
        [/Did not deduct the additional capital/, c + d - o],
        [/Deducted the drawings and added/, c - d + a - o],
        [/change in capital/, c - o],
      ], `seed ${seed}`);
    }
    seen(br, ['wording-a', 'wording-b'], 'profit-by-capital-comparison');
  });

  it('opening-capital-from-profit', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.opening-capital-from-profit', seed);
      const s = q.prompt.text;
      const close = worth(q).cap;
      const profit = after(s, 'profit for the year was');
      const monthly = after(s, 'withdrew');
      const add = after(s, 'Additional capital of');
      br.add(has(q, 'Prepaid rent') ? 'extra' : 'plain');
      // Closing capital = opening + profit + fresh capital - drawings.
      const open = close - profit - add + 12 * monthly;
      expect(q.answer, `seed ${seed}`).toBe(open);
      checkSlips(q, [
        [/Added the profit/, close + profit - add + 12 * monthly],
        [/one month only/, close - profit - add + monthly],
        [/Did not deduct the additional capital/, close - profit + 12 * monthly],
        [/Gave the closing capital/, close],
      ], `seed ${seed}`);
    }
    seen(br, ['extra', 'plain'], 'opening-capital-from-profit');
  });

  it('profit-from-two-statements', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.profit-from-two-statements', seed);
      const s = q.prompt.text;
      const d = after(s, 'withdrew');
      const add = after(s, 'further capital of');
      const w0 = worth(q, 0, 1);
      const w1 = worth(q, 0, 2);
      const p = w1.cap + d - add - w0.cap;
      expect(q.answer, `seed ${seed}`).toBe(p);
      const cr0 = tv(q, 'Sundry creditors', 0, 1);
      const cr1 = tv(q, 'Sundry creditors', 0, 2);
      checkSlips(q, [
        [/Did not add back the drawings/, p - d],
        [/assets only/, w1.a - w0.a + d - add],
        [/further capital/, p + add],
        [/creditors as an asset/, w1.cap + 2 * cr1 + d - add - (w0.cap + 2 * cr0)],
      ], `seed ${seed}`);
    }
  });

  it('format-statement-of-profit', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A14.format-statement-of-profit', seed);
      const s = q.prompt.text;
      const close = worth(q).cap;
      const draw = 12 * after(s, 'withdrew') + after(s, 'took goods costing');
      const add = after(s, 'additional capital of');
      const open = after(s, 'was');
      expect(q.answer.map((r) => r.label), `seed ${seed}`).toEqual([
        'Capital at the end of the year',
        'Add: Drawings during the year',
        'Less: Additional capital introduced',
        'Adjusted capital at the end of the year',
        'Less: Capital at the beginning of the year',
        'Profit for the year',
      ]);
      expect(q.answer[2]?.cells[0], `seed ${seed}`).toBe(add);
      expect(q.answer[4]?.cells[0], `seed ${seed}`).toBe(open);
      checkFormat(q, {
        'Capital at the end of the year': [close],
        'Add: Drawings during the year': [draw],
        'Adjusted capital at the end of the year': [close + draw - add],
        'Profit for the year': [close + draw - add - open],
      }, `seed ${seed}`);
    }
  });

  it('mcq-capital-comparison', () => {
    const br = new Set<string>();
    const res = (s: string) => {
      const m = /^(Profit|Loss) of (₹ [\d,]+)$/.exec(s);
      return m ? (m[1] === 'Profit' ? 1 : -1) * num(m[2]) : NaN;
    };
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A14.mcq-capital-comparison', seed);
      const [o, c, d, a] = [tv(q, L_OPEN), tv(q, L_CLOSE), tv(q, L_DRAW), tv(q, L_ADD)];
      const r = c + d - a - o;
      br.add(r > 0 ? 'profit' : 'loss');
      checkMcq(q, res, r, [
        [/Did not add back the drawings/, c - a - o],
        [/Did not deduct the additional capital/, c + d - o],
        [/Deducted the drawings and added/, c - d + a - o],
        [/wrong way round/, -r],
      ], `seed ${seed}`);
    }
    seen(br, ['profit', 'loss'], 'mcq-capital-comparison');
  });

  it('profit-after-adjustments: interest on capital charged, as the convention states', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.profit-after-adjustments', seed);
      expect(q.conventions, `seed ${seed}`).toContain('Interest on capital is charged in arriving at the net profit.');
      const adj = rows(q, 1).map((r) => r[1] ?? '');
      const depR = num(/by (\d+)%/.exec(adj[0] ?? '')?.[1]);
      const provR = num(/of (\d+)%/.exec(adj[1] ?? '')?.[1]);
      const out = num(/Salaries of (₹ [\d,]+)/.exec(adj[2] ?? '')?.[1]);
      const monthly = num(/withdrew (₹ [\d,]+) a month/.exec(adj[3] ?? '')?.[1]);
      const ioc = num(/at (\d+)% a year/.exec(adj[4] ?? '')?.[1]);
      const open = worth(q, 0, 1).cap;
      const dep = (tv(q, 'Furniture', 0, 2) * depR) / 100;
      const prov = (tv(q, 'Sundry debtors', 0, 2) * provR) / 100;
      const closeRaw = worth(q, 0, 2).cap;
      const close = closeRaw - dep - prov - out;
      const interest = (open * ioc) / 100;
      const np = close + 12 * monthly - open - interest;
      expect(q.answer, `seed ${seed}`).toBe(round(np));
      checkSlips(q, [
        [/Did not apply the adjustments/, closeRaw + 12 * monthly - open - interest],
        [/interest on capital/, np + interest],
        [/one month’s drawings/, close + monthly - open - interest],
        [/outstanding salaries/, np + out],
      ], `seed ${seed}`);
    }
  });
});

// ---------------------------------------------------------------- c4, c5 total accounts

describe('A14 probe: total accounts', () => {
  it('credit-sales-from-debtors', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.credit-sales-from-debtors', seed);
      const [open, close, cash, disc, ret, bad, cashS] = ['Debtors on 1 April', 'Debtors on 31 March', 'Cash received from debtors', 'Discount allowed', 'Sales returns', 'Bad debts written off', 'Cash sales'].map((l) => tv(q, l));
      const cs = (cash ?? 0) + (disc ?? 0) + (ret ?? 0) + (bad ?? 0) + (close ?? 0) - (open ?? 0);
      expect(q.answer, `seed ${seed}`).toBe(cs);
      checkSlips(q, [
        [/only the cash received/, (cash ?? 0) + (close ?? 0) - (open ?? 0)],
        [/Added the cash sales/, cs + (cashS ?? 0)],
        [/opening debtors on the credit side/, cs + 2 * (open ?? 0)],
        [/closing debtors on the debit side/, cs - 2 * (close ?? 0)],
      ], `seed ${seed}`);
    }
  });

  it('cash-from-debtors', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.cash-from-debtors', seed);
      const g = (l: string) => tv(q, l);
      const creditS = g('Total sales (cash and credit)') - g('Cash sales');
      const others = g('Discount allowed') + g('Sales returns') + g('Bad debts written off');
      const br = g('Bills receivable received from debtors');
      const cash = g('Debtors on 1 April') + creditS - others - br - g('Debtors on 31 March');
      expect(q.answer, `seed ${seed}`).toBe(cash);
      checkSlips(q, [
        [/total sales instead/, cash + g('Cash sales')],
        [/Left out the bills receivable/, cash + br],
        [/discount, returns and bad debts/, cash + others],
        [/Swapped the opening and closing/, g('Debtors on 31 March') + creditS - others - br - g('Debtors on 1 April')],
      ], `seed ${seed}`);
    }
  });

  it('format-total-debtors', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A14.format-total-debtors', seed);
      const g = (l: string) => tv(q, l);
      const creditS = g('Total sales (cash and credit)') - g('Cash sales');
      const dr = g('Debtors on 1 April') + creditS;
      const others = g('Discount allowed') + g('Sales returns') + g('Bad debts written off');
      const want: Record<string, (number | null)[]> = { 'To Credit Sales': [creditS, null], Total: [dr, dr] };
      if (has(q, 'Debtors on 31 March')) {
        br.add('cash');
        want['By Cash and Bank'] = [null, dr - others - g('Debtors on 31 March')];
      } else {
        br.add('close');
        want['By Balance c/d'] = [null, dr - others - g('Cash received from debtors')];
      }
      expect(q.conventions.join(' '), `seed ${seed}`).toMatch(/one row, By Cash and Bank/);
      checkFormat(q, want, `seed ${seed}`);
    }
    seen(br, ['cash', 'close'], 'format-total-debtors');
  });

  it('credit-sales-via-bills', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.credit-sales-via-bills', seed);
      const g = (l: string) => tv(q, l);
      // Bills receivable account: opening + received = collected + dishonoured + closing.
      const brIn = g('Bills receivable collected on maturity') + g('Bills receivable dishonoured') + g('Bills receivable on 31 March') - g('Bills receivable on 1 April');
      const dis = g('Bills receivable dishonoured');
      const crSide = g('Cash received from debtors') + g('Discount allowed') + g('Sales returns') + g('Bad debts written off') + brIn + g('Debtors on 31 March');
      const cs = crSide - g('Debtors on 1 April') - dis;
      expect(q.answer, `seed ${seed}`).toBe(cs);
      checkSlips(q, [
        [/bills received out/, cs - brIn],
        [/dishonoured bills back/, cs + dis],
        [/bills collected as the bills received/, cs - brIn + g('Bills receivable collected on maturity')],
        [/opening debtors on the credit side/, cs + 2 * g('Debtors on 1 April')],
      ], `seed ${seed}`);
    }
  });

  it('credit-purchases-from-creditors', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.credit-purchases-from-creditors', seed);
      const g = (l: string) => tv(q, l);
      const reduce = g('Discount received') + g('Purchases returns') + g('Bills payable accepted');
      const cp = g('Cash paid to creditors') + reduce + g('Creditors on 31 March') - g('Creditors on 1 April');
      expect(q.answer, `seed ${seed}`).toBe(cp);
      checkSlips(q, [
        [/Left out the bills payable/, cp - g('Bills payable accepted')],
        [/Added the cash purchases/, cp + g('Cash purchases')],
        [/opening creditors on the debit side/, cp + 2 * g('Creditors on 1 April')],
        [/only the cash paid/, cp - reduce],
      ], `seed ${seed}`);
    }
  });

  it('format-total-creditors', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A14.format-total-creditors', seed);
      const g = (l: string) => tv(q, l);
      const creditP = g('Total purchases (cash and credit)') - g('Cash purchases');
      const cr = g('Creditors on 1 April') + creditP;
      const others = g('Discount received') + g('Purchases returns') + g('Bills payable accepted');
      const want: Record<string, (number | null)[]> = { 'By Credit Purchases': [null, creditP], Total: [cr, cr] };
      if (has(q, 'Creditors on 31 March')) {
        br.add('paid');
        want['To Cash and Bank'] = [cr - others - g('Creditors on 31 March'), null];
      } else {
        br.add('close');
        want['To Balance c/d'] = [cr - others - g('Cash paid to creditors'), null];
      }
      checkFormat(q, want, `seed ${seed}`);
    }
    seen(br, ['paid', 'close'], 'format-total-creditors');
  });

  it('total-purchases-via-bills', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.total-purchases-via-bills', seed);
      const g = (l: string) => tv(q, l);
      // Bills payable account: met + closing = opening + accepted.
      const acc = g('Bills payable met on maturity') + g('Bills payable on 31 March') - g('Bills payable on 1 April');
      const cp = g('Cash paid to creditors') + g('Discount received') + g('Purchases returns') + acc + g('Creditors on 31 March') - g('Creditors on 1 April');
      const total = cp + g('Cash purchases');
      expect(q.answer, `seed ${seed}`).toBe(total);
      checkSlips(q, [
        [/bills accepted out/, total - acc],
        [/credit purchases only/, cp],
        [/bills met as the bills accepted/, total - acc + g('Bills payable met on maturity')],
        [/opening creditors on the debit side/, total + 2 * g('Creditors on 1 April')],
      ], `seed ${seed}`);
    }
  });

  it('tf-total-accounts: verdict from my own side rules; the reason is one sentence', () => {
    const br = new Set<string>();
    const DR_TD = ['Credit sales', 'Bills receivable dishonoured'];
    const CR_TD = ['Cash received from debtors', 'Discount allowed to debtors', 'Sales returns', 'Bad debts written off', 'Bills receivable received from debtors'];
    const CR_TC = ['Credit purchases', 'Bills payable dishonoured'];
    const DR_TC = ['Cash paid to creditors', 'Discount received from creditors', 'Purchases returns', 'Bills payable accepted'];
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('A14.tf-total-accounts', seed);
      const s = q.prompt.text;
      let want: boolean;
      const m = /\n\n(.+), ₹ [\d,]+ in the records of .+, is entered on the (debit|credit) side of the Total (Debtors|Creditors) Account\.$/.exec(s);
      if (m) {
        const item = m[1] ?? '';
        const place = DR_TD.includes(item) ? 'Debtors-debit' : CR_TD.includes(item) ? 'Debtors-credit' : CR_TC.includes(item) ? 'Creditors-credit' : DR_TC.includes(item) ? 'Creditors-debit' : 'unknown';
        expect(place, `seed ${seed}: ${item}`).not.toBe('unknown');
        want = place === `${m[3]}-${m[2]}`;
        br.add(`side-${want}`);
      } else {
        want = /can be found as the balancing figure/.test(s);
        br.add(`balancing-${want}`);
      }
      expect(q.answer, `seed ${seed}`).toBe(want);
      expect(q.reason.split('. ').length, `seed ${seed}: one sentence`).toBe(1);
    }
    seen(br, ['side-true', 'side-false', 'balancing-true', 'balancing-false'], 'tf-total-accounts');
  });

  it('mcq-control-account-side: every item, with bills dishonoured on the side that restores the debt', () => {
    const want: Record<string, string> = {
      'Credit sales': 'Debit side of the Total Debtors Account',
      'Bills receivable dishonoured': 'Debit side of the Total Debtors Account',
      'Cash received from debtors': 'Credit side of the Total Debtors Account',
      'Discount allowed to debtors': 'Credit side of the Total Debtors Account',
      'Sales returns': 'Credit side of the Total Debtors Account',
      'Bad debts written off': 'Credit side of the Total Debtors Account',
      'Bills receivable received from debtors': 'Credit side of the Total Debtors Account',
      'Credit purchases': 'Credit side of the Total Creditors Account',
      'Bills payable dishonoured': 'Credit side of the Total Creditors Account',
      'Cash paid to creditors': 'Debit side of the Total Creditors Account',
      'Discount received from creditors': 'Debit side of the Total Creditors Account',
      'Purchases returns': 'Debit side of the Total Creditors Account',
      'Bills payable accepted': 'Debit side of the Total Creditors Account',
    };
    const items = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A14.mcq-control-account-side', seed);
      const item = /\n\n(.+): ₹ [\d,]+$/.exec(q.prompt.text)?.[1] ?? '';
      items.add(item);
      expect(optText(q, q.answer), `seed ${seed}: ${item}`).toBe(want[item]);
      const key = q.errors.find((e) => e.key === true);
      const w = want[item] ?? '';
      const flipped = w.startsWith('Debit') ? w.replace('Debit', 'Credit') : w.replace('Credit', 'Debit');
      expect(optText(q, key?.value ?? ''), `seed ${seed}: key is the wrong side`).toBe(flipped);
    }
    for (const k of Object.keys(want)) expect(items.has(k), `item ${k} never seen`).toBe(true);
  });
});

// ---------------------------------------------------------------- c6 cash

describe('A14 probe: cash and bank', () => {
  it('closing-cash-balance', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.closing-cash-balance', seed);
      const g = (l: string) => tv(q, l);
      const rec = g('Opening balance') + g('Cash sales') + g('Capital introduced') + g('Received from debtors');
      const pay = g('Expenses paid') + g('Furniture bought') + g('Paid to creditors') + g('Drawings');
      const close = rec - pay;
      expect(q.answer, `seed ${seed}`).toBe(close);
      checkSlips(q, [
        [/Left out the opening balance/, close - g('Opening balance')],
        [/Did not deduct the drawings/, close + g('Drawings')],
        [/capital introduced as a payment/, close - 2 * g('Capital introduced')],
        [/furniture bought/, close + g('Furniture bought')],
      ], `seed ${seed}`);
    }
  });

  it('missing-cash-item: every missing item, verb agreeing with it', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.missing-cash-item', seed);
      const s = q.prompt.text;
      const what = /The (cash sales|drawings|cash paid to creditors) for the year (were|was) not recorded/.exec(s);
      expect(what, `seed ${seed}`).not.toBeNull();
      const item = what?.[1] ?? '';
      br.add(item);
      expect(what?.[2], `seed ${seed}: verb`).toBe(item === 'cash paid to creditors' ? 'was' : 'were');
      const g = (l: string) => tv(q, l);
      const openT = g('Cash in hand on 1 April') + g('Cash at bank on 1 April');
      const closeT = g('Cash in hand on 31 March') + g('Cash at bank on 31 March');
      const rec = g('Cash sales') + g('Received from debtors');
      const pay = g('Paid to creditors') + g('Expenses paid') + g('Drawings');
      const receipt = item === 'cash sales';
      const x = receipt ? pay + closeT - openT - rec : openT + rec - pay - closeT;
      expect(q.answer, `seed ${seed}`).toBe(x);
      const cashOnly = receipt ? pay + g('Cash in hand on 31 March') - g('Cash in hand on 1 April') - rec : g('Cash in hand on 1 April') + rec - pay - g('Cash in hand on 31 March');
      checkSlips(q, receipt
        ? [
            [/Ignored the closing balance/, pay - openT - rec],
            [/Ignored the opening balance/, pay + closeT - rec],
            [/cash in hand balances only/, cashOnly],
            [/closing balance on the receipts side/, pay - closeT - openT - rec],
          ]
        : [
            [/Ignored the closing balance/, openT + rec - pay],
            [/Ignored the opening balance/, rec - pay - closeT],
            [/cash in hand balances only/, cashOnly],
            [/closing balance on the receipts side/, openT + rec - pay + closeT],
          ], `seed ${seed}`);
    }
    seen(br, ['cash sales', 'drawings', 'cash paid to creditors'], 'missing-cash-item');
  });

  it('format-cash-summary', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A14.format-cash-summary', seed);
      const d = (l: string) => tv(q, l, 0);
      const c = (l: string) => tv(q, l, 1);
      const received = d('Debtors on 1 April') + d('Credit sales') - d('Discount allowed') - d('Debtors on 31 March');
      const paid = d('Creditors on 1 April') + d('Credit purchases') - d('Discount received') - d('Creditors on 31 March');
      const dr = c('Cash and bank balance on 1 April') + c('Cash sales') + received;
      const drawings = dr - paid - c('Expenses paid') - c('Cash and bank balance on 31 March');
      checkFormat(q, { 'To Received from Debtors': [received, null], 'By Paid to Creditors': [null, paid], 'By Drawings': [null, drawings], Total: [dr, dr] }, `seed ${seed}`);
    }
  });
});

// ---------------------------------------------------------------- c7 gross profit ratio

describe('A14 probe: gross profit ratio', () => {
  it('cogs-from-margin', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.cogs-from-margin', seed);
      const s = q.prompt.text;
      const r = rateOf(s);
      br.add(`${r.text}-${r.basis}`);
      const sales = after(s, 'were');
      const cogs = cogsFrom(sales, r.f, r.basis);
      expect(q.answer, `seed ${seed}`).toBe(round(cogs));
      checkSlips(q, [
        [/Treated the profit as on/, cogsFrom(sales, r.f, r.basis === 'cost' ? 'sales' : 'cost')],
        [/Gave the gross profit/, sales - cogs],
        [/Added the profit to sales/, sales * (1 + r.f)],
      ], `seed ${seed}`);
    }
    // 50% on sales never appears: the gross profit then equals the cost of goods sold, so that slip cannot be told from the answer.
    for (const t of ['20', '25', '33⅓', '50']) seen(br, [`${t}-cost`], 'cogs-from-margin');
    for (const t of ['20', '25', '33⅓']) seen(br, [`${t}-sales`], 'cogs-from-margin');
    expect(br.has('50-sales')).toBe(false);
  });

  it('mcq-sales-from-cost', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A14.mcq-sales-from-cost', seed);
      const s = q.prompt.text;
      const r = rateOf(s);
      br.add(`${r.text}-${r.basis}`);
      const cost = after(s, 'was');
      const salesOf = (b: 'cost' | 'sales') => (b === 'cost' ? cost * (1 + r.f) : cost / (1 - r.f));
      const sales = salesOf(r.basis);
      checkMcq(q, num, round(sales), [
        [/Treated the profit as on/, round(salesOf(r.basis === 'cost' ? 'sales' : 'cost'))],
        [/Gave the gross profit/, round(sales - cost)],
        [/Deducted the profit from the cost/, round(cost * (1 - r.f))],
      ], `seed ${seed}`);
    }
    // 50% on cost never appears: the gross profit then equals cost less the profit, so two options would coincide.
    for (const t of ['20', '25', '33⅓', '50']) seen(br, [`${t}-sales`], 'mcq-sales-from-cost');
    for (const t of ['20', '25', '33⅓']) seen(br, [`${t}-cost`], 'mcq-sales-from-cost');
    expect(br.has('50-cost')).toBe(false);
  });

  it('mcq-markup-to-margin: both directions, thirds printed exactly', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A14.mcq-markup-to-margin', seed);
      const s = q.prompt.text;
      const r = rateOf(s);
      const forward = r.basis === 'cost';
      expect(s, `seed ${seed}`).toMatch(forward ? /percentage of sales\?$/ : /percentage of cost\?$/);
      br.add(`${r.text}-${r.basis}`);
      const f = r.f;
      const correct = forward ? f / (1 + f) : f / (1 - f);
      checkMcq(q, pctOpt, frac(correct), [
        [/Gave the same percentage/, frac(f)],
        [/Converted the wrong way/, frac(forward ? f / (1 - f) : f / (1 + f))],
        [/cost as a percentage of sales/, frac(forward ? 1 / (1 + f) : 1 - f)],
      ], `seed ${seed}`);
      for (const o of q.options) expect(o.text, `seed ${seed}`).toMatch(/^\d+(⅓|⅔)?%$/);
    }
    seen(br, ['20-cost', '25-cost', '33⅓-cost', '50-cost', '20-sales', '25-sales', '33⅓-sales'], 'mcq-markup-to-margin');
  });

  it('tf-margin-markup: verdicts both ways for both statements', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('A14.tf-margin-markup', seed);
      const s = q.prompt.text;
      let want: boolean;
      let m = /gross profit of (\d+(?:⅓|⅔)?%) on cost\. This is the same as a gross profit of (\d+(?:⅓|⅔)?%) on sales\./.exec(s);
      if (m) {
        const f = pctOpt(m[1] ?? '');
        want = Math.abs(pctOpt(m[2] ?? '') - f / (1 + f)) < 1e-6;
        br.add(`convert-${want}`);
      } else {
        m = /sold goods for (₹ [\d,]+) at a gross profit of (\d+(?:⅓|⅔)?%) on sales\. Its cost of goods sold was (₹ [\d,]+)\./.exec(s);
        expect(m, `seed ${seed}`).not.toBeNull();
        want = Math.abs(num(m?.[1]) * (1 - pctOpt(m?.[2] ?? '')) - num(m?.[3])) < 0.5;
        br.add(`cogs-${want}`);
      }
      expect(q.answer, `seed ${seed}`).toBe(want);
    }
    seen(br, ['convert-true', 'convert-false', 'cogs-true', 'cogs-false'], 'tf-margin-markup');
  });

  it('closing-stock-by-gp: fire and count, both bases', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.closing-stock-by-gp', seed);
      const s = q.prompt.text;
      const r = rateOf(s);
      br.add(`${/destroyed by fire/.test(s) ? 'fire' : 'count'}-${r.basis}`);
      const open = tv(q, 'Stock on 1 April');
      const purch = tv(q, 'Purchases');
      const sales = tv(q, 'Sales');
      const cogs = cogsFrom(sales, r.f, r.basis);
      const close = open + purch - cogs;
      expect(q.answer, `seed ${seed}`).toBe(round(close));
      checkSlips(q, [
        [/Treated the profit as on/, open + purch - cogsFrom(sales, r.f, r.basis === 'cost' ? 'sales' : 'cost')],
        [/Left out the opening stock/, purch - cogs],
        [/sales at selling price/, open + purch - sales],
        [/gross profit instead/, open + purch - (sales - cogs)],
      ], `seed ${seed}`);
    }
    seen(br, ['fire-cost', 'fire-sales', 'count-cost', 'count-sales'], 'closing-stock-by-gp');
  });

  it('purchases-by-gp', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.purchases-by-gp', seed);
      const r = rateOf(q.prompt.text);
      br.add(r.basis);
      const g = (l: string) => tv(q, l);
      const sales = g('Cash sales') + g('Credit sales');
      const total = cogsFrom(sales, r.f, r.basis) + g('Stock on 31 March') - g('Stock on 1 April');
      const credit = total - g('Cash purchases');
      expect(q.answer, `seed ${seed}`).toBe(round(credit));
      checkSlips(q, [
        [/Treated the profit as on/, cogsFrom(sales, r.f, r.basis === 'cost' ? 'sales' : 'cost') + g('Stock on 31 March') - g('Stock on 1 April') - g('Cash purchases')],
        [/Did not deduct the cash purchases/, total],
        [/Swapped the opening and closing/, cogsFrom(sales, r.f, r.basis) - g('Stock on 31 March') + g('Stock on 1 April') - g('Cash purchases')],
        [/credit sales only/, cogsFrom(g('Credit sales'), r.f, r.basis) + g('Stock on 31 March') - g('Stock on 1 April') - g('Cash purchases')],
      ], `seed ${seed}`);
    }
    seen(br, ['cost', 'sales'], 'purchases-by-gp');
  });
});

// ---------------------------------------------------------------- c8 conversion

/** My own reading of a conversion case: balances, cash summary, other information. */
function caseOf(q: Question) {
  const b = (l: string, col: 1 | 2) => tv(q, l, 0, col);
  const c = (l: string) => tv(q, l, 1);
  const info = rows(q, 2).map((r) => r[1] ?? '').join(' ');
  const amt = (re: RegExp) => num(re.exec(info)?.[1]);
  const discA = amt(/Discount allowed to debtors: (₹ [\d,]+)/);
  const bad = amt(/Bad debts written off: (₹ [\d,]+)/);
  const discR = amt(/Discount received from creditors: (₹ [\d,]+)/);
  const depRate = num(/Depreciate furniture by (\d+)%/.exec(info)?.[1]);
  const openCapital = b('Cash and bank', 1) + b('Sundry debtors', 1) + b('Stock', 1) + b('Furniture', 1) - b('Sundry creditors', 1);
  const creditSales = c('Received from debtors') + discA + bad + b('Sundry debtors', 2) - b('Sundry debtors', 1);
  const creditPurchases = c('Paid to creditors') + discR + b('Sundry creditors', 2) - b('Sundry creditors', 1);
  const receipts = b('Cash and bank', 1) + c('Cash sales') + c('Received from debtors');
  const payments = c('Paid to creditors') + c('Cash purchases') + c('Wages') + c('Salaries') + c('Rent') + c('Drawings');
  const closeCash = receipts - payments;
  const sales = c('Cash sales') + creditSales;
  const purchases = c('Cash purchases') + creditPurchases;
  const gp = sales + b('Stock', 2) - b('Stock', 1) - purchases - c('Wages');
  const dep = (b('Furniture', 1) * depRate) / 100;
  const np = gp + discR - c('Salaries') - c('Rent') - discA - bad - dep;
  const closeCapital = openCapital + np - c('Drawings');
  return { b, c, discA, bad, discR, depRate, dep, openCapital, creditSales, creditPurchases, closeCash, sales, purchases, gp, np, closeCapital };
}

describe('A14 probe: conversion', () => {
  it('entry-opening-entry', () => {
    const ACC: Record<string, string> = { 'Cash at bank': 'Bank A/c', 'Sundry debtors': 'Sundry Debtors A/c', Stock: 'Stock A/c', Furniture: 'Furniture A/c', 'Sundry creditors': 'Sundry Creditors A/c', 'Bills payable': 'Bills Payable A/c' };
    const key = (ls: EntryLine[]) => ls.map((l) => `${l.account}|${l.side}|${round(l.amount)}`).sort().join(';');
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<EntryQuestion>('A14.entry-opening-entry', seed);
      const assets: EntryLine[] = [];
      const liabs: EntryLine[] = [];
      for (const [label = '', cell] of rows(q)) {
        const acc = ACC[label];
        expect(acc, `seed ${seed}: ${label}`).toBeDefined();
        (ASSET.has(label) ? assets : liabs).push({ account: acc ?? '', side: ASSET.has(label) ? 'dr' : 'cr', amount: num(cell) });
      }
      br.add(has(q, 'Bills payable') ? 'with-bills' : 'no-bills');
      const A = assets.reduce((s, l) => s + l.amount, 0);
      const Lt = liabs.reduce((s, l) => s + l.amount, 0);
      const want = [...assets, ...liabs, { account: 'Capital A/c', side: 'cr' as const, amount: A - Lt }];
      expect(key(q.answer), `seed ${seed}`).toBe(key(want));
      const rev = (ls: EntryLine[]) => ls.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) }));
      const slips: [RegExp, EntryLine[]][] = [
        [/Debited the liabilities/, [...assets, ...liabs.map((l) => ({ ...l, side: 'dr' as const })), { account: 'Capital A/c', side: 'cr', amount: A + Lt }]],
        [/Left out the liabilities/, [...assets, { account: 'Capital A/c', side: 'cr', amount: A }]],
        [/Reversed the entry/, rev(want)],
      ];
      for (const e of q.errors) {
        const s = slips.find(([re]) => re.test(e.mistake));
        expect(s, `seed ${seed}: '${e.mistake}'`).toBeDefined();
        expect(key(e.value), `seed ${seed}: '${e.mistake}'`).toBe(key(s?.[1] ?? []));
      }
    }
    seen(br, ['with-bills', 'no-bills'], 'entry-opening-entry');
  });

  it('format-trading-incomplete', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A14.format-trading-incomplete', seed);
      const k = caseOf(q);
      const dr = k.b('Stock', 1) + k.purchases + k.c('Wages') + k.gp;
      checkFormat(q, { 'To Purchases': [k.purchases, null], 'To Gross Profit c/d': [k.gp, null], 'By Sales': [null, k.sales], Total: [dr, dr] }, `seed ${seed}`);
    }
  });

  it('net-profit-conversion', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A14.net-profit-conversion', seed);
      const k = caseOf(q);
      expect(q.answer, `seed ${seed}`).toBe(round(k.np));
      const gpCredit = k.creditSales + k.b('Stock', 2) - k.b('Stock', 1) - k.creditPurchases - k.c('Wages');
      checkSlips(q, [
        [/depreciation on furniture/, k.np + k.dep],
        [/only the credit sales and credit purchases/, gpCredit + k.discR - k.c('Salaries') - k.c('Rent') - k.discA - k.bad - k.dep],
        [/drawings as an expense/, k.np - k.c('Drawings')],
        [/discount allowed and the bad debts/, k.np + k.discA + k.bad],
      ], `seed ${seed}`);
      // The capital comparison on the same case gives the same profit.
      const closeAssets = k.b('Furniture', 1) - k.dep + k.b('Stock', 2) + k.b('Sundry debtors', 2) + k.closeCash;
      expect(round(closeAssets - k.b('Sundry creditors', 2) + k.c('Drawings') - k.openCapital), `seed ${seed}: two methods agree`).toBe(round(k.np));
    }
  });

  it('set-missing-figures', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('A14.set-missing-figures', seed);
      const k = caseOf(q);
      const want = [k.openCapital, k.creditSales, k.creditPurchases, k.closeCash];
      q.items.forEach((x, i) => {
        expect(x.kind, `seed ${seed} #${i + 1}`).toBe('numeric');
        expect((x as NumericQuestion).answer, `seed ${seed} #${i + 1}`).toBe(round(want[i] ?? NaN));
      });
      const [a, b, c, d] = q.items as NumericQuestion[];
      const opAssets = k.b('Cash and bank', 1) + k.b('Sundry debtors', 1) + k.b('Stock', 1) + k.b('Furniture', 1);
      checkSlips(a as NumericQuestion, [[/Left out the opening creditors/, opAssets], [/creditors as if/, opAssets + k.b('Sundry creditors', 1)], [/opening stock/, k.openCapital - k.b('Stock', 1)]], `seed ${seed} (a)`);
      checkSlips(b as NumericQuestion, [[/discount allowed and the bad debts/, k.creditSales - k.discA - k.bad], [/Added the cash sales/, k.creditSales + k.c('Cash sales')], [/opening debtors on the credit side/, k.creditSales + 2 * k.b('Sundry debtors', 1)]], `seed ${seed} (b)`);
      checkSlips(c as NumericQuestion, [[/discount received/, k.creditPurchases - k.discR], [/Added the cash purchases/, k.creditPurchases + k.c('Cash purchases')], [/opening creditors on the debit side/, k.creditPurchases + 2 * k.b('Sundry creditors', 1)]], `seed ${seed} (c)`);
      checkSlips(d as NumericQuestion, [[/opening balance/, k.closeCash - k.b('Cash and bank', 1)], [/drawings/, k.closeCash + k.c('Drawings')], [/cash purchases/, k.closeCash + k.c('Cash purchases')]], `seed ${seed} (d)`);
      expect(q.items.reduce((s, x) => s + x.marks, 0)).toBe(q.marks);
    }
  });

  it('set-final-accounts-incomplete: every part, the layout conventions stated', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('A14.set-final-accounts-incomplete', seed);
      const k = caseOf(q);
      const conv = q.conventions.join(' ');
      expect(conv, `seed ${seed}`).toMatch(/cash and credit sales in one row/);
      expect(conv, `seed ${seed}`).toMatch(/capital as one closing figure/);
      const [a, b, c, d, e, f] = q.items;
      expect((a as NumericQuestion).answer, `seed ${seed} (a)`).toBe(k.openCapital);
      const tdDr = k.b('Sundry debtors', 1) + k.creditSales;
      checkFormat(b as FormatQuestion, { 'To Credit Sales': [k.creditSales, null], Total: [tdDr, tdDr] }, `seed ${seed} (b)`);
      const tcCr = k.b('Sundry creditors', 1) + k.creditPurchases;
      checkFormat(c as FormatQuestion, { 'By Credit Purchases': [null, k.creditPurchases], Total: [tcCr, tcCr] }, `seed ${seed} (c)`);
      const trDr = k.b('Stock', 1) + k.purchases + k.c('Wages') + k.gp;
      checkFormat(d as FormatQuestion, { 'To Purchases': [k.purchases, null], 'To Gross Profit c/d': [k.gp, null], 'By Sales': [null, k.sales], Total: [trDr, trDr] }, `seed ${seed} (d)`);
      const plCr = k.gp + k.discR;
      checkFormat(e as FormatQuestion, { 'To Depreciation on Furniture': [k.dep, null], 'To Net Profit transferred to Capital': [k.np, null], 'By Gross Profit b/d': [null, k.gp], Total: [plCr, plCr] }, `seed ${seed} (e)`);
      const bsTotal = k.closeCapital + k.b('Sundry creditors', 2);
      const assets = k.b('Furniture', 1) - k.dep + k.b('Stock', 2) + k.b('Sundry debtors', 2) + k.closeCash;
      expect(round(assets), `seed ${seed}: balance sheet agrees`).toBe(round(bsTotal));
      checkFormat(f as FormatQuestion, { Capital: [k.closeCapital, null], 'Furniture less Depreciation': [null, k.b('Furniture', 1) - k.dep], 'Cash and Bank': [null, k.closeCash], Total: [bsTotal, bsTotal] }, `seed ${seed} (f)`);
      expect(q.items.every((x) => x.id.startsWith('gen:A14.set-final-accounts-incomplete:2:'))).toBe(true);
    }
  });
});

// ---------------------------------------------------------------- theory and long answers

describe('A14 probe: theory', () => {
  it('tf-single-entry and mcq-single-entry: verdicts from my own reading', () => {
    const br = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('A14.tf-single-entry', seed);
      const s = q.prompt.text.split('\n\n')[1] ?? '';
      // Single entry: cash book and personal accounts only, no trial balance, profit by comparing capitals, incomplete.
      const RULES: [RegExp, boolean, string][] = [
        [/but no real or nominal accounts/, true, 'records'],
        [/also a full set of real and nominal accounts/, false, 'records'],
        [/a trial balance cannot be prepared/, true, 'trial'],
        [/a trial balance can be prepared/, false, 'trial'],
        [/can be found by comparing the capital/, true, 'profit'],
        [/can be found only by drawing up a Trading/, false, 'profit'],
        [/is not a complete system/, true, 'system'],
        [/is a complete and recognised system/, false, 'system'],
      ];
      const hit = RULES.find(([re]) => re.test(s));
      expect(hit, `seed ${seed}: unrecognised ${s}`).toBeDefined();
      const want = hit?.[1];
      br.add(`${hit?.[2]}-${want}`);
      expect(q.answer, `seed ${seed}: ${s}`).toBe(want);
    }
    for (const k of ['records', 'trial', 'profit', 'system']) seen(br, [`${k}-true`, `${k}-false`], 'tf-single-entry');
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A14.mcq-single-entry', seed);
      const doubleOnly = /two accounts|Companies may use it|trial balance can be drawn up|Real and nominal accounts are kept for every/;
      const notTrue = /NOT true/.test(q.prompt.text);
      const ans = optText(q, q.answer);
      expect(doubleOnly.test(ans), `seed ${seed}: ${ans}`).toBe(notTrue);
      for (const o of q.options) if (o.id !== q.answer) expect(doubleOnly.test(o.text), `seed ${seed}: ${o.text}`).toBe(!notTrue);
    }
  });

  it('long answers: marks add up and no step is blank', () => {
    for (const id of ['A14.long-conversion-steps', 'A14.long-single-vs-double', 'A14.long-affairs-vs-balance-sheet']) {
      for (const seed of SEEDS.slice(0, 40)) {
        const q = build<LongQuestion>(id, seed);
        expect(q.steps.reduce((s, x) => s + x.marks, 0), `${id} ${seed}`).toBe(q.marks);
        for (const st of q.steps) expect(st.text.length).toBeGreaterThan(30);
      }
    }
  });

  it('no learner-facing text has the slips the examiner corrected', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 60)) {
        const q = build<Question>(t.id, seed);
        for (const s of visibleStrings(q)) {
          expect(s, `${t.id} ${seed}`).not.toMatch(/cash paid to creditors (for the year )?were|cash paid to creditors (make|are) /);
        }
      }
    }
  });

  it('every template was probed', () => {
    for (const t of templates) expect(probed.has(t.id), `${t.id} not probed`).toBe(true);
  });
});

describe('A14 probe: the answer’s place among the options (seeds 1000 to 1300)', () => {
  it('mcq-capital-from-affairs: the answer is neither the smallest nor the largest on at least a quarter of seeds; the prepaid-rent slip is exact', () => {
    let inside = 0;
    let shown = 0;
    for (let seed = 1000; seed <= 1300; seed++) {
      const q = build<McqQuestion>('A14.mcq-capital-from-affairs', seed);
      const vals = q.options.map((o) => num(o.text));
      const a = num(optText(q, q.answer));
      if (a !== Math.min(...vals) && a !== Math.max(...vals)) inside++;
      const adj = rows(q, 1).map((r) => r[1] ?? '').join(' ');
      const dep = (tv(q, 'Furniture') * Number(/depreciated by (\d+)%/.exec(adj)?.[1])) / 100;
      const prov = (tv(q, 'Sundry debtors') * Number(/doubtful debts of (\d+)%/.exec(adj)?.[1])) / 100;
      const cap = worth(q).cap - dep - prov;
      const e = q.errors.find((x) => x.mistake === 'Showed the prepaid rent as a liability.');
      if (e !== undefined) {
        shown++;
        expect(num(optText(q, e.value)), `seed ${seed}`).toBe(round(cap - 2 * tv(q, 'Prepaid rent')));
      }
    }
    expect(inside / 301).toBeGreaterThanOrEqual(0.25);
    expect(shown).toBeGreaterThan(0);
  });
});

describe('A14 examiner (fix-place-al): place of the answer in mcq-capital-from-affairs, seeds 2000 to 2600', () => {
  it('the prepaid rent is always printed, so the new slip is never dead, and the answer sits inside on a fair share', () => {
    const place = { min: 0, max: 0, inside: 0 };
    let n = 0;
    let shown = 0;
    for (let seed = 2000; seed <= 2600; seed++, n++) {
      const q = build<McqQuestion>('A14.mcq-capital-from-affairs', seed);
      expect(tv(q, 'Prepaid rent')).toBeGreaterThan(0);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      if (q.errors.some((e) => e.mistake === 'Showed the prepaid rent as a liability.')) shown++;
      const vals = q.options.map((o) => num(o.text));
      const a = num(optText(q, q.answer));
      if (a === Math.min(...vals)) place.min++;
      else if (a === Math.max(...vals)) place.max++;
      else place.inside++;
    }
    expect(shown).toBeGreaterThan(0);
    expect(place.max).toBe(0);
    expect(place.inside / n).toBeGreaterThanOrEqual(0.4);
  });
});
