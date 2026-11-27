/**
 * Examiner probe for E14. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions) with plain arithmetic written here, for seeds 1000 to 1300 of every
 * template. For the numeric templates every wrong option is also recomputed: its named mistake is
 * looked up in a table of slips written here, and the option must show exactly the figure that slip
 * gives. Each test records which branch every seed took and fails if a branch never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/E/E14';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

const num = (s: string | undefined): number => {
  const m = /(−?)(\d[\d,]*(\.\d+)?)/.exec(s ?? '');
  return m ? Number((m[2] ?? '').replace(/,/g, '')) * (m[1] === '−' ? -1 : 1) : NaN;
};
const rows = (q: McqQuestion): string[][] => q.prompt.tables?.[0]?.rows ?? [];
const fig = (q: McqQuestion, label: string): number => {
  const r = rows(q).find((x) => x[0] === label);
  if (!r) throw new Error(`no row ${label}`);
  return num(r[1]);
};
/** 'C = 120 + 0.75Yd' → { a: 120, b: 0.75 }; 'S = −90 + 0.2Y' → { a: −90, b: 0.2 }. */
function linear(s: string): { a: number; b: number } {
  const m = /^[A-Z] = (−?)([\d,]+) \+ ([\d.]+)Yd?$/.exec(s.trim());
  if (!m) throw new Error(`not a linear function: ${s}`);
  return { a: Number((m[2] ?? '').replace(/,/g, '')) * (m[1] === '−' ? -1 : 1), b: Number(m[3]) };
}
const fnRow = (q: McqQuestion, label: string) => linear(rows(q).find((x) => x[0] === label)?.[1] ?? '');
const after = (q: McqQuestion, re: RegExp): number => {
  const m = re.exec(q.prompt.text);
  if (!m) throw new Error(`no match ${re} in ${q.prompt.text}`);
  return Number((m[1] ?? '').replace(/,/g, ''));
};
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

function expectWellFormed(q: McqQuestion, where: string): void {
  expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
  const keys = q.errors.filter((e) => e.key === true);
  expect(keys.length, where).toBe(1);
  expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort());
  for (const s of visibleStrings(q)) {
    expect(s, where).not.toMatch(/study material|\bthe book\b|\bpage \d|\bICAI\b/i);
    expect(s, where).not.toMatch(/\b(he|she|his|her|him|hers)\b/i);
  }
}

function probe(id: string, branches: string[], check: (q: McqQuestion, where: string) => string): void {
  const seen = new Map<string, number>();
  for (const seed of SEEDS) {
    const q = build(id, seed);
    const where = `${id} seed ${seed}`;
    expectWellFormed(q, where);
    const branch = check(q, where);
    seen.set(branch, (seen.get(branch) ?? 0) + 1);
  }
  for (const b of branches) expect(seen.get(b) ?? 0, `${id}: branch "${b}" never appeared (${[...seen.keys()].join(', ')})`).toBeGreaterThan(0);
  for (const b of seen.keys()) expect(branches, `${id}: unexpected branch "${b}"`).toContain(b);
}

type Slips = [RegExp, number][];

/**
 * The answer shows `answer` at `dp` decimals (₹ crore when dp is 0), every wrong option shows the
 * figure of the one slip its mistake names, and a rounded figure comes with a stated rounding.
 * Returns 'exact' or 'rounded' as a branch tag.
 */
function expectNumeric(q: McqQuestion, where: string, dp: 0 | 2, answer: number, slips: Slips): string {
  // Half-up rounding, with a nudge so that 1.025 stored as 1.02499... still rounds up.
  const shownAs = (v: number) => (dp === 0 ? `₹ ${Math.round(v + 1e-9).toLocaleString('en-IN')} crore` : (Math.round(v * 100 + 1e-9) / 100).toFixed(2));
  expect(answerText(q), `${where}: answer`).toBe(shownAs(answer));
  let rounded = Math.abs(answer * 10 ** dp - Math.round(answer * 10 ** dp)) > 1e-7;
  for (const e of q.errors) {
    const hits = slips.filter(([re]) => re.test(e.mistake));
    expect(hits.length, `${where}: mistake "${e.mistake}" must match one slip`).toBe(1);
    const value = hits[0]?.[1] as number;
    expect(optionText(q, e.value), `${where}: "${e.mistake}"`).toBe(shownAs(value));
    if (Math.abs(value * 10 ** dp - Math.round(value * 10 ** dp)) > 1e-7) rounded = true;
  }
  if (rounded) expect(q.conventions.join(' '), `${where}: rounded without a stated rounding`).toMatch(/rounded to (two decimal places|the nearest crore)/);
  return rounded ? 'rounded' : 'exact';
}

