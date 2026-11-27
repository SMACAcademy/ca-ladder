/**
 * Examiner probe for Q04. Every answer is recomputed from the printed question alone, with plain
 * arithmetic written here (no helper from the generators), for seeds 1000 to 1300 of every template.
 * Each test records which branch every seed took and fails if a branch never appears. Each wrong
 * option is recomputed from its named mistake wherever the mistake has a single formula.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q04';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);
const probed = new Set<string>();

function build(name: string, seed: number): McqQuestion {
  const id = `Q04.${name}`;
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const textOf = (q: McqQuestion, value: string) => q.options.find((o) => o.id === value)?.text ?? '';
/** Every shown slip as [mistake, option text]. */
const slips = (q: McqQuestion) => q.errors.map((e) => [e.mistake, textOf(q, e.value)] as const);
const money = (s: string) => Number(s.replace(/[^\d]/g, ''));
const n = (s: string | undefined) => Number((s ?? '').replace('−', '-'));
const rows = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => r.slice(1).map(Number));

type Op = '≤' | '<' | '≥' | '>';
const holds = (l: number, op: string, r: number) => (op === '≤' ? l <= r + 1e-9 : op === '<' ? l < r - 1e-9 : op === '≥' ? l >= r - 1e-9 : l > r + 1e-9);
interface L {
  a: number;
  b: number;
  c: number;
  op: string;
}
interface Pt {
  x: number;
  y: number;
}

function limits(text: string): L[] {
  const out: L[] = [];
  for (const m of text.matchAll(/(\d*)x \+ (\d*)y (≤|≥|=) (\d+)/g)) {
    out.push({ a: m[1] === '' ? 1 : Number(m[1]), b: m[2] === '' ? 1 : Number(m[2]), op: m[3] as string, c: Number(m[4]) });
  }
  return out;
}
const points = (text: string): Pt[] => [...text.matchAll(/\((\d+), (\d+)\)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
const inside = (ls: L[], p: Pt) => p.x >= -1e-9 && p.y >= -1e-9 && ls.every((l) => holds(l.a * p.x + l.b * p.y, l.op, l.c));

/** Corners of a region with x ≥ 0 and y ≥ 0: every crossing of two boundary lines that meets every limit. */
function corners(ls: L[]): Pt[] {
  const lines = [...ls, { a: 1, b: 0, c: 0, op: '≥' }, { a: 0, b: 1, c: 0, op: '≥' }];
  const found: Pt[] = [];
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const [p, q] = [lines[i] as L, lines[j] as L];
      const d = p.a * q.b - q.a * p.b;
      if (d === 0) continue;
      const c = { x: (p.c * q.b - q.c * p.b) / d, y: (p.a * q.c - q.a * p.c) / d };
      if (inside(ls, c) && !found.some((f) => Math.abs(f.x - c.x) < 1e-9 && Math.abs(f.y - c.y) < 1e-9)) found.push(c);
    }
  }
  return found;
}
const key = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).sort().join(' ');
const same = (a: Pt[], b: Pt[]) => key(a) === key(b);
const list = (ps: Pt[]) => ps.map((p) => `(${p.x}, ${p.y})`).join(', ');

function run(name: string, wanted: string[], check: (q: McqQuestion, seed: number) => string): void {
  const seen = new Set<string>();
  for (const seed of SEEDS) seen.add(check(build(name, seed), seed));
  expect([...seen].sort(), name).toEqual([...wanted].sort());
}

/** The sign and value of a printed 'x ≤ 7/2'. */
function solved(s: string): { op: Op; v: number } {
  const m = /^x (≤|<|≥|>) (−?\d+)(?:\/(\d+))?$/.exec(s);
  if (!m) throw new Error(s);
  return { op: m[1] as Op, v: n(m[2]) / (m[3] === undefined ? 1 : Number(m[3])) };
}
const flip = (op: string) => ({ '≤': '≥', '<': '>', '≥': '≤', '>': '<' })[op] as string;
const closeTo = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-9);

