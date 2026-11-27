/**
 * Examiner probe for Q03. Every answer is recomputed from the printed question alone, with plain
 * arithmetic written here (nothing from the Q03 helpers), for seeds 1000 to 1300 of every template.
 * Each test also records the branch a seed took and fails if a branch never appears. The last tests
 * pin the examiner's corrections: exact slips, market options in range and exact, no figures taken
 * from well-known worked examples, and no hyphen standing in for a minus sign.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q03';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(`Q03.${id}`);
  const t = templates.find((x) => x.id === `Q03.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

/** Every signed number (fractions as one number) in a text. */
function nums(s: string): number[] {
  return [...s.matchAll(/([−-]?)(\d[\d,]*(?:\.\d+)?)(?:\/(\d+))?/g)].map((m) => {
    const v = Number((m[2] ?? '').replace(/,/g, '')) / (m[3] === undefined ? 1 : Number(m[3]));
    return m[1] === '' ? v : -v;
  });
}
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const wrongs = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
const close = (a: number, b: number) => Math.abs(a - b) < 1e-7;
const sameSet = (a: number[], b: number[]) => {
  const [p, r] = [[...a].sort((m, n) => m - n), [...b].sort((m, n) => m - n)];
  return p.length === r.length && p.every((v, i) => close(v, r[i] as number));
};

/** Terms of an expression such as '3x² − 8x + 4' or '2x − y + z', as a map from letter part to coefficient. */
function terms(expr: string): Record<string, number> {
  const out: Record<string, number> = {};
  const s = expr.replace(/\s+/g, '');
  for (const m of s.matchAll(/([+−-]?)(\d*)([xyzk]?[²³]?)/g)) {
    if (m[0] === '') continue;
    const size = m[2] === '' ? 1 : Number(m[2]);
    const name = m[3] ?? '';
    out[name] = (out[name] ?? 0) + (m[1] === '−' || m[1] === '-' ? -size : size);
  }
  return out;
}
/** [a, b, c] of 'ax² + bx + c = 0' printed anywhere in a text. */
function quad(text: string): [number, number, number] {
  const m = /(\d*x² [^=]*?)= 0/.exec(text);
  if (!m) throw new Error(`no quadratic in ${text}`);
  const t = terms(m[1] ?? '');
  return [t['x²'] ?? 0, t['x'] ?? 0, t[''] ?? 0];
}
const cubic = (text: string) => {
  const m = /(x³ [^=]*?)= 0/.exec(text);
  if (!m) throw new Error(`no cubic in ${text}`);
  const t = terms(m[1] ?? '');
  return (x: number) => x ** 3 + (t['x²'] ?? 0) * x * x + (t['x'] ?? 0) * x + (t[''] ?? 0);
};
const rootsOf = (a: number, b: number, c: number) => {
  const r = Math.sqrt(b * b - 4 * a * c);
  return [(-b - r) / (2 * a), (-b + r) / (2 * a)];
};
const solve2 = (a1: number, b1: number, c1: number, a2: number, b2: number, c2: number) => {
  const d = a1 * b2 - a2 * b1;
  return [(c1 * b2 - c2 * b1) / d, (a1 * c2 - a2 * c1) / d] as [number, number];
};
/** The linear equations 'ax + by = c' printed in a text. */
function rows(text: string): number[][] {
  return [...text.matchAll(/(−?\d*[xyz](?: [+−] \d*[xyz])*) = (−?\d+)/g)].map((m) => {
    const t = terms(m[1] ?? '');
    return [t['x'] ?? 0, t['y'] ?? 0, t['z'] ?? 0, nums(m[2] ?? '')[0] as number];
  });
}
const det3 = (m: number[][]) => {
  const [r0 = [], r1 = [], r2 = []] = m;
  const [a = 0, b = 0, c = 0] = r0;
  const [d = 0, e = 0, f = 0] = r1;
  const [g = 0, h = 0, i = 0] = r2;
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
};

const tally = () => {
  const seen = new Set<string>();
  return { add: (s: string) => seen.add(s), has: (...want: string[]) => want.forEach((w) => expect(seen.has(w), w).toBe(true)) };
};

// ---------------------------------------------------------------- simple equations

