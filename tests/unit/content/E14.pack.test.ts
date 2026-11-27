import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E14.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E14';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

const LADDER: [string, string, number, number][] = [
  ['E14.L01', 'lesson', 0, 1],
  ['E14.L02', 'cards', 0, 1],
  ['E14.L03', 'recognition', 10, 0.8],
  ['E14.L04', 'practice', 10, 0.7],
  ['E14.L05', 'guided', 8, 0.7],
  ['E14.L06', 'medium', 10, 0.7],
  ['E14.L07', 'medium', 10, 0.7],
  ['E14.L08', 'complex', 8, 0.7],
  ['E14.L09', 'mixed', 12, 0.7],
  ['E14.L10', 'challenge', 20, 0.6],
];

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
  return checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');
}

const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));
const mcqs = [...pack.handwritten, ...checks] as McqQuestion[];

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

describe('E14 topic pack', () => {
  it('E14 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E14');
    expect(pack.topic).toMatchObject({ id: 'E14', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 14 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(19);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(8);
  });

  it('has 35 templates, at least 70% MCQ, with at least 6 MCQs at each difficulty', () => {
    expect(templates.length).toBe(37);
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('lesson opens with the bridge story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(5);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'diagram'] as const) expect(types).toContain(t);

    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') {
      expect(first.md).toMatch(/₹ 100 crore/);
      expect(first.md).toMatch(/₹ 500 crore/);
      expect(first.md).not.toMatch(/÷|×|=|\^/);
    }

    const diagram = pack.lesson.find((b) => b.type === 'diagram');
    if (diagram?.type !== 'diagram') throw new Error('no diagram');
    expect(diagram.svg.startsWith('<svg')).toBe(true);
    expect(diagram.svg).toContain('currentColor');
    expect(diagram.svg).not.toMatch(/href|<script|<image/);
    const width = Number(/viewBox="0 0 (\d+) \d+"/.exec(diagram.svg)?.[1]);
    expect(width).toBeLessThanOrEqual(340);
    const sizes = [...diagram.svg.matchAll(/font-size="(\d+)"/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(0);
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(12);
    expect(diagram.alt.length).toBeGreaterThan(40);

    // The rounds table adds up: each round spends 80% of the last round's income, and all rounds total 5 × 100.
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    const num = (s: string | undefined) => Number((s ?? '').replace(/[₹ ,a-z]/g, ''));
    const rows = table.table.rows;
    rows.slice(0, 4).forEach((row, k) => {
      const income = 100 * 0.8 ** k;
      expect(num(row[1])).toBeCloseTo(income, 6);
      expect(num(row[2])).toBeCloseTo(income * 0.8, 6);
      expect(num(row[3])).toBeCloseTo(income * 0.2, 6);
    });
    expect(rows[4]?.slice(1).map(num)).toEqual([500, 400, 100]);
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(19);
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/₹ \d[\d,]* crore|\d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
    }
  });

  it('has 10 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:E14:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('E14');
    }
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.source.difficulty).toEqual(['medium']);
    expect(pack.ladder.find((l) => l.kind === 'practice')?.source.difficulty).toEqual(['easy']);
    const challenge = pack.ladder.find((l) => l.kind === 'challenge');
    expect(challenge?.timerSeconds).toBe(45);
    for (const l of pack.ladder) if (l.kind !== 'challenge') expect(l.timerSeconds, l.id).toBeUndefined();
  });

  it('E14 pack references existing templates', () => {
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

  it('every concept is practised by at least three templates', () => {
    for (const id of CONCEPT_IDS) expect(templates.filter((t) => t.conceptId === id).length, id).toBeGreaterThanOrEqual(3);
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

  it('hand-written questions and lesson checks pass checkQuestion text and shape rules', () => {
    expect(checks).toHaveLength(2);
    for (const q of mcqs) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.kind, q.id).toBe('mcq');
      expect(q.options.map((o) => o.id), q.id).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(4);
      expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }
  });

  it('every hand-written question is markable with its own answer', () => {
    for (const q of mcqs) {
      const result = mark(q, { kind: 'mcq', option: q.answer });
      expect(result, q.id).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      for (const e of q.errors) {
        const wrong = mark(q, { kind: 'mcq', option: e.value });
        expect(wrong.correct, `${q.id}: ${e.mistake}`).toBe(false);
        expect(wrong.feedback?.mistake, q.id).toBe(e.mistake);
      }
    }
  });

  it('hand-written answers agree with a fresh calculation', () => {
    const answer = (n: number) => {
      const q = pack.handwritten[n - 1] as McqQuestion;
      return Number((q.options.find((o) => o.id === q.answer)?.text ?? '').replace(/[^\d.]/g, ''));
    };
    expect(answer(2)).toBeCloseTo(1 - 0.8, 9);
    expect(answer(3)).toBeCloseTo((50 + 0.6 * 1000) / 1000, 9);
    expect(answer(4)).toBeCloseTo((60 + 140) / (1 - 0.8), 6);
    expect(answer(6)).toBe(60 / 0.25);
    expect(answer(7)).toBeCloseTo((40 - 0.8 * 50 + 100 + 60) / (1 - 0.8), 6);
    expect(answer(8)).toBeCloseTo(1 / (1 - 0.75 + 0.15), 2);
    expect(answer(9)).toBeCloseTo(40 / 0.25 - (0.75 * 40) / 0.25, 6);
    expect(answer(10)).toBe(100 + 80 + 60 - 100);
    const c1 = checks[0] as McqQuestion;
    expect(c1.options.find((o) => o.id === c1.answer)?.text).toBe('₹ 240 crore');
    const c2 = checks[1] as McqQuestion;
    expect(Number(c2.options.find((o) => o.id === c2.answer)?.text)).toBeCloseTo(1 / (1 - 0.8 * 0.75), 2);
  });

  it('the worked example closes leakages = injections', () => {
    const y = (100 - 0.75 * 80 + 200 + 150 + 120 - 30) / (1 - 0.75 + 0.05);
    expect(y).toBeCloseTo(1600, 9);
    const yd = y - 80;
    const c = 100 + 0.75 * yd;
    expect(yd - c + 80 + (30 + 0.05 * y)).toBeCloseTo(200 + 150 + 120, 9);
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
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|\bpage \d|\bp\. \d|edition|the book/i);
    }
  });
});
