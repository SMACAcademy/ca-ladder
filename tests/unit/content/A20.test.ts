import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { fact } from '@/content/facts';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A20';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const PLAN: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A20.num-allotment-due', 'numeric', 'easy', 'c3'],
  ['A20.num-cash-before-final-call', 'numeric', 'complex', 'c4'],
  ['A20.num-interest-arrears', 'numeric', 'medium', 'c4'],
  ['A20.num-interest-advance', 'numeric', 'medium', 'c4'],
  ['A20.num-prorata-allotment-cash', 'numeric', 'medium', 'c5'],
  ['A20.num-prorata-refund', 'numeric', 'complex', 'c5'],
  ['A20.num-forfeited-amount-par', 'numeric', 'easy', 'c6'],
  ['A20.num-forfeit-premium', 'numeric', 'medium', 'c6'],
  ['A20.num-capital-reserve', 'numeric', 'medium', 'c7'],
  ['A20.num-capital-reserve-prorata', 'numeric', 'complex', 'c7'],
  ['A20.num-min-reissue-price', 'numeric', 'medium', 'c7'],
  ['A20.num-shares-to-vendor', 'numeric', 'easy', 'c8'],
  ['A20.num-share-capital-total', 'numeric', 'medium', 'c9'],
  ['A20.entry-allotment-due', 'entry', 'easy', 'c3'],
  ['A20.entry-application-received', 'entry', 'easy', 'c3'],
  ['A20.entry-call-arrears', 'entry', 'medium', 'c4'],
  ['A20.entry-calls-in-advance', 'entry', 'medium', 'c4'],
  ['A20.entry-prorata-adjustment', 'entry', 'medium', 'c5'],
  ['A20.entry-forfeit-par', 'entry', 'medium', 'c6'],
  ['A20.entry-forfeit-premium', 'entry', 'complex', 'c6'],
  ['A20.entry-reissue', 'entry', 'medium', 'c7'],
  ['A20.entry-capital-reserve-transfer', 'entry', 'medium', 'c7'],
  ['A20.entry-vendor-shares', 'entry', 'medium', 'c8'],
  ['A20.set-issue-at-premium', 'set', 'medium', 'c3'],
  ['A20.set-forfeit-reissue', 'set', 'complex', 'c7'],
  ['A20.format-forfeiture-account', 'format', 'complex', 'c7'],
  ['A20.format-share-capital-note', 'format', 'complex', 'c9'],
  ['A20.tf-calls-arrears-advance', 'tf', 'medium', 'c4'],
  ['A20.tf-forfeiture', 'tf', 'medium', 'c6'],
  ['A20.tf-company-features', 'tf', 'easy', 'c1'],
  ['A20.tf-share-capital', 'tf', 'easy', 'c2'],
  ['A20.tf-presentation', 'tf', 'medium', 'c9'],
  ['A20.tf-issue-premium', 'tf', 'easy', 'c3'],
  ['A20.mcq-prorata-shares', 'mcq', 'easy', 'c5'],
  ['A20.mcq-company-type', 'mcq', 'easy', 'c1'],
  ['A20.mcq-capital-amount', 'mcq', 'easy', 'c2'],
  ['A20.mcq-where-shown', 'mcq', 'medium', 'c9'],
  ['A20.mcq-premium-use', 'mcq', 'medium', 'c3'],
  ['A20.long-company-features', 'long', 'easy', 'c1'],
  ['A20.long-equity-vs-preference', 'long', 'easy', 'c2'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** Read an amount or count back out of a cell such as '₹ 1,20,000' or '1,200'. */
function amount(cell: string | undefined): number {
  if (cell === undefined) throw new Error('missing cell');
  return Number(cell.replace(/[^\d.]/g, ''));
}

/** A cell of the details table by the start of its label. */
function detail(q: Question, label: string, table = 1): number {
  return amount(q.prompt.tables?.[table]?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1]);
}