describe('Q03 probe: simple equations', () => {
  it('linear-solve', () => {
    for (const s of SEEDS) {
      const q = build('linear-solve', s);
      const m = /([−\dx +]+?) = ([−\dx +]+?)[.?]/.exec(q.prompt.text.replace(/^.*: /, ''));
      const [l, r] = [terms(m?.[1] ?? ''), terms(m?.[2] ?? '')];
      const x = ((r[''] ?? 0) - (l[''] ?? 0)) / ((l['x'] ?? 0) - (r['x'] ?? 0));
      expect(close(nums(answerText(q))[0] as number, x), `${s}`).toBe(true);
    }
  });

  it('identity-or-conditional: only the answer matches the opened left side', () => {
    for (const s of SEEDS) {
      const q = build('identity-or-conditional', s);
      const m = /(\d+)\(x \+ (\d+)\) \+ (\d*)x = (\d+)x \+ (\d+)/.exec(answerText(q));
      const [a, b, c, e, f] = [Number(m?.[1]), Number(m?.[2]), m?.[3] === '' ? 1 : Number(m?.[3]), Number(m?.[4]), Number(m?.[5])];
      expect([e, f], `${s}`).toEqual([a + c, a * b]);
    }
  });

  it('degree-after-simplifying, both branches', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('degree-after-simplifying', s);
      const cube = /x²\(x/.test(q.prompt.text);
      t.add(cube ? 'cubic form' : 'quadratic form');
      expect(answerText(q), `${s}`).toBe(cube ? 'Quadratic (degree 2)' : 'Linear (degree 1)');
    }
    t.has('cubic form', 'quadratic form');
  });

  it('fractions-in-equation', () => {
    for (const s of SEEDS) {
      const q = build('fractions-in-equation', s);
      const m = /\(x \+ (\d+)\)\/(\d+) − \(x − (\d+)\)\/(\d+) = (\d+)/.exec(q.prompt.text);
      const [a = 0, p = 0, b = 0, r = 0, c = 0] = (m ?? []).slice(1).map(Number);
      expect(close(nums(answerText(q))[0] as number, (c - a / p - b / r) / (1 / p - 1 / r)), `${s}`).toBe(true);
    }
  });

  it('part-of-number, both wordings, with the two dropped pairs gone', () => {
    const t = tally();
    const size: Record<string, number> = { half: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, tenth: 10 };
    for (const s of SEEDS) {
      const q = build('part-of-number', s);
      t.add(/gap/.test(q.prompt.text) ? 'gap' : 'more than');
      const [p = 0, r = 0] = [...q.prompt.text.matchAll(/one (\w+)/g)].map((m) => size[m[1] ?? ''] as number);
      expect([p, r].join()).not.toBe('4,6');
      expect([p, r].join()).not.toBe('2,5');
      const d = nums(q.prompt.text)[0] as number;
      expect(close(nums(answerText(q))[0] as number, d / (1 / p - 1 / r)), `${s}`).toBe(true);
    }
    t.has('gap', 'more than');
  });

  it('two-digit-number by trying every number; the units digit is the larger', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('two-digit-number', s);
      const k = /twice/.test(q.prompt.text) ? 2 : /three times/.test(q.prompt.text) ? 3 : 4;
      t.add(`k${k}`);
      t.add(/code/.test(q.prompt.text) ? 'code' : 'number');
      const d = nums(q.prompt.text.replace('two-digit', ''))[0] as number;
      const found: number[] = [];
      for (let v = 10; v < 100; v++) if (v % 10 === k * Math.floor(v / 10) && v + d === 10 * (v % 10) + Math.floor(v / 10)) found.push(v);
      expect(found, `${s}`).toEqual([nums(answerText(q))[0]]);
    }
    t.has('k2', 'k3', 'k4', 'code', 'number');
  });

  it('market-price: answer right; every option exact and between the two bracket prices', () => {
    for (const s of SEEDS) {
      const q = build('market-price', s);
      const m = /d = (\d+)\((\d+) − p\).*s = (\d+)\(p − (\d+)\)/.exec(q.prompt.text);
      const [a = 0, b = 0, c = 0, e = 0] = (m ?? []).slice(1).map(Number);
      expect(close(nums(answerText(q))[0] as number, (a * b + c * e) / (a + c)), `${s}`).toBe(true);
      const allowed = [(a * b - c * e) / (a + c), (a * b + c * e) / Math.abs(a - c), (b + e) / 2, (b * c + e * a) / (a + c)];
      for (const o of wrongs(q)) {
        const v = nums(o)[0] as number;
        expect(v > e && v < b, `${s}: ${o}`).toBe(true);
        expect(allowed.some((w) => close(w, v)), `${s}: ${o} is no named slip`).toBe(true);
      }
      expect(q.conventions.join(' '), `${s}`).not.toMatch(/rounded/);
    }
  });
});

