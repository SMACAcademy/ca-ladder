import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, Question, QuestionKind, TfQuestion } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E16';
import { BUDGET_FACTS, BUDGET_STEPS, BUDGET_TERMS } from '@/generators/E/E16.budget';
import { CAT_PHRASE, ITEMS, rightReason, type Cat } from '@/generators/E/E16.classify';
import { DEBT_FACTS, DEBT_ITEMS, DEBT_TERMS } from '@/generators/E/E16.debt';
import { DEFICIT_TERMS, drawBudget } from '@/generators/E/E16.deficits';
import { FRBM_BASICS, FRBM_FACTS, FRBM_SCENARIOS } from '@/generators/E/E16.frbm';
import { fiscalDeficit, primaryDeficit, revenueDeficit, spendingMultiplier, taxMultiplier } from '@/generators/E/E16.math';
import {
  CROWDING_CONDITIONS,
  CROWDING_FACTS,
  CROWDING_ITEMS,
  MEASURES,
  OBJECTIVES,
  STABILISERS,
  STABILISER_FACTS,
  STABILISER_ITEMS,
} from '@/generators/E/E16.policy';
import { categoriesSound, fixedItemsSound, type FixedTf, type Term } from '@/generators/E/E16.shared';
import { makeRng } from '@/generators/rng';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E16.budget-term', 'mcq', 'easy', 'c1'],
  ['E16.which-item-is-in-class', 'mcq', 'easy', 'c2'],
  ['E16.revenue-deficit', 'mcq', 'easy', 'c3'],
  ['E16.fiscal-deficit-simple', 'mcq', 'easy', 'c3'],
  ['E16.primary-from-fiscal', 'mcq', 'easy', 'c3'],
  ['E16.deficit-meaning', 'mcq', 'easy', 'c3'],
  ['E16.debt-term', 'mcq', 'easy', 'c4'],
  ['E16.policy-stance', 'mcq', 'easy', 'c5'],
  ['E16.frbm-basics', 'mcq', 'easy', 'c8'],
  ['E16.tf-budget-process', 'tf', 'easy', 'c1'],
  ['E16.tf-classification', 'tf', 'easy', 'c2'],
  ['E16.budget-funds-and-devices', 'mcq', 'easy', 'c1'],
  ['E16.fiscal-policy-lag', 'mcq', 'easy', 'c5'],
  ['E16.budget-step', 'mcq', 'medium', 'c1'],
  ['E16.class-and-reason', 'mcq', 'medium', 'c2'],
  ['E16.revenue-expenditure-total', 'mcq', 'medium', 'c2'],
  ['E16.fiscal-deficit-table', 'mcq', 'medium', 'c3'],
  ['E16.primary-deficit-table', 'mcq', 'medium', 'c3'],
  ['E16.effective-revenue-deficit', 'mcq', 'medium', 'c3'],
  ['E16.debt-burden-and-management', 'mcq', 'medium', 'c4'],
  ['E16.fiscal-objective', 'mcq', 'medium', 'c5'],
  ['E16.automatic-or-discretionary', 'mcq', 'medium', 'c6'],
  ['E16.crowding-out', 'mcq', 'medium', 'c7'],
  ['E16.tf-public-debt', 'tf', 'medium', 'c4'],
  ['E16.tf-crowding-out', 'tf', 'medium', 'c7'],
  ['E16.capital-receipts-total', 'mcq', 'complex', 'c2'],
  ['E16.revenue-and-fiscal-deficit', 'mcq', 'complex', 'c3'],
  ['E16.deficit-share-of-gdp', 'mcq', 'complex', 'c3'],
  ['E16.capital-expenditure-from-deficits', 'mcq', 'complex', 'c3'],
  ['E16.fiscal-multiplier', 'mcq', 'complex', 'c5'],
  ['E16.stabiliser-at-work', 'mcq', 'complex', 'c6'],
  ['E16.crowding-out-conditions', 'mcq', 'complex', 'c7'],
  ['E16.frbm-at-work', 'mcq', 'complex', 'c8'],
  ['E16.tf-stabilisers', 'tf', 'complex', 'c6'],
  ['E16.tf-frbm', 'tf', 'complex', 'c8'],
];

