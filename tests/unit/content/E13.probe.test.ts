/**
 * Examiner probe for E13. For seeds 1000 to 1300 of every template, the answer and every wrong
 * option are recomputed from the printed question alone (prompt text, tables, conventions), with
 * plain arithmetic written here: each wrong option must be the exact result of the mistake it is
 * named after. True/false verdicts are judged from the examiner's own reading of each statement.
 * Each test records the branch every seed took and fails if a branch the template can take never
 * appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, Question, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E13';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

/** '₹ 1,20,000 crore', '12.50%', '127.00' as a number. */
function num(s: string | undefined): number {
  if (s === undefined) return NaN;
  const m = /-?[\d,]+(\.\d+)?/.exec(s);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

/** The item table as label → amount. */
function tableOf(q: Question, t = 0): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of q.prompt.tables?.[t]?.rows ?? []) m.set(r[0] ?? '', num(r[1]));
  return m;
}
const get = (m: Map<string, number>, label: string): number => {
  const v = m.get(label);
  if (v === undefined) throw new Error(`no row ${label}`);
  return v;
};
const opt = (m: Map<string, number>, label: string): number | undefined => m.get(label);
const rupees = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((x) => Number((x[1] ?? '').replace(/,/g, '')));
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/**
 * Checks the shown answer against `answer` and every wrong option against the slip its mistake names.
 * `dp` is the number of decimals the options show.
 */
function checkNumeric(q: McqQuestion, dp: number, answer: number, slips: Record<string, number>, where: string) {
  const tol = 0.5 * 10 ** -dp + 1e-9;
  expect(Math.abs(num(optionText(q, q.answer)) - answer), `${where}: answer`).toBeLessThanOrEqual(tol);
  expect(q.options).toHaveLength(4);
  expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
  for (const e of q.errors) {
    const slip = slips[e.mistake];
    expect(slip, `${where}: unknown mistake “${e.mistake}”`).toBeDefined();
    expect(Math.abs(num(optionText(q, String(e.value))) - (slip ?? NaN)), `${where}: ${e.mistake}`).toBeLessThanOrEqual(tol);
  }
}

/** Runs `probe` over all seeds; it returns a branch label. Every label in `branches` must appear. */
function sweep<Q extends Question>(id: string, branches: string[], probe: (q: Q, where: string) => string) {
  const seen = new Set<string>();
  for (const seed of SEEDS) seen.add(probe(build<Q>(id, seed), `${id} seed ${seed}`));
  for (const b of branches) expect(seen.has(b), `${id}: branch ${b} never drawn`).toBe(true);
}

// ---------------------------------------------------------------- labels as printed

const GDP = 'Gross domestic product at market prices';
const DEP = 'Depreciation (consumption of fixed capital)';
const IT = 'Indirect taxes';
const SUB = 'Subsidies';
const FIA = 'Factor income received from abroad';
const FPA = 'Factor income paid to abroad';
const PFCE = 'Private final consumption expenditure';
const GFCE = 'Government final consumption expenditure';
const GFCF = 'Gross fixed capital formation';
const STOCK = 'Change in stocks';
const X = 'Exports of goods and services';
const M = 'Imports of goods and services';

function spend(m: Map<string, number>) {
  return {
    absorption: get(m, PFCE) + get(m, GFCE) + get(m, GFCF) + get(m, STOCK),
    x: get(m, X),
    imp: get(m, M),
    stock: get(m, STOCK),
  };
}

// ---------------------------------------------------------------- aggregates (c1)