// ---------------------------------------------------------------- simultaneous

describe('Q03 probe: simultaneous equations', () => {
  it('pairwise-sums', () => {
    for (const s of SEEDS) {
      const q = build('pairwise-sums', s);
      const [a = 0, b = 0, c = 0] = nums(q.prompt.text);
      expect(nums(answerText(q))[0], `${s}`).toBe((a + b + c) / 2);
    }
  });

  it('elimination-pair: both sign cases; added-or-subtracted slip exact and small', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('elimination-pair', s);
      const [r1 = [], r2 = []] = rows(q.prompt.text);
      const [a1 = 0, b1 = 0, , c1 = 0] = r1;
      const [a2 = 0, b2 = 0, , c2 = 0] = r2;
      t.add(b2 < 0 ? 'unlike' : 'like');
      const [x, y] = solve2(a1, b1, c1, a2, b2, c2);
      const [ax = NaN, ay = NaN] = nums(answerText(q));
      expect(close(ax, x) && close(ay, y), `${s}`).toBe(true);
      for (const e of q.errors) {
        if (!/^(Added|Subtracted) the equations/.test(e.mistake)) continue;
        t.add('slip shown');
        const text = q.options.find((o) => o.id === e.value)?.text ?? '';
        const [m, n] = [Math.abs(b2), b1];
        const top = b2 < 0 ? m * a1 - n * a2 : m * a1 + n * a2;
        const right = b2 < 0 ? m * c1 - n * c2 : m * c1 + n * c2;
        const [wx = NaN, wy = NaN] = nums(text);
        expect(close(wx, right / top) && close(a1 * wx + b1 * wy, c1), `${s}`).toBe(true);
        for (const d of text.matchAll(/\/(\d+)/g)) expect(Number(d[1]), `${s}`).toBeLessThanOrEqual(12);
      }
    }
    t.has('like', 'unlike', 'slip shown');
  });

  it('cross-multiplication: every denominator asked', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('cross-multiplication', s);
      const eqs = [...q.prompt.text.matchAll(/(\d*x [^=]*?) = 0/g)].map((m) => terms(m[1] ?? ''));
      const [e1 = {}, e2 = {}] = eqs;
      const [a1, b1, c1] = [e1['x'] ?? 0, e1['y'] ?? 0, e1[''] ?? 0];
      const [a2, b2, c2] = [e2['x'] ?? 0, e2['y'] ?? 0, e2[''] ?? 0];
      const which = /under (x|y|1)\?/.exec(q.prompt.text)?.[1] ?? '';
      t.add(which);
      const want = which === 'x' ? b1 * c2 - b2 * c1 : which === 'y' ? c1 * a2 - c2 * a1 : a1 * b2 - a2 * b1;
      expect(nums(answerText(q))[0], `${s}`).toBe(want);
    }
    t.has('x', 'y', '1');
  });

  it('reciprocal-pair', () => {
    for (const s of SEEDS) {
      const q = build('reciprocal-pair', s);
      const m = /(\d+)\/x \+ (\d+)\/y = (\d+) and (\d+)\/x − (\d+)\/y = (−?\d+)/.exec(q.prompt.text);
      const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = (m ?? []).slice(1).map((v) => nums(v)[0] as number);
      const [u, v] = solve2(a, b, c, d, -e, f);
      const [x = NaN, y = NaN] = nums(answerText(q));
      expect(close(x, 1 / u) && close(y, 1 / v), `${s}`).toBe(true);
    }
  });

  it('three-unknowns by Cramer', () => {
    for (const s of SEEDS) {
      const q = build('three-unknowns', s);
      const m = rows(q.prompt.text);
      expect(m, `${s}`).toHaveLength(3);
      const d = det3(m);
      expect(d, `${s}`).not.toBe(0);
      const swap = (col: number) => m.map((r) => r.slice(0, 3).map((v, i) => (i === col ? (r[3] as number) : v)));
      const [x = NaN, y = NaN, z = NaN] = nums(answerText(q));
      expect(close(x, det3(swap(0)) / d) && close(y, det3(swap(1)) / d) && close(z, det3(swap(2)) / d), `${s}`).toBe(true);
    }
  });

  it('reciprocal-three: answer right; the renamed slip is what it says; no ugly fractions', () => {
    for (const s of SEEDS) {
      const q = build('reciprocal-three', s);
      const [a = 0, b = 0, c = 0] = [...q.prompt.text.matchAll(/\) = (\d+)/g)].map((m) => Number(m[1]));
      const total = (1 / a + 1 / b + 1 / c) / 2;
      const [x = NaN, y = NaN, z = NaN] = nums(answerText(q));
      expect(close(1 / x, total - 1 / b) && close(1 / y, total - 1 / c) && close(1 / z, total - 1 / a), `${s}`).toBe(true);
      const e = q.errors.find((r) => /^Took the first equation/.test(r.mistake));
      if (e === undefined) throw new Error('no rotated slip');
      const [p = NaN, r = NaN, u = NaN] = nums(q.options.find((o) => o.id === e.value)?.text ?? '');
      expect(close(1 / p, total - 1 / a) && close(1 / r, total - 1 / b) && close(1 / u, total - 1 / c), `${s}`).toBe(true);
      for (const o of q.options) expect(o.text, `${s}`).not.toMatch(/(^|\D)([2-9]|\d\d+)\/\d/);
    }
  });

  it('ages-at-two-dates by trying every age', () => {
    for (const s of SEEDS) {
      const q = build('ages-at-two-dates', s);
      const [m = 0, p = 0, n = 0, r = 0] = nums(q.prompt.text);
      expect([m, p, n, r].join(), `${s}`).not.toBe('10,4,10,2');
      const found: number[] = [];
      for (let a = 1; a < 120; a++) for (let b = 1; b < 120; b++) if (a - m === p * (b - m) && a + n === r * (b + n) && b > m) found.push(a);
      expect(found, `${s}`).toEqual([nums(answerText(q))[0]]);
    }
  });

  it('fraction-two-conditions', () => {
    for (const s of SEEDS) {
      const q = build('fraction-two-conditions', s);
      const m = /If (\d+) is added.*and (\d+) is added.*becomes (\d+)\/(\d+)\. If (\d+) is taken.*and (\d+) from.*becomes (\d+)\/(\d+)\./.exec(q.prompt.text);
      const [a = 0, b = 0, p = 0, r = 0, e = 0, g = 0, t = 0, u = 0] = (m ?? []).slice(1).map(Number);
      const [x, y] = solve2(r, -p, p * b - r * a, u, -t, u * e - t * g);
      expect(nums(answerText(q).replace('/', ' / '))[0], `${s}`).toBe(x);
      expect(answerText(q), `${s}`).toBe(`${x}/${y}`);
    }
  });

  it('digits-reversed by trying every number', () => {
    for (const s of SEEDS) {
      const q = build('digits-reversed', s);
      const [sum = 0, gain = 0] = nums(q.prompt.text.replace('two-digit', ''));
      const found: number[] = [];
      for (let v = 10; v < 100; v++) if (Math.floor(v / 10) + v % 10 === sum && v + gain === 10 * (v % 10) + Math.floor(v / 10)) found.push(v);
      expect(found, `${s}`).toEqual([nums(answerText(q))[0]]);
    }
  });
});

