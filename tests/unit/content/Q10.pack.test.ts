import { describe, expect, it } from 'vitest';
import { BLUEPRINT } from '@/content/blueprint';
import { pack } from '@/content/Q/Q10.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/Q/Q10';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { apSum, apTerm, gpInfinite, gpSum, gpTerm, sumSquares } from '@/engine/math/progression';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

const LADDER: [string, string, number, number][] = [
  ['Q10.L01', 'lesson', 0, 1],
  ['Q10.L02', 'cards', 0, 1],
  ['Q10.L03', 'recognition', 10, 0.8],
  ['Q10.L04', 'practice', 10, 0.7],
  ['Q10.L05', 'guided', 8, 0.7],
  ['Q10.L06', 'medium', 10, 0.7],
  ['Q10.L07', 'medium', 10, 0.7],
  ['Q10.L08', 'complex', 8, 0.7],
  ['Q10.L09', 'mixed', 12, 0.7],
  ['Q10.L10', 'challenge', 20, 0.6],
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

/** The answer option of a question, read as a number ('−64', '2,186', '2/11', '450 sq m'). */
function answerNumber(q: McqQuestion): number {
  const text = (q.options.find((o) => o.id === q.answer)?.text ?? '').replace(/,/g, '');
  const m = /(−?)(\d+(?:\.\d+)?)(?:\/(\d+))?/.exec(text);
  if (!m) return NaN;
  const v = Number(m[2]) / (m[3] === undefined ? 1 : Number(m[3]));
  return m[1] === '' ? v : -v;
}

describe('Q10 topic pack', () => {
  it('Q10 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'Q10');
    expect(pack.topic).toMatchObject({ id: 'Q10', courseId: 'Q', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 10 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(15);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(8);
  });

  it('Q10 sits in the sequence-and-series chapter of the Paper 3 blueprint', () => {
    const chapters = BLUEPRINT.Q.filter((c) => c.topicIds.includes('Q10'));
    expect(chapters.map((c) => c.id)).toEqual(['A6']);
  });

  it('has at least 30 templates, all MCQ, with at least 6 at each difficulty', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    for (const t of templates) expect(t.kind, t.id).toBe('mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('lesson opens with the savings story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(5);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'diagram'] as const) expect(types).toContain(t);

    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') {
      expect(first.md).toMatch(/₹ 500/);
      expect(first.md).toMatch(/₹ 9,500/);
      expect(first.md).toMatch(/₹ 10,230/);
      expect(first.md).not.toMatch(/÷|×|=|\^/);
    }

    const diagram = pack.lesson.find((b) => b.type === 'diagram');
    if (diagram?.type !== 'diagram') throw new Error('no diagram');
    expect(diagram.svg.startsWith('<svg')).toBe(true);
    expect(diagram.svg).toContain('currentColor');
    expect(diagram.svg).not.toMatch(/href|<script|<image|#[0-9a-f]{3,6}\b|rgb\(/i);
    const width = Number(/viewBox="0 0 (\d+) \d+"/.exec(diagram.svg)?.[1]);
    expect(width).toBeLessThanOrEqual(340);
    const sizes = [...diagram.svg.matchAll(/font-size="(\d+)"/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(0);
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(12);
    expect(diagram.alt.length).toBeGreaterThan(40);

    // The story table adds up: Plan A rises by 100 a week, Plan B doubles, and the totals are the AP and GP sums.
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    const num = (s: string | undefined) => Number((s ?? '').replace(/[₹ ,]/g, ''));
    const rows = table.table.rows;
    rows.slice(0, 10).forEach((row, k) => {
      expect(num(row[1])).toBe(apTerm(500, 100, k + 1));
      expect(num(row[2])).toBe(gpTerm(10, 2, k + 1));
    });
    expect(num(rows[10]?.[1])).toBe(apSum(500, 100, 10));
    expect(num(rows[10]?.[2])).toBe(gpSum(10, 2, 10));
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(15);
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/\d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(c.back, c.id).not.toMatch(/above|previous card|as before/i);
    }
  });

  it('card examples agree with a fresh calculation', () => {
    expect(apTerm(6, 7, 20)).toBe(139);
    expect(apTerm(50, -4, 15)).toBe(-6);
    expect(apTerm(5, 4, 20)).toBe(81);
    expect(apSum(3, 4, 12)).toBe(300);
    expect(((198 - 102) / 6 + 1) * (102 + 198) / 2).toBe(2550);
    expect(3 * 10 * 10 + 10 - (3 * 9 * 9 + 9)).toBe(58);
    expect(gpTerm(3, 2, 9)).toBe(768);
    expect(gpSum(2, 3, 5)).toBe(242);
    expect(gpInfinite(20, 1 / 2)).toBe(40);
    expect(sumSquares(10) - sumSquares(4)).toBe(355);
    expect(sumSquares(10) + 55).toBe(440);
  });

  it('has 12 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 12 }, (_, i) => `hw:Q10:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('Q10');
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

  it('Q10 pack references existing templates', () => {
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
    const answer = (n: number) => answerNumber(pack.handwritten[n - 1] as McqQuestion);
    expect(answer(1)).toBe(apTerm(7, 5, 30));
    expect(answer(2)).toBe(apSum(4, 6, 20));
    expect(answer(3)).toBe(gpTerm(4, 2, 7));
    expect(answer(4)).toBe(gpSum(2, 3, 6));
    expect(answer(5)).toBe(6 + 2 * ((31 - 6) / 5));
    expect(answer(6)).toBe(Math.sqrt(9 * 49));
    expect(answer(7)).toBeCloseTo(gpInfinite(18, 1 / 3), 9);
    expect(answer(8)).toBeCloseTo(18 / 99, 12);
    expect(answer(9)).toBe(2 * Math.sqrt(4 * 25));
    expect(answer(10)).toBe(sumSquares(15));
    const S = (n: number) => 2 * n * n + 3 * n;
    expect(answer(11)).toBe(S(10) - S(9));
    let best = 0;
    for (let x = 1; x < 30; x++) best = Math.max(best, x * (60 - 2 * x));
    expect(answer(12)).toBe(best);
    expect(answerNumber(checks[0] as McqQuestion)).toBe(apTerm(8, 3, 25));
    expect(answerNumber(checks[1] as McqQuestion)).toBeCloseTo(gpInfinite(48, 1 / 4), 9);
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
