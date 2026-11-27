import { describe, expect, it } from 'vitest';
import { pack } from '@/content/Q/Q15.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import { BLUEPRINT } from '@/content/blueprint';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/Q/Q15';
import { codesFor, oneAnswer, pos, seriesIn, letterSeriesIn, singledOut } from '@/generators/Q/Q15.shared';
import { deduceCode } from '@/generators/Q/Q15.substitution';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

const LADDER: [string, string, number, number][] = [
  ['Q15.L01', 'lesson', 0, 1],
  ['Q15.L02', 'cards', 0, 1],
  ['Q15.L03', 'recognition', 10, 0.8],
  ['Q15.L04', 'practice', 10, 0.7],
  ['Q15.L05', 'guided', 8, 0.7],
  ['Q15.L06', 'medium', 10, 0.7],
  ['Q15.L07', 'medium', 10, 0.7],
  ['Q15.L08', 'complex', 8, 0.7],
  ['Q15.L09', 'mixed', 12, 0.7],
  ['Q15.L10', 'challenge', 20, 0.6],
];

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

function issuesOf(q: Question) {
  return checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');
}

const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));
const mcqs = [...pack.handwritten, ...checks] as McqQuestion[];
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const wrongOf = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
const hwq = (n: number) => pack.handwritten[n - 1] as McqQuestion;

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

describe('Q15 topic pack', () => {
  it('Q15 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'Q15');
    expect(pack.topic).toMatchObject({ id: 'Q15', courseId: 'Q', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 15 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(20);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(8);
  });

  it('the mock planner can draw Q15: it is in chapter B1 of the Paper 3 blueprint', () => {
    const chapter = BLUEPRINT.Q.find((c) => c.topicIds.includes('Q15'));
    expect(chapter?.id).toBe('B1');
  });

  it('has at least 30 templates, all MCQ, with at least 6 at each difficulty', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    for (const t of templates) expect(t.kind, t.id).toBe('mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('lesson has the required blocks and no diagram (puzzles are in words or a small table)', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(4);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    expect(types).not.toContain('diagram');
    for (const t of ['steps', 'table'] as const) expect(types).toContain(t);
    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') expect(first.md).not.toMatch(/÷|×|=|\^/);
    // The letter table: each letter's place, and its opposite's place, add to 27.
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    for (const [l, p, o, q] of table.table.rows as [string, string, string, string][]) {
      expect(pos(l), l).toBe(Number(p));
      expect(pos(o), o).toBe(Number(q));
      expect(Number(p) + Number(q), l).toBe(27);
    }
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(20);
    for (const c of pack.cards) {
      // The two word-code cards are worked in words; every other example carries figures or letter places.
      if (c.id !== 'Q15.card-15' && c.id !== 'Q15.card-16') expect(c.example, c.id).toMatch(/\d/);
      expect(c.example.length, c.id).toBeGreaterThan(30);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(`${c.front} ${c.back}`, c.id).not.toMatch(/as above|previous card/i);
    }
  });

  it('has 10 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:Q15:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('Q15');
    }
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.source.difficulty).toEqual(['medium']);
    expect(pack.ladder.find((l) => l.kind === 'practice')?.source.difficulty).toEqual(['easy']);
    expect(pack.ladder.find((l) => l.kind === 'challenge')?.timerSeconds).toBe(45);
    for (const l of pack.ladder) if (l.kind !== 'challenge') expect(l.timerSeconds, l.id).toBeUndefined();
  });

  it('every question level draws from a non-empty pool of templates that match its filters', () => {
    const ids = new Set(templates.map((t) => t.id));
    const referenced = pack.ladder.flatMap((l) => l.source.templateIds ?? []);
    expect(referenced.filter((id) => !ids.has(id))).toEqual([]);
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

  it('hand-written questions and lesson checks pass checkQuestion text and shape rules, and are markable', () => {
    expect(checks).toHaveLength(2);
    for (const q of mcqs) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.options.map((o) => o.id), q.id).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(4);
      expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      expect(mark(q, { kind: 'mcq', option: q.answer }), q.id).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).feedback?.mistake, q.id).toBe(e.mistake);
    }
  });

  it('hand-written answers have one answer under the common rules and agree with a fresh calculation', () => {
    // Number series: hw 1 to 4 and the first lesson check.
    for (const q of [hwq(1), hwq(2), hwq(3), hwq(4), checks[0] as McqQuestion]) {
      expect(oneAnswer(seriesIn(q.prompt.text), Number(answerOf(q)), wrongOf(q).map(Number)), q.id).toBe(true);
    }
    // Letter series.
    expect(oneAnswer(letterSeriesIn(hwq(5).prompt.text), pos(answerOf(hwq(5))), wrongOf(hwq(5)).map(pos))).toBe(true);
    // Shift codes: every common code that fits the example gives the answer.
    expect([...codesFor('TABLE', 'UBCMF', 'BRICK')]).toEqual([answerOf(hwq(6))]);
    expect([...codesFor('LAMP', 'NCOR', 'DESK')]).toEqual([answerOf(checks[1] as McqQuestion)]);
    // Opposite letters: the answer and GROV have places adding to 27 letter by letter.
    expect([...answerOf(hwq(7))].map((l, i) => pos(l) + pos('GROV'[i] ?? ''))).toEqual([27, 27, 27, 27]);
    // Letters as digits: read each letter's digit off the two example words.
    const digitsOf = (pairs: [string, string][]) => new Map(pairs.flatMap(([w, c]) => [...w].map((l, i) => [l, c[i] ?? ''] as [string, string])));
    const d8 = digitsOf([['SHOP', '4917'], ['HARD', '9358']]);
    expect([...'ROAD'].map((l) => d8.get(l)).join('')).toBe(answerOf(hwq(8)));
    const d9 = digitsOf([['LAMP', '2864'], ['SOIL', '9172']]);
    const letterOf = new Map([...d9].map(([l, d]) => [d, l]));
    expect([...'6872'].map((d) => letterOf.get(d)).join('')).toBe(answerOf(hwq(9)));
    // Letter groups: only PRU breaks the steps of two, and no other common property sets a group apart.
    const groups = hwq(10).options.map((o) => o.text);
    const steps = (g: string) => [...g].slice(1).map((l, i) => pos(l) - pos(g[i] ?? ''));
    const props = [
      { has: (g: string) => steps(g).join() === '2,2' },
      { has: (g: string) => /[AEIOU]/.test(g) },
      { has: (g: string) => pos(g[0] ?? '') <= 13 },
    ];
    expect([...singledOut(groups, props)]).toEqual([groups.indexOf(answerOf(hwq(10)))]);
    // The worked example in the lesson.
    expect(deduceCode([[['fresh', 'green', 'tea'], ['ka', 'pa', 'ta']], [['green', 'leaf', 'tea'], ['pa', 'la', 'ta']], [['leaf', 'tea', 'cup'], ['la', 'ta', 'mo']]], 'green')).toEqual(['pa']);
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
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|\bpage \d|\bp\. \d|edition|the book/i);
    }
  });
});
