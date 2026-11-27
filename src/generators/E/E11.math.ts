/**
 * E11 arithmetic: picking the best row of a schedule (never on a tie, so no question has two outputs
 * or prices with the same profit), the equilibrium row of a marginal schedule, the least-cost row, and
 * the best replies of a two-by-two game.
 */

/** The index of the largest value, or null when the largest value is shared. */
export function bestAt(values: number[]): number | null {
  const top = Math.max(...values);
  const at = values.flatMap((v, i) => (Math.abs(v - top) < 1e-9 ? [i] : []));
  return at.length === 1 ? (at[0] as number) : null;
}

/** The index of the smallest value, or null when the smallest value is shared. */
export const lowestAt = (values: number[]) => bestAt(values.map((v) => -v));

/** Every row where MC equals MR and MC goes from below MR to above it. */
export function equilibriumRows(mr: number[], mc: number[]): number[] {
  return mr.flatMap((m, i) => {
    const before = i === 0 ? -1 : (mc[i - 1] as number) - (mr[i - 1] as number);
    const after = i === mr.length - 1 ? 1 : (mc[i + 1] as number) - (mr[i + 1] as number);
    return mc[i] === m && before < 0 && after > 0 ? [i] : [];
  });
}

/** Payoffs of a two-by-two game: `a[i][j]` and `b[i][j]` when the first firm plays i and the second j. */
export interface Game {
  a: [[number, number], [number, number]];
  b: [[number, number], [number, number]];
}

const at = (m: Game['a'], i: number, j: number) => (m[i] as [number, number])[j] as number;

/** The cells where neither firm gains by changing its own choice alone. */
export function nashCells(g: Game): [number, number][] {
  const cells: [number, number][] = [];
  for (const i of [0, 1]) {
    for (const j of [0, 1]) {
      if (at(g.a, i, j) >= at(g.a, 1 - i, j) && at(g.b, i, j) >= at(g.b, i, 1 - j)) cells.push([i, j]);
    }
  }
  return cells;
}

/** The first firm's strictly dominant strategy, or null. */
export function dominantA(g: Game): number | null {
  for (const i of [0, 1]) if (at(g.a, i, 0) > at(g.a, 1 - i, 0) && at(g.a, i, 1) > at(g.a, 1 - i, 1)) return i;
  return null;
}

/** The second firm's strictly dominant strategy, or null. */
export function dominantB(g: Game): number | null {
  for (const j of [0, 1]) if (at(g.b, 0, j) > at(g.b, 0, 1 - j) && at(g.b, 1, j) > at(g.b, 1, 1 - j)) return j;
  return null;
}

/** Joint profit in a cell. */
export const jointAt = (g: Game, i: number, j: number) => at(g.a, i, j) + at(g.b, i, j);
