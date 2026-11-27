import { describe, expect, it } from 'vitest';
import { pack } from '@/content/A/A02.pack';
import { validatePack } from '@/content/schema';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/A/A02';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

const LADDER: [string, string, number, number][] = [
  ['A02.L01', 'lesson', 0, 1],
  ['A02.L02', 'cards', 0, 1],
  ['A02.L03', 'recognition', 10, 0.8],
  ['A02.L04', 'guided', 6, 0.7],
  ['A02.L05', 'practice', 8, 0.7],
  ['A02.L06', 'medium', 8, 0.7],
  ['A02.L07', 'complex', 6, 0.7],
  ['A02.L08', 'mixed', 10, 0.7],
  ['A02.L09', 'challenge', 10, 0.6],
  ['A02.L10', 'long', 3, 0.6],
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

function issuesOf(q: Question) {
  return checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter(
    (i) => i.rule !== 'stable-id',
  );
}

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

describe('A02 topic pack', () => {
  it('A02 pack validates as a theory topic with at least 15 cards', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({ id: 'A02', courseId: 'A', unitId: 'A-U1', unitTitle: 'Theoretical Framework', order: 2, theory: true });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    for (const id of CONCEPT_IDS) expect(pack.cards.filter((c) => c.conceptId === id).length, id).toBeGreaterThanOrEqual(1);
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/₹ \d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
    }
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
  });

  it('every concept has at least one template', () => {
    for (const id of CONCEPT_IDS) expect(templates.some((t) => t.conceptId === id), id).toBe(true);
  });

  it('lesson has a why block and two markable checks', () => {
    expect(pack.lesson.some((b) => b.type === 'why')).toBe(true);
    expect(checks).toHaveLength(2);
    for (const q of checks) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(mark(q, correctResponse(q)).correct, q.id).toBe(true);
    }
  });

  it('has 12 hand-written questions of the planned kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(
      Array.from({ length: 12 }, (_, i) => `hw:A02:${String(i + 1).padStart(2, '0')}`),
    );
    const count = (k: QuestionKind) => pack.handwritten.filter((q) => q.kind === k).length;
    expect([count('tf'), count('mcq'), count('numeric'), count('long')]).toEqual([4, 4, 2, 2]);
  });

  it('ladder has the agreed levels', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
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

  it('every hand-written question is reachable from a fitting ladder level', () => {
    for (const q of pack.handwritten) {
      const levels = pack.ladder.filter((l) => l.source.handwrittenIds?.includes(q.id));
      expect(levels.length, q.id).toBeGreaterThan(0);
      for (const l of levels) {
        if (l.source.difficulty) expect(l.source.difficulty, `${q.id} in ${l.id}`).toContain(q.difficulty);
        if (l.source.kinds) expect(l.source.kinds, `${q.id} in ${l.id}`).toContain(q.kind);
        if (l.source.conceptIds) expect(l.source.conceptIds, `${q.id} in ${l.id}`).toContain(q.conceptId);
      }
    }
  });

  it('hand-written questions pass the harness rules and are markable', () => {
    for (const q of pack.handwritten) {
      expect(issuesOf(q), q.id).toEqual([]);
      const [lo, hi] = HW_MARKS[q.kind];
      expect(q.marks, q.id).toBeGreaterThanOrEqual(lo);
      expect(q.marks, q.id).toBeLessThanOrEqual(hi);
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
      if (q.kind === 'tf') expect(q.prompt.text).toMatch(/true or false, and give a reason/);
      if (q.kind === 'mcq' || q.kind === 'tf' || q.kind === 'numeric') {
        expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
        for (const e of q.errors) {
          const response: Response =
            q.kind === 'mcq'
              ? { kind: 'mcq', option: e.value as typeof q.answer }
              : q.kind === 'tf'
                ? { kind: 'tf', value: e.value as boolean }
                : { kind: 'numeric', text: String(e.value) };
          const r = mark(q, response);
          expect(r.correct, `${q.id}: ${e.mistake}`).toBe(false);
          expect(r.feedback?.mistake, q.id).toBe(e.mistake);
        }
      }
      if (q.kind === 'mcq') {
        expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      }
    }
  });

  it('hand-checked: the hand-written numeric answers', () => {
    const kiln = pack.handwritten.find((q) => q.id === 'hw:A02:09');
    const claims = pack.handwritten.find((q) => q.id === 'hw:A02:10');
    if (kiln?.kind !== 'numeric' || claims?.kind !== 'numeric') throw new Error('missing numeric questions');
    expect(kiln.answer).toBe(14000 + 9000);
    expect(claims.answer).toBe(420000);
  });

  it('pack text follows the text rules and names no source', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|\bauthors?\b|\bpage \d|\bp\. \d|edition/i);
    }
  });

  it('never teaches carrying deferred revenue expenditure forward as current practice', () => {
    const text = packStrings().join(' ');
    expect(text).toMatch(/written off when incurred|written off in the year/);
    expect(text).not.toMatch(/written off over (three|five|\d+) years/);
  });
});
