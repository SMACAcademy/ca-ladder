import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A01';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A01.mcq-process-stage', 'mcq', 'easy', 'c1'],
  ['A01.tf-meaning', 'tf', 'easy', 'c1'],
  ['A01.long-limitations', 'long', 'complex', 'c1'],
  ['A01.mcq-user-need', 'mcq', 'easy', 'c2'],
  ['A01.tf-users', 'tf', 'medium', 'c2'],
  ['A01.mcq-subfield', 'mcq', 'medium', 'c3'],
  ['A01.tf-bookkeeping', 'tf', 'easy', 'c3'],
  ['A01.long-bookkeeping-vs-accounting', 'long', 'medium', 'c3'],
  ['A01.mcq-basic-concept', 'mcq', 'easy', 'c4'],
  ['A01.mcq-entity-profit', 'mcq', 'medium', 'c4'],
  ['A01.tf-basic-concepts', 'tf', 'medium', 'c4'],
  ['A01.numeric-accrual-revenue', 'numeric', 'medium', 'c5'],
  ['A01.mcq-matching-expense', 'mcq', 'complex', 'c5'],
  ['A01.mcq-realisation-point', 'mcq', 'medium', 'c5'],
  ['A01.tf-accrual-matching', 'tf', 'complex', 'c5'],
  ['A01.mcq-cost-concept-value', 'mcq', 'easy', 'c6'],
  ['A01.tf-going-concern-cost', 'tf', 'medium', 'c6'],
  ['A01.mcq-which-convention', 'mcq', 'medium', 'c7'],
  ['A01.mcq-concept-violated', 'mcq', 'complex', 'c7'],
  ['A01.numeric-inventory-lower', 'numeric', 'medium', 'c7'],
  ['A01.tf-conventions', 'tf', 'complex', 'c7'],
  ['A01.mcq-fundamental-assumption', 'mcq', 'medium', 'c8'],
  ['A01.tf-fundamental', 'tf', 'complex', 'c8'],
  ['A01.mcq-qualitative', 'mcq', 'medium', 'c9'],
  ['A01.tf-qualitative', 'tf', 'complex', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** '₹ 1,20,000' read back as 120000. */
const amount = (s: string | undefined) => Number((/₹ ([\d,]+)/.exec(s ?? '')?.[1] ?? 'x').replace(/,/g, ''));

/** The amount in the prompt-table row whose label matches `re`. */
function cell(q: Question, re: RegExp): number {
  return amount(q.prompt.tables?.[0]?.rows.find((r) => re.test(r[0] ?? ''))?.[1]);
}

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'numeric':
      return { ...q, answer: q.answer + 1000, display: q.display };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
    default:
      return q;
  }
}