const has = (q: McqQuestion, ...texts: string[]) => {
  const all = q.conventions.join(' ');
  for (const t of texts) expect(all, `missing convention: ${t}`).toContain(t);
};
const TWO = 'two sectors only';
const FIXED = 'Prices are constant';
const LUMP = 'Taxes are a lump sum';
const SHARE = 'Taxes are a fixed share t of income';

// ---------------------------------------------------------------- consumption and saving functions (c2)

describe('E14 probe: consumption and saving functions', () => {
  it('mpc-from-changes', () => {
    probe('E14.mpc-from-changes', ['exact', 'rounded'], (q, where) => {
      const [r1 = [], r2 = []] = rows(q);
      const [y1, c1, y2, c2] = [num(r1[1]), num(r1[2]), num(r2[1]), num(r2[2])];
      const mpc = (c2 - c1) / (y2 - y1);
      return expectNumeric(q, where, 2, mpc, [
        [/income in year 2: that is the APC/, c2 / y2],
        [/Gave the MPS/, 1 - mpc],
        [/Divided the change in income by the change in consumption/, (y2 - y1) / (c2 - c1)],
        [/income in year 1/, c1 / y1],
        [/average propensity to save in year 2/, 1 - c2 / y2],
      ]);
    });
  });

  it('apc-at-income', () => {
    probe('E14.apc-at-income', ['exact', 'rounded'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const y = fig(q, 'National income');
      const c = a + b * y;
      return expectNumeric(q, where, 2, c / y, [
        [/Gave the MPC/, b],
        [/Gave the APS/, 1 - c / y],
        [/Divided income by consumption/, y / c],
        [/Gave the MPS/, 1 - b],
      ]);
    });
  });

  it('aps-at-income', () => {
    probe('E14.aps-at-income', ['exact', 'rounded'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const y = fig(q, 'National income');
      const c = a + b * y;
      return expectNumeric(q, where, 2, (y - c) / y, [
        [/Gave the MPS/, 1 - b],
        [/Gave the APC/, c / y],
        [/^Gave the MPC/, b],
        [/Took only autonomous consumption off income/, (y - a) / y],
      ]);
    });
  });

  it('break-even-income', () => {
    probe('E14.break-even-income', ['exact', 'rounded'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      has(q, 'There are no taxes');
      return expectNumeric(q, where, 0, a / (1 - b), [
        [/Divided by the MPC/, a / b],
        [/Took autonomous consumption as the break-even/, a],
        [/Moved bY across/, a / (1 + b)],
      ]);
    });
  });

  it('saving-at-income', () => {
    probe('E14.saving-at-income', ['exact'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const y = fig(q, 'National income');
      return expectNumeric(q, where, 0, y - (a + b * y), [
        [/Left autonomous consumption out/, (1 - b) * y],
        [/Added autonomous consumption to saving/, a + (1 - b) * y],
        [/Took only autonomous consumption off income/, y - a],
        [/Used the MPC as the share saved/, b * y - a],
      ]);
    });
  });

  it('saving-function-from-consumption: S = −a + (1 − b)Y, slips as named', () => {
    probe('E14.saving-function-from-consumption', ['saving'], (q, where) => {
      const c = linear(/(C = [\d,]+ \+ [\d.]+Y)/.exec(q.prompt.text)?.[1] ?? '');
      const s = Math.round((1 - c.b) * 100) / 100;
      const same = (text: string, a: number, slope: number) => {
        const f = linear(text);
        return Math.abs(f.a - a) < 1e-9 && Math.abs(f.b - slope) < 1e-9;
      };
      expect(same(answerText(q), -c.a, s), where).toBe(true);
      for (const e of q.errors) {
        const text = optionText(q, e.value);
        if (/as a plus/.test(e.mistake)) expect(same(text, c.a, s), where).toBe(true);
        else if (/MPC as the slope/.test(e.mistake)) expect(same(text, -c.a, c.b), where).toBe(true);
        else if (/Copied the consumption function/.test(e.mistake)) expect(same(text, c.a, c.b), where).toBe(true);
        else throw new Error(`${where}: unknown mistake ${e.mistake}`);
      }
      return 'saving';
    });
  });

  it('term-definition: the description and the term agree', () => {
    const DEF: [RegExp, string][] = [
      [/extra rupee of income that is spent/, 'Marginal propensity to consume'],
      [/Total consumption as a share/, 'Average propensity to consume'],
      [/extra rupee of income that is saved/, 'Marginal propensity to save'],
      [/Total saving as a share/, 'Average propensity to save'],
      [/even when income is zero/, 'Autonomous consumption'],
      [/part of consumption that rises with income/, 'Induced consumption'],
      [/consumption equals income, so saving is zero/, 'Break-even level of income'],
      [/relation between consumption and income/, 'Consumption function'],
      [/relation between saving and income/, 'Saving function'],
    ];
    const termOf = (text: string) => DEF.filter(([re]) => re.test(text)).map(([, t]) => t);
    probe('E14.term-definition', ['ask-term', 'ask-meaning'], (q, where) => {
      const named = DEF.map(([, t]) => t).find((t) => q.prompt.text.includes(`“${t}”`));
      if (named) {
        expect(termOf(answerText(q)), where).toEqual([named]);
        return 'ask-meaning';
      }
      expect([answerText(q)], where).toEqual(termOf(q.prompt.text));
      return 'ask-term';
    });
  });
});

