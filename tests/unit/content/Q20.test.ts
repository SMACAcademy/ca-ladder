import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q20';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q20.am-raw', 'easy', 'c1'],
  ['Q20.am-discrete', 'easy', 'c1'],
  ['Q20.am-grouped', 'easy', 'c1'],
  ['Q20.origin-scale-mean', 'easy', 'c2'],
  ['Q20.combined-mean-two', 'easy', 'c3'],
  ['Q20.missing-value', 'easy', 'c3'],
  ['Q20.weighted-mean', 'easy', 'c4'],
  ['Q20.median-raw', 'easy', 'c5'],
  ['Q20.median-discrete', 'easy', 'c5'],
  ['Q20.mode-discrete', 'easy', 'c6'],
  ['Q20.empirical-relation', 'easy', 'c6'],
  ['Q20.gm-numbers', 'easy', 'c7'],
  ['Q20.hm-average-speed', 'easy', 'c7'],
  ['Q20.choose-measure', 'easy', 'c8'],
  ['Q20.am-step-deviation', 'medium', 'c2'],
  ['Q20.origin-scale-relation', 'medium', 'c2'],
  ['Q20.corrected-mean', 'medium', 'c3'],
  ['Q20.combined-find-other', 'medium', 'c3'],
  ['Q20.weighted-pass-percent', 'medium', 'c4'],
  ['Q20.median-grouped', 'medium', 'c5'],
  ['Q20.quartile-raw', 'medium', 'c5'],
  ['Q20.quartile-grouped', 'medium', 'c5'],
  ['Q20.mode-grouped', 'medium', 'c6'],
  ['Q20.gm-growth-rate', 'medium', 'c7'],
  ['Q20.average-price', 'medium', 'c7'],
  ['Q20.am-gm-hm-two-numbers', 'medium', 'c7'],
  ['Q20.property-true', 'medium', 'c8'],
  ['Q20.property-false', 'medium', 'c8'],
  ['Q20.missing-two-frequencies', 'complex', 'c3'],
  ['Q20.corrected-combined-mean', 'complex', 'c3'],
  ['Q20.weighted-mix-quantity', 'complex', 'c4'],
  ['Q20.percentile-grouped', 'complex', 'c5'],
  ['Q20.median-missing-frequencies', 'complex', 'c5'],
  ['Q20.empirical-with-transform', 'complex', 'c6'],
  ['Q20.gm-four-numbers', 'complex', 'c7'],
  ['Q20.average-speed-unequal', 'complex', 'c7'],
  ['Q20.hm-frequency', 'complex', 'c7'],
];

/** Templates whose options are words or statements rather than figures. */
const TEXT_OPTIONS = new Set(['Q20.choose-measure', 'Q20.property-true', 'Q20.property-false']);
/** Templates whose options are whole values read from a discrete table (neighbours may differ by one). */
const WHOLE_VALUES = new Set(['Q20.median-discrete', 'Q20.mode-discrete']);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
/** First number in a string such as '₹ 1,20,000.50', '45.25 marks' or '12.00%'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const rows = (q: McqQuestion) => q.prompt.tables?.[0]?.rows ?? [];
/** Classes and frequencies of a printed grouped table. */
function grouped(q: McqQuestion) {
  return rows(q).map(([label = '', f = '']) => {
    const [lo = NaN, hi = NaN] = label.split('–').map((x) => Number(x.replace(/,/g, '')));
    return { lo, hi, f: Number(f) };
  });
}
/** Shown value of an answer, compared with an exact value at the decimals shown. */
function showsValue(q: McqQuestion, value: number): boolean {
  const text = answerText(q);
  const dp = (/\d\.(\d+)/.exec(text)?.[1] ?? '').length;
  return Math.abs(num(text) - Math.round(value * 10 ** dp) / 10 ** dp) < 1e-9;
}
/** Shape of an option's figures: rupee prefix, decimals, and the words after the number. */
function shape(text: string): string {
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  return `${text.startsWith('₹') ? '₹' : ''}|${(m?.[1] ?? '').length}|${m ? text.slice((m.index ?? 0) + m[0].length) : text}`;
}