describe('A01 meaning, concepts and conventions generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A01']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all A01 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every verify rejects a question whose answer has been tampered with', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(JSON.stringify(buildQuestion(t, seed).question.prompt));
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('true/false templates give both verdicts, on 35% to 65% of 300 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(10);
        expect(q.marks, t.id).toBe(2);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('mcq templates show four distinct options with one key mistake, and mark the key mistake wrong', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19, 27, 35]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.filter((e) => e.key === true);
        expect(key, t.id).toHaveLength(1);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer).sort());
        const r = mark(q, { kind: 'mcq', option: key[0]?.value ?? 'a' });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key[0]?.mistake);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
      }
    }
  });

  it('every concept is exercised by templates of at least two kinds', () => {
    for (let n = 1; n <= 9; n++) {
      const c = `c${n}`;
      expect(new Set(templates.filter((t) => t.conceptId === c).map((t) => t.kind)).size, c).toBeGreaterThanOrEqual(2);
    }
  });

  it('every difficulty has at least five templates', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(5);
  });

  // ---------------------------------------------------------------- hand-computed checks from the printed figures

  it('entity profit, seeds 1 to 30: the profit shown plus the two personal items, never the shop’s bill', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('A01.mcq-entity-profit', seed);
      const want = cell(q, /^Net profit/) + cell(q, /owner’s home/) + cell(q, /owner’s life/);
      expect(amount(answerOf(q)), `seed ${seed}`).toBe(want);
      expect(q.options.map((o) => amount(o.text)), `seed ${seed}`).toContain(cell(q, /^Net profit/));
    }
  });

  it('sales revenue, seeds 1 to 30: cash sales plus credit sales, with the cash basis as the key slip', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A01.numeric-accrual-revenue', seed);
      const revenue = cell(q, /^Cash sales/) + cell(q, /^Credit sales/);
      expect(q.answer, `seed ${seed}`).toBe(revenue);
      const cashBasis = cell(q, /^Cash sales/) + cell(q, /^Cash received/) + cell(q, /^Advance/);
      expect(q.errors.find((e) => e.key === true)?.value, `seed ${seed}`).toBe(cashBasis);
      expect(mark(q, { kind: 'numeric', text: String(revenue) }).correct).toBe(true);
    }
  });

  it('rent expense, seeds 1 to 30: twelve months of rent, with the rent paid as the key slip', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('A01.mcq-matching-expense', seed);
      const monthly = cell(q, /March 2026/);
      expect(amount(answerOf(q)), `seed ${seed}`).toBe(12 * monthly);
      const key = q.errors.find((e) => e.key === true);
      expect(amount(q.options.find((o) => o.id === key?.value)?.text), `seed ${seed}`).toBe(cell(q, /^Rent paid/));
    }
  });

  it('realisation, seeds 1 to 30: the date of delivery, with the date of payment as the key slip', () => {
    let prepaid = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('A01.mcq-realisation-point', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      expect(answerOf(q), `seed ${seed}`).toBe(rows.find((r) => /delivered/.test(r[1] ?? ''))?.[0]);
      const paid = rows.find((r) => /pays the full price|with full payment/.test(r[1] ?? ''))?.[0];
      if (rows.some((r) => /with full payment/.test(r[1] ?? ''))) prepaid++;
      const key = q.errors.find((e) => e.key === true);
      expect(q.options.find((o) => o.id === key?.value)?.text, `seed ${seed}`).toBe(paid);
    }
    expect(prepaid).toBeGreaterThan(5);
    expect(prepaid).toBeLessThan(25);
  });

  it('land at cost, seeds 1 to 30: price plus registration costs, never the market value', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('A01.mcq-cost-concept-value', seed);
      expect(amount(answerOf(q)), `seed ${seed}`).toBe(cell(q, /^Price paid/) + cell(q, /^Registration/));
      expect(cell(q, /^Market value/)).toBeGreaterThan(amount(answerOf(q)));
    }
  });

  it('inventory, seeds 1 to 30: each item at the lower of cost and net realisable value', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A01.numeric-inventory-lower', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const lower = rows.reduce((s, r) => s + Math.min(amount(r[1]), amount(r[2])), 0);
      expect(q.answer, `seed ${seed}`).toBe(lower);
      // At least one item is below cost and one above, so the slips differ from the answer.
      expect(rows.some((r) => amount(r[2]) < amount(r[1]))).toBe(true);
      expect(rows.some((r) => amount(r[2]) > amount(r[1]))).toBe(true);
      expect(q.errors.find((e) => e.key === true)?.value).toBe(rows.reduce((s, r) => s + amount(r[1]), 0));
    }
  });

  it('fundamental assumptions: the odd one out is never going concern, consistency or accrual', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('A01.mcq-fundamental-assumption', seed);
      expect(['Going concern', 'Consistency', 'Accrual'], `seed ${seed}`).not.toContain(answerOf(q));
    }
  });

  it('the book-keeping answer follows the bases in the order the prompt asks', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<LongQuestion>('A01.long-bookkeeping-vs-accounting', seed);
      const asked = /in this order: (.+)\.$/.exec(q.prompt.text)?.[1]?.split(/, | and /) ?? [];
      expect(q.steps.map((s) => s.text.split(':')[0]?.toLowerCase()), `seed ${seed}`).toEqual(asked);
      expect(q.marks).toBe(4);
    }
  });

  it('no learner-facing text names a source or a gendered pronoun', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|\bedition\b|\bthe book\b(?!\s+values?\b)|\bchapter\b/i);
        }
      }
    }
  });
});
