import { describe, expect, it } from 'vitest';
import { stintMadeAt } from '@/ui/mock/stint';

describe('stintMadeAt', () => {
  const deadline = 10_000;

  it('is the time now while the deadline has not passed', () => {
    expect(stintMadeAt(4_000, 9_000, deadline)).toBe(9_000);
    expect(stintMadeAt(4_000, deadline, deadline)).toBe(deadline);
  });

  it('is the deadline for a stint begun before it and ended after it (time up), so its time is kept', () => {
    expect(stintMadeAt(9_500, 10_800, deadline)).toBe(deadline);
  });

  it('is the time now for a stint begun after the deadline, so that time is never kept', () => {
    expect(stintMadeAt(10_200, 12_000, deadline)).toBe(12_000);
  });
});