describe('E13 probe: aggregates', () => {
  it('gnp-from-gdp', () => {
    sweep<McqQuestion>('E13.gnp-from-gdp', ['dep', 'no-dep'], (q, w) => {
      const m = tableOf(q);
      const gdp = get(m, GDP);
      const [r, p] = [get(m, FIA), get(m, FPA)];
      const dep = opt(m, DEP);
      const a = gdp + r - p;
      const slips: Record<string, number> = {
        'Applied net factor income from abroad with the wrong sign.': gdp - (r - p),
        'Added the factor income paid to abroad as well.': gdp + r + p,
        'Added the income received from abroad but forgot the income paid to abroad.': gdp + r,
        'Took GNP to be the same as GDP.': gdp,
      };
      if (dep !== undefined) slips['Also subtracted depreciation.'] = a - dep;
      checkNumeric(q, 0, a, slips, w);
      return dep === undefined ? 'no-dep' : 'dep';
    });
    // NFIA sign is drawn both ways.
    const signs = new Set(SEEDS.map((s) => {
      const m = tableOf(build<McqQuestion>('E13.gnp-from-gdp', s));
      return get(m, FIA) > get(m, FPA) ? 'nfia+' : 'nfia-';
    }));
    expect([...signs].sort()).toEqual(['nfia+', 'nfia-']);
  });

  it('ndp-fc-from-gdp-mp', () => {
    sweep<McqQuestion>('E13.ndp-fc-from-gdp-mp', ['ok'], (q, w) => {
      const m = tableOf(q);
      const [gdp, dep, it, sub] = [get(m, GDP), get(m, DEP), get(m, IT), get(m, SUB)];
      checkNumeric(q, 0, gdp - dep - (it - sub), {
        'Added net indirect taxes instead of subtracting them.': gdp - dep + (it - sub),
        'Left depreciation in.': gdp - (it - sub),
        'Subtracted the subsidies as well as the indirect taxes.': gdp - dep - it - sub,
        'Ignored the subsidies.': gdp - dep - it,
      }, w);
      return 'ok';
    });
  });

  it('national-income-from-gdp', () => {
    sweep<McqQuestion>('E13.national-income-from-gdp', ['nfia+', 'nfia-'], (q, w) => {
      const m = tableOf(q);
      const [gdp, dep, it, sub, r, p] = [get(m, GDP), get(m, DEP), get(m, IT), get(m, SUB), get(m, FIA), get(m, FPA)];
      const n = r - p;
      const t = it - sub;
      checkNumeric(q, 0, gdp + n - dep - t, {
        'Added net indirect taxes instead of subtracting them.': gdp + n - dep + t,
        'Left depreciation in.': gdp + n - t,
        'Applied net factor income from abroad with the wrong sign.': gdp - n - dep - t,
        'Subtracted the subsidies as well as the indirect taxes.': gdp + n - dep - it - sub,
        'Left out net factor income from abroad.': gdp - dep - t,
      }, w);
      return n > 0 ? 'nfia+' : 'nfia-';
    });
  });

  it('basic-prices: both the basic-price and the market-price question', () => {
    sweep<McqQuestion>('E13.basic-prices', ['basic', 'market'], (q, w) => {
      const m = tableOf(q);
      const fc = get(m, 'Gross value added at factor cost');
      const [pT, pS, prT, prS] = [get(m, 'Production taxes'), get(m, 'Production subsidies'), get(m, 'Product taxes'), get(m, 'Product subsidies')];
      const basic = fc + pT - pS;
      const mp = basic + prT - prS;
      expect(q.conventions.join(' ')).toMatch(/GST and customs duty/);
      if (/market prices\?/.test(q.prompt.text)) {
        checkNumeric(q, 0, mp, {
          'Stopped at GVA at basic prices.': basic,
          'Left out the production taxes and subsidies.': fc + prT - prS,
          'Added every subsidy as though it were a tax.': fc + pT + pS + prT + prS,
          'Added the product subsidies.': basic + prT + prS,
        }, w);
        return 'market';
      }
      checkNumeric(q, 0, basic, {
        'Included product taxes and subsidies in basic prices.': mp,
        'Added the production subsidies.': fc + pT + pS,
        'Reversed the signs: subtracted production taxes and added production subsidies.': fc - pT + pS,
        'Used the product taxes and subsidies in place of the production taxes and subsidies.': fc + prT - prS,
      }, w);
      return 'basic';
    });
  });

  it('term-definition: the answer is the term or definition that belongs together', () => {
    const DEFS: Record<string, RegExp> = {
      'Gross domestic product': /within the domestic territory/,
      'Gross national product': /by the normal residents of a country during a year, at home or abroad/,
      'Net factor income from abroad': /earned by normal residents from abroad less/,
      Depreciation: /wear and tear/,
      'Net indirect taxes': /^Indirect taxes less subsidies\.$/,
      'National income': /^Net national product at factor cost/,
      'Transfer payment': /without any good or service/,
      'Intermediate consumption': /used up as inputs/,
      'Mixed income': /self-employed/,
      'Personal income': /actually received by households/,
      'Real GDP': /constant prices of a base year/,
      'Nominal GDP': /prices of the year in which/,
    };
    sweep<McqQuestion>('E13.term-definition', ['ask-term', 'ask-meaning'], (q) => {
      const answer = optionText(q, q.answer);
      const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
      if (DEFS[quoted] !== undefined) {
        expect(DEFS[quoted]?.test(answer)).toBe(true);
        return 'ask-meaning';
      }
      expect(DEFS[answer]?.test(q.prompt.text.replace(/^.*\n\n/s, '').replace(/^[^“]*“|” Which.*$/g, ''))).toBe(true);
      return 'ask-term';
    });
  });

  it('tf-aggregates: fixed statements and the NDP claim', () => {
    const VERDICT: Record<string, boolean> = {
      'When net factor income from abroad is negative, gross national product is smaller than gross domestic product.': true,
      'Gross national product exceeds gross domestic product when factor income paid to abroad exceeds factor income received from abroad.': false,
      'When subsidies exceed indirect taxes, GDP at factor cost is larger than GDP at market prices.': true,
      'Net national product at market prices is always larger than national income.': false,
      'Net domestic product at market prices can never exceed gross domestic product at market prices.': true,
      'Gross domestic product includes the income earned in India by a foreign bank’s Indian branch.': true,
    };
    sweep<TfQuestion>('E13.tf-aggregates', ['fixed', 'claim-true', 'claim-false'], (q) => {
      const s = q.prompt.text.split('\n\n').slice(1).join('\n\n');
      expect(q.marks).toBe(2);
      if (VERDICT[s] !== undefined) {
        expect(q.answer).toBe(VERDICT[s]);
        return 'fixed';
      }
      const m = tableOf(q);
      const right = get(m, GDP) - get(m, DEP) - get(m, IT) + get(m, SUB);
      const claimed = rupees(s)[0];
      expect(q.answer).toBe(claimed === right);
      return q.answer ? 'claim-true' : 'claim-false';
    });
  });
});

