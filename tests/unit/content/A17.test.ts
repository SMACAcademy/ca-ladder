import { describe, expect, it } from 'vitest';
import type {
  EntryQuestion,
  FormatQuestion,
  McqQuestion,
  NumericQuestion,
  Question,
  Response,
  SetQuestion,
} from '@/content/types';
import { Fraction } from '@/engine/math/fraction';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A17';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty']][] = [
  ['A17.mcq-new-ratio-old-ratio', 'mcq', 'easy'],
  ['A17.mcq-new-ratio-equal', 'mcq', 'medium'],
  ['A17.mcq-new-ratio-surrender', 'mcq', 'medium'],
  ['A17.sacrificing-ratio-stated', 'numeric', 'medium'],
  ['A17.sacrificing-ratio-surrender', 'numeric', 'easy'],
  ['A17.new-ratio-profit-share', 'numeric', 'medium'],
  ['A17.tf-sacrificing-ratio', 'tf', 'easy'],
  ['A17.revaluation-result', 'numeric', 'easy'],
  ['A17.revaluation-partner-share', 'numeric', 'medium'],
  ['A17.entry-revaluation-item', 'entry', 'easy'],
  ['A17.entry-revaluation-transfer', 'entry', 'easy'],
  ['A17.format-revaluation-account', 'format', 'medium'],
  ['A17.mcq-revaluation-effect', 'mcq', 'easy'],
  ['A17.tf-revaluation', 'tf', 'easy'],
  ['A17.entry-reserve-transfer', 'entry', 'easy'],
  ['A17.entry-accumulated-loss', 'entry', 'medium'],
  ['A17.reserve-partner-share', 'numeric', 'easy'],
  ['A17.tf-reserves', 'tf', 'easy'],
  ['A17.premium-amount', 'numeric', 'easy'],
  ['A17.premium-credit', 'numeric', 'medium'],
  ['A17.entry-capital-and-premium', 'entry', 'easy'],
  ['A17.entry-premium-distribution', 'entry', 'medium'],
  ['A17.entry-goodwill-not-brought', 'entry', 'medium'],
  ['A17.entry-goodwill-partly-brought', 'entry', 'complex'],
  ['A17.entry-existing-goodwill', 'entry', 'medium'],
  ['A17.mcq-goodwill-treatment', 'mcq', 'easy'],
  ['A17.tf-goodwill', 'tf', 'medium'],
  ['A17.hidden-goodwill', 'numeric', 'medium'],
  ['A17.hidden-goodwill-share', 'numeric', 'complex'],
  ['A17.entry-hidden-goodwill', 'entry', 'complex'],
  ['A17.tf-hidden-goodwill', 'tf', 'medium'],
  ['A17.new-partner-capital', 'numeric', 'medium'],
  ['A17.new-partner-capital-adjusted', 'numeric', 'complex'],
  ['A17.old-capital-adjustment', 'numeric', 'complex'],
  ['A17.entry-capital-adjustment', 'entry', 'complex'],
  ['A17.tf-capital-adjustment', 'tf', 'medium'],
  ['A17.format-capital-accounts', 'format', 'complex'],
  ['A17.format-balance-sheet', 'format', 'complex'],
  ['A17.set-full-admission', 'set', 'complex'],
  ['A17.set-journalise-admission', 'set', 'medium'],
  ['A17.long-adjustments-on-admission', 'long', 'medium'],
  ['A17.long-why-revalue', 'long', 'easy'],
];

const CONCEPTS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];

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

/** Old ratio terms from the opening sentence. */
const oldRatio = (text: string) => (/sharing profits in the ratio (\d+(?::\d+)+)/.exec(text)?.[1] ?? '').split(':').map(Number);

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

