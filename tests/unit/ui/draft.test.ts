import { describe, expect, it } from 'vitest';
import type { FormatQuestion, LongQuestion, McqQuestion, NumericQuestion, QuestionBase, SetQuestion } from '@/content/types';
import { mark } from '@/play/marking';
import {
  emptyDraft,
  entryLineIssue,
  entryTotals,
  groupIndian,
  numericPreview,
  partConventions,
  toResponse,
  unansweredParts,
  type Draft,
} from '@/ui/question/draft';
import { boldRuns } from '@/ui/question/inline';

describe('partConventions', () => {
  const numeric = (conventions: string[]) => ({ ...base('n', 'numeric'), conventions }) as NumericQuestion;
  const set = (conventions: string[], items: NumericQuestion[]) => ({ ...base('s', 'set'), conventions, items }) as SetQuestion;

  it('keeps what only the part states, so parts on different bases each show their own', () => {
    const fifo = numeric(['Whole rupees.', 'Cost is FIFO.']);
    const average = numeric(['Whole rupees.', 'Cost is weighted average.']);
    const question = set(['Whole rupees.'], [fifo, average]);
    expect(partConventions(question, fifo)).toEqual(['Cost is FIFO.']);
    expect(partConventions(question, average)).toEqual(['Cost is weighted average.']);
  });

  it('adds nothing when the set already shows them all', () => {
    const item = numeric(['Whole rupees.']);
    expect(partConventions(set(['Whole rupees.'], [item]), item)).toEqual([]);
  });
});

function base(id: string, kind: QuestionBase['kind']): QuestionBase {
  return {
    id,
    templateId: 't',
    topicId: 'A09',
    conceptId: 'c',
    kind,
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'prompt' },
    conventions: [],
    hints: [],
    working: [],
    explanation: 'because',
  };
}

const numeric: NumericQuestion = { ...base('n', 'numeric'), kind: 'numeric', unit: 'rupees', answer: 120000, tolerance: 0, display: '₹ 1,20,000', errors: [] };
const ratio: NumericQuestion = { ...numeric, unit: 'ratio', answer: 1.5, display: '3 : 2' };
const mcq: McqQuestion = {
  ...base('m', 'mcq'),
  kind: 'mcq',
  options: [
    { id: 'a', text: 'A' },
    { id: 'b', text: 'B' },
    { id: 'c', text: 'C' },
    { id: 'd', text: 'D' },
  ],
  answer: 'b',
  errors: [],
};
const format: FormatQuestion = {
  ...base('f', 'format'),
  kind: 'format',
  marks: 4,
  title: 'Machinery A/c',
  columns: ['Dr ₹', 'Cr ₹'],
  labels: ['To Balance b/d', 'To Bank A/c', 'By Depreciation A/c', 'By Balance c/d'],
  answer: [
    { label: 'To Balance b/d', cells: [50000, null], given: true },
    { label: 'To Bank A/c', cells: [20000, null] },
    { label: 'By Depreciation A/c', cells: [null, 7000] },
    { label: 'By Balance c/d', cells: [null, 63000] },
  ],
  alternatives: {},
  errors: [],
};
const long: LongQuestion = {
  ...base('l', 'long'),
  kind: 'long',
  marks: 3,
  steps: [
    { text: 's1', marks: 1 },
    { text: 's2', marks: 2 },
  ],
};
const set: SetQuestion = { ...base('s', 'set'), kind: 'set', marks: 2, items: [numeric, mcq] };

describe('numeric drafts', () => {
  it('previews rupees in Indian grouping', () => {
    expect(numericPreview(numeric, '120000')).toBe('₹ 1,20,000');
    expect(numericPreview(numeric, 'Rs. 1,20,000.50')).toBe('₹ 1,20,000.5');
    expect(numericPreview({ unit: 'percent' }, '12.5')).toBe('12.5%');
    expect(numericPreview({ unit: 'years' }, '1')).toBe('1 year');
    expect(numericPreview(ratio, '3 : 2')).toBe('3 : 2');
    expect(numericPreview(numeric, 'abc')).toBeNull();
  });

  it('rejects unreadable input before submit', () => {
    expect(toResponse(numeric, { kind: 'numeric', text: '' })).toEqual({ status: 'incomplete' });
    expect(toResponse(numeric, { kind: 'numeric', text: '12a' }).status).toBe('invalid');
    expect(toResponse(ratio, { kind: 'numeric', text: '1.5' }).status).toBe('invalid');
    expect(toResponse(numeric, { kind: 'numeric', text: ' 1,20,000 ' })).toEqual({
      status: 'ready',
      response: { kind: 'numeric', text: '1,20,000' },
    });
  });

  it('groups large and negative numbers', () => {
    expect(groupIndian(12345678)).toBe('1,23,45,678');
    expect(groupIndian(-4500)).toBe('-4,500');
    expect(groupIndian(999)).toBe('999');
  });
});

