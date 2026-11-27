/**
 * E14 three- and four-sector templates: equilibrium income and multipliers with government and
 * taxes (c6) and with foreign trade (c7), the balanced-budget and tax-cut effects, saving from the
 * leakages-injections condition (c8) and spending on domestic output in the four-sector flow (c1).
 * Taxes are lump sum unless the question says they are a share of income. Each verify reads the
 * printed figures and runs the income-spending process round by round instead of the closed form.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { incomeByRounds, multiplierByRounds } from './E14.math';
import {
  AUTONOMOUS_IG,
  AUTONOMOUS_IGX,
  CRORE,
  CRORE_UNITS,
  DEC,
  FIXED_PRICES,
  LUMP_SUM_TAX,
  PROPORTIONAL_TAX,
  THREE_SECTOR,
  TWO_DP,
  consumptionFn,
  count,
  crore,
  dec,
  err,
  importFn,
  mcqMeta,
  numericMcq,
  opener,
  readLinear,
  roundSafe,
  shows,
  tableValues,
  whole,
  withRetries,
  type McqBody,
} from './E14.shared';

const FIGURES = ['Item', 'Figure'];
const rowsOf = (q: McqQuestion) => q.prompt.tables?.[0]?.rows ?? [];
const fnIn = (q: McqQuestion, label: string) => readLinear(rowsOf(q).find((r) => r[0] === label)?.[1] ?? '');
const valuesOf = (q: McqQuestion) => tableValues(rowsOf(q));
const amountAfter = (text: string, words: string) => {
  const m = new RegExp(`${words} ₹ ([\\d,]+) crore`).exec(text);
  return m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN;
};

// ---------------------------------------------------------------- c6: three sectors, lump-sum tax

export const threeSectorLumpSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-sector-equilibrium-lump-sum', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 300, 10);
    const inv = rng.step(100, 600, 10);
    const g = rng.step(100, 600, 10);
    const t = rng.step(40, 400, 20);
    const auto = a - b * t + inv + g;
    const y = auto / (1 - b);
    if (!whole(auto) || !whole(y) || auto <= 0) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} What is the equilibrium level of national income?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b, 'Yd')],
          ['Investment', crore(inv)],
          ['Government purchases', crore(g)],
          ['Taxes (lump sum)', crore(t)],
        ]),
      ]),
      conventions: [CRORE_UNITS, THREE_SECTOR, LUMP_SUM_TAX, AUTONOMOUS_IG, FIXED_PRICES],
      hints: ['Y = C + I + G, with C = a + b(Y − T).', 'Y = (a − bT + I + G) ÷ (1 − b).'],
      working: [
        { title: 'Equilibrium', text: `Y = ${count(a)} + ${dec(b)}(Y − ${count(t)}) + ${count(inv)} + ${count(g)}` },
        { title: 'Autonomous spending', text: `${count(a)} − ${dec(b)} × ${count(t)} + ${count(inv)} + ${count(g)} = ${count(auto)}` },
        { title: 'Solve', text: `Y = ${count(auto)} ÷ ${dec(1 - b)} = ${count(y)}` },
      ],
      explanation: `A lump-sum tax cuts consumption by MPC × T = ${count(b * t)}, not by the whole tax; with that, autonomous spending is ${crore(auto)} and income ${crore(y)}.`,
      answer: y,
      errors: [
        err((a + inv + g) / (1 - b), 'Left the tax out.', 'Taxes cut disposable income, so consumption falls by MPC × T.', true),
        err((a - t + inv + g) / (1 - b), 'Took the whole tax off spending.', 'Households pay the tax partly out of saving, so consumption falls by only MPC × T.'),
        err(auto / b, 'Used 1 ÷ MPC as the multiplier.', 'The multiplier is 1 ÷ (1 − MPC).'),
        err((a - b * t + inv) / (1 - b), 'Left government purchases out.', 'Government purchases are part of aggregate demand.'),
        err((a + b * t + inv + g) / (1 - b), 'Added MPC × T instead of taking it off.', 'A tax lowers disposable income, so it lowers consumption.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const v = valuesOf(q);
    const [inv, g, t] = [v['Investment'], v['Government purchases'], v['Taxes (lump sum)']];
    if (!f || inv === undefined || g === undefined || t === undefined) return false;
    return shows(q, incomeByRounds((y) => f.a + f.b * (y - t) + inv + g));
  },
};

// ---------------------------------------------------------------- c6: three sectors, lump-sum tax and transfer payments

export const threeSectorTransfersTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-sector-equilibrium-transfers', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 300, 10);
    const inv = rng.step(100, 600, 10);
    const g = rng.step(100, 600, 10);
    const t = rng.step(40, 400, 20);
    const tr = rng.step(20, 200, 10);
    if (tr >= t) return null;
    const auto = a - b * t + b * tr + inv + g;
    const y = auto / (1 - b);
    if (!whole(auto) || !whole(y) || auto <= 0) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} What is the equilibrium level of national income?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b, 'Yd')],
          ['Investment', crore(inv)],
          ['Government purchases', crore(g)],
          ['Taxes (lump sum)', crore(t)],
          ['Transfer payments to households', crore(tr)],
        ]),
      ]),
      conventions: [CRORE_UNITS, THREE_SECTOR, 'Taxes and transfer payments are lump sums that do not change with income, and C depends on disposable income Yd = Y − T + TR.', AUTONOMOUS_IG, FIXED_PRICES],
      hints: ['Transfers add to disposable income, so they raise consumption by MPC × TR.', 'Y = (a − bT + bTR + I + G) ÷ (1 − b).'],
      working: [
        { title: 'Equilibrium', text: `Y = ${count(a)} + ${dec(b)}(Y − ${count(t)} + ${count(tr)}) + ${count(inv)} + ${count(g)}` },
        { title: 'Autonomous spending', text: `${count(a)} − ${dec(b)} × ${count(t)} + ${dec(b)} × ${count(tr)} + ${count(inv)} + ${count(g)} = ${count(auto)}` },
        { title: 'Solve', text: `Y = ${count(auto)} ÷ ${dec(1 - b)} = ${count(y)}` },
      ],
      explanation: `Transfer payments are not purchases of output: they raise disposable income, and households spend MPC × TR = ${count(b * tr)} of them. Autonomous spending is ${crore(auto)} and income ${crore(y)}.`,
      answer: y,
      errors: [
        err((a - b * t + inv + g) / (1 - b), 'Left the transfer payments out.', 'Transfers raise disposable income, so consumption rises by MPC × TR.', true),
        err((a - b * t + tr + inv + g) / (1 - b), 'Added the whole of the transfers to spending, like government purchases.', 'Transfers buy no output directly; only the MPC share of them is spent.'),
        err((a - b * t - b * tr + inv + g) / (1 - b), 'Took the transfers off disposable income, like a tax.', 'Transfers are received by households, so they add to disposable income.'),
        err((a - t + b * tr + inv + g) / (1 - b), 'Took the whole tax off spending.', 'Households pay the tax partly out of saving, so consumption falls by only MPC × T.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const v = valuesOf(q);
    const [inv, g, t, tr] = [v['Investment'], v['Government purchases'], v['Taxes (lump sum)'], v['Transfer payments to households']];
    if (!f || inv === undefined || g === undefined || t === undefined || tr === undefined) return false;
    return shows(q, incomeByRounds((y) => f.a + f.b * (y - t + tr) + inv + g));
  },
};

// ---------------------------------------------------------------- c6: multiplier with a proportional tax

export const proportionalTaxMultiplierTemplate: Template<McqQuestion> = {
  ...mcqMeta('multiplier-proportional-tax', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.75, 0.8, 0.9]);
    const t = rng.pick([0.1, 0.2, 0.25]);
    const slope = b * (1 - t);
    const k = 1 / (1 - slope);
    if (roundSafe(k, 2) === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} The marginal propensity to consume out of disposable income is ${dec(b)}, and the government takes ${dec(t * 100)}% of every rupee of income in tax. What is the value of the investment multiplier?`),
      conventions: [THREE_SECTOR, PROPORTIONAL_TAX, AUTONOMOUS_IG, TWO_DP],
      hints: ['Out of an extra rupee of income, only (1 − t) reaches households, who spend b of it.', 'k = 1 ÷ [1 − b(1 − t)].'],
      working: [
        { title: 'Spent out of an extra rupee of income', text: `${dec(b)} × (1 − ${dec(t)}) = ${dec(slope)}` },
        { title: 'Multiplier', text: `k = 1 ÷ (1 − ${dec(slope)}) = ${k.toFixed(4)}, or ${(roundSafe(k, 2) ?? k).toFixed(2)}` },
      ],
      explanation: `Tax is a second leakage: of each extra rupee only ${dec(slope)} is re-spent, so the multiplier falls to ${(roundSafe(k, 2) ?? k).toFixed(2)} from ${(1 / (1 - b)).toFixed(2)} without tax.`,
      answer: k,
      errors: [
        err(1 / (1 - b), 'Left the tax leakage out of the multiplier.', 'With a proportional tax only (1 − t) of extra income reaches households, so k = 1 ÷ [1 − b(1 − t)].', true),
        err(1 / (1 - b + t), 'Took the tax rate off the MPC.', 'The tax cuts income before it is spent, so b is multiplied by (1 − t), not reduced by t.'),
        err(1 / (1 - b * t), 'Multiplied the MPC by the tax rate instead of by 1 − t.', 'Households spend b of what is left after tax, the share 1 − t.'),
        err(1 / (1 - b - t), 'Took the tax rate off the leakage instead of adding to it.', 'Tax is a leakage, like saving, so it makes the denominator larger, not smaller.'),
      ],
      format: DEC,
    });
  }),
  verify(q) {
    const b = Number(/disposable income is ([\d.]+),/.exec(q.prompt.text)?.[1]);
    const t = Number(/takes ([\d.]+)% of every rupee/.exec(q.prompt.text)?.[1]) / 100;
    return Number.isFinite(b) && Number.isFinite(t) && shows(q, multiplierByRounds(b * (1 - t)));
  },
};

// ---------------------------------------------------------------- c7: open-economy multiplier (lump-sum tax)

export const openMultiplierTemplate: Template<McqQuestion> = {
  ...mcqMeta('open-economy-multiplier', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.75, 0.8, 0.9]);
    const m = rng.pick([0.05, 0.1, 0.15, 0.2, 0.25]);
    const k = 1 / (1 - b + m);
    if (roundSafe(k, 2) === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} The marginal propensity to consume is ${dec(b)} and the marginal propensity to import is ${dec(m)}. What is the value of the investment multiplier?`),
      conventions: [LUMP_SUM_TAX, AUTONOMOUS_IGX, 'Imports rise with income: M = M0 + mY, where m is the marginal propensity to import.', TWO_DP],
      hints: ['Leakages out of each extra rupee: saving (1 − b) and imports (m).', 'k = 1 ÷ (1 − b + m) = 1 ÷ (MPS + MPM).'],
      working: [
        { title: 'Leakage per rupee', text: `MPS + MPM = ${dec(1 - b)} + ${dec(m)} = ${dec(1 - b + m)}` },
        { title: 'Multiplier', text: `k = 1 ÷ ${dec(1 - b + m)} = ${k.toFixed(4)}, or ${(roundSafe(k, 2) ?? k).toFixed(2)}` },
      ],
      explanation: `Imports are spending on foreign output, so they leak out of the domestic flow like saving; the multiplier is 1 ÷ (MPS + MPM) = ${(roundSafe(k, 2) ?? k).toFixed(2)}.`,
      answer: k,
      errors: [
        err(1 / (1 - b), 'Left the import leakage out of the multiplier.', 'Part of each extra rupee is spent on imports and does not become domestic income.', true),
        err(1 / (1 - b - m), 'Treated imports as an injection.', 'Imports are a leakage, so m is added to the MPS in the denominator.'),
        err(1 / m, 'Treated imports as the only leakage.', 'Saving leaks too: the denominator is MPS + MPM.'),
        err(1 / (b - m), 'Put the share re-spent at home, MPC − MPM, in the denominator instead of the leakages.', 'The denominator is what leaks out of each extra rupee: MPS + MPM.'),
      ],
      format: DEC,
    });
  }),
  verify(q) {
    const b = Number(/consume is ([\d.]+) and/.exec(q.prompt.text)?.[1]);
    const m = Number(/import is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
    return Number.isFinite(b) && Number.isFinite(m) && shows(q, multiplierByRounds(b - m));
  },
};

// ---------------------------------------------------------------- c6: three sectors, proportional tax

export const threeSectorProportionalTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-sector-equilibrium-proportional', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.75, 0.8, 0.9]);
    const t = rng.pick([0.1, 0.2, 0.25]);
    const a = rng.step(50, 300, 10);
    const inv = rng.step(100, 600, 10);
    const g = rng.step(100, 600, 10);
    const den = 1 - b * (1 - t);
    const auto = a + inv + g;
    const y = auto / den;
    if (!whole(y)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} The government takes ${dec(t * 100)}% of every rupee of income in tax. What is the equilibrium level of national income?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b, 'Yd')],
          ['Investment', crore(inv)],
          ['Government purchases', crore(g)],
          ['Tax rate', `${dec(t * 100)}% of income`],
        ]),
      ]),
      conventions: [CRORE_UNITS, THREE_SECTOR, PROPORTIONAL_TAX, AUTONOMOUS_IG, FIXED_PRICES],
      hints: ['Yd = Y − tY = (1 − t)Y.', 'Y = (a + I + G) ÷ [1 − b(1 − t)].'],
      working: [
        { title: 'Equilibrium', text: `Y = ${count(a)} + ${dec(b)}(1 − ${dec(t)})Y + ${count(inv)} + ${count(g)}` },
        { title: 'Denominator', text: `1 − ${dec(b)} × ${dec(1 - t)} = ${dec(den)}` },
        { title: 'Solve', text: `Y = ${count(auto)} ÷ ${dec(den)} = ${count(y)}` },
      ],
      explanation: `Autonomous spending of ${crore(auto)} is multiplied by 1 ÷ ${dec(den)}; the tax leakage makes the multiplier smaller than 1 ÷ (1 − b).`,
      answer: y,
      errors: [
        err(auto / (1 - b), 'Left the tax leakage out of the multiplier.', 'With T = tY, only (1 − t) of income is disposable, so the denominator is 1 − b(1 − t).', true),
        err(auto / (1 - b + t), 'Took the tax rate off the MPC.', 'Households spend b of their disposable income, so the slope is b(1 − t), not b − t.'),
        err((a + inv) / den, 'Left government purchases out.', 'Government purchases are part of aggregate demand.'),
        err(auto / (1 - b - t), 'Took the tax rate off the leakage instead of adding to it.', 'Tax is a leakage, like saving, so it makes the denominator 1 − b(1 − t) larger than 1 − b, not smaller.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const v = valuesOf(q);
    const [inv, g, tp] = [v['Investment'], v['Government purchases'], v['Tax rate']];
    if (!f || inv === undefined || g === undefined || tp === undefined) return false;
    const t = tp / 100;
    return shows(q, incomeByRounds((y) => f.a + f.b * (y - t * y) + inv + g));
  },
};

// ---------------------------------------------------------------- c7: four-sector equilibrium

export const fourSectorEquilibriumTemplate: Template<McqQuestion> = {
  ...mcqMeta('four-sector-equilibrium', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.75, 0.8, 0.9]);
    const m = rng.pick([0.05, 0.1, 0.15, 0.2]);
    const a = rng.step(50, 300, 10);
    const inv = rng.step(100, 600, 10);
    const g = rng.step(100, 600, 10);
    const t = rng.step(40, 400, 20);
    const x = rng.step(100, 500, 10);
    const m0 = rng.step(20, 200, 10);
    const auto = a - b * t + inv + g + x - m0;
    const den = 1 - b + m;
    const y = auto / den;
    if (!whole(auto) || auto <= 0 || !whole(y)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} What is the equilibrium level of national income?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b, 'Yd')],
          ['Investment', crore(inv)],
          ['Government purchases', crore(g)],
          ['Taxes (lump sum)', crore(t)],
          ['Exports', crore(x)],
          ['Import function', importFn(m0, m)],
        ]),
      ]),
      conventions: [CRORE_UNITS, LUMP_SUM_TAX, AUTONOMOUS_IGX, FIXED_PRICES],
      hints: ['Y = C + I + G + X − M.', 'Y = (a − bT + I + G + X − M0) ÷ (1 − b + m).'],
      working: [
        { title: 'Equilibrium', text: `Y = ${count(a)} + ${dec(b)}(Y − ${count(t)}) + ${count(inv)} + ${count(g)} + ${count(x)} − (${count(m0)} + ${dec(m)}Y)` },
        { title: 'Autonomous spending', text: `${count(a)} − ${count(b * t)} + ${count(inv)} + ${count(g)} + ${count(x)} − ${count(m0)} = ${count(auto)}` },
        { title: 'Solve', text: `Y = ${count(auto)} ÷ (1 − ${dec(b)} + ${dec(m)}) = ${count(auto)} ÷ ${dec(den)} = ${count(y)}` },
      ],
      explanation: `Net autonomous spending of ${crore(auto)} times the open-economy multiplier 1 ÷ ${dec(den)} gives ${crore(y)}.`,
      answer: y,
      errors: [
        err(auto / (1 - b), 'Left the import leakage out of the multiplier.', 'Imports rise with income, so the marginal propensity to import is added to the MPS in the denominator.', true),
        err((auto + 2 * m0) / den, 'Added autonomous imports as if they were spending on domestic output.', 'Imports are spending on foreign output, so they are taken off.'),
        err((auto + b * t) / den, 'Left the tax out.', 'Taxes cut disposable income, so consumption falls by MPC × T.'),
        err(auto / b, 'Used 1 ÷ MPC as the multiplier.', 'The open-economy multiplier is 1 ÷ (1 − b + m).'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const imp = fnIn(q, 'Import function');
    const v = valuesOf(q);
    const [inv, g, t, x] = [v['Investment'], v['Government purchases'], v['Taxes (lump sum)'], v['Exports']];
    if (!f || !imp || inv === undefined || g === undefined || t === undefined || x === undefined) return false;
    return shows(q, incomeByRounds((y) => f.a + f.b * (y - t) + inv + g + x - (imp.a + imp.b * y)));
  },
};

// ---------------------------------------------------------------- c7: open-economy multiplier with a proportional tax

export const openMultiplierWithTaxTemplate: Template<McqQuestion> = {
  ...mcqMeta('open-multiplier-proportional-tax', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.75, 0.8, 0.9]);
    const t = rng.pick([0.1, 0.2, 0.25]);
    const m = rng.pick([0.05, 0.1, 0.15, 0.2]);
    const den = 1 - b * (1 - t) + m;
    const k = 1 / den;
    if (roundSafe(k, 2) === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} The marginal propensity to consume out of disposable income is ${dec(b)}, the government takes ${dec(t * 100)}% of every rupee of income in tax, and the marginal propensity to import is ${dec(m)}. What is the value of the investment multiplier?`),
      conventions: [PROPORTIONAL_TAX, AUTONOMOUS_IGX, 'Imports rise with national income: M = M0 + mY.', TWO_DP],
      hints: ['Three leakages out of each extra rupee: tax, saving and imports.', 'k = 1 ÷ [1 − b(1 − t) + m].'],
      working: [
        { title: 'Re-spent at home out of an extra rupee', text: `${dec(b)} × (1 − ${dec(t)}) − ${dec(m)} = ${dec(b * (1 - t) - m)}` },
        { title: 'Multiplier', text: `k = 1 ÷ ${dec(den)} = ${k.toFixed(4)}, or ${(roundSafe(k, 2) ?? k).toFixed(2)}` },
      ],
      explanation: `With tax, saving and imports all leaking, only ${dec(b * (1 - t) - m)} of each extra rupee is re-spent at home, so the multiplier is ${(roundSafe(k, 2) ?? k).toFixed(2)}.`,
      answer: k,
      errors: [
        err(1 / (1 - b + m), 'Left the tax leakage out of the open-economy multiplier.', 'Tax takes t of each extra rupee before households spend, so b is multiplied by (1 − t).', true),
        err(1 / (1 - b * (1 - t)), 'Left the import leakage out.', 'Imports rise with income, so m is added to the denominator.'),
        err(1 / (1 - b), 'Left out both the tax and the import leakages.', 'Only the closed, no-tax multiplier is 1 ÷ (1 − b).'),
        err(1 / (b * (1 - t) - m), 'Put the share re-spent at home, b(1 − t) − m, in the denominator instead of the leakages.', 'The denominator is what leaks out of each extra rupee: 1 − b(1 − t) + m.'),
      ],
      format: DEC,
    });
  }),
  verify(q) {
    const b = Number(/disposable income is ([\d.]+),/.exec(q.prompt.text)?.[1]);
    const t = Number(/takes ([\d.]+)% of every rupee/.exec(q.prompt.text)?.[1]) / 100;
    const m = Number(/import is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
    return [b, t, m].every(Number.isFinite) && shows(q, multiplierByRounds(b * (1 - t) - m));
  },
};

// ---------------------------------------------------------------- c6: balanced budget and tax cut

function baseTable(a: number, b: number, inv: number, g: number, t: number) {
  return table(FIGURES, [
    ['Consumption function', consumptionFn(a, b, 'Yd')],
    ['Investment', crore(inv)],
    ['Government purchases', crore(g)],
    ['Taxes (lump sum)', crore(t)],
  ]);
}

export const balancedBudgetTemplate: Template<McqQuestion> = {
  ...mcqMeta('balanced-budget-change', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 300, 10);
    const inv = rng.step(100, 600, 10);
    const g = rng.step(100, 600, 10);
    const t = rng.step(40, 400, 20);
    const d = rng.step(20, 300, 10);
    if (!whole((a - b * t + inv + g) / (1 - b)) || !whole((d * b) / (1 - b))) return null;
    return numericMcq(
      rng,
      {
        prompt: rich(`${opener(rng)} The government raises its purchases by ${crore(d)} and pays for them by raising lump-sum taxes by the same ${crore(d)}. By how much does equilibrium national income change?`, [baseTable(a, b, inv, g, t)]),
        conventions: [CRORE_UNITS, THREE_SECTOR, LUMP_SUM_TAX, AUTONOMOUS_IG, FIXED_PRICES],
        hints: ['Government purchases multiplier: 1 ÷ (1 − b). Tax multiplier: −b ÷ (1 − b).', 'Add the two effects.'],
        working: [
          { title: 'Effect of the purchases', text: `+${count(d)} ÷ ${dec(1 - b)} = +${count(d / (1 - b))}` },
          { title: 'Effect of the tax', text: `−${dec(b)} × ${count(d)} ÷ ${dec(1 - b)} = −${count((d * b) / (1 - b))}` },
          { title: 'Net change', text: `${count(d / (1 - b))} − ${count((d * b) / (1 - b))} = ${count(d)}` },
        ],
        explanation: `The extra purchases are spent in full, but the tax cuts consumption by only MPC × tax, so income rises by exactly the ${crore(d)}: the balanced-budget multiplier is 1.`,
        answer: d,
        errors: [
          err(d / (1 - b), 'Left out the effect of the tax rise.', 'The higher tax cuts disposable income and so consumption, which offsets part of the spending effect.', true),
          err(0, 'Took the spending and the tax to cancel out.', 'The tax cuts consumption by only MPC × tax, while the purchases add their full amount, so income rises.'),
          err((d * (1 + b)) / (1 - b), 'Treated the tax rise as raising income too.', 'A tax rise lowers consumption, so its effect is taken off.'),
          err((d * b) / (1 - b), 'Gave the size of the tax effect alone.', 'The net change is the purchases effect less the tax effect.'),
        ],
        format: CRORE,
        allowZero: true,
      },
    );
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const v = valuesOf(q);
    const [inv, g, t] = [v['Investment'], v['Government purchases'], v['Taxes (lump sum)']];
    const d = amountAfter(q.prompt.text, 'purchases by');
    if (!f || inv === undefined || g === undefined || t === undefined || !Number.isFinite(d)) return false;
    const before = incomeByRounds((y) => f.a + f.b * (y - t) + inv + g);
    const after = incomeByRounds((y) => f.a + f.b * (y - t - d) + inv + g + d);
    return shows(q, after - before);
  },
};

export const taxCutTemplate: Template<McqQuestion> = {
  ...mcqMeta('lump-sum-tax-cut', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 300, 10);
    const inv = rng.step(100, 600, 10);
    const g = rng.step(100, 600, 10);
    const t = rng.step(100, 400, 20);
    const d = rng.step(20, Math.min(200, t - 20), 10);
    const dy = (b * d) / (1 - b);
    if (!whole((a - b * t + inv + g) / (1 - b)) || !whole(dy)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} The government cuts lump-sum taxes by ${crore(d)}, keeping its purchases unchanged. By how much does equilibrium national income rise?`, [baseTable(a, b, inv, g, t)]),
      conventions: [CRORE_UNITS, THREE_SECTOR, LUMP_SUM_TAX, AUTONOMOUS_IG, FIXED_PRICES],
      hints: ['A tax cut raises disposable income, and consumption by MPC × the cut.', 'Tax multiplier: b ÷ (1 − b) in size.'],
      working: [
        { title: 'First rise in consumption', text: `${dec(b)} × ${count(d)} = ${count(b * d)}` },
        { title: 'Rise in income', text: `${count(b * d)} ÷ ${dec(1 - b)} = ${count(dy)}` },
      ],
      explanation: `Households save part of the tax cut, so only ${crore(b * d)} is new spending; multiplied by 1 ÷ ${dec(1 - b)} it raises income by ${crore(dy)}, less than an equal rise in government purchases would.`,
      answer: dy,
      errors: [
        err(d / (1 - b), 'Treated the tax cut like an equal rise in government purchases.', 'Households save part of a tax cut; only MPC × the cut is spent in the first round.', true),
        err(d, 'Took income to rise only by the tax cut.', 'The extra spending is re-spent round after round.'),
        err(b * d, 'Counted only the first round of extra consumption.', 'The first round’s spending becomes income and is partly spent again.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const v = valuesOf(q);
    const [inv, g, t] = [v['Investment'], v['Government purchases'], v['Taxes (lump sum)']];
    const d = amountAfter(q.prompt.text, 'taxes by');
    if (!f || inv === undefined || g === undefined || t === undefined || !Number.isFinite(d)) return false;
    const before = incomeByRounds((y) => f.a + f.b * (y - t) + inv + g);
    const after = incomeByRounds((y) => f.a + f.b * (y - t + d) + inv + g);
    return shows(q, after - before);
  },
};

// ---------------------------------------------------------------- c8: saving from leakages and injections

export const savingFromLeakagesTemplate: Template<McqQuestion> = {
  ...mcqMeta('saving-from-leakages-injections', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const inv = rng.step(200, 800, 10);
    const g = rng.step(200, 800, 10);
    const x = rng.step(100, 500, 10);
    const t = rng.step(150, 700, 10);
    const m = rng.step(100, 600, 10);
    const s = inv + g + x - t - m;
    if (s < 50) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} National income is at its equilibrium level, and the planned flows are as below. How much do households plan to save?`, [
        table(FIGURES, [
          ['Investment', crore(inv)],
          ['Government purchases', crore(g)],
          ['Exports', crore(x)],
          ['Taxes', crore(t)],
          ['Imports', crore(m)],
        ]),
      ]),
      conventions: [CRORE_UNITS, 'The economy has four sectors: households, firms, the government and the rest of the world.'],
      hints: ['At equilibrium, planned leakages equal planned injections: S + T + M = I + G + X.'],
      working: [
        { title: 'Injections', text: `I + G + X = ${count(inv)} + ${count(g)} + ${count(x)} = ${count(inv + g + x)}` },
        { title: 'Saving', text: `S = ${count(inv + g + x)} − ${count(t)} − ${count(m)} = ${count(s)}` },
      ],
      explanation: `Leakages must match injections of ${crore(inv + g + x)}; taxes and imports supply ${crore(t + m)} of that, so planned saving is ${crore(s)}.`,
      answer: s,
      errors: [
        err(inv, 'Used the two-sector rule S = I.', 'With government and trade, the condition is S + T + M = I + G + X.', true),
        err(inv + g - t, 'Left foreign trade out of the condition.', 'Imports are a leakage and exports an injection.'),
        err(inv + g + x, 'Left taxes and imports out of the leakages.', 'Saving is only one of three leakages.'),
        err(inv + g + x - t + m, 'Added imports instead of taking them off.', 'Imports are a leakage, on the same side as saving.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const v = valuesOf(q);
    const [inv, g, x, t, m] = [v['Investment'], v['Government purchases'], v['Exports'], v['Taxes'], v['Imports']];
    if ([inv, g, x, t, m].some((n) => n === undefined)) return false;
    // Leakages equal injections: the saving shown must close S + T + M = I + G + X.
    const injections = (inv as number) + (g as number) + (x as number);
    return shows(q, injections - (t as number) - (m as number));
  },
};

// ---------------------------------------------------------------- c1: spending on domestic output in the four-sector flow

export const domesticSpendingTemplate: Template<McqQuestion> = {
  ...mcqMeta('spending-on-domestic-output', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = rng.step(1500, 6000, 50);
    const inv = rng.step(300, 1500, 50);
    const g = rng.step(300, 1500, 50);
    const x = rng.step(200, 1000, 50);
    const m = rng.step(200, 1200, 50);
    if (m === x) return null;
    const ad = c + inv + g + x - m;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} In its four-sector circular flow, the spending planned for this year is as below. How much spending flows to domestic firms for their output (aggregate demand for domestic output)?`, [
        table(FIGURES, [
          ['Household consumption', crore(c)],
          ['Investment by firms', crore(inv)],
          ['Government purchases', crore(g)],
          ['Exports', crore(x)],
          ['Imports', crore(m)],
        ]),
      ]),
      conventions: [CRORE_UNITS, 'Consumption, investment and government purchases include their spending on imported goods.'],
      hints: ['Aggregate demand for domestic output = C + I + G + (X − M).', 'Imports are spent on foreign output, so they are taken off.'],
      working: [{ title: 'Aggregate demand', text: `${count(c)} + ${count(inv)} + ${count(g)} + ${count(x)} − ${count(m)} = ${count(ad)}` }],
      explanation: `Spending at home reaches domestic firms except the ${crore(m)} spent on imports, and foreign buyers add ${crore(x)} of exports, so domestic firms receive ${crore(ad)}.`,
      answer: ad,
      errors: [
        err(c + inv + g + x + m, 'Added imports instead of taking them off.', 'Imports are spending on foreign output, so they do not reach domestic firms.', true),
        err(c + inv + g, 'Left out net exports.', 'Exports add to the demand for domestic output and imports take away from it.'),
        err(c + inv + g + x, 'Added exports but did not take off imports.', 'Part of C, I and G is spent on imports and leaks abroad.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const v = valuesOf(q);
    const parts = ['Household consumption', 'Investment by firms', 'Government purchases', 'Exports'].map((k) => v[k]);
    const m = v['Imports'];
    if (parts.some((n) => n === undefined) || m === undefined) return false;
    return shows(q, (parts as number[]).reduce((s, n) => s + n, 0) - m);
  },
};

