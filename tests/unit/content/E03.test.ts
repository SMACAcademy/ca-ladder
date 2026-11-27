import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E03';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E03.determinant-of-demand', 'easy', 'c1'],
  ['E03.demand-function-value', 'easy', 'c1'],
  ['E03.law-exception-identify', 'easy', 'c2'],
  ['E03.movement-or-shift', 'easy', 'c3'],
  ['E03.percent-method-elasticity', 'easy', 'c4'],
  ['E03.quantity-change-from-elasticity', 'easy', 'c4'],
  ['E03.degree-of-elasticity', 'easy', 'c4'],
  ['E03.total-outlay-verdict', 'easy', 'c6'],
  ['E03.income-elasticity', 'easy', 'c7'],
  ['E03.good-from-income-response', 'easy', 'c7'],
  ['E03.cross-elasticity', 'easy', 'c8'],
  ['E03.advertisement-elasticity', 'easy', 'c9'],
  ['E03.law-reasons', 'medium', 'c2'],
  ['E03.which-change-shifts-demand', 'medium', 'c3'],
  ['E03.price-for-sales-target', 'medium', 'c4'],
  ['E03.new-quantity-after-price-change', 'medium', 'c4'],
  ['E03.arc-elasticity', 'medium', 'c5'],
  ['E03.point-elasticity-from-function', 'medium', 'c5'],
  ['E03.arc-elasticity-from-function', 'medium', 'c5'],
  ['E03.geometric-point-elasticity', 'medium', 'c6'],
  ['E03.total-outlay-schedule', 'medium', 'c6'],
  ['E03.income-elasticity-and-class', 'medium', 'c7'],
  ['E03.cross-elasticity-and-relation', 'medium', 'c8'],
  ['E03.advertisement-new-sales', 'medium', 'c9'],
  ['E03.external-effect-on-demand', 'medium', 'c1'],
  ['E03.demand-function-shift-or-movement', 'complex', 'c1'],
  ['E03.income-substitution-effects', 'complex', 'c2'],
  ['E03.movement-and-shift-together', 'complex', 'c3'],
  ['E03.point-elasticity-from-two-observations', 'complex', 'c5'],
  ['E03.unit-elastic-price', 'complex', 'c6'],
  ['E03.price-for-given-elasticity', 'complex', 'c6'],
  ['E03.revenue-after-price-change', 'complex', 'c6'],
  ['E03.income-elasticity-new-quantity', 'complex', 'c7'],
  ['E03.price-and-income-together', 'complex', 'c7'],
  ['E03.cross-elasticity-new-quantity', 'complex', 'c8'],
  ['E03.advertisement-budget-needed', 'complex', 'c9'],
];

/** Templates whose options are words or labelled figures rather than a single figure. */
const TEXT_OPTIONS = new Set([
  'E03.determinant-of-demand',
  'E03.external-effect-on-demand',
  'E03.law-exception-identify',
  'E03.movement-or-shift',
  'E03.degree-of-elasticity',
  'E03.total-outlay-verdict',
  'E03.good-from-income-response',
  'E03.law-reasons',
  'E03.which-change-shifts-demand',
  'E03.total-outlay-schedule',
  'E03.income-elasticity-and-class',
  'E03.cross-elasticity-and-relation',
  'E03.income-substitution-effects',
  'E03.movement-and-shift-together',
]);

