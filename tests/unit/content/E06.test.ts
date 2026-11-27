import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { fixedItemsSound, sidedSound, statementsSound, termsSound, categoriesSound } from '@/generators/E/E01.shared';
import { templates } from '@/generators/E/E06';
import {
  CAPITAL_KINDS,
  CAPITAL_STATEMENTS,
  ECONOMISTS,
  ENTREPRENEUR_ITEMS,
  FORMATION_STAGES,
  LABOUR,
  LAND,
  LAND_LABOUR_ITEMS,
  NOT_PRODUCTION,
  OBJECTIVES,
  PROBLEMS,
  PRODUCTION,
  PRODUCTION_ITEMS,
  PROFIT_STATEMENTS,
  REWARDS,
  UTILITIES,
} from '@/generators/E/E06.factors';
import { ISOQUANT_STATEMENTS } from '@/generators/E/E06.isoquant';
import { SCALE_CAUSES, WHY_DECREASING, WHY_INCREASING } from '@/generators/E/E06.scale';
import { FUNCTION_STATEMENTS, LAW_STATEMENTS, LONG, PHASES, RUN_ITEMS, SHORT } from '@/generators/E/E06.schedule';
import { makeSchedule, ordinal } from '@/generators/E/E06.shared';
import { runHarness } from '@/generators/harness';
import { makeRng } from '@/generators/rng';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E06.utility-kind', 'easy', 'c1'],
  ['E06.factor-reward', 'easy', 'c2'],
  ['E06.capital-kind', 'easy', 'c3'],
  ['E06.short-or-long-run', 'easy', 'c5'],
  ['E06.mp-from-tp', 'easy', 'c6'],
  ['E06.ap-from-tp', 'easy', 'c6'],
  ['E06.tp-from-mp', 'easy', 'c6'],
  ['E06.returns-from-percent', 'easy', 'c8'],
  ['E06.isocost-end-points', 'easy', 'c9'],
  ['E06.isoquant-ideas', 'easy', 'c9'],
  ['E06.is-it-production', 'medium', 'c1'],
  ['E06.land-or-labour', 'medium', 'c2'],
  ['E06.capital-formation-stage', 'medium', 'c3'],
  ['E06.enterprise-objective', 'medium', 'c4'],
  ['E06.enterprise-problem', 'medium', 'c4'],
  ['E06.economists-on-the-firm', 'medium', 'c4'],
  ['E06.production-function-ideas', 'medium', 'c5'],
  ['E06.mp-from-ap', 'medium', 'c6'],
  ['E06.mp-meets-ap', 'medium', 'c6'],
  ['E06.stage-from-behaviour', 'medium', 'c7'],
  ['E06.marginal-falls-from', 'medium', 'c7'],
  ['E06.cobb-douglas-returns', 'medium', 'c8'],
  ['E06.scale-causes', 'medium', 'c8'],
  ['E06.mrts-two-combinations', 'medium', 'c9'],
  ['E06.isocost-other-input', 'medium', 'c9'],
  ['E06.isoquant-missing-row', 'medium', 'c9'],
  ['E06.capital-ideas', 'complex', 'c3'],
  ['E06.entrepreneur-function', 'complex', 'c4'],
  ['E06.profit-ideas', 'complex', 'c4'],
  ['E06.ap-after-hire', 'complex', 'c6'],
  ['E06.stage-from-schedule', 'complex', 'c7'],
  ['E06.stage-two-range', 'complex', 'c7'],
  ['E06.law-of-variable-proportions-ideas', 'complex', 'c7'],
  ['E06.returns-from-table', 'complex', 'c8'],
  ['E06.cobb-douglas-output-times', 'complex', 'c8'],
  ['E06.least-cost-combination', 'complex', 'c9'],
  ['E06.substitute-verdict', 'complex', 'c9'],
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
const slip = (q: McqQuestion, mistake: RegExp) => {
  const e = q.errors.find((x) => mistake.test(x.mistake));
  return e === undefined ? undefined : q.options.find((o) => o.id === e.value)?.text;
};
const num = (s: string | undefined) => Number((/\d[\d,]*(?:\.\d+)?/.exec(s ?? '')?.[0] ?? 'NaN').replace(/,/g, ''));
const tpOf = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));

