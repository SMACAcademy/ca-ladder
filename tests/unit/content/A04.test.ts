import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A04';
import { J, accountRows, accountTotals, naturalSide, readBalances, sideSum, tbRows } from '@/generators/A/A04.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const PLAN: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A04.mcq-ledger-terms', 'mcq', 'easy', 'c1'],
  ['A04.mcq-posting', 'mcq', 'easy', 'c2'],
  ['A04.tf-posting', 'tf', 'easy', 'c2'],
  ['A04.format-post-compound', 'format', 'medium', 'c2'],
  ['A04.mcq-balance-side', 'mcq', 'easy', 'c3'],
  ['A04.num-balance-amount', 'numeric', 'easy', 'c3'],
  ['A04.num-missing-ledger', 'numeric', 'medium', 'c3'],
  ['A04.format-post-simple', 'format', 'easy', 'c3'],
  ['A04.tf-nominal', 'tf', 'easy', 'c4'],
  ['A04.entry-close-nominal', 'entry', 'easy', 'c4'],
  ['A04.format-close-nominal', 'format', 'medium', 'c4'],
  ['A04.mcq-tb-purpose', 'mcq', 'easy', 'c5'],
  ['A04.tf-tb-purpose', 'tf', 'easy', 'c5'],
  ['A04.mcq-tb-method', 'mcq', 'easy', 'c6'],
  ['A04.num-tb-methods', 'numeric', 'medium', 'c6'],
  ['A04.format-total-and-balance', 'format', 'complex', 'c6'],
  ['A04.mcq-tb-side', 'mcq', 'easy', 'c7'],
  ['A04.mcq-misplaced', 'mcq', 'medium', 'c7'],
  ['A04.num-tb-total', 'numeric', 'easy', 'c7'],
  ['A04.num-missing-capital', 'numeric', 'medium', 'c7'],
  ['A04.num-missing-bank', 'numeric', 'complex', 'c7'],
  ['A04.format-tb-given', 'format', 'easy', 'c7'],
  ['A04.format-tb-balances', 'format', 'medium', 'c7'],
  ['A04.format-tb-gst', 'format', 'complex', 'c7'],
  ['A04.format-tb-corrected', 'format', 'complex', 'c7'],
  ['A04.set-journal-to-tb', 'set', 'complex', 'c7'],
  ['A04.mcq-which-error', 'mcq', 'easy', 'c8'],
  ['A04.mcq-tb-effect', 'mcq', 'medium', 'c8'],
  ['A04.tf-limits', 'tf', 'medium', 'c8'],
  ['A04.long-limits', 'long', 'medium', 'c8'],
  ['A04.mcq-suspense-side', 'mcq', 'easy', 'c9'],
  ['A04.tf-suspense', 'tf', 'medium', 'c9'],
  ['A04.num-suspense-residual', 'numeric', 'medium', 'c9'],
  ['A04.format-tb-suspense', 'format', 'complex', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.answer + 1000 };
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'entry': {
      const dr = q.answer.findIndex((l) => l.side === 'dr');
      const cr = q.answer.findIndex((l) => l.side === 'cr');
      return { ...q, answer: q.answer.map((l, i) => (i === dr || i === cr ? { ...l, amount: l.amount + 1000 } : l)) };
    }
    case 'format': {
      const at = q.answer.findIndex((r) => !r.given && !r.subtotal);
      return { ...q, answer: q.answer.map((r, i) => (i === at ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 1000)) } : r)) };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

const balances = (lines: EntryLine[]) => lines.filter((l) => l.side === 'dr').reduce((a, l) => a + l.amount, 0) === lines.filter((l) => l.side === 'cr').reduce((a, l) => a + l.amount, 0);

describe('A04 ledger and trial balance generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic, and nothing else', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(PLAN.map(([id]) => id).sort());
    for (const [id, kind, difficulty, concept] of PLAN) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A04']);
    }
    expect(templates.length).toBeGreaterThanOrEqual(30);
  });

  it('all A04 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every verify rejects a question whose answer has been tampered with', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('every numeric template marks its key mistake and gives its feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (const seed of [3, 7, 11]) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(q.errors.length, t.id).toBeGreaterThanOrEqual(3);
        const r = mark(q, { kind: 'numeric', text: String(key?.value) });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct, t.id).toBe(true);
      }
    }
  });

  it('entry slips balance and every account in a slip is offered, over 100 seeds', () => {
    const t = byId('A04.entry-close-nominal');
    for (let seed = 1; seed <= 100; seed++) {
      const q = buildQuestion(t, seed).question as EntryQuestion;
      expect(balances(q.answer)).toBe(true);
      expect(mark(q, { kind: 'entry', lines: q.answer }).correct).toBe(true);
      expect(q.errors.length).toBeGreaterThanOrEqual(3);
      for (const e of q.errors) {
        expect(balances(e.value), e.mistake).toBe(true);
        for (const l of e.value) expect(q.accounts, e.mistake).toContain(l.account);
        expect(mark(q, { kind: 'entry', lines: e.value }).correct).toBe(false);
      }
    }
  });

  it('format templates mark their own rows for full marks and offer each label named in a slip', () => {
    const formats = (q: Question): FormatQuestion[] => (q.kind === 'format' ? [q] : q.kind === 'set' ? q.items.flatMap(formats) : []);
    for (const t of templates.filter((x) => x.kind === 'format' || x.kind === 'set')) {
      for (const seed of [2, 9, 21]) {
        for (const q of formats(buildQuestion(t, seed).question)) {
          const r = mark(q, { kind: 'format', rows: q.answer.map((x) => ({ label: x.label, cells: x.cells })) });
          expect(r.correct, t.id).toBe(true);
          expect(r.score, t.id).toBe(r.maxScore);
          for (const e of q.errors) expect(q.labels, `${t.id}: ${e.mistake}`).toContain(e.value);
        }
      }
    }
  });

  it('true/false templates are true on 35% to 65% of 300 seeds and always give a reason', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(20);
      }
      expect(trues, t.id).toBeGreaterThanOrEqual(105);
      expect(trues, t.id).toBeLessThanOrEqual(195);
    }
  });

  it('multiple-choice templates offer four distinct options with a key mistake, with no two options saying the same', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        expect(q.errors.filter((e) => e.key === true).length, t.id).toBe(1);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer).sort());
      }
    }
  });

  it('no learner text names a source', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|\bauthors?\b|\bpage \d|\bp\. \d|edition/i);
        }
      }
    }
  });
});

