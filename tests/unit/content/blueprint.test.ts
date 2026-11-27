import { describe, expect, it } from 'vitest';
import { BLUEPRINT, largestRemainder } from '@/content/blueprint';
import { SYLLABUS } from '@/content/syllabus';

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

describe('BLUEPRINT', () => {
  it('Paper 3 has 100 questions, 40, 20 and 40 by part', () => {
    const q = BLUEPRINT.Q;
    expect(sum(q.map((c) => c.questions))).toBe(100);
    const part = (p: 'A' | 'B' | 'C') => sum(q.filter((c) => c.part === p).map((c) => c.questions));
    expect([part('A'), part('B'), part('C')]).toEqual([40, 20, 40]);
    expect(q.map((c) => c.questions)).toEqual([6, 2, 2, 14, 4, 4, 4, 4, 5, 4, 6, 5, 9, 10, 7, 4, 5, 5]);
  });

  it('Paper 4 has 100 questions, as the pinned table', () => {
    const e = BLUEPRINT.E;
    expect(e.map((c) => c.questions)).toEqual([5, 18, 9, 11, 5, 11, 14, 11, 12, 4]);
    expect(sum(e.map((c) => c.questions))).toBe(100);
    expect(e.every((c) => c.part === undefined)).toBe(true);
  });

  it('Paper 4 counts are the midpoints of the content plan ranges, rounded to 100 by largest remainder', () => {
    const ranges: [number, number][] = [[4, 6], [15, 20], [8, 10], [9, 13], [4, 5], [9, 12], [12, 16], [9, 12], [10, 13], [3, 6]];
    const midpoints = ranges.map(([lo, hi]) => (lo + hi) / 2);
    expect(sum(midpoints)).toBe(98);
    expect(largestRemainder(midpoints, 100)).toEqual(BLUEPRINT.E.map((c) => c.questions));
  });

  it('every Q and E topic of the syllabus is in exactly one chapter of its own paper', () => {
    for (const courseId of ['Q', 'E'] as const) {
      const listed = BLUEPRINT[courseId].flatMap((c) => c.topicIds);
      const own = SYLLABUS.filter((t) => t.courseId === courseId).map((t) => t.id);
      expect([...listed].sort()).toEqual([...own].sort());
      expect(new Set(listed).size).toBe(listed.length);
    }
  });

  it('no chapter lists a topic from another paper, and each chapter keeps to one syllabus unit', () => {
    const byId = new Map(SYLLABUS.map((t) => [t.id, t]));
    for (const courseId of ['Q', 'E'] as const) {
      for (const chapter of BLUEPRINT[courseId]) {
        expect(chapter.topicIds.length, chapter.id).toBeGreaterThan(0);
        for (const id of chapter.topicIds) expect(byId.get(id)?.courseId, `${chapter.id} ${id}`).toBe(courseId);
        expect(new Set(chapter.topicIds.map((id) => byId.get(id)?.unitId)).size, chapter.id).toBe(1);
      }
    }
  });

  it('chapter ids are unique across both papers', () => {
    const ids = [...BLUEPRINT.Q, ...BLUEPRINT.E].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('largestRemainder', () => {
  it('shares a total in proportion, with whole numbers that add up to it', () => {
    expect(largestRemainder([1, 1, 1], 10)).toEqual([4, 3, 3]);
    expect(largestRemainder([30, 50, 20], 10)).toEqual([3, 5, 2]);
    expect(largestRemainder([30, 50, 20], 7)).toEqual([2, 4, 1]);
  });

  it('breaks ties by index, the earlier first', () => {
    expect(largestRemainder([30, 50, 20], 5)).toEqual([2, 2, 1]);
    expect(largestRemainder([1, 1], 1)).toEqual([1, 0]);
  });

  it('halves a paper to 50', () => {
    const half = largestRemainder(BLUEPRINT.Q.map((c) => c.questions), 50);
    expect(sum(half)).toBe(50);
    // Each chapter gets its half, rounded down or up.
    BLUEPRINT.Q.forEach((c, i) => expect(Math.abs((half[i] as number) - c.questions / 2)).toBeLessThan(1));
  });

  it('gives zeros when there is nothing to share', () => {
    expect(largestRemainder([0, 0], 5)).toEqual([0, 0]);
    expect(largestRemainder([3, 4], 0)).toEqual([0, 0]);
    expect(largestRemainder([], 5)).toEqual([]);
  });
});
