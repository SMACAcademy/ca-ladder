import { describe, expect, it } from 'vitest';
import { pack } from '@/content/A/A20.pack';
import { fact } from '@/content/facts';
import { validatePack } from '@/content/schema';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/A/A20';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

const LADDER: [string, string, number, number][] = [
  ['A20.L01', 'lesson', 0, 1],
  ['A20.L02', 'cards', 0, 1],
  ['A20.L03', 'recognition', 10, 0.8],
  ['A20.L04', 'practice', 8, 0.7],
  ['A20.L05', 'guided', 6, 0.7],
  ['A20.L06', 'medium', 8, 0.7],
  ['A20.L07', 'medium', 8, 0.7],
  ['A20.L08', 'complex', 6, 0.7],
  ['A20.L09', 'mixed', 10, 0.7],
  ['A20.L10', 'challenge', 10, 0.6],
  ['A20.L11', 'long', 2, 0.6],
];

const HW_MARKS: Record<QuestionKind, [number, number]> = {
  tf: [2, 2],
  mcq: [1, 1],
  numeric: [2, 4],
  entry: [2, 3],
  format: [4, 6],
  long: [4, 5],
  set: [1, 20],
};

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

describe('A20 topic pack', () => {
  it('A20 pack validates and matches the syllabus entry', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({ id: 'A20', courseId: 'A', unitId: 'A-U11', unitTitle: 'Company Accounts', order: 20 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards.length).toBeGreaterThanOrEqual(12);
    for (const id of CONCEPT_IDS) expect(pack.cards.filter((c) => c.conceptId === id).length, id).toBeGreaterThanOrEqual(1);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
  });

  it('every concept is exercised by at least one template', () => {
    for (const id of CONCEPT_IDS) expect(templates.filter((t) => t.conceptId === id).length, id).toBeGreaterThan(0);
  });

  it('cards carry a worked example with figures and a usual mistake', () => {
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/₹ \d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
    }
  });

  it('prints the Table F interest ceilings from the facts module, not as literals', () => {
    const text = packStrings().join('\n');
    const arrears = fact('tableFCallsInArrearsMaxPct', '2026-04-01');
    const advance = fact('tableFCallsInAdvanceMaxPct', '2026-04-01');
    expect(text).toContain(`up to ${arrears}% a year`);
    expect(text).toContain(`up to ${advance}% a year`);
    expect(text).toContain('in force from 1 April 2014');
  });

  it('never teaches an issue of shares at a discount as allowed', () => {
    const text = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings)].join('\n');
    expect(text).not.toMatch(/Discount on Issue of Shares/i);
    expect(text).toMatch(/narrow exceptions, such as sweat equity/);
    expect(text).not.toMatch(/except sweat equity/);
  });

  it('has 10 hand-written questions of the planned kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:A20:${String(i + 1).padStart(2, '0')}`));
    const count = (k: QuestionKind) => pack.handwritten.filter((q) => q.kind === k).length;
    expect([count('tf'), count('mcq'), count('numeric'), count('entry'), count('long')]).toEqual([3, 3, 2, 1, 1]);
  });

  it('ladder has the eleven levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder[10]?.source.templateIds).toEqual(['A20.set-forfeit-reissue', 'A20.long-company-features']);
  });

  it('every templateId referenced by the ladder exists', () => {
    const ids = new Set(templates.map((t) => t.id));
    const referenced = pack.ladder.flatMap((l) => l.source.templateIds ?? []);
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

  it('every hand-written question is reachable from a ladder level of a fitting difficulty and kind', () => {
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
      expect(q.topicId).toBe('A20');
      const [lo, hi] = HW_MARKS[q.kind];
      expect(q.marks, q.id).toBeGreaterThanOrEqual(lo);
      expect(q.marks, q.id).toBeLessThanOrEqual(hi);
      if ('errors' in q) expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      if (q.kind === 'tf') expect(q.prompt.text).toMatch(/true or false, and give a reason/);
      if (q.kind === 'entry') {
        const dr = q.answer.filter((l) => l.side === 'dr').reduce((s, l) => s + l.amount, 0);
        const cr = q.answer.filter((l) => l.side === 'cr').reduce((s, l) => s + l.amount, 0);
        expect(dr, q.id).toBe(cr);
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
      if (q.kind === 'mcq' || q.kind === 'tf' || q.kind === 'numeric' || q.kind === 'entry') {
        for (const e of q.errors) {
          const response: Response =
            q.kind === 'mcq'
              ? { kind: 'mcq', option: e.value as typeof q.answer }
              : q.kind === 'tf'
                ? { kind: 'tf', value: e.value as boolean }
                : q.kind === 'numeric'
                  ? { kind: 'numeric', text: String(e.value) }
                  : { kind: 'entry', lines: e.value as typeof q.answer };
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

  it('pack text follows the text rules and names no source', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      // 'author' as a whole word only: 'authorised capital' is a term of this topic.
      expect(s, s).not.toMatch(/study material|textbook|publisher|\bauthors?\b|\bpage \d|\bp\. \d|edition/i);
    }
  });
});
