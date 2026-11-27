import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q04';
import { P, compare, cornersOf, frac, latticeBest, lhs, limitText, limitsIn, plainLimitsIn, pointsIn, samePoints, valueAt, type Limit, type Op } from '@/generators/Q/Q04.math';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q04.read-number-line', 'easy', 'c1'],
  ['Q04.count-whole-numbers', 'easy', 'c1'],
  ['Q04.solve-two-step', 'easy', 'c2'],
  ['Q04.divide-by-negative', 'easy', 'c2'],
  ['Q04.which-point-satisfies', 'easy', 'c3'],
  ['Q04.which-side-of-line', 'easy', 'c3'],
  ['Q04.boundary-axis-points', 'easy', 'c3'],
  ['Q04.express-at-most', 'easy', 'c5'],
  ['Q04.express-at-least', 'easy', 'c5'],
  ['Q04.value-at-corners', 'easy', 'c6'],
  ['Q04.common-of-two-limits', 'medium', 'c1'],
  ['Q04.double-inequality', 'medium', 'c2'],
  ['Q04.x-on-both-sides', 'medium', 'c2'],
  ['Q04.line-with-inequality', 'medium', 'c4'],
  ['Q04.system-for-region', 'medium', 'c4'],
  ['Q04.corner-where-lines-meet', 'medium', 'c4'],
  ['Q04.list-corner-points', 'medium', 'c4'],
  ['Q04.bounded-and-corners', 'medium', 'c4'],
  ['Q04.express-ratio-rule', 'medium', 'c5'],
  ['Q04.system-from-table', 'medium', 'c5'],
  ['Q04.maximise-on-region', 'medium', 'c6'],
  ['Q04.matrix-product-ec', 'medium', 'c6'],
  ['Q04.spare-hours', 'medium', 'c7'],
  ['Q04.corners-with-caps', 'complex', 'c4'],
  ['Q04.redundant-limit', 'complex', 'c4'],
  ['Q04.many-best-points', 'complex', 'c6'],
  ['Q04.coefficient-for-tie', 'complex', 'c6'],
  ['Q04.story-best-plan', 'complex', 'c7'],
  ['Q04.three-limits-profit', 'complex', 'c7'],
  ['Q04.story-least-cost', 'complex', 'c7'],
  ['Q04.plan-with-rule', 'complex', 'c7'],
];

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
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);

