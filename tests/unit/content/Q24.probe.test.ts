/**
 * Q24 examiner probe. Recomputes every template's answer from the printed question alone, over
 * seeds 1000 to 1300, by routes written afresh here; forces every branch the generators can take;
 * and pins the examiner corrections (slips worked from the unrounded coefficient, the removal of the
 * probable error, which the current ICAI chapter on correlation does not teach).
 */
import { describe, expect, it } from 'vitest';
import { pack } from '@/content/Q/Q24.pack';
import type { McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/Q/Q24';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === `Q24.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const all = (id: string) => SEEDS.map((s) => [s, build(id, s)] as const);

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text ?? '';
const optionFor = (q: McqQuestion, mistake: RegExp) => {
  const e = q.errors.find((x) => mistake.test(x.mistake));
  return e ? (q.options.find((o) => o.id === e.value)?.text ?? '') : undefined;
};
const num = (s: string | undefined) => {
  const m = /([−-])?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace(/[−-]/, '').replace(/,/g, ''));
  return m[1] ? -v : v;
};
const after = (q: McqQuestion, label: string) => {
  const at = q.prompt.text.indexOf(label);
  return at === -1 ? NaN : num(q.prompt.text.slice(at + label.length));
};
const col = (q: McqQuestion, c: number) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[c]));
/** Half-up rounding as an option shows it (a hair of float noise allowed for). */
const rd = (x: number, dp: number) => Math.round(x * 10 ** dp + (x >= 0 ? 1e-7 : -1e-7)) / 10 ** dp;
const shows = (text: string, v: number, dp: number) => expect(num(text), `${text} vs ${v}`).toBeCloseTo(rd(v, dp), 9);

// ---------------------------------------------------------------- fresh arithmetic

function moments(xs: number[], ys: number[]) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  xs.forEach((x, i) => {
    sxy += (x - mx) * ((ys[i] as number) - my);
    sxx += (x - mx) ** 2;
    syy += ((ys[i] as number) - my) ** 2;
  });
  return { n, sxy, sxx, syy, r: sxy / Math.sqrt(sxx * syy) };
}
function rFromSums(n: number, sx: number, sy: number, sxx: number, syy: number, sxy: number) {
  return (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
}
/** Average ranks, 1 for the highest. */
function avgRanks(xs: number[]): number[] {
  return xs.map((x) => xs.filter((y) => y > x).length + (xs.filter((y) => y === x).length + 1) / 2);
}
function tieCorr(xs: number[]): number {
  const m = new Map<number, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.values()].reduce((a, t) => a + (t ** 3 - t) / 12, 0);
}
const spearman = (d2: number, n: number) => 1 - (6 * d2) / (n ** 3 - n);
/** Factor that a printed change such as '(x − 20) ÷ 5', '(20 − x) ÷ 5', '3x − 7' or '7 − 3x' puts on deviations. */
function factor(t: string): number {
  let m = /^\(([xy]) − \d+\) ÷ (\d+)$/.exec(t);
  if (m) return 1 / Number(m[2]);
  m = /^\(\d+ − ([xy])\) ÷ (\d+)$/.exec(t);
  if (m) return -1 / Number(m[2]);
  m = /^(\d+)([xy]) − \d+$/.exec(t);
  if (m) return Number(m[1]);
  m = /^\d+ − (\d+)([xy])$/.exec(t);
  if (m) return -Number(m[1]);
  throw new Error(`unread change ${t}`);
}
const changesOf = (q: McqQuestion) => {
  const u = /u = (.+?) and v = /.exec(q.prompt.text)?.[1] ?? '';
  const v = /and v = (.+?)(?:\.\n|, and found|\. Find)/.exec(q.prompt.text)?.[1] ?? '';
  return [factor(u), factor(v)] as const;
};

// ---------------------------------------------------------------- probe

