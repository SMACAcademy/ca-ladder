import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q01';
import { gcd, lowest, ratio, ratiosIn, sameRatio, whole } from '@/generators/Q/Q01.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q01.ratio-different-units', 'easy', 'c1'],
  ['Q01.divide-in-ratio', 'easy', 'c1'],
  ['Q01.duplicate-triplicate', 'easy', 'c2'],
  ['Q01.compounded-ratio', 'easy', 'c3'],
  ['Q01.which-are-in-proportion', 'easy', 'c4'],
  ['Q01.fourth-proportional', 'easy', 'c5'],
  ['Q01.mean-proportional', 'easy', 'c5'],
  ['Q01.componendo-dividendo-value', 'easy', 'c6'],
  ['Q01.profit-by-capital', 'easy', 'c7'],
  ['Q01.mixture-cost-per-kg', 'easy', 'c8'],
  ['Q01.combine-ratios', 'medium', 'c1'],
  ['Q01.ratio-after-adding', 'medium', 'c1'],
  ['Q01.sub-duplicate-triplicate', 'medium', 'c2'],
  ['Q01.compound-of-powers', 'medium', 'c3'],
  ['Q01.continued-proportion-ratio', 'medium', 'c4'],
  ['Q01.subtract-to-make-proportion', 'medium', 'c4'],
  ['Q01.third-proportional', 'medium', 'c5'],
  ['Q01.componendo-dividendo-solve', 'medium', 'c6'],
  ['Q01.profit-capital-time', 'medium', 'c7'],
  ['Q01.capital-changed-midyear', 'medium', 'c7'],
  ['Q01.alligation-ratio', 'medium', 'c8'],
  ['Q01.draw-and-replace', 'medium', 'c8'],
  ['Q01.income-expenditure-savings', 'complex', 'c1'],
  ['Q01.add-to-reach-duplicate', 'complex', 'c2'],
  ['Q01.missing-ratio-in-compound', 'complex', 'c3'],
  ['Q01.continued-proportion-four', 'complex', 'c4'],
  ['Q01.mean-then-third-proportional', 'complex', 'c5'],
  ['Q01.componendo-dividendo-roots', 'complex', 'c6'],
  ['Q01.salary-then-capital-time', 'complex', 'c7'],
  ['Q01.late-partner-capital', 'complex', 'c7'],
  ['Q01.two-mixtures-combined', 'complex', 'c8'],
];

/** Templates whose options are ratios or sets of numbers rather than a single figure. */
const TEXT_OPTIONS = new Set([
  'Q01.ratio-different-units',
  'Q01.duplicate-triplicate',
  'Q01.compounded-ratio',
  'Q01.which-are-in-proportion',
  'Q01.componendo-dividendo-value',
  'Q01.combine-ratios',
  'Q01.sub-duplicate-triplicate',
  'Q01.compound-of-powers',
  'Q01.continued-proportion-ratio',
  'Q01.alligation-ratio',
  'Q01.missing-ratio-in-compound',
  'Q01.two-mixtures-combined',
]);

/** Templates whose options are ratios: every option is a ratio in lowest terms. */
const RATIO_OPTIONS = [...TEXT_OPTIONS].filter((id) => id !== 'Q01.which-are-in-proportion');

const PARTNERSHIP = PLAN.filter(([, , c]) => c === 'c7').map(([id]) => id);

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
/** First number in a string such as '₹ 1,20,000', '29.16 litres' or '108'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const nums = (s: string) => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));
const amounts = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));

/** Shape of an option's figures: rupee prefix, decimals of every number, and the words after the last number. */
function shape(text: string): string {
  const all = [...text.matchAll(/\d[\d,]*(?:\.(\d+))?/g)];
  const last = all.at(-1);
  const suffix = last === undefined ? text : text.slice((last.index ?? 0) + last[0].length);
  return `${text.startsWith('₹') ? '₹' : ''}|${all.map((m) => (m[1] ?? '').length).join(',')}|${suffix}`;
}

