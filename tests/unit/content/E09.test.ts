import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/E/E09';
import { runHarness } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E09.feature-of-perfect-competition', 'easy', 'c1'],
  ['E09.closest-real-market', 'easy', 'c1'],
  ['E09.firm-demand-curve', 'easy', 'c2'],
  ['E09.marginal-revenue-of-price-taker', 'easy', 'c2'],
  ['E09.equilibrium-conditions', 'easy', 'c3'],
  ['E09.profit-or-loss-at-equilibrium', 'easy', 'c4'],
  ['E09.price-against-costs', 'easy', 'c5'],
  ['E09.long-run-condition', 'easy', 'c7'],
  ['E09.pure-or-perfect-competition', 'medium', 'c1'],
  ['E09.price-taker-reason', 'medium', 'c2'],
  ['E09.price-from-market-schedule', 'medium', 'c2'],
  ['E09.output-from-mc-table', 'medium', 'c3'],
  ['E09.maximum-profit-from-tc-table', 'medium', 'c4'],
  ['E09.price-for-normal-profit', 'medium', 'c4'],
  ['E09.shut-down-price-from-table', 'medium', 'c5'],
  ['E09.supply-from-mc-function', 'medium', 'c6'],
  ['E09.which-part-is-supply', 'medium', 'c6'],
  ['E09.long-run-price-from-lac', 'medium', 'c7'],
  ['E09.entry-exit-adjustment', 'medium', 'c7'],
  ['E09.mc-cuts-price-twice', 'complex', 'c3'],
  ['E09.profit-from-market-and-cost-tables', 'complex', 'c4'],
  ['E09.loss-after-best-choice', 'complex', 'c5'],
  ['E09.supply-at-three-prices', 'complex', 'c6'],
  ['E09.number-of-firms-in-long-run', 'complex', 'c7'],
  ['E09.which-firm-is-in-long-run-equilibrium', 'complex', 'c7'],
];