/** MCQs whose options are a single rupee or percentage figure. */
const NUMERIC = new Set([
  'E16.revenue-deficit',
  'E16.fiscal-deficit-simple',
  'E16.primary-from-fiscal',
  'E16.revenue-expenditure-total',
  'E16.fiscal-deficit-table',
  'E16.primary-deficit-table',
  'E16.effective-revenue-deficit',
  'E16.capital-receipts-total',
  'E16.deficit-share-of-gdp',
  'E16.capital-expenditure-from-deficits',
  'E16.fiscal-multiplier',
]);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const mcq = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (list: Template[], fn: (t: Template, q: Question, seed: number) => void, seeds = 60) => {
  for (const t of list) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
/** First number in a string such as '₹ 1,20,000 crore' or '3.25%'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
/** The item table as label → amount. */
const itemMap = (q: Question) => new Map((q.prompt.tables?.[0]?.rows ?? []).map((r) => [r[0] ?? '', num(r[1])]));
const get = (m: Map<string, number>, label: string) => {
  const v = m.get(label);
  if (v === undefined) throw new Error(`no item ${label}`);
  return v;
};
const INT = 'Interest payments (part of revenue expenditure)';
const GRANTS = 'Grants for creation of capital assets (part of revenue expenditure)';

/** Templates corrected in the examiner's review (version 2). */
const REVISED = new Set([
  'E16.primary-from-fiscal',
  'E16.fiscal-deficit-simple',
  'E16.fiscal-deficit-table',
  'E16.primary-deficit-table',
  'E16.revenue-and-fiscal-deficit',
  'E16.deficit-share-of-gdp',
  'E16.frbm-basics',
  'E16.frbm-at-work',
  'E16.tf-frbm',
  'E16.class-and-reason',
]);

describe('E16 budget, public debt and fiscal policy generators', () => {
  it('E16 has 33 templates as planned', () => {
    expect(templates).toHaveLength(35);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E16');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
      expect(t.version, id).toBe(REVISED.has(id) ? 2 : 1);
    }
  });

  it('meets the Paper 4 rules: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E16 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('the data behind the recognition templates is sound', () => {
    expect(categoriesSound(BUDGET_STEPS)).toBe(true);
    expect(categoriesSound(OBJECTIVES)).toBe(true);
    for (const list of [DEBT_ITEMS, STABILISER_ITEMS, CROWDING_ITEMS, CROWDING_CONDITIONS, FRBM_BASICS, FRBM_SCENARIOS]) {
      expect(fixedItemsSound(list)).toBe(true);
    }
    const termsSound = (terms: Term[]) => {
      const names = new Set(terms.map((t) => t.term));
      return terms.every((t) => names.has(t.confused) && t.confused !== t.term) && new Set(terms.map((t) => t.definition)).size === terms.length;
    };
    for (const terms of [BUDGET_TERMS, DEBT_TERMS, DEFICIT_TERMS]) expect(termsSound(terms)).toBe(true);
    const tfSound = (list: FixedTf[]) => new Set(list.map((f) => f.statement)).size === list.length && list.some((f) => f.answer) && list.some((f) => !f.answer);
    for (const list of [BUDGET_FACTS, DEBT_FACTS, STABILISER_FACTS, CROWDING_FACTS, FRBM_FACTS]) expect(tfSound(list)).toBe(true);
    // Each measure's mirror is a measure of the opposite stance.
    for (const m of MEASURES) {
      const mirror = MEASURES.find((x) => x.text === m.mirror);
      expect(mirror?.expansionary, m.text).toBe(!m.expansionary);
    }
    expect(STABILISERS.filter((s) => s.automatic)).toHaveLength(4);
    expect(STABILISERS.filter((s) => !s.automatic)).toHaveLength(4);
  });

  it('classification items follow the liability-and-asset test', () => {
    const labels = new Set(ITEMS.map((i) => i.label));
    expect(labels.size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      if (i.cat === 'RR' || i.cat === 'RE') expect(i.test, i.label).toBe('neither');
      else expect(i.test, i.label).not.toBe('neither');
      if (i.confusedWith !== undefined) {
        expect(i.confusedWith, i.label).not.toBe(i.cat);
        expect(i.trap, i.label).toBeDefined();
      }
    }
    // Every class has at least one item that is often mistaken for it, so a key wrong option exists.
    for (const c of ['RR', 'CR', 'RE', 'CE'] as Cat[]) expect(ITEMS.some((i) => i.confusedWith === c), c).toBe(true);
    // The textbook classifications.
    const cat = (label: string) => ITEMS.find((i) => i.label === label)?.cat;
    expect(cat('Recovery of loans from state governments')).toBe('CR');
    expect(cat('Interest received on loans given to state governments')).toBe('RR');
    expect(cat('Grants to state governments for building schools')).toBe('RE');
    expect(cat('Interest paid on public debt')).toBe('RE');
    expect(cat('Repayment of a loan taken earlier')).toBe('CE');
    expect(cat('Loans given to state governments')).toBe('CE');
    expect(cat('Net collections under small savings schemes')).toBe('CR');
    expect(rightReason(ITEMS.find((i) => i.label === 'Repayment of a loan taken earlier') ?? ITEMS[0]!)).toMatch(/reduces the government’s liabilities/);
  });

  it('every MCQ shows its key mistake, has four distinct options and spreads the answer over the letters', () => {
    const mcqs = templates.filter((t) => t.kind === 'mcq');
    for (const t of mcqs) {
      const letters = new Map<string, number>();
      for (let seed = 1; seed <= 80; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(q.errors.filter((e) => e.key === true), `${t.id} ${seed}`).toHaveLength(1);
        expect(keyText(q), `${t.id} ${seed}`).not.toBe('');
        expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
        letters.set(q.answer, (letters.get(q.answer) ?? 0) + 1);
        const ok = mark(q, { kind: 'mcq', option: q.answer });
        expect(ok.correct, `${t.id} ${seed}`).toBe(true);
      }
      expect(letters.size, t.id).toBe(4);
    }
  });

  it('numeric options carry ₹ crore or a percentage and the answer is not always the largest or smallest', () => {
    for (const id of NUMERIC) {
      const places = new Set<number>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = mcq(id, seed);
        for (const o of q.options) expect(o.text, id).toMatch(id === 'E16.deficit-share-of-gdp' ? /^\d+\.\d{2}%$/ : /^₹ [\d,]+ crore$/);
        const sorted = q.options.map((o) => num(o.text)).sort((a, b) => a - b);
        places.add(sorted.indexOf(num(answerText(q))));
      }
      expect(places.size, id).toBeGreaterThanOrEqual(3);
    }
  });

  it('drawBudget keeps every deficit positive and borrowing below the fiscal deficit', () => {
    let built = 0;
    for (let s = 0; s < 400; s++) {
      const b = drawBudget(makeRng(`budget:${s}`));
      if (b === null) continue;
      built++;
      expect(revenueDeficit(b)).toBeGreaterThan(0);
      expect(fiscalDeficit(b)).toBeGreaterThan(b.mb);
      expect(primaryDeficit(b)).toBeGreaterThanOrEqual(5000);
    }
    expect(built).toBeGreaterThan(200);
  });

  it('revenue-deficit: revenue items only; key slip counts the recovery of loans as revenue', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E16.revenue-deficit', seed);
      const m = itemMap(q);
      const rd = get(m, 'Revenue expenditure') - get(m, 'Tax revenue') - get(m, 'Non-tax revenue');
      expect(num(answerText(q))).toBe(rd);
      expect(num(keyText(q))).toBe(rd - get(m, 'Recovery of loans'));
    }
  });

  it('fiscal-deficit-simple: key slip subtracts market borrowings', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E16.fiscal-deficit-simple', seed);
      const m = itemMap(q);
      const fd = get(m, 'Total expenditure') - get(m, 'Revenue receipts') - get(m, 'Recovery of loans') - get(m, 'Disinvestment proceeds');
      expect(num(answerText(q))).toBe(fd);
      expect(num(keyText(q))).toBe(fd - get(m, 'Market borrowings'));
    }
  });

  it('primary-from-fiscal: net interest comes out; the key slip takes out interest paid in full', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E16.primary-from-fiscal', seed);
      const m = itemMap(q);
      const fd = get(m, 'Fiscal deficit');
      const i = get(m, 'Interest payments');
      expect(num(answerText(q))).toBe(fd - (i - get(m, 'Interest received on loans given')));
      expect(num(keyText(q))).toBe(fd - i);
    }
  });

  it('fiscal and primary deficit tables: answers and key slips from the printed table', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const f = mcq('E16.fiscal-deficit-table', seed);
      const m = itemMap(f);
      const te = get(m, 'Revenue expenditure') + get(m, 'Capital expenditure');
      const fd = te - get(m, 'Tax revenue') - get(m, 'Non-tax revenue') - get(m, 'Recovery of loans') - get(m, 'Disinvestment proceeds');
      expect(num(answerText(f))).toBe(fd);
      expect(num(keyText(f))).toBe(fd - get(m, 'Market borrowings'));

      const p = mcq('E16.primary-deficit-table', seed);
      const n = itemMap(p);
      const fd2 = get(n, 'Revenue expenditure') + get(n, 'Capital expenditure') - get(n, 'Tax revenue') - get(n, 'Non-tax revenue') - get(n, 'Recovery of loans') - get(n, 'Disinvestment proceeds');
      expect(num(answerText(p))).toBe(fd2 - get(n, INT));
      expect(num(keyText(p))).toBe(fd2);
    }
  });

  it('effective-revenue-deficit: grants come out; key slip leaves them in', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E16.effective-revenue-deficit', seed);
      const m = itemMap(q);
      const rd = get(m, 'Revenue expenditure') - get(m, 'Tax revenue') - get(m, 'Non-tax revenue');
      expect(num(answerText(q))).toBe(rd - get(m, GRANTS));
      expect(num(keyText(q))).toBe(rd);
    }
  });

  it('revenue-and-fiscal-deficit: the pair; key slip moves the recovery of loans to revenue', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E16.revenue-and-fiscal-deficit', seed);
      const m = itemMap(q);
      const rd = get(m, 'Revenue expenditure') - get(m, 'Tax revenue') - get(m, 'Non-tax revenue');
      const fd = rd + get(m, 'Capital expenditure') - get(m, 'Recovery of loans') - get(m, 'Disinvestment proceeds');
      const nums = (s: string) => [...s.matchAll(/₹ ([\d,]+) crore/g)].map((x) => Number((x[1] ?? '').replace(/,/g, '')));
      expect(nums(answerText(q))).toEqual([rd, fd]);
      expect(nums(keyText(q))).toEqual([rd - get(m, 'Recovery of loans'), fd]);
    }
  });

  it('deficit-share-of-gdp: percentage of GDP to two decimals', () => {
    let primary = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E16.deficit-share-of-gdp', seed);
      const m = itemMap(q);
      const gdp = num(/is (₹ [\d,]+) crore\. What/.exec(q.prompt.text)?.[1]);
      const fd = get(m, 'Revenue expenditure') + get(m, 'Capital expenditure') - get(m, 'Tax revenue') - get(m, 'Non-tax revenue') - get(m, 'Recovery of loans') - get(m, 'Disinvestment proceeds');
      const isPrimary = q.prompt.text.includes('primary deficit as a percentage');
      if (isPrimary) primary++;
      const target = isPrimary ? fd - get(m, INT) : fd;
      expect(num(answerText(q))).toBe(roundTo((target / gdp) * 100, 2));
      expect(q.conventions).toContain('Round the percentage to two decimal places.');
      const key = isPrimary ? fd : fd - get(m, 'Market borrowings');
      expect(num(keyText(q))).toBe(roundTo((key / gdp) * 100, 2));
    }
    expect(primary).toBeGreaterThan(10);
    expect(primary).toBeLessThan(50);
  });

  it('capital-expenditure-from-deficits: rearranges the fiscal deficit', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E16.capital-expenditure-from-deficits', seed);
      const m = itemMap(q);
      const rd = get(m, 'Revenue expenditure') - get(m, 'Revenue receipts');
      const ce = get(m, 'Fiscal deficit') - rd + get(m, 'Recovery of loans') + get(m, 'Disinvestment proceeds');
      expect(num(answerText(q))).toBe(ce);
      expect(num(keyText(q))).toBe(get(m, 'Fiscal deficit') - rd);
    }
  });

  it('revenue-expenditure-total and capital-receipts-total add the right class', () => {
    const catOf = (label: string) => ITEMS.find((i) => i.label === label)?.cat;
    for (let seed = 1; seed <= 40; seed++) {
      const r = mcq('E16.revenue-expenditure-total', seed);
      let re = 0;
      for (const [label, v] of itemMap(r)) {
        expect(catOf(label), label).toBeDefined();
        if (catOf(label) === 'RE') re += v;
      }
      expect(num(answerText(r))).toBe(re);
      expect(num(keyText(r))).toBe(re - get(itemMap(r), 'Grants to state governments for building schools'));

      const c = mcq('E16.capital-receipts-total', seed);
      let crs = 0;
      for (const [label, v] of itemMap(c)) if (catOf(label) === 'CR') crs += v;
      expect(num(answerText(c))).toBe(crs);
      expect(num(keyText(c))).toBe(crs - get(itemMap(c), 'Recovery of loans from state governments'));
    }
  });

  it('fiscal-multiplier: spending, tax-cut and gap variants', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const q = mcq('E16.fiscal-multiplier', seed);
      const mpc100 = Math.round(Number(/MPC is (0\.\d+)/.exec(q.prompt.text)?.[1]) * 100);
      const amount = num(/₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1]);
      const k = spendingMultiplier(mpc100);
      const kt = taxMultiplier(mpc100);
      if (q.prompt.text.includes('raises its spending')) {
        seen.add('spend');
        expect(num(answerText(q))).toBe(Math.round(amount * k));
        expect(num(keyText(q))).toBe(Math.round(amount * kt));
      } else if (q.prompt.text.includes('cuts lump-sum taxes')) {
        seen.add('tax');
        expect(num(answerText(q))).toBe(Math.round(amount * kt));
        expect(num(keyText(q))).toBe(Math.round(amount * k));
      } else {
        seen.add('gap');
        expect(num(answerText(q))).toBe(Math.round(amount / k));
        expect(num(keyText(q))).toBe(Math.round((amount * mpc100) / 100));
      }
    }
    expect([...seen].sort()).toEqual(['gap', 'spend', 'tax']);
    expect(spendingMultiplier(75)).toBe(4);
    expect(taxMultiplier(75)).toBe(3);
  });

  it('which-item-is-in-class: exactly one option is in the class asked', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E16.which-item-is-in-class', seed);
      const target = (['RR', 'CR', 'RE', 'CE'] as Cat[]).find((c) => q.prompt.text.endsWith(` ${CAT_PHRASE[c]} of the government?`));
      const inClass = q.options.filter((o) => ITEMS.find((i) => i.label === o.text)?.cat === target);
      expect(inClass.map((o) => o.text)).toEqual([answerText(q)]);
      // The key wrong option is an item often mistaken for the class asked.
      expect(ITEMS.find((i) => i.label === keyText(q))?.confusedWith).toBe(target);
    }
  });

  it('policy-stance: expansionary in a slump, contractionary in a boom; key is the mirror', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E16.policy-stance', seed);
      const slump = /recession|falls short|Sales are falling/.test(q.prompt.text);
      const right = MEASURES.find((m) => m.text === answerText(q));
      expect(right?.expansionary).toBe(slump);
      expect(keyText(q)).toBe(right?.mirror);
    }
  });

  it('true/false templates mark both verdicts and carry a reason', () => {
    const tfs = templates.filter((t) => t.kind === 'tf');
    for (const t of tfs) {
      const verdicts = new Set<boolean>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        verdicts.add(q.answer);
        expect(q.reason.length, t.id).toBeGreaterThan(20);
        expect(mark(q, { kind: 'tf', value: q.answer }).correct).toBe(true);
        expect(mark(q, { kind: 'tf', value: !q.answer }).correct).toBe(false);
      }
      expect(verdicts.size, t.id).toBe(2);
    }
  });

  it('prints no FRBM target or official deficit figure and names no source', () => {
    each(templates, (t, q) => {
      const text = [q.prompt.text, ...q.conventions, q.explanation, ...(q.kind === 'mcq' ? q.options.map((o) => o.text) : [])].join(' ');
      // Only the share-of-GDP template prints a percentage of GDP, worked out from its own made-up table.
      if (t.id !== 'E16.deficit-share-of-gdp') expect(text, t.id).not.toMatch(/\d(\.\d+)?% of GDP/);
      expect(text, t.id).not.toMatch(/target of \d|\d(\.\d+)?% target/);
      expect(text, t.id).not.toMatch(/study material|textbook|publisher|the book/i);
    }, 30);
  });
});