// ---------------------------------------------------------------- quadratics

describe('Q03 probe: quadratics', () => {
  it('factor-roots: answer holds both roots; a wrong option holds at most one', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('factor-roots', s);
      const [a, b, c] = quad(q.prompt.text);
      const roots = rootsOf(a, b, c);
      expect(sameSet(nums(answerText(q)), roots), `${s}`).toBe(true);
      for (const o of wrongs(q)) {
        const hit = nums(o).filter((v) => roots.some((r) => close(r, v))).length;
        expect(hit, `${s}`).toBeLessThan(2);
        if (hit === 1) t.add('one true root in a wrong option');
      }
    }
    t.has('one true root in a wrong option');
  });

  it('share-falls by trying every group size', () => {
    for (const s of SEEDS) {
      const q = build('share-falls', s);
      const [total = 0, fall = 0] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
      const k = Number(/If (\d+) more/.exec(q.prompt.text)?.[1]);
      const found: number[] = [];
      for (let v = 1; v < 500; v++) if (close(total / v - total / (v + k), fall)) found.push(v);
      expect(found, `${s}`).toEqual([nums(answerText(q))[0]]);
    }
  });

  it('plot-from-area-and-fence', () => {
    for (const s of SEEDS) {
      const q = build('plot-from-area-and-fence', s);
      const [area = 0, fence = 0] = nums(q.prompt.text);
      let longer = 0;
      for (let v = 1; v < 200; v++) if (v * (fence / 2 - v) === area && v > longer) longer = v;
      expect(nums(answerText(q))[0], `${s}`).toBe(longer);
    }
  });

  it('exponential-substitution by trying powers, including a root of 0', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('exponential-substitution', s);
      const m = /4\^x − (\d+) × 2\^x \+ (\d+) = 0/.exec(q.prompt.text);
      const [b = 0, c = 0] = (m ?? []).slice(1).map(Number);
      const found: number[] = [];
      for (let x = -6; x <= 12; x++) if (close(4 ** x - b * 2 ** x + c, 0)) found.push(x);
      if (found.includes(0)) t.add('root zero');
      expect(sameSet(nums(answerText(q)), found), `${s}`).toBe(true);
      expect(q.conventions.join(' ')).toMatch(/raised to the power/);
      for (const o of q.options) expect(o.text).not.toMatch(/−0/);
    }
    t.has('root zero');
  });

  it('x-plus-reciprocal: both signs of the second value', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('x-plus-reciprocal', s);
      const m = /(\d+)\(x \+ 1\/x\)² − (\d+)\(x \+ 1\/x\) ([+−]) (\d+) = 0/.exec(q.prompt.text);
      const [n = 0, b = 0] = [Number(m?.[1]), Number(m?.[2])];
      const c = Number(m?.[4]) * (m?.[3] === '−' ? -1 : 1);
      t.add(m?.[3] ?? '');
      const real = rootsOf(n, -b, c).flatMap((p) => (p * p >= 4 ? rootsOf(1, -p, 1) : []));
      expect(sameSet(nums(answerText(q)), real), `${s}`).toBe(true);
      for (const o of wrongs(q)) expect(sameSet(nums(o), real), `${s}`).toBe(false);
    }
    t.has('+', '−');
  });

  it('square-root-substitution by trying every value, k of 1 included', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('square-root-substitution', s);
      const m = /x − (\d*)√x = (\d+)/.exec(q.prompt.text);
      const k = m?.[1] === '' ? 1 : Number(m?.[1]);
      if (m?.[1] === '') t.add('k1');
      const c = Number(m?.[2]);
      const found: number[] = [];
      for (let x = 1; x < 2000; x++) if (close(x - k * Math.sqrt(x), c)) found.push(x);
      expect(found, `${s}`).toEqual([nums(answerText(q))[0]]);
    }
    t.has('k1');
  });

  it('discriminant-value, nature-of-roots (all four classes), equal-roots-constant', () => {
    const t = tally();
    for (const s of SEEDS) {
      const d = build('discriminant-value', s);
      const [a, b, c] = quad(d.prompt.text);
      expect(nums(answerText(d))[0], `${s}`).toBe(b * b - 4 * a * c);

      const n = build('nature-of-roots', s);
      const [p, r, u] = quad(n.prompt.text);
      const disc = r * r - 4 * p * u;
      const root = Math.sqrt(disc);
      const want = disc < 0 ? 'Imaginary' : disc === 0 ? 'Real and equal' : Number.isInteger(root) ? 'Real, rational and unequal' : 'Real, irrational and unequal';
      t.add(want);
      expect(answerText(n), `${s}`).toBe(want);
      expect(n.options.map((o) => o.text).join()).not.toMatch(/^Real and unequal$/m);

      const e = build('equal-roots-constant', s);
      const m = /(\d*)x² ([+−]) (\d+)x \+ k = 0/.exec(e.prompt.text);
      const [ea, eb] = [m?.[1] === '' ? 1 : Number(m?.[1]), Number(m?.[3])];
      expect(nums(answerText(e))[0], `${s}`).toBe((eb * eb) / (4 * ea));
    }
    t.has('Imaginary', 'Real and equal', 'Real, rational and unequal', 'Real, irrational and unequal');
  });

  it('sum-product-of-roots (both), sum of squares, sum of cubes, from the numeric roots', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('sum-product-of-roots', s);
      const [a, b, c] = quad(q.prompt.text);
      const [p = 0, r = 0] = rootsOf(a, b, c);
      const sum = /sum/.test(q.prompt.text);
      t.add(sum ? 'sum' : 'product');
      expect(close(nums(answerText(q))[0] as number, sum ? p + r : p * r), `${s}`).toBe(true);

      const v = build('sum-of-squares-of-roots', s);
      const [p2 = 0, r2 = 0] = rootsOf(...quad(v.prompt.text));
      expect(close(nums(answerText(v))[0] as number, p2 ** 2 + r2 ** 2), `${s}`).toBe(true);

      const w = build('sum-of-cubes-of-roots', s);
      const [p3 = 0, r3 = 0] = rootsOf(...quad(w.prompt.text));
      expect(close(nums(answerText(w))[0] as number, p3 ** 3 + r3 ** 3), `${s}`).toBe(true);
      const [a3, b3, c3] = quad(w.prompt.text);
      const [ss, pp] = [-b3 / a3, c3 / a3];
      const named: Record<string, number> = {
        'Took α³ + β³ as (α + β)³.': ss ** 3,
        'Added 3αβ(α + β) instead of taking it away.': ss ** 3 + 3 * pp * ss,
        'Took away αβ(α + β) without the 3.': ss ** 3 - pp * ss,
        'Forgot to cube the sum.': ss - 3 * pp * ss,
      };
      for (const e of w.errors) expect(close(nums(w.options.find((o) => o.id === e.value)?.text ?? '')[0] as number, named[e.mistake] as number), `${s}: ${e.mistake}`).toBe(true);
    }
    t.has('sum', 'product');
  });

  it('form-from-roots and conjugate-root read the option back', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('form-from-roots', s);
      const [p = 0, r = 0] = nums(q.prompt.text);
      expect(quad(answerText(q)), `${s}`).toEqual([1, -(p + r), p * r]);

      const c = build('conjugate-root', s);
      const m = /root (\d+) ([+−]) √(\d+)/.exec(c.prompt.text);
      const [u, n] = [Number(m?.[1]), Number(m?.[3])];
      t.add(m?.[2] ?? '');
      expect(quad(answerText(c)), `${s}`).toEqual([1, -2 * u, u * u - n]);
    }
    t.has('+', '−');
  });

  it('reciprocal-or-opposite-roots, both branches', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('reciprocal-or-opposite-roots', s);
      const k = nums(answerText(q))[0] as number;
      if (/reciprocal/.test(q.prompt.text)) {
        t.add('reciprocal');
        const m = /(\d+)x² ([+−]) (\d+)x \+ k = 0/.exec(q.prompt.text);
        const [a, b] = [Number(m?.[1]), Number(m?.[3]) * (m?.[2] === '−' ? -1 : 1)];
        expect(b * b - 4 * a * k, `${s}`).toBeGreaterThan(0);
        expect(k, `${s}`).toBe(a);
      } else {
        t.add('opposite');
        const m = /\(k ([+−]) (\d+)\)x − (\d+) = 0/.exec(q.prompt.text);
        expect(k + (m?.[1] === '+' ? 1 : -1) * Number(m?.[2]), `${s}`).toBe(0);
      }
    }
    t.has('reciprocal', 'opposite');
  });

  it('new-equation-from-roots, both branches; the unsquared-product slip is exact', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('new-equation-from-roots', s);
      const [p = 0, r = 0] = rootsOf(...quad(q.prompt.text));
      const squares = /α² and β²/.test(q.prompt.text);
      t.add(squares ? 'squares' : 'reciprocals');
      const [u, v] = squares ? [p * p, r * r] : [1 / p, 1 / r];
      const [a, b, c] = quad(answerText(q));
      const f = (x: number) => a * x * x + b * x + c;
      expect(Math.abs(f(u)) < 1e-6 && Math.abs(f(v)) < 1e-6, `${s}`).toBe(true);
      const e = q.errors.find((x) => x.mistake === 'Did not square αβ.');
      if (e !== undefined) {
        t.add('unsquared');
        const [ea, eb, ec] = quad(q.options.find((o) => o.id === e.value)?.text ?? '');
        expect(close(-eb / ea, u + v) && close(ec / ea, p * r), `${s}`).toBe(true);
      }
    }
    t.has('squares', 'reciprocals', 'unsquared');
  });
});

