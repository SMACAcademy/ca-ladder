import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q07';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const PLAN: [string, Difficulty, string][] = [
  ['Q07.bond-terms', 'easy', 'c1'],
  ['Q07.bond-yearly-interest', 'easy', 'c1'],
  ['Q07.bond-premium-or-discount', 'easy', 'c1'],
  ['Q07.bond-price-two-year', 'easy', 'c2'],
  ['Q07.emi-interest-in-first-instalment', 'easy', 'c4'],
  ['Q07.why-interest-is-charged', 'easy', 'c5'],
  ['Q07.rate-words', 'easy', 'c5'],
  ['Q07.real-rate', 'easy', 'c5'],
  ['Q07.cagr-two-years', 'easy', 'c6'],
  ['Q07.lease-terms', 'easy', 'c7'],
  ['Q07.scrap-value-at-end-of-life', 'easy', 'c8'],
  ['Q07.bond-price-when-rate-changes', 'medium', 'c1'],
  ['Q07.bond-price-from-factors', 'medium', 'c2'],
  ['Q07.emi-monthly-after-down-payment', 'medium', 'c3'],
  ['Q07.emi-total-interest', 'medium', 'c3'],
  ['Q07.emi-principal-in-first-instalment', 'medium', 'c4'],
  ['Q07.emi-interest-in-second-instalment', 'medium', 'c4'],
  ['Q07.real-rate-from-effective', 'medium', 'c5'],
  ['Q07.cagr-investment', 'medium', 'c6'],
  ['Q07.cagr-from-yearly-figures', 'medium', 'c6'],
  ['Q07.cagr-forecast', 'medium', 'c6'],
  ['Q07.lease-favourable-to-lessor', 'medium', 'c7'],
  ['Q07.lease-or-buy', 'medium', 'c7'],
  ['Q07.depreciation-charge-in-a-year', 'medium', 'c8'],
  ['Q07.bond-price-half-yearly', 'complex', 'c2'],
  ['Q07.bond-buy-at-market-price', 'complex', 'c2'],
  ['Q07.loan-years-to-clear-by-log', 'complex', 'c3'],
  ['Q07.emi-principal-in-third-instalment', 'complex', 'c4'],
  ['Q07.real-return-compare-deposits', 'complex', 'c5'],
  ['Q07.cagr-against-average', 'complex', 'c6'],
  ['Q07.lease-rental-to-recover-cost', 'complex', 'c7'],
  ['Q07.asset-life-by-log', 'complex', 'c8'],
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
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const cells = (q: McqQuestion, row = 0, t = 0) => (q.prompt.tables?.[t]?.rows[row] ?? []).map(num);

