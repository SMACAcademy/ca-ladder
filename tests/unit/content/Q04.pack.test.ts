import { describe, expect, it } from 'vitest';
import { pack } from '@/content/Q/Q04.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import { BLUEPRINT } from '@/content/blueprint';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/Q/Q04';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { P, cornersOf, inRegion, latticeBest, samePoints, valueAt, type Limit } from '@/generators/Q/Q04.math';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];

function stubTemplate(q: Question): Template {
  return { id: q.templateId, topicId: q.topicId, conceptId: q.conceptId, kind: q.kind, difficulty: q.difficulty, version: 1, marks: q.marks, generate: () => null, verify: () => true };
}

const issuesOf = (q: Question) => checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');

const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));
const mcqs = [...pack.handwritten, ...checks] as McqQuestion[];
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const hwq = (n: number) => pack.handwritten[n - 1] as McqQuestion;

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

describe('Q04 topic pack', () => {
  it('Q04 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'Q04');
    expect(pack.topic).toMatchObject({ id: 'Q04', courseId: 'Q', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 4 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
  });

  it('the mock planner can draw Q04: it is in chapter A3 of the Paper 3 blueprint', () => {
    expect(BLUEPRINT.Q.find((c) => c.topicIds.includes('Q04'))?.id).toBe('A3');
  });

  it('has about 30 templates, all MCQ, with at least 6 at each difficulty', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    for (const t of templates) expect(t.kind, t.id).toBe('mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('the story, its diagram and its table agree with the mathematics', () => {
    const limits: Limit[] = [
      { a: 2, b: 1, c: 14, op: '≤' },
      { a: 1, b: 2, c: 16, op: '≤' },
    ];
    const corners = cornersOf(limits);
    expect(samePoints(corners, [P(0, 0), P(7, 0), P(4, 6), P(0, 8)])).toBe(true);
    expect(latticeBest(limits, 300, 200, 'max', 16)).toMatchObject({ best: 2400, at: [P(4, 6)] });
    const num = (s: string | undefined) => Number((s ?? '').replace(/[₹ ,]/g, ''));
    const tableBlock = pack.lesson.find((b) => b.type === 'table');
    if (tableBlock?.type !== 'table') throw new Error('no table');
    for (const row of tableBlock.table.rows) {
      const [x, y] = [...(row[0] ?? '').matchAll(/\d+/g)].map((m) => Number(m[0])) as [number, number];
      expect(num(row[1])).toBe(valueAt(limits[0] as Limit, P(x, y)));
      expect(num(row[2])).toBe(valueAt(limits[1] as Limit, P(x, y)));
      expect(num(row[3])).toBe(300 * x + 200 * y);
      expect(inRegion(limits, P(x, y))).toBe(true);
    }
    const diagram = pack.lesson.find((b) => b.type === 'diagram');
    if (diagram?.type !== 'diagram') throw new Error('no diagram');
    expect(diagram.svg.startsWith('<svg')).toBe(true);
    expect(diagram.svg).toContain('currentColor');
    expect(diagram.svg).not.toMatch(/href|<script|<image/);
    expect(Number(/viewBox="0 0 (\d+) \d+"/.exec(diagram.svg)?.[1])).toBeLessThanOrEqual(340);
    for (const m of diagram.svg.matchAll(/font-size="(\d+)"/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(12);
    expect(diagram.alt.length).toBeGreaterThan(40);
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/\d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(`${c.front} ${c.back}`, c.id).not.toMatch(/as above|previous card/i);
    }
  });

  it('has 10 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:Q04:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('Q04');
    }
  });

  it('Q04 pack references existing templates, and every level has a pool', () => {
    const ids = new Set(templates.map((t) => t.id));
    expect(pack.ladder.flatMap((l) => l.source.templateIds ?? []).filter((id) => !ids.has(id))).toEqual([]);
    for (const level of pack.ladder.slice(2)) {
      const { templateIds, difficulty, kinds, conceptIds } = level.source;
      const pool = templates.filter(
        (t) => (!templateIds || templateIds.includes(t.id)) && (!difficulty || difficulty.includes(t.difficulty)) && (!kinds || kinds.includes(t.kind)) && (!conceptIds || conceptIds.includes(t.conceptId)),
      );
      expect(pool.length, level.id).toBeGreaterThan(0);
      expect((level.source.handwrittenIds ?? []).length, level.id).toBeLessThan(level.count);
    }
  });

  it('every concept is practised by at least three templates', () => {
    for (const id of CONCEPT_IDS) expect(templates.filter((t) => t.conceptId === id).length, id).toBeGreaterThanOrEqual(3);
  });

  it('every hand-written question is reachable from a ladder level of a fitting difficulty', () => {
    for (const q of pack.handwritten) {
      const levels = pack.ladder.filter((l) => l.source.handwrittenIds?.includes(q.id));
      expect(levels.length, q.id).toBeGreaterThan(0);
      for (const l of levels) if (l.source.difficulty) expect(l.source.difficulty, `${q.id} in ${l.id}`).toContain(q.difficulty);
    }
  });

  it('hand-written questions and lesson checks pass the shape rules and can be marked', () => {
    expect(checks).toHaveLength(2);
    for (const q of mcqs) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.options.map((o) => o.id), q.id).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(4);
      expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      expect(mark(q, { kind: 'mcq', option: q.answer }), q.id).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).feedback?.mistake, q.id).toBe(e.mistake);
    }
  });

  it('hand-written answers agree with a fresh calculation', () => {
    // 7 − 2x < 15: x = −3.9 satisfies it and x = −4 does not.
    expect(7 - 2 * -3.9).toBeLessThan(15);
    expect(7 - 2 * -4).toBe(15);
    expect(answerOf(hwq(2))).toBe('x > −4');
    expect(4 * 2 + 3).toBe(11);
    expect(answerOf(hwq(3)).startsWith('No')).toBe(true);
    for (const o of hwq(3).options.filter((x) => x.id !== hwq(3).answer)) expect(o.text.startsWith('Yes'), o.id).toBe(true);
    expect(answerOf(hwq(8))).toBe(`${30 - (2 * 5 + 3 * 3)} hours`);
    const cover: Limit[] = [
      { a: 3, b: 1, c: 12, op: '≥' },
      { a: 1, b: 2, c: 14, op: '≥' },
    ];
    expect(samePoints(cornersOf(cover), [P(14, 0), P(2, 6), P(0, 12)])).toBe(true);
    expect(answerOf(hwq(10))).toBe(`₹ ${latticeBest(cover, 50, 40, 'min', 20).best}`);
    const lessonCheck = checks[0] as McqQuestion;
    const good = lessonCheck.options.filter((o) => {
      const [x, y] = [...o.text.matchAll(/\d+/g)].map((m) => Number(m[0])) as [number, number];
      return 3 * x + 2 * y <= 12;
    });
    expect(good.map((o) => o.text)).toEqual([answerOf(lessonCheck)]);
    const z = [0, 10, 17, 18];
    expect(answerOf(checks[1] as McqQuestion)).toBe(String(Math.max(...z)));
  });

  it('hand-written answer letters are not bunched on one letter', () => {
    const letters = pack.handwritten.map((q) => (q as McqQuestion).answer);
    for (const l of ['a', 'b', 'c', 'd']) expect(letters.filter((x) => x === l).length, l).toBeLessThanOrEqual(4);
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