describe('entry drafts', () => {
  it('ignores blank lines and totals each side', () => {
    const lines = [
      { key: 0, account: 'Depreciation A/c', side: 'dr' as const, amount: '7,000' },
      { key: 1, account: 'Machinery A/c', side: 'cr' as const, amount: '7000' },
      { key: 2, account: '', side: 'dr' as const, amount: '' },
    ];
    expect(entryTotals(lines)).toEqual({ dr: 7000, cr: 7000 });
    expect(toResponse({ ...base('e', 'entry'), kind: 'entry', accounts: [], answer: [], narration: '', errors: [] }, { kind: 'entry', lines, nextKey: 3 })).toEqual({
      status: 'ready',
      response: {
        kind: 'entry',
        lines: [
          { account: 'Depreciation A/c', side: 'dr', amount: 7000 },
          { account: 'Machinery A/c', side: 'cr', amount: 7000 },
        ],
      },
    });
  });

  it('names what a half-filled line is missing', () => {
    expect(entryLineIssue({ key: 0, account: 'Bank A/c', side: 'dr', amount: '' })).toBe('Enter an amount.');
    expect(entryLineIssue({ key: 0, account: '', side: 'dr', amount: '50' })).toBe('Choose an account.');
    expect(entryLineIssue({ key: 0, account: 'Bank A/c', side: 'dr', amount: '0' })).toBe('Enter an amount above zero.');
  });
});

describe('format drafts', () => {
  it('starts with given rows printed and the other rows blank', () => {
    const d = emptyDraft(format);
    expect(d).toMatchObject({
      kind: 'format',
      rows: [
        { label: 'To Balance b/d', cells: ['50000', ''], given: true },
        { label: '', cells: ['', ''], given: false },
        { label: '', cells: ['', ''], given: false },
        { label: '', cells: ['', ''], given: false },
      ],
    });
  });

  it('submits the given row as printed so marking can match it, and earns part credit', () => {
    const d = emptyDraft(format) as Extract<Draft, { kind: 'format' }>;
    const rows = d.rows.map((r, i) => (i === 1 ? { ...r, label: 'To Bank A/c', cells: ['20,000', ''] } : r));
    const check = toResponse(format, { ...d, rows });
    expect(check.status).toBe('ready');
    if (check.status !== 'ready') return;
    expect(check.response).toEqual({
      kind: 'format',
      rows: [
        { label: 'To Balance b/d', cells: [50000, null] },
        { label: 'To Bank A/c', cells: [20000, null] },
      ],
    });
    const result = mark(format, check.response);
    expect(result.score).toBeGreaterThan(0);
    expect(result.score).toBeLessThan(4);
  });

  it('is incomplete until a row is filled, and invalid with a bad cell or a missing label', () => {
    const d = emptyDraft(format) as Extract<Draft, { kind: 'format' }>;
    expect(toResponse(format, d)).toEqual({ status: 'incomplete' });
    const bad = d.rows.map((r, i) => (i === 1 ? { ...r, label: 'To Bank A/c', cells: ['2o000', ''] } : r));
    expect(toResponse(format, { ...d, rows: bad }).status).toBe('invalid');
    const unlabelled = d.rows.map((r, i) => (i === 1 ? { ...r, cells: ['20000', ''] } : r));
    expect(toResponse(format, { ...d, rows: unlabelled }).status).toBe('invalid');
  });
});

describe('long and set drafts', () => {
  it('long is ready only after the model answer is shown', () => {
    expect(toResponse(long, { kind: 'long', revealed: false, ticked: [] })).toEqual({ status: 'incomplete' });
    expect(toResponse(long, { kind: 'long', revealed: true, ticked: [1, 0] })).toEqual({
      status: 'ready',
      response: { kind: 'long', tickedSteps: [0, 1] },
    });
  });

  it('a set submits unanswered parts as skipped', () => {
    const d: Draft = { kind: 'set', items: [{ kind: 'numeric', text: '120000' }, { kind: 'mcq', option: null }] };
    expect(toResponse(set, d)).toEqual({
      status: 'ready',
      response: { kind: 'set', items: [{ kind: 'numeric', text: '120000' }, { kind: 'skip' }] },
    });
    expect(unansweredParts(set, d)).toEqual(['b']);
  });

  it('a set with an unreadable part names the part', () => {
    const d: Draft = { kind: 'set', items: [{ kind: 'numeric', text: 'x' }, { kind: 'mcq', option: 'a' }] };
    const check = toResponse(set, d);
    expect(check.status).toBe('invalid');
    if (check.status === 'invalid') expect(check.message).toMatch(/^Part \(a\)/);
  });
});

describe('boldRuns', () => {
  it('marks **bold** runs and leaves everything else as text', () => {
    expect(boldRuns('Find **book value** now')).toEqual([
      { text: 'Find ', bold: false },
      { text: 'book value', bold: true },
      { text: ' now', bold: false },
    ]);
    expect(boldRuns('<b>2 ** 3</b>')).toEqual([{ text: '<b>2 ** 3</b>', bold: false }]);
  });
});
