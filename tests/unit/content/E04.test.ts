import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/E/E04';
import { ALLOCATIONS } from '@/generators/E/E04.shared';
import { runHarness } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E04.feature-of-wants', 'easy', 'c1'],
  ['E04.classify-want', 'easy', 'c1'],
  ['E04.marginal-from-total', 'easy', 'c2'],
  ['E04.total-from-marginal', 'easy', 'c2'],
  ['E04.law-of-diminishing-marginal-utility', 'easy', 'c3'],
  ['E04.equal-marginal-utility-per-rupee', 'easy', 'c4'],
  ['E04.surplus-on-one-purchase', 'easy', 'c5'],
  ['E04.units-bought-at-a-price', 'easy', 'c5'],
  ['E04.meaning-of-indifference-curve', 'easy', 'c6'],
  ['E04.property-of-indifference-curves', 'easy', 'c7'],
  ['E04.most-of-one-good', 'easy', 'c8'],
  ['E04.condition-for-equilibrium', 'easy', 'c9'],
  ['E04.meaning-of-utility', 'medium', 'c1'],
  ['E04.total-and-marginal-relation', 'medium', 'c2'],
  ['E04.assumption-of-the-law', 'medium', 'c3'],
  ['E04.rearrange-spending', 'medium', 'c4'],
  ['E04.surplus-from-a-worth-schedule', 'medium', 'c5'],
  ['E04.surplus-as-a-triangle', 'medium', 'c5'],
  ['E04.uses-and-limits-of-surplus', 'medium', 'c5'],
  ['E04.mrs-from-a-schedule', 'medium', 'c6'],
  ['E04.mrs-from-marginal-utilities', 'medium', 'c6'],
  ['E04.shape-from-a-schedule', 'medium', 'c7'],
  ['E04.bundle-on-the-budget-line', 'medium', 'c8'],
  ['E04.shift-of-the-budget-line', 'medium', 'c8'],
  ['E04.moving-towards-equilibrium', 'medium', 'c9'],
  ['E04.gap-in-the-schedule', 'complex', 'c2'],
  ['E04.schedule-that-shows-the-law', 'complex', 'c3'],
  ['E04.best-bundle-from-marginal-utilities', 'complex', 'c4'],
  ['E04.surplus-after-a-fall-in-price', 'complex', 'c5'],
  ['E04.next-combination-on-the-curve', 'complex', 'c6'],
  ['E04.why-curves-cannot-cross', 'complex', 'c7'],
  ['E04.budget-after-a-change', 'complex', 'c8'],
  ['E04.equilibrium-from-a-map', 'complex', 'c9'],
];

