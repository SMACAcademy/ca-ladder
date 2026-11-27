import { describe, expect, it } from 'vitest';
import { STORY, pack } from '@/content/E/E09.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E09';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];

const LADDER: [string, string, number, number][] = [
  ['E09.L01', 'lesson', 0, 1],
  ['E09.L02', 'cards', 0, 1],
  ['E09.L03', 'recognition', 10, 0.8],
  ['E09.L04', 'practice', 10, 0.7],
  ['E09.L05', 'guided', 8, 0.7],
  ['E09.L06', 'medium', 10, 0.7],
  ['E09.L07', 'medium', 10, 0.7],
  ['E09.L08', 'complex', 8, 0.7],
  ['E09.L09', 'mixed', 12, 0.7],
  ['E09.L10', 'challenge', 20, 0.6],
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
const hwq = (n: number) => pack.handwritten[n - 1] as McqQuestion;
const money = (n: number) => `₹ ${n.toLocaleString('en-IN')}`;
const opt = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The story's schedule, recomputed. */
const q = STORY.mc.map((_, i) => (i + 1) * STORY.step);
const tvc = STORY.mc.map((_, i) => STORY.mc.slice(0, i + 1).reduce((a, m) => a + m * STORY.step, 0));
const tc = tvc.map((v) => v + STORY.fc);

describe('E09 topic pack', () => {
  it('E09 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E09');
    expect(pack.topic).toMatchObject({ id: 'E09', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 9 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(16);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('has 25 templates, all MCQ, with at least 6 at each difficulty', () => {
    expect(templates).toHaveLength(25);
    for (const t of templates) expect(t.kind, t.id).toBe('mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('the wheat farm story adds up at each price the lesson uses', () => {
    expect(tc).toEqual([36000, 56000, 71000, 89000, 114000, 149000, 199000]);
    const tbl = pack.lesson.find((b) => b.type === 'table');
    if (tbl?.type !== 'table') throw new Error('no table');
    tbl.table.rows.forEach((row, i) => {
      const gain = (q[i] as number) * STORY.price - (tc[i] as number);
      expect(row[3]).toBe(gain < 0 ? `Loss of ${money(-gain)}` : `Profit of ${money(gain)}`);
    });
    // At the story price: 50 quintals, profit of ₹ 11,000.
    expect(50 * 2500 - (tc[4] as number)).toBe(11000);
    // At ₹ 2,100 the farm stops at 40: MC of the next step is above the price, and the loss is below fixed cost.
    expect(STORY.mc[3]).toBeLessThan(STORY.lowPrice);
    expect(STORY.mc[4]).toBeGreaterThan(STORY.lowPrice);
    expect((tc[3] as number) - 40 * STORY.lowPrice).toBe(5000);
    expect(5000).toBeLessThan(STORY.fc);
    // The lowest AVC is ₹ 2,075, at 40 quintals, between the two lower prices.
    const avc = tvc.map((v, i) => v / (q[i] as number));
    expect(Math.min(...avc)).toBe(2075);
    expect(avc.indexOf(2075)).toBe(3);
    expect(STORY.closePrice).toBeLessThan(2075);
    expect(STORY.lowPrice).toBeGreaterThan(2075);
    // Producing at ₹ 2,000 loses more than closing.
    expect((tc[3] as number) - 40 * STORY.closePrice).toBe(9000);
    // The long-run price is below the story price.
    expect(STORY.lowestLac).toBeLessThan(STORY.price);
  });

  it('lesson has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t === 'why')).toHaveLength(2);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
    expect(types).not.toContain('diagram');
    expect(pack.lesson[0]?.type).toBe('text');
  });

  it('no pack text points at a diagram', () => {
    const strings = [...packStrings(), ...mcqs.flatMap(visibleStrings)];
    for (const s of strings) expect(s, s).not.toMatch(/diagram|\bfigure \d|the graph|shown in the/i);
  });

  it('cards each carry a worked example and a usual mistake', () => {
    for (const c of pack.cards) {
      expect(c.example.length, c.id).toBeGreaterThan(10);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(10);
    }
  });

  it('has 10 hand-written four-option questions', () => {
    expect(pack.handwritten).toHaveLength(10);
    for (const x of pack.handwritten) expect(x.kind).toBe('mcq');
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'challenge')?.timerSeconds).toBe(45);
  });

  it('every question level draws from a non-empty pool of templates that match its filters', () => {
    const ids = new Set(templates.map((t) => t.id));
    expect(pack.ladder.flatMap((l) => l.source.templateIds ?? []).filter((id) => !ids.has(id))).toEqual([]);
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
    for (const x of pack.handwritten) {
      const levels = pack.ladder.filter((l) => l.source.handwrittenIds?.includes(x.id));
      expect(levels.length, x.id).toBeGreaterThan(0);
      for (const l of levels) {
        if (l.source.difficulty) expect(l.source.difficulty, `${x.id} in ${l.id}`).toContain(x.difficulty);
        if (l.source.kinds) expect(l.source.kinds, `${x.id} in ${l.id}`).toContain(x.kind);
      }
    }
  });

  it('hand-written questions and lesson checks pass the text and shape rules and can be marked', () => {
    expect(checks).toHaveLength(2);
    for (const x of mcqs) {
      expect(issuesOf(x), x.id).toEqual([]);
      expect(x.options.map((o) => o.id), x.id).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(x.options.map((o) => o.text)).size, x.id).toBe(4);
      expect(x.errors.filter((e) => e.key === true), x.id).toHaveLength(1);
      expect(x.errors.map((e) => e.value).sort(), x.id).toEqual(x.options.map((o) => o.id).filter((id) => id !== x.answer));
      expect(mark(x, { kind: 'mcq', option: x.answer }), x.id).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      for (const e of x.errors) {
        const wrong = mark(x, { kind: 'mcq', option: e.value });
        expect(wrong.correct, `${x.id}: ${e.mistake}`).toBe(false);
        expect(wrong.feedback?.mistake, x.id).toBe(e.mistake);
      }
    }
  });

  it('hand-written answers and their named slips agree with a fresh calculation', () => {
    // hw 2: AR and MR of a price taker.
    expect(answerOf(hwq(2))).toBe(`AR ${money(450)}; MR ${money(450)}`);
    expect(opt(hwq(2), 'b')).toBe(`AR ${money(300 * 450)}; MR ${money(450)}`);
    // hw 5: normal-profit price.
    expect(answerOf(hwq(5))).toBe(money((1000000 + 0.08 * 1250000) / 2500));
    expect(opt(hwq(5), 'a')).toBe(money(1000000 / 2500));
    expect(opt(hwq(5), 'b')).toBe(money((1000000 * 1.08) / 2500));
    expect(opt(hwq(5), 'd')).toBe(money((1000000 + 1250000) / 2500));
    // hw 6: the better choice.
    const short = 300 - 280;
    expect(answerOf(hwq(6))).toBe(money(50000));
    expect(opt(hwq(6), 'c')).toBe(money(50000 + short * 1000));
    expect(opt(hwq(6), 'a')).toBe(money(short * 1000));
    expect(opt(hwq(6), 'b')).toBe(money(50000 - short * 1000));
    // hw 9: firms in the long run.
    expect(answerOf(hwq(9))).toBe(String(60000 / 500));
    expect(opt(hwq(9), 'a')).toBe(String(45000 / 500));
    expect(opt(hwq(9), 'b')).toBe(String((45000 + 60000) / 2 / 500));
    expect(opt(hwq(9), 'd')).toBe(String(60000 / 750));
  });

  it('hand-written answer letters are not bunched on one letter', () => {
    const letters = pack.handwritten.map((x) => (x as McqQuestion).answer);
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
