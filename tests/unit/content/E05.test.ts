import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E05';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E05.supply-is-offered-not-sold', 'easy', 'c1'],
  ['E05.determinant-of-supply', 'easy', 'c1'],
  ['E05.market-supply-from-firms', 'easy', 'c2'],
  ['E05.supply-function-value', 'easy', 'c2'],
  ['E05.movement-or-shift-of-supply', 'easy', 'c3'],
  ['E05.percent-method-supply-elasticity', 'easy', 'c4'],
  ['E05.degree-of-supply-elasticity', 'easy', 'c4'],
  ['E05.quantity-change-from-supply-elasticity', 'easy', 'c4'],
  ['E05.time-period-and-supply-elasticity', 'easy', 'c6'],
  ['E05.equilibrium-from-schedule', 'easy', 'c7'],
  ['E05.effect-of-a-shift-on-equilibrium', 'easy', 'c8'],
  ['E05.producer-surplus-of-a-seller', 'easy', 'c9'],
  ['E05.direction-of-a-determinant', 'medium', 'c1'],
  ['E05.law-of-supply-reason-and-exception', 'medium', 'c2'],
  ['E05.which-change-shifts-supply', 'medium', 'c3'],
  ['E05.arc-supply-elasticity', 'medium', 'c5'],
  ['E05.point-supply-elasticity-from-function', 'medium', 'c5'],
  ['E05.straight-line-supply-reading', 'medium', 'c5'],
  ['E05.what-decides-supply-elasticity', 'medium', 'c6'],
  ['E05.equilibrium-price-from-functions', 'medium', 'c7'],
  ['E05.equilibrium-quantity-from-functions', 'medium', 'c7'],
  ['E05.excess-demand-or-supply-at-a-price', 'medium', 'c7'],
  ['E05.new-equilibrium-from-schedule', 'medium', 'c8'],
  ['E05.surplus-from-a-list', 'medium', 'c9'],
  ['E05.supply-function-shift-or-movement', 'complex', 'c3'],
  ['E05.price-for-given-supply-elasticity', 'complex', 'c5'],
  ['E05.supply-elasticity-at-equilibrium', 'complex', 'c5'],
  ['E05.limited-capacity-supply-schedule', 'complex', 'c6'],
  ['E05.new-equilibrium-after-demand-shift', 'complex', 'c8'],
  ['E05.new-equilibrium-after-unit-tax', 'complex', 'c8'],
  ['E05.both-curves-shift', 'complex', 'c8'],
  ['E05.social-surplus-at-equilibrium', 'complex', 'c9'],
];

/** Templates whose options are words or labelled figures rather than a single figure. */
const TEXT_OPTIONS = new Set([
  'E05.determinant-of-supply',
  'E05.movement-or-shift-of-supply',
  'E05.degree-of-supply-elasticity',
  'E05.time-period-and-supply-elasticity',
  'E05.equilibrium-from-schedule',
  'E05.effect-of-a-shift-on-equilibrium',
  'E05.direction-of-a-determinant',
  'E05.law-of-supply-reason-and-exception',
  'E05.which-change-shifts-supply',
  'E05.straight-line-supply-reading',
  'E05.what-decides-supply-elasticity',
  'E05.excess-demand-or-supply-at-a-price',
  'E05.new-equilibrium-from-schedule',
  'E05.limited-capacity-supply-schedule',
  'E05.both-curves-shift',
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
/** First signed number in a string such as '−0.80', '₹ 1,20,000' or '12.50%'. */
const num = (s: string | undefined) => {
  const m = /([−-])?(\d[\d,]*(?:\.\d+)?)/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number((m[2] ?? '').replace(/,/g, ''));
  return m[1] ? -v : v;
};
const cells = (q: McqQuestion, row = 0) => (q.prompt.tables?.[0]?.rows[row] ?? []).map(num);
const amounts = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));

/** Shape of an option's figures: rupee prefix, decimals of every number, and the words after the last number. */
function shape(text: string): string {
  const nums = [...text.matchAll(/\d[\d,]*(?:\.(\d+))?/g)];
  const last = nums.at(-1);
  const suffix = last === undefined ? text : text.slice((last.index ?? 0) + last[0].length);
  return `${text.startsWith('₹') ? '₹' : ''}|${nums.map((m) => (m[1] ?? '').length).join(',')}|${suffix}`;
}