/** Word templates built from a short list of fixed stems. */
const FIXED_STEMS = new Set([
  'E04.feature-of-wants',
  'E04.classify-want',
  'E04.law-of-diminishing-marginal-utility',
  'E04.equal-marginal-utility-per-rupee',
  'E04.meaning-of-indifference-curve',
  'E04.property-of-indifference-curves',
  'E04.condition-for-equilibrium',
  'E04.meaning-of-utility',
  'E04.total-and-marginal-relation',
  'E04.assumption-of-the-law',
  'E04.uses-and-limits-of-surplus',
  'E04.shift-of-the-budget-line',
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
const num = (s: string | undefined) => Number(/\d[\d,]*(?:\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const col = (q: McqQuestion, c: number, t = 0) => (q.prompt.tables?.[t]?.rows ?? []).map((r) => num(r[c]));
const rupees = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const slip = (q: McqQuestion, mistake: RegExp) => {
  const e = q.errors.find((x) => mistake.test(x.mistake));
  return e === undefined ? undefined : q.options.find((o) => o.id === e.value)?.text;
};

describe('E04 consumer behaviour generators', () => {
  it('E04 has 33 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E04');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 rules: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E04 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 60_000);

  it('every option list has 4 distinct options and the key mistake', () => {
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
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        prompts.add(q.prompt.text + JSON.stringify(q.prompt.tables ?? []));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(FIXED_STEMS.has(t.id) ? 3 : 10);
    }
  });

  it('never points at a diagram', () => {
    each((t, q) => {
      expect(q.prompt.text, t.id).not.toMatch(/diagram|figure \d|graph|shown in the/i);
    });
  });

  it('no figure option carries a rounding: answers and slips are exact', () => {
    each((t, q) => {
      expect(q.conventions.join(' '), t.id).not.toMatch(/rounded/);
    });
  });

  it('marginal utility is the step between totals, and total utility is the sum', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.marginal-from-total', seed);
      const tu = col(q, 1);
      const n = num(/unit (\d)/.exec(q.prompt.text)?.[0]);
      expect(num(answerText(q))).toBe((tu[n - 1] as number) - (tu[n - 2] as number));
      const q2 = build('E04.total-from-marginal', seed);
      const n2 = num(/of (\d) units/.exec(q2.prompt.text)?.[0]);
      expect(num(answerText(q2))).toBe(sum(col(q2, 1).slice(0, n2)));
    }
  });

  it('the schedule gap is found from both sides', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.gap-in-the-schedule', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const tu3 = num(rows[1]?.[1]) + num(rows[2]?.[2]);
      const tu4 = num(rows[4]?.[1]) - num(rows[4]?.[2]);
      expect(num(answerText(q))).toBe(tu4 - tu3);
      expect(num(answerText(q))).toBeGreaterThan(num(rows[4]?.[2]));
    }
  });

  it('exactly one of the four columns shows diminishing marginal utility, and every total rises', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.schedule-that-shows-the-law', seed);
      const head = q.prompt.tables?.[0]?.head ?? [];
      const steps = [1, 2, 3, 4].map((c) => col(q, c).map((t, i, xs) => t - (i === 0 ? 0 : (xs[i - 1] as number))));
      for (const s of steps) expect(s.every((d) => d > 0)).toBe(true);
      const right = steps.flatMap((s, i) => (s.every((d, j) => j === 0 || d < (s[j - 1] as number)) ? [head[i + 1]] : []));
      expect(right).toEqual([answerText(q)]);
    }
  });

  it('every spending-shift question has the higher ratio on the lower marginal utility', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.rearrange-spending', seed);
      const [p0, p1] = col(q, 1) as [number, number];
      const [m0, m1] = col(q, 2) as [number, number];
      expect((m0 / p0 - m1 / p1) * (m0 - m1)).toBeLessThan(0);
    }
  });

  it('every allocation shape has a unique best bundle, on the income, at equal ratios', () => {
    for (const s of ALLOCATIONS) {
      const mx = [...s.rx];
      const my = s.ry.map((v) => v * s.k);
      const [a, b] = s.best;
      const [ea, eb] = s.equalMu;
      const income = a + s.k * b;
      expect(ea + s.k * eb).toBe(income);
      expect(mx[ea - 1]).toBe(my[eb - 1]);
      expect(s.rx[a - 1]).toBe(s.ry[b - 1]);
      expect(s.rx[a - 2]).toBe(s.ry[b - 2]);
      expect(s.rx[a]).toBe(s.ry[b]);
      const utilities: number[] = [];
      for (let i = 0; i <= 5; i++) {
        for (let j = 0; j <= 5; j++) if (i + s.k * j <= income) utilities.push(sum(mx.slice(0, i)) + sum(my.slice(0, j)));
      }
      const top = Math.max(...utilities);
      expect(utilities.filter((u) => u === top)).toHaveLength(1);
      expect(top).toBe(sum(mx.slice(0, a)) + sum(my.slice(0, b)));
    }
  });

  it('total surplus is worth less amount paid, and the unit worth the price adds nothing', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.surplus-from-a-worth-schedule', seed);
      const worth = col(q, 1);
      const [price] = rupees(q.prompt.text) as [number];
      const bought = worth.filter((w) => w >= price);
      expect(worth).toContain(price);
      expect(num(answerText(q))).toBe(sum(bought) - bought.length * price);
      expect(num(slip(q, /total worth/)) || sum(bought)).toBe(sum(bought));
    }
  });

  it('no price in the units question equals a row, so the choice of units is never tied', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.units-bought-at-a-price', seed);
      const worth = col(q, 1);
      const [price] = rupees(q.prompt.text) as [number];
      expect(worth).not.toContain(price);
      expect(num(answerText(q))).toBe(worth.filter((w) => w > price).length);
    }
  });

  it('a fall in price raises surplus by more than the gain on existing units', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.surplus-after-a-fall-in-price', seed);
      const worth = col(q, 1);
      const [p1, p2] = rupees(q.prompt.text) as [number, number];
      const at = (p: number) => sum(worth.map((w) => Math.max(0, w - p)));
      const rise = at(p2) - at(p1);
      expect(num(answerText(q))).toBe(rise);
      expect(rise).toBeGreaterThan((p1 - p2) * worth.filter((w) => w >= p1).length);
    }
  });

  it('the triangle is half of base times height', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.surplus-as-a-triangle', seed);
      const [top, price, units] = col(q, 1) as [number, number, number];
      expect(num(answerText(q))).toBe(((top - price) * units) / 2);
    }
  });

  it('MRS is Y given up per unit of X', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.mrs-from-a-schedule', seed);
      const xs = col(q, 1);
      const ys = col(q, 2);
      const i = 'ABCDE'.indexOf(/from ([A-E])/.exec(q.prompt.text)?.[1] ?? '');
      expect(Number(answerText(q))).toBeCloseTo(((ys[i] as number) - (ys[i + 1] as number)) / ((xs[i + 1] as number) - (xs[i] as number)), 9);
      // MRS falls down the schedule.
      const rates = xs.slice(1).map((x, j) => ((ys[j] as number) - (ys[j + 1] as number)) / (x - (xs[j] as number)));
      expect(rates.every((r, j) => j === 0 || r < (rates[j - 1] as number))).toBe(true);
    }
  });

  it('every branch of the schedule-shape question occurs', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) seen.add(answerText(build('E04.shape-from-a-schedule', seed)).slice(0, 12));
    expect(seen.size).toBe(3);
  });

  it('the map always has one affordable best row, with its rival out of reach', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const q = build('E04.equilibrium-from-a-map', seed);
      const [b, px, py] = rupees(q.prompt.text) as [number, number, number];
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => ({ name: r[0], x: num(r[1]), y: num(r[2]), curve: num(r[3]), cost: num(r[1]) * px + num(r[2]) * py }));
      const chosen = rows.find((r) => r.name === answerText(q));
      expect(chosen?.cost).toBe(b);
      expect(chosen?.curve).toBe(2);
      // Nothing affordable is on a higher curve, and a higher curve never holds less of both goods.
      for (const r of rows) {
        if (r.cost <= b) expect(r.curve).toBeLessThanOrEqual(2);
        for (const s of rows) if (s.curve > r.curve) expect(s.x <= r.x && s.y <= r.y, `${seed}`).toBe(false);
      }
    }
  });

  it('after a budget change the bundle costs exactly the new income', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.budget-after-a-change', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const n = num(/After the change, (\d+)/.exec(q.prompt.text)?.[1]);
      expect(n * num(rows[1]?.[2]) + num(answerText(q)) * num(rows[2]?.[2])).toBe(num(rows[0]?.[2]));
    }
  });

  it('both directions occur when moving towards equilibrium', () => {
    const seen = new Set<boolean>();
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E04.moving-towards-equilibrium', seed);
      const [px, py] = rupees(q.prompt.text) as [number, number];
      seen.add(num(/give up (\d+)/.exec(q.prompt.text)?.[1]) > px / py);
    }
    expect(seen.size).toBe(2);
  });
});
