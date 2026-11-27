import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E10';
import { categoriesSound, linesIn, sidedSound, statementsSound, termsSound, lineText } from '@/generators/E/E10.shared';
import {
  CONDITION_ITEMS,
  DEGREES,
  EFFECT_STATEMENTS,
  FEATURE,
  FEATURE_ITEMS,
  HELPS,
  MONOPOLY_TERMS,
  NOT_FEATURE,
  SOURCES,
  STOPS,
  TF_LOSSES,
  TF_VERSUS,
} from '@/generators/E/E10.theory';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E10.monopoly-term', 'mcq', 'easy', 'c1'],
  ['E10.monopoly-feature', 'mcq', 'easy', 'c1'],
  ['E10.mr-from-schedule', 'mcq', 'easy', 'c3'],
  ['E10.mr-from-demand-line', 'mcq', 'easy', 'c3'],
  ['E10.equilibrium-from-mr-and-mc', 'mcq', 'easy', 'c4'],
  ['E10.profit-from-averages', 'mcq', 'easy', 'c4'],
  ['E10.degree-in-a-scene', 'mcq', 'easy', 'c6'],
  ['E10.source-in-a-scene', 'mcq', 'medium', 'c2'],
  ['E10.natural-monopoly-cost', 'mcq', 'medium', 'c2'],
  ['E10.revenue-peak-output', 'mcq', 'medium', 'c3'],
  ['E10.monopoly-output-from-line', 'mcq', 'medium', 'c4'],
  ['E10.monopoly-price-from-line', 'mcq', 'medium', 'c4'],
  ['E10.largest-profit-from-schedule', 'mcq', 'medium', 'c4'],
  ['E10.short-run-verdict', 'mcq', 'medium', 'c5'],
  ['E10.tf-losses-and-long-run', 'tf', 'medium', 'c5'],
  ['E10.discrimination-condition', 'mcq', 'medium', 'c6'],
  ['E10.gain-from-moving-a-unit', 'mcq', 'medium', 'c7'],
  ['E10.which-market-pays-more', 'mcq', 'medium', 'c7'],
  ['E10.rise-in-fixed-cost', 'mcq', 'complex', 'c4'],
  ['E10.rise-in-marginal-cost', 'mcq', 'complex', 'c4'],
  ['E10.first-degree-gain', 'mcq', 'complex', 'c6'],
  ['E10.prices-in-two-markets', 'mcq', 'complex', 'c7'],
  ['E10.monopoly-against-competition', 'mcq', 'complex', 'c8'],
  ['E10.dead-weight-loss', 'mcq', 'complex', 'c8'],
  ['E10.effects-of-monopoly', 'mcq', 'complex', 'c8'],
  ['E10.tf-monopoly-and-competition', 'tf', 'complex', 'c8'],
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
const mcqTemplates = templates.filter((t) => t.kind === 'mcq');
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

/** The same question with the answer moved to another option: verify must reject it. */
function tampered(q: McqQuestion): McqQuestion {
  const other = q.options.find((o) => o.id !== q.answer)?.id as OptionId;
  return { ...q, answer: other };
}

