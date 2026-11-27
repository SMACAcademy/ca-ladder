import { describe, expect, it } from 'vitest';
import { rankFor } from '@/learning/ranks';

describe('rankFor', () => {
  it('rank thresholds and next rank', () => {
    expect(rankFor(0)).toEqual({ name: 'Aspirant', xp: 0, next: { name: 'Foundation learner', xp: 500 } });
    expect(rankFor(499).name).toBe('Aspirant');
    expect(rankFor(500)).toEqual({ name: 'Foundation learner', xp: 500, next: { name: 'Dedicated', xp: 1500 } });
    expect(rankFor(7000).name).toBe('Exam ready');
    expect(rankFor(12000)).toEqual({ name: 'Topper', xp: 12000, next: null });
    expect(rankFor(99999).next).toBeNull();
  });
});