describe('Q04 probe: one variable', () => {
  it('read-number-line', () => {
    const ops = ['≤', '<', '≥', '>'];
    run('read-number-line', ops, (q, seed) => {
      const a = /(?:starts at|circle at) (−?\d+)/.exec(q.prompt.text)?.[1] as string;
      const hollow = q.prompt.text.includes('hollow');
      const right = q.prompt.text.includes('to the right');
      const op = right ? (hollow ? '>' : '≥') : hollow ? '<' : '≤';
      expect(answerOf(q), `seed ${seed}`).toBe(`x ${op} ${a}`);
      return op;
    });
  });

  it('count-whole-numbers', () => {
    run('count-whole-numbers', ['0', '1', '2'], (q, seed) => {
      const m = /satisfy (\d+) (≤|<) x (≤|<) (\d+)\?/.exec(q.prompt.text);
      const [lo, hi] = [Number(m?.[1]), Number(m?.[4])];
      let count = 0;
      for (let x = 0; x <= hi + 1; x++) if (holds(lo, m?.[2] as string, x) && holds(x, m?.[3] as string, hi)) count += 1;
      expect(answerOf(q), `seed ${seed}`).toBe(String(count));
      for (const [mistake, shown] of slips(q)) {
        const expected = /Counted both/.test(mistake) ? hi - lo + 1 : /Left out both/.test(mistake) ? hi - lo - 1 : /Subtracted/.test(mistake) ? hi - lo : hi;
        expect(Number(shown), `seed ${seed} ${mistake}`).toBe(expected);
      }
      return String([m?.[2], m?.[3]].filter((s) => s === '≤').length);
    });
  });

  it('common-of-two-limits', () => {
    run('common-of-two-limits', ['>,≤', '≥,<'], (q, seed) => {
      const parts = [...q.prompt.text.matchAll(/(\d)x ([+−]) (\d+) (≤|<|≥|>) (−?\d+)/g)].map((m) => {
        const a = Number(m[1]);
        const b = (m[2] === '−' ? -1 : 1) * Number(m[3]);
        return { op: m[4] as string, v: (n(m[5]) - b) / a };
      });
      const lower = parts.find((p) => p.op === '>' || p.op === '≥') as { op: string; v: number };
      const upper = parts.find((p) => p.op === '<' || p.op === '≤') as { op: string; v: number };
      const sg = (v: number) => (v < 0 ? `−${-v}` : String(v));
      const low = lower.op === '>' ? '<' : '≤';
      expect(answerOf(q), `seed ${seed}`).toBe(`${sg(lower.v)} ${low} x ${upper.op} ${sg(upper.v)}`);
      return `${lower.op},${upper.op}`;
    });
  });

  it('solve-two-step, with each slip exact', () => {
    run('solve-two-step', ['≤', '<', '≥', '>'], (q, seed) => {
      const m = /(\d)x ([+−]) (\d+) (≤|<|≥|>) (−?\d+)/.exec(q.prompt.text);
      const a = Number(m?.[1]);
      const b = (m?.[2] === '−' ? -1 : 1) * Number(m?.[3]);
      const c = n(m?.[5]);
      const op = m?.[4] as string;
      const ans = solved(answerOf(q));
      expect(ans.op, `seed ${seed}`).toBe(op);
      closeTo(ans.v, (c - b) / a);
      for (const [mistake, shown] of slips(q)) {
        const s = solved(shown);
        if (/Turned the sign/.test(mistake)) expect([s.op, s.v]).toEqual([flip(op), ans.v]);
        else if (/Moved the constant/.test(mistake)) (expect(s.op).toBe(op), closeTo(s.v, (c + b) / a));
        else if (/Divided the right-hand/.test(mistake)) (expect(s.op).toBe(op), closeTo(s.v, c / a - b));
        else expect(s.v).toBe(ans.v);
      }
      return op;
    });
  });

  it('divide-by-negative', () => {
    run('divide-by-negative', ['≤', '<', '≥', '>'], (q, seed) => {
      const m = /−(\d)x (≤|<|≥|>) (−?\d+)/.exec(q.prompt.text);
      const a = Number(m?.[1]);
      const c = n(m?.[3]);
      const ans = solved(answerOf(q));
      expect(ans.op, `seed ${seed}`).toBe(flip(m?.[2] as string));
      closeTo(ans.v, -c / a);
      return m?.[2] as string;
    });
  });

  it('double-inequality, with each slip exact', () => {
    run('double-inequality', ['≤,<', '<,≤'], (q, seed) => {
      const m = /Solve (−?\d+) (≤|<) (\d)x ([+−]) (\d+) (≤|<) (−?\d+)\./.exec(q.prompt.text);
      const [lo, hi] = [n(m?.[1]), n(m?.[7])];
      const a = Number(m?.[3]);
      const b = (m?.[4] === '−' ? -1 : 1) * Number(m?.[5]);
      const sg = (v: number) => (v < 0 ? `−${-v}` : String(v));
      expect(answerOf(q), `seed ${seed}`).toBe(`${sg((lo - b) / a)} ${m?.[2]} x ${m?.[6]} ${sg((hi - b) / a)}`);
      const read = (s: string) => {
        const p = /^(−?\d+)(?:\/(\d+))? (≤|<) x (≤|<) (−?\d+)(?:\/(\d+))?$/.exec(s);
        return [n(p?.[1]) / (p?.[2] ? Number(p[2]) : 1), n(p?.[5]) / (p?.[6] ? Number(p[6]) : 1)] as const;
      };
      for (const [mistake, shown] of slips(q)) {
        const [l, r] = read(shown);
        if (/Changed the middle/.test(mistake)) (closeTo(l, lo / a), closeTo(r, hi / a));
        if (/Added the constant/.test(mistake)) (closeTo(l, (lo + b) / a), closeTo(r, (hi + b) / a));
      }
      return `${m?.[2]},${m?.[6]}`;
    });
  });

  it('x-on-both-sides, with each slip exact', () => {
    run('x-on-both-sides', ['falls', 'rises'], (q, seed) => {
      const m = /Solve (\d)x ([+−]) (\d+) (≤|<|≥|>) (\d)x ([+−]) (\d+)\./.exec(q.prompt.text);
      const [a, c] = [Number(m?.[1]), Number(m?.[5])];
      const b = (m?.[2] === '−' ? -1 : 1) * Number(m?.[3]);
      const d = (m?.[6] === '−' ? -1 : 1) * Number(m?.[7]);
      const op = m?.[4] as string;
      const turned = a < c ? flip(op) : op;
      const ans = solved(answerOf(q));
      expect(ans.op, `seed ${seed}`).toBe(turned);
      closeTo(ans.v, (d - b) / (a - c));
      for (const [mistake, shown] of slips(q)) {
        const s = solved(shown);
        // (a + c)x op d − b: the divisor is positive, so the printed sign stays.
        if (/Added the x coefficients/.test(mistake)) (expect(s.op, `seed ${seed}`).toBe(op), closeTo(s.v, (d - b) / (a + c)));
        // (a − c)x op d + b: the sign turns only for a negative divisor.
        if (/Added the two constants/.test(mistake)) (expect(s.op, `seed ${seed}`).toBe(turned), closeTo(s.v, (d + b) / (a - c)));
      }
      return a < c ? 'falls' : 'rises';
    });
  });
});