// ---------------------------------------------------------------- circular flow, leakages and injections (c1, c8)

describe('E14 probe: circular flow, leakages and injections', () => {
  it('circular-flow-real-or-money: payment or thing, and who gives it', () => {
    probe('E14.circular-flow-real-or-money', ['Real/households', 'Real/firms', 'Money/households', 'Money/firms'], (q, where) => {
      const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
      const money = /\bpay\b|spending/.test(quoted);
      const fromHouseholds = /^(Households|Workers|Families|Household)\b/.test(quoted);
      const fromFirms = /^(Firms|Bakeries|Factories|Companies)\b/.test(quoted);
      expect(fromHouseholds !== fromFirms, `${where}: ${quoted}`).toBe(true);
      const want = `${money ? 'Money' : 'Real'} flow from ${fromHouseholds ? 'households to firms' : 'firms to households'}`;
      expect(answerText(q), `${where}: ${quoted}`).toBe(want);
      const key = q.errors.find((e) => e.key === true);
      expect(optionText(q, key?.value ?? ''), where).toBe(`${money ? 'Real' : 'Money'} flow from ${fromHouseholds ? 'households to firms' : 'firms to households'}`);
      return `${money ? 'Money' : 'Real'}/${fromHouseholds ? 'households' : 'firms'}`;
    });
  });

  it('circular-flow-sectors: the flow joins the two sectors asked about', () => {
    const PAIR: [RegExp, string][] = [
      [/^(Wages paid by firms|Rent and interest paid by firms|Household spending on goods made by domestic firms)/, 'households and firms'],
      [/^(Income tax paid by households|Old-age pensions|Scholarships)/, 'households and the government'],
      [/^(Corporation tax|Government purchases of uniforms|Subsidies paid)/, 'firms and the government'],
      [/^(Payments received from abroad|Payments made abroad|Spending by foreign tourists)/, 'the domestic economy and the rest of the world'],
    ];
    probe('E14.circular-flow-sectors', PAIR.map(([, p]) => p), (q, where) => {
      const asked = /passes between (.+)\?$/.exec(q.prompt.text)?.[1] ?? '';
      const pairOf = (t: string) => PAIR.filter(([re]) => re.test(t)).map(([, p]) => p);
      expect(pairOf(answerText(q)), where).toEqual([asked]);
      for (const o of q.options) if (o.id !== q.answer) expect(pairOf(o.text), where).not.toEqual([asked]);
      return asked;
    });
  });

  it('leakage-or-injection', () => {
    const LEAK = ['Saving by households', 'Taxes paid to the government', 'Spending on imports'];
    const INJECT = ['Investment by firms', 'Government purchases of goods and services', 'Earnings from exports'];
    probe('E14.leakage-or-injection', ['leakage', 'injection'], (q, where) => {
      const leak = /a leakage/.test(q.prompt.text);
      expect((leak ? LEAK : INJECT).includes(answerText(q)), where).toBe(true);
      for (const o of q.options) if (o.id !== q.answer) expect((leak ? INJECT : LEAK).includes(o.text), where).toBe(true);
      return leak ? 'leakage' : 'injection';
    });
  });

  it('equilibrium-condition: planned leakages = planned injections, no second correct option', () => {
    probe('E14.equilibrium-condition', ['2', '3', '4'], (q, where) => {
      const t = q.prompt.text;
      const n = /no government and no foreign trade/.test(t) ? 2 : /but no foreign trade/.test(t) ? 3 : /and foreign trade/.test(t) ? 4 : 0;
      expect(n, where).toBeGreaterThan(0);
      const want = { 2: 'Planned saving equals planned investment: S = I', 3: 'Planned S + T equals planned I + G', 4: 'Planned S + T + M equals planned I + G + X' }[n as 2 | 3 | 4];
      expect(answerText(q), where).toBe(want);
      const texts = q.options.map((o) => o.text);
      // A condition with more sectors than the economy has reduces to the right one, so it must not be offered.
      if (n === 2) expect(texts.some((x) => /S \+ T/.test(x)), where).toBe(false);
      if (n === 3) expect(texts.some((x) => /\+ M/.test(x)), where).toBe(false);
      expect(texts.includes('Actual saving equals actual investment, which holds at every level of income') || n === 4 || n === 3, where).toBe(true);
      return String(n);
    });
  });

  it('spending-on-domestic-output: C + I + G + X − M', () => {
    probe('E14.spending-on-domestic-output', ['exact'], (q, where) => {
      const [c, i, g, x, m] = ['Household consumption', 'Investment by firms', 'Government purchases', 'Exports', 'Imports'].map((l) => fig(q, l)) as number[];
      has(q, 'include their spending on imported goods');
      return expectNumeric(q, where, 0, c! + i! + g! + x! - m!, [
        [/Added imports instead/, c! + i! + g! + x! + m!],
        [/Left out net exports/, c! + i! + g!],
        [/Added exports but did not take off imports/, c! + i! + g! + x!],
      ]);
    });
  });

  it('saving-from-leakages-injections: S = I + G + X − T − M', () => {
    probe('E14.saving-from-leakages-injections', ['exact'], (q, where) => {
      const [i, g, x, t, m] = ['Investment', 'Government purchases', 'Exports', 'Taxes', 'Imports'].map((l) => fig(q, l)) as number[];
      return expectNumeric(q, where, 0, i! + g! + x! - t! - m!, [
        [/two-sector rule/, i!],
        [/Left foreign trade out/, i! + g! - t!],
        [/Left taxes and imports out/, i! + g! + x!],
        [/Added imports instead/, i! + g! + x! - t! + m!],
      ]);
    });
  });

  it('paradox-of-thrift: income moves, total saving ends equal to the unchanged investment', () => {
    probe('E14.paradox-of-thrift', ['save-more', 'save-less'], (q, where) => {
      const more = /save a larger share/.test(q.prompt.text);
      has(q, TWO, 'Investment is autonomous');
      expect(answerText(q), where).toBe(`Income ${more ? 'falls' : 'rises'}, and total saving ends up unchanged, equal to investment`);
      return more ? 'save-more' : 'save-less';
    });
  });
});

