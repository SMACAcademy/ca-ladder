import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A22';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const PLAN: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A22.num-bonus-shares', 'numeric', 'easy', 'c1'],
  ['A22.num-book-value-after-bonus', 'numeric', 'medium', 'c1'],
  ['A22.num-bonus-value', 'numeric', 'easy', 'c3'],
  ['A22.num-min-free-reserves', 'numeric', 'medium', 'c3'],
  ['A22.num-pl-left', 'numeric', 'medium', 'c3'],
  ['A22.num-premium-cash-test', 'numeric', 'complex', 'c2'],
  ['A22.num-partly-paid-bonus', 'numeric', 'medium', 'c4'],
  ['A22.num-authorised-increase', 'numeric', 'medium', 'c5'],
  ['A22.num-dilution-percent', 'numeric', 'medium', 'c6'],
  ['A22.num-ex-right-price', 'numeric', 'easy', 'c7'],
  ['A22.num-value-of-right', 'numeric', 'medium', 'c7'],
  ['A22.num-renunciation-receipt', 'numeric', 'complex', 'c7'],
  ['A22.num-rights-proceeds', 'numeric', 'easy', 'c8'],
  ['A22.num-capital-after-bonus-rights', 'numeric', 'complex', 'c8'],
  ['A22.entry-bonus-provision', 'entry', 'easy', 'c3'],
  ['A22.entry-bonus-issue', 'entry', 'easy', 'c3'],
  ['A22.entry-bonus-sequence', 'entry', 'medium', 'c3'],
  ['A22.entry-bonus-exclusions', 'entry', 'complex', 'c2'],
  ['A22.entry-partly-paid-bonus', 'entry', 'medium', 'c4'],
  ['A22.entry-rights-par', 'entry', 'easy', 'c8'],
  ['A22.entry-rights-premium', 'entry', 'medium', 'c8'],
  ['A22.set-call-then-bonus', 'set', 'complex', 'c3'],
  ['A22.set-partly-paid-bonus', 'set', 'medium', 'c4'],
  ['A22.set-bonus-and-rights', 'set', 'complex', 'c8'],
  ['A22.format-reserves-note', 'format', 'complex', 'c5'],
  ['A22.format-share-capital-note', 'format', 'complex', 'c5'],
  ['A22.tf-bonus-nature', 'tf', 'easy', 'c1'],
  ['A22.tf-bonus-sources', 'tf', 'medium', 'c2'],
  ['A22.tf-partly-paid', 'tf', 'medium', 'c4'],
  ['A22.tf-rights-offer', 'tf', 'easy', 'c6'],
  ['A22.tf-ex-right', 'tf', 'medium', 'c7'],
  ['A22.long-bonus-provisions', 'long', 'medium', 'c2'],
  ['A22.long-rights-merits', 'long', 'medium', 'c6'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

function amount(cell: string | undefined): number {
  if (cell === undefined) throw new Error('missing cell');
  return Number(cell.replace(/[^\d.]/g, ''));
}

/** A cell of a details table by the start of its label. */
function detail(q: Question, label: string, table = 0): number {
  return amount(q.prompt.tables?.[table]?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1]);
}

function ratio(text: string): [number, number] {
  const m = /(\d+) (?:bonus|new) shares? for every (\d+) shares held/.exec(text);
  if (!m) throw new Error('no ratio');
  return [Number(m[1]), Number(m[2])];
}

function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.answer + 1000 };
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return q;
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