// ---------------------------------------------------------------- personal and disposable income (c2)

const NI = 'National income';
const CT = 'Corporation tax';
const UP = 'Undistributed profits';
const SS = 'Social security contributions';
const TR = 'Transfer payments received by households';

describe('E13 probe: personal and disposable income', () => {
  it('personal-income-from-ni', () => {
    sweep<McqQuestion>('E13.personal-income-from-ni', ['ok'], (q, w) => {
      const m = tableOf(q);
      const [ni, ct, up, ss, tr] = [get(m, NI), get(m, CT), get(m, UP), get(m, SS), get(m, TR)];
      const a = ni - ct - up - ss + tr;
      checkNumeric(q, 0, a, {
        'Subtracted the transfer payments instead of adding them.': a - 2 * tr,
        'Did not deduct corporation tax.': a + ct,
        'Did not deduct undistributed profits.': a + up,
        'Left out the transfer payments.': a - tr,
      }, w);
      return 'ok';
    });
  });

  it('disposable-income-from-pi', () => {
    sweep<McqQuestion>('E13.disposable-income-from-pi', ['ok'], (q, w) => {
      const m = tableOf(q);
      const [pi, dt, ct, it] = [get(m, 'Personal income'), get(m, 'Personal direct taxes'), get(m, CT), get(m, IT)];
      const a = pi - dt;
      checkNumeric(q, 0, a, {
        'Deducted corporation tax as well.': a - ct,
        'Deducted indirect taxes as well.': a - it,
        'Deducted every tax in the table.': pi - dt - ct - it,
        'Added the personal direct taxes.': pi + dt,
      }, w);
      return 'ok';
    });
  });

  it('disposable-income-from-ni', () => {
    sweep<McqQuestion>('E13.disposable-income-from-ni', ['ok'], (q, w) => {
      const m = tableOf(q);
      const [ni, ct, up, ss, tr, dt, it] = [get(m, NI), get(m, CT), get(m, UP), get(m, SS), get(m, TR), get(m, 'Personal direct taxes'), get(m, IT)];
      const pi = ni - ct - up - ss + tr;
      const a = pi - dt;
      checkNumeric(q, 0, a, {
        'Subtracted the transfer payments instead of adding them.': a - 2 * tr,
        'Stopped at personal income.': pi,
        'Deducted indirect taxes as well.': a - it,
        'Did not deduct corporation tax.': a + ct,
      }, w);
      return 'ok';
    });
  });

  it('personal-income-from-nnp-mp', () => {
    sweep<McqQuestion>('E13.personal-income-from-nnp-mp', ['ok'], (q, w) => {
      const m = tableOf(q);
      const [nnp, it, sub, ct, up, ss, tr] = [get(m, 'Net national product at market prices'), get(m, IT), get(m, SUB), get(m, CT), get(m, UP), get(m, SS), get(m, TR)];
      const ni = nnp - it + sub;
      const a = ni - ct - up - ss + tr;
      checkNumeric(q, 0, a, {
        'Took NNP at market prices as national income.': nnp - ct - up - ss + tr,
        'Subtracted the subsidies instead of adding them back.': nnp - it - sub - ct - up - ss + tr,
        'Subtracted the transfer payments instead of adding them.': ni - ct - up - ss - tr,
        'Kept corporation tax and undistributed profits in personal income.': ni - ss + tr,
      }, w);
      return 'ok';
    });
  });

  it('tf-personal-income: fixed statements and the personal-income claim', () => {
    const VERDICT: Record<string, boolean> = {
      'Transfer payments are part of personal income but not of national income.': true,
      'Undistributed profits are part of national income but not of personal income.': true,
      'Corporation tax is deducted a second time when moving from personal income to personal disposable income.': false,
      'Personal income can be larger than national income.': true,
      'Personal disposable income is the income households have left to spend on consumption or to save.': true,
      'Indirect taxes are deducted from personal income to find personal disposable income.': false,
    };
    sweep<TfQuestion>('E13.tf-personal-income', ['fixed', 'claim-true', 'claim-false'], (q) => {
      const s = q.prompt.text.split('\n\n').slice(1).join('\n\n');
      if (VERDICT[s] !== undefined) {
        expect(q.answer).toBe(VERDICT[s]);
        return 'fixed';
      }
      const m = tableOf(q);
      const right = get(m, NI) - get(m, CT) - get(m, UP) - get(m, SS) + get(m, TR);
      expect(q.answer).toBe(rupees(s)[0] === right);
      return q.answer ? 'claim-true' : 'claim-false';
    });
  });
});

