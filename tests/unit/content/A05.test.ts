import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, Response, SetQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A05';
import { sideTotal } from '@/generators/A/A05.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const amount = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));

function response(q: Question): Response {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: q.answer };
    case 'tf':
      return { kind: 'tf', value: q.answer };
    case 'numeric':
      return { kind: 'numeric', text: String(q.answer) };
    case 'entry':
      return { kind: 'entry', lines: q.answer };
    case 'format':
      return { kind: 'format', rows: q.answer.map((r) => ({ label: r.label, cells: r.cells })) };
    case 'set':
      return { kind: 'set', items: q.items.map(response) };
    case 'long':
      return { kind: 'long', tickedSteps: q.steps.map((_, i) => i) };
  }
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

describe('A05 generators', () => {
  it('has distinct ids, stays near the planned count and covers every concept', () => {
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.length).toBeLessThanOrEqual(36);
    expect(new Set(templates.map((t) => t.conceptId))).toEqual(new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']));
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.some((t) => t.difficulty === d)).toBe(true);
  });

  it('all templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 30_000);

  it('every verify rejects a tampered answer', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q) as never), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('every question marks correct with its own answer', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) {
        const q = buildQuestion(t, seed).question;
        const r = mark(q, response(q));
        expect(r.correct, `${t.id} seed ${seed}`).toBe(true);
        expect(r.score, `${t.id} seed ${seed}`).toBe(r.maxScore);
      }
    }
  });

  it('every wrong entry balances, offers its accounts and differs from the answer', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as EntryQuestion;
        expect(q.errors.length, t.id).toBeGreaterThanOrEqual(2);
        for (const e of q.errors) {
          expect(sideTotal(e.value, 'dr'), `${t.id}: ${e.mistake}`).toBe(sideTotal(e.value, 'cr'));
          for (const l of e.value) expect(q.accounts, `${t.id}: ${e.mistake}`).toContain(l.account);
          expect(mark(q, { kind: 'entry', lines: e.value }).correct, `${t.id}: ${e.mistake}`).toBe(false);
        }
      }
    }
  });

  it('every mcq shows four distinct options with one mistake for each wrong option', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      }
    }
  });

  it('A05.purchases-book-net takes trade discount off the whole purchase', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<NumericQuestion>('A05.purchases-book-net', seed);
      const m = /(\d+) .*? at ₹ ([\d,]+) each and (\d+) .*? at ₹ ([\d,]+) each.*less (\d+)%/.exec(q.prompt.text);
      if (!m) throw new Error('no match');
      const gross = Number(m[1]) * amount(m[2]) + Number(m[3]) * amount(m[4]);
      expect(q.answer).toBe((gross * (100 - Number(m[5]))) / 100);
      expect(q.errors.find((e) => e.key)?.value).toBe(gross);
    }
  });

  it('A05.sales-book-total leaves out the cash sale and the old printer', () => {
    const q = build<NumericQuestion>('A05.sales-book-total', 5);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    expect(rows).toHaveLength(5);
    let total = 0;
    for (const r of rows) {
      if (/for cash|old office printer/.test(r[1] ?? '')) continue;
      const rate = r[3] === 'Nil' ? 0 : amount(r[3]);
      total += (amount(r[2]) * (100 - rate)) / 100;
    }
    expect(q.answer).toBe(total);
  });

  it('A05.entry-opening gives capital as assets less liabilities', () => {
    for (const seed of [1, 2, 3]) {
      const q = build<EntryQuestion>('A05.entry-opening', seed);
      const n = (q.prompt.tables?.[0]?.rows ?? []).map((r) => amount(r[1]));
      const capital = q.answer.find((l) => l.account === 'Capital A/c')?.amount;
      expect(capital).toBe((n[0] ?? 0) + (n[1] ?? 0) + (n[2] ?? 0) + (n[3] ?? 0) + (n[4] ?? 0) - (n[5] ?? 0) - (n[6] ?? 0));
    }
  });

  it('A05.format-three-column covers both closing bank positions and its sides agree', () => {
    let overdraft = 0;
    let favourable = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const q = build<FormatQuestion>('A05.format-three-column', seed);
      const dr = q.answer.find((r) => r.label === 'Total of debit side');
      const cr = q.answer.find((r) => r.label === 'Total of credit side');
      expect(dr?.cells[1]).toBe(cr?.cells[1]);
      expect(dr?.cells[2]).toBe(cr?.cells[2]);
      if (q.answer.some((r) => r.label === 'To Balance c/d')) overdraft++;
      else favourable++;
    }
    expect(overdraft).toBeGreaterThan(0);
    expect(favourable).toBeGreaterThan(0);
  });

  it('A05.set-month-books adds its parts to its marks', () => {
    const q = build<SetQuestion>('A05.set-month-books', 3);
    expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(q.marks);
  });
});