// ---------------------------------------------------------------- investment (c3)

describe('E14 probe: investment', () => {
  it('autonomous-or-induced', () => {
    probe('E14.autonomous-or-induced', ['Autonomous investment', 'Induced investment', 'Autonomous consumption', 'Induced consumption'], (q, where) => {
      const scene = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
      const consumption = /^(Families|Households|A rise in salaries|Farmers)/.test(scene);
      const autonomous = /whatever|has not changed|no income|falls to zero/.test(scene);
      const want = `${autonomous ? 'Autonomous' : 'Induced'} ${consumption ? 'consumption' : 'investment'}`;
      expect(answerText(q), `${where}: ${scene}`).toBe(want);
      return want;
    });
  });

  it('invest-mec-vs-interest', () => {
    probe('E14.invest-mec-vs-interest', ['invest', 'do-not'], (q, where) => {
      const mec = after(q, /earn (\d+)% a year/);
      const r = after(q, /rate of interest is (\d+)% a year/);
      const invest = mec > r;
      expect(answerText(q), where).toBe(invest ? 'Invest, because the expected return is above the rate of interest' : 'Do not invest, because the expected return is below the rate of interest');
      return invest ? 'invest' : 'do-not';
    });
  });

  it('investment-from-mec-schedule: every project earning more than the rate', () => {
    probe('E14.investment-from-mec-schedule', ['exact'], (q, where) => {
      const r = after(q, /rate of interest is (\d+)% a year/);
      const ps = rows(q).map((x) => ({ cost: num(x[1]), mec: num(x[2]) }));
      const sum = (f: (p: { cost: number; mec: number }) => boolean) => ps.filter(f).reduce((s, p) => s + p.cost, 0);
      const best = ps.reduce((m, p) => (p.mec > m.mec ? p : m));
      return expectNumeric(q, where, 0, sum((p) => p.mec > r), [
        [/Reversed the rule/, sum((p) => p.mec < r)],
        [/Ignored the rate of interest/, sum(() => true)],
        [/highest return/, best.cost],
      ]);
    });
  });
});