// ---------------------------------------------------------------- value-added method (c3)

describe('E13 probe: value added', () => {
  it('value-added-firm', () => {
    sweep<McqQuestion>('E13.value-added-firm', ['ok'], (q, w) => {
      const m = tableOf(q);
      const [sales, op, cl, raw, power, wages] = ['Sales', 'Opening stock', 'Closing stock', 'Purchase of raw materials', 'Power and fuel', 'Wages and salaries'].map((l) => get(m, l)) as number[];
      const output = sales! + cl! - op!;
      const a = output - raw! - power!;
      checkNumeric(q, 0, a, {
        'Took the value of output as value added.': output,
        'Deducted wages as though they were an input.': a - wages!,
        'Ignored the change in stock.': sales! - raw! - power!,
        'Added the closing stock without taking off the opening stock.': sales! + cl! - raw! - power!,
      }, w);
      return 'ok';
    });
  });

  it('value-added-chain: every chain, stage by stage', () => {
    sweep<McqQuestion>('E13.value-added-chain', ['3 stages', '4 stages'], (q, w) => {
      const sales = (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));
      const bought = num(/worth (₹ [\d,]+ lakh)/.exec(q.prompt.text)?.[1]);
      let added = 0;
      sales.forEach((s, i) => (added += s - (i === 0 ? bought : sales[i - 1]!)));
      const total = sales.reduce((s, x) => s + x, 0);
      const final = sales[sales.length - 1]!;
      expect(q.conventions.join(' ')).toMatch(/buys its inputs only from the stage before it/);
      checkNumeric(q, 0, added, {
        'Added the sales of every stage.': total,
        'Took the final sale without deducting the first stage’s inputs.': final,
        'Added every sale and took off only the first stage’s inputs.': total - bought,
        'Counted only the value added by the last stage.': final - sales[sales.length - 2]!,
      }, w);
      return `${sales.length} stages`;
    });
  });

  it('value-added-economy', () => {
    sweep<McqQuestion>('E13.value-added-economy', ['ok'], (q, w) => {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const out = rows.reduce((s, r) => s + num(r[1]), 0);
      const ic = rows.reduce((s, r) => s + num(r[2]), 0);
      const dep = rows.reduce((s, r) => s + num(r[3]), 0);
      const [it, sub] = rupees(q.prompt.text) as [number, number];
      const gva = out - ic;
      const a = gva - dep - it + sub;
      checkNumeric(q, 0, a, {
        'Added the value of output without deducting intermediate consumption.': out - dep - it + sub,
        'Left depreciation in.': gva - it + sub,
        'Added net indirect taxes instead of subtracting them.': gva - dep + it - sub,
        'Did not adjust for net indirect taxes.': gva - dep,
        'Subtracted the indirect taxes but ignored the subsidies.': gva - dep - it,
        'Subtracted the subsidies as well as the indirect taxes.': gva - dep - it - sub,
      }, w);
      return 'ok';
    });
  });
});

// ---------------------------------------------------------------- income method (c4)

