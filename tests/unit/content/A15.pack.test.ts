import { describe, expect, it } from 'vitest';
import { pack } from '@/content/A/A15.pack';
import { validatePack } from '@/content/schema';
import type { McqQuestion, Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/A/A15';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_TITLES: [string, string][] = [
  ['c1', 'Partnership firm and LLP'],
  ['c2', 'When the deed is silent'],
  ['c3', 'Fixed and fluctuating capitals'],
  ['c4', 'Interest on capital'],
  ['c5', 'Interest on drawings'],
  ['c6', 'Salary, commission and the appropriation account'],
  ['c7', 'Guarantee of minimum profit'],
  ['c8', 'Past adjustments'],
];

const LADDER: [string, string, number, number][] = [
  ['A15.L01', 'lesson', 0, 1],
  ['A15.L02', 'cards', 0, 1],
  ['A15.L03', 'recognition', 10, 0.8],
  ['A15.L04', 'practice', 8, 0.7],
  ['A15.L05', 'guided', 6, 0.7],
  ['A15.L06', 'medium', 8, 0.7],
  ['A15.L07', 'medium', 8, 0.7],
  ['A15.L08', 'complex', 6, 0.7],
  ['A15.L09', 'mixed', 10, 0.7],
  ['A15.L10', 'challenge', 10, 0.6],
  ['A15.L11', 'long', 2, 0.6],
];

const HW_MARKS: Record<QuestionKind, [number, number]> = {
  tf: [2, 2],
  mcq: [1, 1],
  numeric: [2, 4],
  entry: [2, 2],
  format: [5, 5],
  long: [4, 5],
  set: [1, 20],
};

/** A stand-in template so `checkQuestion` can run its shape and text rules on a hand-written question. */
function stubTemplate(q: Question): Template {
  return {
    id: q.templateId,
    topicId: q.topicId,
    conceptId: q.conceptId,
    kind: q.kind,
    difficulty: q.difficulty,
    version: 1,
    marks: q.marks,
    generate: () => null,
    verify: () => true,
  };
}

/** Harness issues for a question that is not built from a template (the rebuild check does not apply). */
function issuesOf(q: Question) {
  return checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter(
    (i) => i.rule !== 'stable-id',
  );
}

/** The response a learner gives by entering the model answer. */
function correctResponse(q: Question): Response {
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
      return { kind: 'set', items: q.items.map(correctResponse) };
    case 'long':
      return { kind: 'long', tickedSteps: q.steps.map((_, i) => i) };
  }
}

const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));

/** Every learner-facing string in the pack outside its questions. */
function packStrings(): string[] {
  const out: string[] = [pack.topic.title, pack.topic.summary, pack.topic.unitTitle];
  for (const c of pack.concepts) out.push(c.title, c.oneLiner);
  for (const c of pack.cards) out.push(c.front, c.back, c.example, c.usualMistake);
  for (const g of pack.glossary) out.push(g.term, g.definition);
  for (const l of pack.ladder) out.push(l.title);
  for (const b of pack.lesson) {
    switch (b.type) {
      case 'text':
      case 'why':
        out.push(b.md);
        break;
      case 'example':
        out.push(b.title, b.md);
        if (b.table) out.push(...b.table.head, ...b.table.rows.flat());
        break;
      case 'steps':
        out.push(b.title, ...b.steps.flatMap((s) => [s.title, s.md]));
        break;
      case 'table':
        out.push(...b.table.head, ...b.table.rows.flat());
        if (b.table.caption !== undefined) out.push(b.table.caption);
        break;
      case 'diagram':
        out.push(b.alt);
        break;
      case 'check':
        break;
    }
  }
  return out;
}

const rupeeAmounts = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));