describe('Q20 central-tendency generators', () => {
  it('Q20 has 37 templates in the planned order, all one-mark MCQs', () => {
    expect(templates).toHaveLength(37);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q20');
      expect(t.marks, id).toBe(1);
    }
  });

  it('has at least four MCQ templates at every difficulty for negative-marking practice', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(4);
    }
  });

  it('all Q20 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every option list has exactly 4 distinct options, one key mistake and a named mistake per wrong option', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('every option list shows its figures in one format', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const shapes = new Set(q.options.map((o) => shape(o.text)));
      expect([...shapes], `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toHaveLength(1);
    }, 100);
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        tally[q.options.filter((o) => num(o.text) < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.75);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });

  it('every pair of figure options keeps the minimum gap, and wrong options stay within ten times the answer', () => {
    const figures = templates.filter((t) => !TEXT_OPTIONS.has(t.id) && !WHOLE_VALUES.has(t.id));
    for (const t of figures) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        const where = `${t.id} seed ${seed}: ${values.join(' | ')}`;
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) expect(Math.abs((values[i] as number) - (values[j] as number)), where).toBeGreaterThanOrEqual(gap - 1e-9);
          expect(values[i] as number, where).toBeGreaterThan(0);
          expect(values[i] as number, where).toBeLessThanOrEqual(10 * answer);
          expect(values[i] as number, where).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('questions vary across seeds', () => {
    for (const t of templates) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        seen.add(`${q.prompt.text}|${q.options.map((o) => o.text).sort().join('|')}`);
      }
      expect(seen.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('states the rounding whenever an answer is not a whole number', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      if (/\.\d/.test(answerText(q))) {
        expect(q.conventions.some((c) => /decimal place/.test(c)), `${t.id} seed ${seed}`).toBe(true);
      }
    });
  });

  it('grouped questions state the class convention and how the class is represented', () => {
    each((t, q, seed) => {
      if (!rows(q).some((r) => /^\d[\d,]*–\d/.test(r[0] ?? ''))) return;
      const said = q.conventions.join(' ');
      expect(said, `${t.id} seed ${seed}`).toMatch(/lower limit but not its upper limit/);
      if (/mean/i.test(q.prompt.text) && !/median|mode|quartile|decile|percentile/i.test(q.prompt.text)) expect(said).toMatch(/mid-value/);
    });
  });

  it('never names a source and keeps learner text in the house style', () => {
    each((t, q) => {
      for (const s of visibleStrings(q)) {
        expect(s, t.id).not.toMatch(/study material|textbook|the book|\bpage \d|edition|publisher/i);
        expect(s, t.id).not.toMatch(/undefined|NaN|Infinity/);
      }
    });
  });

  // ------------------------------------------------------------ hand checks by the textbook formula

  it('grouped mean, median, quartiles and mode agree with the class formulas worked from the printed table', () => {
    const cfBefore = (g: { f: number }[], i: number) => g.slice(0, i).reduce((s, x) => s + x.f, 0);
    const locate = (g: { f: number }[], pos: number) => {
      let run = 0;
      for (let i = 0; i < g.length; i++) {
        run += g[i]?.f ?? 0;
        if (run >= pos) return i;
      }
      return -1;
    };
    const atPos = (q: McqQuestion, pos: number) => {
      const g = grouped(q);
      const i = locate(g, pos);
      const c = g[i] as { lo: number; hi: number; f: number };
      return c.lo + ((pos - cfBefore(g, i)) / c.f) * (c.hi - c.lo);
    };
    for (let seed = 1; seed <= 40; seed++) {
      let q = build('Q20.am-grouped', seed);
      let g = grouped(q);
      const N = g.reduce((s, x) => s + x.f, 0);
      expect(showsValue(q, g.reduce((s, x) => s + x.f * ((x.lo + x.hi) / 2), 0) / N), `am-grouped ${seed}`).toBe(true);

      q = build('Q20.median-grouped', seed);
      g = grouped(q);
      expect(showsValue(q, atPos(q, g.reduce((s, x) => s + x.f, 0) / 2)), `median-grouped ${seed}`).toBe(true);
      expect(num(keyText(q)), `median-grouped ${seed} key`).toBeCloseTo(num(answerText(q)) - ((g[0]?.hi ?? 0) - (g[0]?.lo ?? 0)), 1);

      q = build('Q20.quartile-grouped', seed);
      g = grouped(q);
      const k = /third/.test(q.prompt.text) ? 3 : 1;
      expect(showsValue(q, atPos(q, (k * g.reduce((s, x) => s + x.f, 0)) / 4)), `quartile-grouped ${seed}`).toBe(true);

      q = build('Q20.mode-grouped', seed);
      g = grouped(q);
      const fs = g.map((x) => x.f);
      const m = fs.indexOf(Math.max(...fs));
      const [f0, f1, f2] = [fs[m - 1] as number, fs[m] as number, fs[m + 1] as number];
      const c = g[m] as { lo: number; hi: number };
      expect(showsValue(q, c.lo + ((f1 - f0) / (2 * f1 - f0 - f2)) * (c.hi - c.lo)), `mode-grouped ${seed}`).toBe(true);
    }
  });

  it('a worked grouped example: marks 0–10 … 40–50 with frequencies 5, 8, 15, 7, 5', () => {
    // N = 40. Mean = (5×5 + 15×8 + 25×15 + 35×7 + 45×5) ÷ 40 = 990 ÷ 40 = 24.75.
    // Median: N/2 = 20 falls in 20–30 (cf before 13): 20 + (20 − 13)/15 × 10 = 24.67.
    // Mode: 20 + (15 − 8)/(30 − 8 − 7) × 10 = 24.67. Q3: 30 falls in 30–40 (cf before 28): 30 + 2/7 × 10 = 32.86.
    const f = [5, 8, 15, 7, 5];
    const mids = [5, 15, 25, 35, 45];
    expect(f.reduce((s, x, i) => s + x * (mids[i] as number), 0) / 40).toBe(24.75);
    expect(Math.round((20 + (7 / 15) * 10) * 100) / 100).toBe(24.67);
    expect(Math.round((20 + (7 / 15) * 10) * 100) / 100).toBe(Math.round((20 + ((15 - 8) / (30 - 8 - 7)) * 10) * 100) / 100);
    expect(Math.round((30 + (2 / 7) * 10) * 100) / 100).toBe(32.86);
  });

  it('raw-data answers agree with the ordered list', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let q = build('Q20.am-raw', seed);
      let data = (/: ([\d, and]+)\. What/.exec(q.prompt.text)?.[1] ?? '').split(/, | and /).map(Number);
      expect(showsValue(q, data.reduce((s, x) => s + x, 0) / data.length), `am-raw ${seed}`).toBe(true);

      q = build('Q20.median-raw', seed);
      data = (/: ([\d, and]+)\. Find/.exec(q.prompt.text)?.[1] ?? '').split(/, | and /).map(Number).sort((a, b) => a - b);
      const n = data.length;
      const median = n % 2 ? (data[(n - 1) / 2] as number) : ((data[n / 2 - 1] as number) + (data[n / 2] as number)) / 2;
      expect(showsValue(q, median), `median-raw ${seed}`).toBe(true);

      q = build('Q20.quartile-raw', seed);
      data = (/: ([\d, and]+)\. Find/.exec(q.prompt.text)?.[1] ?? '').split(/, | and /).map(Number).sort((a, b) => a - b);
      const k = /third/.test(q.prompt.text) ? 3 : 1;
      const pos = (k * (data.length + 1)) / 4;
      const lo = data[Math.floor(pos) - 1] as number;
      const hi = data[Math.floor(pos)] ?? lo;
      expect(showsValue(q, lo + (pos - Math.floor(pos)) * (hi - lo)), `quartile-raw ${seed}`).toBe(true);
    }
  });

  it('discrete median and mode are values of the table', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const id of ['Q20.median-discrete', 'Q20.mode-discrete']) {
        const q = build(id, seed);
        const xs = rows(q).map((r) => Number(r[0]));
        expect(xs, `${id} ${seed}`).toContain(num(answerText(q)));
      }
      const q = build('Q20.mode-discrete', seed);
      const fs = rows(q).map((r) => Number(r[1]));
      expect(num(keyText(q)), `mode key ${seed}`).toBe(Math.max(...fs));
    }
  });

  it('GM, HM and the AM–GM–HM relation hold for the chosen options', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let q = build('Q20.gm-numbers', seed);
      const values = [...q.prompt.text.matchAll(/\d+/g)].map((m) => Number(m[0]));
      const g = values.reduce((p, x) => p * x, 1) ** (1 / values.length);
      expect(showsValue(q, g), `gm-numbers ${seed}`).toBe(true);
      expect(num(keyText(q)), `gm-numbers ${seed} key is the AM`).toBeCloseTo(values.reduce((s, x) => s + x, 0) / values.length, 2);

      q = build('Q20.hm-average-speed', seed);
      const v = [...q.prompt.text.matchAll(/(\d+) km\/h/g)].map((m) => Number(m[1]));
      if (/What is the average speed/.test(q.prompt.text)) {
        expect(showsValue(q, (2 * (v[0] as number) * (v[1] as number)) / ((v[0] as number) + (v[1] as number))), `hm ${seed}`).toBe(true);
      }

      q = build('Q20.gm-growth-rate', seed);
      const rates = [...q.prompt.text.matchAll(/(rose|fell) by (\d+)%/g)].map((m) => (m[1] === 'rose' ? 1 : -1) * Number(m[2]));
      const factor = rates.reduce((p, r) => p * (1 + r / 100), 1) ** (1 / rates.length);
      expect(showsValue(q, (factor - 1) * 100), `growth ${seed}`).toBe(true);

      q = build('Q20.am-gm-hm-two-numbers', seed);
      const [x, y] = [...q.prompt.text.matchAll(/is (\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
      const ans = num(answerText(q));
      if (/Find their harmonic/.test(q.prompt.text)) expect(ans).toBeCloseTo(((y as number) ** 2) / (x as number), 2);
      else expect(ans).toBeCloseTo(((x as number) ** 2) / (y as number), 2);
    }
  });

  it('average price uses the harmonic mean for equal sums and the arithmetic mean for equal quantities', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q20.average-price', seed);
      const prices = rows(q).map((r) => Number(r[1]));
      const equalMoney = /same sum/.test(q.prompt.text);
      seen.add(equalMoney ? 'money' : 'quantity');
      const value = equalMoney ? prices.length / prices.reduce((s, p) => s + 1 / p, 0) : prices.reduce((s, p) => s + p, 0) / prices.length;
      expect(showsValue(q, value), `seed ${seed}`).toBe(true);
      expect(q.errors.find((e) => e.key === true)?.mistake, `seed ${seed}`).toMatch(equalMoney ? /arithmetic mean/ : /harmonic mean/);
    }
    expect(seen.size).toBe(2);
  });

  it('empirical relation: mean − mode = 3 × (mean − median) for the chosen figures', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q20.empirical-relation', seed);
      const t = q.prompt.text;
      const read = (name: string) => Number(new RegExp(`the ${name} is (\\d+(?:\\.\\d+)?)`).exec(t)?.[1]);
      const v = num(answerText(q));
      const asked = /Find the (\w+)\./.exec(t)?.[1];
      const M = asked === 'mean' ? v : read('mean');
      const Me = asked === 'median' ? v : read('median');
      const Mo = asked === 'mode' ? v : read('mode');
      expect(M - Mo, `seed ${seed}`).toBeCloseTo(3 * (M - Me), 6);
      expect(q.conventions.join(' ')).toMatch(/moderately skewed/);
    }
  });

  it('combined and corrected means rebuild the stated totals', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let q = build('Q20.combined-mean-two', seed);
      const [r1 = [], r2 = []] = rows(q);
      const [n1, x1, n2, x2] = [num(r1[1]), num(r1[2]), num(r2[1]), num(r2[2])];
      expect(showsValue(q, (n1 * x1 + n2 * x2) / (n1 + n2)), `combined ${seed}`).toBe(true);
      expect(num(keyText(q)), `combined ${seed} key`).toBeCloseTo((x1 + x2) / 2, 2);

      q = build('Q20.missing-value', seed);
      const m = Number(/mean of (\d+)/.exec(q.prompt.text)?.[1]);
      const shown = (/ are ([\d, and]+)\. Find/.exec(q.prompt.text)?.[1] ?? '').split(/, | and /).map(Number);
      expect(num(answerText(q)), `missing ${seed}`).toBe(m * (shown.length + 1) - shown.reduce((s, x) => s + x, 0));

      q = build('Q20.weighted-pass-percent', seed);
      const passed = rows(q).reduce((s, r) => s + (Number(r[1]) * num(r[2])) / 100, 0);
      const total = rows(q).reduce((s, r) => s + Number(r[1]), 0);
      expect(showsValue(q, (passed / total) * 100), `pass ${seed}`).toBe(true);
    }
  });

  it('missing frequencies: the chosen value and the remainder reproduce the stated mean or median', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const id of ['Q20.missing-two-frequencies', 'Q20.median-missing-frequencies']) {
        const q = build(id, seed);
        const t = q.prompt.text;
        const N = Number(/total frequency is (\d+)/.exec(t)?.[1]);
        const cells = rows(q).map((r) => r[1] ?? '');
        const known = cells.filter((c) => /^\d+$/.test(c)).reduce((s, c) => s + Number(c), 0);
        const ans = num(answerText(q));
        const f1 = /Find f₁/.test(t) ? ans : N - known - ans;
        const f2 = N - known - f1;
        const g = grouped(q).map((x, i) => ({ ...x, f: cells[i] === 'f₁' ? f1 : cells[i] === 'f₂' ? f2 : x.f }));
        expect(f1 > 0 && f2 > 0, `${id} ${seed}`).toBe(true);
        if (id === 'Q20.missing-two-frequencies') {
          const mean = g.reduce((s, x) => s + x.f * ((x.lo + x.hi) / 2), 0) / N;
          expect(mean, `${id} ${seed}`).toBeCloseTo(Number(/mean is ([\d.,]+)\./.exec(t)?.[1]?.replace(/,/g, '')), 6);
        } else {
          let run = 0;
          let i = 0;
          while (run + (g[i]?.f ?? 0) < N / 2) run += g[i++]?.f ?? 0;
          const c = g[i] as { lo: number; hi: number; f: number };
          expect(c.lo + ((N / 2 - run) / c.f) * (c.hi - c.lo), `${id} ${seed}`).toBeCloseTo(Number(/median is ([\d.,]+)\./.exec(t)?.[1]?.replace(/,/g, '')), 6);
        }
      }
    }
  });

  it('average speed over unequal distances is total distance over total time, not the simple harmonic mean', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q20.average-speed-unequal', seed);
      const legs = [...q.prompt.text.matchAll(/(\d+(?:\.\d+)?) km at (\d+) km\/h/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
      const D = legs.reduce((s, [d]) => s + d, 0);
      const T = legs.reduce((s, [d, v]) => s + d / v, 0);
      expect(showsValue(q, D / T), `seed ${seed}`).toBe(true);
      expect(q.errors.find((e) => e.key === true)?.mistake).toMatch(/harmonic mean/);
    }
  });

  it('recognition questions keep the correct average or statement apart from every wrong option', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q20.choose-measure', seed);
      expect(['Arithmetic mean', 'Median', 'Mode', 'Geometric mean', 'Harmonic mean']).toContain(answerText(q));
      for (const o of q.options) expect(['Arithmetic mean', 'Median', 'Mode', 'Geometric mean', 'Harmonic mean']).toContain(o.text);
      if (/open-ended classes|few very large incomes/.test(q.prompt.text)) {
        // The mode is also defensible there, so it is never offered as a wrong option.
        expect(q.options.map((o) => o.text)).not.toContain('Mode');
      }
      const t = build('Q20.property-true', seed);
      const f = build('Q20.property-false', seed);
      expect(byId('Q20.property-true').verify(t)).toBe(true);
      expect(byId('Q20.property-false').verify(f)).toBe(true);
    }
  });
});
