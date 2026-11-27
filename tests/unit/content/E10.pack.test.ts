import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E10.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E10';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

const LADDER: [string, string, number, number][] = [
  ['E10.L01', 'lesson', 0, 1],
  ['E10.L02', 'cards', 0, 1],
  ['E10.L03', 'recognition', 10, 0.8],
  ['E10.L04', 'practice', 10, 0.7],
  ['E10.L05', 'guided', 8, 0.7],
  ['E10.L06', 'medium', 10, 0.7],
  ['E10.L07', 'medium', 10, 0.7],
  ['E10.L08', 'complex', 8, 0.7],
  ['E10.L09', 'mixed', 12, 0.7],
  ['E10.L10', 'challenge', 20, 0.6],
];

/** A stand-in template so `checkQuestion` can run its shape and text rules on a hand-written question. */
function stubTemplate(q: Question): Template {
  return { id: q.templateId, topicId: q.topicId, conceptId: q.conceptId, kind: q.kind, difficulty: q.difficulty, version: 1, marks: q.marks, generate: () => null, verify: () => true };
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
        if (b.table !== undefined) out.push(...b.table.head, ...b.table.rows.flat());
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
const hwq = (n: number) => pack.handwritten[n - 1] as McqQuestion;
const opt = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const inr = (n: number) => `₹ ${n.toLocaleString('en-IN')}`;

describe('E10 topic pack', () => {
  it('E10 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E10');
    expect(pack.topic).toMatchObject({ id: 'E10', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 10 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(21);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('the lesson’s revenue table adds up, row by row', () => {
    const ex = pack.lesson.find((b) => b.type === 'example');
    if (ex?.type !== 'example' || ex.table === undefined) throw new Error('no table');
    const rows = ex.table.rows.map((r) => r.map((c) => Number(c.replace('−', '-'))));
    rows.forEach((r, i) => {
      const [q = 0, p = 0, tr = 0, mr = 0] = r;
      expect(q).toBe(i + 1);
      expect(tr).toBe(p * q);
      expect(mr).toBe(tr - (rows[i - 1]?.[2] ?? 0));
    });
  });

  it('no pack text points at a diagram', () => {
    const strings = [...packStrings(), ...mcqs.flatMap(visibleStrings)];
    for (const s of strings) expect(s, s).not.toMatch(/diagram|figure shows|graph shows|shown in the figure/i);
    expect(pack.lesson.map((b) => b.type)).not.toContain('diagram');
  });

  it('lesson has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example', 'text'] as const) expect(types).toContain(t);
  });

  it('cards each carry a worked example and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(21);
    for (const c of pack.cards) {
      expect(c.example.length, c.id).toBeGreaterThan(30);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
    }
  });

  it('has 15 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 15 }, (_, i) => `hw:E10:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('E10');
    }
    for (const id of CONCEPT_IDS) expect(pack.handwritten.some((q) => q.conceptId === id), id).toBe(true);
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'challenge')?.timerSeconds).toBe(45);
  });

  it('E10 pack references existing templates', () => {
    const ids = new Set(templates.map((t) => t.id));
    const referenced = pack.ladder.flatMap((l) => l.source.templateIds ?? []);
    expect(referenced.length).toBeGreaterThan(0);
    expect(referenced.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('every question level draws from a non-empty pool of templates that match its filters', () => {
    for (const level of pack.ladder.slice(2)) {
      const { templateIds, difficulty, kinds, conceptIds } = level.source;
      const pool = templates.filter(
        (t) => (!templateIds || templateIds.includes(t.id)) && (!difficulty || difficulty.includes(t.difficulty)) && (!kinds || kinds.includes(t.kind)) && (!conceptIds || conceptIds.includes(t.conceptId)),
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

  it('hand-written questions and lesson checks pass checkQuestion text and shape rules', () => {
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
      for (const e of q.errors) {
        const wrong = mark(q, { kind: 'mcq', option: e.value });
        expect(wrong.correct, `${q.id}: ${e.mistake}`).toBe(false);
        expect(wrong.feedback?.mistake, q.id).toBe(e.mistake);
      }
    }
  });

  it('hand-written answers and their named slips agree with a fresh calculation', () => {
    // hw 5: price 240, ATC 180, MC 120, 500 units.
    expect(answerOf(hwq(5))).toBe(inr((240 - 180) * 500));
    expect(opt(hwq(5), 'a')).toBe(inr((240 - 120) * 500));
    expect(opt(hwq(5), 'c')).toBe(inr(240 * 500));
    expect(opt(hwq(5), 'd')).toBe(inr(180 * 500));
    // hw 9: MR = P(1 − 1/e) at ₹ 80 with e 2 and 4.
    expect(80 * (1 - 1 / 2)).toBe(40);
    expect(80 * (1 - 1 / 4)).toBe(60);
    expect(answerOf(hwq(9))).toBe(`In Y, by ${inr(60 - 40)}`);
    // hw 11: P = 360 − 3Q, MC 60.
    const q11 = (360 - 60) / 6;
    const p11 = 360 - 3 * q11;
    expect(answerOf(hwq(11))).toBe(inr(p11 * q11));
    expect(opt(hwq(11), 'a')).toBe(inr(60 * q11));
    expect(opt(hwq(11), 'b')).toBe(inr(60 * 2 * q11));
    expect(opt(hwq(11), 'd')).toBe(inr((p11 - 60) * q11));
    // hw 14: P = 300 − 2Q, MC 100.
    const q14 = (300 - 100) / 4;
    expect(answerOf(hwq(14))).toBe(`${inr(300 - 2 * q14 - 100)} and ${(300 - 100) / 2 - q14} units`);
    // hw 15: the rectangle and the triangle.
    expect(answerOf(hwq(15))).toBe(`Transfer ${inr((90 - 50) * 100)}; dead-weight loss ${inr(0.5 * (90 - 50) * (200 - 100))}`);
    // Lesson check 1.
    const c1 = checks[0] as McqQuestion;
    expect(answerOf(c1)).toBe(inr(7 * 140 - 6 * 150));
    expect(opt(c1, 'c')).toBe(inr(140 - 7 * 10));
    // Lesson check 2: P = 500 − 4Q, MC 100.
    const c2 = checks[1] as McqQuestion;
    expect(answerOf(c2)).toBe(`${(500 - 100) / 8} units at ${inr(500 - 4 * 50)}`);
  });

  it('the dead-weight example in the lesson works out', () => {
    const qc = (200 - 40) / 2;
    const qm = (200 - 40) / 4;
    const pm = 200 - 2 * qm;
    expect([qc, qm, pm, (pm - 40) * qm, 0.5 * (pm - 40) * (qc - qm)]).toEqual([80, 40, 120, 3200, 1600]);
    const text = pack.lesson.flatMap((b) => (b.type === 'why' ? [b.md] : [])).join(' ');
    expect(text).toContain('₹ 3,200');
    expect(text).toContain('₹ 1,600');
  });

  it('hand-written answer letters are not bunched on one letter', () => {
    const letters = pack.handwritten.map((q) => (q as McqQuestion).answer);
    for (const l of ['a', 'b', 'c', 'd']) expect(letters.filter((x) => x === l).length, l).toBeLessThanOrEqual(6);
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