describe('A17 admission of a partner generators', () => {
  it('has at least 30 templates with the planned kinds, difficulties and concepts', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map(([id]) => id).sort());
    for (const [id, kind, difficulty] of IDS) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.topicId, id).toBe('A17');
      expect(CONCEPTS, id).toContain(t.conceptId);
    }
    for (const c of CONCEPTS) expect(templates.filter((t) => t.conceptId === c).length, c).toBeGreaterThanOrEqual(3);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(8);
  });

  it('all A17 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 60_000);

  it('verify rejects a tampered answer for every template', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const q = buildQuestion(t, seed).question;
        if (q.kind === 'long') continue; // long answers are self-marked; verify checks step order and wording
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
        if (q.kind === 'mcq') {
          expect(q.errors.map((e) => e.value).sort(), `${t.id} ${seed}`).toEqual(q.options.map((o) => o.id).filter((x) => x !== q.answer).sort());
        }
      }
    }
  });

  it('A17.mcq-new-ratio-old-ratio: the marked option is old share × (1 − new share), worked in integers', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('A17.mcq-new-ratio-old-ratio', seed);
      const old = oldRatio(q.prompt.text);
      const [, p, d] = /for a (\d+)\/(\d+) share/.exec(q.prompt.text) ?? [];
      const [np, nd] = [Number(p), Number(d)];
      // Terms over the common denominator sum(old) x nd.
      const want = [...old.map((t) => t * (nd - np)), np * sum(old)];
      const got = (q.options.find((o) => o.id === q.answer)?.text ?? '').split(':').map(Number);
      expect(got.length, `seed ${seed}`).toBe(want.length);
      got.forEach((g, i) => expect(g * (want[0] ?? 0), `seed ${seed}`).toBe((want[i] ?? 0) * (got[0] ?? 0)));
    }
  });

  it('A17.sacrificing-ratio-stated: old − new by cross-multiplication', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A17.sacrificing-ratio-stated', seed);
      const [a = 0, b = 0] = oldRatio(q.prompt.text);
      const [x = 0, y = 0, z = 0] = (/is agreed at (\d+:\d+:\d+)/.exec(q.prompt.text)?.[1] ?? '').split(':').map(Number);
      const n = x + y + z;
      const o = a + b;
      const sacA = a * n - x * o;
      const sacB = b * n - y * o;
      expect(sacA > 0 && sacB > 0, `seed ${seed}`).toBe(true);
      expect(near(q.answer, sacA / sacB), `seed ${seed}`).toBe(true);
      expect(q.errors.find((e) => e.key)?.value).toBeCloseTo(a / b, 9);
    }
  });

  it('A17.revaluation-result: gains less losses from the table, sign kept', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A17.revaluation-result', seed);
      let net = 0;
      for (const [name = '', book, change = ''] of q.prompt.tables?.[0]?.rows ?? []) {
        const b = money(book);
        const pct = Number(/(\d+)%/.exec(change)?.[1] ?? 0);
        const amt = money(/₹ [\d,]+/.exec(change)?.[0]);
        if (change.startsWith('Increase')) net += (b * pct) / 100;
        else if (change.startsWith('Reduce by ₹')) net += amt; // a liability falls
        else if (change.startsWith('Reduce')) net -= (b * pct) / 100;
        else if (change.startsWith('Revalue at')) net += amt - b;
        else if (change.startsWith('Provide')) net -= (b * pct) / 100;
        else if (change.includes('liability')) net -= amt;
        else if (change.includes('asset')) net += amt;
        else throw new Error(`unread change for ${name}`);
      }
      expect(q.answer, `seed ${seed}`).toBe(net);
      expect(q.display).toMatch(net > 0 ? /^Profit of ₹/ : /^Loss of ₹/);
    }
  });

  it('A17.premium-amount and A17.hidden-goodwill follow their formulas', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A17.hidden-goodwill', seed);
      const k = money(/brings (₹ [\d,]+)\./.exec(q.prompt.text)?.[1]);
      const [, p, d] = /for a (\d+)\/(\d+) share/.exec(q.prompt.text) ?? [];
      if (p !== undefined) {
        const caps = (q.prompt.tables?.[0]?.rows ?? []).map((r) => money(r[1]));
        expect(q.answer, `seed ${seed}`).toBe((k * Number(d)) / Number(p) - sum(caps) - k);
        expect(q.answer).toBeGreaterThan(0);
      }
    }
    const q = build<NumericQuestion>('A17.premium-amount', 1);
    expect(q.errors.some((e) => e.key === true)).toBe(true);
  });

  it('A17.new-partner-capital: old capital ÷ (1 − s) × s', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A17.new-partner-capital', seed);
      const caps = (q.prompt.tables?.[0]?.rows ?? []).map((r) => money(r[1]));
      const m = /for a (\d+)\/(\d+) share/.exec(q.prompt.text);
      if (m) {
        const [p, d] = [Number(m[1]), Number(m[2])];
        expect(q.answer, `seed ${seed}`).toBe((sum(caps) * p) / (d - p));
      }
    }
  });

  it('A17 entries balance and the key mistake differs from the answer', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = build<EntryQuestion>(t.id, seed);
        const side = (s: 'dr' | 'cr') => sum(q.answer.filter((l) => l.side === s).map((l) => l.amount));
        expect(side('dr'), `${t.id} ${seed}`).toBe(side('cr'));
        expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
      }
    }
  });

  it('A17 formats balance: Revaluation Account sides, each capital column, balance sheet sides', () => {
    const totals = (q: FormatQuestion) => {
      const body = q.answer.filter((r) => !r.subtotal);
      const total = q.answer.find((r) => r.subtotal);
      return { body, total };
    };
    for (let seed = 1; seed <= 20; seed++) {
      const reval = build<FormatQuestion>('A17.format-revaluation-account', seed);
      const r = totals(reval);
      expect(sum(r.body.map((x) => x.cells[0] ?? 0)), `reval ${seed}`).toBe(sum(r.body.map((x) => x.cells[1] ?? 0)));
      expect(r.total?.cells[0]).toBe(r.total?.cells[1]);

      const caps = build<FormatQuestion>('A17.format-capital-accounts', seed);
      const c = totals(caps);
      caps.columns.forEach((_, j) => {
        const side = (p: string) => sum(c.body.filter((x) => x.label.startsWith(p)).map((x) => x.cells[j] ?? 0));
        expect(side('To '), `caps ${seed} col ${j}`).toBe(side('By '));
        expect(c.total?.cells[j]).toBe(side('By '));
      });
      expect(caps.answer.find((x) => x.given)?.label).toBe('By Balance b/d');

      const bs = build<FormatQuestion>('A17.format-balance-sheet', seed);
      const b = totals(bs);
      expect(sum(b.body.map((x) => x.cells[0] ?? 0)), `bs ${seed}`).toBe(sum(b.body.map((x) => x.cells[1] ?? 0)));
      expect(bs.answer.some((x) => x.label === 'General Reserve')).toBe(false);
      expect(bs.answer.length).toBeLessThanOrEqual(25);
    }
  });

  it('A17.set-full-admission is a 10-mark set of three formats (3 + 4 + 3) whose capitals agree with the balance sheet', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<SetQuestion>('A17.set-full-admission', seed);
      expect(q.marks).toBe(10);
      expect(q.items.map((i) => [i.kind, i.marks])).toEqual([['format', 3], ['format', 4], ['format', 3]]);
      const [, caps, bs] = q.items as FormatQuestion[];
      const close = caps?.answer.find((r) => r.label === 'To Balance c/d')?.cells ?? [];
      const names = (caps?.columns ?? []).map((c) => c.replace(' ₹', ''));
      names.forEach((n, j) => expect(bs?.answer.find((r) => r.label === `${n}'s Capital`)?.cells[0], `seed ${seed} ${n}`).toBe(close[j]));
      expect(q.items.every((i) => i.id.startsWith(`gen:A17.set-full-admission:1:${seed}#`))).toBe(true);
    }
  });
});
