import { describe, expect, it } from 'vitest';
import type { EntryQuestion, McqQuestion, NumericQuestion, Question, SetQuestion } from '@/content/types';
import { fact } from '@/content/facts';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A24';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const byId = (id: string): Template => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
};
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const n = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));
const row = (q: Question, label: string) => n(q.prompt.tables?.[0]?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1]);
const words = (q: Question) => q.prompt.tables?.[0]?.rows.find((r) => r[0] === 'Class of company')?.[1] ?? '';

describe('A24 templates', () => {
  it('has about thirty templates and an answer for every kind the plan names', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    for (const k of ['numeric', 'entry', 'set', 'format', 'tf', 'mcq', 'long']) expect(templates.some((t) => t.kind === k), k).toBe(true);
    for (const d of ['easy', 'medium', 'complex']) expect(templates.some((t) => t.difficulty === d), d).toBe(true);
  });

  it('passes the 300-seed harness', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every verify rejects a tampered answer', () => {
    const tampered = (q: Question): Question | null => {
      switch (q.kind) {
        case 'numeric':
          return { ...q, answer: q.answer + 1000 };
        case 'tf':
          return { ...q, answer: !q.answer, errors: [] };
        case 'mcq':
          return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
        case 'entry':
          return { ...q, answer: q.answer.map((l) => ({ ...l, amount: l.amount + 1000 })) };
        case 'format':
          return { ...q, answer: q.answer.map((r) => ({ ...r, cells: r.cells.map((c) => (c === null ? null : c + 1000)) })) };
        case 'set': {
          const first = q.items[0];
          const changed = first ? tampered(first) : null;
          return changed ? { ...q, items: [changed as (typeof q.items)[number], ...q.items.slice(1)] } : null;
        }
        case 'long':
          return { ...q, steps: [...q.steps].reverse() };
      }
    };
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = buildQuestion(t, seed).question;
        const bad = tampered(q);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        if (bad) expect(t.verify(bad), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('reads the rule figures from the facts module', () => {
    const d = fact('drrAdequacyPct', '2026-04-01');
    const i = fact('drrInvestmentPct', '2026-04-01');
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A24.num-drr-topup', seed);
      expect(q.answer).toBe((row(q, 'Debentures outstanding') * d) / 100 - row(q, 'Debenture Redemption Reserve'));
      const r = build<NumericQuestion>('A24.num-investment', seed);
      expect(r.answer).toBe((row(r, 'Debentures maturing') * i) / 100);
      expect(r.conventions.join(' ')).toContain('16 August 2019');
    }
  });

  it('gives the reserve by class: only the other unlisted company keeps one', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = build<NumericQuestion>('A24.num-drr-class', seed);
      const w = words(q);
      seen.add(w);
      if (w.startsWith('An unlisted company')) expect(q.answer).toBeGreaterThan(0);
      else expect(q.answer).toBe(0);
    }
    expect(seen.size).toBe(8);
  });

  it('states the class and treats a listed public issue as investing without a reserve', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = build<McqQuestion>('A24.mcq-class-treatment', seed);
      const w = words(q);
      const chosen = q.options.find((o) => o.id === q.answer)?.text ?? '';
      if (w.startsWith('A listed')) expect(chosen).toBe('No Debenture Redemption Reserve; investment or deposit required');
      else if (w.startsWith('An unlisted company')) expect(chosen).toBe('Debenture Redemption Reserve required; investment or deposit required');
      else expect(chosen).toBe('No Debenture Redemption Reserve; no investment or deposit');
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
    }
  });

  it('never tests a listed private placement, where the rule moved after 2020', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const w = words(buildQuestion(t, seed).question);
        if (w.startsWith('A listed')) expect(w).toContain('public issue');
      }
    }
  });

  it('works the conversion by hand', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A24.num-conversion-shares', seed);
      expect(q.answer).toBe((row(q, 'Debentures converted') * (100 + row(q, 'Premium'))) / row(q, 'Issue price'));
      expect(Number.isInteger(q.answer)).toBe(true);
      const r = build<NumericQuestion>('A24.num-conversion-ratio', seed);
      const [a, b] = r.display.split(':').map(Number) as [number, number];
      expect(a * row(r, 'Issue price')).toBe(b * (100 + row(r, 'Premium')));
    }
  });

  it('keeps every wrong amount off the answer and marks it wrong', () => {
    for (const t of templates) {
      if (t.kind !== 'numeric') continue;
      for (let seed = 1; seed <= 30; seed++) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        expect(q.errors.filter((e) => e.key === true).length, t.id).toBe(1);
        for (const e of q.errors) expect(e.value, t.id).not.toBe(q.answer);
      }
    }
  });

  it('never offers a superseded percentage', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 20; seed++) expect(JSON.stringify(buildQuestion(t, seed).question), t.id).not.toMatch(/\b(25|50)% of (the )?(value|debentures outstanding)/);
    }
  });

  it('the sets balance, add up and mark full on their own answers', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const j = build<SetQuestion>('A24.set-lump-sum-journal', seed);
      expect(j.items).toHaveLength(5);
      expect(j.items.reduce((s, i) => s + i.marks, 0)).toBe(j.marks);
      for (const it of j.items) {
        const e = it as EntryQuestion;
        const side = (x: 'dr' | 'cr') => e.answer.filter((l) => l.side === x).reduce((s, l) => s + l.amount, 0);
        expect(side('dr')).toBe(side('cr'));
      }
      const s = build<SetQuestion>('A24.set-redemption-schedule', seed);
      const total = row(s, 'Debentures on');
      const k = row(s, 'Number of equal');
      const a = s.items[0] as NumericQuestion;
      const e = s.items[4] as NumericQuestion;
      expect(a.answer).toBe((total / k) * 0.15);
      expect(e.answer).toBe(((2 * total) / k) * 0.1);
      expect(mark(a, { kind: 'numeric', text: String(a.answer) }).correct).toBe(true);
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 12; seed++) prompts.add(JSON.stringify(buildQuestion(t, seed).question.prompt));
      expect(prompts.size, t.id).toBeGreaterThan(3);
    }
  });
});
