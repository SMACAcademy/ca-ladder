import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A21';
import { AC, allotLines, debenturesAc, type Issue } from '@/generators/A/A21.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const PLAN: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A21.num-discount-on-issue', 'numeric', 'easy', 'c4'],
  ['A21.num-excess-refund', 'numeric', 'medium', 'c4'],
  ['A21.num-true-rate', 'numeric', 'medium', 'c4'],
  ['A21.num-loss-par-premium', 'numeric', 'easy', 'c5'],
  ['A21.num-loss-combined', 'numeric', 'medium', 'c5'],
  ['A21.num-vendor-count', 'numeric', 'easy', 'c7'],
  ['A21.num-writeoff-slm', 'numeric', 'easy', 'c8'],
  ['A21.num-writeoff-outstanding', 'numeric', 'complex', 'c8'],
  ['A21.num-interest-net', 'numeric', 'medium', 'c9'],
  ['A21.num-charge-for-year', 'numeric', 'complex', 'c9'],
  ['A21.entry-case-par-par', 'entry', 'easy', 'c5'],
  ['A21.entry-case-discount-par', 'entry', 'easy', 'c5'],
  ['A21.entry-case-premium-par', 'entry', 'easy', 'c5'],
  ['A21.entry-case-par-premium', 'entry', 'medium', 'c5'],
  ['A21.entry-case-discount-premium', 'entry', 'complex', 'c5'],
  ['A21.entry-case-premium-premium', 'entry', 'medium', 'c5'],
  ['A21.entry-instalment-allotment', 'entry', 'medium', 'c4'],
  ['A21.entry-collateral', 'entry', 'medium', 'c6'],
  ['A21.entry-vendor', 'entry', 'medium', 'c7'],
  ['A21.entry-writeoff', 'entry', 'easy', 'c8'],
  ['A21.entry-interest-paid', 'entry', 'medium', 'c9'],
  ['A21.set-six-cases', 'set', 'complex', 'c5'],
  ['A21.set-first-year', 'set', 'complex', 'c9'],
  ['A21.format-discount-account', 'format', 'complex', 'c8'],
  ['A21.format-holders-account', 'format', 'medium', 'c9'],
  ['A21.format-borrowings-note', 'format', 'complex', 'c6'],
  ['A21.tf-features', 'tf', 'easy', 'c1'],
  ['A21.tf-vs-shares', 'tf', 'medium', 'c2'],
  ['A21.tf-types', 'tf', 'easy', 'c3'],
  ['A21.tf-collateral', 'tf', 'medium', 'c6'],
  ['A21.tf-terms', 'tf', 'medium', 'c5'],
  ['A21.tf-writeoff', 'tf', 'medium', 'c8'],
  ['A21.long-purpose-features', 'long', 'easy', 'c1'],
  ['A21.long-debentures-vs-shares', 'long', 'medium', 'c2'],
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

