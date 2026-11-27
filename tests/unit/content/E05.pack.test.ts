import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E05.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E05';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

const LADDER: [string, string, number, number][] = [
  ['E05.L01', 'lesson', 0, 1],
  ['E05.L02', 'cards', 0, 1],
  ['E05.L03', 'recognition', 10, 0.8],
  ['E05.L04', 'practice', 10, 0.7],
  ['E05.L05', 'guided', 8, 0.7],
  ['E05.L06', 'medium', 10, 0.7],
  ['E05.L07', 'medium', 10, 0.7],
  ['E05.L08', 'complex', 8, 0.7],
  ['E05.L09', 'mixed', 12, 0.7],
  ['E05.L10', 'challenge', 20, 0.6],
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

const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const opt = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const hwq = (n: number) => pack.handwritten[n - 1] as McqQuestion;
const r2 = (x: number) => (Math.round(x * 100) / 100).toFixed(2);
const rs = (x: number) => `₹ ${x.toLocaleString('en-IN')}`;

describe('E05 topic pack', () => {
  it('E05 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E05');
    expect(pack.topic).toMatchObject({ id: 'E05', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 5 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(19);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('lesson opens with the jaggery story, has the required blocks and its table is the stated market', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(5);
    expect(types.filter((t) => t === 'why')).toHaveLength(2);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
    expect(types).not.toContain('diagram');

    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') expect(first.md).not.toMatch(/÷|×|=/);

    const tbl = pack.lesson.find((b) => b.type === 'table');
    if (tbl?.type !== 'table') throw new Error('no table');
    const num = (s: string | undefined) => Number((s ?? '').replace(/[₹ ,]/g, ''));
    for (const row of tbl.table.rows) {
      expect(num(row[1])).toBe(1000 - 10 * num(row[0]));
      expect(num(row[2])).toBe(-500 + 20 * num(row[0]));
    }
  });

  it('the worked example and the shift example come out of the stated functions', () => {
    expect((1000 + 500) / (10 + 20)).toBe(50);
    expect((20 * 50) / 500).toBe(2);
    expect((500 * (100 - 50)) / 2).toBe(12500);
    expect((500 * (50 - 25)) / 2).toBe(6250);
    expect((1000 + 200) / 30).toBe(40);
    expect(1000 - 10 * 40).toBe(600);
  });

  it('no pack text points at a diagram', () => {
    const strings = [...packStrings(), ...mcqs.flatMap(visibleStrings)];
    for (const s of strings) expect(s, s).not.toMatch(/diagram|figure shows|graph shows|shown in the figure/i);
  });

  it('cards each carry a worked example and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(19);
    for (const c of pack.cards) {
      expect(c.example.length, c.id).toBeGreaterThan(30);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
    }
  });

  it('has 12 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 12 }, (_, i) => `hw:E05:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('E05');
    }
    for (const id of CONCEPT_IDS) expect(pack.handwritten.some((q) => q.conceptId === id), id).toBe(true);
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

  it('E05 pack references existing templates', () => {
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

  it('hand-written answers and their named slips agree with a fresh calculation', () => {
    // hw 2: sum, average, largest, one seller left out.
    expect(answerOf(hwq(2))).toBe('90 kg');
    expect(opt(hwq(2), 'a')).toBe(`${(40 + 20 + 30) / 3} kg`);
    expect(opt(hwq(2), 'd')).toBe(`${40 + 20} kg`);
    // hw 4: percentage method, new base, inverted, arc.
    expect(answerOf(hwq(4))).toBe(r2(100 / 500 / (30 / 200)));
    expect(opt(hwq(4), 'a')).toBe(r2(100 / 600 / (30 / 230)));
    expect(opt(hwq(4), 'c')).toBe(r2(30 / 200 / (100 / 500)));
    expect(opt(hwq(4), 'd')).toBe(r2(100 / 1100 / (30 / 430)));
    // hw 5: arc, percentage method, new base, inverted.
    expect(answerOf(hwq(5))).toBe(r2((200 / 800) * (1000 / 200)));
    expect(opt(hwq(5), 'a')).toBe(r2(200 / 300 / (200 / 400)));
    expect(opt(hwq(5), 'b')).toBe(r2(200 / 500 / (200 / 600)));
    expect(opt(hwq(5), 'c')).toBe(r2(200 / 1000 / (200 / 800)));
    // hw 6: point, inverted, no slope, wrong sign on the intercept.
    expect(answerOf(hwq(6))).toBe(r2((25 * 40) / (-600 + 25 * 40)));
    expect(opt(hwq(6), 'b')).toBe(r2(400 / (25 * 40)));
    expect(opt(hwq(6), 'c')).toBe(r2(40 / 400));
    expect(opt(hwq(6), 'd')).toBe(r2((25 * 40) / (600 + 25 * 40)));
    // hw 8: equilibrium, sign slip, intercept left out, added price term.
    expect(answerOf(hwq(8))).toBe(`${rs(2400 / 30)} and ${(1800 - 12 * 80).toLocaleString('en-IN')} units`);
    expect(opt(hwq(8), 'a')).toBe(`${rs(1200 / 30)} and ${(1800 - 12 * 40).toLocaleString('en-IN')} units`);
    expect(opt(hwq(8), 'c')).toBe(`${rs(1800 / 30)} and ${(1800 - 12 * 60).toLocaleString('en-IN')} units`);
    expect(opt(hwq(8), 'd')).toBe(`${rs(80)} and ${(1800 + 12 * 80).toLocaleString('en-IN')} units`);
    // hw 10: social surplus.
    expect(answerOf(hwq(10))).toBe(rs(95 - 60 + (120 - 95)));
    // hw 11: new equilibrium quantity.
    expect((1850 + 400) / 30).toBe(75);
    expect(answerOf(hwq(11))).toBe(`${(1850 - 750).toLocaleString('en-IN')} units`);
    expect(opt(hwq(11), 'b')).toBe(`${(800 + 450).toLocaleString('en-IN')} units`);
    // hw 12: producer surplus and its slips.
    expect(answerOf(hwq(12))).toBe(rs((1080 * (46 - 10)) / 2));
    expect(opt(hwq(12), 'a')).toBe(rs(1080 * (46 - 10)));
    expect(opt(hwq(12), 'c')).toBe(rs(46 * 1080));
    expect(opt(hwq(12), 'd')).toBe(rs((1080 * (100 - 46)) / 2));
    // Lesson check.
    const c1 = checks[0] as McqQuestion;
    expect(answerOf(c1)).toBe(r2(0.3 / 0.2));
    expect(opt(c1, 'a')).toBe(r2(0.2 / 0.3));
    expect(opt(c1, 'b')).toBe(r2(120 / 520 / (10 / 60)));
    expect(opt(c1, 'd')).toBe(r2(120 / 920 / (10 / 110)));
  });

  it('hand-written answer letters are not bunched on one letter', () => {
    const letters = pack.handwritten.map((q) => (q as McqQuestion).answer);
    for (const l of ['a', 'b', 'c', 'd']) expect(letters.filter((x) => x === l).length, l).toBeLessThanOrEqual(5);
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
