import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E15';
import { atPrice, equilibrium, externalBenefit, externalCost, meet } from '@/generators/E/E15.math';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E15.fiscal-function-identify', 'mcq', 'easy', 'c1'],
  ['E15.which-tier-levies', 'mcq', 'easy', 'c2'],
  ['E15.market-failure-cause', 'mcq', 'easy', 'c3'],
  ['E15.public-good-term', 'mcq', 'easy', 'c4'],
  ['E15.externality-type', 'mcq', 'easy', 'c5'],
  ['E15.social-cost', 'mcq', 'easy', 'c5'],
  ['E15.classify-good', 'mcq', 'easy', 'c6'],
  ['E15.tf-public-or-merit', 'tf', 'easy', 'c6'],
  ['E15.price-control-effect', 'mcq', 'easy', 'c9'],
  ['E15.fiscal-function-statement', 'mcq', 'medium', 'c1'],
  ['E15.centre-state-statement', 'mcq', 'medium', 'c2'],
  ['E15.tf-market-failure', 'tf', 'medium', 'c3'],
  ['E15.public-good-statement', 'mcq', 'medium', 'c4'],
  ['E15.externality-output', 'mcq', 'medium', 'c5'],
  ['E15.merit-demerit-statement', 'mcq', 'medium', 'c6'],
  ['E15.information-failure-type', 'mcq', 'medium', 'c7'],
  ['E15.pigouvian-efficient-output', 'mcq', 'medium', 'c8'],
  ['E15.ceiling-shortage', 'mcq', 'medium', 'c9'],
  ['E15.pollution-instrument', 'mcq', 'medium', 'c8'],
  ['E15.externality-statement', 'mcq', 'complex', 'c5'],
  ['E15.information-failure-statement', 'mcq', 'complex', 'c7'],
  ['E15.policy-for-failure', 'mcq', 'complex', 'c8'],
  ['E15.pigouvian-price-after-tax', 'mcq', 'complex', 'c8'],
  ['E15.subsidy-efficient-output', 'mcq', 'complex', 'c8'],
  ['E15.floor-surplus-cost', 'mcq', 'complex', 'c9'],
  ['E15.price-control-statement', 'mcq', 'complex', 'c9'],
];

/** Templates whose options are figures. */
const NUMERIC = new Set([
  'E15.social-cost',
  'E15.pigouvian-efficient-output',
  'E15.pigouvian-price-after-tax',
  'E15.subsidy-efficient-output',
  'E15.ceiling-shortage',
  'E15.floor-surplus-cost',
]);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question;
const mcq = (id: string, seed: number) => build(id, seed) as McqQuestion;
const mcqs = templates.filter((t) => t.kind === 'mcq');
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const line = (q: Question, label: string) => q.prompt.text.split('\n').find((l) => l.startsWith(label)) ?? '';

/** [a, b] of 'P = a − bQ' or [c, d] of 'P = c + dQ' in a line. */
function priceLine(s: string): [number, number] {
  const m = /P = ([\d,]+) [−+] ([\d,]*)Q/.exec(s);
  return [num(m?.[1]), m?.[2] === '' ? 1 : num(m?.[2])];
}

/** [intercept, slope] of 'Qd = a − bP', 'Qs = c + dP' or 'Qs = dP − c'. */
function quantityLine(s: string): [number, number] {
  let m = /Q[ds] = ([\d,]+) [−+] ([\d,]+)P/.exec(s);
  if (m) return [num(m[1]), num(m[2])];
  m = /Qs = ([\d,]+)P − ([\d,]+)/.exec(s);
  if (m) return [-num(m[2]), num(m[1])];
  return [NaN, NaN];
}