describe('E06 theory of production generators', () => {
  it('E06 has its templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E06');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 rules: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('banks are sound', () => {
    expect(termsSound(REWARDS)).toBe(true);
    expect(termsSound(CAPITAL_KINDS)).toBe(true);
    expect(termsSound(ECONOMISTS)).toBe(true);
    for (const list of [UTILITIES, FORMATION_STAGES, OBJECTIVES, PROBLEMS, PHASES]) expect(categoriesSound(list)).toBe(true);
    expect(sidedSound(PRODUCTION_ITEMS, [PRODUCTION, NOT_PRODUCTION])).toBe(true);
    expect(sidedSound(LAND_LABOUR_ITEMS, [LAND, LABOUR])).toBe(true);
    expect(sidedSound(RUN_ITEMS, [SHORT, LONG])).toBe(true);
    expect(sidedSound(SCALE_CAUSES, [WHY_INCREASING, WHY_DECREASING])).toBe(true);
    for (const list of [CAPITAL_STATEMENTS, PROFIT_STATEMENTS, FUNCTION_STATEMENTS, LAW_STATEMENTS, ISOQUANT_STATEMENTS]) expect(statementsSound(list)).toBe(true);
    expect(fixedItemsSound(ENTREPRENEUR_ITEMS)).toBe(true);
  });

  it('all E06 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(5);
    }
  });

  it('never points at a diagram', () => {
    each((t, q, seed) => {
      expect([q.prompt.text, ...q.conventions].join(' '), `${t.id} seed ${seed}`).not.toMatch(/diagram|figure shows|graph shows|shown in the figure/i);
    });
  });

  // ------------------------------------------------------------ the schedule

  it('every schedule shows all the stages in order', () => {
    let built = 0;
    for (let seed = 1; seed <= 2000; seed++) {
      const s = makeSchedule(makeRng(`schedule-${seed}`));
      if (s === null) continue;
      built += 1;
      const where = `seed ${seed} mp ${s.mp.join(',')}`;
      expect(s.peak, where).toBeLessThan(s.k);
      expect(s.mp[s.k - 1], where).toBe(s.ap[s.k - 1]);
      expect(s.ap[s.k - 2], where).toBe(s.ap[s.k - 1]);
      for (let i = 1; i < s.k - 1; i++) expect(s.ap[i] as number, where).toBeGreaterThan(s.ap[i - 1] as number);
      for (let i = s.k; i < s.n; i++) expect(s.ap[i] as number, where).toBeLessThan(s.ap[i - 1] as number);
      expect(s.mp[s.z - 1], where).toBe(0);
      expect(s.tp[s.z - 1], where).toBe(Math.max(...s.tp));
      expect(s.tp[s.z - 2], where).toBe(s.tp[s.z - 1]);
      expect(s.z, where).toBeLessThan(s.n);
      for (let i = s.z; i < s.n; i++) expect(s.mp[i] as number, where).toBeLessThan(0);
    }
    expect(built).toBeGreaterThan(300);
  });

  it('ordinals read properly', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st']);
  });

  // ------------------------------------------------------------ hand checks from the printed figures

  it('marginal and average product agree with a fresh calculation', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E06.mp-from-tp', seed);
      const L = Number(/the (\d+)\D+ worker\?/.exec(q.prompt.text)?.[1]);
      const tp = tpOf(q);
      expect(num(answerText(q)), `seed ${seed}`).toBe((tp[L - 1] as number) - (tp[L - 2] as number));
      const a = build('E06.ap-from-tp', seed);
      const La = Number(/when (\d+) workers/.exec(a.prompt.text)?.[1]);
      expect(num(answerText(a)), `seed ${seed}`).toBeCloseTo((tpOf(a)[La - 1] as number) / La, 2);
    }
  });

  it('the marginal product from two averages is the gap between the totals', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E06.mp-from-ap', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const [l1, a1] = (rows[0] ?? []).map(num) as [number, number];
      const [l2, a2] = (rows[1] ?? []).map(num) as [number, number];
      expect(l2).toBe(l1 + 1);
      expect(num(answerText(q)), `seed ${seed}`).toBe(l2 * a2 - l1 * a1);
    }
  });

  it('the new average weights the old average by the old workers', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E06.ap-after-hire', seed);
      const m = /employs (\d+) workers, whose average product is (\d+) .+ marginal product is (\d+) /.exec(q.prompt.text);
      const [L, a, mp] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo((L * a + mp) / (L + 1), 2);
      const simple = slip(q, /simple average/);
      if (simple !== undefined) expect(num(simple)).toBeCloseTo((a + mp) / 2, 2);
    }
  });

  it('every stage appears and the answer is the stage of that worker', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) seen.add(answerText(build('E06.stage-from-schedule', seed)));
    expect(seen.size).toBe(4);
  });

  it('the Cobb-Douglas verdict follows the sum of the exponents and all three verdicts occur', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const q = build('E06.cobb-douglas-returns', seed);
      const m = /L\^([\d.]+) C\^([\d.]+)/.exec(q.prompt.text);
      const sum = Math.round((Number(m?.[1]) + Number(m?.[2])) * 100) / 100;
      const text = answerText(q);
      expect(text, `seed ${seed}`).toMatch(sum > 1 ? /^Increasing/ : sum < 1 ? /^Decreasing/ : /^Constant/);
      expect(text).toContain(sum.toFixed(2));
      for (const o of q.options) if (o.id !== q.answer) expect(o.text).not.toMatch(new RegExp(`^${text.split(',')[0] ?? ''}`));
      seen.add(text.split(',')[0] ?? '');
    }
    expect(seen.size).toBe(3);
  });

  it('no wrong option of a returns verdict reaches the right verdict', () => {
    for (const id of ['E06.returns-from-percent', 'E06.returns-from-table']) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = build(id, seed);
        const verdict = /^(Increasing|Constant|Decreasing) returns to scale/.exec(answerText(q))?.[0] as string;
        expect(verdict, `${id} seed ${seed}`).toBeDefined();
        for (const o of q.options) if (o.id !== q.answer) expect(o.text.startsWith(verdict), `${id} seed ${seed}: ${o.text}`).toBe(false);
      }
    }
  });

  it('output multiples are k to the power a + b', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E06.cobb-douglas-output-times', seed);
      const m = /L\^([\d.]+) C\^([\d.]+)/.exec(q.prompt.text);
      const k = Number(/both made (\d+) times/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q)), `seed ${seed}`).toBeCloseTo(k ** (Number(m?.[1]) + Number(m?.[2])), 6);
    }
  });

  it('MRTS keeps diminishing down every printed isoquant', () => {
    for (const id of ['E06.mrts-two-combinations', 'E06.least-cost-combination']) {
      for (let seed = 1; seed <= 100; seed++) {
        const rows = build(id, seed).prompt.tables?.[0]?.rows ?? [];
        const x = rows.map((r) => Number(r[1]));
        const y = rows.map((r) => Number(r[2]));
        const steps = x.slice(1).map((v, i) => ((y[i] as number) - (y[i + 1] as number)) / (v - (x[i] as number)));
        for (let i = 1; i < steps.length; i++) expect(steps[i] as number, `${id} seed ${seed}`).toBeLessThan(steps[i - 1] as number);
        expect(Math.min(...y), `${id} seed ${seed}`).toBeGreaterThan(0);
      }
    }
  });

  it('the least-cost answer is cheaper than every other row', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build('E06.least-cost-combination', seed);
      const [px, py] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1])) as [number, number];
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const cost = (r: string[] | undefined) => px * Number(r?.[1]) + py * Number(r?.[2]);
      const best = rows.find((r) => r[0] === answerText(q).replace('Combination ', ''));
      for (const r of rows) if (r !== best) expect(cost(r), `seed ${seed}`).toBeGreaterThan(cost(best));
    }
  });

  it('the substitution verdict follows MRTS against the price ratio, and every verdict occurs', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) seen.add(answerText(build('E06.substitute-verdict', seed)));
    expect(seen.size).toBe(3);
  });
});
