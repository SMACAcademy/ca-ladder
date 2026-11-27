import { mean } from './averages';

/**
 * The variance of a list: Σ (x − mean)² / n for a population (the default), or / (n − 1) for a
 * sample, which needs at least two values.
 */
export function variance(xs: readonly number[], population = true): number {
  const m = mean(xs);
  if (!population && xs.length < 2) throw new RangeError('A sample variance needs at least two values');
  const squares = xs.reduce((s, x) => s + (x - m) ** 2, 0);
  return squares / (population ? xs.length : xs.length - 1);
}

/** The standard deviation: the square root of `variance`. */
export function standardDeviation(xs: readonly number[], population = true): number {
  return Math.sqrt(variance(xs, population));
}

/**
 * Quartile q of a list (q = 2 is the median): the (n + 1)q/4-th item of the sorted list, read
 * linearly between the items on either side; a position before the first item or after the last
 * takes that item. The list is not changed.
 */
export function quartile(xs: readonly number[], q: 1 | 2 | 3): number {
  if (xs.length === 0) throw new RangeError('The quartile of an empty list is not defined');
  const sorted = [...xs].sort((a, b) => a - b);
  const position = Math.min(sorted.length, Math.max(1, ((sorted.length + 1) * q) / 4));
  const below = Math.floor(position);
  const low = sorted[below - 1] as number;
  const high = sorted[Math.min(below, sorted.length - 1)] as number;
  return low + (position - below) * (high - low);
}
