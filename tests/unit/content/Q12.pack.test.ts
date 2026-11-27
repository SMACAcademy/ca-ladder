import { describe, expect, it } from 'vitest';
import { pack } from '@/content/Q/Q12.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import { BLUEPRINT } from '@/content/blueprint';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/Q/Q12';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

/** A stand-in template so `checkQuestion` can run its shape and text rules on a hand-written question. */
function stubTemplate(q: Question): Template {
  return { id: q.templateId, topicId: q.topicId, conceptId: q.conceptId, kind: q.kind, difficulty: q.difficulty, version: 1, marks: q.marks, generate: () => null, verify: () => true };
}
const issuesOf = (q: Question) =>
  checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');

const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));
const mcqs = [...pack.handwritten, ...checks] as McqQuestion[];

function packStrings(): string[] {
  const out: string[] = [pack.topic.title, pack.topic.summary, pack.topic.unitTitle];
  for (const c of pack.concepts) out.push(c.title, c.oneLiner);
  for (const c of pack.cards) out.push(c.front, c.back, c.example, c.usualMistake);
  for (const g of pack.glossary) out.push(g.term, g.definition);
  for (const l of pack.ladder) out.push(l.title);
  for (const b of pack.lesson) {
    if (b.type === 'text' || b.type === 'why') out.push(b.md);
    if (b.type === 'steps') out.push(b.title, ...b.steps.flatMap((s) => [s.title, s.md]));
    if (b.type === 'table') out.push(...b.table.head, ...b.table.rows.flat());
  }
  return out;
}

describe('Q12 topic pack', () => {
  it('validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'Q12');
    expect(pack.topic).toMatchObject({ id: 'Q12', courseId: 'Q', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 12 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(pack.cards.length).toBeGreaterThanOrEqual(12);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
  });

  it('the mock planner can draw Q12: it is in chapter A7 of the Paper 3 blueprint', () => {
    expect(BLUEPRINT.Q.find((c) => c.topicIds.includes('Q12'))?.id).toBe('A7');
  });

  it('has about the planned 30 templates, all MCQ, with at least 4 at each difficulty', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    for (const t of templates) expect(t.kind, t.id).toBe('mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(4);
    }
  });

  it('every concept has templates at more than one difficulty', () => {
    for (const id of CONCEPT_IDS) {
      expect(new Set(templates.filter((t) => t.conceptId === id).map((t) => t.difficulty)).size, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('lesson and hand-written questions pass the shape rules and mark their own answers right', () => {
    for (const q of mcqs) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(mark(q, { kind: 'mcq', option: q.answer }).correct, q.id).toBe(true);
      const wrong = q.options.filter((o) => o.id !== q.answer);
      expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(wrong.map((o) => o.id).sort());
      expect(q.errors.filter((e) => e.key === true).length, q.id).toBe(1);
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(4);
    }
  });

  it('the figures in the lesson and the questions are right', () => {
    expect(5 * 40).toBe(200);
    expect(5 * 40 + 30).toBe(230);
    expect((1 + 1 / 12) ** 12).toBeCloseTo(2.613, 3);
    expect((1 + 1 / 1000) ** 1000).toBeCloseTo(2.717, 3);
    expect(1.5 ** 2).toBe(2.25);
    expect(Number(Math.E.toFixed(4))).toBe(2.7183);
    expect(2 * 3 + 2).toBe(3 ** 2 - 1);
    expect(5 * 2 ** 4).toBe(80);
    expect((25 + 10 - 3) / Math.sqrt(25 - 9)).toBe(8);
    expect((Math.sqrt(16 + 1e-6) - 4) / 1e-6).toBeCloseTo(1 / 8, 4);
    expect((Math.sqrt(5 + 1e-6 + 4) - 3) / 1e-6).toBeCloseTo(1 / 6, 4);
    expect(((1 + 3e-6) ** 4 - 1) / 1e-6).toBeCloseTo(12, 3);
    expect((1 + 2 / 1e6) ** 3e6).toBeCloseTo(Math.E ** 6, 1);
  });

  it('pack text passes the text rules and names no source', () => {
    for (const s of packStrings()) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(s).not.toMatch(/study material|the book|chapter \d/i);
      expect(s).not.toMatch(/\p{M}/u);
      for (const term of DENYLIST) expect(s.toLowerCase()).not.toContain(term.toLowerCase());
    }
  });

  it('ladder has ten levels and references existing templates and hand-written questions', () => {
    expect(pack.ladder).toHaveLength(10);
    const ids = new Set(templates.map((t) => t.id));
    expect(pack.ladder.flatMap((l) => l.source.templateIds ?? []).filter((id) => !ids.has(id))).toEqual([]);
    const hw = new Set(pack.handwritten.map((q) => q.id));
    expect(pack.ladder.flatMap((l) => l.source.handwrittenIds ?? []).filter((id) => !hw.has(id))).toEqual([]);
  });
});
