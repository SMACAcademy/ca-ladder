import { describe, expect, it } from 'vitest';
import { EXAMPLE_RESULT, pack } from '@/content/A/A12.pack';
import { validatePack } from '@/content/schema';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/A/A12';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const LADDER: [string, string, number, number][] = [
  ['A12.L01', 'lesson', 0, 1],
  ['A12.L02', 'cards', 0, 1],
  ['A12.L03', 'recognition', 10, 0.8],
  ['A12.L04', 'practice', 8, 0.7],
  ['A12.L05', 'guided', 6, 0.7],
  ['A12.L06', 'medium', 6, 0.7],
  ['A12.L07', 'medium', 6, 0.7],
  ['A12.L08', 'complex', 6, 0.7],
  ['A12.L09', 'mixed', 10, 0.7],
  ['A12.L10', 'challenge', 10, 0.6],
  ['A12.L11', 'long', 2, 0.6],
];

const HW_MARKS: Record<QuestionKind, [number, number]> = { tf: [2, 2], mcq: [1, 1], numeric: [2, 4], entry: [2, 2], format: [5, 5], long: [4, 5], set: [1, 20] };

function stubTemplate(q: Question): Template {
  return { id: q.templateId, topicId: q.topicId, conceptId: q.conceptId, kind: q.kind, difficulty: q.difficulty, version: 1, marks: q.marks, generate: () => null, verify: () => true };
}

const issuesOf = (q: Question) => checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');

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
    if (b.type === 'text' || b.type === 'why') out.push(b.md);
    if (b.type === 'example') out.push(b.title, b.md, ...(b.table ? [...b.table.head, ...b.table.rows.flat()] : []));
    if (b.type === 'steps') out.push(b.title, ...b.steps.flatMap((s) => [s.title, s.md]));
    if (b.type === 'table') out.push(...b.table.head, ...b.table.rows.flat());
  }
  return out;
}

describe('A12 topic pack', () => {
  it('validates, with the agreed topic row', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({ id: 'A12', courseId: 'A', unitId: 'A-U7', title: 'Final accounts of manufacturing entities', order: 12 });
    expect(pack.concepts).toHaveLength(9);
    expect(pack.cards).toHaveLength(16);
    for (const c of pack.concepts) {
      expect(pack.cards.some((x) => x.conceptId === c.id), c.id).toBe(true);
      expect(c.links).not.toContain(c.id);
    }
  });

  it('the worked example agrees with its hand figures', () => {
    expect(EXAMPLE_RESULT).toMatchObject({ raw: 860000, prime: 1218000, overheads: 230000, factory: 1448000, cop: 1410000, perUnit: 94, csFinished: 141000, unitsSold: 14500, GP: 541000, market: 1650000, profitOnManufacture: 240000, gpAtMarket: 301000 });
    expect(EXAMPLE_RESULT.profitOnManufacture + EXAMPLE_RESULT.gpAtMarket).toBe(EXAMPLE_RESULT.GP);
  });

  it('has 12 hand-written questions of the required kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 12 }, (_, i) => `hw:A12:${String(i + 1).padStart(2, '0')}`));
    const count = (k: QuestionKind) => pack.handwritten.filter((q) => q.kind === k).length;
    expect([count('tf'), count('mcq'), count('numeric'), count('entry'), count('format'), count('long')]).toEqual([3, 3, 3, 1, 1, 1]);
  });

  it('ladder has the eleven levels', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
  });

  it('every question level draws from a non-empty pool', () => {
    const ids = new Set(templates.map((t) => t.id));
    for (const level of pack.ladder.slice(2)) {
      const { templateIds, difficulty, kinds, conceptIds } = level.source;
      for (const id of templateIds ?? []) expect(ids.has(id), id).toBe(true);
      const pool = templates.filter((t) => (!templateIds || templateIds.includes(t.id)) && (!difficulty || difficulty.includes(t.difficulty)) && (!kinds || kinds.includes(t.kind)) && (!conceptIds || conceptIds.includes(t.conceptId)));
      expect(pool.length, level.id).toBeGreaterThan(0);
      expect((level.source.handwrittenIds ?? []).length, level.id).toBeLessThan(level.count);
    }
  });

  it('every concept is exercised by templates of more than one kind', () => {
    for (const c of pack.concepts) expect(new Set(templates.filter((t) => t.conceptId === c.id).map((t) => t.kind)).size, c.id).toBeGreaterThanOrEqual(2);
  });

  it('every hand-written question is reachable from a fitting level', () => {
    for (const q of pack.handwritten) {
      const levels = pack.ladder.filter((l) => l.source.handwrittenIds?.includes(q.id));
      expect(levels.length, q.id).toBeGreaterThan(0);
      for (const l of levels) {
        if (l.source.difficulty) expect(l.source.difficulty, q.id).toContain(q.difficulty);
        if (l.source.kinds) expect(l.source.kinds, q.id).toContain(q.kind);
        if (l.source.conceptIds) expect(l.source.conceptIds, q.id).toContain(q.conceptId);
      }
    }
  });

  it('hand-written questions pass the rules and mark for full marks', () => {
    for (const q of pack.handwritten) {
      expect(issuesOf(q), q.id).toEqual([]);
      const [lo, hi] = HW_MARKS[q.kind];
      expect(q.marks, q.id).toBeGreaterThanOrEqual(lo);
      expect(q.marks, q.id).toBeLessThanOrEqual(hi);
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
      if ('errors' in q) expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      if (q.kind === 'mcq') expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      if (q.kind === 'entry') for (const e of q.errors) for (const l of e.value) expect(q.accounts, q.id).toContain(l.account);
    }
  });

  it('lesson checks mark correctly', () => {
    expect(checks).toHaveLength(2);
    for (const q of checks) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(mark(q, correctResponse(q)).correct, q.id).toBe(true);
    }
  });

  it('pack text follows the text rules and names no source', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|\bpage \d|\bp\. \d|edition/i);
    }
  });
});
