/**
 * E14 two-sector templates: equilibrium income (c4), the investment multiplier (c5) and planned
 * investment from a schedule of projects (c3). Generators use the closed forms
 * (Y = (a + I) ÷ (1 − b), k = 1 ÷ (1 − b)); each verify reads the printed figures and runs the
 * income-spending process round by round instead (`incomeByRounds`, `multiplierByRounds`).
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { incomeByRounds, multiplierByRounds } from './E14.math';
import {
  AUTONOMOUS_I,
  CRORE,
  CRORE_UNITS,
  DEC,
  FIXED_PRICES,
  NO_TAX,
  TWO_DP,
  TWO_SECTOR,
  answerText,
  consumptionFn,
  count,
  crore,
  dec,
  err,
  mcqMeta,
  near,
  numericMcq,
  opener,
  readLinear,
  savingFn,
  shows,
  tableValues,
  textMcq,
  whole,
  withRetries,
  type McqBody,
} from './E14.shared';

const FIGURES = ['Item', 'Figure'];
const rowsOf = (q: McqQuestion) => q.prompt.tables?.[0]?.rows ?? [];
const fnIn = (q: McqQuestion, label: string) => readLinear(rowsOf(q).find((r) => r[0] === label)?.[1] ?? '');
const valuesOf = (q: McqQuestion) => tableValues(rowsOf(q));
const MODEL = [CRORE_UNITS, TWO_SECTOR, AUTONOMOUS_I, FIXED_PRICES];

// ---------------------------------------------------------------- c5: multiplier from MPC or MPS

export const multiplierFromPropensityTemplate: Template<McqQuestion> = {
  ...mcqMeta('multiplier-from-propensity', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.7, 0.75, 0.8, 0.9]);
    const s = Math.round((1 - b) * 100) / 100;
    const k = 1 / s;
    const givenMps = rng.bool();
    const shown = givenMps ? `marginal propensity to save is ${dec(s)}` : `marginal propensity to consume is ${dec(b)}`;
    const errors: CommonError<number>[] = givenMps
      ? [
          err(1 / (1 - s), 'Treated the MPS as if it were the MPC, working out 1 ÷ (1 − MPS).', 'With the MPS given, k = 1 ÷ MPS directly.', true),
          err(1 + b, 'Stopped after the first round of re-spending.', 'The rounds go on: 1 + MPC + MPC² + ... adds up to 1 ÷ MPS.'),
          err(b / s, 'Divided the MPC by the MPS.', 'k = 1 ÷ MPS; MPC ÷ MPS leaves out the first round, the spending itself.'),
          err(k + 1, 'Added 1 for the first round on top of 1 ÷ MPS.', '1 ÷ MPS already counts the first round: it is 1 + MPC + MPC² + ...'),
        ]
      : [
          err(1 / b, 'Used 1 ÷ MPC instead of 1 ÷ (1 − MPC).', 'The multiplier depends on the leakage at each round, the MPS = 1 − MPC.', true),
          err(1 + b, 'Stopped after the first round of re-spending.', 'The rounds go on: 1 + MPC + MPC² + ... adds up to 1 ÷ (1 − MPC).'),
          err(b / s, 'Divided the MPC by the MPS.', 'k = 1 ÷ (1 − MPC); MPC ÷ MPS leaves out the first round, the spending itself.'),
          err(k + 1, 'Added 1 for the first round on top of 1 ÷ (1 − MPC).', '1 ÷ (1 − MPC) already counts the first round: it is 1 + MPC + MPC² + ...'),
        ];
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} Its ${shown}. What is the value of the investment multiplier?`),
      conventions: [TWO_SECTOR, TWO_DP],
      hints: ['k = 1 ÷ (1 − MPC) = 1 ÷ MPS.'],
      working: givenMps
        ? [{ title: 'Multiplier', text: `k = 1 ÷ ${dec(s)} = ${k.toFixed(2)}` }]
        : [
            { title: 'MPS', text: `1 − ${dec(b)} = ${dec(s)}` },
            { title: 'Multiplier', text: `k = 1 ÷ ${dec(s)} = ${k.toFixed(2)}` },
          ],
      explanation: `Each round, ${dec(s)} of every extra rupee leaks into saving, so a rupee of new investment raises income by 1 ÷ ${dec(s)} = ${k.toFixed(2)} rupees in all.`,
      answer: k,
      errors,
      format: DEC,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const mps = /marginal propensity to save is (\d+(?:\.\d+)?)/.exec(t)?.[1];
    const mpc = /marginal propensity to consume is (\d+(?:\.\d+)?)/.exec(t)?.[1];
    const b = mpc !== undefined ? Number(mpc) : 1 - Number(mps);
    return Number.isFinite(b) && shows(q, multiplierByRounds(b));
  },
};

// ---------------------------------------------------------------- c4: two-sector equilibrium income

export const equilibriumTwoSectorTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-two-sector', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 400, 10);
    const inv = rng.step(100, 900, 10);
    const y = (a + inv) / (1 - b);
    if (!whole(y)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} What is the equilibrium level of national income?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b)],
          ['Investment', crore(inv)],
        ]),
      ]),
      conventions: [...MODEL, NO_TAX],
      hints: ['At equilibrium Y = C + I.', 'Y = (a + I) ÷ (1 − b).'],
      working: [
        { title: 'Equilibrium', text: `Y = ${count(a)} + ${dec(b)}Y + ${count(inv)}` },
        { title: 'Solve', text: `(1 − ${dec(b)})Y = ${count(a + inv)}, so Y = ${count(a + inv)} ÷ ${dec(1 - b)} = ${count(y)}` },
      ],
      explanation: `Autonomous spending of ${crore(a + inv)} times the multiplier 1 ÷ ${dec(1 - b)} gives equilibrium income of ${crore(y)}; there planned saving equals investment.`,
      answer: y,
      errors: [
        err((a + inv) / b, 'Used 1 ÷ MPC as the multiplier.', 'The multiplier is 1 ÷ (1 − MPC) = 1 ÷ MPS.', true),
        err(inv / (1 - b), 'Left autonomous consumption out.', 'Autonomous consumption a is spending at every income, so it is multiplied too.'),
        err(a + inv, 'Added autonomous spending without the multiplier.', 'Each rupee spent becomes someone’s income and part of it is spent again.'),
        err(a / (1 - b), 'Left investment out.', 'Investment is an injection and is part of aggregate demand.'),
        err(y + a + inv, 'Added autonomous spending again on top of k times it.', 'k × (a + I) already includes the first round of spending.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const inv = valuesOf(q)['Investment'];
    if (!f || inv === undefined) return false;
    return shows(q, incomeByRounds((y) => f.a + f.b * y + inv));
  },
};

// ---------------------------------------------------------------- c5: change in income from a change in investment

const RISE_SCENES = [
  'Firms raise investment by',
  'A wave of new factory building raises investment by',
  'Investment in new housing rises by',
  'Firms step up spending on new machines by',
];

export const incomeChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('income-change-from-investment', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const di = rng.step(20, 500, 10);
    const dy = di / (1 - b);
    if (!whole(dy)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} The marginal propensity to consume is ${dec(b)}. ${rng.pick(RISE_SCENES)} ${crore(di)}. By how much does equilibrium national income rise?`),
      conventions: MODEL,
      hints: ['ΔY = k × ΔI, with k = 1 ÷ (1 − MPC).'],
      working: [
        { title: 'Multiplier', text: `k = 1 ÷ (1 − ${dec(b)}) = ${dec(1 / (1 - b))}` },
        { title: 'Rise in income', text: `ΔY = ${dec(1 / (1 - b))} × ${count(di)} = ${count(dy)}` },
      ],
      explanation: `The new spending becomes income, ${dec(b)} of it is spent again, and so on; the rounds add up to ${crore(dy)}.`,
      answer: dy,
      errors: [
        err(di / b, 'Used 1 ÷ MPC as the multiplier.', 'k = 1 ÷ (1 − MPC) = 1 ÷ MPS.', true),
        err(di, 'Took income to rise only by the new investment.', 'The new spending is re-spent round after round, so income rises by a multiple of it.'),
        err(di * b, 'Multiplied by the MPC instead of by the multiplier.', 'The MPC is the share re-spent in one round; the multiplier adds up all the rounds.'),
        err((di * b) / (1 - b), 'Gave only the induced rise in consumption.', 'The rise in income also includes the new investment itself.'),
        err(dy + di, 'Added the new investment again on top of k times it.', 'k × ΔI already includes the first round, the investment itself.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const b = Number(/consume is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
    const di = Number((/by ₹ ([\d,]+) crore\./.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    return Number.isFinite(b) && Number.isFinite(di) && shows(q, di * multiplierByRounds(b));
  },
};

// ---------------------------------------------------------------- c5: investment needed for a target rise

export const investmentNeededTemplate: Template<McqQuestion> = {
  ...mcqMeta('investment-needed-for-rise', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8]);
    const dy = rng.step(200, 4000, 100);
    const di = dy * (1 - b);
    if (!whole(di)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} The marginal propensity to consume is ${dec(b)}. Planners want national income to rise by ${crore(dy)} through extra private investment. How much extra investment is needed?`),
      conventions: MODEL,
      hints: ['ΔY = k × ΔI, so ΔI = ΔY ÷ k.', 'k = 1 ÷ (1 − MPC).'],
      working: [
        { title: 'Multiplier', text: `k = 1 ÷ (1 − ${dec(b)}) = ${dec(1 / (1 - b))}` },
        { title: 'Investment needed', text: `ΔI = ${count(dy)} ÷ ${dec(1 / (1 - b))} = ${count(di)}` },
      ],
      explanation: `Each crore of new investment raises income by ${dec(1 / (1 - b))} crore, so ${crore(di)} is enough to raise it by ${crore(dy)}.`,
      answer: di,
      errors: [
        err(dy * b, 'Used 1 ÷ MPC as the multiplier.', 'k = 1 ÷ (1 − MPC), so ΔI = ΔY × (1 − MPC).', true),
        err(dy, 'Left out the multiplier.', 'Investment is re-spent round after round, so less than the full rise is needed.'),
        err(dy / b, 'Divided the target rise by the MPC.', 'Divide by the multiplier, 1 ÷ (1 − MPC), which means multiplying by the MPS.'),
        err(dy / (1 - b), 'Multiplied the target rise by the multiplier instead of dividing by it.', 'Income rises by k times the investment, so the investment needed is the rise ÷ k.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const b = Number(/consume is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
    const dy = Number((/rise by ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    return Number.isFinite(b) && Number.isFinite(dy) && shows(q, dy / multiplierByRounds(b));
  },
};

// ---------------------------------------------------------------- c4: equilibrium from the saving function

export const equilibriumFromSavingTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-from-saving-function', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick([0.1, 0.2, 0.25, 0.4]);
    const a = rng.step(50, 400, 10);
    const inv = rng.step(100, 900, 10);
    const y = (a + inv) / s;
    if (!whole(y)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} What is the equilibrium level of national income?`, [
        table(FIGURES, [
          ['Saving function', savingFn(a, s)],
          ['Investment', crore(inv)],
        ]),
      ]),
      conventions: [...MODEL, NO_TAX],
      hints: ['At equilibrium planned saving equals planned investment.', 'Solve −a + sY = I.'],
      working: [
        { title: 'S = I', text: `−${count(a)} + ${dec(s)}Y = ${count(inv)}` },
        { title: 'Solve', text: `${dec(s)}Y = ${count(a + inv)}, so Y = ${count(a + inv)} ÷ ${dec(s)} = ${count(y)}` },
      ],
      explanation: `Income settles where households plan to save exactly the ${crore(inv)} firms plan to invest: ${crore(y)}.`,
      answer: y,
      errors: [
        err((a + inv) / (1 - s), 'Treated the MPS as the MPC, dividing by 1 − MPS.', 'The slope of the saving function is the MPS, and the multiplier is 1 ÷ MPS.', true),
        err(inv / s, 'Left out the saving intercept.', 'At zero income saving is −a, so households must earn enough to cover a before they save.'),
        err((inv - a) / s, 'Read the saving intercept as a plus.', 'S = −a + sY, so sY = I + a.'),
        err(a + inv, 'Added the figures without the multiplier.', 'Income must rise until saving matches investment, which takes a multiple of the spending.'),
        err(y + a + inv, 'Added autonomous spending again on top of k times it.', '(a + I) ÷ MPS already includes the first round of spending.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const sf = fnIn(q, 'Saving function');
    const inv = valuesOf(q)['Investment'];
    if (!sf || inv === undefined) return false;
    // Consumption is what is not saved: C = Y − S.
    return shows(q, incomeByRounds((y) => y - (sf.a + sf.b * y) + inv));
  },
};

// ---------------------------------------------------------------- c4: consumption at equilibrium

export const consumptionAtEquilibriumTemplate: Template<McqQuestion> = {
  ...mcqMeta('consumption-at-equilibrium', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 400, 10);
    const inv = rng.step(100, 900, 10);
    const y = (a + inv) / (1 - b);
    const c = y - inv;
    if (!whole(y) || !whole(a + b * (a + inv))) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} How much do households spend on consumption when national income is at its equilibrium level?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b)],
          ['Investment', crore(inv)],
        ]),
      ]),
      conventions: [...MODEL, NO_TAX],
      hints: ['Find equilibrium income first: Y = (a + I) ÷ (1 − b).', 'Then C = a + bY, or C = Y − I.'],
      working: [
        { title: 'Equilibrium income', text: `Y = ${count(a + inv)} ÷ ${dec(1 - b)} = ${count(y)}` },
        { title: 'Consumption', text: `C = ${count(a)} + ${dec(b)} × ${count(y)} = ${count(c)}` },
        { title: 'Check', text: `C + I = ${count(c)} + ${count(inv)} = ${count(y)} = Y` },
      ],
      explanation: `At the equilibrium income of ${crore(y)}, consumption is ${crore(c)} and saving equals investment, ${crore(inv)}.`,
      answer: c,
      errors: [
        err(y, 'Gave equilibrium income instead of consumption.', 'Income is consumption plus investment; the question asks for consumption only.', true),
        err(inv, 'Gave saving at equilibrium, which equals investment.', 'Consumption is income less saving.'),
        err(a + b * (a + inv), 'Worked out consumption at an income of a + I, leaving out the multiplier.', 'Equilibrium income is (a + I) ÷ (1 − b), not a + I.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const inv = valuesOf(q)['Investment'];
    if (!f || inv === undefined) return false;
    const y = incomeByRounds((x) => f.a + f.b * x + inv);
    return shows(q, f.a + f.b * y);
  },
};

// ---------------------------------------------------------------- c5: induced consumption in the rise

export const inducedConsumptionTemplate: Template<McqQuestion> = {
  ...mcqMeta('induced-consumption-in-rise', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const di = rng.step(20, 500, 10);
    const dc = (di * b) / (1 - b);
    if (!whole(dc)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} The marginal propensity to consume is ${dec(b)}. Investment rises by ${crore(di)}. When income has settled at its new equilibrium, by how much has consumption risen?`),
      conventions: MODEL,
      hints: ['First find the rise in income: ΔY = ΔI ÷ (1 − MPC).', 'The rise in consumption is ΔY − ΔI, or MPC × ΔY.'],
      working: [
        { title: 'Rise in income', text: `ΔY = ${count(di)} ÷ ${dec(1 - b)} = ${count(di / (1 - b))}` },
        { title: 'Rise in consumption', text: `ΔC = ${dec(b)} × ${count(di / (1 - b))} = ${count(dc)}` },
      ],
      explanation: `Income rises by ${crore(di / (1 - b))}; of that, ${crore(di)} is the new investment and ${crore(dc)} is extra consumption induced round by round.`,
      answer: dc,
      errors: [
        err(di / (1 - b), 'Gave the whole rise in income.', 'The rise in income includes the new investment; consumption is the rest.', true),
        err(di * b, 'Counted only the first round of re-spending.', 'Each round’s extra income is partly spent again, so consumption keeps rising.'),
        err(di, 'Took consumption to rise by the new investment.', 'Consumption rises by MPC × ΔY.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const b = Number(/consume is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
    const di = Number((/rises by ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    return Number.isFinite(b) && Number.isFinite(di) && shows(q, di * (multiplierByRounds(b) - 1));
  },
};

// ---------------------------------------------------------------- c5: investment to reach full-employment income

export const investmentToTargetTemplate: Template<McqQuestion> = {
  ...mcqMeta('investment-to-reach-target', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8]);
    const a = rng.step(50, 300, 10);
    const inv = rng.step(100, 600, 10);
    const y = (a + inv) / (1 - b);
    const gap = rng.step(100, 2000, 100);
    const yf = y + gap;
    const di = gap * (1 - b);
    if (!whole(y) || !whole(di)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} Full-employment income is ${crore(yf)}. How much extra investment is needed to reach it?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b)],
          ['Investment now', crore(inv)],
        ]),
      ]),
      conventions: [...MODEL, NO_TAX],
      hints: ['Find equilibrium income now: Y = (a + I) ÷ (1 − b).', 'The shortfall is ΔY; extra investment = ΔY ÷ k.'],
      working: [
        { title: 'Income now', text: `Y = ${count(a + inv)} ÷ ${dec(1 - b)} = ${count(y)}` },
        { title: 'Shortfall', text: `${count(yf)} − ${count(y)} = ${count(gap)}` },
        { title: 'Extra investment', text: `${count(gap)} × (1 − ${dec(b)}) = ${count(di)}` },
      ],
      explanation: `Income now is ${crore(y)}, ${crore(gap)} short; with a multiplier of ${dec(1 / (1 - b))}, ${crore(di)} of extra investment closes the gap.`,
      answer: di,
      errors: [
        err(gap, 'Left out the multiplier: gave the shortfall in income.', 'Extra investment raises income by k times itself, so only the shortfall ÷ k is needed.', true),
        err(gap * b, 'Used 1 ÷ MPC as the multiplier.', 'k = 1 ÷ (1 − MPC), so extra investment = shortfall × (1 − MPC).'),
        err(yf * (1 - b) - a, 'Gave the total investment needed, not the extra.', `Investment is already ${crore(inv)}; only the addition is asked.`),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const inv = valuesOf(q)['Investment now'];
    const yf = Number((/income is ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    const add = Number(answerText(q).replace(/[^\d]/g, ''));
    if (!f || inv === undefined || !Number.isFinite(yf)) return false;
    return near(incomeByRounds((y) => f.a + f.b * y + inv + add), yf, 1e-6 * yf);
  },
};

// ---------------------------------------------------------------- c4: out of equilibrium (unplanned stock changes)

export const unplannedStocksTemplate: Template<McqQuestion> = {
  ...mcqMeta('unplanned-stock-change', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8]);
    const a = rng.step(50, 300, 10);
    const inv = rng.step(100, 600, 10);
    const ye = (a + inv) / (1 - b);
    if (!whole(ye)) return null;
    const above = rng.bool();
    const y = ye + (above ? 1 : -1) * rng.step(100, Math.min(1000, ye - 100), 100);
    if (y <= 0) return null;
    const ad = a + b * y + inv;
    const g = Math.abs(y - ad);
    const g2 = Math.abs(y - (b * y + inv));
    if (!whole(g) || !whole(g2) || Math.round(g) === 0 || Math.round(g2) === 0 || Math.round(g2) === Math.round(g)) return null;
    // Demand worked out without autonomous consumption: b × Y + I. A learner who makes that slip
    // compares this figure with output, so the slip may reverse the direction of the stock change.
    const slipBelowOutput = b * y + inv < y;
    const pile = (x: number) => `Unplanned stocks of ${crore(x)} pile up, so output will fall`;
    const runDown = (x: number) => `Stocks run down by ${crore(x)} more than planned, so output will rise`;
    const pileRise = (x: number) => `Unplanned stocks of ${crore(x)} pile up, so output will rise`;
    const runFall = (x: number) => `Stocks run down by ${crore(x)} more than planned, so output will fall`;
    const correct = above ? pile(g) : runDown(g);
    const errors: CommonError<string>[] = above
      ? [
          err(pileRise(g), 'Got the stock change right but the response of firms wrong.', 'Firms that cannot sell all they make cut output.', true),
          err(runDown(g), 'Compared demand and output the wrong way round.', `Demand of ${crore(ad)} is below output of ${crore(y)}, so goods are left unsold.`),
          err(pile(g2), 'Left autonomous consumption out of demand.', 'Aggregate demand is a + bY + I.'),
        ]
      : [
          err(runFall(g), 'Got the stock change right but the response of firms wrong.', 'Firms whose stocks are running down raise output.', true),
          err(pile(g), 'Compared demand and output the wrong way round.', `Demand of ${crore(ad)} is above output of ${crore(y)}, so stocks are drawn down.`),
          err(slipBelowOutput ? pile(g2) : runDown(g2), 'Left autonomous consumption out of demand.', 'Aggregate demand is a + bY + I.'),
        ];
    return textMcq(rng, {
      prompt: rich(`${opener(rng)} Output and income are now ${crore(y)}. What happens?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b)],
          ['Planned investment', crore(inv)],
        ]),
      ]),
      conventions: [...MODEL, NO_TAX],
      hints: ['Work out aggregate demand C + I at this income.', 'Compare it with output: what happens to stocks, and what do firms then do?'],
      working: [
        { title: 'Aggregate demand', text: `${count(a)} + ${dec(b)} × ${count(y)} + ${count(inv)} = ${count(ad)}` },
        { title: 'Compare', text: `Output ${count(y)} ${above ? '>' : '<'} demand ${count(ad)}: a gap of ${count(g)}` },
      ],
      explanation: above
        ? `Demand of ${crore(ad)} falls short of output of ${crore(y)}, so ${crore(g)} of goods go into stock unplanned. Firms cut output until income falls to the equilibrium of ${crore(ye)}.`
        : `Demand of ${crore(ad)} exceeds output of ${crore(y)}, so stocks fall by ${crore(g)} more than planned. Firms raise output until income rises to the equilibrium of ${crore(ye)}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const inv = valuesOf(q)['Planned investment'];
    const y = Number((/income are now ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    if (!f || inv === undefined || !Number.isFinite(y)) return false;
    const ad = f.a + f.b * y + inv;
    const g = Math.abs(y - ad);
    const want = y > ad ? `Unplanned stocks of ${crore(g)} pile up, so output will fall` : `Stocks run down by ${crore(g)} more than planned, so output will rise`;
    return answerText(q) === want;
  },
};

// ---------------------------------------------------------------- c5: MPC from two equilibria

export const mpcFromTwoEquilibriaTemplate: Template<McqQuestion> = {
  ...mcqMeta('mpc-from-two-equilibria', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 300, 10);
    const i1 = rng.step(100, 600, 10);
    const di = rng.step(20, 300, 10);
    const i2 = i1 + di;
    const y1 = (a + i1) / (1 - b);
    const y2 = (a + i2) / (1 - b);
    if (!whole(y1) || !whole(y2)) return null;
    const dy = y2 - y1;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} Investment rises and equilibrium income moves as below. Nothing else changes. What is the marginal propensity to consume?`, [
        table(['Situation', 'Investment', 'Equilibrium income'], [
          ['Before', crore(i1), crore(y1)],
          ['After', crore(i2), crore(y2)],
        ]),
      ]),
      conventions: [CRORE_UNITS, TWO_SECTOR, FIXED_PRICES, TWO_DP],
      hints: ['k = ΔY ÷ ΔI.', 'k = 1 ÷ (1 − MPC), so MPC = 1 − 1 ÷ k.'],
      working: [
        { title: 'Multiplier', text: `k = ${count(dy)} ÷ ${count(di)} = ${dec(dy / di)}` },
        { title: 'MPC', text: `1 − 1 ÷ ${dec(dy / di)} = ${dec(b)}` },
      ],
      explanation: `Income rises ${dec(dy / di)} times the rise in investment, so the MPS is ${dec(1 - b)} and the MPC is ${dec(b)}.`,
      answer: b,
      errors: [
        err(di / dy, 'Gave the MPS, ΔI ÷ ΔY, instead of the MPC.', 'ΔI ÷ ΔY = 1 ÷ k is the MPS; the MPC is 1 minus it.', true),
        err(1 - i2 / y2, 'Used the levels of investment and income instead of their changes.', 'The multiplier, and so the MPC, comes from the changes.'),
        err(dy / di, 'Gave the multiplier instead of the MPC.', 'k = ΔY ÷ ΔI; the MPC is 1 − 1 ÷ k.'),
        err(i2 / y2, 'Divided the new investment by the new income.', 'Use the changes: ΔI ÷ ΔY is the MPS.'),
      ],
      format: DEC,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const nums = rows.map((r) => r.slice(1).map((s) => Number(s.replace(/[^\d]/g, ''))));
    const [i1, y1] = nums[0] ?? [];
    const [i2, y2] = nums[1] ?? [];
    if ([i1, y1, i2, y2].some((x) => x === undefined || !Number.isFinite(x))) return false;
    const k = ((y2 as number) - (y1 as number)) / ((i2 as number) - (i1 as number));
    return shows(q, (k - 1) / k);
  },
};

// ---------------------------------------------------------------- c3: planned investment from a schedule of projects

const PROJECT_NAMES = ['Steel plant', 'Port terminal', 'Textile mill', 'Food park', 'Solar farm', 'Cement kiln', 'Data centre', 'Bus factory', 'Fertiliser unit', 'Paper mill'];

export const investmentScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('investment-from-mec-schedule', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.int(6, 12);
    const names = rng.shuffle(PROJECT_NAMES).slice(0, 5);
    const projects = names.map((name) => ({ name, cost: rng.step(50, 800, 50), mec: rng.int(4, 16) }));
    if (projects.some((p) => p.mec === r)) return null;
    const above = projects.filter((p) => p.mec > r);
    const below = projects.filter((p) => p.mec < r);
    if (above.length < 2 || below.length < 1) return null;
    const sum = (ps: typeof projects) => ps.reduce((s, p) => s + p.cost, 0);
    const best = projects.reduce((m, p) => (p.mec > m.mec ? p : m));
    if (projects.filter((p) => p.mec === best.mec).length > 1) return null;
    const total = sum(above);
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} Firms there can choose among the projects below. The market rate of interest is ${r}% a year. How much will firms plan to invest?`, [
        table(['Project', 'Cost', 'Expected return (MEC)'], projects.map((p) => [p.name, crore(p.cost), `${p.mec}% a year`])),
      ]),
      conventions: [CRORE_UNITS, 'Firms undertake every project whose marginal efficiency of capital is above the rate of interest, and none whose return is below it.'],
      hints: ['Compare each project’s expected return with the rate of interest.', 'Add the costs of the projects that clear the rate.'],
      working: [
        { title: 'Projects that clear the rate', text: above.map((p) => `${p.name} (${p.mec}%)`).join(', ') },
        { title: 'Planned investment', text: `${above.map((p) => count(p.cost)).join(' + ')} = ${count(total)}` },
      ],
      explanation: `Only projects earning more than the ${r}% the funds cost are worth doing; their costs add up to ${crore(total)}. A fall in the rate of interest would bring more projects in.`,
      answer: total,
      errors: [
        err(sum(below), 'Reversed the rule: chose the projects that earn less than the rate of interest.', 'A project is worth undertaking only when it earns more than its funds cost.', true),
        err(sum(projects), 'Ignored the rate of interest and counted every project.', 'Projects earning less than the rate of interest would lose money.'),
        err(best.cost, 'Counted only the project with the highest return.', 'Every project that clears the rate of interest is undertaken.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const r = Number(/rate of interest is (\d+)% a year/.exec(q.prompt.text)?.[1]);
    const rows = rowsOf(q);
    const total = rows.reduce((s, row) => {
      const cost = Number((row[1] ?? '').replace(/[^\d]/g, ''));
      const mec = Number(/(\d+)%/.exec(row[2] ?? '')?.[1]);
      return mec > r ? s + cost : s;
    }, 0);
    return Number.isFinite(r) && rows.length === 5 && shows(q, total);
  },
};