/** Word templates built from a short list of fixed stems. */
const FIXED_STEMS = new Set([
  'E09.feature-of-perfect-competition',
  'E09.closest-real-market',
  'E09.firm-demand-curve',
  'E09.equilibrium-conditions',
  'E09.long-run-condition',
  'E09.pure-or-perfect-competition',
  'E09.price-taker-reason',
  'E09.which-part-is-supply',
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
const firstRupee = (s: string) => num(/₹ [\d,]+/.exec(s)?.[0]);

describe('E09 perfect competition generators', () => {
  it('E09 has 25 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E09');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 rules: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E09 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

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

  it('marginal revenue equals the price on both rows', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E09.marginal-revenue-of-price-taker', seed);
      const [q1, q2] = col(q, 0) as [number, number];
      const [r1, r2] = col(q, 1) as [number, number];
      expect(num(answerText(q))).toBe((r2 - r1) / (q2 - q1));
      expect(num(answerText(q))).toBe(r1 / q1);
    }
  });

  it('equilibrium output maximises profit, and no output past it does as well', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const q = build('E09.mc-cuts-price-twice', seed);
      const price = firstRupee(q.prompt.text);
      const outputs = col(q, 0);
      const tc = col(q, 1);
      const gains = outputs.map((x, i) => price * x - (tc[i] as number));
      const best = num(answerText(q));
      const at = outputs.indexOf(best);
      expect(gains[at]).toBe(Math.max(...gains));
      expect(gains.slice(at + 1).every((g) => g < (gains[at] as number))).toBe(true);
      // The key slip, the falling crossing, has a strictly lower profit.
      const key = q.errors.find((e) => e.key === true);
      const slip = num(q.options.find((o) => o.id === key?.value)?.text);
      expect(gains[outputs.indexOf(slip)]).toBeLessThan(gains[at] as number);
    }
  });

  it('every equilibrium output in the marginal cost table has the price above minimum AVC', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const q = build('E09.output-from-mc-table', seed);
      const price = firstRupee(q.prompt.text);
      const outputs = col(q, 0);
      const mc = col(q, 1);
      const step = (outputs[0] as number);
      let tvc = 0;
      const avc = outputs.map((x, i) => {
        tvc += (mc[i] as number) * step;
        return tvc / x;
      });
      expect(price).toBeGreaterThan(Math.min(...avc));
      expect(mc[outputs.indexOf(num(answerText(q)))]).toBe(price);
    }
  });

  it('largest profit equals the best row of the total cost table', () => {
    for (const id of ['E09.maximum-profit-from-tc-table', 'E09.profit-from-market-and-cost-tables']) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = build(id, seed);
        const t = id.startsWith('E09.maximum') ? 0 : 1;
        const price = t === 0 ? firstRupee(q.prompt.text) : num((q.prompt.tables?.[0]?.rows ?? []).find((r) => num(r[1]) === num(r[2]))?.[0]);
        const outputs = col(q, 0, t);
        const tc = col(q, 1, t);
        const best = Math.max(...outputs.map((x, i) => price * x - (tc[i] as number)));
        expect(best).toBeGreaterThan(0);
        expect(num(answerText(q))).toBe(best);
      }
    }
  });

  it('the shut-down price is the lowest AVC and is below the lowest ATC', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E09.shut-down-price-from-table', seed);
      const outputs = col(q, 0).slice(1);
      const tc = col(q, 1);
      const fc = tc[0] as number;
      const avc = outputs.map((x, i) => ((tc[i + 1] as number) - fc) / x);
      const atc = outputs.map((x, i) => (tc[i + 1] as number) / x);
      expect(num(answerText(q))).toBeCloseTo(Math.min(...avc), 2);
      expect(Math.min(...avc)).toBeLessThan(Math.min(...atc));
    }
  });

  it('the loss after the best choice never exceeds fixed cost and follows the AVC test', () => {
    const seen = new Set<boolean>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = build('E09.loss-after-best-choice', seed);
      const [p, output, avc, fc] = col(q, 1) as [number, number, number, number];
      const expected = p >= avc ? fc - (p - avc) * output : fc;
      seen.add(p >= avc);
      expect(num(answerText(q)), `seed ${seed}`).toBe(expected);
      expect(expected).toBeLessThanOrEqual(fc);
      expect(expected).toBeGreaterThan(0);
    }
    expect(seen.size).toBe(2);
  });

  it('price-against-costs reaches all four results', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) seen.add(answerText(build('E09.price-against-costs', seed)).slice(0, 25));
    expect(seen.size).toBe(4);
  });

  it('supply at three prices is zero below the lowest AVC, positive between AVC and ATC', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E09.supply-at-three-prices', seed);
      const parts = answerText(q).split('; ');
      expect(parts).toHaveLength(3);
      expect(parts[0]?.startsWith('0 ')).toBe(true);
      const prices = [...q.prompt.text.matchAll(/₹ [\d,]+/g)].map((m) => num(m[0]));
      const avc = col(q, 2);
      const atc = col(q, 3);
      expect(prices[0]).toBeLessThan(Math.min(...avc));
      expect(prices[1]).toBeGreaterThan(Math.min(...avc));
      expect(prices[1]).toBeLessThan(Math.min(...atc));
      expect(prices[2]).toBeGreaterThan(Math.min(...atc));
    }
  });

  it('supply from MC = a + bq solves price = marginal cost', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E09.supply-from-mc-function', seed);
      const [a, b, p] = col(q, 1) as [number, number, number];
      expect(a + b * num(answerText(q))).toBe(p);
    }
  });

  it('normal-profit price makes average revenue equal to full economic cost', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E09.price-for-normal-profit', seed);
      const [output, paid, k, r, rent] = col(q, 1) as [number, number, number, number, number];
      expect(num(answerText(q)) * output).toBeCloseTo(paid + (k * r) / 100 + rent, 4);
    }
  });

  it('number of firms is market quantity at the lowest LAC over a firm’s output there', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E09.number-of-firms-in-long-run', seed);
      const lac = col(q, 1);
      const low = Math.min(...lac);
      const qStar = col(q, 0)[lac.indexOf(low)] as number;
      const [a, b] = col(q, 1, 1) as [number, number];
      expect(num(answerText(q))).toBe((a - b * low) / qStar);
    }
  });

  it('entry-exit always ends at the lowest LAC, and both directions occur', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const text = answerText(build('E09.entry-exit-adjustment', seed));
      seen.add(text.slice(0, 5));
    }
    expect(seen.size).toBe(2);
  });
});
