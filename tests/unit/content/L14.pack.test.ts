import { describe, expect, it } from 'vitest';
import { EXAMPLE, pack } from '@/content/L/L14.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/L/L14';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const SGA = 'Answer under the Sale of Goods Act, 1930.';

const CONCEPT_TITLES: [string, string][] = [
  ['c1', 'Who is an unpaid seller'],
  ['c2', 'The lien of the unpaid seller'],
  ['c3', 'Stoppage in transit'],
  ['c4', 'Resale by the unpaid seller'],
  ['c5', 'Remedies against the buyer'],
  ['c6', 'Auction sales'],
  ['c7', 'Tax changes after the contract'],
  ['c8', 'Remedies of the buyer'],
];

const LADDER: [string, string, number, number][] = [
  ['L14.L01', 'lesson', 0, 1],
  ['L14.L02', 'cards', 0, 1],
  ['L14.L03', 'recognition', 8, 0.8],
  ['L14.L04', 'practice', 6, 0.7],
  ['L14.L05', 'guided', 6, 0.7],
  ['L14.L06', 'medium', 6, 0.7],
  ['L14.L07', 'complex', 4, 0.7],
  ['L14.L08', 'mixed', 10, 0.7],
  ['L14.L09', 'challenge', 10, 0.6],
  ['L14.L10', 'long', 2, 0.6],
];

const HW_MARKS: Record<QuestionKind, [number, number]> = {
  tf: [2, 2],
  mcq: [1, 1],
  numeric: [2, 4],
  entry: [2, 2],
  format: [4, 5],
  long: [5, 7],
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

describe('L14 topic pack', () => {
  it('L14 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const row = SYLLABUS.find((t) => t.id === 'L14');
    expect(pack.topic).toMatchObject({
      id: 'L14',
      courseId: 'L',
      unitId: 'L-U3',
      unitTitle: 'The Sale of Goods Act, 1930',
      title: 'Unpaid seller and auction sale',
      theory: true,
    });
    expect(row?.title).toBe(pack.topic.title);
    expect(pack.concepts.map((c) => [c.id, c.title])).toEqual(CONCEPT_TITLES);
    for (const c of pack.concepts) {
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    for (const [id] of CONCEPT_TITLES) expect(pack.cards.filter((c) => c.conceptId === id).length, id).toBeGreaterThanOrEqual(2);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('the theory topic has at least 15 templates and every concept is exercised by two kinds', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    for (const [id] of CONCEPT_TITLES) {
      const kinds = new Set(templates.filter((t) => t.conceptId === id).map((t) => t.kind));
      expect(kinds.size, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('lesson opens with the Malnad Pepper Traders story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(6);
    expect(types.filter((t) => t === 'why')).toHaveLength(2);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') expect(first.md).toMatch(/Malnad Pepper Traders/);
  });

  it('the worked example adds up', () => {
    const X = EXAMPLE;
    expect(X.bags * X.rate).toBe(X.price);
    expect(X.bagsSent + X.bagsHeld).toBe(X.bags);
    expect(X.price - X.resale).toBe(X.shortfall);
    expect(X.shortfall + X.resaleCost).toBe(X.damages);
    const example = pack.lesson.find((b) => b.type === 'example');
    if (example?.type !== 'example') throw new Error('no example');
    expect(example.table?.rows[2]?.[2]).toBe('₹ 2,20,000');
    expect(example.md).toContain('₹ 16,00,000');
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    for (const c of pack.cards) {
      expect(c.example).toMatch(/₹ \d/);
      expect(c.usualMistake.length).toBeGreaterThan(20);
    }
  });

  it('has 10 hand-written questions of the planned kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:L14:${String(i + 1).padStart(2, '0')}`));
    const kinds = pack.handwritten.map((q) => q.kind);
    const count = (k: QuestionKind) => kinds.filter((x) => x === k).length;
    expect([count('tf'), count('mcq'), count('numeric'), count('long')]).toEqual([2, 4, 2, 2]);
  });

  it('hand-written figures are right', () => {
    const q6 = pack.handwritten[5];
    const q7 = pack.handwritten[6];
    if (q6?.kind !== 'numeric' || q7?.kind !== 'numeric') throw new Error('kinds');
    expect(q6.answer).toBe(1060000 + (1000000 * 3) / 100);
    expect(q6.errors.map((e) => e.value)).toEqual([1060000 + (1060000 * 3) / 100, 1060000, 1060000 - 30000]);
    expect(q7.answer).toBe(1200000 - 950000 + 10000 - 100000);
    expect(q7.errors.map((e) => e.value)).toEqual([260000, 150000, 250000]);
  });

  it('the hand-written long answer follows the house pattern at 2/2/1/1/1', () => {
    const q = pack.handwritten[7];
    if (q?.kind !== 'long') throw new Error('no long');
    const heads = q.steps.map((s) => /^(Provision|Facts applied|Conclusion|Variation conclusion|Variation):/.exec(s.text)?.[1]);
    expect(heads).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
    expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
    expect(q.steps.reduce((a, s) => a + s.marks, 0)).toBe(q.marks);
    expect(q.explanation).toMatch(/ On the changed facts: /);
    expect(q.prompt.text).toMatch(/\(b\) What would your answer be if/);
  });

  it('every hand-written and lesson question states the Act', () => {
    for (const q of [...pack.handwritten, ...checks]) expect(q.conventions, q.id).toContain(SGA);
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
  });

  it('every templateId referenced by the ladder exists in L14 templates', () => {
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
      expect(q.topicId).toBe('L14');
      const [lo, hi] = HW_MARKS[q.kind];
      expect(q.marks, q.id).toBeGreaterThanOrEqual(lo);
      expect(q.marks, q.id).toBeLessThanOrEqual(hi);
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
      if (q.kind === 'mcq' || q.kind === 'tf' || q.kind === 'numeric') {
        for (const e of q.errors) {
          const response: Response =
            q.kind === 'mcq'
              ? { kind: 'mcq', option: e.value as typeof q.answer }
              : q.kind === 'tf'
                ? { kind: 'tf', value: e.value as boolean }
                : { kind: 'numeric', text: String(e.value) };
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
    expect(checks).toHaveLength(2);
    for (const q of checks) {
      expect(issuesOf(q), q.id).toEqual([]);
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
    }
  });

  it('pack text follows the text rules and names no source or case', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|\bauthor\b|\bpage \d|\bp\. \d|edition|the book\b| v\. |\bSec\.|\bs\. ?\d/i);
    }
  });
});
