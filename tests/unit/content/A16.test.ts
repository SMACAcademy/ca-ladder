import { describe, expect, it } from 'vitest';
import type {
  EntryQuestion,
  FormatQuestion,
  NumericQuestion,
  Question,
  Response,
  SetQuestion,
} from '@/content/types';
import { Fraction } from '@/engine/math/fraction';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A16';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty']][] = [
  ['A16.purchased-goodwill', 'numeric', 'easy'],
  ['A16.entry-purchased-goodwill', 'entry', 'medium'],
  ['A16.simple-average', 'numeric', 'easy'],
  ['A16.average-with-loss', 'numeric', 'medium'],
  ['A16.weighted-average', 'numeric', 'medium'],
  ['A16.adjusted-one-item', 'numeric', 'easy'],
  ['A16.remuneration-interest', 'numeric', 'medium'],
  ['A16.rectified-profits', 'numeric', 'complex'],
  ['A16.normal-profit', 'numeric', 'easy'],
  ['A16.super-profit', 'numeric', 'medium'],
  ['A16.super-with-remuneration', 'numeric', 'complex'],
  ['A16.capital-employed-goodwill', 'numeric', 'complex'],
  ['A16.format-super-statement', 'format', 'medium'],
  ['A16.annuity', 'numeric', 'medium'],
  ['A16.capitalise-average', 'numeric', 'medium'],
  ['A16.capitalise-super', 'numeric', 'medium'],
  ['A16.hidden-goodwill', 'numeric', 'medium'],
  ['A16.sacrificing-ratio', 'numeric', 'easy'],
  ['A16.gaining-ratio', 'numeric', 'easy'],
  ['A16.entry-change-in-ratio', 'entry', 'medium'],
  ['A16.entry-admission-capital', 'entry', 'medium'],
  ['A16.entry-cash-direct', 'entry', 'easy'],
  ['A16.entry-retire-or-death', 'entry', 'medium'],
  ['A16.entry-existing-goodwill', 'entry', 'medium'],
  ['A16.entry-retire-and-admit', 'entry', 'complex'],
  ['A16.unrecorded-stages', 'numeric', 'complex'],
  ['A16.format-balance-sheet', 'format', 'complex'],
  ['A16.set-value-three-ways', 'set', 'complex'],
  ['A16.set-goodwill-on-retirement', 'set', 'complex'],
  ['A16.tf-nature', 'tf', 'easy'],
  ['A16.tf-recording', 'tf', 'medium'],
  ['A16.tf-average', 'tf', 'easy'],
  ['A16.tf-super-methods', 'tf', 'medium'],
  ['A16.tf-hidden', 'tf', 'easy'],
  ['A16.tf-treatment', 'tf', 'medium'],
  ['A16.long-not-recorded', 'long', 'medium'],
  ['A16.long-treatments', 'long', 'medium'],
];

const CONCEPTS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** '₹ 1,20,000' as 120000. */
const money = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** What a learner types for a numeric value: a ratio as 'a:b', anything else as the number. */
function typed(q: NumericQuestion, value: number): string {
  if (q.unit !== 'ratio') return String(value);
  const f = Fraction.from(value, 1000);
  return `${f.numerator}:${f.denominator}`;
}

/** The response a learner gives by entering the model answer. */
function correctResponse(q: Question): Response {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: q.answer };
    case 'tf':
      return { kind: 'tf', value: q.answer };
    case 'numeric':
      return { kind: 'numeric', text: typed(q, q.answer) };
    case 'entry':
      return { kind: 'entry', lines: q.answer };
    case 'format':
      return { kind: 'format', rows: q.answer.map((r) => ({ label: r.label, cells: r.cells })) };
    case 'set':
      return { kind: 'set', items: q.items.map(correctResponse) };
    case 'long':
      return { kind: 'long', tickedSteps: q.steps.map((_, i) => i) };
  }
}

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.unit === 'ratio' ? q.answer + 0.5 : q.answer + 1000 };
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