// ---------------------------------------------------------------- two-sector income and the multiplier (c4, c5)

describe('E14 probe: two-sector income and the multiplier', () => {
  it('equilibrium-two-sector', () => {
    probe('E14.equilibrium-two-sector', ['exact', 'rounded'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const i = fig(q, 'Investment');
      has(q, TWO, FIXED, 'There are no taxes');
      const y = (a + i) / (1 - b);
      return expectNumeric(q, where, 0, y, [
        [/Used 1 ÷ MPC/, (a + i) / b],
        [/Left autonomous consumption out/, i / (1 - b)],
        [/without the multiplier/, a + i],
        [/Left investment out/, a / (1 - b)],
        [/Added autonomous spending again/, y + a + i],
      ]);
    });
  });

  it('equilibrium-from-saving-function', () => {
    probe('E14.equilibrium-from-saving-function', ['exact', 'rounded'], (q, where) => {
      const sf = fnRow(q, 'Saving function');
      const a = -sf.a;
      const s = sf.b;
      const i = fig(q, 'Investment');
      const y = (a + i) / s;
      return expectNumeric(q, where, 0, y, [
        [/Treated the MPS as the MPC/, (a + i) / (1 - s)],
        [/Left out the saving intercept/, i / s],
        [/Read the saving intercept as a plus/, (i - a) / s],
        [/without the multiplier/, a + i],
        [/Added autonomous spending again/, y + a + i],
      ]);
    });
  });

  it('consumption-at-equilibrium', () => {
    probe('E14.consumption-at-equilibrium', ['exact'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const i = fig(q, 'Investment');
      const y = (a + i) / (1 - b);
      return expectNumeric(q, where, 0, a + b * y, [
        [/Gave equilibrium income/, y],
        [/Gave saving at equilibrium/, i],
        [/at an income of a \+ I/, a + b * (a + i)],
      ]);
    });
  });

  it('multiplier-from-propensity (MPC or MPS given)', () => {
    probe('E14.multiplier-from-propensity', ['mpc/exact', 'mpc/rounded', 'mps/exact', 'mps/rounded'], (q, where) => {
      const mps = /save is ([\d.]+)\./.exec(q.prompt.text);
      const b = mps ? 1 - Number(mps[1]) : after(q, /consume is ([\d.]+)\./);
      const s = 1 - b;
      const k = 1 / s;
      const tag = expectNumeric(q, where, 2, k, [
        [/1 ÷ \(1 − MPS\)/, 1 / (1 - s)],
        [/Used 1 ÷ MPC instead/, 1 / b],
        [/Stopped after the first round/, 1 + b],
        [/Divided the MPC by the MPS/, b / s],
        [/Added 1 for the first round/, k + 1],
      ]);
      return `${mps ? 'mps' : 'mpc'}/${tag}`;
    });
  });

  it('income-change-from-investment', () => {
    probe('E14.income-change-from-investment', ['exact', 'rounded'], (q, where) => {
      const b = after(q, /consume is ([\d.]+)\./);
      const di = after(q, /by ₹ ([\d,]+) crore\./);
      const dy = di / (1 - b);
      return expectNumeric(q, where, 0, dy, [
        [/Used 1 ÷ MPC/, di / b],
        [/only by the new investment/, di],
        [/Multiplied by the MPC/, di * b],
        [/only the induced rise/, (di * b) / (1 - b)],
        [/Added the new investment again/, dy + di],
      ]);
    });
  });

  it('investment-needed-for-rise (no government in the two-sector story)', () => {
    probe('E14.investment-needed-for-rise', ['exact', 'rounded'], (q, where) => {
      const b = after(q, /consume is ([\d.]+)\./);
      const dy = after(q, /rise by ₹ ([\d,]+) crore/);
      has(q, TWO);
      expect(q.prompt.text, where).not.toMatch(/government/i);
      return expectNumeric(q, where, 0, dy * (1 - b), [
        [/Used 1 ÷ MPC/, dy * b],
        [/Left out the multiplier/, dy],
        [/Divided the target rise by the MPC/, dy / b],
        [/Multiplied the target rise by the multiplier/, dy / (1 - b)],
      ]);
    });
  });

  it('induced-consumption-in-rise', () => {
    probe('E14.induced-consumption-in-rise', ['exact', 'rounded'], (q, where) => {
      const b = after(q, /consume is ([\d.]+)\./);
      const di = after(q, /rises by ₹ ([\d,]+) crore/);
      return expectNumeric(q, where, 0, (b * di) / (1 - b), [
        [/whole rise in income/, di / (1 - b)],
        [/only the first round/, b * di],
        [/rise by the new investment/, di],
      ]);
    });
  });

  it('investment-to-reach-target', () => {
    probe('E14.investment-to-reach-target', ['exact'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const i = fig(q, 'Investment now');
      const yf = after(q, /income is ₹ ([\d,]+) crore/);
      const gap = yf - (a + i) / (1 - b);
      return expectNumeric(q, where, 0, gap * (1 - b), [
        [/Left out the multiplier/, gap],
        [/Used 1 ÷ MPC/, gap * b],
        [/total investment needed/, i + gap * (1 - b)],
      ]);
    });
  });

  it('mpc-from-two-equilibria', () => {
    probe('E14.mpc-from-two-equilibria', ['exact', 'rounded'], (q, where) => {
      const [r1 = [], r2 = []] = rows(q);
      const [i1, y1, i2, y2] = [num(r1[1]), num(r1[2]), num(r2[1]), num(r2[2])];
      const k = (y2 - y1) / (i2 - i1);
      return expectNumeric(q, where, 2, 1 - 1 / k, [
        [/Gave the MPS/, 1 / k],
        [/levels of investment and income/, 1 - i2 / y2],
        [/Gave the multiplier/, k],
        [/new investment by the new income/, i2 / y2],
      ]);
    });
  });

  it('unplanned-stock-change: the stock change, the response, and a slip that keeps its own direction', () => {
    probe('E14.unplanned-stock-change', ['pile-up', 'run-down/slip-runs-down', 'run-down/slip-piles-up'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const i = fig(q, 'Planned investment');
      const y = after(q, /income are now ₹ ([\d,]+) crore/);
      const ad = a + b * y + i;
      const cr = (n: number) => `₹ ${Math.round(n).toLocaleString('en-IN')} crore`;
      const state = (demand: number, rise: string) => (demand < y ? `Unplanned stocks of ${cr(y - demand)} pile up, so output will ${rise}` : `Stocks run down by ${cr(demand - y)} more than planned, so output will ${rise}`);
      expect(answerText(q), where).toBe(state(ad, ad < y ? 'fall' : 'rise'));
      const slip = q.errors.find((e) => /Left autonomous consumption out/.test(e.mistake));
      expect(slip, where).toBeDefined();
      // The slip leaves a out of demand and then reads the stock change from that demand.
      const slipDemand = b * y + i;
      expect(optionText(q, slip?.value ?? ''), where).toBe(state(slipDemand, slipDemand < y ? 'fall' : 'rise'));
      if (ad < y) return 'pile-up';
      return slipDemand < y ? 'run-down/slip-piles-up' : 'run-down/slip-runs-down';
    });
  });
});