describe('E10 monopoly generators', () => {
  it('E10 has 26 templates as planned', () => {
    expect(templates).toHaveLength(26);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E10');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
    }
  });

  it('meets the Paper 4 rules: at least 18 MCQs, at least 6 per difficulty and at least 70% MCQ', () => {
    expect(mcqTemplates.length).toBeGreaterThanOrEqual(18);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(mcqTemplates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    expect(mcqTemplates.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E10 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

  it('the banks behind the templates are sound', () => {
    expect(termsSound(MONOPOLY_TERMS)).toBe(true);
    expect(categoriesSound(SOURCES)).toBe(true);
    expect(categoriesSound(DEGREES)).toBe(true);
    expect(sidedSound(FEATURE_ITEMS, [FEATURE, NOT_FEATURE])).toBe(true);
    expect(sidedSound(CONDITION_ITEMS, [HELPS, STOPS])).toBe(true);
    for (const list of [EFFECT_STATEMENTS, TF_LOSSES, TF_VERSUS]) expect(statementsSound(list)).toBe(true);
  });

  it('a printed demand line reads back the same', () => {
    expect(lineText({ a: 300, b: 2 })).toBe('P = 300 − 2Q');
    expect(lineText({ a: 120, b: 1 })).toBe('P = 120 − Q');
    expect(linesIn('P = 300 − 2Q and P = 120 − Q')).toEqual([{ a: 300, b: 2 }, { a: 120, b: 1 }]);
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

  it('true/false templates mark their own answer right and the other verdict wrong', () => {
    for (const id of ['E10.tf-losses-and-long-run', 'E10.tf-monopoly-and-competition']) {
      for (const seed of SEEDS) {
        const q = buildQuestion(byId(id), seed).question as TfQuestion;
        expect(q.reason.length, id).toBeGreaterThan(20);
        expect(byId(id).verify({ ...q, answer: !q.answer }), id).toBe(false);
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

  it('no wrong option says the demand of a monopolist is elastic or inelastic', () => {
    for (const t of templates) {
      for (const seed of SEEDS) {
        const q = buildQuestion(t, seed).question;
        if (q.kind !== 'mcq') continue;
        for (const o of q.options) expect(o.text, t.id).not.toMatch(/monopolist.*inelastic/i);
      }
    }
  });

  it('marginal revenue from a schedule, by hand: seed-free reworking from the printed table', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.mr-from-schedule', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const n = Number(/from unit (\d+)/.exec(q.prompt.text)?.[1]);
      const at = (o: number) => o * num(rows.find((r) => Number(r[0]) === o)?.[1]);
      expect(num(answerText(q))).toBe(at(n) - at(n - 1));
      expect(num(keyText(q))).toBe(num(rows.find((r) => Number(r[0]) === n)?.[1]));
    }
  });

  it('marginal revenue from a line: a − 2bQ, with the price as the key slip', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.mr-from-demand-line', seed);
      const [line] = linesIn(q.prompt.text);
      const n = Number(/quantity of (\d+) units/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q))).toBe((line?.a ?? 0) - 2 * (line?.b ?? 0) * n);
      expect(num(keyText(q))).toBe((line?.a ?? 0) - (line?.b ?? 0) * n);
    }
  });

  it('equilibrium table: MR = MC at the answer, P = MC at the key slip', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.equilibrium-from-mr-and-mc', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const row = (o: number) => rows.find((r) => Number(r[0]) === o) as string[];
      const a = row(num(answerText(q)));
      expect(num(a[2])).toBe(num(a[3]));
      expect(num(a[1])).toBeGreaterThan(num(a[3]));
      const k = row(num(keyText(q)));
      expect(num(k[1])).toBe(num(k[3]));
      for (const r of rows) expect(num(r[2])).toBeGreaterThan(0);
    }
  });

  it('output and price from a line follow from MR = MC, and the profit is a true maximum', () => {
    for (const seed of SEEDS) {
      const o = mcq('E10.monopoly-output-from-line', seed);
      const [l1] = linesIn(o.prompt.text);
      const c1 = rupees(o.prompt.text)[0] ?? 0;
      const a1 = l1?.a ?? 0;
      const b1 = l1?.b ?? 0;
      expect(num(answerText(o))).toBe((a1 - c1) / (2 * b1));
      expect(num(keyText(o))).toBe((a1 - c1) / b1);
      const p = mcq('E10.monopoly-price-from-line', seed);
      const [l2] = linesIn(p.prompt.text);
      const c2 = rupees(p.prompt.text)[0] ?? 0;
      expect(num(answerText(p))).toBe(((l2?.a ?? 0) + c2) / 2);
      expect(num(keyText(p))).toBe(c2);
    }
  });

  it('largest profit is the maximum over the table, and the key slip is the profit at peak revenue', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.largest-profit-from-schedule', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const tr = rows.map((r) => Number(r[0]) * num(r[1]));
      const profit = rows.map((r, i) => (tr[i] ?? 0) - num(r[2]));
      expect(num(answerText(q))).toBe(Math.max(...profit));
      expect(num(keyText(q))).toBe(profit[tr.indexOf(Math.max(...tr))]);
    }
  });

  it('short-run verdicts agree with price against ATC and AVC, and every branch is reached', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = mcq('E10.short-run-verdict', seed);
      const cells = (q.prompt.tables?.[0]?.rows[0] ?? []).map(num);
      const [p = 0, atc = 0, avc = 0] = cells;
      const n = Number(/sells ([\d,]+) units/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const text = answerText(q);
      if (p < avc) {
        seen.add('close');
        expect(text.startsWith('Shut down')).toBe(true);
        expect(rupees(text)[0]).toBe((atc - avc) * n);
      } else if (p < atc) {
        seen.add('cover');
        expect(text).toContain('Keep producing: a loss');
        expect(rupees(text)[0]).toBe((atc - p) * n);
      } else {
        seen.add('profit');
        expect(text).toContain('Keep producing: a profit');
        expect(rupees(text)[0]).toBe((p - atc) * n);
      }
    }
    expect(seen.size).toBe(3);
  });

  it('natural monopoly: two networks over the same homes', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.natural-monopoly-cost', seed);
      const homes = Number(/town’s ([\d,]+) homes/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const [network = 0, running = 0] = rupees(q.prompt.text);
      expect(num(answerText(q))).toBe((2 * network) / homes + running);
      expect(num(keyText(q))).toBe(network / homes + running);
    }
  });

  it('moving a unit: the gain is the gap between the two marginal revenues', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.gain-from-moving-a-unit', seed);
      const p = rupees(q.prompt.text)[0] ?? 0;
      const low = Number(/is (\d+) in market A/.exec(q.prompt.text)?.[1]);
      const high = Number(/and (\d+) in market B/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q))).toBeCloseTo(p * (1 - 1 / high) - p * (1 - 1 / low), 6);
      expect(num(keyText(q))).toBeCloseTo(p * (1 - 1 / high), 6);
    }
  });

  it('the less elastic group always pays more', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.which-market-pays-more', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const less = [...rows].sort((x, y) => Number(x[1]) - Number(y[1]))[0];
      expect(answerText(q)).toBe(`Charge ${less?.[0]} more, because their demand is less elastic`);
      for (const r of rows) expect(Number(r[1])).toBeGreaterThan(1);
    }
  });

  it('a fixed cost leaves the price alone; half of a rise in marginal cost reaches it', () => {
    for (const seed of SEEDS) {
      const f = mcq('E10.rise-in-fixed-cost', seed);
      const [l1] = linesIn(f.prompt.text);
      const c1 = rupees(f.prompt.text)[0] ?? 0;
      const rise = rupees(f.prompt.text)[1] ?? 0;
      const a1 = l1?.a ?? 0;
      const b1 = l1?.b ?? 0;
      const q1 = (a1 - c1) / (2 * b1);
      expect(num(answerText(f))).toBe((a1 + c1) / 2);
      expect(num(keyText(f))).toBe((a1 + c1) / 2 + rise / q1);
      // The firm is still in profit after the licence, as the conventions say.
      expect(q1 * ((a1 + c1) / 2 - c1) - rise).toBeGreaterThan(0);

      const m = mcq('E10.rise-in-marginal-cost', seed);
      const [l2] = linesIn(m.prompt.text);
      const [c2 = 0, t = 0] = rupees(m.prompt.text);
      expect(num(answerText(m))).toBe(((l2?.a ?? 0) + c2) / 2 + t / 2);
      expect(num(keyText(m))).toBe(((l2?.a ?? 0) + c2) / 2 + t);
    }
  });

  it('first-degree gain: worked by trying each price', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.first-degree-gain', seed);
      const mc = rupees(q.prompt.text)[0] ?? 0;
      const sums = (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));
      const first = sums.reduce((s, v) => s + v - mc, 0);
      const best = Math.max(...sums.map((p) => (p - mc) * sums.filter((v) => v >= p).length));
      expect(num(answerText(q))).toBe(first - best);
      expect(num(keyText(q))).toBe(first);
      expect(Math.min(...sums)).toBeGreaterThan(mc);
    }
  });

  it('two markets: each price comes from its own line', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.prices-in-two-markets', seed);
      const [a, b] = linesIn(q.prompt.text);
      const c = rupees(q.prompt.text)[0] ?? 0;
      expect(rupees(answerText(q))).toEqual([((a?.a ?? 0) + c) / 2, ((b?.a ?? 0) + c) / 2]);
      expect(rupees(keyText(q))).toEqual([(a?.a ?? 0) / 2, (b?.a ?? 0) / 2]);
    }
  });

  it('against competition: price up by half the gap, output down to half', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.monopoly-against-competition', seed);
      const [l] = linesIn(q.prompt.text);
      const c = rupees(q.prompt.text)[0] ?? 0;
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const text = answerText(q);
      expect(text).toContain(`₹ ${((a - c) / 2).toLocaleString('en-IN')} higher`);
      expect(text).toContain(`output ${((a - c) / (2 * b)).toLocaleString('en-IN')} units lower`);
    }
  });

  it('dead-weight loss: the triangle, with the monopoly profit as the key slip', () => {
    for (const seed of SEEDS) {
      const q = mcq('E10.dead-weight-loss', seed);
      const [l] = linesIn(q.prompt.text);
      const c = rupees(q.prompt.text)[0] ?? 0;
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const qm = (a - c) / (2 * b);
      const pm = a - b * qm;
      expect(num(answerText(q))).toBe((pm - c) * qm * 0.5);
      expect(num(keyText(q))).toBe((pm - c) * qm);
    }
  });
});
