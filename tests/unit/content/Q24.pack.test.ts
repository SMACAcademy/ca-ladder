import { describe, expect, it } from 'vitest';
import { BLUEPRINT } from '@/content/blueprint';
import { pack } from '@/content/Q/Q24.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { Difficulty, McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/Q/Q24';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

const LADDER: [string, string, number, number][] = [
  ['Q24.L01', 'lesson', 0, 1],
  ['Q24.L02', 'cards', 0, 1],
  ['Q24.L03', 'recognition', 10, 0.8],
  ['Q24.L04', 'practice', 10, 0.7],
  ['Q24.L05', 'guided', 8, 0.7],
  ['Q24.L06', 'medium', 10, 0.7],
  ['Q24.L07', 'medium', 10, 0.7],
  ['Q24.L08', 'complex', 8, 0.7],
  ['Q24.L09', 'mixed', 12, 0.7],
  ['Q24.L10', 'challenge', 20, 0.6],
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

const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;
const round = (x: number, dp: number) => (Math.round(x * 10 ** dp + 1e-9) / 10 ** dp).toFixed(dp);
const minus = (s: string) => s.replace('-', '−');

describe('Q24 topic pack', () => {
  it('Q24 pack validates and matches the syllabus and the blueprint', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({ id: 'Q24', courseId: 'Q', unitId: 'Q-U17', order: 24 });
    const entry = SYLLABUS.find((t) => t.id === 'Q24');
    expect(entry).toMatchObject({ courseId: 'Q', unitId: pack.topic.unitId, unitTitle: pack.topic.unitTitle, title: pack.topic.title });
    const chapters = BLUEPRINT.Q.filter((c) => c.topicIds.includes('Q24'));
    expect(chapters.map((c) => c.id)).toEqual(['C5']);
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

  it('lesson opens with the tea-stall story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(5);
    expect(types.filter((t) => t === 'why').length).toBeGreaterThanOrEqual(1);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'diagram'] as const) expect(types).toContain(t);
    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') {
      expect(first.md).toMatch(/scatter diagram/);
      expect(first.md).not.toMatch(/÷|×|=|\^|√/);
    }
    const diagram = pack.lesson.find((b) => b.type === 'diagram');
    if (diagram?.type !== 'diagram') throw new Error('no diagram');
    expect(diagram.svg.startsWith('<svg')).toBe(true);
    expect(diagram.svg).toContain('currentColor');
    expect(diagram.svg).not.toMatch(/href|<script|<image/);
    expect(Number(/viewBox="0 0 (\d+) \d+"/.exec(diagram.svg)?.[1])).toBeLessThanOrEqual(340);
    for (const m of diagram.svg.matchAll(/font-size="(\d+)"/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(12);
    expect(diagram.alt.length).toBeGreaterThan(40);
  });

  it('the lesson table agrees with the tea-stall figures', () => {
    const xs = [14, 18, 22, 26, 30];
    const ys = [70, 64, 58, 50, 48];
    const mx = xs.reduce((a, b) => a + b, 0) / 5;
    const my = ys.reduce((a, b) => a + b, 0) / 5;
    expect([mx, my]).toEqual([22, 58]);
    const dx = xs.map((x) => x - mx);
    const dy = ys.map((y) => y - my);
    const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    const total = table.table.rows.at(-1) ?? [];
    const n = (s: string | undefined) => Number((s ?? '').replace('−', '-'));
    expect(n(total[4])).toBe(sum(dx.map((d) => d * d)));
    expect(n(total[5])).toBe(sum(dy.map((d) => d * d)));
    expect(n(total[6])).toBe(sum(dx.map((d, i) => d * (dy[i] as number))));
    const r = sum(dx.map((d, i) => d * (dy[i] as number))) / Math.sqrt(sum(dx.map((d) => d * d)) * sum(dy.map((d) => d * d)));
    const why = pack.lesson.find((b) => b.type === 'why');
    expect(why?.type === 'why' ? why.md : '').toContain(minus(r.toFixed(2)));
  });

  it('the worked tie example gives 0.686', () => {
    // Ranks 1, 2.5, 2.5, 4, 5, 6 against 2, 1, 4, 5, 3, 6; correction 0.5.
    const rx = [1, 2.5, 2.5, 4, 5, 6];
    const ry = [2, 1, 4, 5, 3, 6];
    const d2 = rx.reduce((a, r, i) => a + (r - (ry[i] as number)) ** 2, 0);
    expect(d2).toBe(10.5);
    expect(round(1 - (6 * (d2 + 0.5)) / 210, 3)).toBe('0.686');
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(14);
    for (const c of pack.cards) {
      expect(c.example, c.id).toMatch(/\d/);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(c.back, c.id).not.toMatch(/as above|previous card/i);
    }
  });

  it('has 10 hand-written four-option questions across the three difficulties', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 10 }, (_, i) => `hw:Q24:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('Q24');
    }
    for (const d of ['easy', 'medium', 'complex'] as Difficulty[]) expect(pack.handwritten.some((q) => q.difficulty === d), d).toBe(true);
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'challenge')?.timerSeconds).toBe(60);
  });

  it('Q24 pack references existing templates', () => {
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

  it('has at least 30 templates, all MCQ, and at least six at each difficulty', () => {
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

  it('hand-written answers are right when worked from their own figures', () => {
    const a = (n: number) => answerOf(pack.handwritten[n - 1] as McqQuestion);
    expect(a(1)).toBe('−1');
    expect(a(2)).toBe(minus(round(-12 / (4 * 5), 2)));
    expect(a(3)).toBe('−0.45');
    expect(a(4)).toBe('1.2');
    expect(a(5)).toBe(round(1 - (6 * 14) / (7 * 48), 3));
    // Ranks 1, 2.5, 2.5, 4, 5 against 2, 1, 3, 4, 5; Σd² = 3.5, correction 0.5.
    expect(a(6)).toBe(round(1 - (6 * (3.5 + 0.5)) / 120, 3));
    expect(a(7)).toBe(round(Math.sqrt((2 * 8 - 11) / 11), 2));
    expect(a(8)).toBe(round((16 / (0.8 * Math.sqrt(25))) ** 2, 2));
    expect(a(9)).toBe(round((25 + 16 - 9) / (2 * 5 * 4), 2));
    expect(a(10)).toBe(minus((-Math.sqrt(0.81)).toFixed(2)));
    expect(answerOf(checks[0] as McqQuestion)).toBe(round(1 - (6 * 8) / 120, 3));
    expect(answerOf(checks[1] as McqQuestion)).toBe(`${Math.round(0.8 * 0.8 * 100)}%`);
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
