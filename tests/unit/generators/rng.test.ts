import { describe, expect, it } from 'vitest';
import { makeRng } from '@/generators/rng';

describe('makeRng', () => {
  it('same seed gives same sequence', () => {
    const a = makeRng('x');
    const b = makeRng('x');
    const sa = Array.from({ length: 10 }, () => a.next());
    const sb = Array.from({ length: 10 }, () => b.next());
    expect(sa).toEqual(sb);
    expect(sa.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it('different seeds give different sequences', () => {
    const a = makeRng('x');
    const b = makeRng('y');
    expect(a.next()).not.toBe(b.next());
  });

  it('int is inclusive of both ends', () => {
    const rng = makeRng('int');
    const seen = new Set<number>();
    for (let i = 0; i < 10_000; i++) seen.add(rng.int(1, 3));
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });

  it('step respects step', () => {
    const rng = makeRng('step');
    for (let i = 0; i < 500; i++) {
      const v = rng.step(100, 1000, 50);
      expect(v % 50).toBe(0);
      expect(v).toBeGreaterThanOrEqual(100);
      expect(v).toBeLessThanOrEqual(1000);
    }
  });

  it('pick returns an element of the list', () => {
    const rng = makeRng('pick');
    const xs = ['p', 'q', 'r'] as const;
    for (let i = 0; i < 50; i++) expect(xs).toContain(rng.pick(xs));
  });

  it('shuffle is a permutation and leaves the input untouched', () => {
    const rng = makeRng('shuffle');
    const xs = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = rng.shuffle(xs);
    expect(xs).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...out].sort((p, q) => p - q)).toEqual(xs);
  });

  it('bool honours the probability bounds', () => {
    const rng = makeRng('bool');
    for (let i = 0; i < 100; i++) {
      expect(rng.bool(0)).toBe(false);
      expect(rng.bool(1)).toBe(true);
    }
  });
});
