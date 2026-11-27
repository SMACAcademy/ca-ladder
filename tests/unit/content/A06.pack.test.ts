import { describe, expect, it } from 'vitest';
import { EXAMPLE_ENTRIES, EXAMPLE_ERRORS, EXAMPLE_RESULT, pack } from '@/content/A/A06.pack';
import { validatePack } from '@/content/schema';
import type { Question, QuestionKind, Response } from '@/content/types';
import { templates } from '@/generators/A/A06';
import { profitChange, readError, rectifyFrom } from '@/generators/A/A06.check';
import { suspenseRows } from '@/generators/A/A06.numeric';
import { sameLines } from '@/generators/A/A06.shared';
import type { Template } from '@/generators/api';
import { TEXT_RULES, checkQuestion, visibleStrings } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const CONCEPT_TITLES: [string, string][] = [
  ['c1', 'Types of errors'],
  ['c2', 'Errors and the trial balance'],
  ['c3', 'One-sided and two-sided errors'],
  ['c4', 'The Suspense Account'],
  ['c5', 'Rectifying entries before the final accounts'],
  ['c6', 'Rectification after the final accounts'],
  ['c7', 'Effect of errors on profit'],
];

const LADDER: [string, string, number, number][] = [
  ['A06.L01', 'lesson', 0, 1],
  ['A06.L02', 'cards', 0, 1],
  ['A06.L03', 'recognition', 10, 0.8],
  ['A06.L04', 'practice', 8, 0.7],
  ['A06.L05', 'guided', 6, 0.7],
  ['A06.L06', 'medium', 6, 0.7],
  ['A06.L07', 'medium', 6, 0.7],
  ['A06.L08', 'complex', 6, 0.7],
  ['A06.L09', 'mixed', 10, 0.7],
  ['A06.L10', 'challenge', 10, 0.6],
  ['A06.L11', 'long', 2, 0.6],
];

const HW_MARKS: Record<QuestionKind, [number, number]> = {
  tf: [2, 2],
  mcq: [1, 1],
  numeric: [2, 4],
  entry: [2, 2],
  format: [4, 5],
  long: [4, 5],
  set: [1, 20],
};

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

/** The response a learner gives by entering the model answer. */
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

