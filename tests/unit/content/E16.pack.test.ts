import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E16.pack';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E16';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];

const LADDER: [string, string, number, number][] = [
  ['E16.L01', 'lesson', 0, 1],
  ['E16.L02', 'cards', 0, 1],
  ['E16.L03', 'recognition', 10, 0.8],
  ['E16.L04', 'practice', 10, 0.7],
  ['E16.L05', 'guided', 8, 0.7],
  ['E16.L06', 'medium', 10, 0.7],
  ['E16.L07', 'medium', 10, 0.7],
  ['E16.L08', 'complex', 8, 0.7],
  ['E16.L09', 'mixed', 12, 0.7],
  ['E16.L10', 'challenge', 20, 0.6],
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
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
/** First number in a string, commas removed. */
const num = (s: string) => Number(/\d[\d,]*(\.\d+)?/.exec(s)?.[0].replace(/,/g, '') ?? NaN);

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

describe('E16 topic pack', () => {
  it('E16 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E16');
    expect(pack.topic).toMatchObject({ id: 'E16', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 16 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
      for (const l of c.links) expect(CONCEPT_IDS, `${c.id} links ${l}`).toContain(l);
    }
    expect(pack.cards).toHaveLength(20);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(8);
  });

  it('meets the Paper 4 template rules', () => {
    expect(templates.length).toBeGreaterThanOrEqual(25);
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('lesson opens with the story budget and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(5);
    expect(types.filter((t) => t === 'why')).toHaveLength(2);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'diagram'] as const) expect(types).toContain(t);

    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') {
      expect(first.md).toContain('₹ 1,50,000 crore');
      expect(first.md).toContain('₹ 80,000 crore');
      expect(first.md).not.toMatch(/÷|×|=/);
    }

    const diagram = pack.lesson.find((b) => b.type === 'diagram');
    if (diagram?.type !== 'diagram') throw new Error('no diagram');
    expect(diagram.svg.startsWith('<svg')).toBe(true);
    expect(diagram.svg).toContain('currentColor');
    expect(diagram.svg).not.toMatch(/href|<script|<image|#[0-9a-f]{3,6}\b|rgb\(/i);
    const width = Number(/viewBox="0 0 (\d+) \d+"/.exec(diagram.svg)?.[1]);
    expect(width).toBeLessThanOrEqual(340);
    const sizes = [...diagram.svg.matchAll(/font-size="(\d+)"/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(0);
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(12);
    expect(diagram.alt.length).toBeGreaterThan(40);
  });

  it('the worked example computes the four deficits of the story budget', () => {
    const steps = pack.lesson.find((b) => b.type === 'steps');
    if (steps?.type !== 'steps') throw new Error('no steps');
    const md = steps.steps.map((s) => s.md).join(' ');
    const rd = 180000 - 150000;
    const fd = 180000 + 60000 - 150000 - 4000 - 6000;
    expect(rd).toBe(30000);
    expect(rd - 10000).toBe(20000);
    expect(fd).toBe(80000);
    expect(fd - 40000).toBe(40000);
    for (const s of ['₹ 30,000 crore', '₹ 20,000 crore', '₹ 80,000 crore', '₹ 40,000 crore']) expect(md).toContain(s);
  });

  it('cards stand alone and carry an example and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(20);
    for (const c of pack.cards) {
      expect(c.example.length, c.id).toBeGreaterThan(30);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(c.back, c.id).not.toMatch(/as above|previous card/i);
    }
    // The figures in the deficit and multiplier cards add up.
    expect(240000 - 150000 - 4000 - 6000).toBe(80000);
    expect(4000 / (1 - 0.75)).toBe(16000);
    expect((4000 * 0.75) / (1 - 0.75)).toBe(12000);
  });

  it('has 11 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 11 }, (_, i) => `hw:E16:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('E16');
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
    expect(challenge?.source.kinds).toEqual(['mcq']);
    for (const l of pack.ladder) if (l.kind !== 'challenge') expect(l.timerSeconds, l.id).toBeUndefined();
  });

  it('E16 pack references existing templates', () => {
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
    const q = (n: number) => pack.handwritten[n - 1] as McqQuestion;
    const opt = (n: number, id: string) => num(optionText(q(n), id));
    const ans = (n: number) => num(answerText(q(n)));
    // 2: revenue deficit.
    expect(ans(2)).toBe(285000 - 240000);
    expect(opt(2, 'a')).toBe(285000 - 240000 - 7000);
    expect(opt(2, 'b')).toBe(285000 + 70000 - 240000);
    expect(opt(2, 'd')).toBe(285000 + 70000 - 240000 - 7000);
    // 3: primary deficit.
    expect(ans(3)).toBe(96000 - (52000 - 3000));
    expect(opt(3, 'a')).toBe(96000);
    expect(opt(3, 'b')).toBe(96000 - 52000);
    expect(opt(3, 'c')).toBe(96000 + (52000 - 3000));
    // 4: fiscal deficit.
    const fd4 = 360000 - 270000 - 5000 - 15000;
    expect(ans(4)).toBe(fd4);
    expect(opt(4, 'a')).toBe(fd4 - 50000);
    expect(opt(4, 'b')).toBe(fd4 + 5000);
    expect(opt(4, 'c')).toBe(fd4 + 5000 + 15000);
    // 5: effective revenue deficit.
    expect(ans(5)).toBe(230000 - 190000 - 12000);
    expect(opt(5, 'a')).toBe(230000 - 190000);
    expect(opt(5, 'c')).toBe(230000 - 190000 + 12000);
    expect(opt(5, 'd')).toBe(230000 - 190000 - 12000 - 6000);
    // 11: spending multiplier.
    expect(ans(11)).toBe(8000 / (1 - 0.75));
    expect(opt(11, 'a')).toBe((8000 * 0.75) / (1 - 0.75));
    expect(opt(11, 'b')).toBe(Math.round(8000 / 0.75));
    expect(opt(11, 'd')).toBe(8000 * 0.75);
    // Lesson check 1: fiscal deficit.
    const c1 = checks[0] as McqQuestion;
    expect(num(answerText(c1))).toBe(250000 - 190000 - 3000 - 7000);
    expect(num(optionText(c1, 'a'))).toBe(250000 - 190000 - 3000 - 7000 - 30000);
    expect(num(optionText(c1, 'd'))).toBe(250000 - 190000 - 7000);
  });

  it('hand-written answer letters are not bunched on one letter', () => {
    const letters = pack.handwritten.map((q) => (q as McqQuestion).answer);
    for (const l of ['a', 'b', 'c', 'd']) expect(letters.filter((x) => x === l).length, l).toBeLessThanOrEqual(4);
  });

  it('pack text follows the text rules, names no source and prints no official figure', () => {
    const strings = [...packStrings(), ...mcqs.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|\bauthor\b|\bpage \d|\bp\. \d|edition|the book/i);
      // No FRBM target or actual deficit and debt ratio.
      expect(s, s).not.toMatch(/\d(\.\d+)?\s?(%|per cent) of GDP/i);
    }
  });
});