describe('E13 probe: income method', () => {
  it('income-method-ndp-fc: pensions or scholarships', () => {
    sweep<McqQuestion>('E13.income-method-ndp-fc', ['Old-age pensions paid by the government', 'Scholarships paid by the government'], (q, w) => {
      const m = tableOf(q);
      const label = [...m.keys()].find((k) => /paid by the government/.test(k)) ?? '';
      const tr = get(m, label);
      const it = get(m, IT);
      const a = get(m, 'Compensation of employees') + get(m, 'Rent') + get(m, 'Interest') + get(m, 'Profit') + get(m, 'Mixed income of the self-employed');
      checkNumeric(q, 0, a, {
        'Counted the transfer payments as income.': a + tr,
        'Left out mixed income of the self-employed.': a - get(m, 'Mixed income of the self-employed'),
        'Added the indirect taxes.': a + it,
        'Added every item in the table.': a + tr + it,
      }, w);
      return label;
    });
  });

  it('income-method-national: national income and GNP at market prices', () => {
    sweep<McqQuestion>('E13.income-method-national', ['ni', 'gnp'], (q, w) => {
      const m = tableOf(q);
      const ess = get(m, 'Employers’ contribution to social security schemes');
      const ct = get(m, CT);
      const up = get(m, UP);
      const tr = get(m, 'Old-age pensions paid by the government');
      const [r, p] = [get(m, FIA), get(m, FPA)];
      const ndp = get(m, 'Wages and salaries') + ess + get(m, 'Rent') + get(m, 'Interest') + get(m, 'Dividends') + ct + up + get(m, 'Mixed income of the self-employed');
      const n = r - p;
      const ni = ndp + n;
      const gnp = /gross national product at market prices\?/.test(q.prompt.text);
      const a = gnp ? ni + get(m, DEP) + get(m, IT) - get(m, SUB) : ni;
      const slips: Record<string, number> = {
        'Counted the old-age pensions as income.': a + tr,
        'Applied net factor income from abroad with the wrong sign.': a - 2 * n,
        'Left out employers’ contribution to social security.': a - ess,
        'Counted only dividends as profit.': a - ct - up,
        'Added the factor income paid to abroad instead of subtracting it.': a + 2 * p,
      };
      if (gnp) {
        const [dep, it, sub] = [get(m, DEP), get(m, IT), get(m, SUB)];
        slips['Added the subsidies as well as the indirect taxes.'] = ni + dep + it + sub;
        slips['Subtracted net indirect taxes instead of adding them.'] = ni + dep - it + sub;
        slips['Left out depreciation.'] = ni + it - sub;
      }
      checkNumeric(q, 0, a, slips, w);
      return gnp ? 'gnp' : 'ni';
    });
  });

  it('operating-surplus-by-difference', () => {
    sweep<McqQuestion>('E13.operating-surplus-by-difference', ['ok'], (q, w) => {
      const m = tableOf(q);
      const s = spend(m);
      const gdp = s.absorption + s.x - s.imp;
      const [dep, it, sub, coe, mixed] = [get(m, DEP), get(m, IT), get(m, SUB), get(m, 'Compensation of employees'), get(m, 'Mixed income of the self-employed')];
      const a = gdp - dep - it + sub - coe - mixed;
      checkNumeric(q, 0, a, {
        'Did not take out net indirect taxes.': a + it - sub,
        'Did not take out depreciation.': a + dep,
        'Added imports instead of subtracting them.': a + 2 * s.imp,
        'Forgot to take out mixed income.': a + mixed,
        'Subtracted the subsidies as well as the indirect taxes.': a - 2 * sub,
        'Left out the change in stocks.': a - s.stock,
      }, w);
      return 'ok';
    });
  });

  it('tf-income-method: fixed statements and the NDP claim', () => {
    const VERDICT: Record<string, boolean> = {
      'Under the income method, profit is the sum of dividends, corporation tax and undistributed profits.': true,
      'Employers’ contributions to social security schemes for their employees are part of compensation of employees.': true,
      'Capital gains on the sale of shares are included in the operating surplus.': false,
      'Mixed income of the self-employed is left out of national income because it cannot be split into wages, rent, interest and profit.': false,
      'Old-age pensions paid by the government are added under the income method.': false,
    };
    sweep<TfQuestion>('E13.tf-income-method', ['fixed', 'claim-true', 'claim-false'], (q) => {
      const s = q.prompt.text.split('\n\n').slice(1).join('\n\n');
      if (VERDICT[s] !== undefined) {
        expect(q.answer).toBe(VERDICT[s]);
        return 'fixed';
      }
      const m = tableOf(q);
      const right = get(m, 'Compensation of employees') + get(m, 'Rent') + get(m, 'Interest') + get(m, 'Profit') + get(m, 'Mixed income of the self-employed');
      expect(q.answer).toBe(rupees(s)[0] === right);
      return q.answer ? 'claim-true' : 'claim-false';
    });
  });
});

// ---------------------------------------------------------------- expenditure method (c5) and what counts (c6)

