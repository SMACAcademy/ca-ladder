import { describe, expect, it } from 'vitest';
import { pack } from '@/content/Q/Q23.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { Difficulty, McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/Q/Q23';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];

const LADDER: [string, string, number, number][] = [
  ['Q23.L01', 'lesson', 0, 1],
  ['Q23.L02', 'cards', 0, 1],
  ['Q23.L03', 'recognition', 10, 0.8],
  ['Q23.L04', 'practice', 10, 0.7],
  ['Q23.L05', 'guided', 8, 0.7],
  ['Q23.L06', 'medium', 10, 0.7],
  ['Q23.L07', 'medium', 10, 0.7],
  ['Q23.L08', 'complex', 8, 0.7],
  ['Q23.L09', 'mixed', 12, 0.7],
  ['Q23.L10', 'challenge', 20, 0.6],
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

/** Area under the standard normal curve from 0 to z, by Simpson's rule, to four decimal places. */
function area(z: number): number {
  const n = 2000;
  const h = z / n;
  const f = (t: number) => Math.exp((-t * t) / 2) / Math.sqrt(2 * Math.PI);
  let s = f(0) + f(z);
  for (let i = 1; i < n; i++) s += (i % 2 === 1 ? 4 : 2) * f(i * h);
  return Math.round(((s * h) / 3) * 1e4) / 1e4;
}
const e = (m: number) => Math.round(Math.exp(-m) * 1e4) / 1e4;
const r4 = (x: number) => (Math.round(x * 1e4) / 1e4).toFixed(4);

describe('Q23 topic pack', () => {
  it('Q23 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({ id: 'Q23', courseId: 'Q', unitId: 'Q-U16', order: 23 });
    const entry = SYLLABUS.find((t) => t.id === 'Q23');
    expect(entry).toMatchObject({ courseId: 'Q', unitId: pack.topic.unitId, unitTitle: pack.topic.unitTitle, title: pack.topic.title });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(14);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(8);
  });

  it('lesson opens with the bulb-factory story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(5);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'diagram'] as const) expect(types).toContain(t);

    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') {
      expect(first.md).toMatch(/binomial/);
      expect(first.md).toMatch(/Poisson/);
      expect(first.md).toMatch(/normal/);
      expect(first.md).not.toMatch(/÷|×|=|\^|√/);
    }

    const diagram = pack.lesson.find((b) => b.type === 'diagram');
    if (diagram?.type !== 'diagram') throw new Error('no diagram');
    expect(diagram.svg.startsWith('<svg')).toBe(true);
    expect(diagram.svg).toContain('currentColor');
    expect(diagram.svg).not.toMatch(/href|<script|<image/);
    const width = Number(/viewBox="0 0 (\d+) \d+"/.exec(diagram.svg)?.[1]);
    expect(width).toBeLessThanOrEqual(340);
    const sizes = [...diagram.svg.matchAll(/font-size="(\d+)"/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(0);
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(12);
    expect(diagram.alt.length).toBeGreaterThan(40);
  });

  it('the lesson table and worked example agree with the formulas', () => {
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    const ps = table.table.rows.map((r) => Number(r[2]));
    const c = [1, 4, 6, 4, 1];
    ps.forEach((p, r) => expect(p).toBe(Math.round((c[r] as number) * 0.2 ** r * 0.8 ** (4 - r) * 1e4) / 1e4));
    expect(ps.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    // (n + 1)p = 1 is whole, so 0 and 1 are both modes: the first two rows are equal.
    expect(ps[0]).toBe(ps[1]);
    const steps = pack.lesson.find((b) => b.type === 'steps');
    if (steps?.type !== 'steps') throw new Error('no steps');
    expect(area(1)).toBe(0.3413);
    expect(area(1.5)).toBe(0.4332);
    expect(steps.steps.map((s) => s.md).join(' ')).toContain((0.4332 + 0.3413).toFixed(4));
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(14);
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/\d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
    }
  });

  it('has 10 hand-written four-option questions across the three difficulties', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:Q23:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('Q23');
    }
    for (const d of ['easy', 'medium', 'complex'] as Difficulty[]) expect(pack.handwritten.some((q) => q.difficulty === d), d).toBe(true);
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.source.difficulty).toEqual(['medium']);
    expect(pack.ladder.find((l) => l.kind === 'practice')?.source.difficulty).toEqual(['easy']);
    const challenge = pack.ladder.find((l) => l.kind === 'challenge');
    expect(challenge?.timerSeconds).toBe(60);
    for (const l of pack.ladder) if (l.kind !== 'challenge') expect(l.timerSeconds, l.id).toBeUndefined();
  });

  it('Q23 pack references existing templates', () => {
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

  it('has at least 30 templates, all MCQ, and at least six MCQ templates at each difficulty', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.every((t) => t.kind === 'mcq')).toBe(true);
    for (const d of ['easy', 'medium', 'complex'] as Difficulty[]) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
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
      expect(q.errors.filter((x) => x.key === true), q.id).toHaveLength(1);
      expect(q.errors.map((x) => x.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }
  });

  it('every hand-written question is markable with its own answer', () => {
    for (const q of mcqs) {
      const result = mark(q, { kind: 'mcq', option: q.answer });
      expect(result, q.id).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      for (const x of q.errors) {
        const wrong = mark(q, { kind: 'mcq', option: x.value });
        expect(wrong.correct, `${q.id}: ${x.mistake}`).toBe(false);
        expect(wrong.feedback?.mistake, q.id).toBe(x.mistake);
      }
    }
  });

  it('hand-written answers are right when worked from their own figures', () => {
    const answer = (n: number) => {
      const q = pack.handwritten[n - 1] as McqQuestion;
      return q.options.find((o) => o.id === q.answer)?.text;
    };
    expect(answer(1)).toBe(r4(10 * 0.2 ** 2 * 0.8 ** 3));
    expect(answer(2)).toBe(String(50 * 0.4));
    expect(answer(3)).toBe('Mean 6, variance 8');
    expect(answer(4)).toBe(r4((e(1.5) * 1.5 ** 2) / 2));
    expect(answer(5)).toBe(r4(e(1.2 ** 2)));
    expect(answer(6)).toBe(r4(e(2)));
    expect(answer(7)).toBe(`${60 - 5} and ${60 + 5}`);
    expect(answer(8)).toBe(r4(0.5 - area(1.4)));
    expect(answer(9)).toBe((55 + 1.28 * 8).toFixed(2));
    expect(answer(10)).toBe(String(Math.round(1000 * (area(1.5) + area(2)))));
    // Every table printed in a hand-written question or lesson check carries the right values.
    for (const q of mcqs) {
      for (const t of q.prompt.tables ?? []) {
        for (const [x, v] of t.rows) {
          if (t.head[0] === 'z') expect(Number(v), `${q.id} z ${x}`).toBe(area(Number(x)));
          if (t.head[0] === 'm') expect(Number(v), `${q.id} m ${x}`).toBe(e(Number(x)));
        }
      }
    }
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
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|the book\b|\bpage \d|\bp\. \d|edition/i);
    }
  });
});
