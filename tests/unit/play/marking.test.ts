import { describe, expect, it } from 'vitest';
import type {
  EntryQuestion,
  FormatQuestion,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  Question,
  QuestionBase,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { mark } from '@/play/marking';

function base(kind: Question['kind'], marks = 2): QuestionBase {
  return {
    id: 'q1',
    templateId: 't1',
    topicId: 'topic',
    conceptId: 'concept',
    kind,
    difficulty: 'easy',
    marks,
    prompt: { text: 'prompt' },
    conventions: [],
    hints: [],
    working: [],
    explanation: 'because',
  };
}

const mcq: McqQuestion = {
  ...base('mcq'),
  kind: 'mcq',
  options: [
    { id: 'a', text: 'A' },
    { id: 'b', text: 'B' },
    { id: 'c', text: 'C' },
    { id: 'd', text: 'D' },
  ],
  answer: 'b',
  errors: [{ value: 'c', mistake: 'Used the wrong base', why: 'The base is the original cost.' }],
};

const tf: TfQuestion = {
  ...base('tf'),
  kind: 'tf',
  answer: true,
  reason: 'reason',
  errors: [{ value: false, mistake: 'Thought it was false', why: 'It holds in general.' }],
};

function numeric(over: Partial<NumericQuestion> = {}): NumericQuestion {
  return {
    ...base('numeric', 3),
    kind: 'numeric',
    unit: 'rupees',
    answer: 12000,
    tolerance: 0.5,
    display: '₹12,000',
    errors: [{ value: 13200, mistake: 'Added interest twice', why: 'Interest accrues once.' }],
    ...over,
  };
}

const entry: EntryQuestion = {
  ...base('entry', 4),
  kind: 'entry',
  accounts: ['Cash', 'Capital'],
  answer: [
    { account: 'Cash', side: 'dr', amount: 5000 },
    { account: 'Capital', side: 'cr', amount: 5000 },
  ],
  narration: 'n',
  errors: [
    {
      value: [
        { account: 'Cash', side: 'cr', amount: 5000 },
        { account: 'Capital', side: 'dr', amount: 5000 },
      ],
      mistake: 'Sides reversed',
      why: 'Cash coming in is debited.',
    },
  ],
};

const format: FormatQuestion = {
  ...base('format', 6),
  kind: 'format',
  title: 'Statement',
  columns: ['Amount'],
  labels: ['Sales', 'Purchases', 'Gross profit'],
  answer: [
    { label: 'Opening balance', cells: [100], given: true },
    { label: 'Sales', cells: [500] },
    { label: 'Purchases', cells: [300] },
    { label: 'Gross profit', cells: [200], subtotal: true },
  ],
  alternatives: { Sales: ['Revenue', 'Turnover'] },
  errors: [],
};

const long: LongQuestion = {
  ...base('long', 10),
  kind: 'long',
  steps: [
    { text: 's0', marks: 2 },
    { text: 's1', marks: 3 },
    { text: 's2', marks: 3 },
    { text: 's3', marks: 2 },
  ],
};

describe('mark mcq', () => {
  it('marks mcq with feedback for named mistake', () => {
    const wrong = mark(mcq, { kind: 'mcq', option: 'c' });
    expect(wrong).toEqual({
      correct: false,
      score: 0,
      maxScore: 2,
      feedback: { mistake: 'Used the wrong base', why: 'The base is the original cost.' },
    });
    expect(mark(mcq, { kind: 'mcq', option: 'b' })).toEqual({ correct: true, score: 2, maxScore: 2 });
  });

  it('gives no feedback for an unnamed wrong option', () => {
    const r = mark(mcq, { kind: 'mcq', option: 'a' });
    expect(r.correct).toBe(false);
    expect(r.feedback).toBeUndefined();
  });
});

describe('mark tf', () => {
  it('marks true/false with feedback', () => {
    expect(mark(tf, { kind: 'tf', value: true })).toEqual({ correct: true, score: 2, maxScore: 2 });
    const wrong = mark(tf, { kind: 'tf', value: false });
    expect(wrong.correct).toBe(false);
    expect(wrong.feedback?.mistake).toBe('Thought it was false');
  });
});

describe('mark numeric', () => {
  it('marks numeric within tolerance', () => {
    const q = numeric();
    expect(mark(q, { kind: 'numeric', text: '₹ 12,000' })).toEqual({ correct: true, score: 3, maxScore: 3 });
    expect(mark(q, { kind: 'numeric', text: '12000.4' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '12000.6' }).correct).toBe(false);
  });

  it('accepts answers exactly on the tolerance boundary despite float error', () => {
    const q = numeric({ unit: 'plain', answer: 0.03, tolerance: 0.01, errors: [] });
    expect(Math.abs(0.04 - 0.03)).toBeGreaterThan(0.01); // raw float comparison would reject
    expect(mark(q, { kind: 'numeric', text: '0.04' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '0.02' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '0.0401' }).correct).toBe(false);
  });

  it('applies the boundary guard to error feedback matching', () => {
    const q = numeric({
      unit: 'plain',
      answer: 1,
      tolerance: 0.01,
      errors: [{ value: 0.03, mistake: 'Boundary slip', why: 'Check the decimal.' }],
    });
    expect(mark(q, { kind: 'numeric', text: '0.04' }).feedback?.mistake).toBe('Boundary slip');
    expect(mark(q, { kind: 'numeric', text: '0.0401' }).feedback).toBeUndefined();
  });

  it('matches feedback to a named error value', () => {
    const r = mark(numeric(), { kind: 'numeric', text: '13,200' });
    expect(r.correct).toBe(false);
    expect(r.feedback).toEqual({ mistake: 'Added interest twice', why: 'Interest accrues once.' });
  });

  it('is not correct and has no feedback for unparseable text', () => {
    const r = mark(numeric(), { kind: 'numeric', text: 'twelve thousand' });
    expect(r).toEqual({ correct: false, score: 0, maxScore: 3 });
  });

  it('handles percent and negative answers', () => {
    const q = numeric({ unit: 'percent', answer: -12.5, tolerance: 0.01, errors: [] });
    expect(mark(q, { kind: 'numeric', text: '(12.5)%' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '−12.5' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '12.5' }).correct).toBe(false);
  });

  it('compares ratio unit by value of a/b', () => {
    const q = numeric({
      unit: 'ratio',
      answer: 1.5,
      tolerance: 1e-9,
      errors: [{ value: 2 / 3, mistake: 'Ratio inverted', why: 'Order of the terms matters.' }],
    });
    expect(mark(q, { kind: 'numeric', text: '3:2' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '6 : 4' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '9/6' }).correct).toBe(true);
    const inverted = mark(q, { kind: 'numeric', text: '2:3' });
    expect(inverted.correct).toBe(false);
    expect(inverted.feedback?.mistake).toBe('Ratio inverted');
    expect(mark(q, { kind: 'numeric', text: '1.5' }).correct).toBe(false);
  });

  it('accepts a ratio exactly on the tolerance boundary', () => {
    const q = numeric({ unit: 'ratio', answer: 1.5, tolerance: 0.1, errors: [] });
    expect(Math.abs(8 / 5 - 1.5)).toBeGreaterThan(0.1); // raw float comparison would reject
    expect(mark(q, { kind: 'numeric', text: '8:5' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '1.4:1' }).correct).toBe(true);
    expect(mark(q, { kind: 'numeric', text: '81:50' }).correct).toBe(false);
  });
});

describe('mark entry', () => {
  it('marks entry ignoring line order and account label case', () => {
    const r = mark(entry, {
      kind: 'entry',
      lines: [
        { account: ' capital ', side: 'cr', amount: 5000 },
        { account: 'CASH', side: 'dr', amount: 5000 },
      ],
    });
    expect(r).toEqual({ correct: true, score: 4, maxScore: 4 });
  });

  it('rejects wrong amount, side, missing or extra lines', () => {
    const cash = { account: 'Cash', side: 'dr' as const, amount: 5000 };
    const capital = { account: 'Capital', side: 'cr' as const, amount: 5000 };
    expect(mark(entry, { kind: 'entry', lines: [cash, { ...capital, amount: 4999 }] }).correct).toBe(false);
    expect(mark(entry, { kind: 'entry', lines: [cash, { ...capital, side: 'dr' }] }).correct).toBe(false);
    expect(mark(entry, { kind: 'entry', lines: [cash] }).correct).toBe(false);
    expect(mark(entry, { kind: 'entry', lines: [cash, capital, capital] }).correct).toBe(false);
    expect(mark(entry, { kind: 'entry', lines: [] }).correct).toBe(false);
  });

  it('matches feedback for a named wrong entry, order-insensitive', () => {
    const r = mark(entry, {
      kind: 'entry',
      lines: [
        { account: 'Capital', side: 'dr', amount: 5000 },
        { account: 'cash', side: 'cr', amount: 5000 },
      ],
    });
    expect(r.correct).toBe(false);
    expect(r.feedback?.mistake).toBe('Sides reversed');
  });
});

describe('mark format', () => {
  it('marks format with part credit and alternatives', () => {
    const r = mark(format, {
      kind: 'format',
      rows: [
        { label: 'revenue', cells: [500] },
        { label: 'Purchases', cells: [299] },
        { label: 'Gross profit', cells: [200] },
      ],
    });
    expect(r.correct).toBe(false);
    expect(r.maxScore).toBe(6);
    expect(r.score).toBe(4);
    expect(r.cells).toEqual([[true], [true], [false], [true]]);
  });

  it('accepts rows in any order and full marks is correct', () => {
    const r = mark(format, {
      kind: 'format',
      rows: [
        { label: ' GROSS PROFIT ', cells: [200] },
        { label: 'Purchases', cells: [300] },
        { label: 'Turnover', cells: [500] },
      ],
    });
    expect(r).toMatchObject({ correct: true, score: 6, maxScore: 6 });
  });

  it('does not score given cells', () => {
    const empty = mark(format, { kind: 'format', rows: [] });
    expect(empty.score).toBe(0);
    expect(empty.cells?.[0]).toEqual([true]);

    const onlyGiven = mark(format, { kind: 'format', rows: [{ label: 'Opening balance', cells: [100] }] });
    expect(onlyGiven.score).toBe(0);
    // a wrong value on a given row does not cost marks
    const wrongGiven = mark(format, {
      kind: 'format',
      rows: [
        { label: 'Opening balance', cells: [999] },
        { label: 'Sales', cells: [500] },
        { label: 'Purchases', cells: [300] },
        { label: 'Gross profit', cells: [200] },
      ],
    });
    expect(wrongGiven).toMatchObject({ correct: true, score: 6 });
  });

  it('matches each answer row at most once and picks the better duplicate', () => {
    const r = mark(format, {
      kind: 'format',
      rows: [
        { label: 'Sales', cells: [1] },
        { label: 'Sales', cells: [500] },
        { label: 'Purchases', cells: [300] },
        { label: 'Gross profit', cells: [200] },
      ],
    });
    expect(r).toMatchObject({ correct: true, score: 6 });
  });

  describe('repeated labels (ledger accounts over several years)', () => {
    const dr = (label: string, n: number) => ({ label, cells: [n, null] });
    const cr = (label: string, n: number) => ({ label, cells: [null, n] });
    const ledger: FormatQuestion = {
      ...format,
      marks: 10,
      columns: ['Dr ₹', 'Cr ₹'],
      labels: ['To Bank A/c', 'To Balance b/d', 'By Depreciation A/c', 'By Balance c/d', 'To Depreciation A/c'],
      answer: [
        dr('To Bank A/c', 100000),
        cr('By Depreciation A/c', 10000),
        cr('By Balance c/d', 90000),
        dr('To Balance b/d', 90000),
        cr('By Depreciation A/c', 9000),
        cr('By Balance c/d', 81000),
        dr('To Balance b/d', 81000),
        cr('By Depreciation A/c', 8100),
        cr('By Balance c/d', 72900),
        dr('To Balance b/d', 72900),
      ],
      alternatives: { 'By Depreciation A/c': ['By Depreciation'] },
    };
    const inOrder = () => ledger.answer.map((r) => ({ label: r.label, cells: [...r.cells] }));

    it('scores a three-year account entered in order at full marks', () => {
      expect(mark(ledger, { kind: 'format', rows: inOrder() })).toMatchObject({ correct: true, score: 10, maxScore: 10 });
    });

    it('loses exactly the swapped cells when two years of depreciation are swapped', () => {
      const rows = inOrder();
      rows[1] = cr('By Depreciation A/c', 9000);
      rows[4] = cr('By Depreciation A/c', 10000);
      const r = mark(ledger, { kind: 'format', rows });
      expect(r.score).toBe(8);
      expect(r.correct).toBe(false);
      const wrong = (r.cells ?? []).flatMap((row, i) => (row.every(Boolean) ? [] : [i]));
      expect(wrong).toEqual([1, 4]);
    });

    it('orders by the canonical label when an alternative label is used', () => {
      const rows = inOrder();
      rows[4] = cr('By Depreciation', 9000);
      expect(mark(ledger, { kind: 'format', rows })).toMatchObject({ correct: true, score: 10 });
      rows[1] = cr('by depreciation', 9000);
      rows[4] = cr('By Depreciation A/c', 10000);
      expect(mark(ledger, { kind: 'format', rows }).score).toBe(8);
    });

    it('matches a pre-filled given row whether or not the response repeats it', () => {
      const q: FormatQuestion = {
        ...ledger,
        marks: 4,
        answer: [
          { ...dr('To Balance b/d', 50000), given: true },
          cr('By Depreciation A/c', 5000),
          cr('By Balance c/d', 45000),
          { label: 'Total', cells: [50000, 50000], subtotal: true },
          dr('To Balance b/d', 45000),
        ],
        labels: [...ledger.labels, 'Total'],
      };
      const all = q.answer.map((r) => ({ label: r.label, cells: [...r.cells] }));
      expect(mark(q, { kind: 'format', rows: all })).toMatchObject({ correct: true, score: 4 });
      expect(mark(q, { kind: 'format', rows: all.slice(1) })).toMatchObject({ correct: true, score: 4 });
    });
  });

  it('treats null answer cells as unscored and rounds to two decimals', () => {
    const q: FormatQuestion = {
      ...format,
      marks: 1,
      columns: ['A', 'B'],
      answer: [
        { label: 'X', cells: [1, null] },
        { label: 'Y', cells: [2, 3] },
        { label: 'Z', cells: [4, 5] },
      ],
      alternatives: {},
    };
    const r = mark(q, {
      kind: 'format',
      rows: [
        { label: 'X', cells: [1, null] },
        { label: 'Y', cells: [2, 0] },
      ],
    });
    // scored cells: X1, Y2, Y3, Z4, Z5 = 5; matched X1, Y2 = 2
    expect(r.score).toBe(0.4);
    expect(r.cells).toEqual([
      [true, true],
      [true, false],
      [false, false],
    ]);
  });
});

describe('mark set', () => {
  const set: SetQuestion = {
    ...base('set', 5),
    kind: 'set',
    items: [mcq, tf, numeric()],
  };

  it('set sums item scores', () => {
    const r = mark(set, {
      kind: 'set',
      items: [
        { kind: 'mcq', option: 'b' },
        { kind: 'tf', value: false },
        { kind: 'numeric', text: '12000' },
      ],
    });
    expect(r).toEqual({ correct: false, score: 5, maxScore: 7 });
  });

  it('is correct only when every item is correct', () => {
    const r = mark(set, {
      kind: 'set',
      items: [
        { kind: 'mcq', option: 'b' },
        { kind: 'tf', value: true },
        { kind: 'numeric', text: '12000' },
      ],
    });
    expect(r).toEqual({ correct: true, score: 7, maxScore: 7 });
  });

  it('scores missing items zero', () => {
    const r = mark(set, { kind: 'set', items: [{ kind: 'mcq', option: 'b' }] });
    expect(r).toEqual({ correct: false, score: 2, maxScore: 7 });
  });

  it('timeout and skip items inside a set score zero', () => {
    const r = mark(set, {
      kind: 'set',
      items: [{ kind: 'skip' }, { kind: 'timeout' }, { kind: 'numeric', text: '12000' }],
    });
    expect(r).toEqual({ correct: false, score: 3, maxScore: 7 });
  });
});

describe('mark long', () => {
  it('long self mark sums ticked steps', () => {
    expect(mark(long, { kind: 'long', tickedSteps: [0, 1] })).toEqual({ correct: false, score: 5, maxScore: 10 });
  });

  it('is correct at 60 percent or more', () => {
    expect(mark(long, { kind: 'long', tickedSteps: [0, 1, 3] })).toEqual({ correct: true, score: 7, maxScore: 10 });
    expect(mark(long, { kind: 'long', tickedSteps: [1, 2] }).correct).toBe(true); // 6 of 10
    expect(mark(long, { kind: 'long', tickedSteps: [0, 1, 2, 3] })).toMatchObject({ correct: true, score: 10 });
  });

  it('ignores duplicate and out-of-range ticks', () => {
    expect(mark(long, { kind: 'long', tickedSteps: [0, 0, 9, -1, 1.5] })).toMatchObject({
      score: 2,
      correct: false,
    });
    expect(mark(long, { kind: 'long', tickedSteps: [] })).toEqual({ correct: false, score: 0, maxScore: 10 });
  });
});

describe('timeout and skip', () => {
  const set: SetQuestion = { ...base('set', 5), kind: 'set', items: [mcq, tf] };
  const questions: Question[] = [mcq, tf, numeric(), entry, format, long, set];

  it('timeout scores zero and is not correct', () => {
    for (const q of questions) {
      const r = mark(q, { kind: 'timeout' });
      expect(r.correct).toBe(false);
      expect(r.score).toBe(0);
      expect(r.maxScore).toBeGreaterThan(0);
      expect(r.feedback).toBeUndefined();
    }
  });

  it('skip scores zero, is not correct and has no feedback', () => {
    expect(mark(mcq, { kind: 'skip' })).toEqual({ correct: false, score: 0, maxScore: 2 });
    expect(mark(long, { kind: 'skip' })).toEqual({ correct: false, score: 0, maxScore: 10 });
    expect(mark(set, { kind: 'skip' })).toEqual({ correct: false, score: 0, maxScore: 4 });
  });

  it('a response of the wrong kind scores zero', () => {
    expect(mark(mcq, { kind: 'tf', value: true })).toEqual({ correct: false, score: 0, maxScore: 2 });
  });
});
