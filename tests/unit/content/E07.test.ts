import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, QuestionKind } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E07';
import { BEHAVIOURS, COST_SCENES, COST_TERMS, EXPLICIT, EXPLICIT_ITEMS, FIXED, FIXED_VARIABLE_ITEMS, IMPLICIT, SHORT_LONG_TF, VARIABLE } from '@/generators/E/E07.concepts';
import {
  EXTERNAL,
  INTERNAL,
  INTERNAL_EXTERNAL_ITEMS,
  INTERNAL_KINDS,
  LONG_RUN_STATEMENTS,
  LONG_RUN_TERMS,
  SCALE_GRID,
  SCALE_STATEMENTS,
  TF_SCALE,
} from '@/generators/E/E07.long';
import { atcAt, avcAt, envelope, lowestAt, mcFromTotals, noTies, plantTable, tcAt, totalCosts, tvcAt, vShapedMc, type Schedule } from '@/generators/E/E07.math';
import { categoriesSound, sidedSound, statementsSound, termsSound } from '@/generators/E/E07.shared';
import { CURVES } from '@/generators/E/E07.short';
import { makeRng } from '@/generators/rng';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E07.explicit-or-implicit', 'mcq', 'easy', 'c1'],
  ['E07.cost-term', 'mcq', 'easy', 'c2'],
  ['E07.fixed-or-variable', 'mcq', 'easy', 'c3'],
  ['E07.atc-from-schedule', 'mcq', 'easy', 'c4'],
  ['E07.afc-at-new-output', 'mcq', 'easy', 'c4'],
  ['E07.marginal-cost-from-total', 'mcq', 'easy', 'c5'],
  ['E07.cost-curve-in-words', 'mcq', 'easy', 'c6'],
  ['E07.long-run-term', 'mcq', 'easy', 'c7'],
  ['E07.internal-or-external', 'mcq', 'easy', 'c9'],
  ['E07.economic-profit', 'mcq', 'medium', 'c1'],
  ['E07.opportunity-cost-choice', 'mcq', 'medium', 'c2'],
  ['E07.cost-concept-in-a-scene', 'mcq', 'medium', 'c2'],
  ['E07.cost-behaviour-scene', 'mcq', 'medium', 'c3'],
  ['E07.tf-short-and-long-run', 'tf', 'medium', 'c3'],
  ['E07.avc-from-total-cost', 'mcq', 'medium', 'c4'],
  ['E07.marginal-cost-over-a-range', 'mcq', 'medium', 'c5'],
  ['E07.marginal-cost-from-averages', 'mcq', 'medium', 'c5'],
  ['E07.average-cost-after-next-unit', 'mcq', 'medium', 'c6'],
  ['E07.plant-choice', 'mcq', 'medium', 'c7'],
  ['E07.internal-economy-kind', 'mcq', 'medium', 'c8'],
  ['E07.profit-verdict', 'mcq', 'complex', 'c1'],
  ['E07.sunk-cost-in-a-decision', 'mcq', 'complex', 'c2'],
  ['E07.total-cost-from-averages', 'mcq', 'complex', 'c4'],
  ['E07.diminishing-returns-from-costs', 'mcq', 'complex', 'c5'],
  ['E07.rise-in-fixed-cost', 'mcq', 'complex', 'c5'],
  ['E07.lowest-average-total-cost', 'mcq', 'complex', 'c6'],
  ['E07.long-run-curve-statements', 'mcq', 'complex', 'c7'],
  ['E07.optimum-output', 'mcq', 'complex', 'c7'],
  ['E07.limits-of-scale', 'mcq', 'complex', 'c8'],
  ['E07.tf-scale-economies', 'tf', 'complex', 'c8'],
  ['E07.scale-grid', 'mcq', 'complex', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const mcq = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const rupees = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const totals = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));
const mcqTemplates = templates.filter((t) => t.kind === 'mcq');

