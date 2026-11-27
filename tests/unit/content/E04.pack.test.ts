import { describe, expect, it } from 'vitest';
import { STORY, pack } from '@/content/E/E04.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E04';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

const LADDER: [string, string, number, number][] = [
  ['E04.L01', 'lesson', 0, 1],
  ['E04.L02', 'cards', 0, 1],
  ['E04.L03', 'recognition', 10, 0.8],
  ['E04.L04', 'practice', 10, 0.7],
  ['E04.L05', 'guided', 8, 0.7],
  ['E04.L06', 'medium', 10, 0.7],
  ['E04.L07', 'medium', 10, 0.7],
  ['E04.L08', 'complex', 8, 0.7],
  ['E04.L09', 'mixed', 12, 0.7],
  ['E04.L10', 'challenge', 20, 0.6],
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
const money = (n: number) => `₹ ${n.toLocaleString('en-IN')}`;
const opt = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

describe('E04 topic pack', () => {
  it('E04 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E04');
    expect(pack.topic).toMatchObject({ id: 'E04', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 4 });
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
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('has 33 templates, all MCQ, with at least 6 at each difficulty', () => {
    expect(templates).toHaveLength(33);
    for (const t of templates) expect(t.kind, t.id).toBe('mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
  });

  it('the food fair story adds up across all three approaches', () => {
    const { muP, muL, priceP, priceL, income, rupeesPerUtil, curve, best } = STORY;
    // Total utility: maximum at plates 5 and 6, falling at plate 7.
    const tu = muP.map((_, i) => muP.slice(0, i + 1).reduce((a, b) => a + b, 0));
    expect(tu).toEqual([100, 180, 240, 280, 300, 300, 280]);
    // Equal ratios at 4 plates and 4 glasses, spending the whole income.
    const [p, g] = best;
    expect((muP[p - 1] as number) / priceP).toBe(2);
    expect((muL[g - 1] as number) / priceL).toBe(2);
    expect(p * priceP + g * priceL).toBe(income);
    // That bundle is the unique best one in utils.
    const utils: number[] = [];
    for (let i = 0; i <= 5; i++) {
      for (let j = 0; j <= 5; j++) {
        if (i * priceP + j * priceL <= income) utils.push(muP.slice(0, i).reduce((a, b) => a + b, 0) + muL.slice(0, j).reduce((a, b) => a + b, 0));
      }
    }
    const top = Math.max(...utils);
    expect(top).toBe(280 + 560);
    expect(utils.filter((u) => u === top)).toHaveLength(1);
    // Rupee worth: the fourth plate is worth the price, and the surplus is ₹ 60.
    const worth = muP.slice(0, 5).map((m) => m * rupeesPerUtil);
    expect(worth).toEqual([50, 40, 30, 20, 10]);
    expect(worth.reduce((s, w) => s + Math.max(0, w - priceP), 0)).toBe(60);
    // On the curve only the best bundle is affordable, and the MRS passes through ½ there.
    const costs = curve.map(([a, b]) => a * priceP + b * priceL);
    expect(costs).toEqual([420, 320, 260, 240]);
    expect(costs.filter((c) => c <= income)).toHaveLength(1);
    const mrs = curve.slice(1).map(([a, b], i) => ((curve[i]?.[1] as number) - b) / (a - (curve[i]?.[0] as number)));
    expect(mrs).toEqual([3, 2, 1]);
    expect(mrs[2]).toBeGreaterThan(priceP / priceL);
    expect((muP[p] as number) / (muL[g - 1] as number)).toBe(0.25);
    expect((muP[p - 1] as number) / (muL[g - 1] as number)).toBe(priceP / priceL);
    // The utility schedules agree with the curve where they overlap.
    const total = (a: number, b: number) => muP.slice(0, a).reduce((x, y) => x + y, 0) + muL.slice(0, b).reduce((x, y) => x + y, 0);
    expect(total(3, 5)).toBe(total(4, 4));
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

  it('has 11 hand-written four-option questions', () => {
    expect(pack.handwritten).toHaveLength(11);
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
    // hw 2: MU of the fourth cup.
    expect(answerOf(hwq(2))).toBe(`${54 - 46} utils`);
    expect(opt(hwq(2), 'a')).toBe(`${54 / 4} utils`);
    expect(opt(hwq(2), 'b')).toBe(`${54 + 46} utils`);
    // hw 4: slope of the budget line.
    expect(answerOf(hwq(4))).toBe(String(30 / 10));
    // hw 6: MU of Y at equilibrium.
    expect(answerOf(hwq(6))).toBe(`${(60 / 15) * 25} utils`);
    expect(opt(hwq(6), 'b')).toBe(`${(60 * 15) / 25} utils`);
    // hw 9: the fall in the surplus triangle, on a line through all three printed points.
    expect((4000 - 2000) / (200 - 100)).toBe(4000 / (300 - 100));
    const before = (4000 * (300 - 100)) / 2;
    const after = (2000 * (300 - 200)) / 2;
    expect(answerOf(hwq(9))).toBe(money(before - after));
    expect(opt(hwq(9), 'a')).toBe(money(2000 * (200 - 100)));
    // hw 10: the most Y is unchanged, and the other figures are the most X.
    expect(answerOf(hwq(10))).toBe(`${240 / 20} units`);
    expect(opt(hwq(10), 'b')).toBe(`${240 / 60} units`);
    expect(opt(hwq(10), 'd')).toBe(`${240 / 30} units`);
    // hw 11: MU of X from the MRS over the move.
    expect(answerOf(hwq(11))).toBe(`${((10 - 7) / (3 - 2)) * 6} utils`);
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