describe('A16 goodwill generators', () => {
  it('has the planned templates with their kinds, difficulties and concepts', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map(([id]) => id).sort());
    for (const [id, kind, difficulty] of IDS) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.topicId, id).toBe('A16');
      expect(CONCEPTS, id).toContain(t.conceptId);
    }
    for (const c of CONCEPTS) expect(templates.filter((t) => t.conceptId === c).length, c).toBeGreaterThanOrEqual(2);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(8);
  });

  it('all A16 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 60_000);

  it('verify rejects a tampered answer for every template', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const q = buildQuestion(t, seed).question;
        if (q.kind === 'long') continue; // long answers are self-marked; verify checks step wording
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('every template’s own answer marks full and every listed mistake is marked wrong with its feedback', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = buildQuestion(t, seed).question;
        const result = mark(q, correctResponse(q));
        expect(result.correct, `${t.id} seed ${seed}`).toBe(true);
        expect(result.score, `${t.id} seed ${seed}`).toBe(q.marks);
        if (q.kind === 'numeric') {
          for (const e of q.errors) {
            const r = mark(q, { kind: 'numeric', text: typed(q, e.value) });
            expect(r.correct, `${t.id} ${seed} ${e.mistake}`).toBe(false);
            expect(r.feedback?.mistake, `${t.id} ${seed}`).toBe(e.mistake);
          }
        }
        if (q.kind === 'entry') {
          for (const e of q.errors) expect(mark(q, { kind: 'entry', lines: e.value }).feedback?.mistake, `${t.id} ${seed}`).toBe(e.mistake);
        }
      }
    }
  });

  it('A16 entries balance, and every listed mistake balances too', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = build<EntryQuestion>(t.id, seed);
        const side = (ls: EntryQuestion['answer'], s: 'dr' | 'cr') => sum(ls.filter((l) => l.side === s).map((l) => l.amount));
        expect(side(q.answer, 'dr'), `${t.id} ${seed}`).toBe(side(q.answer, 'cr'));
        expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
        for (const e of q.errors) {
          expect(side(e.value, 'dr'), `${t.id} ${seed} ${e.mistake}`).toBe(side(e.value, 'cr'));
          expect(e.value.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('every printed annuity factor is the true present value to four places', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<NumericQuestion>('A16.annuity', seed);
      const [, n, r, f] = /annuity of ₹ 1 for (\d) years at (\d+)% is (\d\.\d+)/.exec(q.prompt.text) ?? [];
      let pv = 0;
      for (let i = 1; i <= Number(n); i++) pv += (1 + Number(r) / 100) ** -i;
      expect(Math.abs(pv - Number(f)), `seed ${seed}`).toBeLessThan(0.00006);
    }
  });

  it('A16 goodwill stays believable: at most 2.5 times the average profit', () => {
    for (let seed = 1; seed <= 100; seed++) {
      for (const id of ['A16.capitalise-average', 'A16.capitalise-super']) {
        const q = build<NumericQuestion>(id, seed);
        expect(q.answer, `${id} ${seed}`).toBeGreaterThan(0);
        expect(q.answer, `${id} ${seed}`).toBeLessThanOrEqual(2.5 * money(/average profit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]));
      }
    }
  });

  it('A16.capitalise-average and A16.capitalise-super give the same goodwill on the same figures', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<NumericQuestion>('A16.capitalise-super', seed);
      const avg = money(/average profit of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const ce = money(/capital employed of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const r = Number(/return is (\d+)%/.exec(q.prompt.text)?.[1]);
      expect(near((avg * 100) / r - ce, q.answer), `seed ${seed}`).toBe(true);
    }
  });

  it('A16.entry-admission-capital: a partner who gives up nothing is not credited', () => {
    let seen = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const q = build<EntryQuestion>('A16.entry-admission-capital', seed);
      if (q.answer.filter((l) => l.side === 'cr').length === 2) seen += 1;
      expect(q.answer.filter((l) => l.side === 'dr')).toHaveLength(1);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('A16.format-balance-sheet: all four goodwill treatments appear, the sheet balances and shows no goodwill', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<FormatQuestion>('A16.format-balance-sheet', seed);
      for (const w of ['privately', 'withdraw', 'stays in the business', 'adjusted through']) if (q.prompt.text.includes(w)) seen.add(w);
      const body = q.answer.filter((r) => !r.subtotal);
      expect(sum(body.map((r) => r.cells[0] ?? 0)), `seed ${seed}`).toBe(sum(body.map((r) => r.cells[1] ?? 0)));
      expect(q.answer.some((r) => r.label === 'Goodwill')).toBe(false);
    }
    expect(seen.size).toBe(4);
  });

  it('the sets carry the planned marks and item ids', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const a = build<SetQuestion>('A16.set-value-three-ways', seed);
      expect(a.marks).toBe(10);
      expect(a.items.map((i) => i.kind)).toEqual(['numeric', 'numeric', 'numeric', 'numeric', 'entry']);
      expect(a.items.every((i) => i.id.startsWith(`gen:A16.set-value-three-ways:1:${seed}#`))).toBe(true);
      const b = build<SetQuestion>('A16.set-goodwill-on-retirement', seed);
      expect(b.marks).toBe(8);
      expect(b.items.map((i) => i.kind)).toEqual(['numeric', 'numeric', 'numeric', 'entry']);
    }
  });
});
