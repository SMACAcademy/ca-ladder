import { mean } from './averages';
import { variance } from './dispersion';

/** Covariance of paired lists in the population form: Σ(x − x̄)(y − ȳ) ÷ n. */
export function covariance(xs: readonly number[], ys: readonly number[]): number {
  const mx = mean(xs);
  const my = mean(ys);
  return xs.reduce((s, x, i) => s + (x - mx) * ((ys[i] as number) - my), 0) / xs.length;
}

/** The two regression coefficients (byx of y on x, bxy of x on y) and r of paired lists. */
export function coefficients(xs: readonly number[], ys: readonly number[]): { byx: number; bxy: number; r: number } {
  const c = covariance(xs, ys);
  const vx = variance(xs);
  const vy = variance(ys);
  return { byx: c / vx, bxy: c / vy, r: c / Math.sqrt(vx * vy) };
}
