import { describe, expect, it } from 'vitest';
import { pack } from '@/content/L/L17.pack';
import { validatePack } from '@/content/schema';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/L/L17';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_TITLES: [string, string][] = [
  ['c1', 'Registration of a firm'],
  ['c2', 'Effects of non-registration'],
  ['c3', 'What Section 69 leaves open'],
  ['c4', 'Dissolution of a firm and of a partnership'],
  ['c5', 'Modes of dissolution'],
  ['c6', 'Consequences of dissolution'],
  ['c7', 'Settlement of accounts'],
];

const LADDER: [string, string, number, number][] = [
  ['L17.L01', 'lesson', 0, 1],
  ['L17.L02', 'cards', 0, 1],
  ['L17.L03', 'recognition', 10, 0.8],
  ['L17.L04', 'practice', 8, 0.7],
  ['L17.L05', 'guided', 6, 0.7],
  ['L17.L06', 'medium', 6, 0.7],
  ['L17.L07', 'medium', 6, 0.7],
  ['L17.L08', 'complex', 6, 0.7],
  ['L17.L09', 'mixed', 10, 0.7],
  ['L17.L10', 'challenge', 10, 0.6],
  ['L17.L11', 'long', 2, 0.6],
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

describe('L17 topic pack', () => {
  it('L17 pack validates with the syllabus metadata', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({
      id: 'L17',
      courseId: 'L',
      unitId: 'L-U4',
      unitTitle: 'The Indian Partnership Act, 1932',
      title: 'Registration and dissolution',
      order: 17,
      theory: true,
    });
    expect(pack.concepts.map((c) => [c.id, c.title])).toEqual(CONCEPT_TITLES);
    for (const c of pack.concepts) {
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('has at least 15 cards, one or more for every concept, each with an example and a usual mistake', () => {
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    for (const [id] of CONCEPT_TITLES) expect(pack.cards.filter((c) => c.conceptId === id).length, id).toBeGreaterThanOrEqual(1);
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/₹ \d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
    }
  });

  it('has at least 15 templates, all on the topic, and at least one of each planned kind', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    for (const k of ['mcq', 'tf', 'set', 'long'] as const) expect(templates.some((t) => t.kind === k), k).toBe(true);
    for (const t of templates) expect(t.topicId).toBe('L17');
  });

  it('lesson opens with the story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    const teaching = types.filter((t) => t !== 'check' && t !== 'why');
    expect(teaching.length).toBeGreaterThanOrEqual(3);
    expect(teaching.length).toBeLessThanOrEqual(6);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') expect(first.md).toMatch(/Sahyadri Spices/);
  });

  it('the lesson table lists every mode of dissolution with its section', () => {
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    expect(table.table.rows.map((r) => r[1])).toEqual(['Section 40', 'Section 41', 'Section 42', 'Section 43', 'Section 44']);
  });

  it('the worked case adds up', () => {
    const creditors = 500000;
    const loan = 200000;
    const capital = 300000;
    const residue = 1750000 - creditors - loan - 3 * capital;
    expect(residue).toBe(150000);
    expect(loan + capital + residue / 3).toBe(550000);
    expect(capital + residue / 3).toBe(350000);
    expect(capital - (3 * capital - (1300000 - creditors - loan)) / 3).toBe(200000);
  });

  it('prints the small-claims limit fixed by the Act', () => {
    expect(packStrings().join('\n')).toContain('₹ 100');
  });

  it('has 8 hand-written questions of the required kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 8 }, (_, i) => `hw:L17:${String(i + 1).padStart(2, '0')}`));
    const kinds = pack.handwritten.map((q) => q.kind);
    const count = (k: QuestionKind) => kinds.filter((x) => x === k).length;
    expect([count('tf'), count('mcq'), count('long')]).toEqual([3, 4, 1]);
  });

  it('the hand-written case answer follows the house pattern', () => {
    const q = pack.handwritten.find((x) => x.kind === 'long');
    if (q?.kind !== 'long') throw new Error('no long');
    expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
    expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
    expect(q.prompt.text).toMatch(/What would be your answer if/);
    expect(q.explanation).toMatch(/ On the changed facts: /);
  });

  it('every hand-written question and lesson check names the Act and no wrong option reaches the right verdict', () => {
    for (const q of [...pack.handwritten, ...checks]) {
      expect(q.conventions[0], q.id).toBe('Answer under the Indian Partnership Act, 1932.');
      if (q.kind === 'mcq') {
        const verdict = /^(Yes|No)\b/.exec(q.options.find((o) => o.id === q.answer)?.text ?? '')?.[1];
        if (verdict !== undefined) for (const o of q.options.filter((x) => x.id !== q.answer)) expect(o.text.startsWith(verdict), `${q.id}: ${o.text}`).toBe(false);
      }
    }
  });

  it('ladder has the eleven levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
  });

  it('every templateId referenced by the ladder exists in L17 templates', () => {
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
      }
    }
  });

  it('hand-written questions pass checkQuestion text and marks rules', () => {
    for (const q of pack.handwritten) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.topicId).toBe('L17');
      const range = HW_MARKS[q.kind];
      expect(range, q.id).toBeDefined();
      expect(q.marks, q.id).toBeGreaterThanOrEqual(range?.[0] ?? 0);
      expect(q.marks, q.id).toBeLessThanOrEqual(range?.[1] ?? 0);
      if ('errors' in q) {
        expect(q.errors.length, q.id).toBeGreaterThan(0);
        expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      }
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

  it('lesson check questions are markable', () => {
    for (const q of checks) {
      expect(issuesOf(q), q.id).toEqual([]);
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
    }
  });

  it('pack text follows the text rules and names no source or case report', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|authors?|\bpage \d|\bp\. \d|edition|the book\b|\bs\. ?\d|\bSec\. ?\d/i);
      expect(s, s).not.toMatch(/ v\. | vs\.? [A-Z]|\bAIR\b|\bSCC\b/);
    }
  });
});
