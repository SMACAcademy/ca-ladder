import { describe, expect, it } from 'vitest';
import { EXAMPLE_TIMELINE, pack } from '@/content/L/L02.pack';
import { validatePack } from '@/content/schema';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/L/L02';
import { readTimeline } from '@/generators/L/L02.communication';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_TITLES: [string, string][] = [
  ['c1', 'Agreement and contract'],
  ['c2', 'Essentials of a valid contract'],
  ['c3', 'Types of contract'],
  ['c4', 'Offer and invitation to offer'],
  ['c5', 'Kinds of offer'],
  ['c6', 'Communication and revocation'],
  ['c7', 'Rules of acceptance'],
];

const LADDER: [string, string, number, number][] = [
  ['L02.L01', 'lesson', 0, 1],
  ['L02.L02', 'cards', 0, 1],
  ['L02.L03', 'recognition', 10, 0.8],
  ['L02.L04', 'practice', 8, 0.7],
  ['L02.L05', 'guided', 6, 0.7],
  ['L02.L06', 'medium', 6, 0.7],
  ['L02.L07', 'medium', 6, 0.7],
  ['L02.L08', 'complex', 6, 0.7],
  ['L02.L09', 'mixed', 10, 0.7],
  ['L02.L10', 'challenge', 10, 0.6],
  ['L02.L11', 'long', 2, 0.6],
];

const HW_MARKS: Partial<Record<QuestionKind, [number, number]>> = {
  tf: [2, 2],
  mcq: [1, 1],
  long: [7, 7],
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
  return checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');
}

/** The response a learner gives by entering the model answer. */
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
        out.push(b.title, b.md, ...(b.table ? [...b.table.head, ...b.table.rows.flat()] : []));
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

describe('L02 topic pack', () => {
  it('L02 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({
      id: 'L02',
      courseId: 'L',
      unitId: 'L-U2',
      unitTitle: 'The Indian Contract Act, 1872',
      title: 'Nature of contracts: offer and acceptance',
      order: 2,
      theory: true,
    });
    expect(pack.concepts.map((c) => [c.id, c.title])).toEqual(CONCEPT_TITLES);
    for (const c of pack.concepts) {
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    for (const [id] of CONCEPT_TITLES) expect(pack.cards.filter((c) => c.conceptId === id).length, id).toBeGreaterThanOrEqual(2);
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('a theory topic has at least 15 templates', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
  });

  it('lesson opens with the Narmada Agencies story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(4);
    expect(types.filter((t) => t === 'why')).toHaveLength(2);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') expect(first.md).toMatch(/Narmada Agencies/);
  });

  it('the worked timeline is read back by the checking route and gives the verdicts the lesson states', () => {
    const tl = readTimeline({ head: ['Date', 'Event'], rows: EXAMPLE_TIMELINE.map(([d, e]) => [d, e]) });
    if (tl === null || tl.d3 === undefined || tl.r2 === undefined || tl.r1 === undefined || tl.d4 === undefined) throw new Error('timeline not readable');
    // The revocation was posted before the acceptance but arrived after it: a contract (Sections 4 and 5).
    expect(tl.r1).toBeLessThan(tl.d3);
    expect(tl.d3).toBeLessThan(tl.r2);
    const example = pack.lesson.find((b) => b.type === 'example');
    expect(example?.type === 'example' ? example.md : '').toMatch(/So there is a contract, made on 7 June/);
    // A call on 8 June comes before the acceptance arrives on 10 June, so it would revoke the acceptance in time.
    expect(tl.d3 + 1).toBeLessThan(tl.d4);
  });

  it('has 8 hand-written questions of the planned kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 8 }, (_, i) => `hw:L02:${String(i + 1).padStart(2, '0')}`));
    const kinds = pack.handwritten.map((q) => q.kind);
    const count = (k: QuestionKind) => kinds.filter((x) => x === k).length;
    expect([count('tf'), count('mcq'), count('long')]).toEqual([2, 5, 1]);
  });

  it('ladder has the eleven levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
  });

  it('every templateId referenced by the ladder exists in L02 templates', () => {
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
        if (l.source.conceptIds) expect(l.source.conceptIds, `${q.id} in ${l.id}`).toContain(q.conceptId);
        if (l.source.templateIds) expect(new Set(templates.filter((t) => l.source.templateIds?.includes(t.id)).map((t) => t.conceptId)), `${q.id} in ${l.id}`).toContain(q.conceptId);
      }
    }
  });

  it('hand-written questions pass checkQuestion text and marks rules', () => {
    for (const q of pack.handwritten) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.topicId).toBe('L02');
      const [lo, hi] = HW_MARKS[q.kind] ?? [0, 0];
      expect(q.marks, q.id).toBeGreaterThanOrEqual(lo);
      expect(q.marks, q.id).toBeLessThanOrEqual(hi);
      expect(q.conventions, q.id).toContain('Answer under the Indian Contract Act, 1872.');
      if ('errors' in q) {
        expect(q.errors.length, q.id).toBeGreaterThan(0);
        expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      }
      if (q.kind === 'tf') expect(q.prompt.text).toMatch(/true or false, and give a reason/);
      if (q.kind === 'long') {
        expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.prompt.text).toMatch(/What would be your answer if/);
      }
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
      if (q.kind === 'mcq' || q.kind === 'tf') {
        for (const e of q.errors) {
          const response: Response = q.kind === 'mcq' ? { kind: 'mcq', option: e.value as typeof q.answer } : { kind: 'tf', value: e.value as boolean };
          const result = mark(q, response);
          expect(result.correct, `${q.id}: ${e.mistake}`).toBe(false);
          expect(result.feedback?.mistake, q.id).toBe(e.mistake);
        }
      }
      if (q.kind === 'mcq') {
        expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      }
    }
  });

  it('the hand-written timeline question agrees with the checking route', () => {
    const q = pack.handwritten.find((x) => x.id === 'hw:L02:05');
    if (q?.kind !== 'mcq') throw new Error('no timeline question');
    const tl = readTimeline(q.prompt.tables?.[0]);
    const answer = q.options.find((o) => o.id === q.answer)?.text;
    expect(tl).not.toBeNull();
    // As against the proposer: the date the acceptance was posted.
    expect(answer).toBe('8 March 2026');
    expect(q.prompt.tables?.[0]?.rows.find((r) => r[0] === answer)?.[1]).toMatch(/posts a letter of acceptance/);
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
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|\bpage \d|\bp\. \d|edition|the book\b| v\. |\bAIR\b|\bSCC\b/i);
    }
  });
});
