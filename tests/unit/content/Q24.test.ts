import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q24';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q24.scatter-pattern', 'easy', 'c1'],
  ['Q24.r-from-product-sum-and-sds', 'easy', 'c2'],
  ['Q24.r-from-deviation-sums', 'easy', 'c2'],
  ['Q24.origin-scale-sign', 'easy', 'c4'],
  ['Q24.spearman-from-d2', 'easy', 'c5'],
  ['Q24.spearman-from-ranks', 'easy', 'c5'],
  ['Q24.concurrent-from-count', 'easy', 'c7'],
  ['Q24.properties-of-r', 'easy', 'c8'],
  ['Q24.determination-percent', 'easy', 'c8'],
  ['Q24.non-determination', 'easy', 'c8'],
  ['Q24.scatter-from-data', 'medium', 'c1'],
  ['Q24.pearson-deviation-data', 'medium', 'c2'],
  ['Q24.covariance-from-data', 'medium', 'c2'],
  ['Q24.pearson-direct-sums', 'medium', 'c3'],
  ['Q24.pearson-direct-data', 'medium', 'c3'],
  ['Q24.origin-scale-coded-sums', 'medium', 'c4'],
  ['Q24.spearman-d2-from-r', 'medium', 'c5'],
  ['Q24.spearman-corrected-difference', 'medium', 'c5'],
  ['Q24.spearman-one-tie', 'medium', 'c6'],
  ['Q24.concurrent-from-series', 'medium', 'c7'],
  ['Q24.r-from-determination', 'medium', 'c8'],
  ['Q24.variance-from-covariance', 'medium', 'c2'],
  ['Q24.zero-r-curved', 'complex', 'c1'],
  ['Q24.pearson-corrected-pair', 'complex', 'c3'],
  ['Q24.r-from-variance-of-sum', 'complex', 'c2'],
  ['Q24.pearson-assumed-mean', 'complex', 'c4'],
  ['Q24.covariance-after-scale', 'complex', 'c4'],
  ['Q24.spearman-tie-of-three', 'complex', 'c6'],
  ['Q24.spearman-ties-both-series', 'complex', 'c6'],
  ['Q24.concurrent-find-c', 'complex', 'c7'],
  ['Q24.concurrent-find-pairs', 'complex', 'c7'],
];

/** Templates whose options are words rather than a single figure. */
const TEXT_OPTIONS = new Set(['Q24.scatter-pattern', 'Q24.scatter-from-data', 'Q24.zero-r-curved', 'Q24.properties-of-r']);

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
const optionText = (q: McqQuestion, id: OptionId | undefined) => q.options.find((o) => o.id === id)?.text ?? '';
const keyText = (q: McqQuestion) => optionText(q, q.errors.find((e) => e.key === true)?.value);
/** A printed figure: '12.50%', '1,250', '−0.36'. */
const num = (s: string | undefined) => {
  const m = /([−-])?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace(/[−-]/, '').replace(/,/g, ''));
  return m[1] ? -v : v;
};
const after = (q: McqQuestion, label: string) => num(q.prompt.text.slice(q.prompt.text.indexOf(label) + label.length));
const col = (q: McqQuestion, c: number) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[c]));
const round = (x: number, dp: number) => Math.round(x * 10 ** dp + (x >= 0 ? 1e-9 : -1e-9)) / 10 ** dp;

/** Pearson's r by the textbook two-pass definition, written out afresh for the tests. */
function r(xs: number[], ys: number[]): number {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = (xs[i] as number) - mx;
    const dy = (ys[i] as number) - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  return sxy / Math.sqrt(sxx * syy);
}

/** Average ranks, 1 for the highest, written out afresh for the tests. */
function ranks(xs: number[]): number[] {
  const sorted = [...xs].sort((a, b) => b - a);
  return xs.map((x) => {
    const first = sorted.indexOf(x) + 1;
    const last = sorted.lastIndexOf(x) + 1;
    return (first + last) / 2;
  });
}
function spearmanTied(xs: number[], ys: number[]): number {
  const n = xs.length;
  const rx = ranks(xs);
  const ry = ranks(ys);
  const d2 = rx.reduce((a, v, i) => a + (v - (ry[i] as number)) ** 2, 0);
  const corr = (vs: number[]) => {
    const counts = new Map<number, number>();
    for (const v of vs) counts.set(v, (counts.get(v) ?? 0) + 1);
    return [...counts.values()].reduce((a, m) => a + (m ** 3 - m) / 12, 0);
  };
  return 1 - (6 * (d2 + corr(xs) + corr(ys))) / (n ** 3 - n);
}

