import { describe, expect, it } from 'vitest';
import { pack } from '@/content/Q/Q14.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import { BLUEPRINT } from '@/content/blueprint';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/Q/Q14';
import { isAntiderivative, readExpression, simpson } from '@/generators/Q/Q14.math';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();
const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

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

describe('Q14 topic pack', () => {
  it('validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'Q14');
    expect(pack.topic).toMatchObject({ id: 'Q14', courseId: 'Q', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
  });

  it('the mock planner can draw Q14: it is in chapter A8 of the Paper 3 blueprint', () => {
    expect(BLUEPRINT.Q.find((c) => c.topicIds.includes('Q14'))?.id).toBe('A8');
  });

  it('has at least 30 templates, all MCQ, with at least 4 at each difficulty', () => {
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

  it('the indefinite integrals among them differentiate back, and only the answer does', () => {
    for (const q of mcqs) {
      const m = /^Find ∫ (.+?) dx\.$/.exec(q.prompt.text);
      if (!m) continue;
      const f = readExpression(m[1] ?? '');
      for (const o of q.options) {
        expect(o.text.endsWith(' + c'), o.text).toBe(true);
        expect(isAntiderivative(readExpression(o.text), f), `${q.id} ${o.text}`).toBe(o.id === q.answer);
      }
    }
  });

  it('the definite integrals among them come to the answer, and no wrong option does', () => {
    for (const q of mcqs) {
      const m = /^Evaluate ∫ (.+?) dx from x = (\d+) to x = (\d+)\.$/.exec(q.prompt.text);
      if (!m) continue;
      const v = simpson(readExpression(m[1] ?? ''), Number(m[2]), Number(m[3]));
      for (const o of q.options) expect(Math.abs(readExpression(o.text)(0) - v) < 1e-6, `${q.id} ${o.text}`).toBe(o.id === q.answer);
    }
  });

  it('the formulas and examples in the lesson and cards are right', () => {
    const is = (F: string, f: string) => expect(isAntiderivative(readExpression(F), readExpression(f)), F).toBe(true);
    is('(5x − 2)⁵/25', '(5x − 2)⁴');
    is('2 log (x − 1) + log (x − 4)', '(3x − 9)/((x − 1)(x − 4))');
    is('3x⁴', '12x³');
    is('−e^(−4x)/4', 'e^(−4x)');
    is('5ˣ/log 5', '5ˣ');
    is('(3x + 2)⁶/18', '(3x + 2)⁵');
    is('e^(x²)/2', 'x e^(x²)');
    is('(1/12) log ((x − 6)/(x + 6))', '1/(x² − 36)');
    is('log (x + √(x² + 49))', '1/√(x² + 49)');
    is('(x/2)√(x² + 4) + 2 log (x + √(x² + 4))', '√(x² + 4)');
    is('(x/2)√(x² − 4) − 2 log (x + √(x² − 4))', '√(x² − 4)');
    is('x⁵eˣ', 'eˣ(x⁵ + 5x⁴)');
    is('x e^(4x)/4 − e^(4x)/16', 'x e^(4x)');
    is('(x³/3) log x − x³/9', 'x² log x');
    is('−4/(x − 3)', '4/(x − 3)²');
    is('3 log (x² + 3)', '6x/(x² + 3)');
    const lhs = readExpression('(5x − 7)/((x − 1)(x − 2))');
    const rhs = readExpression('2/(x − 1) + 3/(x − 2)');
    expect(lhs(5)).toBeCloseTo(rhs(5));
    expect(simpson(readExpression('√x/(√x + √(7 − x))'), 0, 7, 200000)).toBeCloseTo(3.5, 3);
    expect(simpson(readExpression('|x − 1|'), -1, 2)).toBeCloseTo(2.5, 3);
    expect(simpson(readExpression('x³'), -4, 4)).toBeCloseTo(0);
    expect(simpson(readExpression('2x'), 2, 5)).toBeCloseTo(21);
    expect(600 * 3 + 700).toBe(2500);
  });

  it('pack text passes the text rules and names no source', () => {
    for (const s of packStrings()) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(s).not.toMatch(/study material|the book|chapter \d/i);
      expect(s).not.toMatch(/[̀-ͯ]/);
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
