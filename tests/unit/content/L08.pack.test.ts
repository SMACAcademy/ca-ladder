import { describe, expect, it } from 'vitest';
import { pack } from '@/content/L/L08.pack';
import { validatePack } from '@/content/schema';
import type { McqQuestion, Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/L/L08';
import { coSuretyShares } from '@/generators/L/L08.amounts';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();
const ACT = 'Answer under the Indian Contract Act, 1872.';

const CONCEPT_TITLES: [string, string][] = [
  ['c1', 'Indemnity and guarantee: meaning and differences'],
  ['c2', 'Rights of the indemnity holder'],
  ['c3', 'Nature and extent of the surety’s liability'],
  ['c4', 'Continuing guarantee and its revocation'],
  ['c5', 'Discharge of the surety'],
  ['c6', 'Rights of the surety'],
  ['c7', 'Co-sureties'],
];

const LADDER: [string, string, number, number][] = [
  ['L08.L01', 'lesson', 0, 1],
  ['L08.L02', 'cards', 0, 1],
  ['L08.L03', 'recognition', 10, 0.8],
  ['L08.L04', 'practice', 8, 0.7],
  ['L08.L05', 'guided', 6, 0.7],
  ['L08.L06', 'medium', 8, 0.7],
  ['L08.L07', 'medium', 6, 0.7],
  ['L08.L08', 'complex', 6, 0.7],
  ['L08.L09', 'mixed', 10, 0.7],
  ['L08.L10', 'challenge', 10, 0.6],
  ['L08.L11', 'long', 3, 0.6],
];

function stubTemplate(q: Question): Template {
  return { id: q.templateId, topicId: q.topicId, conceptId: q.conceptId, kind: q.kind, difficulty: q.difficulty, version: 1, marks: q.marks, generate: () => null, verify: () => true };
}

function issuesOf(q: Question) {
  return checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');
}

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

const amount = (s: string) => Number(s.replace(/[^\d]/g, ''));

describe('L08 topic pack', () => {
  it('L08 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({ id: 'L08', courseId: 'L', unitId: 'L-U2', unitTitle: 'The Indian Contract Act, 1872', title: 'Indemnity and guarantee', order: 8, theory: true });
    expect(pack.concepts.map((c) => [c.id, c.title])).toEqual(CONCEPT_TITLES);
    for (const c of pack.concepts) {
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    for (const [id] of CONCEPT_TITLES) expect(pack.cards.filter((c) => c.conceptId === id).length, id).toBeGreaterThanOrEqual(2);
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('has at least 15 templates, every concept exercised by more than one kind and at more than one difficulty', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    for (const [id] of CONCEPT_TITLES) {
      const own = templates.filter((t) => t.conceptId === id);
      expect(new Set(own.map((t) => t.kind)).size, id).toBeGreaterThanOrEqual(2);
      expect(new Set(own.map((t) => t.difficulty)).size, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('the lesson figures and card examples for co-sureties follow Section 147', () => {
    expect(coSuretyShares([50000, 150000, 300000], 240000)).toEqual([50000, 95000, 95000]);
    expect(coSuretyShares([60000, 120000, 240000], 210000)).toEqual([60000, 75000, 75000]);
    const check = checks[1];
    if (check?.kind !== 'mcq') throw new Error('no mcq check');
    expect(amount(check.options.find((o) => o.id === check.answer)?.text ?? '')).toBe(95000);
    const ratio = check.errors.find((e) => e.key === true);
    expect(amount(check.options.find((o) => o.id === ratio?.value)?.text ?? '')).toBe((240000 * 150000) / 500000);
    const hw7 = pack.handwritten[6] as McqQuestion;
    expect(amount(hw7.options.find((o) => o.id === hw7.answer)?.text ?? '')).toBe(75000);
    const hw4 = pack.handwritten[3] as McqQuestion;
    expect(amount(hw4.options.find((o) => o.id === hw4.answer)?.text ?? '')).toBe(500000 - 150000 + 24000);
  });

  it('ladder has the eleven levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
  });

  it('every templateId referenced by the ladder exists', () => {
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

  it('hand-written questions pass the text and marks rules and state the Act', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:L08:${String(i + 1).padStart(2, '0')}`));
    const count = (k: QuestionKind) => pack.handwritten.filter((q) => q.kind === k).length;
    expect([count('tf'), count('mcq'), count('long')]).toEqual([4, 4, 2]);
    for (const q of pack.handwritten) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.conventions, q.id).toContain(ACT);
      if ('errors' in q) expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      if (q.kind === 'long') {
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => [s.text.split(':')[0], s.marks])).toEqual([
          ['Provision', 2],
          ['Facts applied', 2],
          ['Conclusion', 1],
          ['Variation', 1],
          ['Variation conclusion', 1],
        ]);
        expect(q.explanation).toContain(' On the changed facts: ');
      }
    }
  });

  it('every hand-written question is markable with its own answer, and each listed mistake is marked wrong', () => {
    for (const q of [...pack.handwritten, ...checks]) {
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
      if (q.kind === 'mcq') {
        expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).feedback?.mistake, q.id).toBe(e.mistake);
      }
      if (q.kind === 'tf') for (const e of q.errors) expect(mark(q, { kind: 'tf', value: e.value }).correct, q.id).toBe(false);
    }
  });

  it('lesson check questions pass the text rules', () => {
    expect(checks).toHaveLength(2);
    for (const q of checks) expect(issuesOf(q), q.id).toEqual([]);
  });

  it('pack text follows the text rules, cites sections as "Section N" and names no source or case', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|\bauthors?\b|\bpage \d|\bp\. \d|edition|the book\b|\bs\.\s?\d|\bv\.\s|\bvs\.?\s/i);
    }
  });
});
