import { describe, expect, it } from 'vitest';
import { examWeight } from '@/content/examWeight';
import { SYLLABUS } from '@/content/syllabus';

describe('examWeight', () => {
  it('examWeight parses ranges, shared ranges and up-to', () => {
    expect(examWeight('A06')).toBe(10); // "8–12 marks"
    expect(examWeight('Q06')).toBe(6); // "5–7 questions"
    expect(examWeight('L02')).toBeCloseTo(32 / 9, 10); // "28–36 marks, shared by 9 topics"
    expect(examWeight('A12')).toBe(5); // "5 marks"
    expect(examWeight('X99')).toBe(0);
  });

  it('reads "Up to n" as half of n', () => {
    const upTo = SYLLABUS.find((t) => t.weight.startsWith('Up to '));
    expect(upTo, 'the syllabus has an "Up to" topic').toBeDefined();
    expect(examWeight((upTo as { id: string }).id)).toBe(Number((upTo as { weight: string }).weight.split(' ')[2]) / 2);
  });

  it('gives every topic of the syllabus a weight above zero', () => {
    for (const t of SYLLABUS) expect(examWeight(t.id), `${t.id}: ${t.weight}`).toBeGreaterThan(0);
  });
});
