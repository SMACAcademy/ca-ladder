import { describe, expect, it } from 'vitest';
import { pack } from '@/content/A/A16.pack';
import { validatePack } from '@/content/schema';
import { Fraction } from '@/engine/math/fraction';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/A/A16';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_TITLES: [string, string][] = [
  ['c1', 'What goodwill is and when it is recorded'],
  ['c2', 'Average profit method'],
  ['c3', 'Adjusting profits before valuing'],
  ['c4', 'Super profit method'],
  ['c5', 'Annuity and capitalisation methods'],
  ['c6', 'Hidden goodwill'],
  ['c7', 'Sacrificing and gaining ratios'],
  ['c8', 'Adjusting goodwill through capital accounts'],
];

const LADDER: [string, string, number, number][] = [
  ['A16.L01', 'lesson', 0, 1],
  ['A16.L02', 'cards', 0, 1],
  ['A16.L03', 'recognition', 10, 0.8],
  ['A16.L04', 'practice', 8, 0.7],
  ['A16.L05', 'guided', 6, 0.7],
  ['A16.L06', 'medium', 8, 0.7],
  ['A16.L07', 'medium', 8, 0.7],
  ['A16.L08', 'complex', 6, 0.7],
  ['A16.L09', 'mixed', 10, 0.7],
  ['A16.L10', 'challenge', 10, 0.6],
  ['A16.L11', 'long', 2, 0.6],
];

const HW_MARKS: Record<QuestionKind, [number, number]> = {
  tf: [2, 2],
  mcq: [1, 1],
  numeric: [2, 4],
  entry: [2, 2],
  format: [5, 5],
  long: [4, 5],
  set: [1, 20],
};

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
  return checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter(
    (i) => i.rule !== 'stable-id',
  );
}

/** What a learner types for a numeric value: a ratio as 'a:b', anything else as the number. */
function typed(q: Question, value: number): string {
  if (q.kind !== 'numeric' || q.unit !== 'ratio') return String(value);
  const f = Fraction.from(value, 1000);
  return `${f.numerator}:${f.denominator}`;
}

/** The response a learner gives by entering the model answer. */
function correctResponse(q: Question): Response {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: q.answer };
    case 'tf':
      return { kind: 'tf', value: q.answer };
    case 'numeric':
      return { kind: 'numeric', text: typed(q, q.answer) };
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

describe('A16 topic pack', () => {
  it('A16 pack validates', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);

    expect(pack.topic).toMatchObject({
      id: 'A16',
      courseId: 'A',
      unitId: 'A-U10',
      unitTitle: 'Partnership and LLP Accounts',
      title: 'Goodwill in partnership',
      order: 16,
    });
    expect(pack.concepts.map((c) => [c.id, c.title])).toEqual(CONCEPT_TITLES);
    for (const c of pack.concepts) {
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }

    expect(pack.cards).toHaveLength(19);
    for (const [id] of CONCEPT_TITLES) {
      expect(pack.cards.filter((c) => c.conceptId === id).length).toBeGreaterThanOrEqual(2);
    }
    expect(pack.glossary).toHaveLength(12);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(12);
  });

  it('lesson opens with the story, works one firm by every method, and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why').length).toBeLessThanOrEqual(6);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
    const first = pack.lesson[0];
    if (first?.type !== 'text') throw new Error('no story');
    expect(first.md).toMatch(/Reena/);
    expect(first.md).not.toMatch(/÷|×|=/);

    // The worked example, recomputed.
    const [p1, p2, p3] = [240000, 270000, 300000];
    const avg = (p1 + p2 + p3) / 3;
    expect(avg).toBe(270000);
    expect((p1 * 1 + p2 * 2 + p3 * 3) / 6).toBe(280000);
    const sp = avg - 1800000 * 0.12;
    expect(sp).toBeCloseTo(54000, 6);
    expect(Math.round(sp * 2.4018)).toBe(129697);
    expect(sp / 0.12).toBeCloseTo(450000, 6);
    expect(avg / 0.12 - 1800000).toBeCloseTo(450000, 6);
    expect((162000 / 4) * (3 / 5)).toBe(24300);
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(19);
    for (const c of pack.cards) {
      expect(c.example).toMatch(/₹ \d/);
      expect(c.usualMistake.length).toBeGreaterThan(20);
    }
  });

  it('has 12 hand-written questions of the required kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(
      Array.from({ length: 12 }, (_, i) => `hw:A16:${String(i + 1).padStart(2, '0')}`),
    );
    const kinds = pack.handwritten.map((q) => q.kind);
    const count = (k: QuestionKind) => kinds.filter((x) => x === k).length;
    expect([count('tf'), count('numeric'), count('entry'), count('format'), count('long')]).toEqual([3, 5, 2, 1, 1]);
  });

  it('ladder has the eleven levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    const challenge = pack.ladder.find((l) => l.kind === 'challenge');
    expect(challenge?.timerSeconds).toBeUndefined();
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    const long = pack.ladder[10]!;
    expect(long.source.templateIds).toEqual(['A16.set-value-three-ways', 'A16.set-goodwill-on-retirement', 'A16.long-treatments']);
    // The exam-length level carries a 10-mark question.
    expect(templates.find((t) => t.id === 'A16.set-value-three-ways')?.marks).toBe(10);
  });

  it('every templateId referenced by the ladder exists in A16 templates', () => {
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

  it('hand-written questions pass checkQuestion text and marks rules', () => {
    for (const q of pack.handwritten) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.topicId).toBe('A16');
      const [lo, hi] = HW_MARKS[q.kind];
      expect(q.marks, q.id).toBeGreaterThanOrEqual(lo);
      expect(q.marks, q.id).toBeLessThanOrEqual(hi);
      if ('errors' in q && q.kind !== 'format') {
        expect(q.errors.length, q.id).toBeGreaterThan(0);
        expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      }
      if (q.kind === 'format') expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      if (q.kind === 'tf') expect(q.prompt.text).toMatch(/true or false, and give a reason/);
    }
  });

  it('every hand-written question is markable with its own answer for full marks', () => {
    for (const q of pack.handwritten) {
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(result.maxScore);
      expect(result.maxScore, q.id).toBe(q.marks);
    }
  });

  it('every listed mistake on a hand-written question is marked wrong and explains itself', () => {
    for (const q of pack.handwritten) {
      if (q.kind === 'tf' || q.kind === 'numeric' || q.kind === 'entry') {
        for (const e of q.errors) {
          const response: Response =
            q.kind === 'tf'
              ? { kind: 'tf', value: e.value as boolean }
              : q.kind === 'numeric'
                ? { kind: 'numeric', text: typed(q, e.value as number) }
                : { kind: 'entry', lines: e.value as typeof q.answer };
          const result = mark(q, response);
          expect(result.correct, `${q.id}: ${e.mistake}`).toBe(false);
          expect(result.feedback?.mistake, q.id).toBe(e.mistake);
        }
      }
    }
  });

  it('lesson check questions are markable', () => {
    expect(checks).toHaveLength(2);
    for (const q of checks) {
      expect(issuesOf(q), q.id).toEqual([]);
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
    }
  });

  it('pack text follows the text rules and names no source', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|\bpage \d|\bp\. \d|edition/i);
    }
  });
});
