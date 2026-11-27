import { describe, expect, it } from 'vitest';
import { pack } from '@/content/Q/Q08.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import { BLUEPRINT } from '@/content/blueprint';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/Q/Q08';
import { P, countArrangements, fact, labels } from '@/generators/Q/Q08.shared';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

const LADDER: [string, string, number, number][] = [
  ['Q08.L01', 'lesson', 0, 1],
  ['Q08.L02', 'cards', 0, 1],
  ['Q08.L03', 'recognition', 10, 0.8],
  ['Q08.L04', 'practice', 10, 0.7],
  ['Q08.L05', 'guided', 8, 0.7],
  ['Q08.L06', 'medium', 10, 0.7],
  ['Q08.L07', 'medium', 10, 0.7],
  ['Q08.L08', 'complex', 8, 0.7],
  ['Q08.L09', 'mixed', 12, 0.7],
  ['Q08.L10', 'challenge', 20, 0.6],
];

/** A stand-in template so `checkQuestion` can run its shape and text rules on a hand-written question. */
function stubTemplate(q: Question): Template {
  return { id: q.templateId, topicId: q.topicId, conceptId: q.conceptId, kind: q.kind, difficulty: q.difficulty, version: 1, marks: q.marks, generate: () => null, verify: () => true };
}

const issuesOf = (q: Question) => checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');

const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));
const mcqs = [...pack.handwritten, ...checks] as McqQuestion[];
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const hwq = (n: number) => pack.handwritten[n - 1] as McqQuestion;
const value = (s: string) => Number(s.replace(/[^\d]/g, ''));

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

