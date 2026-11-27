import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q25';
import { loadDenylist } from '../../../scripts/audit-originality';
import { mark } from '@/play/marking';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q25.coefficient-from-equation', 'easy', 'c1'],
  ['Q25.line-from-means-and-coefficient', 'easy', 'c1'],
  ['Q25.coefficient-from-r-and-sds', 'easy', 'c2'],
  ['Q25.other-coefficient-from-r', 'easy', 'c3'],
  ['Q25.r-from-coefficients', 'easy', 'c3'],
  ['Q25.regression-properties', 'easy', 'c3'],
  ['Q25.means-from-lines', 'easy', 'c4'],
  ['Q25.estimate-from-means', 'easy', 'c6'],
  ['Q25.estimate-from-named-lines', 'easy', 'c6'],
  ['Q25.coefficient-after-coding', 'easy', 'c7'],
  ['Q25.line-from-r-and-sds', 'medium', 'c1'],
  ['Q25.coefficient-from-deviation-sums', 'medium', 'c2'],
  ['Q25.coefficient-from-raw-data', 'medium', 'c2'],
  ['Q25.possible-other-coefficient', 'medium', 'c3'],
  ['Q25.sd-from-coefficients', 'medium', 'c3'],
  ['Q25.means-from-solved-lines', 'medium', 'c4'],
  ['Q25.identify-lines', 'medium', 'c5'],
  ['Q25.r-from-two-lines', 'medium', 'c5'],
  ['Q25.estimate-y-from-two-lines', 'medium', 'c6'],
  ['Q25.estimate-x-from-two-lines', 'medium', 'c5'],
  ['Q25.r-from-coded-coefficient', 'medium', 'c7'],
  ['Q25.coefficient-from-raw-sums', 'complex', 'c2'],
  ['Q25.sd-from-line-and-r', 'complex', 'c2'],
  ['Q25.sd-from-two-lines', 'complex', 'c3'],
  ['Q25.missing-constant-from-mean', 'complex', 'c4'],
  ['Q25.coefficient-from-two-lines', 'complex', 'c5'],
  ['Q25.estimate-from-raw-data', 'complex', 'c6'],
  ['Q25.estimate-from-r-and-sds', 'complex', 'c6'],
  ['Q25.coefficient-from-coded-sums', 'complex', 'c7'],
  ['Q25.coefficient-after-reversed-coding', 'complex', 'c7'],
];

/** Templates whose options are words, equations or a choice of values rather than one computed figure. */
const TEXT_OPTIONS = new Set([
  'Q25.line-from-means-and-coefficient',
  'Q25.regression-properties',
  'Q25.line-from-r-and-sds',
  'Q25.possible-other-coefficient',
  'Q25.identify-lines',
]);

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
/** First signed number in a string such as '−0.75', '1,250' or '12.00'. */
const num = (s: string | undefined) => {
  const m = /(−)?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace('−', '').replace(/,/g, ''));
  return m[1] ? -v : v;
};
/** The figure after 'label = ' in the prompt. */
const after = (t: string, label: string) => {
  const m = new RegExp(`(?:^|[\\s(,;])${label} = (−?\\d[\\d,.]*)`).exec(t);
  return m ? num(m[1]?.replace(/[.,]+$/, '')) : NaN;
};
/** Two decimals as the options print them, with a true minus sign. */
const two = (x: number) => {
  const r = Math.round((x + Math.sign(x) * 1e-9) * 100) / 100;
  return `${r < 0 ? '−' : ''}${Math.abs(r).toFixed(2)}`;
};
interface Eq {
  a: number;
  b: number;
  c: number;
}
/** Every 'ax ± by = c' in the prompt, read independently of the generators' own reader. */
const equations = (t: string): Eq[] =>
  [...t.matchAll(/(\d*)x ([+−]) (\d*)y = (−?\d+)/g)].map((m) => ({
    a: m[1] ? Number(m[1]) : 1,
    b: (m[2] === '−' ? -1 : 1) * (m[3] ? Number(m[3]) : 1),
    c: num(m[4]),
  }));