describe('Q24 examiner probe, seeds 1000 to 1300', () => {
  it('has 31 MCQ templates (10 easy, 12 medium, 9 complex) over concepts c1 to c8, none on the probable error', () => {
    expect(templates).toHaveLength(31);
    const count = (d: string) => templates.filter((t) => t.difficulty === d).length;
    expect([count('easy'), count('medium'), count('complex')]).toEqual([10, 12, 9]);
    expect(new Set(templates.map((t) => t.conceptId))).toEqual(new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']));
    expect(pack.concepts.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']);
    expect(byId('r-from-variance-of-sum').conceptId).toBe('c2');
    const text = JSON.stringify(pack) + templates.map((t) => JSON.stringify(buildQuestion(t, 7).question)).join('');
    expect(text).not.toMatch(/probable error|0\.6745/i);
  });

  it('scatter templates: every kind is drawn and each answer matches the picture or the data', () => {
    const kinds = new Set<string>();
    for (const [, q] of all('scatter-pattern')) {
      const t = q.prompt.text;
      const want = t.includes('one straight line that rises') ? 'r = +1' : t.includes('one straight line that falls') ? 'r = −1' : t.includes('band that rises') ? 'between 0 and +1' : t.includes('band that falls') ? 'between −1 and 0' : 'close to 0';
      kinds.add(want);
      expect(answerText(q)).toContain(want);
    }
    expect(kinds.size).toBe(5);
    const dataKinds = new Set<string>();
    for (const [, q] of all('scatter-from-data')) {
      const r = moments(col(q, 0), col(q, 1)).r;
      const want = Math.abs(Math.abs(r) - 1) < 1e-9 ? (r > 0 ? 'r = +1' : 'r = −1') : r > 0 ? 'between 0 and +1' : 'between −1 and 0';
      dataKinds.add(want);
      expect(answerText(q)).toContain(want);
    }
    expect(dataKinds.size).toBe(4);
    const shapes = new Set<boolean>();
    for (const [, q] of all('zero-r-curved')) {
      expect(Math.abs(moments(col(q, 0), col(q, 1)).r)).toBeLessThan(1e-9);
      expect(answerText(q)).toMatch(/^r = 0: there is no linear correlation/);
      expect(keyText(q)).toMatch(/not related in any way/);
      const ys = col(q, 1);
      shapes.add((ys[0] as number) > (ys[2] as number));
    }
    expect(shapes.size).toBe(2);
  });

  it('r from Σ(x − x̄)(y − ȳ), n, σx and σy', () => {
    for (const [, q] of all('r-from-product-sum-and-sds')) {
      const s = after(q, 'Σ(x − x̄)(y − ȳ) = ');
      const n = after(q, 'n = ');
      const p = after(q, 'σx = ') * after(q, 'σy = ');
      shows(answerText(q), s / n / p, 2);
      shows(keyText(q), s / p, 2);
    }
  });

  it('r from Σdx², Σdy², Σdxdy; r² slip is the square of the unrounded r', () => {
    let squared = 0;
    for (const [, q] of all('r-from-deviation-sums')) {
      const r = after(q, 'Σdxdy = ') / Math.sqrt(after(q, 'Σdx² = ') * after(q, 'Σdy² = '));
      shows(answerText(q), r, 2);
      shows(keyText(q), after(q, 'Σdxdy = ') / after(q, 'Σdx² = '), 2);
      const sq = optionFor(q, /Squared the coefficient/);
      if (sq !== undefined) {
        squared++;
        shows(sq, r * r, 2);
      }
    }
    expect(squared).toBeGreaterThan(20);
  });

  it('Pearson by deviations from a table, with the r² key from the unrounded r', () => {
    for (const [, q] of all('pearson-deviation-data')) {
      const m = moments(col(q, 0), col(q, 1));
      shows(answerText(q), m.r, 2);
      shows(keyText(q), m.r * m.r, 2);
      const byN = optionFor(q, /Divided Σdxdy by n/);
      if (byN !== undefined) shows(byN, m.r / m.n, 2);
      const added = optionFor(q, /Divided by Σdx² \+ Σdy²/);
      if (added !== undefined) shows(added, m.sxy / (m.sxx + m.syy), 2);
    }
  });

  it('covariance from a table: population form; key divides by n − 1', () => {
    for (const [, q] of all('covariance-from-data')) {
      const m = moments(col(q, 0), col(q, 1));
      shows(answerText(q), m.sxy / m.n, 2);
      shows(keyText(q), m.sxy / (m.n - 1), 2);
    }
  });

  it('variance of y from Cov, r and the variance of x', () => {
    for (const [, q] of all('variance-from-covariance')) {
      const cov = after(q, 'Cov(x, y) = ');
      const r = after(q, 'r = ');
      const vx = after(q, 'variance of x is ');
      const sy = cov / (r * Math.sqrt(vx));
      expect(Math.abs(r)).toBeLessThanOrEqual(1);
      expect(Math.sign(cov)).toBe(Math.sign(r));
      shows(answerText(q), sy * sy, 2);
      shows(keyText(q), sy, 2);
    }
  });

  it('variance of y: the answer is not always the largest option, and the slips above it are exact', () => {
    let middle = 0;
    const seen = { r2: 0, noSx: 0 };
    for (const [, q] of all('variance-from-covariance')) {
      const cov = after(q, 'Cov(x, y) = ');
      const r = after(q, 'r = ');
      const sx = Math.sqrt(after(q, 'variance of x is '));
      const vals = q.options.map((o) => num(o.text));
      const a = num(answerText(q));
      if (a !== Math.min(...vals) && a !== Math.max(...vals)) middle += 1;
      const r2 = optionFor(q, /^Divided by r² in place of r/);
      if (r2 !== undefined) {
        seen.r2 += 1;
        shows(r2, (cov / (r * r * sx)) ** 2, 2);
      }
      const noSx = optionFor(q, /^Left out σx/);
      if (noSx !== undefined) {
        seen.noSx += 1;
        shows(noSx, (cov / r) ** 2, 2);
      }
    }
    expect(middle / SEEDS.length).toBeGreaterThanOrEqual(0.25);
    expect(seen.r2).toBeGreaterThan(0);
    expect(seen.noSx).toBeGreaterThan(0);
  });

  it('direct method from sums and from a table; key leaves out the mean corrections', () => {
    for (const [, q] of all('pearson-direct-sums')) {
      const g = (l: string) => after(q, l);
      const [n, sx, sy, sxx, syy, sxy] = [g('n = '), g('Σx = '), g('Σy = '), g('Σx² = '), g('Σy² = '), g('Σxy = ')];
      shows(answerText(q), rFromSums(n, sx, sy, sxx, syy, sxy), 2);
      shows(keyText(q), sxy / Math.sqrt(sxx * syy), 2);
    }
    for (const [, q] of all('pearson-direct-data')) {
      const xs = col(q, 0);
      const ys = col(q, 1);
      shows(answerText(q), moments(xs, ys).r, 2);
      const sxy = xs.reduce((a, x, i) => a + x * (ys[i] as number), 0);
      shows(keyText(q), sxy / Math.sqrt(xs.reduce((a, x) => a + x * x, 0) * ys.reduce((a, y) => a + y * y, 0)), 2);
    }
  });

  it('corrected pair: every sum corrected; key works from the sums as found; r² from the unrounded r', () => {
    for (const [, q] of all('pearson-corrected-pair')) {
      const [w, t] = [...q.prompt.text.matchAll(/\((\d+), (\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
      const n = Number(/found from (\d+) pairs/.exec(q.prompt.text)?.[1]);
      const g = (l: string) => after(q, l);
      const [wx, wy] = w as readonly [number, number];
      const [tx, ty] = t as readonly [number, number];
      const right = rFromSums(n, g('Σx = ') - wx + tx, g('Σy = ') - wy + ty, g('Σx² = ') - wx * wx + tx * tx, g('Σy² = ') - wy * wy + ty * ty, g('Σxy = ') - wx * wy + tx * ty);
      shows(answerText(q), right, 2);
      shows(keyText(q), rFromSums(n, g('Σx = '), g('Σy = '), g('Σx² = '), g('Σy² = '), g('Σxy = ')), 2);
      const sq = optionFor(q, /Squared the corrected/);
      if (sq !== undefined) shows(sq, right * right, 2);
    }
  });

  it('r from the variance of x + y or x − y: both signs of the cross term drawn', () => {
    const ops = new Set<string>();
    for (const [, q] of all('r-from-variance-of-sum')) {
      const t = q.prompt.text;
      const vx = num(/variance of x is ([\d.,]+)/.exec(t)?.[1]);
      const vy = num(/variance of y is ([\d.,]+)/.exec(t)?.[1]);
      const m = /variance of x ([+−]) y is ([\d.,]+)/.exec(t);
      ops.add(m?.[1] ?? '');
      const s = m?.[1] === '+' ? 1 : -1;
      const r = (s * (num(m?.[2]) - vx - vy)) / (2 * Math.sqrt(vx * vy));
      expect(Math.abs(r)).toBeLessThanOrEqual(1);
      shows(answerText(q), r, 2);
      shows(keyText(q), 2 * r, 2);
    }
    expect(ops).toEqual(new Set(['+', '−']));
  });

  it('origin and scale: every change form, both sign outcomes', () => {
    const forms = new Set<string>();
    const outcomes = new Set<number>();
    for (const [, q] of all('origin-scale-sign')) {
      const [fu, fv] = changesOf(q);
      for (const f of [fu, fv]) forms.add(`${Math.sign(f)}${Math.abs(f) < 1 ? 'div' : 'mul'}`);
      const s = Math.sign(fu * fv);
      outcomes.add(s);
      shows(answerText(q), s * after(q, 'r(x, y) = '), 2);
      shows(keyText(q), -s * after(q, 'r(x, y) = '), 2);
    }
    expect(forms.size).toBe(4);
    expect(outcomes).toEqual(new Set([1, -1]));
  });

  it('coded sums: r(u, v) with the coding sign; ratio and r² slips from the unrounded r', () => {
    const outcomes = new Set<number>();
    for (const [, q] of all('origin-scale-coded-sums')) {
      const g = (l: string) => after(q, l);
      const ruv = rFromSums(g('n = '), g('Σu = '), g('Σv = '), g('Σu² = '), g('Σv² = '), g('Σuv = '));
      const [fu, fv] = changesOf(q);
      const s = Math.sign(fu * fv);
      outcomes.add(s);
      shows(answerText(q), s * ruv, 2);
      shows(keyText(q), (s * g('Σuv = ')) / Math.sqrt(g('Σu² = ') * g('Σv² = ')), 2);
      const ratio = optionFor(q, /Rescaled r/);
      if (ratio !== undefined) shows(ratio, s * ruv * Math.abs(fv / fu), 2);
      const sq = optionFor(q, /Squared/);
      if (sq !== undefined) shows(sq, s * ruv * ruv, 2);
    }
    expect(outcomes).toEqual(new Set([1, -1]));
  });

  it('assumed means: positive scales only; key treats the coding centres as means; slips from the unrounded r', () => {
    for (const [, q] of all('pearson-assumed-mean')) {
      const m = /u = \(x − (\d+)\) ÷ (\d+) and v = \(y − (\d+)\) ÷ (\d+)/.exec(q.prompt.text);
      expect(m, q.prompt.text).not.toBeNull();
      const [A, h, B, k] = (m as RegExpExecArray).slice(1).map(Number) as [number, number, number, number];
      const us = col(q, 0).map((x) => (x - A) / h);
      const vs = col(q, 1).map((y) => (y - B) / k);
      expect(us.every(Number.isInteger) && vs.every(Number.isInteger)).toBe(true);
      const r = moments(col(q, 0), col(q, 1)).r;
      shows(answerText(q), r, 2);
      const suv = us.reduce((a, u, i) => a + u * (vs[i] as number), 0);
      shows(keyText(q), suv / Math.sqrt(us.reduce((a, u) => a + u * u, 0) * vs.reduce((a, v) => a + v * v, 0)), 2);
      const undo = optionFor(q, /to undo the scale change/);
      if (undo !== undefined) shows(undo, r * (h / k), 2);
      const sq = optionFor(q, /Squared/);
      if (sq !== undefined) shows(sq, r * r, 2);
    }
  });

  it('covariance after a change of scale: divided by both factors with their signs; key leaves it unchanged', () => {
    const outcomes = new Set<number>();
    for (const [, q] of all('covariance-after-scale')) {
      const [fu, fv] = changesOf(q);
      outcomes.add(Math.sign(fu * fv));
      const cov = after(q, 'Cov(x, y) = ');
      shows(answerText(q), cov * fu * fv, 2);
      shows(keyText(q), cov, 2);
    }
    expect(outcomes).toEqual(new Set([1, -1]));
  });

  it('Spearman from Σd², from ranks, Σd² from R and after a misread difference', () => {
    for (const [, q] of all('spearman-from-d2')) {
      const n = after(q, 'n = ');
      const d2 = after(q, 'Σd² = ');
      expect(d2 % 2).toBe(0);
      shows(answerText(q), spearman(d2, n), 3);
      shows(keyText(q), (6 * d2) / (n ** 3 - n), 3);
    }
    for (const [, q] of all('spearman-from-ranks')) {
      const a = col(q, 1);
      const b = col(q, 2);
      const n = a.length;
      expect([...a].sort((x, y) => x - y)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
      expect([...b].sort((x, y) => x - y)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
      const d2 = a.reduce((s, r, i) => s + (r - (b[i] as number)) ** 2, 0);
      shows(answerText(q), spearman(d2, n), 3);
      shows(keyText(q), spearman(a.reduce((s, r, i) => s + Math.abs(r - (b[i] as number)), 0), n), 3);
    }
    for (const [, q] of all('spearman-d2-from-r')) {
      const n = after(q, 'n = ');
      const d2 = ((1 - after(q, 'R = ')) * (n ** 3 - n)) / 6;
      expect(Math.abs(d2 - Math.round(d2))).toBeLessThan(1e-6);
      expect(Math.round(d2) % 2).toBe(0);
      expect(num(answerText(q))).toBe(Math.round(d2));
      expect(num(keyText(q))).toBe(Math.round((after(q, 'R = ') * (n ** 3 - n)) / 6));
    }
    const directions = new Set<boolean>();
    for (const [, q] of all('spearman-corrected-difference')) {
      const n = after(q, 'n = ');
      const m = /taken as (\d+) instead of (\d+)/.exec(q.prompt.text) as RegExpExecArray;
      const [a, b] = [Number(m[1]), Number(m[2])];
      directions.add(a > b);
      expect(Math.abs(a - b) % 2).toBe(0);
      const d2 = ((1 - after(q, 'R = ')) * (n ** 3 - n)) / 6 - a * a + b * b;
      shows(answerText(q), spearman(d2, n), 3);
      shows(keyText(q), after(q, 'R = '), 3);
    }
    expect(directions).toEqual(new Set([true, false]));
  });

  it('every Σd² the no-tie templates can print is reachable by some pair of rankings', () => {
    // Reachable Σd² for n items: all even values from 0 to n(n² − 1) ÷ 3 except those found missing here.
    const reachable = (n: number) => {
      const seen = new Set<number>();
      const perm = Array.from({ length: n }, (_, i) => i + 1);
      const go = (k: number, used: boolean[], acc: number) => {
        if (k === n) return void seen.add(acc);
        for (let v = 1; v <= n; v++) if (!used[v]) { used[v] = true; go(k + 1, used, acc + (perm[k] as number - v) ** 2); used[v] = false; }
      };
      go(0, [], 0);
      return seen;
    };
    const sets = new Map<number, Set<number>>();
    for (const id of ['spearman-from-d2', 'spearman-d2-from-r']) {
      for (const [, q] of all(id)) {
        const n = after(q, 'n = ');
        if (n > 9) continue;
        if (!sets.has(n)) sets.set(n, reachable(n));
        const d2 = id === 'spearman-from-d2' ? after(q, 'Σd² = ') : Math.round(((1 - after(q, 'R = ')) * (n ** 3 - n)) / 6);
        expect(sets.get(n)?.has(d2), `${id} n ${n} Σd² ${d2}`).toBe(true);
      }
    }
  }, 60_000);

  it('tied ranks: corrections for every tie group in both series; key leaves the correction out', () => {
    for (const id of ['spearman-one-tie', 'spearman-tie-of-three', 'spearman-ties-both-series']) {
      for (const [, q] of all(id)) {
        const xs = col(q, 1);
        const ys = col(q, 2);
        const n = xs.length;
        const rx = avgRanks(xs);
        const ry = avgRanks(ys);
        const d2 = rx.reduce((a, r, i) => a + (r - (ry[i] as number)) ** 2, 0);
        const corr = tieCorr(xs) + tieCorr(ys);
        expect(corr, id).toBe(id === 'spearman-one-tie' ? 0.5 : id === 'spearman-tie-of-three' ? 2 : 1);
        shows(answerText(q), spearman(d2 + corr, n), 3);
        shows(keyText(q), spearman(d2, n), 3);
        expect(q.conventions.join(' ')).toMatch(/rank 1 goes to the highest value/);
        const firstRank = optionFor(q, /same first rank/);
        if (firstRank !== undefined) {
          const first = (vs: number[]) => vs.map((v) => 1 + vs.filter((w) => w > v).length);
          const fx = first(xs);
          const fy = first(ys);
          shows(firstRank, spearman(fx.reduce((a, r, i) => a + (r - (fy[i] as number)) ** 2, 0), n), 3);
        }
        const reversed = optionFor(q, /from the lowest/);
        if (reversed !== undefined) shows(reversed, -spearman(d2 + corr, n), 3);
      }
    }
  });

  it('concurrent deviation: from a count, from two series (years and months), c and n from r_c', () => {
    const signs = new Set<number>();
    for (const [, q] of all('concurrent-from-count')) {
      const N = Number(/over (\d+) months/.exec(q.prompt.text)?.[1]);
      const c = Number(/next, (\d+) moved/.exec(q.prompt.text)?.[1]);
      const f = (m: number) => Math.sign(2 * c - m) * Math.sqrt(Math.abs(2 * c - m) / m);
      signs.add(Math.sign(2 * c - N + 1));
      shows(answerText(q), f(N - 1), 2);
      shows(keyText(q), f(N), 2);
    }
    expect(signs).toEqual(new Set([1, -1]));
    const periods = new Set<string>();
    for (const [, q] of all('concurrent-from-series')) {
      const period = q.prompt.tables?.[0]?.head[0] ?? '';
      periods.add(period);
      expect(q.hints[0]).toContain(`previous ${period.toLowerCase()}`);
      const xs = col(q, 1);
      const ys = col(q, 2);
      const m = xs.length - 1;
      let c = 0;
      for (let i = 1; i <= m; i++) {
        const a = Math.sign((xs[i] as number) - (xs[i - 1] as number));
        const b = Math.sign((ys[i] as number) - (ys[i - 1] as number));
        expect(a * b).not.toBe(0);
        if (a === b) c++;
      }
      shows(answerText(q), Math.sign(2 * c - m) * Math.sqrt(Math.abs(2 * c - m) / m), 2);
    }
    expect(periods).toEqual(new Set(['Year', 'Month']));
    const rcSigns = new Set<number>();
    for (const [, q] of all('concurrent-find-c')) {
      const N = Number(/For (\d+) weekly/.exec(q.prompt.text)?.[1]);
      const rc = after(q, 'deviation is ');
      rcSigns.add(Math.sign(rc));
      const m = N - 1;
      expect(num(answerText(q))).toBe(Math.round((m + Math.sign(rc) * rc * rc * m) / 2));
      expect(num(keyText(q))).toBe(Math.round((m + rc * m) / 2));
    }
    expect(rcSigns).toEqual(new Set([1, -1]));
    const pairSigns = new Set<number>();
    for (const [, q] of all('concurrent-find-pairs')) {
      const c = Number(/before, (\d+) of the changes/.exec(q.prompt.text)?.[1]);
      const rc = after(q, 'deviation is ');
      pairSigns.add(Math.sign(rc));
      const m = (2 * c) / (1 + Math.sign(rc) * rc * rc);
      expect(Math.abs(m - Math.round(m))).toBeLessThan(1e-9);
      expect(c).toBeLessThan(m);
      expect(num(answerText(q))).toBe(Math.round(m) + 1);
      expect(num(keyText(q))).toBe(Math.round((2 * c) / (1 + rc) + 1));
    }
    expect(pairSigns).toEqual(new Set([1, -1]));
  });

  it('properties, determination and non-determination', () => {
    const correct = new Set<string>();
    for (const [, q] of all('properties-of-r')) {
      correct.add(answerText(q));
      expect(keyText(q)).toMatch(/% of the variation in y is explained/);
    }
    expect(correct.size).toBe(5);
    const negative = new Set<boolean>();
    for (const [, q] of all('determination-percent')) {
      const r = after(q, 'r = ');
      negative.add(r < 0);
      shows(answerText(q), r * r * 100, 2);
      shows(keyText(q), Math.abs(r) * 100, 2);
      const oneMinus = q.errors.find((e) => /^Took 1 − /.test(e.mistake));
      if (oneMinus && r < 0) expect(oneMinus.mistake).toContain('|r|');
    }
    expect(negative).toEqual(new Set([true, false]));
    for (const [, q] of all('non-determination')) {
      const r = after(q, 'r = ');
      shows(answerText(q), 1 - r * r, 4);
      shows(keyText(q), r * r, 4);
    }
    const dirs = new Set<boolean>();
    for (const [, q] of all('r-from-determination')) {
      const d = num(/determination between .+? is ([\d.]+)\./.exec(q.prompt.text)?.[1]);
      const down = q.prompt.text.includes('is negative');
      dirs.add(down);
      shows(answerText(q), (down ? -1 : 1) * Math.sqrt(d), 2);
      shows(keyText(q), (down ? -1 : 1) * d, 2);
    }
    expect(dirs).toEqual(new Set([true, false]));
  });
});
