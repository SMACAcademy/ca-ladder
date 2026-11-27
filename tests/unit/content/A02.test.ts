import { describe, expect, it } from 'vitest';
import type { McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A02';
import { CAPEX, CAPREC, REVEX, REVREC, classify } from '@/generators/A/A02.items';
import { rupeesIn } from '@/generators/A/A02.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const PLAN: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A02.mcq-which-capital-expenditure', 'mcq', 'easy', 'c1'],
  ['A02.mcq-which-revenue-expenditure', 'mcq', 'medium', 'c1'],
  ['A02.mcq-which-receipt', 'mcq', 'easy', 'c2'],
  ['A02.tf-capital-revenue-expenditure', 'tf', 'easy', 'c1'],
  ['A02.tf-capital-revenue-receipts', 'tf', 'medium', 'c2'],
  ['A02.num-capex-charged-to-revenue', 'numeric', 'medium', 'c1'],
  ['A02.mcq-net-profit-effect', 'mcq', 'complex', 'c1'],
  ['A02.num-repair-or-improvement', 'numeric', 'medium', 'c1'],
  ['A02.num-revenue-receipts', 'numeric', 'easy', 'c2'],
  ['A02.set-classify-six', 'set', 'medium', 'c1'],
  ['A02.tf-deferred-revenue', 'tf', 'easy', 'c3'],
  ['A02.mcq-asset-or-expense', 'mcq', 'complex', 'c3'],
  ['A02.mcq-contingency-treatment', 'mcq', 'medium', 'c4'],
  ['A02.tf-contingent', 'tf', 'medium', 'c4'],
  ['A02.num-provisions-total', 'numeric', 'complex', 'c4'],
  ['A02.mcq-contingent-liability-total', 'mcq', 'complex', 'c4'],
  ['A02.mcq-fundamental-assumption', 'mcq', 'easy', 'c5'],
  ['A02.mcq-policy-change-reason', 'mcq', 'medium', 'c5'],
  ['A02.tf-accounting-policy', 'tf', 'easy', 'c5'],
  ['A02.mcq-identify-basis', 'mcq', 'easy', 'c6'],
  ['A02.mcq-value-under-basis', 'mcq', 'medium', 'c6'],
  ['A02.num-present-value', 'numeric', 'complex', 'c6'],
  ['A02.tf-measurement-bases', 'tf', 'medium', 'c6'],
  ['A02.mcq-policy-or-estimate', 'mcq', 'medium', 'c7'],
  ['A02.tf-change-in-estimate', 'tf', 'medium', 'c7'],
  ['A02.num-revised-life-effect', 'numeric', 'complex', 'c7'],
  ['A02.tf-accounting-standards', 'tf', 'easy', 'c8'],
  ['A02.mcq-accounting-standards', 'mcq', 'easy', 'c8'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const amount = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.answer + 1000 };
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    default:
      return q;
  }
}

describe('A02 generators', () => {
  it('has the planned templates, at least 15, with unique ids', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    expect(templates.map((t) => t.id).sort()).toEqual(PLAN.map(([id]) => id).sort());
    for (const [id, kind, difficulty, concept] of PLAN) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A02']);
    }
  });

  it('every template is mostly mcq and tf, with each difficulty present', () => {
    const share = templates.filter((t) => t.kind === 'mcq' || t.kind === 'tf').length / templates.length;
    expect(share).toBeGreaterThanOrEqual(0.6);
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(5);
    }
  });

  it('all A02 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('verify rejects a tampered answer on every template', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(tampered(q) as never), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('the keyword classifier agrees with every item bank entry', () => {
    for (const it of [...CAPEX, ...REVEX, ...CAPREC, ...REVREC]) expect(classify(it.text), it.text).toBe(it.cls);
  });

  it('every mcq shows exactly one key mistake and three named wrong options', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(q.options, t.id).toHaveLength(4);
        expect(q.errors.filter((e) => e.key === true), t.id).toHaveLength(1);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        for (const e of q.errors) {
          const r = mark(q, { kind: 'mcq', option: e.value });
          expect(r.correct, t.id).toBe(false);
          expect(r.feedback?.mistake, t.id).toBe(e.mistake);
        }
      }
    }
  });

  it('every numeric template marks its key mistake and accepts its answer', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(q.errors.length, t.id).toBeGreaterThanOrEqual(3);
        expect(mark(q, { kind: 'numeric', text: String(key?.value) }).feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct, t.id).toBe(true);
      }
    }
  });

  it('true/false templates are true on 35% to 65% of 300 seeds and carry a reason', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(20);
        expect(q.prompt.text, t.id).toMatch(/true or false, and give a reason/);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('never offers carrying deferred revenue expenditure forward as a right answer', () => {
    for (const id of ['A02.tf-deferred-revenue', 'A02.mcq-asset-or-expense']) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = build<Question>(id, seed);
        if (q.kind === 'tf' && /written off over|carried in the Balance Sheet|carried forward as deferred/.test(q.prompt.text)) {
          expect(q.answer, `${id} seed ${seed}`).toBe(false);
        }
        if (q.kind === 'mcq') expect(answerText(q), `${id} seed ${seed}`).toMatch(/AS 26 condition|patent/);
      }
    }
  });

  it('hand-checked: capital charged to revenue understates profit by cost less depreciation for the months in use', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const q = build<NumericQuestion>('A02.num-capex-charged-to-revenue', seed);
      const [cost] = rupeesIn(q.prompt.text);
      const rate = Number(/at (\d+)% a year/.exec(q.conventions[0] ?? '')?.[1]);
      const months = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
      const i = months.findIndex((m) => q.prompt.text.includes(`1 ${m} `));
      const dep = ((cost ?? 0) * rate * (12 - i)) / 1200;
      expect(q.answer).toBe((cost ?? 0) - dep);
      expect(q.errors.find((e) => e.key)?.value).toBe(cost);
    }
  });

  it('hand-checked: the net effect of two errors takes the machine less depreciation, less the repairs', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<McqQuestion>('A02.mcq-net-profit-effect', seed);
      const [cost, repairs] = rupeesIn(q.prompt.text);
      const shown = rupeesIn(answerText(q))[0] ?? 0;
      expect(answerText(q)).toMatch(/understated/);
      expect(shown).toBeLessThan((cost ?? 0) - (repairs ?? 0));
    }
  });

  it('hand-checked: provisions take only probable claims at their best estimate', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A02.num-provisions-total', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const sum = rows.filter((r) => r[3] === 'Probable' && !/transporter/.test(r[0] ?? '')).reduce((s, r) => s + amount(r[2]), 0);
      expect(q.answer).toBe(sum);
    }
  });

  it('hand-checked: present value of three end-of-year inflows', () => {
    for (const seed of [1, 2, 3]) {
      const q = build<NumericQuestion>('A02.num-present-value', seed);
      const rate = Number(/Discount at (\d+)%/.exec(q.conventions[0] ?? '')?.[1]);
      const flows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => amount(r[1]));
      const pv = flows.reduce((s, c, t) => s + c / (1 + rate / 100) ** (t + 1), 0);
      expect(q.answer).toBe(Math.round(pv));
      expect(q.errors.find((e) => e.key)?.value).toBe(flows.reduce((s, c) => s + c, 0));
    }
  });

  it('hand-checked: the six-item set has one item of each class at least and six marks', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<SetQuestion>('A02.set-classify-six', seed);
      expect(q.items).toHaveLength(6);
      expect(q.marks).toBe(6);
      const classes = new Set(q.items.map((i) => classify(i.prompt.text)));
      expect(classes.size).toBe(4);
    }
  });
});