describe('E13 probe: expenditure method and what counts', () => {
  it('expenditure-gdp-mp', () => {
    sweep<McqQuestion>('E13.expenditure-gdp-mp', ['ok'], (q, w) => {
      const s = spend(tableOf(q));
      const a = s.absorption + s.x - s.imp;
      checkNumeric(q, 0, a, {
        'Added imports instead of subtracting them.': s.absorption + s.x + s.imp,
        'Left out the change in stocks.': a - s.stock,
        'Ignored the imports.': s.absorption + s.x,
        'Left out exports.': s.absorption - s.imp,
      }, w);
      return 'ok';
    });
  });

  it('expenditure-ndp-fc', () => {
    sweep<McqQuestion>('E13.expenditure-ndp-fc', ['ok'], (q, w) => {
      const m = tableOf(q);
      const s = spend(m);
      const gdp = s.absorption + s.x - s.imp;
      const [dep, it, sub] = [get(m, DEP), get(m, IT), get(m, SUB)];
      const a = gdp - dep - it + sub;
      checkNumeric(q, 0, a, {
        'Added net indirect taxes instead of subtracting them.': gdp - dep + it - sub,
        'Added imports instead of subtracting them.': a + 2 * s.imp,
        'Left depreciation in.': gdp - it + sub,
        'Subtracted the subsidies as well as the indirect taxes.': gdp - dep - it - sub,
      }, w);
      return 'ok';
    });
  });

  it('expenditure-national-income', () => {
    sweep<McqQuestion>('E13.expenditure-national-income', ['nfia+', 'nfia-'], (q, w) => {
      const m = tableOf(q);
      const s = spend(m);
      const gdp = s.absorption + s.x - s.imp;
      const [dep, it, sub, r, p, pen] = [get(m, DEP), get(m, IT), get(m, SUB), get(m, FIA), get(m, FPA), get(m, 'Old-age pensions paid by the government')];
      const n = r - p;
      const a = gdp + n - dep - it + sub;
      checkNumeric(q, 0, a, {
        'Counted the old-age pensions as government spending.': a + pen,
        'Added imports instead of subtracting them.': a + 2 * s.imp,
        'Applied net factor income from abroad with the wrong sign.': gdp - n - dep - it + sub,
        'Added net indirect taxes instead of subtracting them.': gdp + n - dep + it - sub,
        'Left depreciation in.': a + dep,
        'Subtracted the subsidies as well as the indirect taxes.': gdp + n - dep - it - sub,
        'Left out the change in stocks.': a - s.stock,
      }, w);
      return n > 0 ? 'nfia+' : 'nfia-';
    });
  });

  it('gdp-from-mixed-items', () => {
    sweep<McqQuestion>('E13.gdp-from-mixed-items', ['ok'], (q, w) => {
      const m = tableOf(q);
      const s = spend(m);
      const a = s.absorption + s.x - s.imp;
      const [pen, sh, sec] = [get(m, 'Old-age pensions paid by the government'), get(m, 'Purchase of shares and bonds by households'), get(m, 'Purchase of second-hand goods by households')];
      checkNumeric(q, 0, a, {
        'Counted the old-age pensions as government spending.': a + pen,
        'Counted the purchase of shares and bonds.': a + sh,
        'Counted the purchase of second-hand goods.': a + sec,
        'Added every item in the table.': a + pen + sh + sec,
        'Left out the change in stocks.': a - s.stock,
        'Left out exports.': a - s.x,
      }, w);
      return 'ok';
    });
  });

  // The examiner's own reading of each item, independent of the template's list.
  const COUNTED: Record<string, boolean> = {
    'The rent that owner-occupiers would pay for the houses they live in': true,
    'Wheat grown by a farmer and kept for the family’s own use': true,
    'Commission earned by a broker on the sale of a second-hand car': true,
    'Free meals given by an employer to its employees': true,
    'The salary of a teacher in a government school': true,
    'A new house built during the year': true,
    'An old-age pension paid by the government': false,
    'The price paid for a second-hand car': false,
    'Money spent by a household on buying shares of a company': false,
    'Cooking and cleaning done by a family member for the household': false,
    'A scholarship given to a student by the government': false,
    'A capital gain on the sale of a plot of land': false,
    'A lottery prize won by a shopkeeper': false,
  };

  it('counted-in-national-income: one right item, three of the other kind', () => {
    sweep<McqQuestion>('E13.counted-in-national-income', ['included', 'left out'], (q) => {
      const askIncluded = /included in/.test(q.prompt.text);
      for (const o of q.options) {
        const v = COUNTED[o.text];
        expect(v, o.text).toBeDefined();
        expect(v === askIncluded).toBe(o.id === q.answer);
      }
      return askIncluded ? 'included' : 'left out';
    });
  });

  it('tf-counted', () => {
    sweep<TfQuestion>('E13.tf-counted', ['true', 'false'], (q) => {
      const s = q.prompt.text.split('\n\n').slice(1).join('\n\n');
      const mm = /^(.*) is (included in|left out of) national income\.$/.exec(s);
      expect(mm).not.toBeNull();
      const v = COUNTED[mm?.[1] ?? ''];
      expect(v).toBeDefined();
      expect(q.answer).toBe(v === (mm?.[2] === 'included in'));
      return String(q.answer);
    });
  });
});

// ---------------------------------------------------------------- real and nominal (c7)

