import { describe, expect, it } from 'vitest';
import { BLUEPRINT } from '@/content/blueprint';
import { pack } from '@/content/Q/Q03.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q03';
import { equationsIn, evaluate, holds, realRoots } from '@/generators/Q/Q03.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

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

const issuesOf = (q: Question) => checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');

const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));
const mcqs = [...pack.handwritten, ...checks] as McqQuestion[];
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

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

describe('Q03 topic pack', () => {
  it('validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'Q03');
    expect(pack.topic).toMatchObject({ id: 'Q03', courseId: 'Q', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 3 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
  });

  it('is in chapter A2 of the Paper 3 blueprint', () => {
    expect(BLUEPRINT.Q.find((c) => c.topicIds.includes('Q03'))?.id).toBe('A2');
  });

  it('cards stand alone, each with a worked figure and a usual mistake', () => {
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/\d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(`${c.front} ${c.back}`, c.id).not.toMatch(/as above|previous card/i);
    }
  });

  it('has 10 hand-written one-mark MCQs with answers spread over the letters', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:Q03:${String(i + 1).padStart(2, '0')}`));
    const letters = pack.handwritten.map((q) => (q as McqQuestion).answer);
    for (const l of ['a', 'b', 'c', 'd']) expect(letters.filter((x) => x === l).length, l).toBeLessThanOrEqual(4);
  });

  it('every ladder level draws from a non-empty pool, and referenced templates exist', () => {
    const ids = new Set(templates.map((t) => t.id));
    expect(pack.ladder.flatMap((l) => l.source.templateIds ?? []).filter((id) => !ids.has(id))).toEqual([]);
    for (const level of pack.ladder.slice(2)) {
      const { templateIds, difficulty, kinds } = level.source;
      const pool = templates.filter((t) => (!templateIds || templateIds.includes(t.id)) && (!difficulty || difficulty.includes(t.difficulty)) && (!kinds || kinds.includes(t.kind)));
      expect(pool.length, level.id).toBeGreaterThan(0);
      if (templateIds) expect(pool.length, level.id).toBe(templateIds.length);
      expect((level.source.handwrittenIds ?? []).length, level.id).toBeLessThan(level.count);
    }
  });

  it('every concept is practised by at least three templates', () => {
    for (const id of CONCEPT_IDS) expect(templates.filter((t) => t.conceptId === id).length, id).toBeGreaterThanOrEqual(3);
  });

  it('every hand-written question is reachable from a fitting ladder level', () => {
    for (const q of pack.handwritten) {
      const levels = pack.ladder.filter((l) => l.source.handwrittenIds?.includes(q.id));
      expect(levels.length, q.id).toBeGreaterThan(0);
      for (const l of levels) if (l.source.difficulty) expect(l.source.difficulty, `${q.id} in ${l.id}`).toContain(q.difficulty);
    }
  });

  it('hand-written questions and lesson checks pass the shape and text rules', () => {
    expect(checks).toHaveLength(2);
    for (const q of mcqs) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }
  });

  it('every hand-written question is markable with its own answer', () => {
    for (const q of mcqs) {
      expect(mark(q, { kind: 'mcq', option: q.answer }), q.id).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      for (const e of q.errors) {
        const wrong = mark(q, { kind: 'mcq', option: e.value });
        expect(wrong.correct, `${q.id}: ${e.mistake}`).toBe(false);
        expect(wrong.feedback?.mistake, q.id).toBe(e.mistake);
      }
    }
  });

  it('hand-written answers agree with a fresh calculation', () => {
    const hw = (n: number) => pack.handwritten[n - 1] as McqQuestion;
    expect(holds('4x² = 100', { x: 5 }) && holds('4x² = 100', { x: -5 })).toBe(true);
    expect(answerOf(hw(3))).toBe('x = 5 or x = −5');
    expect(holds('4x − 3y = 18', { x: 3, y: -2 }) && holds('5x + 2y = 11', { x: 3, y: -2 })).toBe(true);
    expect(answerOf(hw(4))).toBe('x = 3, y = −2');
    const bala = (126 - 10) / 4;
    expect(answerOf(hw(5))).toBe(`₹ ${bala}`);
    // x² − 4x + k: the discriminant is zero at k = 4 and negative above it.
    expect(realRoots(1, -4, 4)).toEqual([2, 2]);
    expect(realRoots(1, -4, 4.1)).toEqual([]);
    expect(answerOf(hw(6))).toBe('k ≤ 4');
    for (const p of [0, 2]) expect(4 * (p + 1) ** 2 - 4 * (4 * p + 1)).toBe(0);
    expect(answerOf(hw(7))).toBe('p = 0 or p = 2');
    expect(realRoots(1, -9, 18)).toEqual([3, 6]);
    expect(answerOf(hw(8))).toBe('18');
    expect(evaluate('x³ − x² − x − 2', { x: 2 })).toBe(0);
    expect(answerOf(hw(9))).toBe('x = 2 only');
    expect(holds('4x + 3y = 21000', { x: 1500, y: 5000 }) && holds('3x + 5y = 29500', { x: 1500, y: 5000 })).toBe(true);
    expect(answerOf(hw(10))).toBe('₹ 5,000');
    const [a = '', b = ''] = equationsIn((checks[0] as McqQuestion).prompt.text);
    expect(holds(a, { x: 4, y: 3 }) && holds(b, { x: 4, y: 3 })).toBe(true);
  });

  it('the worked examples and the discriminant table are right', () => {
    expect(holds('x² + 12x − 640 = 0', { x: 20 })).toBe(true);
    expect(holds('x² + 12x − 640 = 0', { x: -32 })).toBe(true);
    for (const x of [-1, 2, 3]) expect(holds('x³ − 4x² + x + 6 = 0', { x })).toBe(true);
    expect(evaluate('x³ − 4x² + x + 6', { x: 1 })).toBe(4);
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    for (const row of table.table.rows) {
      const m = /^x² ([+−]) (\d+)x ([+−]) (\d+) = 0$/.exec(row[2] ?? '');
      if (!m) throw new Error(`no equation in ${row[2]}`);
      const b = Number(m[2]) * (m[1] === '−' ? -1 : 1);
      const c = Number(m[4]) * (m[3] === '−' ? -1 : 1);
      expect(String(b * b - 4 * c).replace('-', '−'), row[2]).toBe(row[3]);
    }
  });

  it('pack text follows the text rules and names no source', () => {
    const strings = [...packStrings(), ...mcqs.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|\bpage \d|\bp\. \d|edition|the book/i);
    }
  });
});