/** The point where two equations meet, by elimination. */
const solve = (p: Eq, q: Eq) => {
  const x = (p.c * q.b - q.c * p.b) / (p.a * q.b - q.a * p.b);
  return { x, y: (p.c - p.a * x) / p.b };
};
/** Which equation is y on x: the reading whose coefficients multiply to at most 1. */
const which = (p: Eq, q: Eq) => {
  const first = (-p.a / p.b) * (-q.b / q.a);
  return first > 0 && first <= 1 ? { yx: p, xy: q } : { yx: q, xy: p };
};

/** Shape of an option's figure: decimals and the suffix after it. */
function shape(text: string): string {
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  return `${(m?.[1] ?? '').length}|${m ? text.slice((m.index ?? 0) + m[0].length) : text}`;
}

describe('Q25 regression generators', () => {
  it('Q25 has 30 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(30);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q25');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as Difficulty[]) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('all Q25 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q25 option list has exactly 4 distinct options and the key mistake', () => {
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

  it('every figure option list shows its figures in one format, at two decimals', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const shapes = new Set(q.options.map((o) => shape(o.text)));
      expect([...shapes], `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toEqual(['2|']);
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

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('states the rounding in every question that shows a figure', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const conv = q.conventions.join(' ');
      if (t.id === 'Q25.possible-other-coefficient') expect(conv, where).toMatch(/figures given are exact/);
      else if (t.id === 'Q25.identify-lines') expect(conv, where).not.toMatch(/decimal/);
      else if (t.id === 'Q25.regression-properties') {
        if (q.options.some((o) => /r = /.test(o.text))) expect(conv, where).toMatch(/rounded to two decimal places/);
      } else expect(conv, where).toMatch(/two decimal places/);
    });
  });

  it('never needs a later topic: no probability, distributions or index numbers in the text', () => {
    each((t, q) => {
      for (const s of visibleStrings(q)) expect(s, t.id).not.toMatch(/probabilit|normal distribution|binomial|poisson|index number/i);
    });
  });

  it('every wrong option keeps the minimum gap from the answer and stays within ten times its size', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const size = Math.abs(answer);
        const gap = Math.max(0.02, 0.005 * size);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          expect(Math.abs(v), `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * size + 1e-9);
          expect(Math.abs(v), `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(size / 10 - 1e-9);
        }
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const answer = num(answerText(q));
        const k = values.filter((v) => v < answer).length;
        tally[k] = (tally[k] ?? 0) + 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });

  // ------------------------------------------------------------ hand checks from the printed question

  it('coefficient-from-r-and-sds and r-from-coefficients agree with the formulas worked afresh', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let q = build('Q25.coefficient-from-r-and-sds', seed);
      let t = q.prompt.text;
      const r = after(t, 'r');
      const sx = after(t, 'σx');
      const sy = after(t, 'σy');
      const yx = t.includes('(byx)');
      expect(answerText(q)).toBe(two(yx ? (r * sy) / sx : (r * sx) / sy));
      // The key slip is the other coefficient.
      expect(keyText(q)).toBe(two(yx ? (r * sx) / sy : (r * sy) / sx));

      q = build('Q25.r-from-coefficients', seed);
      t = q.prompt.text;
      const byx = after(t, 'byx');
      const bxy = after(t, 'bxy');
      expect(Math.sign(byx)).toBe(Math.sign(bxy));
      expect(byx * bxy).toBeLessThanOrEqual(1);
      expect(answerText(q)).toBe(two(Math.sign(byx) * Math.sqrt(byx * bxy)));
      // The key slip is r taken as the product rather than its square root.
      expect(keyText(q)).toBe(two(byx * bxy));
    }
  });

  it('lines from a data set always meet at whole-number means and can be told apart by the product test', () => {
    for (const id of ['Q25.means-from-lines', 'Q25.identify-lines', 'Q25.r-from-two-lines', 'Q25.coefficient-from-two-lines', 'Q25.sd-from-two-lines']) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(id, seed);
        const [p, s] = equations(q.prompt.text) as [Eq, Eq];
        const m = solve(p, s);
        expect(Number.isInteger(Math.round(m.x * 1e9) / 1e9), id).toBe(true);
        expect(Number.isInteger(Math.round(m.y * 1e9) / 1e9), id).toBe(true);
        const { yx, xy } = which(p, s);
        const byx = -yx.a / yx.b;
        const bxy = -xy.b / xy.a;
        // The other reading is impossible: its product is the reciprocal and exceeds 1.
        expect(byx * bxy, id).toBeLessThan(1);
        expect((-xy.a / xy.b) * (-yx.b / yx.a), id).toBeGreaterThan(1);
        if (id === 'Q25.means-from-lines') expect(answerText(q)).toBe(two(/mean of x\./.test(q.prompt.text) ? m.x : m.y));
        if (id === 'Q25.r-from-two-lines') {
          expect(answerText(q)).toBe(two(Math.sign(byx) * Math.sqrt(byx * bxy)));
          // The key slip is the wrong-way-round reading, |r| above 1.
          expect(Math.abs(num(keyText(q)))).toBeGreaterThan(1);
        }
        if (id === 'Q25.coefficient-from-two-lines') expect(answerText(q)).toBe(two(/Find byx\./.test(q.prompt.text) ? byx : bxy));
      }
    }
  });

  it('every estimating template uses the right line, and its key slip is the other line', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const id of ['Q25.estimate-y-from-two-lines', 'Q25.estimate-x-from-two-lines']) {
        const q = build(id, seed);
        const t = q.prompt.text;
        const [p, s] = equations(t) as [Eq, Eq];
        const { yx, xy } = which(p, s);
        const g = /when ([xy]) = (\d+)/.exec(t);
        const v = Number(g?.[2]);
        const fromYx = g?.[1] === 'x' ? (yx.c - yx.a * v) / yx.b : (yx.c - yx.b * v) / yx.a;
        const fromXy = g?.[1] === 'x' ? (xy.c - xy.a * v) / xy.b : (xy.c - xy.b * v) / xy.a;
        const [right, wrong] = g?.[1] === 'x' ? [fromYx, fromXy] : [fromXy, fromYx];
        expect(answerText(q), id).toBe(two(right));
        expect(keyText(q), id).toBe(two(wrong));
      }

      let q = build('Q25.estimate-from-means', seed);
      let t = q.prompt.text;
      const mx = after(t, 'x̄');
      const my = after(t, 'ȳ');
      const byx = after(t, 'byx');
      const bxy = after(t, 'bxy');
      let g = /Estimate ([xy]) when [xy] = (\d+)/.exec(t);
      let v = Number(g?.[2]);
      if (g?.[1] === 'y') {
        expect(answerText(q)).toBe(two(my + byx * (v - mx)));
        expect(keyText(q)).toBe(two(my + bxy * (v - mx)));
      } else {
        expect(answerText(q)).toBe(two(mx + bxy * (v - my)));
        expect(keyText(q)).toBe(two(mx + byx * (v - my)));
      }

      q = build('Q25.estimate-from-raw-data', seed);
      t = q.prompt.text;
      const tb = q.prompt.tables?.[0];
      const xs = (tb?.head ?? []).slice(1).map(Number);
      const ys = (tb?.rows[0] ?? []).slice(1).map(Number);
      const ax = xs.reduce((a, b) => a + b, 0) / 5;
      const ay = ys.reduce((a, b) => a + b, 0) / 5;
      const sxy = xs.reduce((a, x, i) => a + (x - ax) * ((ys[i] as number) - ay), 0);
      const sxx = xs.reduce((a, x) => a + (x - ax) ** 2, 0);
      const syy = ys.reduce((a, y) => a + (y - ay) ** 2, 0);
      g = /estimate ([xy]) when [xy] = (\d+)/.exec(t);
      v = Number(g?.[2]);
      if (g?.[1] === 'y') {
        expect(answerText(q)).toBe(two(ay + (sxy / sxx) * (v - ax)));
        expect(keyText(q)).toBe(two(ay + (v - ax) / (sxy / syy)));
      } else {
        expect(answerText(q)).toBe(two(ax + (sxy / syy) * (v - ay)));
        expect(keyText(q)).toBe(two(ax + (v - ay) / (sxy / sxx)));
      }
    }
  });

  it('coefficient-from-raw-data agrees with the sums worked from the table', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q25.coefficient-from-raw-data', seed);
      const tb = q.prompt.tables?.[0];
      const xs = (tb?.head ?? []).slice(1).map(Number);
      const ys = (tb?.rows[0] ?? []).slice(1).map(Number);
      const n = xs.length;
      const sx = xs.reduce((a, b) => a + b, 0);
      const sy = ys.reduce((a, b) => a + b, 0);
      const sxy = xs.reduce((a, x, i) => a + x * (ys[i] as number), 0);
      const top = n * sxy - sx * sy;
      const yx = /\(byx\)/.test(q.prompt.text);
      const bottom = yx ? n * xs.reduce((a, x) => a + x * x, 0) - sx * sx : n * ys.reduce((a, y) => a + y * y, 0) - sy * sy;
      expect(answerText(q)).toBe(two(top / bottom));
    }
  });

  it('coding templates scale by h ÷ k and ignore the origins', () => {
    const scaleOf = (t: string, c: 'u' | 'v') => {
      const v = c === 'u' ? 'x' : 'y';
      const plain = new RegExp(`${c} = \\(${v} − \\d+\\) ÷ (\\d+)`).exec(t);
      if (plain) return Number(plain[1]);
      return -Number(new RegExp(`${c} = \\(\\d+ − ${v}\\) ÷ (\\d+)`).exec(t)?.[1]);
    };
    for (let seed = 1; seed <= 40; seed++) {
      for (const id of ['Q25.coefficient-after-coding', 'Q25.coefficient-after-reversed-coding']) {
        const q = build(id, seed);
        const t = q.prompt.text;
        const h = scaleOf(t, 'u');
        const k = scaleOf(t, 'v');
        const want = /Find (b..)/.exec(t)?.[1];
        const given = ['byx', 'bvu', 'bxy', 'buv'].find((n) => Number.isFinite(after(t, n))) as string;
        const g = after(t, given);
        const expected = ({ 'byx>bvu': g * (h / k), 'bvu>byx': g / (h / k), 'bxy>buv': g * (k / h), 'buv>bxy': g / (k / h) } as Record<string, number>)[`${given}>${want}`];
        expect(answerText(q), `${id} seed ${seed}`).toBe(two(expected as number));
        if (id === 'Q25.coefficient-after-reversed-coding') expect(h * k, id).toBeLessThan(0);
      }
    }
  });

  it('possible-other-coefficient offers exactly one value with the right sign and a product below 1', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q25.possible-other-coefficient', seed);
      const t = q.prompt.text;
      const v = Number.isFinite(after(t, 'byx')) ? after(t, 'byx') : after(t, 'bxy');
      const fits = q.options.filter((o) => v * num(o.text) > 0 && v * num(o.text) < 1);
      expect(fits.map((o) => o.id)).toEqual([q.answer]);
      // The key slip has the opposite sign.
      expect(Math.sign(num(keyText(q)))).toBe(-Math.sign(v));
    }
  });

  it('missing-constant-from-mean: the printed constant line holds at the means', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q25.missing-constant-from-mean', seed);
      const t = q.prompt.text;
      const [p] = equations(t) as [Eq];
      const m = /(\d*)x ([+−]) (\d*)y = k/.exec(t);
      const a2 = m?.[1] ? Number(m[1]) : 1;
      const b2 = (m?.[2] === '−' ? -1 : 1) * (m?.[3] ? Number(m[3]) : 1);
      const gx = after(t, 'x̄');
      const gy = after(t, 'ȳ');
      const mx = Number.isFinite(gx) ? gx : (p.c - p.b * gy) / p.a;
      const my = Number.isFinite(gy) ? gy : (p.c - p.a * gx) / p.b;
      expect(answerText(q)).toBe(two(a2 * mx + b2 * my));
    }
  });

  it('keeps the figures believable: standard deviations positive, |r| at most 1 in every answer', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const id of ['Q25.sd-from-coefficients', 'Q25.sd-from-two-lines', 'Q25.sd-from-line-and-r']) expect(num(answerText(build(id, seed))), id).toBeGreaterThan(0);
      for (const id of ['Q25.r-from-coefficients', 'Q25.r-from-two-lines', 'Q25.r-from-coded-coefficient']) expect(Math.abs(num(answerText(build(id, seed)))), id).toBeLessThanOrEqual(1);
      for (const id of ['Q25.coefficient-from-r-and-sds', 'Q25.other-coefficient-from-r', 'Q25.line-from-r-and-sds', 'Q25.sd-from-line-and-r', 'Q25.estimate-from-r-and-sds']) {
        const r = after(build(id, seed).prompt.text, 'r');
        expect(Math.abs(r), id).toBeLessThan(1);
        expect(Math.abs(r), id).toBeGreaterThan(0);
      }
    }
  });
});
