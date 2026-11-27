import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E08.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E08';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

const LADDER: [string, string, number, number][] = [
  ['E08.L01', 'lesson', 0, 1],
  ['E08.L02', 'cards', 0, 1],
  ['E08.L03', 'recognition', 10, 0.8],
  ['E08.L04', 'practice', 10, 0.7],
  ['E08.L05', 'guided', 8, 0.7],
  ['E08.L06', 'medium', 10, 0.7],
  ['E08.L07', 'medium', 10, 0.7],
  ['E08.L08', 'complex', 8, 0.7],
  ['E08.L09', 'mixed', 12, 0.7],
  ['E08.L10', 'challenge', 20, 0.6],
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

describe('E08 topic pack', () => {
  it('E08 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E08');
    expect(pack.topic).toMatchObject({ id: 'E08', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 8 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(23);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(8);
  });

  it('has 31 templates, all MCQ, with at least 6 at each difficulty', () => {
    expect(templates).toHaveLength(31);
    for (const t of templates) expect(t.kind, t.id).toBe('mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('lesson has the required blocks and two checks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'text'] as const) expect(types).toContain(t);
  });

  it('the lesson schedule adds up: P = 24 − 2Q', () => {
    const q = [1, 2, 3, 4, 5, 6, 7, 8];
    const tr = q.map((x) => x * (24 - 2 * x));
    expect(tr).toEqual([22, 40, 54, 64, 70, 72, 70, 64]);
    const mr = tr.map((x, i) => x - (tr[i - 1] ?? 0));
    expect(mr).toEqual([22, 18, 14, 10, 6, 2, -2, -6]);
    expect(mr.slice(0, 4).reduce((a, b) => a + b, 0)).toBe(tr[3]);
    const steps = pack.lesson.find((b) => b.type === 'steps');
    if (steps?.type !== 'steps') throw new Error('no steps');
    expect(steps.steps[0]?.md).toContain(tr.map((x) => `₹ ${x}`).join(', '));
    expect(steps.steps[2]?.md).toContain('₹ 22, ₹ 18, ₹ 14, ₹ 10, ₹ 6, ₹ 2, −₹ 2, −₹ 6');
  });

  it('the lesson equilibrium figures add up', () => {
    const solve = (a: number, b: number, c: number, d: number) => {
      const p = (a - c) / (b + d);
      return [p, a - b * p, c + d * p];
    };
    expect(solve(240, 6, 40, 4)).toEqual([20, 120, 120]);
    expect(solve(270, 6, 40, 4)).toEqual([23, 132, 132]);
    expect(solve(270, 6, 60, 4)).toEqual([21, 144, 144]);
    expect([240 - 6 * 25, 4 * 25 + 40]).toEqual([90, 140]);
    expect([240 - 6 * 15, 4 * 15 + 40]).toEqual([150, 100]);
  });

  it('cards each stand alone and carry a usual mistake', () => {
    for (const c of pack.cards) {
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(c.example.length, c.id).toBeGreaterThan(20);
      expect(`${c.back} ${c.example}`, c.id).not.toMatch(/as above|previous card/i);
    }
  });

  it('has 12 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 12 }, (_, i) => `hw:E08:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('E08');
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

  it('E08 pack references existing templates', () => {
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

  it('hand-written answers and key slips agree with a fresh calculation', () => {
    const q = (n: number) => pack.handwritten[n - 1] as McqQuestion;
    const answer = (x: McqQuestion) => x.options.find((o) => o.id === x.answer)?.text ?? '';
    const key = (x: McqQuestion) => x.options.find((o) => o.id === x.errors.find((e) => e.key === true)?.value)?.text ?? '';
    expect(answer(q(4))).toBe(`₹ ${2419 - 2400}`);
    expect(key(q(4))).toBe(`₹ ${2419 / 41}`);
    expect(answer(q(5))).toBe(`₹ ${(90 * 2) / 3}`);
    expect(key(q(5))).toBe(`₹ ${(90 * 3) / 2}`);
    expect(answer(q(6))).toBe(`−₹ ${40}`);
    expect(40 * (0.5 - 1) / 0.5).toBe(-40);
    expect(answer(q(8))).toBe(`₹ ${(320 - 80) / 8}`);
    expect(key(q(8))).toBe(`₹ ${(320 + 80) / 8}`);
    expect(answer(q(10))).toBe(`₹ ${(360 - 80) / 8}`);
    expect(answer(q(11))).toBe(`${120 / 8} units`);
    expect(key(q(11))).toBe(`${120 / 5} units`);
    expect(answer(q(12))).toBe(`₹ ${(50 + 40 + 30 + 20) / 4}`);
    const c1 = checks[0] as McqQuestion;
    expect(answer(c1)).toBe(`₹ ${21 * 59 - 20 * 60}`);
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