describe('E15 fiscal functions and market failure generators', () => {
  it('E15 has 25 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E15');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
    }
  });

  it('meets the Paper 4 minimums: 6 MCQ templates per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(mcqs.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(mcqs.length / templates.length).toBeGreaterThanOrEqual(0.7);
    expect(templates.length).toBeGreaterThanOrEqual(25);
  });

  it('all E15 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every MCQ has 4 distinct options and one key mistake that is shown', () => {
    for (const t of mcqs) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = mcq(t.id, seed);
        const where = `${t.id} seed ${seed}`;
        expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
        expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
        const keys = q.errors.filter((e) => e.key === true);
        expect(keys, where).toHaveLength(1);
        expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      }
    }
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    for (const t of mcqs) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = mcq(t.id, seed);
        expect(mark(q, { kind: 'mcq', option: q.answer }), t.id).toMatchObject({ correct: true, score: 1, maxScore: 1 });
        const key = q.errors.find((e) => e.key === true);
        const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
      }
    }
  });

  it('true/false templates give both verdicts, carry a reason, and mark both ways', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      const verdicts = new Set<boolean>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = build(t.id, seed) as TfQuestion;
        verdicts.add(q.answer);
        expect(q.reason.length, t.id).toBeGreaterThan(30);
        expect(mark(q, { kind: 'tf', value: q.answer }).correct, t.id).toBe(true);
        const r = mark(q, { kind: 'tf', value: !q.answer });
        expect(r.correct, t.id).toBe(false);
        expect(t.verify({ ...q, answer: !q.answer }), `${t.id} seed ${seed} flipped`).toBe(false);
      }
      expect([...verdicts].sort(), t.id).toEqual([false, true]);
    }
  });

  it('answer letters are spread across a to d', () => {
    for (const t of mcqs) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[mcq(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of mcqs) {
      for (let seed = 1; seed <= 8; seed++) {
        const q = mcq(t.id, seed);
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
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(8);
    }
  });

  it('no question describes a diagram, and no dated figure appears as a literal', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = build(t.id, seed);
        const text = [q.prompt.text, ...q.conventions, q.explanation].join(' ');
        expect(text, t.id).not.toMatch(/diagram|the graph shows|figure shows/i);
        expect(text, t.id).not.toMatch(/\d+(\.\d+)?% of (the )?(divisible pool|central taxes|net proceeds)/i);
      }
    }
  });

  // ------------------------------------------------------------ hand checks of the numeric templates

  it('the arithmetic routines agree with hand-worked cases', () => {
    // Demand P = 600 − 2Q, MPC P = 120 + 2Q, MEC ₹ 40: market 120 at ₹ 360; efficient 110, buyers ₹ 380, sellers ₹ 340.
    const r = externalCost(600, 2, 120, 2, 40);
    expect([r.market, r.efficient, r.marketPrice, r.buyersPay, r.sellersKeep]).toEqual([120, 110, 360, 380, 340]);
    // Demand P = 500 − Q, MC P = 100 + Q, MEB ₹ 40: market 200, efficient 220.
    expect(externalBenefit(500, 1, 100, 1, 40)).toEqual({ market: 200, efficient: 220 });
    // Qd = 1,000 − 20P, Qs = 200 + 20P: equilibrium ₹ 20 and 600; at ₹ 16 demand 680, supply 520, shortage 160.
    expect(equilibrium(1000, 20, 200, 20)).toEqual({ price: 20, quantity: 600 });
    expect(atPrice(1000, 20, 200, 20, 16)).toEqual({ demanded: 680, supplied: 520, gap: 160 });
    expect(meet(400, 1, 100, 1, 30)).toBe(135);
  });

  it('pigouvian-efficient-output equals the output where demand meets marginal private cost plus the tax', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E15.pigouvian-efficient-output', seed);
      const [a, b] = priceLine(line(q, 'Demand'));
      const [c, d] = priceLine(line(q, 'Marginal private cost'));
      const mec = num(/of ₹ ([\d,]+)/.exec(q.prompt.text)?.[1]);
      // By hand: a − bQ = c + mec + dQ.
      const want = (a - c - mec) / (b + d);
      expect(Number.isInteger(want), `seed ${seed}`).toBe(true);
      expect(num(answerText(q)), `seed ${seed}`).toBe(want);
      const marketSlip = q.errors.find((e) => e.key === true);
      const shown = q.options.find((o) => o.id === marketSlip?.value)?.text;
      expect(num(shown), `seed ${seed}`).toBe((a - c) / (b + d));
    }
  });

  it('pigouvian-price-after-tax splits the tax between buyers and producers', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E15.pigouvian-price-after-tax', seed);
      const [a, b] = priceLine(line(q, 'Demand'));
      const [c, d] = priceLine(line(q, 'Marginal private cost'));
      const mec = num(/causes ₹ ([\d,]+)/.exec(q.prompt.text)?.[1]);
      const qt = (a - c - mec) / (b + d);
      const buyers = a - b * qt;
      const want = /will buyers pay/.test(q.prompt.text) ? buyers : buyers - mec;
      expect(num(answerText(q)), `seed ${seed}`).toBe(want);
      const before = a - (b * (a - c)) / (b + d);
      expect(buyers - before, `seed ${seed}`).toBeLessThan(mec);
      expect(buyers - before, `seed ${seed}`).toBeGreaterThan(0);
    }
  });

  it('subsidy-efficient-output equals the output where demand meets marginal cost less the subsidy', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E15.subsidy-efficient-output', seed);
      const [a, b] = priceLine(line(q, 'Demand'));
      const [c, d] = priceLine(line(q, 'Marginal cost'));
      const meb = num(/benefit of ₹ ([\d,]+)/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q)), `seed ${seed}`).toBe((a - c + meb) / (b + d));
      expect(c - meb, `seed ${seed}: subsidised cost intercept stays positive`).toBeGreaterThan(0);
    }
  });

  it('ceiling-shortage is quantity demanded less quantity supplied at the ceiling', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E15.ceiling-shortage', seed);
      const [a, b] = quantityLine(line(q, 'Demand'));
      const [c, d] = quantityLine(line(q, 'Supply'));
      const pc = num(/maximum price of ₹ ([\d,]+)/.exec(q.prompt.text)?.[1]);
      const pe = (a - c) / (b + d);
      expect(pc, `seed ${seed}: the ceiling binds`).toBeLessThan(pe);
      expect(num(answerText(q)), `seed ${seed}`).toBe(a - b * pc - (c + d * pc));
    }
  });

  it('floor-surplus-cost is the surplus at the support price times the support price', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E15.floor-surplus-cost', seed);
      const [a, b] = quantityLine(line(q, 'Demand'));
      const [c, d] = quantityLine(line(q, 'Supply'));
      const pf = num(/support price of ₹ ([\d,]+)/.exec(q.prompt.text)?.[1]);
      const pe = (a - c) / (b + d);
      expect(pf, `seed ${seed}: the floor binds`).toBeGreaterThan(pe);
      const surplus = c + d * pf - (a - b * pf);
      expect(num(answerText(q)), `seed ${seed}`).toBe(surplus * pf);
      const key = q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text;
      expect(num(key), `seed ${seed}`).toBe(surplus * pe);
    }
  });

  it('social-cost adds private and external figures, or takes private off social', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E15.social-cost', seed);
      const [r1, r2] = q.prompt.tables?.[0]?.rows ?? [];
      const v1 = num(r1?.[1]);
      const v2 = num(r2?.[1]);
      const want = /marginal social (cost|benefit) per unit/.test(q.prompt.text) ? v1 + v2 : v1 - v2;
      expect(num(answerText(q)), `seed ${seed}`).toBe(want);
    }
  });

  it('numeric options keep a clear gap and stay within ten times the answer', () => {
    for (const id of NUMERIC) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = mcq(id, seed);
        const answer = num(answerText(q));
        const values = q.options.map((o) => num(o.text));
        const gap = Math.max(2, 0.005 * answer);
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) expect(Math.abs((values[i] as number) - (values[j] as number)), `${id} seed ${seed}`).toBeGreaterThanOrEqual(gap - 1e-9);
          expect(values[i], `${id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(values[i], `${id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  // ------------------------------------------------------------ the confusions Paper 4 must test

  it('the key confusions are offered: ceiling for floor, a negative externality’s output as too low, and both public-good features', () => {
    const keyMistakes = (id: string, seeds = 150) => {
      const out = new Set<string>();
      for (let seed = 1; seed <= seeds; seed++) {
        const q = mcq(id, seed);
        const k = q.errors.find((e) => e.key === true);
        if (k) out.add(k.mistake);
      }
      return [...out].join(' | ');
    };
    expect(keyMistakes('E15.price-control-effect')).toMatch(/Mixed up a price ceiling with a price floor/);
    expect(keyMistakes('E15.price-control-statement')).toMatch(/Mixed up a price ceiling with a price floor/);
    expect(keyMistakes('E15.externality-output')).toMatch(/external cost as below the efficient level/);
    expect(keyMistakes('E15.externality-statement')).toMatch(/negative externality’s market output as below the efficient level/);
    expect(keyMistakes('E15.public-good-term')).toMatch(/Mixed up “Non-rivalry” with “Non-excludability”/);
    expect(keyMistakes('E15.public-good-statement')).toMatch(/Mixed up non-rivalry with non-excludability|Confused a merit good with a public good/);
    expect(keyMistakes('E15.classify-good')).toMatch(/Classified it as a merit good/);
  });

  it('a negative externality is always answered as over-production and a positive one as under-production', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = mcq('E15.externality-output', seed);
      const harmful = /harm|damage|fumes|kills|trouble/.test(q.prompt.text);
      expect(answerText(q), `seed ${seed}`).toBe(harmful ? 'More than the socially efficient output' : 'Less than the socially efficient output');
    }
  });

  it('price-control-effect covers binding and non-binding ceilings and floors', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const q = mcq('E15.price-control-effect', seed);
      const eq = num(/is (₹ [\d,]+) per/.exec(q.prompt.text)?.[1]);
      const set = num(/of (₹ [\d,]+) per/.exec(q.prompt.text.slice(q.prompt.text.indexOf('sets')))?.[1]);
      const ceiling = /maximum price/.test(q.prompt.text);
      const binding = ceiling ? set < eq : set > eq;
      seen.add(`${ceiling ? 'ceiling' : 'floor'}-${binding ? 'binding' : 'slack'}`);
      const want = !binding ? 'No effect' : ceiling ? 'A shortage' : 'A surplus';
      expect(answerText(q).startsWith(want), `seed ${seed}`).toBe(true);
    }
    expect(seen.size).toBe(4);
  });

  it('statement templates use both asks', () => {
    for (const t of mcqs.filter((x) => /statement/.test(x.id))) {
      const asks = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) asks.add(mcq(t.id, seed).prompt.text.endsWith('not correct?') ? 'not' : 'is');
      expect(asks.size, t.id).toBe(2);
    }
  });
});