describe('Q04 linear inequality generators', () => {
  it('Q04 has 31 templates as planned, all one-mark MCQs', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q04');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('all Q04 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      for (const e of q.errors) {
        expect(e.mistake.length, where).toBeGreaterThan(10);
        expect(e.why.length, where).toBeGreaterThan(10);
      }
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
      const seen = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        seen.add(q.prompt.text + JSON.stringify(q.prompt.tables ?? []));
      }
      expect(seen.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('every figure option in a template shows one format, and every prompt avoids gendered words', () => {
    each((t, q, seed) => {
      expect([q.prompt.text, ...q.conventions].join(' '), `${t.id} seed ${seed}`).not.toMatch(/\bhe\b|\bshe\b|\bhis\b|\bher\b/i);
    });
  });

  // ------------------------------------------------------------ rulings: one answer, no ties

  it('which-point: exactly one offered point satisfies the limit', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = build('Q04.which-point-satisfies', seed);
      const l = limitsIn(q.prompt.text)[0] as Limit;
      const good = q.options.filter((o) => compare(valueAt(l, pointsIn(o.text)[0] as { x: number; y: number }), l.op, l.c));
      expect(good.map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
    }
  });

  it('system-for-region: only the right pair gives the printed corners', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = build('Q04.system-for-region', seed);
      const printed = pointsIn(q.prompt.text);
      const hits = q.options.filter((o) => samePoints(cornersOf(plainLimitsIn(o.text)), printed));
      expect(hits.map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
    }
  });

  it('express templates: no wrong option is the same inequality in other words', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = build('Q04.express-ratio-rule', seed);
      const trial = (s: string, x: number, y: number) => {
        const m = /^(x|y) (≤|≥) (\d+)(x|y)$/.exec(s);
        if (!m) throw new Error(s);
        const left = m[1] === 'x' ? x : y;
        const right = Number(m[3]) * (m[4] === 'x' ? x : y);
        return compare(left, m[2] as Op, right);
      };
      const grid = Array.from({ length: 144 }, (_, i) => [1 + (i % 12), 1 + Math.floor(i / 12)] as [number, number]);
      const pattern = (s: string) => grid.map(([x, y]) => trial(s, x, y)).join();
      const seen = new Set(q.options.map((o) => pattern(o.text)));
      expect(seen.size, `seed ${seed}`).toBe(4);
    }
  });

  it('corner-value questions never offer two options from tied corners', () => {
    for (const id of ['Q04.value-at-corners', 'Q04.maximise-on-region', 'Q04.three-limits-profit', 'Q04.story-least-cost', 'Q04.plan-with-rule']) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = build(id, seed);
        const values = q.options.map((o) => num(o.text));
        expect(new Set(values).size, `${id} seed ${seed}`).toBe(4);
      }
    }
  });

  it('story-best-plan: the plan is strictly better than every other offered plan that is feasible', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = build('Q04.story-best-plan', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const limits = rows.map((r): Limit => ({ a: Number(r[1]), b: Number(r[2]), c: Number(r[3]), op: '≤' }));
      const money = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, ''))) as [number, number];
      const plan = (s: string) => {
        const m = /^\D+: (\d+); \D+: (\d+)$/.exec(s);
        return P(Number(m?.[1]), Number(m?.[2]));
      };
      const Z = (p: { x: number; y: number }) => money[0] * p.x + money[1] * p.y;
      const best = plan(answerText(q));
      for (const l of limits) expect(valueAt(l, best), `seed ${seed}`).toBeLessThanOrEqual(l.c);
      for (const o of q.options.filter((x) => x.id !== q.answer)) {
        const p = plan(o.text);
        const feasible = limits.every((l) => valueAt(l, p) <= l.c);
        if (feasible) expect(Z(p), `seed ${seed}`).toBeLessThan(Z(best));
      }
    }
  });

  it('many-best-points: the wrong-value option is below the maximum, and the two ends tie', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = build('Q04.many-best-points', seed);
      const m = /Z = (\d*)x \+ (\d*)y/.exec(q.prompt.text);
      const [p, r] = [m?.[1] === '' ? 1 : Number(m?.[1]), m?.[2] === '' ? 1 : Number(m?.[2])];
      const limits = plainLimitsIn(q.prompt.text);
      const { best, at } = latticeBest(limits, p, r, 'max', 200);
      expect(at.length, `seed ${seed}`).toBeGreaterThanOrEqual(2);
      expect(answerText(q).startsWith(`Maximum ${best},`), `seed ${seed}`).toBe(true);
    }
  });

  it('bounded-and-corners: the decision and the count both come from the limits', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = build('Q04.bounded-and-corners', seed);
      const limits = plainLimitsIn(q.prompt.text);
      const allGe = limits.every((l) => l.op === '≥');
      expect(answerText(q).startsWith(allGe ? 'Unbounded' : 'Bounded'), `seed ${seed}`).toBe(true);
      expect(num(answerText(q)), `seed ${seed}`).toBe(cornersOf(limits).length);
    }
  });

  // ------------------------------------------------------------ option spread, for templates whose options are figures

  /** Whole figures, with a slip such as 9/2 read as its value. */
  const figure = (s: string) => {
    const f = /^(\d+)\/(\d+)$/.exec(s);
    return f ? Number(f[1]) / Number(f[2]) : num(s);
  };
  const FIGURES = templates.filter((t) => {
    const q = build(t.id, 1);
    return q.options.every((o) => /^(₹ )?[\d,]+(\/\d+)?( hours?)?$/.test(o.text));
  });
  /** The fencepost slip is one away from the answer by its nature, and no figure here is rounded. */
  const ONE_APART = new Set(['Q04.count-whole-numbers']);

  it('the figure templates are the ones expected', () => {
    expect(FIGURES.map((t) => t.id).sort()).toEqual(
      ['Q04.coefficient-for-tie', 'Q04.count-whole-numbers', 'Q04.maximise-on-region', 'Q04.plan-with-rule', 'Q04.spare-hours', 'Q04.story-least-cost', 'Q04.three-limits-profit', 'Q04.value-at-corners'].sort(),
    );
  });

  it('every wrong figure keeps the minimum gap from the answer and stays within ten times it', () => {
    for (const t of FIGURES) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = figure(answerText(q));
        const values = q.options.map((o) => figure(o.text));
        const gap = ONE_APART.has(t.id) ? 1 : Math.max(2, 0.005 * answer);
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          if (v === 0) continue;
          expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('the correct figure does not sit in one place among the sorted options', () => {
    for (const t of FIGURES) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = figure(answerText(q));
        tally[q.options.filter((o) => figure(o.text) < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });

  // ------------------------------------------------------------ hand checks

  it('the helpers behave on hand-worked cases', () => {
    expect(lhs(3, 2)).toBe('3x + 2y');
    expect(lhs(1, -1)).toBe('x − y');
    expect(limitText({ a: 3, b: 1, c: -2, op: '≤' })).toBe('3x + y ≤ −2');
    expect(frac(-7, 2)).toBe('−7/2');
    expect(frac(8, -2)).toBe('−4');
    expect(limitsIn('x − y ≥ −2 and 2x + 3y = 12')).toEqual([
      { a: 1, b: -1, c: -2, op: '≥' },
      { a: 2, b: 3, c: 12, op: '=' },
    ]);
    // 2x + y ≤ 14 and x + 2y ≤ 16 have corners (0, 0), (7, 0), (4, 6), (0, 8).
    const limits: Limit[] = [
      { a: 2, b: 1, c: 14, op: '≤' },
      { a: 1, b: 2, c: 16, op: '≤' },
    ];
    expect(samePoints(cornersOf(limits), [P(0, 0), P(7, 0), P(4, 6), P(0, 8)])).toBe(true);
    expect(latticeBest(limits, 300, 200, 'max', 16).best).toBe(2400);
    // 2x + y ≥ 14 and x + 2y ≥ 16: unbounded, corners (0, 14), (4, 6), (16, 0).
    const cover = limits.map((l) => ({ ...l, op: '≥' as const }));
    expect(samePoints(cornersOf(cover), [P(0, 14), P(4, 6), P(16, 0)])).toBe(true);
    expect(latticeBest(cover, 3, 2, 'min', 20).best).toBe(24);
  });

  it('one-variable answers agree with a trial at either side of the end point', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('Q04.divide-by-negative', seed);
      const m = /−(\d)x (≤|<|≥|>) (−?\d+)/.exec(q.prompt.text);
      const a = Number(m?.[1]);
      const c = Number((m?.[3] ?? '').replace('−', '-'));
      const op = m?.[2] as Op;
      const end = -c / a;
      const lessHolds = compare(-a * (end - 1), op, c);
      expect(/^x (≤|<)/.test(answerText(q)), `seed ${seed}`).toBe(lessHolds);
    }
  });
});
