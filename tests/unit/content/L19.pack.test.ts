import { describe, expect, it } from 'vitest';
import { pack } from '@/content/L/L19.pack';
import { validatePack } from '@/content/schema';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/L/L19';
import { classOf, CLASS_HEAD } from '@/generators/L/L19.classes';
import { relationOf, type Holdings } from '@/generators/L/L19.groups';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();
const ACT = 'Answer under the Companies Act, 2013.';

const CONCEPT_TITLES: [string, string][] = [
  ['c1', 'Features of a company'],
  ['c2', 'Lifting the corporate veil'],
  ['c3', 'Private, public, One Person and small companies'],
  ['c4', 'Holding, subsidiary and associate companies'],
  ['c5', 'Other classes of companies'],
  ['c6', 'Share capital'],
  ['c7', 'Memorandum and the doctrine of ultra vires'],
  ['c8', 'Articles, constructive notice and indoor management'],
];

const LADDER: [string, string, number, number][] = [
  ['L19.L01', 'lesson', 0, 1],
  ['L19.L02', 'cards', 0, 1],
  ['L19.L03', 'recognition', 10, 0.8],
  ['L19.L04', 'practice', 8, 0.7],
  ['L19.L05', 'guided', 6, 0.7],
  ['L19.L06', 'medium', 6, 0.7],
  ['L19.L07', 'medium', 6, 0.7],
  ['L19.L08', 'complex', 3, 0.7],
  ['L19.L09', 'mixed', 10, 0.7],
  ['L19.L10', 'challenge', 10, 0.6],
  ['L19.L11', 'long', 3, 0.6],
];

/** A stand-in template so `checkQuestion` can run its shape and text rules on a hand-written question. */
function stubTemplate(q: Question): Template {
  return { id: q.templateId, topicId: q.topicId, conceptId: q.conceptId, kind: q.kind, difficulty: q.difficulty, version: 1, marks: q.marks, generate: () => null, verify: () => true };
}

function issuesOf(q: Question) {
  return checkQuestion(stubTemplate(q), q, 1, { seeds: 1, maxRejectRate: 1, denylist: DENYLIST }).filter((i) => i.rule !== 'stable-id');
}

function correctResponse(q: Question): Response {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: q.answer };
    case 'tf':
      return { kind: 'tf', value: q.answer };
    case 'numeric':
      return { kind: 'numeric', text: String(q.answer) };
    case 'entry':
      return { kind: 'entry', lines: q.answer };
    case 'format':
      return { kind: 'format', rows: q.answer.map((r) => ({ label: r.label, cells: r.cells })) };
    case 'set':
      return { kind: 'set', items: q.items.map(correctResponse) };
    case 'long':
      return { kind: 'long', tickedSteps: q.steps.map((_, i) => i) };
  }
}

const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));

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
        out.push(b.title, b.md, ...(b.table ? [...b.table.head, ...b.table.rows.flat()] : []));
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

const hwById = (n: number) => pack.handwritten.find((q) => q.id === `hw:L19:${String(n).padStart(2, '0')}`);