describe('A22 bonus and rights generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic, and nothing else', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(PLAN.map(([id]) => id).sort());
    for (const [id, kind, difficulty, concept] of PLAN) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A22']);
    }
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.filter((t) => t.kind === 'mcq')).toEqual([]);
  });

  it('all A22 templates pass the harness over 300 seeds', () => {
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

  it('numeric slips are exact figures, never rounded ones', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric' && x.id !== 'A22.num-dilution-percent')) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        for (const e of q.errors) expect(Number.isInteger(e.value), `${t.id} seed ${seed}`).toBe(true);
      }
    }
  });

  it('every entry template marks its own answer right and its key mistake wrong with feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      for (const seed of [5, 6, 7]) {
        const q = buildQuestion(t, seed).question as EntryQuestion;
        expect(mark(q, { kind: 'entry', lines: q.answer }).correct, t.id).toBe(true);
        const key = q.errors.find((e) => e.key === true);
        const r = mark(q, { kind: 'entry', lines: key?.value ?? [] });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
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
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('hand-checked: minimum free reserves leave the Revaluation Reserve out', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A22.num-min-free-reserves', seed);
      const [a, b] = ratio(q.prompt.text);
      const value = (detail(q, 'Equity shares') / b) * a * detail(q, 'Face value');
      expect(q.answer).toBe(value - detail(q, 'Capital Redemption') - detail(q, 'Securities Premium'));
      expect(q.errors.find((e) => e.key)?.value).toBe(value);
    }
  });

  it('hand-checked: the cash test binds a listed company and not an unlisted one', () => {
    const seen = { listed: false, unlisted: false };
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<NumericQuestion>('A22.num-premium-cash-test', seed);
      const listed = /a listed company/.test(q.prompt.text);
      seen[listed ? 'listed' : 'unlisted'] = true;
      const [a, b] = ratio(q.prompt.text);
      const value = (detail(q, 'Equity shares') / b) * a * detail(q, 'Face value');
      const premium = detail(q, 'Securities Premium collected') + (listed ? 0 : detail(q, 'Securities Premium not'));
      expect(q.answer).toBe(value - detail(q, 'Capital Redemption') - premium);
    }
    expect(seen).toEqual({ listed: true, unlisted: true });
  });

  it('hand-checked: partly paid shares take free reserves only', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<NumericQuestion>('A22.num-partly-paid-bonus', seed);
      const need = detail(q, 'Equity shares') * (detail(q, 'Face value') - detail(q, 'Called up'));
      expect(q.answer).toBe(need);
      expect(q.errors.find((e) => e.key)?.value).toBe(need - detail(q, 'Capital Redemption') - detail(q, 'Securities Premium'));
    }
  });

  it('hand-checked: ex-right price, value of a right and the buyer’s average cost agree', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A22.num-renunciation-receipt', seed);
      const [n, o] = ratio(q.prompt.tables?.[0]?.rows[0]?.[1] ?? '');
      const cum = detail(q, 'Cum-right');
      const issue = detail(q, 'Issue price');
      const ex = (o * cum + n * issue) / (o + n);
      expect(Number.isInteger(ex)).toBe(true);
      expect(cum).toBeGreaterThan(ex);
      expect(ex).toBeGreaterThan(issue);
      expect(issue).toBeGreaterThanOrEqual(detail(q, 'Face value'));
      const h = amount(/holds ([\d,]+) shares/.exec(q.prompt.text)?.[1]);
      expect(q.answer).toBe(h * (cum - ex));
      const taken = (h / o) * n;
      expect((q.answer + taken * issue) / taken).toBe(ex);
    }
  });

  it('hand-checked: the rights go with the shares held after the bonus', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A22.num-capital-after-bonus-rights', seed);
      const t = q.prompt.text;
      const [a, b] = ratio(/\d+ bonus shares? for every \d+ shares held/.exec(t)?.[0] ?? '');
      const [n, o] = ratio(/\d+ new shares? for every \d+ shares held/.exec(t)?.[0] ?? '');
      const held = amount(/has ([\d,]+) fully paid/.exec(t)?.[1]);
      const face = amount(/of (₹ [\d,]+) each/.exec(t)?.[1]);
      const afterBonus = held + (held / b) * a;
      expect(q.answer).toBe((afterBonus + (afterBonus / o) * n) * face);
    }
  });

  it('the bonus never draws on the Revaluation Reserve in any entry or format answer', () => {
    for (const id of ['A22.entry-bonus-sequence', 'A22.entry-bonus-exclusions']) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = build<EntryQuestion>(id, seed);
        expect(q.answer.some((l) => l.account === 'Revaluation Reserve A/c'), id).toBe(false);
      }
    }
    for (let seed = 1; seed <= 100; seed++) {
      const q = build<FormatQuestion>('A22.format-reserves-note', seed);
      expect(q.answer.find((r) => r.label === 'Revaluation Reserve')?.cells[0]).toBe(0);
    }
  });

  it('every set has balanced entries and its marks add up, within 5 to 10 marks', () => {
    for (const id of ['A22.set-call-then-bonus', 'A22.set-partly-paid-bonus', 'A22.set-bonus-and-rights']) {
      for (const seed of [1, 2, 3, 4]) {
        const q = build<SetQuestion>(id, seed);
        expect(q.items.reduce((s, i) => s + i.marks, 0), id).toBe(q.marks);
        expect(q.marks, id).toBeGreaterThanOrEqual(5);
        expect(q.marks, id).toBeLessThanOrEqual(10);
        for (const it of q.items) {
          if (it.kind !== 'entry') continue;
          const dr = it.answer.filter((l) => l.side === 'dr').reduce((s, l) => s + l.amount, 0);
          const cr = it.answer.filter((l) => l.side === 'cr').reduce((s, l) => s + l.amount, 0);
          expect(dr, id).toBe(cr);
        }
      }
    }
  });

  it('format templates mark their own answer full and a wrong cell short', () => {
    for (const id of ['A22.format-reserves-note', 'A22.format-share-capital-note']) {
      const q = build<FormatQuestion>(id, 4);
      const rows = q.answer.map((r) => ({ label: r.label, cells: r.cells }));
      expect(mark(q, { kind: 'format', rows }).correct, id).toBe(true);
      const wrong = rows.map((r, i) => (i === 3 ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 1)) } : r));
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
