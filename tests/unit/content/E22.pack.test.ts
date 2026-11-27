import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E22.pack';
import { fact, factEntry } from '@/content/facts';
import { validatePack } from '@/content/schema';
import { SYLLABUS } from '@/content/syllabus';
import type { McqQuestion, Question } from '@/content/types';
import { templates } from '@/generators/E/E22';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const LINE = fact('fdiListedStakeMinPct', '2026-10-30');
const LINE_FROM = '17 October 2019';

const CONCEPT_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];

const LADDER: [string, string, number, number][] = [
  ['E22.L01', 'lesson', 0, 1],
  ['E22.L02', 'cards', 0, 1],
  ['E22.L03', 'recognition', 10, 0.8],
  ['E22.L04', 'practice', 10, 0.7],
  ['E22.L05', 'guided', 8, 0.7],
  ['E22.L06', 'medium', 10, 0.7],
  ['E22.L07', 'medium', 10, 0.7],
  ['E22.L08', 'complex', 8, 0.7],
  ['E22.L09', 'mixed', 12, 0.7],
  ['E22.L10', 'challenge', 20, 0.6],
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

describe('E22 topic pack', () => {
  it('E22 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    const entry = SYLLABUS.find((t) => t.id === 'E22');
    expect(pack.topic).toMatchObject({ id: 'E22', courseId: 'E', unitId: entry?.unitId, unitTitle: entry?.unitTitle, title: entry?.title, order: 22 });
    expect(pack.concepts.map((c) => c.id)).toEqual(CONCEPT_IDS);
    for (const c of pack.concepts) {
      expect(c.title.length, c.id).toBeLessThanOrEqual(45);
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
      for (const l of c.links) expect(CONCEPT_IDS, `${c.id} links ${l}`).toContain(l);
    }
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    for (const id of CONCEPT_IDS) expect(pack.cards.some((c) => c.conceptId === id), id).toBe(true);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
  });

  it('meets the Paper 4 template rules', () => {
    const mcq = templates.filter((t) => t.kind === 'mcq');
    expect(mcq.length).toBeGreaterThanOrEqual(18);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(mcq.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    expect(mcq.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('the lesson opens with the story, covers every heading and closes the story', () => {
    const first = pack.lesson[0];
    if (first?.type !== 'text') throw new Error('no opening text');
    expect(first.md).toContain('Sangli');
    const all = pack.lesson.flatMap((b) => (b.type === 'text' || b.type === 'why' ? [b.md] : [])).join(' ');
    for (const s of ['Foreign aid', 'Borrowings', 'non-resident Indians', 'three components', 'Horizontal', 'Vertical', 'Conglomerate', 'Two-way', 'getting behind the tariff wall', 'Market-seeking', 'Efficiency-seeking', 'Business facilitation', 'What discourages FDI', 'Greenfield', 'Brownfield', 'crowding out', 'dual economy', 'off-shoring'.replace('off', 'Off'), 'safeguards', 'automatic route', 'government route', 'non-debt', 'Overseas direct investment', 'Nandini can now sort']) {
      expect(all, s).toContain(s);
    }
  });

  it('the worked figures of the lesson agree', () => {
    expect((600000 / 9600000) * 100).toBe(6.25);
    expect((1000000 / 10000000) * 100).toBe(LINE);
    const all = pack.lesson.flatMap((b) => (b.type === 'steps' ? b.steps.map((x) => x.md) : [])).join(' ');
    expect(all).toContain('6.25%');
    expect(all).toContain('10.00%');
  });

  it('cards stand alone and carry an example and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    for (const c of pack.cards) {
      expect(c.example.length, c.id).toBeGreaterThan(30);
      expect(c.usualMistake.length, c.id).toBeGreaterThan(20);
      expect(c.back, c.id).not.toMatch(/as above|previous card/i);
    }
  });

  it('has 12 hand-written four-option questions', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 12 }, (_, i) => `hw:E22:${String(i + 1).padStart(2, '0')}`));
    for (const q of pack.handwritten) {
      expect(q.kind, q.id).toBe('mcq');
      expect(q.marks, q.id).toBe(1);
      expect(q.topicId, q.id).toBe('E22');
    }
  });

  it('the dated line comes from the facts module and is printed with its date', () => {
    expect(factEntry('fdiListedStakeMinPct', '2026-10-30').from).toBe('2019-10-17');
    const text = packStrings().join(' ');
    expect(text).toContain(`${LINE}% or more of the post-issue paid-up equity capital`);
    expect(text).toContain(LINE_FROM);
  });

  it('ladder has the ten levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder.find((l) => l.kind === 'challenge')?.timerSeconds).toBe(45);
  });

  it('E22 pack references existing templates', () => {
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

  it('every concept is practised by at least two templates, and by an MCQ', () => {
    for (const id of CONCEPT_IDS) {
      expect(templates.filter((t) => t.conceptId === id).length, id).toBeGreaterThanOrEqual(2);
      expect(templates.some((t) => t.conceptId === id && t.kind === 'mcq'), id).toBe(true);
    }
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

  it('hand-written answers recompute from their own figures', () => {
    const text = (n: number) => {
      const q = pack.handwritten[n - 1] as McqQuestion;
      return q.options.find((o) => o.id === q.answer)?.text;
    };
    expect((300000 / 4000000) * 100).toBe(7.5);
    expect(text(4)).toBe('7.50%: foreign portfolio investment');
    expect(text(11)).toBe(`Net inflow of ₹ ${500 - 180 - 120} crore`);
  });

  it('hand-written answer letters are not bunched on one letter', () => {
    const letters = pack.handwritten.map((q) => (q as McqQuestion).answer);
    for (const l of ['a', 'b', 'c', 'd']) expect(letters.filter((x) => x === l).length, l).toBeLessThanOrEqual(4);
  });

  it('pack text follows the text rules, names no source and prints no date but the fact’s', () => {
    const strings = [...packStrings(), ...mcqs.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|\bauthor\b|\bpage \d|\bp\. \d|edition|the book/i);
      expect(s.replaceAll(LINE_FROM, ''), s).not.toMatch(/\b(19|20)\d{2}\b/);
      expect(s, s).not.toMatch(/US\$|\bbillion\b|\bsectoral cap\b|\d+% FDI/i);
    }
  });
});
