/**
 * E07 cost arithmetic. A short-run schedule is held as the total fixed cost and the marginal cost of
 * each unit; every other cost is read from those two, so the printed tables always agree. The
 * `from...` readers take the figures back from a printed total cost column, which is the second route
 * that `verify` uses.
 */
import type { Rng } from '../rng';

export interface Schedule {
  tfc: number;
  /** Marginal cost of unit 1, unit 2 and so on. */
  mc: number[];
}

/** Total variable cost at output q (0 at q = 0). */
export const tvcAt = (s: Schedule, q: number) => s.mc.slice(0, q).reduce((a, b) => a + b, 0);
export const tcAt = (s: Schedule, q: number) => s.tfc + tvcAt(s, q);
export const atcAt = (s: Schedule, q: number) => tcAt(s, q) / q;
export const avcAt = (s: Schedule, q: number) => tvcAt(s, q) / q;
export const afcAt = (s: Schedule, q: number) => s.tfc / q;

/** Total cost at outputs 0, 1, 2, ... */
export const totalCosts = (s: Schedule) => Array.from({ length: s.mc.length + 1 }, (_, q) => tcAt(s, q));

/** A marginal cost series that falls to its lowest unit, then rises, always in whole rupees. */
export function vShapedMc(rng: Rng, units: number, lowest: number): number[] {
  const unit = rng.pick([5, 10]);
  const out = new Array<number>(units).fill(0);
  const low = unit * rng.int(4, 10);
  out[lowest - 1] = low;
  for (let i = lowest - 2; i >= 0; i--) out[i] = (out[i + 1] ?? 0) + unit * rng.int(1, 3);
  for (let i = lowest; i < units; i++) out[i] = (out[i - 1] ?? 0) + unit * rng.int(1, 4) + (i - lowest) * unit;
  return out;
}

/** Marginal costs from a printed total cost column that starts at output 0. */
export const mcFromTotals = (tc: number[]) => tc.slice(1).map((v, i) => v - (tc[i] ?? 0));

/** The output in `from..to` at which `f` is lowest, or null when the lowest value is tied. */
export function lowestAt(from: number, to: number, f: (q: number) => number): number | null {
  let best = from;
  let tied = false;
  for (let q = from + 1; q <= to; q++) {
    if (Math.abs(f(q) - f(best)) < 1e-9) tied = true;
    else if (f(q) < f(best)) {
      best = q;
      tied = false;
    }
  }
  return tied ? null : best;
}

// ---------------------------------------------------------------- long-run plant tables

export interface PlantTable {
  outputs: number[];
  /** One row per output: the average cost on plants A, B and C. */
  rows: [number, number, number][];
  /** The row index at which each plant's own average cost is lowest. */
  lows: [number, number, number];
  /** The plant (0 to 2 for A to C) that holds the lowest cost of all, at its own lowest row. */
  winner: number;
}

/**
 * Three U-shaped plant curves over seven outputs, with plant A the smallest and plant C the largest.
 * Any of the three can hold the lowest cost of all, and the row of that lowest cost moves between the
 * second and the sixth, so the optimum cannot be read off from its place in the table. A plant costs
 * more the further it is from the best plant, which keeps the envelope U-shaped.
 */
export function plantTable(rng: Rng): PlantTable {
  const step = rng.pick([100, 200, 250, 500]);
  const base = rng.step(40, 90, 5);
  const bend = rng.pick([2, 3, 4]);
  const lift = rng.pick([8, 10, 12, 14]);
  const lows = rng.pick<[number, number, number]>([
    [1, 3, 5],
    [0, 2, 4],
  ]);
  // With the plants' lowest rows at 0, 2 and 4, plant A cannot win: the curve would have no falling part.
  const winner = rng.int(lows[0] === 0 ? 1 : 0, 2);
  const outputs = Array.from({ length: 7 }, (_, i) => step * (i + 1));
  const rows = outputs.map((_, i) => lows.map((m, p) => base + lift * Math.abs(p - winner) + bend * (i - m) ** 2) as [number, number, number]);
  return { outputs, rows, lows, winner };
}

/** The long-run average cost at each output: the lowest plant cost in that row. */
export const envelope = (t: PlantTable) => t.rows.map((r) => Math.min(...r));

/** True when no row ties for its lowest cost, so each output has one cheapest plant. */
export const noTies = (t: PlantTable) => t.rows.every((r) => r.filter((v) => v === Math.min(...r)).length === 1);
