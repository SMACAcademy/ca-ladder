/**
 * Examiner probe for E22. The two figure templates are recomputed from the printed question alone for
 * seeds 1000 to 1400, every wrong option matched to its named slip, and every branch of the stake
 * template is forced. The recognition banks are driven until every scene, item, statement and case has
 * been served, with the checks that keep a second defensible answer out: a mode or motive that also
 * fits a scene is never offered with it. The rule's wording and the two figure hand-written questions
 * are checked too.
 */
import { describe, expect, it } from 'vitest';
import { factEntry } from '@/content/facts';
import { pack } from '@/content/E/E22.pack';
import type { McqQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E22';
import { BENEFIT_STATEMENTS, FDI_EFFECTS, HOST_FACTORS, INDIA_CASES, INDIA_TF, MOTIVES, MOTIVE_CASES, PROBLEMS, PROBLEM_CASES } from '@/generators/E/E22.effects';
import { CAPITAL_FLOWS, FDI_BASICS_TF, FDI_FPI_CASES, FDI_FPI_ITEMS, KIND_SCENES, MODE_SCENES, ROW_DEPOSITS, ROW_EQUITY, ROW_LOANS, ROW_PORTFOLIO, ROW_REINVESTED } from '@/generators/E/E22.forms';
import { LINE_RULE } from '@/generators/E/E22.shared';
import type { Category } from '@/generators/E/E01.shared';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const BANK_SEEDS = Array.from({ length: 1500 }, (_, i) => 1000 + i);
const LINE = 10;

function byId(id: string) {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const mcq = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const tf = (id: string, seed: number) => buildQuestion(byId(id), seed).question as TfQuestion;
const num = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const wrongTexts = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
const mistakeOf = (q: McqQuestion, text: string) => q.errors.find((e) => e.value === q.options.find((o) => o.text === text)?.id)?.mistake ?? '';
const pct = (n: number) => `${n.toFixed(2)}%`;
const crore = (t: string | undefined) => num(/₹ ([\d,]+) crore/.exec(t ?? '')?.[1]);

describe('E22 examiner probe', () => {
  it('the rule is printed as it stands, with its date', () => {
    expect(factEntry('fdiListedStakeMinPct', '2026-10-30')).toEqual({ from: '2019-10-17', value: LINE });
    expect(LINE_RULE).toContain('17 October 2019');
    expect(LINE_RULE).toContain(`${LINE}% or more of the post-issue paid-up equity capital, on a fully diluted basis, of a listed Indian company`);
  });

  it('stake-after-issue: every answer and slip recomputed from the printed figures, every branch seen', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = mcq('E22.stake-after-issue', seed);
      const before = num(/has ([\d,]+) equity shares/.exec(q.prompt.text)?.[1]);
      const issued = num(/further ([\d,]+) equity shares/.exec(q.prompt.text)?.[1]);
      expect(q.prompt.text).toContain('held none before');
      const stake = (issued / (before + issued)) * 100;
      const pre = (issued / before) * 100;
      const cls = (s: number) => (s >= LINE ? 'foreign direct investment' : 'foreign portfolio investment');
      const other = (s: number) => (s >= LINE ? 'foreign portfolio investment' : 'foreign direct investment');
      const show = (s: number, c: string) => `${pct(s)} of the equity: ${c}`;
      expect(answerOf(q)).toBe(show(stake, cls(stake)));
      expect(wrongTexts(q).sort()).toEqual([show(stake, other(stake)), show(pre, cls(pre)), show(100 - stake, cls(100 - stake))].sort());
      expect(mistakeOf(q, show(pre, cls(pre)))).toBe('Divided by the shares before the issue.');
      if (Math.abs(stake - LINE) < 1e-9) seen.add('on the line');
      else if (stake > LINE) seen.add('above');
      else seen.add(pre >= LINE ? 'between the bases' : 'below');
      if (Math.abs(stake - LINE) >= 1e-9) expect(Math.abs(stake - LINE)).toBeGreaterThanOrEqual(0.1);
    }
    expect([...seen].sort()).toEqual(['above', 'below', 'between the bases', 'on the line']);
  });

  it('fdi-from-components: the sum and every slip recomputed from the printed table', () => {
    for (const seed of SEEDS) {
      const q = mcq('E22.fdi-from-components', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const v = (label: string) => crore(rows.find((r) => r[0] === label)?.[1]);
      const [e, r, l, p, d] = [v(ROW_EQUITY), v(ROW_REINVESTED), v(ROW_LOANS), v(ROW_PORTFOLIO), v(ROW_DEPOSITS)];
      const a = e + r + l;
      expect(crore(answerOf(q))).toBe(a);
      const slips = new Map<number, string[]>();
      const add = (n: number, m: string) => slips.set(n, [...(slips.get(n) ?? []), m]);
      add(e, 'Counted only fresh equity.');
      add(e + r, 'Left out the intra-company loans.');
      add(e + l, 'Left out the reinvested earnings.');
      add(a + p, 'Added the portfolio purchases.');
      add(a + p + d, 'Added every row.');
      for (const t of wrongTexts(q)) expect(slips.get(crore(t)), `${seed} ${t}`).toContain(mistakeOf(q, t));
      expect(wrongTexts(q).map(crore)).toContain(e);
    }
  });

  const served = (id: string, text: (q: McqQuestion) => string) => {
    const out = new Set<string>();
    for (const seed of BANK_SEEDS) out.add(text(mcq(id, seed)));
    return out;
  };

  it('every scene of the scene banks is served, and a category that also fits is never offered', () => {
    const banks: [string, Category[]][] = [
      ['E22.capital-flow-scene', CAPITAL_FLOWS],
      ['E22.fdi-kind-scene', KIND_SCENES],
      ['E22.fdi-mode-scene', MODE_SCENES],
      ['E22.fdi-motive-scene', MOTIVES],
      ['E22.fdi-problem-scene', PROBLEMS],
    ];
    for (const [id, bank] of banks) {
      const got = new Set<string>();
      for (const seed of BANK_SEEDS) {
        const q = mcq(id, seed);
        const scene = q.prompt.text.split('\n\n')[0] ?? '';
        got.add(scene);
        const owner = bank.find((c) => c.scenes.includes(scene));
        expect(answerOf(q)).toBe(owner?.name);
        for (const barred of owner?.alsoFits ?? []) expect(q.options.map((o) => o.text)).not.toContain(barred);
      }
      for (const s of bank.flatMap((c) => c.scenes)) expect(got.has(s), s).toBe(true);
    }
  });

  it('every item, statement and case of the other banks is served', () => {
    const items = served('E22.fdi-or-fpi', answerOf);
    for (const x of FDI_FPI_ITEMS) expect(items.has(x.text), x.text).toBe(true);
    const hosts = served('E22.attracts-or-discourages', answerOf);
    for (const x of HOST_FACTORS) expect(hosts.has(x.text), x.text).toBe(true);
    const effects = served('E22.benefit-or-problem', answerOf);
    for (const x of FDI_EFFECTS) expect(effects.has(x.text), x.text).toBe(true);
    const claims = served('E22.benefit-statements', answerOf);
    for (const x of BENEFIT_STATEMENTS) expect(claims.has(x.text), x.text).toBe(true);
    const fixed: [string, typeof FDI_FPI_CASES][] = [
      ['E22.fdi-fpi-reasoning', FDI_FPI_CASES],
      ['E22.fdi-motive-reasoning', MOTIVE_CASES],
      ['E22.fdi-problem-reasoning', PROBLEM_CASES],
      ['E22.india-fdi-reasoning', INDIA_CASES],
    ];
    for (const [id, cases] of fixed) {
      const got = served(id, answerOf);
      for (const c of cases) expect(got.has(c.correct), c.correct).toBe(true);
    }
    const tfs: [string, typeof FDI_BASICS_TF][] = [
      ['E22.tf-fdi-basics', FDI_BASICS_TF],
      ['E22.tf-india-routes', INDIA_TF],
    ];
    for (const [id, list] of tfs) {
      const got = new Set<string>();
      for (const seed of BANK_SEEDS) {
        const q = tf(id, seed);
        const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
        got.add(quoted);
        expect(q.answer).toBe(list.find((s) => s.text === quoted)?.truth);
      }
      for (const s of list) expect(got.has(s.text), s.text).toBe(true);
    }
  });

  it('the figure hand-written questions recompute', () => {
    const hw = (n: string) => pack.handwritten.find((q) => q.id === `hw:E22:${n}`) as McqQuestion;
    const q4 = hw('04');
    const [held, total] = [300000, 4000000];
    expect(q4.prompt.text).toContain('that held no shares');
    expect(answerOf(q4)).toBe(`${pct((held / total) * 100)}: foreign portfolio investment`);
    const q4options = q4.options.map((o) => o.text);
    expect(q4options).toContain(`${pct((held / total) * 100)}: foreign direct investment`);
    expect(q4options).toContain(`${(total / held).toFixed(2)}%: foreign direct investment`);
    expect(q4options).toContain(`${pct((held / (total - held)) * 100)}: foreign portfolio investment`);
    const q11 = hw('11');
    expect(answerOf(q11)).toBe(`Net inflow of ₹ ${500 - 180 - 120} crore`);
    expect(q11.options.map((o) => o.text).sort()).toEqual([500, 500 - 180, 500 - 120, 200].map((n) => `Net inflow of ₹ ${n} crore`).sort());
  });
});