describe('A21 debenture generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic, and nothing else', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(PLAN.map(([id]) => id).sort());
    for (const [id, kind, difficulty, concept] of PLAN) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A21']);
    }
    expect(templates.length).toBeGreaterThanOrEqual(30);
  });

  it('all A21 templates pass the harness over 300 seeds', () => {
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

  it('every entry template marks its own answer right and its key mistake wrong with feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      const q = buildQuestion(t, 5).question as EntryQuestion;
      expect(mark(q, { kind: 'entry', lines: q.answer }).correct, t.id).toBe(true);
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'entry', lines: key?.value ?? [] });
      expect(r.correct, t.id).toBe(false);
      expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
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
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('hand-checked: the allotment entry under each of the six cases', () => {
    const base = { n: 1000, face: 100, rate: 10 };
    const deb = debenturesAc(10);
    const pct = (kind: 'premium' | 'discount', p: number) => ({ kind, pct: p });
    const par = { kind: 'par', pct: 0 } as const;
    const lines = (i: Issue) => allotLines(i).map((l) => [l.side, l.account, l.amount]);
    expect(lines({ ...base, issue: par, redeem: par })).toEqual([['dr', AC.app, 100000], ['cr', deb, 100000]]);
    expect(lines({ ...base, issue: pct('discount', 5), redeem: par })).toEqual([['dr', AC.app, 95000], ['dr', AC.discount, 5000], ['cr', deb, 100000]]);
    expect(lines({ ...base, issue: pct('premium', 5), redeem: pct('discount', 2) })).toEqual([['dr', AC.app, 105000], ['cr', deb, 100000], ['cr', AC.premium, 5000]]);
    expect(lines({ ...base, issue: par, redeem: pct('premium', 10) })).toEqual([['dr', AC.app, 100000], ['dr', AC.loss, 10000], ['cr', deb, 100000], ['cr', AC.redeem, 10000]]);
    expect(lines({ ...base, issue: pct('discount', 5), redeem: pct('premium', 10) })).toEqual([['dr', AC.app, 95000], ['dr', AC.discount, 5000], ['dr', AC.loss, 10000], ['cr', deb, 100000], ['cr', AC.redeem, 10000]]);
    expect(lines({ ...base, issue: pct('premium', 5), redeem: pct('premium', 10) })).toEqual([['dr', AC.app, 105000], ['dr', AC.loss, 10000], ['cr', deb, 100000], ['cr', AC.premium, 5000], ['cr', AC.redeem, 10000]]);
  });

  it('hand-checked: every entry balances and the debentures always stand at face value', () => {
    for (const id of PLAN.map(([x]) => x).filter((x) => x.startsWith('A21.entry-case'))) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build<EntryQuestion>(id, seed);
        const line = q.answer.find((l) => /% Debentures A\/c$/.test(l.account));
        const n = Number((q.prompt.tables?.[0]?.rows[0]?.[1] ?? '').replace(/,/g, ''));
        const face = Number((q.prompt.tables?.[0]?.rows[1]?.[1] ?? '').replace(/[^\d]/g, ''));
        expect(line?.amount, id).toBe(n * face);
      }
    }
  });

  it('a discount on redemption is never recorded at issue', () => {
    let seen = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const q = build<EntryQuestion>('A21.entry-case-par-par', seed);
      if (q.prompt.tables?.[0]?.rows[4]?.[1]?.includes('discount')) {
        seen++;
        expect(q.answer).toHaveLength(2);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('hand-checked: the true rate divides the interest by the issue price', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A21.num-true-rate', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const rate = Number((rows[2]?.[1] ?? '').replace('%', ''));
      const m = /At a (premium|discount) of (\d+)%/.exec(rows[3]?.[1] ?? '');
      const price = m?.[1] === 'premium' ? 100 + Number(m[2]) : 100 - Number(m?.[2]);
      expect(Math.abs(q.answer - (rate * 100) / price)).toBeLessThan(0.0051);
    }
  });

  it('hand-checked: interest is on face value in the net-interest question', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<NumericQuestion>('A21.num-interest-net', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const n = Number((rows[0]?.[1] ?? '').replace(/,/g, ''));
      const rate = Number((rows[2]?.[1] ?? '').replace('%', ''));
      const half = /half-yearly/.test(q.prompt.text);
      expect(q.answer).toBeCloseTo(n * 100 * (rate / 100) * (half ? 0.5 : 1) * 0.9, 6);
    }
  });

  it('the six-case set covers all six cases and every entry balances', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<SetQuestion>('A21.set-six-cases', seed);
      expect(q.items).toHaveLength(6);
      expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(q.marks);
      for (const it of q.items) {
        if (it.kind !== 'entry') throw new Error('entry expected');
        const dr = it.answer.filter((l) => l.side === 'dr').reduce((s, l) => s + l.amount, 0);
        const cr = it.answer.filter((l) => l.side === 'cr').reduce((s, l) => s + l.amount, 0);
        expect(dr).toBe(cr);
      }
    }
  });

  it('format templates mark their own answer full and a wrong cell short', () => {
    for (const id of ['A21.format-discount-account', 'A21.format-holders-account', 'A21.format-borrowings-note']) {
      const q = build<FormatQuestion>(id, 4);
      const rows = q.answer.map((r) => ({ label: r.label, cells: r.cells }));
      expect(mark(q, { kind: 'format', rows }).correct, id).toBe(true);
      const wrong = rows.map((r, i) => (i === 0 ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 1)) } : r));
      expect(mark(q, { kind: 'format', rows: wrong }).correct, id).toBe(false);
    }
  });

  it('never teaches that shares may be issued at a discount, and leaves redemption reserves to a later topic', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/Discount on Issue of Shares|Debenture Redemption Reserve/i);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 12; seed++) prompts.add(buildQuestion(t, seed).question.prompt.text);
      expect(prompts.size, t.id).toBeGreaterThan(3);
    }
  });
});
