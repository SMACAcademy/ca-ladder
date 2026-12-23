import { describe, expect, it } from 'vitest';
import { calc, inr } from '@/content/guide';
import { buildQuestion, type Template } from '@/generators/api';

/** A sum with one wrong option that is negative in some draws, and a count that is sometimes one. */
const template = calc({
  c: 'c1', d: 'easy',
  vars: { a: [100, 700, 900], b: [300], n: [1, 2] },
  ask: (v) => `Stock of ${inr(v.a)} is held for ${v.n} month(s), or ${v.n} months. Find the total.`,
  unit: 'rupees',
  answer: (v) => v.a + v.b,
  check: (v) => v.b + v.a,
  wrong: [
    [(v) => v.a - v.b, 'Taken away', 'Add the two.'],
    [(v) => v.a * 2 + v.b, 'Counted twice', 'Count it once.'],
    [(v) => v.a + v.b * 3, 'Tripled', 'Take it once.'],
  ],
  work: (v) => [['Total', inr(v.a + v.b)]],
  hint: 'Add the two parts.',
  why: 'Both parts count.',
  note: 'Whole rupees.',
})('B01', 'B01.q99', []) as Template;

const questions = Array.from({ length: 60 }, (_, i) => buildQuestion(template, i + 1).question);

describe('sums of the guide topics', () => {
  it('draws again rather than show an option that gives itself away', () => {
    for (const q of questions) if (q.kind === 'mcq') expect(q.options.some((o) => /-|−|₹ 0$/.test(o.text))).toBe(false);
  });

  it('writes one month and two months', () => {
    const texts = questions.map((q) => q.prompt.text);
    expect(texts.some((t) => t.includes('for 1 month, or 1 month.'))).toBe(true);
    expect(texts.some((t) => t.includes('for 2 months, or 2 months.'))).toBe(true);
    expect(texts.join()).not.toMatch(/\(s\)|\b1 months/);
  });

  it('checks each question against its own second working', () => {
    for (const q of questions) expect(template.verify(q)).toBe(true);
  });
});