describe('L19 topic pack', () => {
  it('L19 pack validates and matches the syllabus', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({ id: 'L19', courseId: 'L', unitId: 'L-U6', unitTitle: 'The Companies Act, 2013', title: 'Companies Act, 2013', order: 19, theory: true });
    expect(pack.concepts.map((c) => [c.id, c.title])).toEqual(CONCEPT_TITLES);
    for (const c of pack.concepts) {
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards.length).toBeGreaterThanOrEqual(15);
    for (const [id] of CONCEPT_TITLES) expect(pack.cards.filter((c) => c.conceptId === id).length, id).toBeGreaterThanOrEqual(2);
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(pack.cards.length);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('lesson has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why').length).toBeLessThanOrEqual(6);
    expect(types.filter((t) => t === 'why')).toHaveLength(2);
    expect(checks).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
  });

  it('the lesson example agrees with the subsidiary rules', () => {
    const ex = pack.lesson.find((b) => b.type === 'example');
    if (ex?.type !== 'example' || ex.table === undefined) throw new Error('no example');
    const h: Holdings = new Map(ex.table.rows.map((r) => [`${r[0]}>${r[1]}`, Number((r[2] ?? '').replace('%', ''))]));
    expect(relationOf('Shivalik Motors Limited', 'Chilika Fisheries Private Limited', 'Tapti Garments Private Limited', h)).toBe('sub');
    h.delete('Tapti Garments Private Limited>Chilika Fisheries Private Limited');
    expect(relationOf('Shivalik Motors Limited', 'Chilika Fisheries Private Limited', 'Tapti Garments Private Limited', h)).toBe('assoc');
    expect(ex.md).toMatch(/55%/);
  });

  it('hand-written figures agree with the rules', () => {
    // hw:L19:05 paid-up capital: 2,00,000 x 8 - 5,000 x 3
    const q5 = hwById(5);
    if (q5?.kind !== 'mcq') throw new Error('hw 5');
    expect(q5.options.find((o) => o.id === q5.answer)?.text).toBe('₹ 15,85,000');
    expect(200000 * 8 - 5000 * 3).toBe(1585000);
    // hw:L19:06 subsidiary through a subsidiary
    const q6 = hwById(6);
    if (q6?.kind !== 'mcq') throw new Error('hw 6');
    const h: Holdings = new Map([
      ['V>K', 70],
      ['V>G', 28],
      ['K>G', 24],
    ]);
    expect(relationOf('V', 'G', 'K', h)).toBe('sub');
    expect(q6.options.find((o) => o.id === q6.answer)?.text).toBe('A subsidiary of Vindhya Cement Limited');
    // lesson check 1: classification
    const c1 = checks[0];
    if (c1?.kind !== 'mcq') throw new Error('check 1');
    const row = ['Tapti Garments', 'Restrict share transfers, limit members to 200, bar public invitations', '10', '₹ 6 crore', '₹ 140 crore', 'Neither a holding nor a subsidiary company; not a Section 8 company; not governed by a special Act'];
    expect(row).toHaveLength(CLASS_HEAD.length);
    expect(c1.options.find((o) => o.id === c1.answer)?.text).toBe(classOf(row));
  });

  it('has hand-written questions of the required kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 9 }, (_, i) => `hw:L19:${String(i + 1).padStart(2, '0')}`));
    const count = (k: QuestionKind) => pack.handwritten.filter((q) => q.kind === k).length;
    expect([count('tf'), count('mcq'), count('long')]).toEqual([3, 4, 2]);
    for (const q of pack.handwritten) if (q.kind === 'long') {
      expect(q.marks).toBe(7);
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      expect(q.prompt.text).toMatch(/\(b\) What would be your answer if /);
      expect(q.explanation).toMatch(/^On the facts given: .+ On the changed facts: /);
    }
  });

  it('ladder has the eleven levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
  });

  it('every question level draws from a non-empty pool of templates that match its filters', () => {
    const ids = new Set(templates.map((t) => t.id));
    for (const level of pack.ladder.slice(2)) {
      const { templateIds, difficulty, kinds, conceptIds } = level.source;
      for (const id of templateIds ?? []) expect(ids.has(id), id).toBe(true);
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

  it('every concept is exercised by templates of more than one kind', () => {
    for (const [id] of CONCEPT_TITLES) {
      const kinds = new Set(templates.filter((t) => t.conceptId === id).map((t) => t.kind));
      expect(kinds.size, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('every hand-written question is reachable from a ladder level of a fitting kind', () => {
    for (const q of pack.handwritten) {
      const levels = pack.ladder.filter((l) => l.source.handwrittenIds?.includes(q.id));
      expect(levels.length, q.id).toBeGreaterThan(0);
      for (const l of levels) {
        if (l.source.difficulty) expect(l.source.difficulty, `${q.id} in ${l.id}`).toContain(q.difficulty);
        if (l.source.kinds) expect(l.source.kinds, `${q.id} in ${l.id}`).toContain(q.kind);
        if (l.source.conceptIds) expect(l.source.conceptIds, `${q.id} in ${l.id}`).toContain(q.conceptId);
      }
    }
  });

  it('hand-written and lesson questions pass the text and marks rules and name the Act', () => {
    for (const q of [...pack.handwritten, ...checks]) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.topicId).toBe('L19');
      expect(q.conventions[0], q.id).toBe(ACT);
      if ('errors' in q) expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      if (q.kind === 'tf') expect(q.marks).toBe(2);
    }
  });

  it('every hand-written and lesson question is markable with its own answer for full marks', () => {
    for (const q of [...pack.handwritten, ...checks]) {
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
    }
  });

  it('every listed mistake is marked wrong and explains itself', () => {
    for (const q of [...pack.handwritten, ...checks]) {
      if (q.kind === 'mcq') {
        expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).feedback?.mistake, q.id).toBe(e.mistake);
      }
      if (q.kind === 'tf') for (const e of q.errors) expect(mark(q, { kind: 'tf', value: e.value }).correct, q.id).toBe(false);
    }
  });

  it('pack text follows the text rules and names no source', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|\bauthor\b|the book|\bpage \d|edition|\bv\.\s|\bvs\.?\s/i);
    }
  });
});