/** The same question with the answer moved to another option: verify must reject it. */
function tampered(q: McqQuestion): McqQuestion {
  const other = q.options.find((o) => o.id !== q.answer)?.id as OptionId;
  return { ...q, answer: other };
}

describe('E07 theory of cost generators', () => {
  it('E07 has 31 templates as planned', () => {
    expect(templates).toHaveLength(31);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E07');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
    }
  });

  it('meets the Paper 4 rules: at least 18 MCQs, at least 6 per difficulty and at least 70% MCQ', () => {
    expect(mcqTemplates.length).toBeGreaterThanOrEqual(18);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(mcqTemplates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    expect(mcqTemplates.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E07 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

  it('the banks behind the templates are sound', () => {
    expect(termsSound(COST_TERMS)).toBe(true);
    expect(termsSound(LONG_RUN_TERMS)).toBe(true);
    for (const list of [COST_SCENES, BEHAVIOURS, CURVES, INTERNAL_KINDS]) expect(categoriesSound(list)).toBe(true);
    expect(sidedSound(EXPLICIT_ITEMS, [EXPLICIT, IMPLICIT])).toBe(true);
    expect(sidedSound(FIXED_VARIABLE_ITEMS, [FIXED, VARIABLE])).toBe(true);
    expect(sidedSound(INTERNAL_EXTERNAL_ITEMS, [INTERNAL, EXTERNAL])).toBe(true);
    for (const list of [SHORT_LONG_TF, LONG_RUN_STATEMENTS, SCALE_STATEMENTS, TF_SCALE]) expect(statementsSound(list)).toBe(true);
    expect(new Set(SCALE_GRID.map((g) => `${g.a} ${g.b}`)).size).toBe(4);
  });

  it('verify rejects a question whose answer has been moved, and every wrong option has a named slip', () => {
    for (const t of mcqTemplates) {
      for (let seed = 1; seed <= 25; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
        expect(q.options, t.id).toHaveLength(4);
        expect(q.errors, t.id).toHaveLength(3);
        expect(q.errors.filter((e) => e.key === true), t.id).toHaveLength(1);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
      }
    }
  });

  it('no question points at a figure the learner cannot see', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 25; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(q.prompt.text, t.id).not.toMatch(/diagram|graph|figure \d|shown in the figure/i);
      }
    }
  });

  it('the schedule arithmetic agrees with a hand-worked case', () => {
    const s: Schedule = { tfc: 300, mc: [100, 80, 60, 80, 120, 160] };
    expect(totalCosts(s)).toEqual([300, 400, 480, 540, 620, 740, 900]);
    expect(tvcAt(s, 4)).toBe(320);
    expect(tcAt(s, 5)).toBe(740);
    expect(atcAt(s, 5)).toBe(148);
    expect(avcAt(s, 5)).toBe(88);
    expect(mcFromTotals(totalCosts(s))).toEqual(s.mc);
    expect(lowestAt(1, 6, (q) => atcAt(s, q))).toBe(5);
    expect(lowestAt(1, 3, () => 7)).toBeNull();
  });

  it('marginal cost series fall to the lowest unit and rise after it', () => {
    for (let seed = 0; seed < 200; seed++) {
      const rng = makeRng(`v${seed}`);
      const lowest = rng.int(2, 4);
      const mc = vShapedMc(rng, 8, lowest);
      for (let i = 1; i < lowest; i++) expect(mc[i]).toBeLessThan(mc[i - 1] as number);
      for (let i = lowest; i < 8; i++) expect(mc[i]).toBeGreaterThan(mc[i - 1] as number);
    }
  });

  it('plant tables give the lowest cost to the winning plant at its lowest row, and the envelope is the lowest in each row', () => {
    for (let seed = 0; seed < 200; seed++) {
      const t = plantTable(makeRng(`p${seed}`));
      if (!noTies(t)) continue;
      const lac = envelope(t);
      const at = t.lows[t.winner] as number;
      expect(lac.indexOf(Math.min(...lac))).toBe(at);
      expect(t.rows[at]?.[t.winner]).toBe(Math.min(...lac));
      t.rows.forEach((r, i) => expect(lac[i]).toBe(Math.min(...r)));
    }
  });

  it('economic profit is revenue less explicit and implicit costs, and the key is accounting profit', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.economic-profit', seed);
      const col = (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));
      const rate = num(/(\d+)% a year/.exec(q.prompt.text)?.[1]);
      const [rev = 0, w = 0, m = 0, r = 0, sal = 0, cap = 0] = col;
      const interest = (cap * rate) / 100;
      expect(num(answerText(q))).toBe(rev - w - m - r - sal - interest);
      expect(num(keyText(q))).toBe(rev - w - m - r);
    }
  });

  it('opportunity cost is the best alternative given up, never the sum', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.opportunity-cost-choice', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const chosen = /chooses (.+?)\. What/.exec(q.prompt.text)?.[1]?.toLowerCase();
      const others = rows.filter((r) => r[0]?.toLowerCase() !== chosen).map((r) => num(r[1]));
      expect(others).toHaveLength(3);
      expect(num(answerText(q))).toBe(Math.max(...others));
      expect(num(keyText(q))).toBe(others.reduce((a, b) => a + b, 0));
    }
  });

  it('a sunk cost stays out of the decision', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.sunk-cost-in-a-decision', seed);
      const [sunk = 0, more = 0, income = 0] = rupees(q.prompt.text);
      expect(answerText(q)).toMatch(income > more ? /^A gain of/ : /^A loss of/);
      expect(num(answerText(q))).toBe(Math.abs(income - more));
      expect(keyText(q)).toMatch(/^A loss of/);
      expect(num(keyText(q))).toBe(sunk + more - income);
    }
  });

  it('average costs are recomputed from the printed figures', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.avc-from-total-cost', seed);
      const tc = totals(q);
      const n = num(/output of (\d+) units/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q)) * n).toBe((tc[n] ?? 0) - (tc[0] ?? 0));
      expect(num(keyText(q)) * n).toBeCloseTo(tc[n] ?? 0, -1);

      const a = mcq('E07.afc-at-new-output', seed);
      const [afc = 0] = rupees(a.prompt.text);
      const [q1 = 0, q2 = 0] = [...a.prompt.text.matchAll(/output of ([\d,]+) units/g)].map((m) => num(m[1]));
      expect(num(answerText(a)) * q2).toBe(afc * q1);
      expect(num(keyText(a))).toBe(afc);
    }
  });

  it('marginal cost is the step in total cost', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.marginal-cost-from-total', seed);
      const tc = totals(q);
      const n = num(/unit (\d+)\?/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q))).toBe((tc[n] ?? 0) - (tc[n - 1] ?? 0));

      const r = mcq('E07.marginal-cost-from-averages', seed);
      const [a = 0, b = 0] = rupees(r.prompt.text);
      const u = num(/unit (\d+)\?/.exec(r.prompt.text)?.[1]);
      expect(num(answerText(r))).toBe(u * b - (u - 1) * a);
      expect(num(keyText(r))).toBe(b - a);
    }
  });

  it('a rise in fixed cost leaves marginal cost alone and lifts average total cost', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.rise-in-fixed-cost', seed);
      const tc = totals(q);
      const [rise = 0] = rupees(q.prompt.text);
      const n = num(/marginal cost of unit (\d+)/.exec(q.prompt.text)?.[1]);
      const [mc = 0, atc = 0] = rupees(answerText(q));
      expect(mc).toBe((tc[n] ?? 0) - (tc[n - 1] ?? 0));
      expect(atc * n).toBe((tc[n] ?? 0) + rise);
      expect(rupees(keyText(q))[0]).not.toBe(mc);
    }
  });

  it('diminishing returns are read at the first rise in marginal cost, before average total cost turns', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.diminishing-returns-from-costs', seed);
      const mc = mcFromTotals(totals(q));
      const [a = 0, b = 0] = [...answerText(q).matchAll(/\d+/g)].map((m) => Number(m[0]));
      expect(b).toBe(a + 1);
      expect(mc[a]).toBeGreaterThan(mc[a - 1] as number);
      for (let i = 1; i < a; i++) expect(mc[i]).toBeLessThan(mc[i - 1] as number);
      const key = [...keyText(q).matchAll(/\d+/g)].map((m) => Number(m[0]));
      expect(key[0]).toBeGreaterThan(a + 1);
    }
  });

  it('the output of lowest average total cost comes after the lowest marginal cost and average variable cost', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.lowest-average-total-cost', seed);
      const tc = totals(q);
      const mc = mcFromTotals(tc);
      const avg = tc.map((v, n) => (n === 0 ? Infinity : v / n));
      const at = avg.indexOf(Math.min(...avg));
      expect(num(answerText(q))).toBe(at);
      expect(at).toBeGreaterThan(mc.indexOf(Math.min(...mc)) + 1);
      // At the lowest average, the next unit costs more than the average and the last cost less.
      expect(mc[at]).toBeGreaterThan(avg[at] as number);
      expect(mc[at - 1]).toBeLessThan(avg[at - 1] as number);
    }
  });

  it('average cost moves with the comparison of the next unit against the average, never with the direction of marginal cost', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = mcq('E07.average-cost-after-next-unit', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const avg = num(rows[0]?.[1]);
      const next = num(rows[1]?.[2]);
      expect(next).toBeGreaterThan(num(rows[0]?.[2]));
      const verdict = answerText(q).split(',')[0] ?? '';
      seen.add(verdict);
      expect(verdict).toBe(next < avg ? 'It falls' : next > avg ? 'It rises' : 'It stays the same');
      for (const o of q.options) if (o.id !== q.answer) expect(o.text.split(',')[0], 'a wrong option reached the right conclusion').not.toBe(verdict);
    }
    expect(seen.size).toBe(3);
  });

  it('plant choice reads the row of the planned output, and the optimum is the lowest of the row minimums', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E07.plant-choice', seed);
      const output = num(/produce ([\d,]+) units/.exec(q.prompt.text)?.[1]);
      const row = (q.prompt.tables?.[0]?.rows ?? []).find((r) => num(r[0]) === output) ?? [];
      const costs = row.slice(1).map(num);
      expect(rupees(answerText(q))[0]).toBe(Math.min(...costs));
      expect(rupees(keyText(q))[0]).toBe(Math.min(...(q.prompt.tables?.[0]?.rows ?? []).flatMap((r) => r.slice(1).map(num))));

      const o = mcq('E07.optimum-output', seed);
      const all = (o.prompt.tables?.[0]?.rows ?? []).map((r) => ({ out: num(r[0]), low: Math.min(...r.slice(1).map(num)) }));
      const best = all.reduce((a, b) => (b.low < a.low ? b : a));
      expect(num(answerText(o))).toBe(best.out);
    }
  });

  it('profit verdicts cover zero, gain and loss, and each agrees with the printed figures', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = mcq('E07.profit-verdict', seed);
      const col = (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));
      const rate = num(/(\d+)% a year/.exec(q.prompt.text)?.[1]);
      const [rev = 0, w = 0, m = 0, r = 0, sal = 0, cap = 0] = col;
      const econ = rev - w - m - r - sal - (cap * rate) / 100;
      seen.add(Math.sign(econ).toString());
      const text = answerText(q);
      if (econ === 0) expect(text).toMatch(/^Zero economic profit/);
      else if (econ > 0) expect(num(text)).toBe(econ);
      else expect(num(text)).toBe(-econ);
      expect(keyText(q)).toMatch(/^Positive economic profit/);
    }
    expect(seen.size).toBe(3);
  });
});