describe('Q24 correlation generators', () => {
  it('Q24 has 31 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q24');
      expect(t.marks, id).toBe(1);
    }
  });

  it('has at least six MCQ templates at each difficulty and every template is an MCQ', () => {
    expect(templates.every((t) => t.kind === 'mcq')).toBe(true);
    expect(templates.length).toBeGreaterThanOrEqual(30);
    for (const d of ['easy', 'medium', 'complex'] as Difficulty[]) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('all Q24 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q24 option list has exactly 4 distinct options and the key mistake', () => {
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
      const res = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(res.correct, where).toBe(false);
      expect(res.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('every figure option list shows its figures in one format', () => {
    const shape = (text: string) => {
      const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
      return `${(m?.[1] ?? '').length}|${m ? text.slice((m.index ?? 0) + m[0].length) : text}`;
    };
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      expect(new Set(q.options.map((o) => shape(o.text))).size, `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toBe(1);
    }, 100);
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.12);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.38);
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
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text + JSON.stringify(build(t.id, seed).prompt.tables ?? []));
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('states the rounding or the exact form in every question with a figure answer', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      expect(q.conventions.join(' '), `${t.id} seed ${seed}`).toMatch(/decimal places|whole number/);
    });
  });

  it('every Spearman question states the formula and the ranking direction where marks are ranked', () => {
    for (const id of ['Q24.spearman-from-d2', 'Q24.spearman-from-ranks', 'Q24.spearman-d2-from-r', 'Q24.spearman-corrected-difference', 'Q24.spearman-one-tie', 'Q24.spearman-tie-of-three', 'Q24.spearman-ties-both-series']) {
      for (let seed = 1; seed <= 20; seed++) {
        const c = build(id, seed).conventions.join(' ');
        expect(c, id).toMatch(/1 − 6Σd² ÷ \(n\(n² − 1\)\)/);
        if (/tie/.test(id)) expect(c, id).toMatch(/rank 1 goes to the highest value.*m\(m² − 1\) ÷ 12/s);
      }
    }
  });

  // ------------------------------------------------------------ hand checks from the printed question

  it('Pearson answers agree with a fresh two-pass calculation from the table', () => {
    for (const id of ['Q24.pearson-deviation-data', 'Q24.pearson-direct-data', 'Q24.pearson-assumed-mean']) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build(id, seed);
        expect(num(answerText(q)), `${id} seed ${seed}`).toBeCloseTo(round(r(col(q, 0), col(q, 1)), 2), 9);
      }
    }
  });

  it('the covariance is the mean product of deviations, and its key slip divides by n − 1', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q24.covariance-from-data', seed);
      const xs = col(q, 0);
      const ys = col(q, 1);
      const n = xs.length;
      const mx = xs.reduce((a, b) => a + b, 0) / n;
      const my = ys.reduce((a, b) => a + b, 0) / n;
      const s = xs.reduce((a, x, i) => a + (x - mx) * ((ys[i] as number) - my), 0);
      expect(num(answerText(q))).toBeCloseTo(round(s / n, 2), 9);
      expect(num(keyText(q))).toBeCloseTo(round(s / (n - 1), 2), 9);
    }
  });

  it('r from Σdxdy, n and the standard deviations; key slip leaves out n', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q24.r-from-product-sum-and-sds', seed);
      const n = after(q, 'n = ');
      const s = after(q, 'Σ(x − x̄)(y − ȳ) = ');
      const sx = after(q, 'σx = ');
      const sy = after(q, 'σy = ');
      expect(num(answerText(q))).toBeCloseTo(round(s / n / (sx * sy), 2), 9);
      expect(num(keyText(q))).toBeCloseTo(round(s / (sx * sy), 2), 9);
    }
  });

  it('the change of origin and scale keeps |r| and sets the sign from the two factors', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = build('Q24.origin-scale-sign', seed);
      const given = after(q, 'r(x, y) = ');
      const neg = (q.prompt.text.match(/\(\d+ − [xy]\)|\d+ − \d+[xy]/g) ?? []).length;
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(neg % 2 === 1 ? -given : given, 9);
      expect(num(keyText(q))).toBeCloseTo(neg % 2 === 1 ? given : -given, 9);
    }
  });

  it('Spearman from Σd² and from ranks agree with the formula; ties add m(m² − 1) ÷ 12', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const a = build('Q24.spearman-from-d2', seed);
      const n = after(a, 'n = ');
      expect(num(answerText(a))).toBeCloseTo(round(1 - (6 * after(a, 'Σd² = ')) / (n ** 3 - n), 3), 9);
      const b = build('Q24.spearman-from-ranks', seed);
      const r1 = col(b, 1);
      const r2 = col(b, 2);
      const m = r1.length;
      const d2 = r1.reduce((acc, v, i) => acc + (v - (r2[i] as number)) ** 2, 0);
      expect(num(answerText(b))).toBeCloseTo(round(1 - (6 * d2) / (m ** 3 - m), 3), 9);
      for (const id of ['Q24.spearman-one-tie', 'Q24.spearman-tie-of-three', 'Q24.spearman-ties-both-series']) {
        const q = build(id, seed);
        const xs = col(q, 1);
        const ys = col(q, 2);
        expect(num(answerText(q)), `${id} seed ${seed}`).toBeCloseTo(round(spearmanTied(xs, ys), 3), 9);
        const plain = 1 - (6 * ranks(xs).reduce((acc, v, i) => acc + (v - (ranks(ys)[i] as number)) ** 2, 0)) / (xs.length ** 3 - xs.length);
        expect(num(keyText(q)), `${id} seed ${seed} key`).toBeCloseTo(round(plain, 3), 9);
      }
    }
  });

  it('a worked tie example: marks 80, 72, 72, 65, 60, 54 against 70, 75, 62, 58, 64, 50', () => {
    // Ranks x: 1, 2.5, 2.5, 4, 5, 6; y: 2, 1, 4, 5, 3, 6; Σd² = 1 + 2.25 + 2.25 + 1 + 4 + 0 = 10.5;
    // correction 2(4 − 1) ÷ 12 = 0.5; R = 1 − 6 × 11 ÷ 210 = 0.686.
    expect(round(spearmanTied([80, 72, 72, 65, 60, 54], [70, 75, 62, 58, 64, 50]), 3)).toBe(0.686);
  });

  it('concurrent deviation uses m = n − 1 and its key slip uses n', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q24.concurrent-from-count', seed);
      const N = Number(/over (\d+) months/.exec(q.prompt.text)?.[1]);
      const c = Number(/next, (\d+) moved/.exec(q.prompt.text)?.[1]);
      const f = (m: number) => Math.sign(2 * c - m) * Math.sqrt(Math.abs(2 * c - m) / m);
      expect(num(answerText(q))).toBeCloseTo(round(f(N - 1), 2), 9);
      expect(num(keyText(q))).toBeCloseTo(round(f(N), 2), 9);
      const s = build('Q24.concurrent-from-series', seed);
      const xs = col(s, 1);
      const ys = col(s, 2);
      let agree = 0;
      for (let i = 1; i < xs.length; i++) if (Math.sign((xs[i] as number) - (xs[i - 1] as number)) === Math.sign((ys[i] as number) - (ys[i - 1] as number))) agree++;
      const m = xs.length - 1;
      expect(num(answerText(s))).toBeCloseTo(round(Math.sign(2 * agree - m) * Math.sqrt(Math.abs(2 * agree - m) / m), 2), 9);
    }
  });

  it('the coefficient of non-determination is 1 − r², and its key slip gives r²', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q24.non-determination', seed);
      const rr = after(q, 'r = ');
      expect(num(answerText(q))).toBeCloseTo(round(1 - rr * rr, 4), 9);
      expect(num(keyText(q))).toBeCloseTo(round(rr * rr, 4), 9);
    }
  });

  it('a variance from the covariance and r: σy = Cov ÷ (r σx), squared; the key slip stops at σy', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q24.variance-from-covariance', seed);
      const sy = after(q, 'Cov(x, y) = ') / (after(q, 'r = ') * Math.sqrt(after(q, 'variance of x is ')));
      expect(num(answerText(q))).toBeCloseTo(round(sy * sy, 2), 9);
      expect(num(keyText(q))).toBeCloseTo(round(sy, 2), 9);
    }
  });

  it('the number of observations from r_c and c is m + 1, with m from the squared coefficient', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q24.concurrent-find-pairs', seed);
      const c = Number(/before, (\d+) of the changes/.exec(q.prompt.text)?.[1]);
      const rc = after(q, 'deviation is ');
      const m = (2 * c) / (1 + Math.sign(rc) * rc * rc);
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round(m) + 1);
      expect(Math.abs(m - Math.round(m))).toBeLessThan(1e-9);
      expect(num(keyText(q))).toBe(Math.round((2 * c) / (1 + rc) + 1));
    }
  });

  it('the coefficient of determination is r², and its key slip gives r', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q24.determination-percent', seed);
      const rr = after(q, 'r = ');
      expect(num(answerText(q))).toBeCloseTo(round(rr * rr * 100, 2), 9);
      expect(num(keyText(q))).toBeCloseTo(round(Math.abs(rr) * 100, 2), 9);
    }
  });

  it('zero-r-curved data really give r = 0', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q24.zero-r-curved', seed);
      expect(Math.abs(r(col(q, 0), col(q, 1)))).toBeLessThan(1e-9);
    }
  });
});