/** Per-share terms read back from the terms table. */
function terms(q: Question) {
  const rows = q.prompt.tables?.[0]?.rows ?? [];
  const get = (re: RegExp) => rows.filter((r) => re.test(r[0] ?? '')).map((r) => amount(r[1]));
  const allotRow = rows.find((r) => (r[0] ?? '').startsWith('On allotment'))?.[0] ?? '';
  const premium = /premium of ₹ ([\d,]+)/.test(allotRow) ? amount(/premium of ₹ ([\d,]+)/.exec(allotRow)?.[1]) : 0;
  const app = get(/^On application$/)[0] ?? NaN;
  const allot = get(/^On allotment/)[0] ?? NaN;
  const calls = get(/ call$/);
  return { app, allot, premium, calls, face: app + allot - premium + calls.reduce((a, b) => a + b, 0) };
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

describe('A20 share issue generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic, and nothing else', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(PLAN.map(([id]) => id).sort());
    for (const [id, kind, difficulty, concept] of PLAN) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A20']);
    }
    expect(templates.length).toBeGreaterThanOrEqual(35);
  });

  it('all A20 templates pass the harness over 300 seeds', () => {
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

  it('mcq templates show four distinct options with the key mistake among them', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [1, 9, 17]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        expect(q.errors.some((e) => e.key === true), t.id).toBe(true);
      }
    }
  });

  it('hand-checked: allotment due is shares times the allotment instalment, premium included', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<NumericQuestion>('A20.num-allotment-due', seed);
      const n = amount(/issued ([\d,]+) equity/.exec(q.prompt.text)?.[1]);
      const tm = terms(q);
      expect(q.answer).toBe(n * tm.allot);
      if (tm.premium > 0) expect(q.errors.find((e) => e.key)?.value).toBe(n * (tm.allot - tm.premium));
    }
  });

  it('hand-checked: interest on calls in arrears uses the Table F rate, by months', () => {
    const rate = fact('tableFCallsInArrearsMaxPct', '2026-04-01');
    for (const seed of [1, 2, 3]) {
      const q = build<NumericQuestion>('A20.num-interest-arrears', seed);
      expect(q.conventions[0]).toContain(`${rate}% a year, the Table F rate in force from 1 April 2014`);
      const k = amount(/holds ([\d,]+) shares/.exec(q.prompt.text)?.[1]);
      const c = amount(/of (₹ [\d,]+) per share due/.exec(q.prompt.text)?.[1]);
      const months = Number(/= (\d+) months/.exec(q.working[1]?.text ?? '')?.[1]);
      expect(q.answer).toBe((k * c * rate * months) / 1200);
    }
  });

  it('hand-checked: forfeiture with premium received keeps the premium out of the forfeited amount', () => {
    let seenB = false;
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A20.num-forfeit-premium', seed);
      const unpaid = q.prompt.tables?.[1]?.rows[1]?.[1] ?? '';
      if (unpaid.startsWith('Allotment')) continue;
      seenB = true;
      const tm = terms(q);
      const k = detail(q, 'Shares held by');
      const callsUnpaid = tm.calls.filter((_, i) => unpaid.toLowerCase().split('; ').includes(i === 0 && tm.calls.length > 1 ? 'first call' : tm.calls.length === 1 ? 'first and final call' : 'final call')).reduce((a, b) => a + b, 0);
      expect(q.answer).toBe(k * (tm.face - callsUnpaid));
      expect(q.errors.find((e) => e.key)?.value).toBe(q.answer + k * tm.premium);
    }
    expect(seenB).toBe(true);
  });

  it('hand-checked: capital reserve is the gain on re-issued shares only', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A20.num-capital-reserve', seed);
      const j = detail(q, 'Shares re-issued');
      const price = detail(q, 'Re-issue price');
      const tm = terms(q);
      const forfeited = Number(/₹ ([\d,]+)/.exec(q.working[0]?.text ?? '')?.[1]?.replace(/,/g, ''));
      expect(tm.face - price).toBeLessThanOrEqual(forfeited);
      expect(q.answer).toBe(j * (forfeited - (tm.face - price)));
    }
  });

  it('re-issue discounts never exceed the amount forfeited per share, and no discount issue is taught', () => {
    for (const id of ['A20.entry-reissue', 'A20.entry-capital-reserve-transfer', 'A20.num-min-reissue-price', 'A20.format-forfeiture-account', 'A20.set-forfeit-reissue']) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build(id, seed);
        for (const s of visibleStrings(q)) expect(s, id).not.toMatch(/Discount on Issue of Shares/i);
      }
    }
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<EntryQuestion>('A20.entry-reissue', seed);
      const f = detail(q, 'Amount forfeited', 0);
      const price = detail(q, 'Re-issue price', 0);
      const face = amount(/of (₹ [\d,]+) each/.exec(q.prompt.text)?.[1]);
      expect(face - price).toBeLessThanOrEqual(f);
    }
  });

  it('the forfeiture set balances every entry and its marks add up', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<SetQuestion>('A20.set-forfeit-reissue', seed);
      expect(q.items).toHaveLength(5);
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
    for (const id of ['A20.format-forfeiture-account', 'A20.format-share-capital-note']) {
      const q = build<FormatQuestion>(id, 4);
      const rows = q.answer.map((r) => ({ label: r.label, cells: r.cells }));
      expect(mark(q, { kind: 'format', rows }).correct, id).toBe(true);
      const wrong = rows.map((r, i) => (i === 2 ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 1)) } : r));
      expect(mark(q, { kind: 'format', rows: wrong }).correct, id).toBe(false);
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