describe('A06 topic pack', () => {
  it('A06 pack validates', () => {
    const result = validatePack(pack);
    expect(result.ok ? [] : result.errors).toEqual([]);
    expect(pack.topic).toMatchObject({
      id: 'A06',
      courseId: 'A',
      unitId: 'A-U2',
      unitTitle: 'Accounting Process',
      title: 'Rectification of errors',
      order: 6,
    });
    expect(pack.concepts.map((c) => [c.id, c.title])).toEqual(CONCEPT_TITLES);
    for (const c of pack.concepts) {
      expect(c.oneLiner).not.toContain('\n');
      expect(c.links.length).toBeGreaterThan(0);
      expect(c.links).not.toContain(c.id);
    }
    expect(pack.cards).toHaveLength(15);
    for (const [id] of CONCEPT_TITLES) expect(pack.cards.filter((c) => c.conceptId === id).length).toBeGreaterThanOrEqual(2);
    expect(new Set(pack.glossary.map((g) => g.term)).size).toBe(pack.glossary.length);
    expect(pack.glossary.length).toBeGreaterThanOrEqual(10);
  });

  it('lesson opens with the Farooq Garments story and has the required blocks', () => {
    const types = pack.lesson.map((b) => b.type);
    expect(types.filter((t) => t !== 'check' && t !== 'why')).toHaveLength(5);
    expect(types.filter((t) => t === 'why')).toHaveLength(2);
    expect(types.filter((t) => t === 'check')).toHaveLength(2);
    for (const t of ['steps', 'table', 'example'] as const) expect(types).toContain(t);
    const first = pack.lesson[0];
    expect(first?.type).toBe('text');
    if (first?.type === 'text') {
      expect(first.md).toMatch(/Farooq Garments/);
      expect(first.md).not.toMatch(/÷|×|=/);
    }
  });

  it('the worked example agrees when its errors are read back and rectified by netting', () => {
    const read = EXAMPLE_ERRORS.map(readError);
    expect(read.every((r) => r !== null)).toBe(true);
    const same = read.map((r) => (r === null ? [] : rectifyFrom(r, 'same-year')));
    same.forEach((rect, i) => expect(sameLines(rect, EXAMPLE_ENTRIES[i] ?? []), EXAMPLE_ERRORS[i]).toBe(true));
    const rows = suspenseRows(same);
    expect(rows?.[0]).toEqual({ label: 'By Difference in Trial Balance', cells: [null, EXAMPLE_RESULT.difference] });
    expect(rows?.at(-1)?.cells).toEqual([EXAMPLE_RESULT.suspenseTotal, EXAMPLE_RESULT.suspenseTotal]);
    const change = read.reduce((s, r) => s + (r === null ? NaN : profitChange(r)), 0);
    expect(change).toBe(EXAMPLE_RESULT.profitChange);
    expect(EXAMPLE_RESULT.draftProfit + change).toBe(EXAMPLE_RESULT.correctedProfit);
    const pla = read
      .flatMap((r) => (r === null ? [] : rectifyFrom(r, 'next-year')))
      .filter((x) => x.account === 'Profit and Loss Adjustment A/c')
      .reduce((s, x) => s + (x.side === 'cr' ? x.amount : -x.amount), 0);
    expect(pla).toBe(EXAMPLE_RESULT.plaCredit);
    // The figures quoted in the lesson.
    expect([EXAMPLE_RESULT.difference, EXAMPLE_RESULT.correctedProfit, EXAMPLE_RESULT.plaCredit, EXAMPLE_RESULT.suspenseTotal]).toEqual([17800, 258000, 18000, 21400]);
  });

  it('the lesson table gives six errors, each with its type, trial balance effect and entry', () => {
    const table = pack.lesson.find((b) => b.type === 'table');
    if (table?.type !== 'table') throw new Error('no table');
    expect(table.table.rows).toHaveLength(6);
    for (const row of table.table.rows) expect(row).toHaveLength(4);
  });

  it('cards each carry a worked example with figures and a usual mistake', () => {
    expect(new Set(pack.cards.map((c) => c.id)).size).toBe(15);
    for (const c of pack.cards) {
      expect(c.example).toMatch(/₹ \d/);
      expect(c.usualMistake.length).toBeGreaterThan(20);
    }
  });

  it('has 12 hand-written questions of the required kinds', () => {
    expect(pack.handwritten.map((q) => q.id)).toEqual(Array.from({ length: 12 }, (_, i) => `hw:A06:${String(i + 1).padStart(2, '0')}`));
    const kinds = pack.handwritten.map((q) => q.kind);
    const count = (k: QuestionKind) => kinds.filter((x) => x === k).length;
    expect([count('tf'), count('mcq'), count('numeric'), count('entry'), count('format'), count('long')]).toEqual([3, 3, 2, 2, 1, 1]);
  });

  it('hand-written entries and the format agree with the netting rules', () => {
    const entry9 = pack.handwritten[8];
    const entry10 = pack.handwritten[9];
    const r9 = readError('Goods bought on credit from Lotus Distributors for ₹ 11,500 were entered in the sales book.');
    const r10 = readError('The purchases book was undercast by ₹ 5,600.');
    if (entry9?.kind !== 'entry' || entry10?.kind !== 'entry' || r9 === null || r10 === null) throw new Error('missing');
    expect(sameLines(entry9.answer, rectifyFrom(r9, 'same-year'))).toBe(true);
    expect(sameLines(entry10.answer, rectifyFrom(r10, 'next-year'))).toBe(true);
    const f = pack.handwritten.find((q) => q.kind === 'format');
    if (f?.kind !== 'format') throw new Error('no format');
    const rects = (f.prompt.tables?.[0]?.rows ?? []).map((row) => {
      const r = readError(row[1] ?? '');
      if (r === null) throw new Error(row[1]);
      return rectifyFrom(r, 'same-year');
    });
    expect(suspenseRows(rects)).toEqual(f.answer);
    for (const row of f.answer) if (!row.given) expect(f.labels, row.label).toContain(row.label);
  });

  it('the hand-written corrected profit follows from its three errors', () => {
    const q = pack.handwritten[7];
    if (q?.kind !== 'numeric') throw new Error('no numeric');
    const errors = [
      'The sales book was overcast by ₹ 4,200.',
      '₹ 12,000 spent in cash on repairs to the machinery was debited to Machinery A/c.',
      'Rent of ₹ 9,000 for the house of Rajan Pillai, the proprietor, was paid from the business cash and debited to Rent A/c.',
    ];
    for (const e of errors) expect(q.prompt.text).toContain(e);
    const change = errors.reduce((s, e) => {
      const r = readError(e);
      if (r === null) throw new Error(e);
      return s + profitChange(r);
    }, 0);
    expect(q.answer).toBe(310000 + change);
  });

  it('ladder has the eleven levels with the agreed kinds, counts and pass marks', () => {
    expect(pack.ladder.map((l) => [l.id, l.kind, l.count, l.passMark])).toEqual(LADDER);
    expect(pack.ladder.find((l) => l.kind === 'guided')?.hintsOpen).toBe(true);
    expect(pack.ladder[10]?.source.templateIds).toContain('A06.set-eight-errors-suspense');
  });

  it('every templateId referenced by the ladder exists in A06 templates', () => {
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

  it('every concept is exercised by templates of more than one kind', () => {
    for (const [id] of CONCEPT_TITLES) {
      const kinds = new Set(templates.filter((t) => t.conceptId === id).map((t) => t.kind));
      expect(kinds.size, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('every hand-written question is reachable from a ladder level of a fitting difficulty', () => {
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

  it('hand-written questions pass checkQuestion text and marks rules', () => {
    for (const q of pack.handwritten) {
      expect(issuesOf(q), q.id).toEqual([]);
      expect(q.topicId).toBe('A06');
      const [lo, hi] = HW_MARKS[q.kind];
      expect(q.marks, q.id).toBeGreaterThanOrEqual(lo);
      expect(q.marks, q.id).toBeLessThanOrEqual(hi);
      if ('errors' in q) {
        expect(q.errors.length, q.id).toBeGreaterThan(0);
        expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
      }
      if (q.kind === 'tf') expect(q.prompt.text).toMatch(/true or false, and give a reason/);
    }
  });

  it('every hand-written question is markable with its own answer for full marks', () => {
    for (const q of pack.handwritten) {
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(result.maxScore);
      expect(result.maxScore, q.id).toBe(q.marks);
    }
  });

  it('every listed mistake on a hand-written question is marked wrong and explains itself', () => {
    for (const q of pack.handwritten) {
      if (q.kind === 'mcq' || q.kind === 'tf' || q.kind === 'numeric' || q.kind === 'entry') {
        for (const e of q.errors) {
          const response: Response =
            q.kind === 'mcq'
              ? { kind: 'mcq', option: e.value as typeof q.answer }
              : q.kind === 'tf'
                ? { kind: 'tf', value: e.value as boolean }
                : q.kind === 'numeric'
                  ? { kind: 'numeric', text: String(e.value) }
                  : { kind: 'entry', lines: e.value as typeof q.answer };
          const result = mark(q, response);
          expect(result.correct, `${q.id}: ${e.mistake}`).toBe(false);
          expect(result.feedback?.mistake, q.id).toBe(e.mistake);
        }
      }
      if (q.kind === 'mcq') {
        expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      }
    }
  });

  it('lesson check questions are markable', () => {
    expect(checks).toHaveLength(2);
    for (const q of checks) {
      expect(issuesOf(q), q.id).toEqual([]);
      const result = mark(q, correctResponse(q));
      expect(result.correct, q.id).toBe(true);
      expect(result.score, q.id).toBe(q.marks);
    }
  });

  it('pack text follows the text rules and names no source', () => {
    const strings = [...packStrings(), ...pack.handwritten.flatMap(visibleStrings), ...checks.flatMap(visibleStrings)];
    const terms = DENYLIST.map((t) => t.toLowerCase()).filter((t) => t !== '');
    for (const s of strings) {
      for (const rule of TEXT_RULES) expect(rule.test(s), `${rule.name}: ${s}`).toBe(false);
      // The message names no term and no text, so a failure does not print what matched.
      expect(terms.some((t) => s.toLowerCase().includes(t)), 'a pack string contains a denylisted term').toBe(false);
      expect(s, s).not.toMatch(/study material|textbook|publisher|author|\bpage \d|\bp\. \d|edition/i);
    }
  });
});