// ---------------------------------------------------------------- cubics

describe('Q03 probe: cubics', () => {
  it('root-by-trial: one option is a root; the constant slip is the printed constant', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('root-by-trial', s);
      const f = cubic(q.prompt.text);
      for (const o of q.options) expect(close(f(nums(o.text)[0] as number), 0), `${s}: ${o.text}`).toBe(o.id === q.answer);
      const coef = terms(/(x³ [^=]*?)=/.exec(q.prompt.text)?.[1] ?? '');
      for (const e of q.errors) {
        const v = nums(q.options.find((o) => o.id === e.value)?.text ?? '')[0];
        if (/constant term/.test(e.mistake)) {
          t.add('constant');
          expect(v, `${s}`).toBe(coef['']);
        }
        if (/coefficient of x²/.test(e.mistake)) {
          t.add('coefficient');
          expect(v, `${s}`).toBe(coef['x²']);
        }
      }
    }
    t.has('constant', 'coefficient');
  });

  it('cubic-all-roots, both wordings; wrong options fail on at least one value', () => {
    const t = tally();
    for (const s of SEEDS) {
      const q = build('cubic-all-roots', s);
      t.add(/Given/.test(q.prompt.text) ? 'given' : 'solve');
      const f = cubic(q.prompt.text);
      const v = nums(answerText(q).replace('x = ', ''));
      expect(v, `${s}`).toHaveLength(3);
      expect(v.every((x) => close(f(x), 0)) && new Set(v).size === 3, `${s}`).toBe(true);
      for (const o of wrongs(q)) expect(nums(o).every((x) => close(f(x), 0)), `${s}: ${o}`).toBe(false);
    }
    t.has('given', 'solve');
  });

  it('cubic-missing-coefficient from the printed cubic', () => {
    for (const s of SEEDS) {
      const q = build('cubic-missing-coefficient', s);
      const r = nums(q.prompt.text)[0] as number;
      const t = terms(/x³ \+ kx² (.*?) = 0/.exec(q.prompt.text)?.[1] ?? '');
      const k = -(r ** 3 + (t['x'] ?? 0) * r + (t[''] ?? 0)) / (r * r);
      expect(close(nums(answerText(q))[0] as number, k), `${s}`).toBe(true);
    }
  });
});