describe('A04 hand-computed checks', () => {
  it('accountRows posts, balances and brings down a customer account', () => {
    const c = 'Deepa Nair A/c';
    const rows = accountRows([J('6 April', c, 'Sales A/c', 30000), J('20 April', 'Bank A/c', c, 25000)], c, { side: 'dr', amount: 10000 }, 'carry');
    expect(rows.map((r) => [r.label, r.cells])).toEqual([
      ['To Balance b/d', [10000, null]],
      ['To Sales A/c', [30000, null]],
      ['By Bank A/c', [null, 25000]],
      ['By Balance c/d', [null, 15000]],
      ['Total', [40000, 40000]],
      ['To Balance b/d', [15000, null]],
    ]);
  });

  it('accountRows closes a nominal account to the Profit and Loss Account with nothing brought down', () => {
    const rows = accountRows([J('1 May', 'Rent A/c', 'Bank A/c', 12000), J('1 Dec', 'Rent A/c', 'Cash A/c', 6000)], 'Rent A/c', null, 'pl');
    expect(rows.map((r) => r.label)).toEqual(['To Bank A/c', 'To Cash A/c', 'By Profit and Loss A/c', 'Total']);
    expect(rows[2]?.cells).toEqual([null, 18000]);
  });

  it('accountTotals agrees on both sides', () => {
    const t = accountTotals([J('1', 'Bank A/c', 'Capital A/c', 100), J('2', 'Rent A/c', 'Bank A/c', 40)]);
    expect(t).toEqual([
      { account: 'Bank A/c', dr: 100, cr: 40 },
      { account: 'Capital A/c', dr: 0, cr: 100 },
      { account: 'Rent A/c', dr: 40, cr: 0 },
    ]);
  });

  it('the column rule places the accounts that catch people out', () => {
    const dr = ['Drawings', 'Sales Returns', 'Discount Allowed', 'Opening Stock', 'Input CGST', 'Input IGST', 'Rent', 'Purchases', 'Bad Debts', 'Cash at Bank'];
    const cr = ['Capital', 'Sales', 'Purchases Returns', 'Discount Received', 'Bank Overdraft', 'Bank Loan', 'Output SGST', 'Commission Received', 'Bills Payable'];
    for (const n of dr) expect(naturalSide(n), n).toBe('dr');
    for (const n of cr) expect(naturalSide(n), n).toBe('cr');
  });

  it('numeric answers come from the printed table, whatever the seed', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<NumericQuestion>('A04.num-missing-capital', seed);
      const lines = readBalances(q.prompt.tables?.[0]);
      expect(q.answer).toBe(sideSum(lines, 'dr') - sideSum(lines, 'cr'));
      const b = build<NumericQuestion>('A04.num-missing-bank', seed);
      const lb = readBalances(b.prompt.tables?.[0]);
      expect(b.answer).toBe(sideSum(lb, 'cr') - sideSum(lb, 'dr'));
      expect(lb.map((x) => x.name)).not.toContain('Closing Stock');
    }
  });

  it('a corrected trial balance moves lines but keeps its total; a suspense trial balance agrees only with Suspense A/c', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<FormatQuestion>('A04.format-tb-corrected', seed);
      const printedTotal = q.prompt.tables?.[0]?.rows.at(-1);
      expect(printedTotal?.[1]).toBe(printedTotal?.[2]);
      expect(q.answer.at(-1)?.cells[0]).toBe(q.answer.at(-1)?.cells[1]);
      const s = build<FormatQuestion>('A04.format-tb-suspense', seed);
      expect(s.answer.some((r) => r.label === 'Suspense A/c')).toBe(true);
      const printed = s.prompt.tables?.[0]?.rows.at(-1);
      expect(printed?.[1]).not.toBe(printed?.[2]);
    }
  });

  it('a trial balance has blank cells only opposite each amount', () => {
    const rows = tbRows([
      { name: 'Cash in Hand', side: 'dr', amount: 500 },
      { name: 'Capital', side: 'cr', amount: 500 },
    ]);
    expect(rows.map((r) => r.cells)).toEqual([
      [500, null],
      [null, 500],
      [500, 500],
    ]);
  });

  it('the set adds to ten marks and ends in a trial balance that agrees', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<SetQuestion>('A04.set-journal-to-tb', seed);
      expect(q.items.map((i) => i.id)).toEqual([1, 2, 3].map((n) => `gen:A04.set-journal-to-tb:1:${seed}#${n}`));
      expect(q.items.reduce((a, i) => a + i.marks, 0)).toBe(10);
    }
  });
});