describe('Q08 topic pack', () => {
  it('Q08 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'Q08');
    expect(pack.topic).toMatchObject({ id: 'Q08', courseId: 'Q', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
  });

  it('the mock planner can draw Q08: it is in chapter A5 of the Paper 3 blueprint', () => {
    expect(BLUEPRINT.Q.find((c) => c.topicIds.includes('Q08'))?.id).toBe('A5');
  });

  it('leaves choosing without order to the next topic', () => {
    for (const s of packStrings().filter((x) => x !== pack.topic.unitTitle)) expect(s, s).not.toMatch(/nCr|combination/i);
    for (const q of mcqs) expect(visibleStrings(q).join(' '), q.id).not.toMatch(/nCr|combination/i);
  });

  it('the lesson table agrees with the counts it names', () => {
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    const counts = table.table.rows.map((r) => Number(r[2]));
    expect(counts).toEqual([P(5, 3), 5 ** 3, P(4, 3), 3 * P(4, 2), fact(5), fact(4)]);
  });

  it('the opening story counts the four relay legs as 4!', () => {
    const first = pack.lesson[0];
    if (first?.type !== 'text') throw new Error('no story');
    expect(first.md).toContain('twenty-four');
    expect(fact(4)).toBe(24);
    expect(first.md).not.toMatch(/÷|×|=|\^/);
  });

  it('the diagram is safe and readable', () => {
    const diagram = pack.lesson.find((b) => b.type === 'diagram');
    if (diagram?.type !== 'diagram') throw new Error('no diagram');
    expect(diagram.svg.startsWith('<svg')).toBe(true);
    expect(diagram.svg).toContain('currentColor');
    expect(diagram.svg).not.toMatch(/href|<script|<image/);
    expect(Number(/viewBox="0 0 (\d+) \d+"/.exec(diagram.svg)?.[1])).toBeLessThanOrEqual(340);
    for (const m of diagram.svg.matchAll(/font-size="(\d+)"/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(12);
  });

  it('cards each carry a worked example with figures and a usual mistake, and stand alone', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    expect(pack.cards.length).toBeGreaterThanOrEqual(12);
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/\d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(`${c.front} ${c.back}`, c.id).not.toMatch(/as above|previous card/i);
    }
  });

  it('card examples agree with a fresh count', () => {
    expect(fact(11) / fact(8)).toBe(990);
    expect(P(5, 3) + 3 * P(5, 2)).toBe(P(6, 3));
    expect(P(8, 4)).toBe(1680);
    expect(3 * P(6, 2)).toBe(90);
    expect(fact(5) * fact(3)).toBe(720);
    expect(5 * fact(6)).toBe(3600);
    expect(fact(5) * P(6, 2)).toBe(3600);
    expect(6 ** 4).toBe(1296);
    expect(fact(6) / (fact(2) * fact(3))).toBe(60);
    expect(fact(5) * fact(2)).toBe(240);
    // BEAD among A, B, D, E: listed in order.
    const words: string[] = [];
    const go = (s: string, left: string[]) => {
      if (left.length === 0) words.push(s);
      for (const c of left) go(s + c, left.filter((x) => x !== c));
    };
    go('', ['A', 'B', 'D', 'E']);
    expect(words.indexOf('BEAD') + 1).toBe(11);
    // Digits 1, 2, 4.
    expect(124 + 142 + 214 + 241 + 412 + 421).toBe(2 * 7 * 111);
    expect(4 * 4 * 3).toBe(P(5, 3) - P(4, 2));
    expect(fact(6) / 2).toBe(360);
  });

  it('has 10 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:Q08:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('Q08');
    }
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'challenge')?.timerSeconds).toBe(45);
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
      for (const l of levels) if (l.source.difficulty) expect(l.source.difficulty, `${q.id} in ${l.id}`).toContain(q.difficulty);
    }
  });

  it('hand-written questions and lesson checks pass checkQuestion and have named slips', () => {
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
      for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).correct, `${q.id}: ${e.mistake}`).toBe(false);
    }
  });

  it('hand-written answers agree with a fresh count', () => {
    expect(value(answerOf(hwq(1)))).toBe(7 * 6);
    expect(value(answerOf(hwq(4)))).toBe(countArrangements(['R', 'R', 'R', 'G', 'G', 'B'], 6));
    const apart = countArrangements([...'RANCHI'], 6, (s) => s.length < 6 || Math.abs(s.indexOf('A') - s.indexOf('I')) !== 1);
    expect(value(answerOf(hwq(5)))).toBe(apart);
    const round = countArrangements(labels(6), 6, (s) => {
      if (s[0] !== 'p0') return false;
      if (s.length < 6) return true;
      const i = s.indexOf('p1');
      return i !== 1 && i !== 5;
    });
    expect(value(answerOf(hwq(6)))).toBe(round);
    // Accountants around the table, lawyers between them: fix a0 first and list with five of each.
    const ring = countArrangements([...labels(5, 'a'), ...labels(5, 'l')], 10, (s) => {
      if (s[0] !== 'a0') return false;
      const n = s.length;
      if (n >= 2 && s[n - 1]?.[0] === s[n - 2]?.[0]) return false;
      return n < 10 || s[9]?.[0] === 'l';
    });
    expect(value(answerOf(hwq(7)))).toBe(ring);
    expect(value(answerOf(hwq(8)))).toBe(P(4, 1) + P(4, 2) + P(4, 3));
    const both = countArrangements(labels(9), 4, (s) => s.length < 4 || (s.includes('p0') && s.includes('p1')));
    expect(value(answerOf(hwq(9)))).toBe(both);
    // hw 10 at n = 6.
    const shelf = countArrangements(labels(6), 6, (s) => s.length < 6 || Math.abs(s.indexOf('p0') - s.indexOf('p1')) !== 1);
    expect(shelf).toBe(fact(5) * 4);
    expect(answerOf(hwq(10))).toBe('(n − 1)! × (n − 2)');
    expect(answerOf(checks[0] as McqQuestion)).toBe(String(P(8, 3)));
    expect(answerOf(checks[1] as McqQuestion)).toBe(String(2 * fact(5)));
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