describe('E13 probe: real and nominal', () => {
  it('real-or-nominal-gdp: both directions', () => {
    sweep<McqQuestion>('E13.real-or-nominal-gdp', ['to-real', 'to-nominal'], (q, w) => {
      const given = rupees(q.prompt.text)[0]!;
      const d = Number(/deflator (?:for the year )?is (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.[1]);
      expect(d).toBeGreaterThan(100);
      if (/real GDP\?|constant prices\.$/.test(q.prompt.text)) {
        checkNumeric(q, 0, Math.round((given * 100) / d), {
          'Multiplied by the deflator instead of dividing.': (given * d) / 100,
          'Took the price rise off nominal GDP as a percentage of nominal GDP.': given * (1 - (d - 100) / 100),
          'Took nominal GDP as real GDP.': given,
        }, w);
        return 'to-real';
      }
      checkNumeric(q, 0, Math.round((given * d) / 100), {
        'Divided by the deflator instead of multiplying.': (given * 100) / d,
        'Took the price rise off real GDP instead of adding it.': given * (1 - (d - 100) / 100),
        'Took real GDP as nominal GDP.': given,
      }, w);
      return 'to-nominal';
    });
  });

  it('gdp-deflator: after the base year and before it', () => {
    sweep<McqQuestion>('E13.gdp-deflator', ['after', 'before'], (q, w) => {
      const [n, r] = rupees(q.prompt.text) as [number, number];
      const d = (n / r) * 100;
      const before = /earlier than the base year/.test(q.prompt.text);
      // The prompt's statement about prices agrees with the figures.
      expect(d < 100).toBe(before);
      const gap = Math.abs(n - r);
      const slips: Record<string, number> = before
        ? {
            'Divided real GDP by nominal GDP.': (r / n) * 100,
            'Added the price fall instead of subtracting it.': 100 + (100 - d),
            'Measured the price fall against nominal GDP.': 100 - (gap / n) * 100,
            'Gave the percentage fall in prices instead of the index.': 100 - d,
          }
        : {
            'Divided real GDP by nominal GDP.': (r / n) * 100,
            'Gave the percentage rise in prices instead of the index.': d - 100,
            'Measured the price rise against nominal GDP.': 100 + (gap / n) * 100,
          };
      checkNumeric(q, 2, d, slips, w);
      return before ? 'before' : 'after';
    });
  });

  const growthRows = (q: Question) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => r.slice(1).map((c) => num(c)));

  it('real-growth-rate', () => {
    sweep<McqQuestion>('E13.real-growth-rate', ['ok'], (q, w) => {
      const [[n1, d1], [n2, d2]] = growthRows(q) as [[number, number], [number, number]];
      const r1 = (n1 / d1) * 100;
      const r2 = (n2 / d2) * 100;
      const g = ((r2 - r1) / r1) * 100;
      const nominalGrowth = ((n2 - n1) / n1) * 100;
      // The explanation says real growth is below nominal growth.
      expect(g).toBeLessThan(nominalGrowth);
      checkNumeric(q, 2, g, {
        'Gave the growth of nominal GDP.': nominalGrowth,
        'Gave the rise in the deflator.': ((d2 - d1) / d1) * 100,
        'Measured the change against the later year.': ((r2 - r1) / r2) * 100,
        'Deflated only the later year.': ((r2 - n1) / n1) * 100,
      }, w);
      return 'ok';
    });
  });

  it('real-per-capita-growth', () => {
    sweep<McqQuestion>('E13.real-per-capita-growth', ['ok'], (q, w) => {
      const [[n1, d1, p1], [n2, d2, p2]] = growthRows(q) as [[number, number, number], [number, number, number]];
      const r1 = (n1 / d1) * 100;
      const r2 = (n2 / d2) * 100;
      const pc1 = r1 / p1;
      const pc2 = r2 / p2;
      const g = ((pc2 - pc1) / pc1) * 100;
      expect(g).toBeGreaterThan(0);
      const realGrowth = ((r2 - r1) / r1) * 100;
      checkNumeric(q, 2, g, {
        'Ignored the growth in population.': realGrowth,
        'Used nominal GDP per head.': ((n2 / p2 - n1 / p1) / (n1 / p1)) * 100,
        'Gave the growth of nominal GDP.': ((n2 - n1) / n1) * 100,
        'Added the population growth instead of allowing for it.': realGrowth + ((p2 - p1) / p1) * 100,
        'Measured the change against the later year.': ((pc2 - pc1) / pc2) * 100,
      }, w);
      return 'ok';
    });
  });

  it('tf-real-nominal: fixed statements and the deflating claim', () => {
    const VERDICT: Record<string, boolean> = {
      'If nominal GDP and the GDP deflator both rise by 10% in a year, real GDP is unchanged.': true,
      'A GDP deflator of 125 means that prices are 125% higher than in the base year.': false,
      'Real GDP can rise in a year in which nominal GDP falls.': true,
      'In the base year, nominal GDP and real GDP are equal.': true,
      'Real GDP values the output of each year at that year’s prices.': false,
    };
    sweep<TfQuestion>('E13.tf-real-nominal', ['fixed', 'claim-true', 'claim-false'], (q) => {
      const s = q.prompt.text.split('\n\n').slice(1).join('\n\n');
      if (VERDICT[s] !== undefined) {
        expect(q.answer).toBe(VERDICT[s]);
        return 'fixed';
      }
      const [nominal, claimed] = rupees(s) as [number, number];
      const d = Number(/deflator is (\d+(?:\.\d+)?)/.exec(s)?.[1]);
      expect(q.answer).toBe(claimed === Math.round((nominal / d) * 100));
      return q.answer ? 'claim-true' : 'claim-false';
    });
  });
});

// ---------------------------------------------------------------- India (c8) and welfare (c9)