describe('Q01 ratio and proportion generators', () => {
  it('Q01 has 31 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(31);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q01');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('all Q01 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q01 option list has exactly 4 distinct options and the key mistake', () => {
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

  it('every figure option list shows its figures in one format', () => {
    each((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      const shapes = new Set(q.options.map((o) => shape(o.text)));
      expect([...shapes], `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toHaveLength(1);
    }, 100);
  });

  it('every ratio option is whole numbers a:b (or a:b:c) in lowest terms, and the conventions say so', () => {
    for (const id of RATIO_OPTIONS) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = build(id, seed);
        for (const o of q.options) {
          expect(o.text, `${id} seed ${seed}`).toMatch(/^\d+(:\d+)+$/);
          const terms = o.text.split(':').map(Number);
          expect(terms.reduce((h, x) => gcd(h, x), 0), `${id} seed ${seed}: ${o.text}`).toBe(1);
          expect(terms.every((x) => x > 0), `${id} seed ${seed}`).toBe(true);
        }
        expect(q.conventions.join(' '), id).toMatch(/lowest terms/);
      }
    }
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
      // The proportion test puts its numbers in the options, so its options vary instead of its prompt.
      const seen = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
        seen.add(t.id === 'Q01.which-are-in-proportion' ? q.options.map((o) => o.text).sort().join('|') : q.prompt.text);
      }
      expect(seen.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('partnership questions state the capital × time rule, and the rounding when options are rounded', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      if (PARTNERSHIP.includes(t.id)) expect(q.conventions.join(' '), where).toMatch(/capital × time/);
      if (!TEXT_OPTIONS.has(t.id) && !Number.isInteger(num(answerText(q)))) expect(q.conventions.join(' '), where).toMatch(/decimal place/);
      expect([q.prompt.text, ...q.conventions].join(' '), where).not.toMatch(/\bhe\b|\bshe\b|\bhis\b|\bher\b/i);
    });
  });

  // ------------------------------------------------------------ hand checks by the closed formulas

  it('divide-in-ratio and profit-by-capital give each person own term ÷ total terms', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q01.divide-in-ratio', seed);
      const total = amounts(q.prompt.text)[0] as number;
      const terms = ratiosIn(q.prompt.text)[0] as number[];
      const names = (/(?:between|among) (.+?) in the ratio/.exec(q.prompt.text)?.[1] ?? '').split(/, | and /);
      const who = /does (\S+) receive/.exec(q.prompt.text)?.[1] ?? '';
      const t = terms[names.indexOf(who)] as number;
      expect(num(answerText(q)), `seed ${seed}`).toBe((total * t) / terms.reduce((s, x) => s + x, 0));

      const p = build('Q01.profit-by-capital', seed);
      const rows = p.prompt.tables?.[0]?.rows ?? [];
      const caps = rows.map((r) => num(r[1]));
      const k = rows.findIndex((r) => p.prompt.text.includes(`What is ${r[0] ?? ''}’s share`));
      expect(num(answerText(p)), `seed ${seed}`).toBe(roundTo(((amounts(p.prompt.text)[0] as number) * (caps[k] as number)) / caps.reduce((s, x) => s + x, 0), 0));
    }
  });

  it('third, fourth and mean proportionals match b²/a, bc/a and √(ab)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const [a3, b3] = nums(build('Q01.third-proportional', seed).prompt.text) as [number, number];
      expect(num(answerText(build('Q01.third-proportional', seed)))).toBe((b3 * b3) / a3);
      const [a4, b4, c4] = nums(build('Q01.fourth-proportional', seed).prompt.text) as [number, number, number];
      expect(num(answerText(build('Q01.fourth-proportional', seed)))).toBe((b4 * c4) / a4);
      const [am, bm] = nums(build('Q01.mean-proportional', seed).prompt.text) as [number, number];
      expect(num(answerText(build('Q01.mean-proportional', seed)))).toBe(Math.sqrt(am * bm));
      const [p, qq, r] = nums(build('Q01.mean-then-third-proportional', seed).prompt.text) as [number, number, number];
      expect(num(answerText(build('Q01.mean-then-third-proportional', seed)))).toBe((r * r) / Math.sqrt(p * qq));
    }
  });

  it('componendo and dividendo answers match the closed forms', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q01.componendo-dividendo-solve', seed);
      const m = /\(x \+ (\d+)\) ÷ \(x − \d+\) = (\d+)\/(\d+)/.exec(q.prompt.text);
      const [A, p, qq] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      expect(num(answerText(q)), `seed ${seed}`).toBe((A * (p + qq)) / (p - qq));

      const s = build('Q01.componendo-dividendo-roots', seed);
      const k = Number(/√\(x \+ (\d+)\)/.exec(s.prompt.text)?.[1]);
      const f = /= (\d+)\/(\d+)\./.exec(s.prompt.text);
      const [P, Q] = [Number(f?.[1]), Number(f?.[2])];
      expect(num(answerText(s)), `seed ${seed}`).toBe((k * (P * P + Q * Q)) / (2 * P * Q));

      const v = build('Q01.componendo-dividendo-value', seed);
      const [a, b] = ratiosIn(v.prompt.text)[0] as [number, number];
      const plusFirst = v.prompt.text.includes('(a + b):(a − b)');
      expect(answerText(v), `seed ${seed}`).toBe(plusFirst ? ratio(a + b, a - b) : ratio(a - b, a + b));
    }
  });

  it('the number subtracted solves (P − x)(S − x) = (Q − x)(R − x) by the formula', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q01.subtract-to-make-proportion', seed);
      const [P, Q, R, S] = nums(q.prompt.text) as [number, number, number, number];
      expect(num(answerText(q)), `seed ${seed}`).toBe((P * S - Q * R) / (P + S - Q - R));
    }
  });

  it('ratio operations agree with term-by-term arithmetic', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const c = build('Q01.compounded-ratio', seed);
      const [[a, b], [cc, d]] = ratiosIn(c.prompt.text) as [[number, number], [number, number]];
      expect(answerText(c)).toBe(ratio(a * cc, b * d));

      const j = build('Q01.combine-ratios', seed);
      const [[x1, y1], [y2, z2]] = ratiosIn(j.prompt.text) as [[number, number], [number, number]];
      expect(answerText(j)).toBe(ratio(x1 * y2, y1 * y2, y1 * z2));

      const cp = build('Q01.continued-proportion-ratio', seed);
      const [[u, w]] = ratiosIn(cp.prompt.text) as [[number, number]];
      expect(answerText(cp)).toBe(ratio(u * u, w * w));

      const m = build('Q01.missing-ratio-in-compound', seed);
      const [[m1, m2], [m3, m4], [P, Q]] = ratiosIn(m.prompt.text) as [[number, number], [number, number], [number, number]];
      expect(answerText(m)).toBe(ratio(P * m2 * m4, Q * m1 * m3));

      const al = build('Q01.alligation-ratio', seed);
      const costs = [...al.prompt.text.matchAll(/₹ ([\d,]+) a kg/g)].map((x) => Number(x[1])).sort((p, q) => p - q) as [number, number, number];
      expect(answerText(al)).toBe(ratio(costs[2] - costs[1], costs[1] - costs[0]));
    }
  });

  it('draw-and-replace answers match V(1 − x/V)^n', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q01.draw-and-replace', seed);
      const [V, x] = nums(q.prompt.text) as [number, number];
      const n = /twice/.test(q.prompt.text) ? 2 : 3;
      const pure = V * (1 - x / V) ** n;
      const askPure = /How many litres of (.+?) are/.exec(q.prompt.text)?.[1] === /pure (.+?)\./.exec(q.prompt.text)?.[1];
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(askPure ? pure : V - pure, 6);
    }
  });

  it('partnership answers match capital × months worked out in closed form', () => {
    const months = (date: string) => {
      const order = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
      return 12 - order.findIndex((m) => date.includes(m));
    };
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q01.profit-capital-time', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const w = rows.map((r) => num(r[1]) * months(r[2] ?? ''));
      const k = rows.findIndex((r) => q.prompt.text.includes(`What is ${r[0] ?? ''}’s share`));
      const profit = amounts(q.prompt.text)[0] as number;
      expect(num(answerText(q)), `seed ${seed}`).toBe(roundTo((profit * (w[k] as number)) / w.reduce((s, x) => s + x, 0), 0));

      const late = build('Q01.late-partner-capital', seed);
      const C1 = amounts(late.prompt.text)[0] as number;
      const [pa, pb] = ratiosIn(late.prompt.text)[0] as [number, number];
      const t = months(/On (1 \S+ \d{4}),/.exec(late.prompt.text)?.[1] ?? '');
      expect(num(answerText(late)), `seed ${seed}`).toBe((12 * C1 * pb) / (pa * t));
    }
  });

  it('two mixtures: the answer is the litres of milk to the litres of water', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q01.two-mixtures-combined', seed);
      const [[a, b], [c, d]] = ratiosIn(q.prompt.text) as [[number, number], [number, number]];
      const m = /(\d+) litres from can A and (\d+) litres from can B/.exec(q.prompt.text);
      const [v1, v2] = [Number(m?.[1]), Number(m?.[2])];
      const milk = (v1 * a) / (a + b) + (v2 * c) / (c + d);
      expect(sameRatio(answerText(q).split(':').map(Number), [milk, v1 + v2 - milk]), `seed ${seed}`).toBe(true);
    }
  });

  it('the small helpers behave', () => {
    expect(lowest([12, 18, 30])).toEqual([2, 3, 5]);
    expect(ratio(240, 60)).toBe('4:1');
    expect(ratiosIn('Split 3:4 then 2:3:5, not 2.5 or 10.')).toEqual([[3, 4], [2, 3, 5]]);
    expect(sameRatio([6, 9], [2, 3])).toBe(true);
    expect(sameRatio([6, 9], [3, 2])).toBe(false);
    expect(whole(12 / 4)).toBe(3);
    expect(Number.isNaN(whole(10 / 4))).toBe(true);
  });

  // ------------------------------------------------------------ option spread over 300 seeds per template

  it('every wrong figure keeps the minimum gap from the answer and stays within ten times it', () => {
    const numeric = templates.filter((t) => !TEXT_OPTIONS.has(t.id));
    for (const t of numeric) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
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