describe('Q04 probe: two variables', () => {
  it('which-point-satisfies: one point only, and the key slip is the named one', () => {
    run('which-point-satisfies', ['strict', 'swapped'], (q, seed) => {
      const m = /(\d*)x \+ (\d*)y (≤|<|≥|>) (\d+)/.exec(q.prompt.text);
      const [a, b] = [m?.[1] === '' ? 1 : Number(m?.[1]), m?.[2] === '' ? 1 : Number(m?.[2])];
      const [op, c] = [m?.[3] as string, Number(m?.[4])];
      const value = (p: Pt) => a * p.x + b * p.y;
      const good = q.options.filter((o) => holds(value(points(o.text)[0] as Pt), op, c));
      expect(good.map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      const k = q.errors.find((e) => e.key === true);
      const p = points(textOf(q, k?.value ?? ''))[0] as Pt;
      if (op === '<' || op === '>') {
        expect(value(p), `seed ${seed}`).toBe(c);
        return 'strict';
      }
      expect(holds(value({ x: p.y, y: p.x }), op, c), `seed ${seed}`).toBe(true);
      return 'swapped';
    });
  });

  it('which-side-of-line', () => {
    run('which-side-of-line', ['≤', '<', '≥', '>'], (q, seed) => {
      const m = /(\d*)x \+ (\d*)y (≤|<|≥|>) (\d+)/.exec(q.prompt.text);
      const op = m?.[3] as string;
      const text = answerOf(q);
      expect(text.includes('holds the origin'), `seed ${seed}`).toBe(op === '≤' || op === '<');
      expect(text.includes('leaving the boundary line out'), `seed ${seed}`).toBe(op === '<' || op === '>');
      return op;
    });
  });

  it('boundary-axis-points', () => {
    run('boundary-axis-points', ['ok'], (q, seed) => {
      const m = /(\d*)x \+ (\d*)y (≤|<|≥|>) (\d+)/.exec(q.prompt.text);
      const [a, b] = [m?.[1] === '' ? 1 : Number(m?.[1]), m?.[2] === '' ? 1 : Number(m?.[2])];
      const c = Number(m?.[4]);
      expect(answerOf(q), `seed ${seed}`).toBe(`(${c / a}, 0) and (0, ${c / b})`);
      return 'ok';
    });
  });

  it('line-with-inequality', () => {
    run('line-with-inequality', ['≤', '≥'], (q, seed) => {
      const line = limits(q.prompt.text)[0] as L;
      const m = /x − y (≤|≥) (−?\d+)/.exec(q.prompt.text);
      const [op, d] = [m?.[1] as string, n(m?.[2])];
      const [X, Y] = [line.c / line.a, line.c / line.b];
      const [p, r] = points(answerOf(q)) as [Pt, Pt];
      for (let i = 0; i <= 400; i++) {
        const c = { x: (X * i) / 400, y: Y - (Y * i) / 400 };
        expect(holds(c.x - c.y, op, d), `seed ${seed}`).toBe(c.x >= Math.min(p.x, r.x) - 1e-9 && c.x <= Math.max(p.x, r.x) + 1e-9);
      }
      return op;
    });
  });

  it('system-for-region: exactly one offered pair gives the printed corners', () => {
    run('system-for-region', ['≤,≤', '≥,≥', '≤,≥', '≥,≤'], (q, seed) => {
      expect(q.prompt.text, `seed ${seed}`).not.toContain('bounded by');
      const shown = points(q.prompt.text);
      const hits = q.options.filter((o) => same(corners(limits(o.text)), shown));
      expect(hits.map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      return limits(answerOf(q)).map((l) => l.op).join(',');
    });
  });

  it('corner-where-lines-meet', () => {
    run('corner-where-lines-meet', ['ok'], (q, seed) => {
      const [p, r] = limits(q.prompt.text) as [L, L];
      const c = points(answerOf(q))[0] as Pt;
      expect(p.a * c.x + p.b * c.y, `seed ${seed}`).toBe(p.c);
      expect(r.a * c.x + r.b * c.y, `seed ${seed}`).toBe(r.c);
      return 'ok';
    });
  });

  it('list-corner-points: both the ≤ and the ≥ case', () => {
    run('list-corner-points', ['≤', '≥'], (q, seed) => {
      const ls = limits(q.prompt.text);
      const found = corners(ls);
      expect(same(found, points(answerOf(q))), `seed ${seed}`).toBe(true);
      const op = ls[0]?.op as string;
      expect(found.length, `seed ${seed}`).toBe(op === '≤' ? 4 : 3);
      for (const o of q.options.filter((x) => x.id !== q.answer)) expect(same(found, points(o.text)), `seed ${seed}`).toBe(false);
      return op;
    });
  });

  it('bounded-and-corners', () => {
    run('bounded-and-corners', ['≤,≤', '≥,≥', '≤,≥', '≥,≤'], (q, seed) => {
      const ls = limits(q.prompt.text);
      const far = inside(ls, { x: 1e6, y: 1e6 }) || inside(ls, { x: 1e6, y: 0 }) || inside(ls, { x: 0, y: 1e6 });
      expect(answerOf(q), `seed ${seed}`).toBe(`${far ? 'Unbounded' : 'Bounded'}, with ${corners(ls).length} corner points`);
      return ls.map((l) => l.op).join(',');
    });
  });

  it('corners-with-caps, and never the worked figures of the source pattern', () => {
    run('corners-with-caps', ['ok'], (q, seed) => {
      const m = /x ≤ (\d+), y ≤ (\d+) and x \+ y ≤ (\d+)/.exec(q.prompt.text);
      const [A, B, S] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      expect([Math.min(A, B), Math.max(A, B), S], `seed ${seed}`).not.toEqual([6, 7, 12]);
      expect(answerOf(q), `seed ${seed}`).toBe(list([{ x: 0, y: 0 }, { x: A, y: 0 }, { x: A, y: S - A }, { x: S - B, y: B }, { x: 0, y: B }]));
      return 'ok';
    });
  });

  it('redundant-limit: one limit only, and the key slip is the largest right-hand figure', () => {
    run('redundant-limit', ['ok'], (q, seed) => {
      const all = (q.prompt.tables?.[0]?.rows ?? []).flatMap((r) => limits(r[1] ?? ''));
      expect(all, `seed ${seed}`).toHaveLength(3);
      const full = corners(all);
      const free = all.filter((_, i) => same(corners(all.filter((__, j) => j !== i)), full));
      expect(free, `seed ${seed}`).toHaveLength(1);
      const f = free[0] as L;
      expect(answerOf(q).endsWith(`${f.a === 1 ? '' : f.a}x + ${f.b === 1 ? '' : f.b}y ≤ ${f.c}`), `seed ${seed}`).toBe(true);
      const k = textOf(q, q.errors.find((e) => e.key === true)?.value ?? '');
      expect(Number(/≤ (\d+)$/.exec(k)?.[1]), `seed ${seed}`).toBe(Math.max(...all.map((l) => l.c)));
      return 'ok';
    });
  });
});

describe('Q04 probe: words', () => {
  for (const [name, op] of [['express-at-most', '≤'], ['express-at-least', '≥']] as const) {
    it(name, () => {
      run(name, ['ok'], (q, seed) => {
        const [c, a, b] = [...q.prompt.text.matchAll(/\b(\d+)\b/g)].map((m) => Number(m[1]));
        expect(answerOf(q), `seed ${seed}`).toBe(`${a}x + ${b}y ${op} ${c}`);
        return 'ok';
      });
    });
  }

  it('express-ratio-rule', () => {
    run('express-ratio-rule', ['first-least', 'first-most', 'second-most'], (q, seed) => {
      const m = /employs x (.+?) and y (.+?)\. There (?:may|must) be (not more than|at least) (\d+) (.+?) for each/.exec(q.prompt.text);
      const [first, words, k, group] = [m?.[1], m?.[3], m?.[4], m?.[5]];
      const isFirst = group === first;
      const right = words === 'at least' ? `x ≥ ${k}y` : isFirst ? `x ≤ ${k}y` : `y ≤ ${k}x`;
      expect(answerOf(q), `seed ${seed}`).toBe(right);
      return words === 'at least' ? 'first-least' : isFirst ? 'first-most' : 'second-most';
    });
  });

  it('system-from-table', () => {
    run('system-from-table', ['≤', '≥'], (q, seed) => {
      const [r1, r2] = rows(q) as [number[], number[]];
      const op = q.prompt.tables?.[0]?.head.at(-1)?.includes('least') ? '≥' : '≤';
      const t = (r: number[]) => `${r[0] === 1 ? '' : r[0]}x + ${r[1] === 1 ? '' : r[1]}y ${op} ${r[2]}`;
      expect(answerOf(q), `seed ${seed}`).toBe(`${t(r1)} and ${t(r2)}`);
      return op;
    });
  });
});

const objective = (text: string) => {
  const m = /Z = (\d*)x \+ (\d*)y/.exec(text);
  return { p: m?.[1] === '' ? 1 : Number(m?.[1]), q: m?.[2] === '' ? 1 : Number(m?.[2]) };
};

describe('Q04 probe: best values', () => {
  it('value-at-corners, with a convex region', () => {
    run('value-at-corners', ['maximum', 'minimum'], (q, seed) => {
      const { p, q: r } = objective(q.prompt.text);
      const cs = rows(q).map(([x, y]) => ({ x: x as number, y: y as number }));
      const zs = cs.map((c) => p * c.x + r * c.y);
      const want = q.prompt.text.includes('maximum') ? 'maximum' : 'minimum';
      expect(Number(answerOf(q).replace(/,/g, '')), `seed ${seed}`).toBe(want === 'maximum' ? Math.max(...zs) : Math.min(...zs));
      for (let i = 0; i < cs.length; i++) {
        const [o, a, b] = [cs[i] as Pt, cs[(i + 1) % cs.length] as Pt, cs[(i + 2) % cs.length] as Pt];
        expect((a.x - o.x) * (b.y - a.y) - (a.y - o.y) * (b.x - a.x), `seed ${seed} corner ${i}`).toBeGreaterThan(0);
      }
      return want;
    });
  });

  it('maximise-on-region', () => {
    run('maximise-on-region', ['axis', 'crossing'], (q, seed) => {
      const { p, q: r } = objective(q.prompt.text);
      const cs = corners(limits(q.prompt.text));
      const zs = cs.map((c) => p * c.x + r * c.y);
      const best = Math.max(...zs);
      expect(Number(answerOf(q).replace(/,/g, '')), `seed ${seed}`).toBe(best);
      const at = cs[zs.indexOf(best)] as Pt;
      return at.x === 0 || at.y === 0 ? 'axis' : 'crossing';
    });
  });

  it('matrix-product-ec', () => {
    run('matrix-product-ec', ['ok'], (q, seed) => {
      const { p, q: r } = objective(q.prompt.text);
      expect(answerOf(q), `seed ${seed}`).toBe(rows(q).map(([x, y]) => p * (x as number) + r * (y as number)).join(', '));
      return 'ok';
    });
  });

  it('many-best-points: Z runs along the side, and the end points tie', () => {
    run('many-best-points', ['first', 'second'], (q, seed) => {
      const { p, q: r } = objective(q.prompt.text);
      const ls = limits(q.prompt.text);
      const cs = corners(ls);
      const zs = cs.map((c) => p * c.x + r * c.y);
      const best = Math.max(...zs);
      const top = cs.filter((_, i) => zs[i] === best);
      expect(top, `seed ${seed}`).toHaveLength(2);
      expect(answerOf(q).startsWith(`Maximum ${best}, at every point of the side from`), `seed ${seed}`).toBe(true);
      expect(same(points(answerOf(q)), top), `seed ${seed}`).toBe(true);
      const side = ls.findIndex((l) => l.a * r === l.b * p);
      expect(side, `seed ${seed}`).toBeGreaterThanOrEqual(0);
      return side === 0 ? 'first' : 'second';
    });
  });

  it('coefficient-for-tie: the side really is the best one', () => {
    run('coefficient-for-tie', ['ok'], (q, seed) => {
      const line = limits(q.prompt.text)[0] as L;
      const p = Number(/Z = (\d+)x/.exec(q.prompt.text)?.[1]);
      const k = (p * line.b) / line.a;
      expect(answerOf(q), `seed ${seed}`).toBe(String(k));
      const cs = points(q.prompt.text.split('One of its')[0] as string);
      const zs = cs.map((c) => p * c.x + k * c.y);
      expect(zs.filter((z) => z === Math.max(...zs)), `seed ${seed}`).toHaveLength(2);
      return 'ok';
    });
  });
});

describe('Q04 probe: whole problems', () => {
  it('spare-hours: the plan is a corner of two processes used in full', () => {
    run('spare-hours', ['0', '1', '2'], (q, seed) => {
      const m = /week at .+? is (\d+) .+ and (\d+) /.exec(q.prompt.text);
      const [u, v] = [Number(m?.[1]), Number(m?.[2])];
      const process = /How many (.+?) hours stay/.exec(q.prompt.text)?.[1];
      const table = q.prompt.tables?.[0]?.rows ?? [];
      const at = table.findIndex((r) => (r[0] ?? '').toLowerCase() === process);
      const left = rows(q).map(([a, b, c]) => (c as number) - (a as number) * u - (b as number) * v);
      expect(left.filter((x) => x === 0), `seed ${seed}`).toHaveLength(2);
      expect(left[at] as number, `seed ${seed}`).toBeGreaterThan(0);
      expect(answerOf(q), `seed ${seed}`).toBe(`${left[at]} hours`);
      const binding = rows(q).filter((_, i) => i !== at) as [number[], number[]];
      expect((binding[0][0] as number) * (binding[1][1] as number), `seed ${seed}`).not.toBe((binding[1][0] as number) * (binding[0][1] as number));
      return String(at);
    });
  });

  it('story-best-plan', () => {
    run('story-best-plan', ['ok'], (q, seed) => {
      const ms = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1] as string));
      const ls = rows(q).map(([a, b, c]): L => ({ a: a as number, b: b as number, c: c as number, op: '≤' }));
      const cs = corners(ls);
      const zs = cs.map((c) => (ms[0] as number) * c.x + (ms[1] as number) * c.y);
      const best = cs[zs.indexOf(Math.max(...zs))] as Pt;
      expect(zs.filter((z) => z === Math.max(...zs)), `seed ${seed}`).toHaveLength(1);
      expect(/^\D+: (\d+); \D+: (\d+)$/.exec(answerOf(q))?.slice(1).map(Number), `seed ${seed}`).toEqual([best.x, best.y]);
      return 'ok';
    });
  });

  it('three-limits-profit, with the key slip a region missing one limit', () => {
    run('three-limits-profit', ['ok'], (q, seed) => {
      const ms = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1] as string));
      const ls = rows(q).map(([a, b, c]): L => ({ a: a as number, b: b as number, c: c as number, op: '≤' }));
      const Z = (c: Pt) => (ms[0] as number) * c.x + (ms[1] as number) * c.y;
      const best = Math.max(...corners(ls).map(Z));
      expect(money(answerOf(q)), `seed ${seed}`).toBe(best);
      const lifted = ls.map((_, i) => Math.max(...corners(ls.filter((__, j) => j !== i)).map(Z)));
      expect(lifted, `seed ${seed}`).toContain(money(textOf(q, q.errors.find((e) => e.key === true)?.value ?? '')));
      return 'ok';
    });
  });

  it('story-least-cost: the region is unbounded and the convention says so', () => {
    run('story-least-cost', ['ok'], (q, seed) => {
      const ms = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1] as string));
      const ls = rows(q).map(([a, b, c]): L => ({ a: a as number, b: b as number, c: c as number, op: '≥' }));
      const cs = corners(ls);
      expect(cs, `seed ${seed}`).toHaveLength(3);
      expect(money(answerOf(q)), `seed ${seed}`).toBe(Math.min(...cs.map((c) => (ms[0] as number) * c.x + (ms[1] as number) * c.y)));
      expect(q.conventions.join(' '), `seed ${seed}`).toContain('unbounded');
      return 'ok';
    });
  });

  it('plan-with-rule', () => {
    run('plan-with-rule', ['ok'], (q, seed) => {
      const ms = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1] as string));
      const m = /takes (\d+) hours and each of the .+ takes (\d+) hours, and (\d+) hours are available.+not more than (\d+) of/.exec(q.prompt.text);
      const [a, b, h, k] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3]), Number(m?.[4])];
      const x = h / (a + b * k);
      const cs: Pt[] = [{ x: 0, y: 0 }, { x: h / a, y: 0 }, { x, y: k * x }];
      expect(money(answerOf(q)), `seed ${seed}`).toBe(Math.max(...cs.map((c) => (ms[0] as number) * c.x + (ms[1] as number) * c.y)));
      return 'ok';
    });
  });
});

describe('Q04 probe: coverage', () => {
  it('every template is probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
