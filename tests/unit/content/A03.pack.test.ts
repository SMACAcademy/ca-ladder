import { describe, expect, it } from 'vitest';
import { pack } from '@/content/A/A03.pack';
import { validatePack } from '@/content/schema';
import type { Question, Response } from '@/content/types';
import { templates } from '@/generators/A/A03';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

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

describe('A03 topic pack', () => {
  it('validates, and sits third in the Accounting Process unit', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({ id: 'A03', courseId: 'A', unitId: 'A-U2', unitTitle: 'Accounting Process', order: 3 });
  });

  it('every concept has a template, and at least one card', () => {
    for (const c of pack.concepts) {
      expect(templates.some((t) => t.conceptId === c.id), c.id).toBe(true);
      expect(pack.cards.some((x) => x.conceptId === c.id), c.id).toBe(true);
    }
  });

  it('cards each carry an example with figures and a usual mistake', () => {
    expect(pack.cards.length).toBeGreaterThanOrEqual(12);
    for (const c of pack.cards) {
      expect(c.example).toMatch(/₹ \d/);
      expect(c.usualMistake.length).toBeGreaterThan(20);
    }
  });

  it('the ladder opens gently: the first question levels draw easy questions only', () => {
    expect(pack.ladder[2]?.source.difficulty).toEqual(['easy']);
    expect(pack.ladder[3]?.source.difficulty).toEqual(['easy']);
  });

  it('every templateId in the ladder exists, and every level has a pool', () => {
    const ids = new Set(templates.map((t) => t.id));
    for (const id of pack.ladder.flatMap((l) => l.source.templateIds ?? [])) expect(ids.has(id), id).toBe(true);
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
      expect((level.source.handwrittenIds ?? []).length, level.id).toBeLessThan(level.count);
    }
  });

  it('every hand-written question is reachable from a level of a fitting difficulty and kind', () => {
    for (const q of pack.handwritten) {
      const levels = pack.ladder.filter((l) => l.source.handwrittenIds?.includes(q.id));
      expect(levels.length, q.id).toBeGreaterThan(0);
      for (const l of levels) {
        if (l.source.difficulty) expect(l.source.difficulty, `${q.id} in ${l.id}`).toContain(q.difficulty);
        if (l.source.kinds) expect(l.source.kinds, `${q.id} in ${l.id}`).toContain(q.kind);
      }
    }
  });

  it('hand-written questions and lesson checks pass the text rules and mark in full', () => {
    for (const q of [...pack.handwritten, ...checks]) {
      expect(issuesOf(q), q.id).toEqual([]);
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
      if (q.kind === 'mcq' || q.kind === 'tf' || q.kind === 'numeric' || q.kind === 'entry') {
        expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      }
    }
  });

  it('pack text passes the text rules and names no source', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(s).not.toMatch(/study material|the book\b|ICAI/);
    }
  });

  it('teaches no GST rate as the law: rates in the lesson are marked as an example', () => {
    const gst = pack.lesson.find((b) => b.type === 'example' && b.title.startsWith('GST'));
    if (gst?.type !== 'example') throw new Error('no GST block');
    expect(gst.md).toContain('only for this example');
  });
});