describe('E13 probe: India and welfare', () => {
  it('measurement-in-india: every question, keyed to the current methodology', () => {
    const RIGHT: Record<string, string> = {
      'Which body compiles India’s official estimates of national income?':
        'The National Statistical Office (formerly the Central Statistical Organisation) of the Ministry of Statistics and Programme Implementation',
      'In India, who prepares the estimates of state income (net state domestic product) for each state?':
        'The State Directorates of Economics and Statistics, with advice from the central statistical office',
      'The output of a national railway, telecom network, bank or central government office cannot be pinned to any one state. What are such activities called in India’s state income estimates, and how are they treated?':
        'Supra-regional sectors, estimated for the whole country and then allocated to the states',
      'India cannot estimate its national income wholly by one method. Which pairing matches how value added is usually estimated?':
        'Agriculture by the product method, small-scale industry by the income method, construction by the expenditure method',
      'For which period are India’s national income estimates prepared?': 'The financial year, from 1 April to 31 March',
      'In India’s national accounts, at what prices is the value added of each industry shown?': 'At basic prices',
      'How is GDP at market prices obtained from total gross value added at basic prices?': 'By adding product taxes and subtracting product subsidies',
      'What do India’s estimates at constant prices measure?': 'Output valued at the prices of a chosen base year, so that changes show changes in quantity',
      'Why is the base year of India’s national accounts revised from time to time?': 'So that the prices and the structure of the economy used in the estimates stay up to date',
    };
    const seen = new Set<string>();
    sweep<McqQuestion>('E13.measurement-in-india', ['ok'], (q) => {
      expect(optionText(q, q.answer)).toBe(RIGHT[q.prompt.text]);
      // No superseded treatment is offered: factor cost never appears as an option.
      expect(q.options.some((o) => /factor cost/.test(o.text))).toBe(false);
      seen.add(q.prompt.text);
      return 'ok';
    });
    expect(seen.size).toBe(Object.keys(RIGHT).length);
  });

  it('gdp-from-industry-gva', () => {
    sweep<McqQuestion>('E13.gdp-from-industry-gva', ['ok'], (q, w) => {
      const m = tableOf(q);
      const gva = [...m.entries()].filter(([k]) => /GVA at basic prices/.test(k)).reduce((s, [, v]) => s + v, 0);
      const [t, s] = [get(m, 'Product taxes'), get(m, 'Product subsidies')];
      checkNumeric(q, 0, gva + t - s, {
        'Stopped at total gross value added.': gva,
        'Added the product subsidies.': gva + t + s,
        'Reversed the signs of the product taxes and subsidies.': gva - t + s,
        'Ignored the product subsidies.': gva + t,
      }, w);
      return 'ok';
    });
  });

  it('constant-price-gdp-growth', () => {
    sweep<McqQuestion>('E13.constant-price-gdp-growth', ['ok'], (q, w) => {
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => [num(r[1]), num(r[2])] as [number, number]);
      const g = (c: 0 | 1) => rows.reduce((s, r) => s + r[c], 0);
      const gva = (c: 0 | 1) => rows.slice(0, 3).reduce((s, r) => s + r[c], 0);
      const rate = ([a, b]: [number, number]) => ((b - a) / a) * 100;
      // Services is the largest sector, as the slip "largest sector only" assumes.
      expect(rows[2]![0]).toBeGreaterThan(Math.max(rows[0]![0], rows[1]![0]));
      checkNumeric(q, 2, rate([g(0), g(1)]), {
        'Gave the growth of total GVA, leaving out net product taxes.': rate([gva(0), gva(1)]),
        'Took a simple average of the sector growth rates.': (rate(rows[0]!) + rate(rows[1]!) + rate(rows[2]!)) / 3,
        'Gave the growth of the largest sector only.': rate(rows[2]!),
        'Measured the change against the later year.': ((g(1) - g(0)) / g(1)) * 100,
      }, w);
      return 'ok';
    });
  });

  it('gdp-and-welfare and measurement-difficulty: every category is drawn, one answer each', () => {
    for (const id of ['E13.gdp-and-welfare', 'E13.measurement-difficulty']) {
      const answers = new Set<string>();
      sweep<McqQuestion>(id, ['ok'], (q) => {
        expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
        expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
        answers.add(optionText(q, q.answer));
        return 'ok';
      });
      expect(answers.size).toBe(6);
    }
  });

  it('tf-welfare', () => {
    const VERDICT: Record<string, boolean> = {
      'A rise in GDP always means a rise in the welfare of the people.': false,
      'GDP leaves out unpaid work done at home, such as a family member caring for children.': true,
      'Spending on cleaning up pollution is counted in GDP even though it only repairs harm already done.': true,
      'Two countries with the same GDP must have the same standard of living.': false,
      'GDP per head can fall in a year in which GDP rises.': true,
      'Longer working hours that raise output always make people better off.': false,
      'A rise in GDP caused only by more spending on weapons may leave living standards unchanged.': true,
      'Rebuilding houses after a flood raises GDP even though people end up no better housed than before.': true,
      'GDP takes account of the harm that factory smoke does to people’s health.': false,
      'Hiring a paid cook in place of cooking at home raises GDP although the same meals are eaten.': true,
      'GDP per head is a better guide than total GDP to the average standard of living.': true,
      'GDP shows how income is shared among households.': false,
    };
    sweep<TfQuestion>('E13.tf-welfare', ['true', 'false'], (q) => {
      const s = q.prompt.text.split('\n\n').slice(1).join('\n\n');
      expect(VERDICT[s], s).toBeDefined();
      expect(q.answer).toBe(VERDICT[s]);
      return String(q.answer);
    });
  });

  it('every template was probed', () => {
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