// ---------------------------------------------------------------- government, taxes and trade (c6, c7)

describe('E14 probe: government, taxes and trade', () => {
  it('three-sector-equilibrium-lump-sum', () => {
    probe('E14.three-sector-equilibrium-lump-sum', ['exact', 'rounded'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const [i, g, t] = [fig(q, 'Investment'), fig(q, 'Government purchases'), fig(q, 'Taxes (lump sum)')];
      has(q, LUMP, 'no foreign trade');
      const auto = a - b * t + i + g;
      return expectNumeric(q, where, 0, auto / (1 - b), [
        [/Left the tax out/, (a + i + g) / (1 - b)],
        [/whole tax off/, (a - t + i + g) / (1 - b)],
        [/Used 1 ÷ MPC/, auto / b],
        [/Left government purchases out/, (auto - g) / (1 - b)],
        [/Added MPC × T instead/, (a + b * t + i + g) / (1 - b)],
      ]);
    });
  });

  it('three-sector-equilibrium-transfers', () => {
    probe('E14.three-sector-equilibrium-transfers', ['exact'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const [i, g, t, tr] = [fig(q, 'Investment'), fig(q, 'Government purchases'), fig(q, 'Taxes (lump sum)'), fig(q, 'Transfer payments to households')];
      has(q, 'Yd = Y − T + TR', 'no foreign trade');
      const auto = a - b * t + b * tr + i + g;
      return expectNumeric(q, where, 0, auto / (1 - b), [
        [/Left the transfer payments out/, (a - b * t + i + g) / (1 - b)],
        [/whole of the transfers/, (a - b * t + tr + i + g) / (1 - b)],
        [/Took the transfers off/, (a - b * t - b * tr + i + g) / (1 - b)],
        [/whole tax off/, (a - t + b * tr + i + g) / (1 - b)],
      ]);
    });
  });

  it('deflationary-or-inflationary-gap: demand at full-employment output against that output', () => {
    probe('E14.deflationary-or-inflationary-gap', ['deflationary', 'inflationary'], (q, where) => {
      const yf = after(q, /full-employment output is ₹ ([\d,]+) crore/);
      const c = after(q, /planned consumption is ₹ ([\d,]+) crore/);
      const i = after(q, /planned investment is ₹ ([\d,]+) crore/);
      has(q, 'measured in aggregate demand');
      const ad = c + i;
      const kind = ad < yf ? 'deflationary' : 'inflationary';
      const d = Math.abs(yf - ad);
      expect(answerText(q), where).toBe(`${kind === 'deflationary' ? 'A deflationary' : 'An inflationary'} gap of ₹ ${d.toLocaleString('en-IN')} crore`);
      const key = q.errors.find((e) => e.key === true);
      expect(optionText(q, key?.value ?? ''), where).toContain(kind === 'deflationary' ? 'inflationary' : 'deflationary');
      const noI = q.errors.find((e) => /Left investment out/.test(e.mistake));
      expect(optionText(q, noI?.value ?? ''), where).toBe(`A deflationary gap of ₹ ${(yf - c).toLocaleString('en-IN')} crore`);
      return kind;
    });
  });

  it('multiplier-proportional-tax', () => {
    probe('E14.multiplier-proportional-tax', ['rounded'], (q, where) => {
      const b = after(q, /disposable income is ([\d.]+),/);
      const t = after(q, /takes ([\d.]+)% of every rupee/) / 100;
      has(q, SHARE);
      return expectNumeric(q, where, 2, 1 / (1 - b * (1 - t)), [
        [/Left the tax leakage out/, 1 / (1 - b)],
        [/Took the tax rate off the MPC/, 1 / (1 - b + t)],
        [/Multiplied the MPC by the tax rate/, 1 / (1 - b * t)],
        [/off the leakage instead of adding/, 1 / (1 - b - t)],
      ]);
    });
  });

  it('three-sector-equilibrium-proportional', () => {
    probe('E14.three-sector-equilibrium-proportional', ['exact', 'rounded'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const [i, g] = [fig(q, 'Investment'), fig(q, 'Government purchases')];
      const t = fig(q, 'Tax rate') / 100;
      expect(q.prompt.text, where).toContain(`takes ${Math.round(t * 100)}% of every rupee`);
      has(q, SHARE);
      const auto = a + i + g;
      const den = 1 - b * (1 - t);
      return expectNumeric(q, where, 0, auto / den, [
        [/Left the tax leakage out/, auto / (1 - b)],
        [/Took the tax rate off the MPC/, auto / (1 - b + t)],
        [/Left government purchases out/, (a + i) / den],
        [/off the leakage instead of adding/, auto / (1 - b - t)],
      ]);
    });
  });

  it('balanced-budget-change: ΔY = ΔG', () => {
    probe('E14.balanced-budget-change', ['with-zero', 'without-zero'], (q, where) => {
      const { b } = fnRow(q, 'Consumption function');
      const d = after(q, /purchases by ₹ ([\d,]+) crore/);
      expect(after(q, /taxes by the same ₹ ([\d,]+) crore/), where).toBe(d);
      has(q, LUMP);
      const shownAs = (v: number) => `₹ ${Math.round(v).toLocaleString('en-IN')} crore`;
      expect(answerText(q), where).toBe(shownAs(d));
      const slips: Slips = [
        [/Left out the effect of the tax rise/, d / (1 - b)],
        [/cancel out/, 0],
        [/as raising income too/, (d * (1 + b)) / (1 - b)],
        [/tax effect alone/, (d * b) / (1 - b)],
      ];
      for (const e of q.errors) {
        const hit = slips.filter(([re]) => re.test(e.mistake));
        expect(hit.length, where).toBe(1);
        expect(optionText(q, e.value), where).toBe(shownAs(hit[0]?.[1] as number));
      }
      return q.options.some((o) => o.text === '₹ 0 crore') ? 'with-zero' : 'without-zero';
    });
  });

  it('lump-sum-tax-cut: ΔY = b × ΔT ÷ (1 − b)', () => {
    probe('E14.lump-sum-tax-cut', ['exact', 'rounded'], (q, where) => {
      const { b } = fnRow(q, 'Consumption function');
      const d = after(q, /taxes by ₹ ([\d,]+) crore/);
      expect(d, where).toBeLessThan(fig(q, 'Taxes (lump sum)'));
      return expectNumeric(q, where, 0, (b * d) / (1 - b), [
        [/like an equal rise in government purchases/, d / (1 - b)],
        [/only by the tax cut/, d],
        [/only the first round/, b * d],
      ]);
    });
  });

  it('open-economy-multiplier: 1 ÷ (MPS + MPM)', () => {
    probe('E14.open-economy-multiplier', ['rounded'], (q, where) => {
      const b = after(q, /consume is ([\d.]+) and/);
      const m = after(q, /import is ([\d.]+)\./);
      has(q, LUMP);
      return expectNumeric(q, where, 2, 1 / (1 - b + m), [
        [/Left the import leakage out/, 1 / (1 - b)],
        [/as an injection/, 1 / (1 - b - m)],
        [/only leakage/, 1 / m],
        [/share re-spent at home, MPC − MPM/, 1 / (b - m)],
      ]);
    });
  });

  it('four-sector-equilibrium', () => {
    probe('E14.four-sector-equilibrium', ['exact', 'rounded'], (q, where) => {
      const { a, b } = fnRow(q, 'Consumption function');
      const imp = fnRow(q, 'Import function');
      const [i, g, t, x] = [fig(q, 'Investment'), fig(q, 'Government purchases'), fig(q, 'Taxes (lump sum)'), fig(q, 'Exports')];
      has(q, LUMP);
      const auto = a - b * t + i + g + x - imp.a;
      const den = 1 - b + imp.b;
      return expectNumeric(q, where, 0, auto / den, [
        [/Left the import leakage out/, auto / (1 - b)],
        [/Added autonomous imports/, (auto + 2 * imp.a) / den],
        [/Left the tax out/, (auto + b * t) / den],
        [/Used 1 ÷ MPC/, auto / b],
      ]);
    });
  });

  it('open-multiplier-proportional-tax: 1 ÷ [1 − b(1 − t) + m]', () => {
    probe('E14.open-multiplier-proportional-tax', ['rounded'], (q, where) => {
      const b = after(q, /disposable income is ([\d.]+),/);
      const t = after(q, /takes ([\d.]+)% of every rupee/) / 100;
      const m = after(q, /import is ([\d.]+)\./);
      has(q, SHARE);
      return expectNumeric(q, where, 2, 1 / (1 - b * (1 - t) + m), [
        [/tax leakage out of the open-economy/, 1 / (1 - b + m)],
        [/^Left the import leakage out/, 1 / (1 - b * (1 - t))],
        [/both the tax and the import/, 1 / (1 - b)],
        [/share re-spent at home, b\(1 − t\) − m/, 1 / (b * (1 - t) - m)],
      ]);
    });
  });
});

