import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E11';
import { bestAt, dominantA, dominantB, equilibriumRows, jointAt, lowestAt, nashCells, type Game } from '@/generators/E/E11.math';
import {
  COMPARE_STATEMENTS,
  COST_ITEMS,
  FEATURE_TERMS,
  FEATURE_TF,
  LONG_RUN_STATEMENTS,
  MARKET_FORMS,
} from '@/generators/E/E11.monopolistic';
import {
  CARTEL_STATEMENTS,
  KINKED_STATEMENTS,
  LEADERS,
  OLIGOPOLY_MODELS,
  OLIGOPOLY_STATEMENTS,
  OLIGOPOLY_TF,
  OLIGOPOLY_TYPES,
  OTHER_FORMS,
} from '@/generators/E/E11.oligopoly';
import { categoriesSound, sidedSound, statementsSound, termsSound } from '@/generators/E/E11.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E11.feature-term', 'mcq', 'easy', 'c1'],
  ['E11.market-scene', 'mcq', 'easy', 'c1'],
  ['E11.selling-or-production-cost', 'mcq', 'easy', 'c2'],
  ['E11.supernormal-profit', 'mcq', 'easy', 'c3'],
  ['E11.oligopoly-type', 'mcq', 'easy', 'c5'],
  ['E11.other-market-form', 'mcq', 'easy', 'c5'],
  ['E11.leader-kind', 'mcq', 'easy', 'c8'],
  ['E11.tf-features', 'tf', 'easy', 'c1'],
  ['E11.short-run-loss', 'mcq', 'medium', 'c3'],
  ['E11.equilibrium-conditions', 'mcq', 'medium', 'c3'],
  ['E11.long-run-statements', 'mcq', 'medium', 'c4'],
  ['E11.oligopoly-statements', 'mcq', 'medium', 'c5'],
  ['E11.oligopoly-model', 'mcq', 'medium', 'c5'],
  ['E11.kinked-statements', 'mcq', 'medium', 'c6'],
  ['E11.kinked-elasticities', 'mcq', 'medium', 'c6'],
  ['E11.cartel-statements', 'mcq', 'medium', 'c7'],
  ['E11.fringe-sales', 'mcq', 'medium', 'c8'],
  ['E11.nash-in-table', 'mcq', 'medium', 'c9'],
  ['E11.tf-oligopoly', 'tf', 'medium', 'c5'],
  ['E11.market-compare', 'mcq', 'complex', 'c1'],
  ['E11.selling-cost-net-gain', 'mcq', 'complex', 'c2'],
  ['E11.profit-schedule', 'mcq', 'complex', 'c3'],
  ['E11.excess-capacity', 'mcq', 'complex', 'c4'],
  ['E11.kinked-cost-change', 'mcq', 'complex', 'c6'],
  ['E11.cartel-quota-profit', 'mcq', 'complex', 'c7'],
  ['E11.leader-best-price', 'mcq', 'complex', 'c8'],
  ['E11.one-dominant-strategy', 'mcq', 'complex', 'c9'],
];

/** Templates with figures for options, whose spread is checked over all seeds. */
const FIGURES = [
  'E11.supernormal-profit',
  'E11.short-run-loss',
  'E11.equilibrium-conditions',
  'E11.fringe-sales',
  'E11.selling-cost-net-gain',
  'E11.profit-schedule',
  'E11.excess-capacity',
  'E11.cartel-quota-profit',
  'E11.leader-best-price',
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
const col = (q: McqQuestion, c: number) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[c]));
const cellsOf = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => r.map(String));
const mcqTemplates = templates.filter((t) => t.kind === 'mcq');

/** The same question with the answer moved to another option: verify must reject it. */
function tampered(q: McqQuestion): McqQuestion {
  const other = q.options.find((o) => o.id !== q.answer)?.id as OptionId;
  return { ...q, answer: other };
}

function gameOf(q: McqQuestion): Game {
  const rows = cellsOf(q);
  const n = (r: number, c: number) => Number(rows[r]?.[c]);
  return { a: [[n(0, 2), n(1, 2)], [n(2, 2), n(3, 2)]], b: [[n(0, 3), n(1, 3)], [n(2, 3), n(3, 3)]] };
}

