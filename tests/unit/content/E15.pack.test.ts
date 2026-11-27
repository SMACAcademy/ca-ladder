import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E15.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E15';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

const LADDER: [string, string, number, number][] = [
  ['E15.L01', 'lesson', 0, 1],
  ['E15.L02', 'cards', 0, 1],
  ['E15.L03', 'recognition', 10, 0.8],
  ['E15.L04', 'practice', 10, 0.7],
  ['E15.L05', 'guided', 8, 0.7],
  ['E15.L06', 'medium', 10, 0.7],
  ['E15.L07', 'medium', 8, 0.7],
  ['E15.L08', 'complex', 8, 0.7],
  ['E15.L09', 'mixed', 12, 0.7],
  ['E15.L10', 'challenge', 20, 0.6],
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
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const num = (s: string) => Number(/\d[\d,]*/.exec(s)?.[0].replace(/,/g, '') ?? NaN);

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
        if (b.table) out.push(...b.table.head.filter((h) => h !== ''), ...b.table.rows.flat());
        break;
      case 'steps':
        out.push(b.title, ...b.steps.flatMap((s) => [s.title, s.md]));
        break;
      case 'table':
        out.push(...b.table.head.filter((h) => h !== ''), ...b.table.rows.flat());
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

describe('E15 topic pack', () => {
  it('E15 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E15');
    expect(pack.topic).toMatchObject({ id: 'E15', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 15, theory: true });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('lesson opens with the river story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(6);
    expect(types.filter((t) => t === 'why')).toHaveLength(2);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') expect(first.md).not.toMatch(/÷|×|=|\^/);
  });

  it('the lesson’s worked figures add up', () => {
    // Pigouvian example: P = 600 − 2Q, MPC = 120 + 2Q, damage ₹ 40.
    expect((600 - 120) / 4).toBe(120);
    expect((600 - 160) / 4).toBe(110);
    expect(600 - 2 * 110).toBe(380);
    const steps = pack.lesson.find((b) => b.type === 'steps');
    if (steps?.type !== 'steps') throw new Error('no steps');
    expect(steps.steps.map((s) => s.md).join(' ')).toMatch(/Q = 120 thousand metres at P = ₹ 360.*Q = 110 thousand metres.*₹ 380.*₹ 340/s);
    // Ceiling example: Qd = 1,000 − 20P, Qs = 200 + 20P.
    const example = pack.lesson.find((b) => b.type === 'example');
    if (example?.type !== 'example' || !example.table) throw new Error('no example table');
    for (const row of example.table.rows) {
      const p = num(row[0] ?? '');
      expect(num(row[1] ?? ''), row.join()).toBe(1000 - 20 * p);
      expect(num(row[2] ?? ''), row.join()).toBe(200 + 20 * p);
      const gap = 1000 - 20 * p - (200 + 20 * p);
      expect(row[3], row.join()).toBe(gap > 0 ? `Shortage of ${gap} kg` : gap < 0 ? `Surplus of ${-gap} kg` : 'Equilibrium');
    }
  });

  it('cards stand alone, each with an example and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    for (const c of pack.cards) {
      expect(c.example.length, c.id).toBeGreaterThan(30);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(`${c.front} ${c.back}`, c.id).not.toMatch(/as above|previous card|see above/i);
    }
  });

  it('has 10 hand-written one-mark MCQs', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:E15:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('E15');
    }
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.source.difficulty).toEqual(['medium']);
    expect(pack.ladder.find((l) => l.kind === 'practice')?.source.difficulty).toEqual(['easy']);
    expect(pack.ladder.find((l) => l.kind === 'challenge')?.timerSeconds).toBe(60);
  });

  it('E15 pack references existing templates', () => {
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

  it('every concept is practised by at least two templates', () => {
    for (const id of CONCEPT_IDS) expect(templates.filter((t) => t.conceptId === id).length, id).toBeGreaterThanOrEqual(2);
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
      expect(q.options.map((o) => o.id), q.id).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(4);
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
    const q = (n: number) => pack.handwritten[n - 1] as McqQuestion;
    // Pigouvian output: 400 − Q = 100 + 30 + Q.
    expect(num(answerText(q(5)))).toBe((400 - 100 - 30) / 2);
    // Shortage at ₹ 15: (800 − 150) − (200 + 300).
    expect(num(answerText(q(6)))).toBe(800 - 10 * 15 - (200 + 20 * 15));
    // Support price ₹ 2,200: surplus × ₹ 2,200.
    expect(num(answerText(q(8)))).toBe((2000 + 3 * 2200 - (12000 - 2 * 2200)) * 2200);
    // Buyers' price after the tax: 500 − 3Q at 500 − 3Q = 150 + 2Q.
    expect(num(answerText(q(10)))).toBe(500 - 3 * ((500 - 150) / 5));
    expect(num(answerText(checks[0] as McqQuestion))).toBe((300 - 80) / 2);
    expect(answerText(q(1))).toBe('Redistribution function');
    expect(answerText(q(3))).toBe('Non-excludability');
    expect(answerText(q(4))).toBe('More than the socially efficient output');
    expect(answerText(q(7))).toBe('Moral hazard');
    expect(answerText(q(9))).toBe('Merit good');
    expect(answerText(checks[1] as McqQuestion)).toBe('Non-rivalry');
  });

  it('hand-written answer letters are not bunched on one letter', () => {
    const letters = pack.handwritten.map((q) => (q as McqQuestion).answer);
    for (const l of ['a', 'b', 'c', 'd']) expect(letters.filter((x) => x === l).length, l).toBeLessThanOrEqual(4);
  });

  it('pack text follows the text rules, names no source and carries no dated figure', () => {
    const strings = [...packStrings(), ...mcqs.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|\bauthor\b|\bpage \d|\bp\. \d|edition|the book/i);
      expect(s, s).not.toMatch(/\d+(\.\d+)?% of (the )?(divisible pool|central taxes|net proceeds)|Article \d/i);
    }
  });
});
