/**
 * E14 consumption and saving function templates (c2): MPC from changes, APC and APS at a level of
 * income, the saving function that goes with a consumption function, the break-even income and
 * saving at a given income. Each verify reads the printed figures and works by a different route
 * (S = Y − C rather than S = −a + (1 − b)Y; break-even income by letting income follow consumption).
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { incomeByRounds } from './E14.math';
import {
  CRORE,
  CRORE_UNITS,
  DEC,
  TWO_DP,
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
  roundSafe,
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

// ---------------------------------------------------------------- c2: MPC from two observations

export const mpcFromChangesTemplate: Template<McqQuestion> = {
  ...mcqMeta('mpc-from-changes', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.7, 0.75, 0.8, 0.9]);
    const a = rng.step(100, 500, 50);
    const y1 = rng.step(1000, 6000, 100);
    const dy = rng.step(200, 1200, 100);
    const y2 = y1 + dy;
    const c1 = a + b * y1;
    const c2 = a + b * y2;
    if (!whole(c1) || !whole(c2)) return null;
    const dc = c2 - c1;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} National income rises from one year to the next, and consumption with it, as below. What is the marginal propensity to consume?`, [
        table(['Year', 'National income', 'Consumption'], [
          ['Year 1', crore(y1), crore(c1)],
          ['Year 2', crore(y2), crore(c2)],
        ]),
      ]),
      conventions: [CRORE_UNITS, TWO_DP],
      hints: ['MPC = change in consumption ÷ change in income.', 'Use the changes, not the levels.'],
      working: [
        { title: 'Changes', text: `ΔC = ${count(c2)} − ${count(c1)} = ${count(dc)}; ΔY = ${count(y2)} − ${count(y1)} = ${count(dy)}` },
        { title: 'MPC', text: `${count(dc)} ÷ ${count(dy)} = ${dec(b)}` },
      ],
      explanation: `Out of the extra ${crore(dy)} of income, ${crore(dc)} is spent, so the MPC is ${dec(b)}.`,
      answer: b,
      errors: [
        err(c2 / y2, 'Divided consumption by income in year 2: that is the APC, not the MPC.', 'The marginal propensity uses the change in consumption over the change in income.', true),
        err(1 - b, 'Gave the MPS, the share of the extra income saved.', 'The question asks for the share spent: ΔC ÷ ΔY.'),
        err(dy / dc, 'Divided the change in income by the change in consumption.', 'MPC is ΔC ÷ ΔY, which is less than 1.'),
        err(c1 / y1, 'Divided consumption by income in year 1: an APC.', 'Use the changes between the years, not one year’s levels.'),
        err(1 - c2 / y2, 'Gave the average propensity to save in year 2.', 'The question asks for the share of the extra income that is spent: ΔC ÷ ΔY.'),
      ],
      format: DEC,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const [y1, c1] = (rows[0] ?? []).slice(1).map((s) => Number(s.replace(/[^\d.]/g, '')));
    const [y2, c2] = (rows[1] ?? []).slice(1).map((s) => Number(s.replace(/[^\d.]/g, '')));
    if ([y1, c1, y2, c2].some((x) => x === undefined || !Number.isFinite(x))) return false;
    return shows(q, ((c2 as number) - (c1 as number)) / ((y2 as number) - (y1 as number)));
  },
};

// ---------------------------------------------------------------- c2: APC at a level of income

export const apcAtIncomeTemplate: Template<McqQuestion> = {
  ...mcqMeta('apc-at-income', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.7, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 600, 50);
    const y = rng.step(1000, 8000, 500);
    const c = a + b * y;
    const apc = roundSafe(c / y, 2);
    if (apc === null || !whole(c)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} What is the average propensity to consume at the income shown?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b)],
          ['National income', crore(y)],
        ]),
      ]),
      conventions: [CRORE_UNITS, TWO_DP],
      hints: ['First find consumption at this income.', 'APC = C ÷ Y.'],
      working: [
        { title: 'Consumption', text: `C = ${count(a)} + ${dec(b)} × ${count(y)} = ${count(c)}` },
        { title: 'APC', text: `${count(c)} ÷ ${count(y)} = ${(c / y).toFixed(4)}, or ${apc.toFixed(2)}` },
      ],
      explanation: `At an income of ${crore(y)}, consumption is ${crore(c)}, so the APC is ${apc.toFixed(2)}. It is above the MPC of ${dec(b)} because of the autonomous consumption.`,
      answer: c / y,
      errors: [
        err(b, 'Gave the MPC, the slope of the consumption function.', 'The average propensity is total consumption ÷ total income, which includes autonomous consumption.', true),
        err(1 - c / y, 'Gave the APS, the share of income saved.', 'APC is the share of income consumed.'),
        err(y / c, 'Divided income by consumption.', 'APC is C ÷ Y.'),
        err(1 - b, 'Gave the MPS, 1 − MPC.', 'The MPS is the share of extra income saved; APC is the share of total income consumed.'),
      ],
      format: DEC,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const y = tableValues(rowsOf(q))['National income'];
    if (!f || y === undefined) return false;
    return shows(q, (f.a + f.b * y) / y);
  },
};

// ---------------------------------------------------------------- c2: APS at a level of income

export const apsAtIncomeTemplate: Template<McqQuestion> = {
  ...mcqMeta('aps-at-income', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.7, 0.75, 0.8]);
    const a = rng.step(50, 400, 50);
    const y = rng.step(1000, 10000, 500);
    const c = a + b * y;
    const s = y - c;
    if (!whole(c) || s <= 0) return null;
    const aps = roundSafe(s / y, 2);
    if (aps === null || aps < 0.05) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} What is the average propensity to save at the income shown?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b)],
          ['National income', crore(y)],
        ]),
      ]),
      conventions: [CRORE_UNITS, TWO_DP],
      hints: ['Find consumption, then saving = Y − C.', 'APS = S ÷ Y; it is also 1 − APC.'],
      working: [
        { title: 'Consumption', text: `C = ${count(a)} + ${dec(b)} × ${count(y)} = ${count(c)}` },
        { title: 'Saving', text: `S = ${count(y)} − ${count(c)} = ${count(s)}` },
        { title: 'APS', text: `${count(s)} ÷ ${count(y)} = ${(s / y).toFixed(4)}, or ${aps.toFixed(2)}` },
      ],
      explanation: `Saving at this income is ${crore(s)}, so the APS is ${aps.toFixed(2)}, below the MPS of ${dec(1 - b)} because autonomous consumption is paid for out of income at every level.`,
      answer: s / y,
      errors: [
        err(1 - b, 'Gave the MPS, 1 − MPC, instead of the average propensity.', 'APS is total saving ÷ total income; with autonomous consumption it differs from the MPS.', true),
        err(c / y, 'Gave the APC, the share of income consumed.', 'APS is the share saved: 1 − APC.'),
        err(b, 'Gave the MPC.', 'The MPC is the slope of the consumption function, not a share saved.'),
        err((y - a) / y, 'Took only autonomous consumption off income.', 'Induced consumption bY must be taken off as well.'),
      ],
      format: DEC,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const y = tableValues(rowsOf(q))['National income'];
    if (!f || y === undefined) return false;
    return shows(q, 1 - (f.a + f.b * y) / y);
  },
};

// ---------------------------------------------------------------- c2: the saving function

const sFn = (a: number, s: number) => `S = ${a < 0 ? '−' : ''}${count(Math.abs(a))} + ${dec(s)}Y`;

export const savingFunctionTemplate: Template<McqQuestion> = {
  ...mcqMeta('saving-function-from-consumption', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.7, 0.75, 0.8, 0.85, 0.9]);
    const a = rng.step(40, 500, 20);
    const s = Math.round((1 - b) * 100) / 100;
    const errors: CommonError<string>[] = [
      err(sFn(a, s), 'Kept autonomous consumption as a plus in the saving function.', 'S = Y − C = Y − a − bY, so the intercept is −a: at zero income households dissave.', true),
      err(sFn(-a, b), 'Used the MPC as the slope of the saving function.', 'The slope of the saving function is the MPS, 1 − b.'),
      err(sFn(a, b), 'Copied the consumption function and only renamed it.', 'Saving is what is left of income after consumption: Y − C.'),
    ];
    return textMcq(rng, {
      prompt: rich(`${opener(rng)} Its consumption function is ${consumptionFn(a, b)}. Which is its saving function?`),
      conventions: [CRORE_UNITS, 'There are no taxes, so income is either consumed or saved.'],
      hints: ['Saving = income − consumption.', 'Write S = Y − (a + bY) and collect the terms.'],
      working: [
        { title: 'Saving', text: `S = Y − (${count(a)} + ${dec(b)}Y)` },
        { title: 'Collect terms', text: `S = −${count(a)} + (1 − ${dec(b)})Y = ${sFn(-a, s)}` },
      ],
      explanation: `Saving is income less consumption, so S = −${count(a)} + ${dec(s)}Y: the intercept is minus the autonomous consumption and the slope is the MPS, ${dec(s)}.`,
      correct: sFn(-a, s),
      errors,
    });
  }),
  verify(q) {
    const c = readLinear(/(C = [\d,]+ \+ [\d.]+Y)/.exec(q.prompt.text)?.[1] ?? '');
    if (!c) return false;
    const fits = (text: string) => {
      const f = readLinear(text);
      if (!f) return false;
      return [0, 1000, 5000].every((y) => near(f.a + f.b * y, y - (c.a + c.b * y), 1e-6));
    };
    const hits = q.options.filter((o) => fits(o.text));
    return hits.length === 1 && hits[0]?.id === q.answer && answerText(q).startsWith('S = −');
  },
};

// ---------------------------------------------------------------- c2: break-even income

export const breakEvenIncomeTemplate: Template<McqQuestion> = {
  ...mcqMeta('break-even-income', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.75, 0.8, 0.9]);
    const a = rng.step(40, 600, 20);
    const yb = a / (1 - b);
    if (!whole(yb)) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} At what level of national income is saving zero?`, [table(FIGURES, [['Consumption function', consumptionFn(a, b)]])]),
      conventions: [CRORE_UNITS, 'There are no taxes, so income is either consumed or saved.'],
      hints: ['Saving is zero where consumption equals income: set Y = a + bY.'],
      working: [
        { title: 'Set C = Y', text: `Y = ${count(a)} + ${dec(b)}Y, so (1 − ${dec(b)})Y = ${count(a)}` },
        { title: 'Break-even income', text: `Y = ${count(a)} ÷ ${dec(1 - b)} = ${count(yb)}` },
      ],
      explanation: `At ${crore(yb)} all income is consumed (APC = 1) and saving is zero; below it households dissave, above it they save.`,
      answer: yb,
      errors: [
        err(a / b, 'Divided by the MPC instead of by 1 − MPC.', 'Solving Y = a + bY gives Y = a ÷ (1 − b).', true),
        err(a, 'Took autonomous consumption as the break-even income.', 'At an income equal to a, consumption is a + b × a, more than income.'),
        err(a / (1 + b), 'Moved bY across without changing its sign.', 'Y − bY = a, so Y = a ÷ (1 − b).'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    if (!f) return false;
    return shows(q, incomeByRounds((y) => f.a + f.b * y));
  },
};

// ---------------------------------------------------------------- c2: saving at a given income

export const savingAtIncomeTemplate: Template<McqQuestion> = {
  ...mcqMeta('saving-at-income', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([0.6, 0.7, 0.75, 0.8, 0.9]);
    const a = rng.step(50, 400, 50);
    const y = rng.step(1000, 10000, 500);
    const sv = -a + (1 - b) * y;
    if (!whole(sv) || sv < 50) return null;
    return numericMcq(rng, {
      prompt: rich(`${opener(rng)} How much do households save at the income shown?`, [
        table(FIGURES, [
          ['Consumption function', consumptionFn(a, b)],
          ['National income', crore(y)],
        ]),
      ]),
      conventions: [CRORE_UNITS, 'There are no taxes, so income is either consumed or saved.'],
      hints: ['Saving function: S = −a + (1 − b)Y.', 'Or find C first and take it off Y.'],
      working: [
        { title: 'Saving function', text: `S = −${count(a)} + ${dec(1 - b)}Y` },
        { title: 'At this income', text: `S = −${count(a)} + ${dec(1 - b)} × ${count(y)} = ${count(sv)}` },
      ],
      explanation: `Consumption is ${crore(y - sv)}, so ${crore(sv)} of the income of ${crore(y)} is saved.`,
      answer: sv,
      errors: [
        err((1 - b) * y, 'Left autonomous consumption out of the saving function.', 'S = −a + (1 − b)Y: autonomous consumption is paid out of income too.', true),
        err(a + (1 - b) * y, 'Added autonomous consumption to saving.', 'Autonomous consumption is spent, so it lowers saving: the intercept is −a.'),
        err(y - a, 'Took only autonomous consumption off income.', 'Induced consumption bY is spent as well.'),
        err(y * b - a, 'Used the MPC as the share saved.', 'The share of extra income saved is the MPS, 1 − b.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const f = fnIn(q, 'Consumption function');
    const y = tableValues(rowsOf(q))['National income'];
    if (!f || y === undefined) return false;
    return shows(q, y - (f.a + f.b * y));
  },
};