describe('E11 monopolistic competition and oligopoly generators', () => {
  it('E11 has 27 templates as planned', () => {
    expect(templates).toHaveLength(27);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E11');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
    }
  });

  it('meets the Paper 4 rules: at least 18 MCQs, at least 6 per difficulty and at least 70% MCQ', () => {
    expect(mcqTemplates.length).toBeGreaterThanOrEqual(18);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(mcqTemplates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    expect(mcqTemplates.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E11 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

  it('the banks behind the templates are sound', () => {
    for (const t of [FEATURE_TERMS, OLIGOPOLY_TYPES, OTHER_FORMS, OLIGOPOLY_MODELS]) expect(termsSound(t)).toBe(true);
    for (const c of [MARKET_FORMS, LEADERS]) expect(categoriesSound(c)).toBe(true);
    expect(sidedSound(COST_ITEMS, ['selling', 'production'])).toBe(true);
    for (const s of [FEATURE_TF, COMPARE_STATEMENTS, LONG_RUN_STATEMENTS, OLIGOPOLY_STATEMENTS, OLIGOPOLY_TF, KINKED_STATEMENTS, CARTEL_STATEMENTS]) expect(statementsSound(s)).toBe(true);
  });

  it('every question has four distinct options, a shown key and a markable answer', () => {
    for (const t of mcqTemplates) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const where = `${t.id} seed ${seed}`;
        expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
        expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
        expect(q.errors.filter((e) => e.key === true), where).toHaveLength(1);
        expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, where).toBe(true);
        for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).feedback?.mistake, where).toBe(e.mistake);
      }
    }
  });

  it('verify rejects a moved answer on every MCQ template', () => {
    for (const t of mcqTemplates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(t.verify(tampered(q) as never), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('true/false templates mark both verdicts and draw both', () => {
    for (const id of ['E11.tf-features', 'E11.tf-oligopoly']) {
      const seen = new Set<boolean>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(byId(id), seed).question as Question as TfQuestion;
        seen.add(q.answer);
        expect(mark(q, { kind: 'tf', value: q.answer }).correct, `${id} ${seed}`).toBe(true);
        expect(q.errors.every((e) => e.value !== q.answer), `${id} ${seed}`).toBe(true);
      }
      expect(seen.size, id).toBe(2);
    }
  });

  // ------------------------------------------------------------ hand-worked examples of the arithmetic

  it('the math helpers refuse ties and find the right rows', () => {
    expect(bestAt([1, 5, 3])).toBe(1);
    expect(bestAt([5, 1, 5])).toBeNull();
    expect(lowestAt([4, 2, 3])).toBe(1);
    expect(equilibriumRows([10, 8, 6, 4], [14, 8, 4, 4])).toEqual([3]);
    const dilemma: Game = { a: [[10, 3], [14, 6]], b: [[10, 14], [3, 6]] };
    expect(nashCells(dilemma)).toEqual([[1, 1]]);
    expect(dominantA(dilemma)).toBe(1);
    expect(dominantB(dilemma)).toBe(1);
    expect(jointAt(dilemma, 0, 0)).toBe(20);
  });

  it('profit at equilibrium uses price less average cost, and the key uses marginal cost', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E11.supernormal-profit', seed);
      const output = num(/output of ([\d,]+) units/.exec(q.prompt.text)?.[1]);
      const [price, ac, mc] = rupees(q.prompt.text) as [number, number, number];
      expect(num(answerText(q)), `seed ${seed}`).toBe((price - ac) * output);
      expect(num(keyText(q)), `seed ${seed}`).toBe((price - mc) * output);
    }
  });

  it('loss at equilibrium is average cost less price', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E11.short-run-loss', seed);
      const output = num(/output of ([\d,]+) units/.exec(q.prompt.text)?.[1]);
      const [price, ac, mc] = rupees(q.prompt.text) as [number, number, number];
      expect(ac).toBeGreaterThan(price);
      expect(num(answerText(q)), `seed ${seed}`).toBe((ac - price) * output);
      expect(num(keyText(q)), `seed ${seed}`).toBe((ac - mc) * output);
    }
  });

  it('the equilibrium table has two crossings; the answer is the one where MC cuts MR from below', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E11.equilibrium-conditions', seed);
      const [out, mr, mc] = [col(q, 0), col(q, 1), col(q, 2)] as [number[], number[], number[]];
      const crossings = mr.flatMap((m, i) => (m === mc[i] ? [i] : []));
      expect(crossings, `seed ${seed}`).toHaveLength(2);
      const [first, second] = crossings as [number, number];
      expect((mc[first - 1] as number) > (mr[first - 1] as number), `seed ${seed}`).toBe(true);
      expect((mc[second - 1] as number) < (mr[second - 1] as number), `seed ${seed}`).toBe(true);
      expect((mc[second + 1] as number) > (mr[second + 1] as number), `seed ${seed}`).toBe(true);
      expect(num(answerText(q)), `seed ${seed}`).toBe(out[second]);
      expect(num(keyText(q)), `seed ${seed}`).toBe(out[first]);
      // The row before the answer earns the same profit in a table, so it is never offered.
      expect(q.options.map((o) => num(o.text)), `seed ${seed}`).not.toContain(out[second - 1]);
    }
  });

  it('the profit schedule has one best row, away from the revenue-maximising row', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E11.profit-schedule', seed);
      const [out, price, tc] = [col(q, 0), col(q, 1), col(q, 2)] as [number[], number[], number[]];
      const tr = out.map((o, i) => o * (price[i] as number));
      const profit = tr.map((t, i) => t - (tc[i] as number));
      const best = bestAt(profit);
      expect(best, `seed ${seed}`).not.toBeNull();
      expect(bestAt(tr), `seed ${seed}`).not.toBe(best);
      expect(num(answerText(q)), `seed ${seed}`).toBe(profit[best as number]);
    }
  });

  it('excess capacity runs from the row where price equals average cost to the lowest average cost', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E11.excess-capacity', seed);
      const [out, price, ac] = [col(q, 0), col(q, 1), col(q, 2)] as [number[], number[], number[]];
      const eq = price.findIndex((p, i) => p === ac[i]);
      const least = ac.indexOf(Math.min(...ac));
      expect(least, `seed ${seed}`).toBeGreaterThan(eq);
      expect(price.every((p, i) => p <= (ac[i] as number)), `seed ${seed}`).toBe(true);
      expect(num(answerText(q)), `seed ${seed}`).toBe((out[least] as number) - (out[eq] as number));
      expect(num(keyText(q)), `seed ${seed}`).toBe(out[least]);
    }
  });

  it('the campaign raises profit by the extra margin less its cost', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E11.selling-cost-net-gain', seed);
      const [campaign, price] = rupees(q.prompt.text) as [number, number];
      const [q1, q2] = col(q, 1) as [number, number];
      const [ac1, ac2] = col(q, 2) as [number, number];
      const gross = q2 * (price - ac2) - q1 * (price - ac1);
      expect(num(answerText(q)), `seed ${seed}`).toBe(gross - campaign);
      expect(num(keyText(q)), `seed ${seed}`).toBe(gross);
    }
  });

  it('the elasticities are elastic above the kink, inelastic below, and the key swaps them', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E11.kinked-elasticities', seed);
      const [high, mid, low] = q.prompt.tables?.[0]?.rows.map((r) => [num(r[0]), num(r[1])]) as [[number, number], [number, number], [number, number]];
      const up = ((mid[1] - high[1]) / mid[1]) / ((high[0] - mid[0]) / mid[0]);
      const down = ((low[1] - mid[1]) / mid[1]) / ((mid[0] - low[0]) / mid[0]);
      expect(up, `seed ${seed}`).toBeGreaterThan(1);
      expect(down, `seed ${seed}`).toBeLessThan(1);
      expect(answerText(q), `seed ${seed}`).toBe(`Above the kink ${up.toFixed(2)}; below the kink ${down.toFixed(2)}`);
      expect(keyText(q), `seed ${seed}`).toBe(`Above the kink ${down.toFixed(2)}; below the kink ${up.toFixed(2)}`);
    }
  });

  it('the prevailing price stays best at both costs, with no tie', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E11.kinked-cost-change', seed);
      const [prices, sales] = [col(q, 0), col(q, 1)] as [number[], number[]];
      const [c1, c2] = rupees(q.prompt.text) as [number, number];
      expect(c2).toBeGreaterThan(c1);
      for (const c of [c1, c2]) expect(bestAt(prices.map((p, i) => (p - c) * (sales[i] as number))), `seed ${seed}`).toBe(1);
      expect(answerText(q).startsWith(`₹ ${(prices[1] as number).toLocaleString('en-IN')} both`), `seed ${seed}`).toBe(true);
    }
  });

  it('a cartel member earns its quota share of the largest joint profit', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E11.cartel-quota-profit', seed);
      const [prices, demand] = [col(q, 0), col(q, 1)] as [number[], number[]];
      const cost = rupees(q.prompt.text)[0] as number;
      const joint = prices.map((p, i) => (p - cost) * (demand[i] as number));
      const best = bestAt(joint);
      expect(best, `seed ${seed}`).not.toBeNull();
      const member = /profit of (.+)\?$/.exec(q.prompt.text)?.[1] as string;
      const share = Number(new RegExp(`${member} (\\d+)%`).exec(q.prompt.text)?.[1]);
      const quotas = [...q.prompt.text.matchAll(/(\d+)%/g)].map((m) => Number(m[1]));
      expect(quotas.reduce((a, b) => a + b, 0), `seed ${seed}`).toBe(100);
      expect(num(answerText(q)), `seed ${seed}`).toBe(((joint[best as number] as number) * share) / 100);
    }
  });

  it('the leader sells market demand less the small firms’ supply', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E11.fringe-sales', seed);
      const row = col(q, 0).indexOf(rupees(q.prompt.text)[0] as number);
      expect(num(answerText(q)), `seed ${seed}`).toBe((col(q, 1)[row] as number) - (col(q, 2)[row] as number));
      expect(num(keyText(q)), `seed ${seed}`).toBe(col(q, 1)[row]);
    }
  });

  it('the dominant firm’s best price has one top profit, and it is not at the edge of the table', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E11.leader-best-price', seed);
      const [prices, market, fringe] = [col(q, 0), col(q, 1), col(q, 2)] as [number[], number[], number[]];
      const cost = rupees(q.prompt.text)[0] as number;
      const profit = prices.map((p, i) => ((market[i] as number) - (fringe[i] as number)) * (p - cost));
      const best = bestAt(profit) as number;
      expect(best, `seed ${seed}`).toBeGreaterThan(0);
      expect(best, `seed ${seed}`).toBeLessThan(4);
      expect(num(answerText(q)), `seed ${seed}`).toBe(profit[best]);
    }
  });

  it('the dilemma has one equilibrium, both cutting, below the joint best; no firm is ever indifferent', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = mcq('E11.nash-in-table', seed);
      const g = gameOf(q);
      expect(nashCells(g), `seed ${seed}`).toEqual([[1, 1]]);
      expect(jointAt(g, 0, 0), `seed ${seed}`).toBeGreaterThan(jointAt(g, 1, 1));
      expect(answerText(q).match(/Cut price/g), `seed ${seed}`).toHaveLength(2);
      expect(keyText(q).match(/Keep price/g), `seed ${seed}`).toHaveLength(2);
    }
  });

  it('with one dominant strategy the answer is that strategy and the rival’s best reply', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = mcq('E11.one-dominant-strategy', seed);
      const g = gameOf(q);
      const cells = nashCells(g);
      expect(cells, `seed ${seed}`).toHaveLength(1);
      expect(dominantA(g), `seed ${seed}`).toBe(cells[0]?.[0]);
      expect(dominantB(g), `seed ${seed}`).toBeNull();
      for (const row of g.a) expect(row[0], `seed ${seed}`).not.toBe(row[1]);
      expect(g.a[0][0], `seed ${seed}`).not.toBe(g.a[1][0]);
      expect(g.a[0][1], `seed ${seed}`).not.toBe(g.a[1][1]);
      expect(g.b[0][0], `seed ${seed}`).not.toBe(g.b[0][1]);
      expect(g.b[1][0], `seed ${seed}`).not.toBe(g.b[1][1]);
    }
  });

  // ------------------------------------------------------------ option spread over 300 seeds per template

  it('every wrong figure keeps the minimum gap from the answer and stays within ten times it', () => {
    for (const id of FIGURES) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = mcq(id, seed);
        const answer = num(answerText(q));
        const gap = Math.max(2, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) expect(Math.abs((values[i] as number) - (values[j] as number)), `${id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
        }
        for (const v of values) {
          expect(v, `${id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(v, `${id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('the correct figure does not sit in one place among the sorted options', () => {
    for (const id of FIGURES) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = mcq(id, seed);
        const answer = num(answerText(q));
        const place = q.options.filter((o) => num(o.text) < answer).length;
        tally[place] = (tally[place] ?? 0) + 1;
      }
      expect(Math.max(...tally) / 300, `${id} ${tally.join('/')}`).toBeLessThanOrEqual(0.8);
    }
  });
});