describe('Q07 bonds, EMI, returns and CAGR generators', () => {
  it('has the planned templates', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      expect(byId(id)).toMatchObject({ kind: 'mcq', difficulty, conceptId, topicId: 'Q07', marks: 1 });
    }
  });

  it('all templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 60_000);

  it('every option list has 4 distinct options, one key mistake and a mistake for each wrong option', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      expect(q.errors.filter((e) => e.key === true), where).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      expect(mark(q, { kind: 'mcq', option: q.answer }), `${t.id} ${seed}`).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      expect(mark(q, { kind: 'mcq', option: key?.value as OptionId }).feedback?.mistake).toBe(key?.mistake);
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

  it('the correct answer is not always in the same place among sorted figures', () => {
    const figures = PLAN.map(([id]) => id).filter((id) => /price-two-year|from-factors|half-yearly|emi-monthly|total-interest|cagr-|real-rate$|recover-cost|scrap|charge-in/.test(id));
    for (const id of figures) {
      const ranks = new Set<number>();
      for (let seed = 1; seed <= 100; seed++) {
        const q = build(id, seed);
        const a = num(answerText(q));
        ranks.add(q.options.filter((o) => num(o.text) < a).length);
      }
      expect(ranks.size, id).toBeGreaterThan(1);
    }
  });

  it('every decision question asks for the decision and the figure', () => {
    for (const id of ['Q07.bond-buy-at-market-price', 'Q07.lease-favourable-to-lessor', 'Q07.lease-or-buy', 'Q07.bond-price-when-rate-changes', 'Q07.real-return-compare-deposits']) {
      for (let seed = 1; seed <= 20; seed++) expect(build(id, seed).prompt.text, id).toMatch(/what is|by how much|and which|and should/i);
    }
  });

  it('real rates always print the subtraction rule, so no second answer stands', () => {
    for (const id of ['Q07.real-rate', 'Q07.real-rate-from-effective', 'Q07.real-return-compare-deposits']) {
      for (let seed = 1; seed <= 20; seed++) expect(build(id, seed).conventions.join(' '), id).toMatch(/−.*inflation rate/);
    }
  });

  it('a CAGR question beyond a square root prints the root a calculator cannot take', () => {
    for (const id of ['Q07.cagr-investment', 'Q07.cagr-from-yearly-figures']) {
      for (let seed = 1; seed <= 30; seed++) expect(build(id, seed).prompt.text, id).toMatch(/\^\(1\/\d\) = \d\.\d{4}/);
    }
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('Q07.cagr-against-average', seed);
      if ((q.prompt.tables?.[0]?.head.length ?? 0) === 4) expect(q.prompt.text).toMatch(/\^\(1\/3\) = /);
    }
  });

  it('a question with a table of logs prints every log it needs', () => {
    for (const id of ['Q07.loan-years-to-clear-by-log', 'Q07.asset-life-by-log']) {
      for (let seed = 1; seed <= 30; seed++) expect([...build(id, seed).prompt.text.matchAll(/log [\d.]+ = −?\d\.\d{4}/g)], id).toHaveLength(2);
    }
  });

  // ------------------------------------------------------------ hand computations from the printed question

  it('bond-price-two-year agrees with a hand calculation', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q07.bond-price-two-year', seed);
      const [face = 0, c = 0] = cells(q);
      const d1 = cells(q, 0, 1)[1] ?? 0;
      const d2 = cells(q, 1, 1)[1] ?? 0;
      const coupon = (face * c) / 100;
      expect(num(answerText(q))).toBe(Math.round(coupon * d1 + (coupon + face) * d2));
    }
  });

  it('the first month of an EMI splits into interest on the whole loan and the rest', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q07.emi-interest-in-first-instalment', seed);
      const [loan = 0, r = 0] = cells(q);
      expect(num(answerText(q))).toBe(Math.round((loan * r) / 1200));
      const p = build('Q07.emi-principal-in-first-instalment', seed);
      const [L = 0, R = 0, , E = 0] = cells(p);
      expect(num(answerText(p))).toBe(Math.round(E - (L * R) / 1200));
    }
  });

  it('a worked EMI clears its loan', () => {
    // ₹ 3,00,000 at 12% over 24 months: the instalment 14,122 leaves about nothing after 24 months.
    let balance = 300000;
    for (let k = 0; k < 24; k++) balance = balance * 1.01 - 14122;
    expect(Math.abs(balance)).toBeLessThan(20);
  });

  it('cagr-two-years is the rate that grows the first figure into the second', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build('Q07.cagr-two-years', seed);
      const [a, b] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1]));
      const g = num(answerText(q));
      expect(((a as number) * (1 + g / 100) ** 2) / (b as number)).toBeCloseTo(1, 6);
    }
  });

  it('no question reuses the figures of a published example', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = build('Q07.bond-price-from-factors', seed);
      const [face, c, y, n] = cells(q);
      expect([face, c, y, n]).not.toEqual([1000, 10, 14, 3]);
      expect(build('Q07.loan-years-to-clear-by-log', seed).prompt.text).not.toMatch(/at 5% a year.*log 2 =/);
    }
  });

  it('a one-sided lease answer follows the stated rule', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('Q07.lease-or-buy', seed);
      const [price = 0] = cells(q);
      const pv = num(/₹ [\d,]+/.exec(answerText(q))?.[0]?.replace('₹ ', ''));
      expect(answerText(q).startsWith(pv < price ? 'Lease' : 'Buy')).toBe(true);
    }
  });
});