/** Templates whose answer is a price elasticity, reported as a positive number. */
const PRICE_ELASTICITY = new Set([
  'E03.percent-method-elasticity',
  'E03.arc-elasticity',
  'E03.point-elasticity-from-function',
  'E03.arc-elasticity-from-function',
  'E03.geometric-point-elasticity',
  'E03.point-elasticity-from-two-observations',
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

describe('E03 demand and elasticity generators', () => {
  it('E03 has 35 templates as planned', () => {
    expect(templates).toHaveLength(36);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E03');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 rules: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E03 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every E03 option list has exactly 4 distinct options and the key mistake', () => {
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

  it('never points at a diagram, and states the method and the sign for every price elasticity', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const said = [q.prompt.text, ...q.conventions].join(' ');
      expect(said, where).not.toMatch(/diagram|figure shows|graph shows|shown in the figure/i);
      if (PRICE_ELASTICITY.has(t.id)) {
        expect(q.conventions.join(' '), where).toMatch(/ignore the minus sign/);
        expect(q.conventions.join(' '), where).toMatch(/percentage method|arc \(mid-point\) method|geometric method|ΔQ ÷ ΔP|straight line/);
      }
      if (/income-elasticity$|cross-elasticity$|and-class|and-relation/.test(t.id)) expect(q.conventions.join(' '), where).toMatch(/sign is kept/);
    });
  });

  it('price elasticity answers are positive and income or cross elasticity answers keep their sign', () => {
    for (const id of PRICE_ELASTICITY) for (let seed = 1; seed <= 60; seed++) expect(num(answerText(build(id, seed))), id).toBeGreaterThan(0);
    for (const id of ['E03.income-elasticity', 'E03.cross-elasticity']) {
      const signs = new Set<number>();
      for (let seed = 1; seed <= 80; seed++) signs.add(Math.sign(num(answerText(build(id, seed)))));
      expect([...signs].sort(), id).toEqual([-1, 1]);
    }
  });

  it('negative income and cross elasticities show the dropped sign as the key slip', () => {
    for (const id of ['E03.income-elasticity', 'E03.cross-elasticity', 'E03.cross-elasticity-and-relation', 'E03.income-elasticity-and-class']) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = build(id, seed);
        if (num(answerText(q)) >= 0) continue;
        expect(q.errors.find((e) => e.key === true)?.mistake, `${id} seed ${seed}`).toBe('Dropped the minus sign.');
      }
    }
  });

  // ------------------------------------------------------------ hand checks from the printed figures

  it('percentage-method elasticity agrees with a fresh calculation', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E03.percent-method-elasticity', seed);
      const [, p1, q1] = cells(q, 0) as [number, number, number];
      const [, p2, q2] = cells(q, 1) as [number, number, number];
      const e = Math.abs(((q2 - q1) / q1) / ((p2 - p1) / p1));
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(e, 2);
      expect(q.errors.find((x) => x.key === true)?.mistake).toMatch(/new price and quantity as the base/);
    }
  });

  it('arc elasticity agrees with the mid-point formula, and the percentage method is the key slip', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E03.arc-elasticity', seed);
      const [, p1, q1] = cells(q, 0) as [number, number, number];
      const [, p2, q2] = cells(q, 1) as [number, number, number];
      const arc = Math.abs(((q2 - q1) / (q1 + q2)) / ((p2 - p1) / (p1 + p2)));
      expect(Math.abs(num(answerText(q)) - arc), `seed ${seed}`).toBeLessThanOrEqual(0.005 + 1e-9);
      expect(q.errors.find((x) => x.key === true)?.mistake).toMatch(/^Used the percentage method, dividing by the original values\.$/);
    }
  });

  it('point elasticity from Q = a − bP equals b × P ÷ Q', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E03.point-elasticity-from-function', seed);
      const m = /Q = ([\d,]+) − (\d+)P/.exec(q.prompt.text);
      const a = Number(m?.[1]?.replace(/,/g, ''));
      const b = Number(m?.[2]);
      const p = amounts(q.prompt.text)[0] as number;
      expect(Math.abs(num(answerText(q)) - (b * p) / (a - b * p)), `seed ${seed}`).toBeLessThanOrEqual(0.005 + 1e-9);
    }
  });

  it('the unit-elastic price is the mid-point of the line, and the k-elastic price gives elasticity k', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E03.unit-elastic-price', seed);
      const m = /Q = ([\d,]+) − ([\d.]+)P/.exec(q.prompt.text);
      const a = Number(m?.[1]?.replace(/,/g, ''));
      const b = Number(m?.[2]);
      expect(num(answerText(q)), `seed ${seed}`).toBe(a / (2 * b));
      const k = build('E03.price-for-given-elasticity', seed);
      const mk = /Q = ([\d,]+) − (\d+)P/.exec(k.prompt.text);
      const ak = Number(mk?.[1]?.replace(/,/g, ''));
      const bk = Number(mk?.[2]);
      const want = Number(/equal to (\d+\.\d+)\?/.exec(k.prompt.text)?.[1]);
      const p = num(answerText(k));
      expect((bk * p) / (ak - bk * p), `seed ${seed}`).toBeCloseTo(want, 9);
    }
  });

  it('total outlay verdicts follow the outlay rule', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E03.total-outlay-verdict', seed);
      const [, p1, q1] = cells(q, 0) as [number, number, number];
      const [, p2, q2] = cells(q, 1) as [number, number, number];
      // Total outlay rises exactly when the arc elasticity is above 1.
      const e = Math.abs(((q2 - q1) / (q1 + q2)) / ((p2 - p1) / (p1 + p2)));
      const text = answerText(q);
      expect(p1 * q1 === p2 * q2, `seed ${seed}`).toBe(Math.abs(e - 1) < 1e-9);
      if (e > 1 + 1e-9) expect(text, `seed ${seed}`).toMatch(/elastic\)$/);
      else if (e < 1 - 1e-9) expect(text, `seed ${seed}`).toMatch(/inelastic\)$/);
      else expect(text, `seed ${seed}`).toMatch(/unitary/);
    }
  });

  it('new quantities follow from the stated elasticity', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E03.new-quantity-after-price-change', seed);
      const q1 = Number(/sells ([\d,]+) /.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const [p1, p2] = amounts(q.prompt.text) as [number, number];
      const e = Number(/demand is (\d+\.\d+)\./.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(q1 * (1 - (e * (p2 - p1)) / p1), 6);
    }
  });

  it('the combined price and income change adds the two effects with their signs', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E03.price-and-income-together', seed);
      const t = q.prompt.text;
      const ep = num(/price elasticity of demand is ([−-]?\d+\.\d+)/.exec(t)?.[1]);
      const ey = num(/income elasticity of demand is ([−-]?\d+\.\d+)/.exec(t)?.[1]);
      const p = Number(/price of .+? (rises|falls) by (\d+)%/.exec(t)?.[2]) * (/price of .+? rises by/.test(t) ? 1 : -1);
      const y = Number(/incomes (rise|fall) by (\d+)%/.exec(t)?.[2]) * (/incomes rise/.test(t) ? 1 : -1);
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(-ep * p + ey * y, 6);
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