describe('A15 topic pack', () => {
  it('A15 pack validates', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);

    expect(pack.topic).toMatchObject({
      id: 'A15',
      courseId: 'A',
      unitId: 'A-U10',
      unitTitle: 'Partnership and LLP Accounts',
      title: 'Partnership basics and profit appropriation; LLP accounts',
      order: 15,
    });
    expect(pack.concepts.map((c) => [c.id, c.title])).toEqual(CONCEPT_TITLES);
    for (const c of pack.concepts) {
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }

    expect(pack.cards).toHaveLength(16);
    for (const [id] of CONCEPT_TITLES) {
      expect(pack.cards.filter((c) => c.conceptId === id).length).toBeGreaterThanOrEqual(2);
    }
    expect(pack.glossary).toHaveLength(10);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(10);
  });

  it('lesson opens with the story firm and has a worked example, tables and a why', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(5);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') {
      expect(first.md).toMatch(/Meera and Farhan/);
      expect(first.md).toMatch(/LLP/);
    }
  });

  it('the worked example adds up: the appropriation account balances and the shares follow 3:2', () => {
    const steps = pack.lesson.find((b) => b.type === 'steps');
    if (steps?.type !== 'steps') throw new Error('no worked example');
    const account = steps.steps.find((s) => /Appropriation Account/.test(s.title))?.md ?? '';
    const totals = [...account.matchAll(/Total (₹ [\d,]+)/g)].map((m) => m[1]);
    expect(totals).toHaveLength(2);
    expect(totals[0]).toBe(totals[1]);
    const note = steps.steps.find((s) => /profit to share/.test(s.title))?.md ?? '';
    const [divisible = 0, m = 0, f = 0] = rupeeAmounts(note).slice(-3);
    expect(m + f).toBe(divisible);
    expect(m * 2).toBe(f * 3);
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(16);
    for (const c of pack.cards) {
      expect(c.example).toMatch(/₹ \d/);
      expect(c.usualMistake.length).toBeGreaterThan(20);
    }
  });

  it('has 12 hand-written questions of the required kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 12 }, (_, i) => `hw:A15:${String(i + 1).padStart(2, '0')}`));
    const kinds = pack.handwritten.map((q) => q.kind);
    const count = (k: QuestionKind) => kinds.filter((x) => x === k).length;
    expect([count('tf'), count('mcq'), count('numeric'), count('entry'), count('format'), count('long')]).toEqual([3, 3, 3, 1, 1, 1]);
  });

  it('ladder has the eleven levels with the agreed kinds, counts and pass marks, ending in an exam-length level', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'challenge')?.timerSeconds).toBeUndefined();
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    const long = pack.ladder[10];
    expect(long?.source.templateIds).toEqual(['A15.set-appropriation-and-partners-accounts', 'A15.format-current-accounts-fixed', 'A15.long-firm-vs-llp']);
    expect(templates.find((t) => t.id === 'A15.set-appropriation-and-partners-accounts')?.marks).toBe(10);
  });

  it('every templateId referenced by the ladder exists in A15 templates', () => {
    const ids = new Set(templates.map((t) => t.id));
    const referenced = pack.ladder.flatMap((l) => l.source.templateIds ?? []);
    expect(referenced.length).toBeGreaterThan(0);
    expect(referenced.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('every question level draws from a non-empty pool of templates that match its filters', () => {
    for (const level of pack.ladder.slice(2)) {
      const { templateIds, difficulty, kinds, conceptIds } = level.source;
      const pool = templates.filter(
        (t) =>
          (!templateIds || templateIds.includes(t.id)) &&
          (!difficulty || difficulty.includes(t.difficulty)) &&
          (!kinds || kinds.includes(t.kind)) &&
          (!conceptIds || conceptIds.includes(t.conceptId)),
      );
      expect(pool.length, level.id).toBeGreaterThan(0);
      if (templateIds) expect(pool.length, level.id).toBe(templateIds.length);
      expect((level.source.handwrittenIds ?? []).length, level.id).toBeLessThan(level.count);
    }
  });

  it('every template is reachable from some question level', () => {
    const levels = pack.ladder.slice(2);
    for (const t of templates) {
      const reachable = levels.some(({ source: s }) =>
        s.templateIds ? s.templateIds.includes(t.id) : (!s.difficulty || s.difficulty.includes(t.difficulty)) && (!s.kinds || s.kinds.includes(t.kind)),
      );
      expect(reachable, t.id).toBe(true);
    }
  });

  it('every hand-written question is reachable from a ladder level of a fitting difficulty', () => {
    for (const q of pack.handwritten) {
      const levels = pack.ladder.filter((l) => l.source.handwrittenIds?.includes(q.id));
      expect(levels.length, q.id).toBeGreaterThan(0);
      for (const l of levels) {
        if (l.source.difficulty) expect(l.source.difficulty, `${q.id} in ${l.id}`).toContain(q.difficulty);
        if (l.source.kinds) expect(l.source.kinds, `${q.id} in ${l.id}`).toContain(q.kind);
      }
    }
  });

  it('hand-written questions pass checkQuestion text and marks rules', () => {
    for (const q of pack.handwritten) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.topicId).toBe('A15');
      const [lo, hi] = HW_MARKS[q.kind];
      expect(q.marks, q.id).toBeGreaterThanOrEqual(lo);
      expect(q.marks, q.id).toBeLessThanOrEqual(hi);
      if ('errors' in q) expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      if (q.kind === 'tf') expect(q.prompt.text).toMatch(/true or false, and give a reason/);
    }
  });

  it('every hand-written question is markable with its own answer for full marks', () => {
    for (const q of pack.handwritten) {
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(result.maxScore);
      expect(result.maxScore, q.id).toBe(q.marks);
    }
  });

  it('every listed mistake on a hand-written question is marked wrong and explains itself', () => {
    for (const q of pack.handwritten) {
      if (q.kind === 'mcq' || q.kind === 'tf' || q.kind === 'numeric' || q.kind === 'entry') {
        for (const e of q.errors) {
          const response: Response =
            q.kind === 'mcq'
              ? { kind: 'mcq', option: e.value as typeof q.answer }
              : q.kind === 'tf'
                ? { kind: 'tf', value: e.value as boolean }
                : q.kind === 'numeric'
                  ? { kind: 'numeric', text: String(e.value) }
                  : { kind: 'entry', lines: e.value as typeof q.answer };
          const result = mark(q, response);
          expect(result.correct, `${q.id}: ${e.mistake}`).toBe(false);
          expect(result.feedback?.mistake, q.id).toBe(e.mistake);
        }
      }
      if (q.kind === 'mcq') {
        expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      }
    }
  });

  it('hand-written figures are right when recomputed by hand', () => {
    const byId = (id: string) => pack.handwritten.find((q) => q.id === id) as Question;
    const n = (id: string) => (byId(id) as Extract<Question, { kind: 'numeric' }>).answer;
    expect(n('hw:A15:07')).toBe(600000 * 0.08 + (120000 * 0.08 * 3) / 12);
    expect(n('hw:A15:08')).toBe((440000 * 10) / 110);
    expect(n('hw:A15:09')).toBe(40000 - (120000 * 3) / 6);
    const fmt = byId('hw:A15:11') as Extract<Question, { kind: 'format' }>;
    const net = 312000 - 200000 * 0.06;
    const left = net - 40000 - 20000 - 60000;
    expect(fmt.answer.find((r) => r.label === 'By Profit and Loss A/c')?.cells[1]).toBe(net);
    expect(fmt.answer.find((r) => r.label === 'To Share of Profit: Tanvi')?.cells[0]).toBe((left * 3) / 5);
    expect(fmt.answer.find((r) => r.label === 'To Share of Profit: Yusuf')?.cells[0]).toBe((left * 2) / 5);
    const mcq5 = byId('hw:A15:05') as McqQuestion;
    expect(mcq5.options.find((o) => o.id === mcq5.answer)?.text).toBe('₹ 4,950');
    const mcq6 = byId('hw:A15:06') as McqQuestion;
    expect(mcq6.options.find((o) => o.id === mcq6.answer)?.text).toBe('₹ 5,000');
  });

  it('lesson check questions are markable', () => {
    expect(checks).toHaveLength(2);
    for (const q of checks) {
      expect(issuesOf(q), q.id).toEqual([]);
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
    }
  });

  it('pack text follows the text rules and names no source', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|\bpage \d|\bp\. \d|edition/i);
    }
  });
});