// ---------------------------------------------------------------- all templates

describe('Q03 probe: rules across the topic', () => {
  it('no worked-example figures appear in any stem', () => {
    const out = [
      'x² − 5x + 6 = 0',
      'x² − 8x + 16 = 0',
      '3x² − 8x + 4 = 0',
      '5x² − 4x + 2 = 0',
      '2x² − 6x − 3 = 0',
      '2x² − 4x − 3 = 0',
      'x³ − 7x + 6 = 0',
      'x³ − 6x² + 11x − 6 = 0',
      '4^x − 12 × 2^x + 32 = 0',
      'x − √x = 12',
      '2 − √3',
      '5x² + 13x + k = 0',
      'xy/(x + y) = 20, yz/(y + z) = 40, zx/(z + x) = 24',
    ];
    for (const t of templates) {
      for (let s = 1; s <= 1500; s++) {
        const text = (buildQuestion(t, s).question as McqQuestion).prompt.text;
        for (const w of out) expect(text.includes(w), `${t.id} seed ${s}: ${w}`).toBe(false);
      }
    }
  }, 120_000);

  it('no hyphen stands for a minus in anything a learner sees, and no slip name is left over', () => {
    for (const t of templates) {
      for (let s = 1; s <= 150; s++) {
        const q = buildQuestion(t, s).question as McqQuestion;
        const text = visibleStrings(q).join(' \n ');
        expect(text, `${t.id} seed ${s}`).not.toMatch(/(^|[\s(=])-\d/);
        expect(text, `${t.id} seed ${s}`).not.toMatch(/undefined|NaN/);
        expect(text, `${t.id} seed ${s}`).not.toMatch(/Forgot to halve the sum|Added two numbers instead/);
      }
    }
  });

  it('every template was probed', () => {
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