describe('E05 supply and equilibrium generators', () => {
  it('E05 has 32 templates as planned', () => {
    expect(templates).toHaveLength(32);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E05');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 rules: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E05 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every E05 option list has exactly 4 distinct options and the key mistake', () => {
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

  it('every figure option list shows its figures in one format', () => {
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(10);
    }
  });

  it('never points at a diagram, and states the method for every computed elasticity', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect([q.prompt.text, ...q.conventions].join(' '), where).not.toMatch(/diagram|figure shows|graph shows|shown in the figure/i);
      if (/percent-method|arc-supply|point-supply|price-for-given|at-equilibrium$|limited-capacity/.test(t.id) && !/social|shift/.test(t.id)) {
        expect(q.conventions.join(' '), where).toMatch(/percentage method|arc method|point method/);
      }
    });
  });

  // ------------------------------------------------------------ hand checks from the printed figures

  const fn = (t: string) => {
    const d = /Qd = ([\d,]+) − (\d+)P/.exec(t);
    const s = /Qs = (−)?([\d,]+) \+ (\d+)P/.exec(t);
    const n = (x: string | undefined) => Number((x ?? '').replace(/,/g, ''));
    return { a: n(d?.[1]), b: n(d?.[2]), i: (s?.[1] ? -1 : 1) * n(s?.[2]), s: n(s?.[3]) };
  };

  it('percentage-method elasticity agrees with a fresh calculation, with the new base as key slip', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E05.percent-method-supply-elasticity', seed);
      const [, p1, q1] = cells(q, 0) as [number, number, number];
      const [, p2, q2] = cells(q, 1) as [number, number, number];
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(((q2 - q1) / q1) / ((p2 - p1) / p1), 2);
      expect(q.errors.find((x) => x.key === true)?.mistake).toMatch(/new price and quantity as the base/);
    }
  });

  it('arc elasticity agrees with the sum formula, and the percentage method is the key slip', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E05.arc-supply-elasticity', seed);
      const [, p1, q1] = cells(q, 0) as [number, number, number];
      const [, p2, q2] = cells(q, 1) as [number, number, number];
      const arc = ((q2 - q1) / (q2 + q1)) * ((p2 + p1) / (p2 - p1));
      expect(Math.abs(num(answerText(q)) - arc), `seed ${seed}`).toBeLessThanOrEqual(0.005 + 1e-9);
      expect(q.errors.find((x) => x.key === true)?.mistake).toMatch(/^Used the percentage method/);
    }
  });

  it('point elasticity is above 1 for a negative intercept and below 1 for a positive one', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = build('E05.point-supply-elasticity-from-function', seed);
      const s = /Qs = (−)?([\d,]+) \+ (\d+)P/.exec(q.prompt.text);
      const e = num(answerText(q));
      if (s?.[1]) expect(e, `seed ${seed}`).toBeGreaterThan(1);
      else expect(e, `seed ${seed}`).toBeLessThan(1);
    }
  });

  it('the equilibrium price clears the printed market', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E05.equilibrium-price-from-functions', seed);
      const { a, b, i, s } = fn(q.prompt.text);
      const p = num(answerText(q));
      expect(a - b * p, `seed ${seed}`).toBe(i + s * p);
    }
  });

  it('the equilibrium quantity sits on both printed functions', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E05.equilibrium-quantity-from-functions', seed);
      const { a, b, i, s } = fn(q.prompt.text);
      const n = num(answerText(q));
      expect((a - n) / b, `seed ${seed}`).toBeCloseTo((n - i) / s, 9);
    }
  });

  it('after a tax the buyers’ price rises by less than the tax, and the sellers’ price falls', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E05.new-equilibrium-after-unit-tax', seed);
      const { a, b, i, s } = fn(q.prompt.text);
      const tax = amounts(q.prompt.text)[0] as number;
      const old = (a - i) / (b + s);
      const p = num(answerText(q));
      expect(p, `seed ${seed}`).toBeGreaterThan(old);
      expect(p - tax, `seed ${seed}`).toBeLessThan(old);
    }
  });

  it('social surplus equals the two triangles added', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E05.social-surplus-at-equilibrium', seed);
      const { a, b, i, s } = fn(q.prompt.text);
      const p = (a - i) / (b + s);
      const n = a - b * p;
      const cs = (n * (a / b - p)) / 2;
      const ps = (n * (p + i / s)) / 2;
      const want = /social surplus/.test(q.prompt.text) ? cs + ps : /What is the producer/.test(q.prompt.text) ? ps : cs;
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(want, 6);
    }
  });

  it('both-curves-shift gives the direction a linear market gives', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E05.both-curves-shift', seed);
      const m = /want ([\d,]+) .*? (more|less) at every price, and sellers now offer ([\d,]+) /.exec(q.prompt.text);
      const sign = m?.[2] === 'more' ? 1 : -1;
      const sd = sign * Number(m?.[1]?.replace(/,/g, ''));
      const ss = sign * Number(m?.[3]?.replace(/,/g, ''));
      // Any slopes will do: Qd = 5,000 − 4P + sd, Qs = −1,000 + 6P + ss.
      const p0 = 6000 / 10;
      const p1 = (6000 + sd - ss) / 10;
      const q0 = 5000 - 4 * p0;
      const q1 = 5000 + sd - 4 * p1;
      const text = answerText(q);
      if (p1 > p0) expect(text, `seed ${seed}`).toMatch(/^Price rises/);
      if (p1 < p0) expect(text, `seed ${seed}`).toMatch(/^Price falls/);
      if (p1 === p0) expect(text, `seed ${seed}`).toMatch(/^Price stays/);
      expect(text, `seed ${seed}`).toMatch(q1 > q0 ? /quantity rises$/ : /quantity falls$/);
    }
  });

  it('the capacity schedule always shows a falling elasticity', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E05.limited-capacity-supply-schedule', seed);
      const [p1, q1] = cells(q, 0) as [number, number];
      const [p2, q2] = cells(q, 1) as [number, number];
      const [p3, q3] = cells(q, 2) as [number, number];
      expect((q2 / q1 - 1) / (p2 / p1 - 1), `seed ${seed}`).toBeGreaterThan((q3 / q2 - 1) / (p3 / p2 - 1));
    }
  });

  // ------------------------------------------------------------ option spread over 300 seeds per template

  it('every wrong figure keeps the minimum gap from the answer and stays within ten times it', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * Math.abs(answer));
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          expect(Math.abs(v), `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * Math.abs(answer));
          expect(Math.abs(v), `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(Math.abs(answer) / 10);
        }
      }
    }
  });

  it('the correct figure does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => !TEXT_OPTIONS.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const answer = num(answerText(q));
        tally[values.filter((v) => v < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });
});