describe('E14 probe coverage', () => {
  it('probes every E14 template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});

describe('E14 examiner probe: recheck against the current material', () => {
  /** The answer's place (0 = smallest) among the four options read as figures. */
  const place = (q: McqQuestion) => {
    const vals = q.options.map((o) => num(o.text)).sort((x, y) => x - y);
    return vals.indexOf(num(answerText(q)));
  };

  it('three-sector-equilibrium-transfers: the answer does not always sit in one place', () => {
    const places = new Set<number>();
    for (const seed of SEEDS) places.add(place(build('E14.three-sector-equilibrium-transfers', seed)));
    expect(places.size).toBeGreaterThanOrEqual(2);
  });

  it('deflationary-or-inflationary-gap: answer letter varies, gap is believable, "no gap" is never right', () => {
    const letters = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('E14.deflationary-or-inflationary-gap', seed);
      letters.add(q.answer);
      const yf = after(q, /full-employment output is ₹ ([\d,]+) crore/);
      const d = num(answerText(q).replace(/^.*gap of /, ''));
      expect(d).toBeGreaterThanOrEqual(20);
      expect(d).toBeLessThanOrEqual(yf * 0.15);
      expect(answerText(q)).not.toMatch(/^No gap/);
    }
    expect(letters.size).toBe(4);
  });
});
