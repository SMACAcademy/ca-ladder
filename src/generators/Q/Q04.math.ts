/**
 * Q04 arithmetic and text for linear inequalities: writing limits such as 3x + 2y ≤ 12, reading them
 * back from a printed question, finding the corner points of a region by trying every pair of
 * boundary lines, and an independent check that walks every whole-number point of a region.
 * Regions are built from whole-number corners, so every corner a learner must find is exact.
 */
import type { Rng } from '../rng';

export type Op = '≤' | '<' | '≥' | '>';

/** The limit ax + by op c. */
export interface Limit {
  a: number;
  b: number;
  c: number;
  op: Op;
}

export interface Point {
  x: number;
  y: number;
}

export const ALL_OPS: readonly Op[] = ['≤', '<', '≥', '>'];

/** The sign that faces the other way, keeping strict or not: ≤ and ≥, < and >. */
export const opposite = (op: Op): Op => ({ '≤': '≥', '<': '>', '≥': '≤', '>': '<' })[op] as Op;

/** The sign that faces the same way with the end point changed: ≤ and <, ≥ and >. */
export const otherEnd = (op: Op): Op => ({ '≤': '<', '<': '≤', '≥': '>', '>': '≥' })[op] as Op;

export const isStrict = (op: Op) => op === '<' || op === '>';
export const isUpper = (op: Op) => op === '≤' || op === '<';

export function compare(left: number, op: Op, right: number): boolean {
  switch (op) {
    case '≤':
      return left <= right + 1e-9;
    case '<':
      return left < right - 1e-9;
    case '≥':
      return left >= right - 1e-9;
    case '>':
      return left > right + 1e-9;
  }
}

// ---------------------------------------------------------------- writing

/** A signed whole number with a true minus sign. */
export const sgn = (n: number) => (n < 0 ? `−${-n}` : String(n));

function hcf(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

/** n/d in lowest terms with a true minus sign: '7', '−3', '7/2'. */
export function frac(n: number, d: number): string {
  const g = hcf(n, d) || 1;
  const top = (d < 0 ? -n : n) / g;
  const bottom = Math.abs(d) / g;
  return bottom === 1 ? sgn(top) : `${sgn(top)}/${bottom}`;
}

/** '3x + 2y', 'x − y', '2x', 'y'. */
export function lhs(a: number, b: number): string {
  const term = (k: number, v: string) => `${Math.abs(k) === 1 ? '' : Math.abs(k)}${v}`;
  if (b === 0) return `${a < 0 ? '−' : ''}${term(a, 'x')}`;
  if (a === 0) return `${b < 0 ? '−' : ''}${term(b, 'y')}`;
  return `${a < 0 ? '−' : ''}${term(a, 'x')} ${b < 0 ? '−' : '+'} ${term(b, 'y')}`;
}

export const limitText = (l: Limit) => `${lhs(l.a, l.b)} ${l.op} ${sgn(l.c)}`;
export const lineText = (l: Pick<Limit, 'a' | 'b' | 'c'>) => `${lhs(l.a, l.b)} = ${sgn(l.c)}`;
export const pt = (p: Point) => `(${sgn(p.x)}, ${sgn(p.y)})`;
export const P = (x: number, y: number): Point => ({ x, y });
export const pointList = (ps: readonly Point[]) => ps.map(pt).join(', ');

/** ax + by worked out at a point. */
export const valueAt = (l: Pick<Limit, 'a' | 'b'>, p: Point) => l.a * p.x + l.b * p.y;

// ---------------------------------------------------------------- reading back

const LIMIT = /(−?\d*)x(?: ([+−]) (\d*)y)? (≤|<|≥|>|=) (−?\d+)/g;

/** Every limit or line written in a text, in order; a line comes back with op '='. */
export function limitsIn(text: string): (Omit<Limit, 'op'> & { op: Op | '=' })[] {
  const size = (s: string) => (s === '' ? 1 : Number(s));
  return [...text.matchAll(LIMIT)].map((m) => {
    const head = m[1] ?? '';
    const a = head.startsWith('−') ? -size(head.slice(1)) : size(head);
    const b = m[3] === undefined ? 0 : (m[2] === '−' ? -1 : 1) * size(m[3]);
    return { a, b, c: Number((m[5] ?? '').replace('−', '-')), op: m[4] as Op | '=' };
  });
}

/** Limits written in a text, leaving out x ≥ 0 and lines. */
export function plainLimitsIn(text: string): Limit[] {
  return limitsIn(text).filter((l): l is Limit => l.op !== '=' && !(l.b === 0 && l.c === 0));
}

/** Every point written '(3, 4)' in a text, in order. */
export const pointsIn = (text: string): Point[] =>
  [...text.matchAll(/\((−?\d+), (−?\d+)\)/g)].map((m) => P(Number((m[1] ?? '').replace('−', '-')), Number((m[2] ?? '').replace('−', '-'))));

export const samePoints = (a: readonly Point[], b: readonly Point[]) => {
  const key = (ps: readonly Point[]) => ps.map(pt).sort().join(' ');
  return key(a) === key(b);
};

// ---------------------------------------------------------------- regions

const X_AXIS: Limit = { a: 0, b: 1, c: 0, op: '≥' };
const Y_AXIS: Limit = { a: 1, b: 0, c: 0, op: '≥' };

export const inRegion = (limits: readonly Limit[], p: Point) =>
  p.x >= -1e-9 && p.y >= -1e-9 && limits.every((l) => compare(valueAt(l, p), l.op, l.c));

/** The corner points of the region of `limits` with x ≥ 0 and y ≥ 0, going round the region. */
export function cornersOf(limits: readonly Limit[]): Point[] {
  const lines = [...limits, X_AXIS, Y_AXIS];
  const found: Point[] = [];
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const p = lines[i] as Limit;
      const q = lines[j] as Limit;
      const det = p.a * q.b - q.a * p.b;
      if (det === 0) continue;
      const x = (p.c * q.b - q.c * p.b) / det;
      const y = (p.a * q.c - q.a * p.c) / det;
      const clean = P(x === 0 ? 0 : x, y === 0 ? 0 : y);
      if (!inRegion(limits, clean)) continue;
      if (!found.some((f) => Math.abs(f.x - clean.x) < 1e-9 && Math.abs(f.y - clean.y) < 1e-9)) found.push(clean);
    }
  }
  const cx = found.reduce((s, p) => s + p.x, 0) / (found.length || 1);
  const cy = found.reduce((s, p) => s + p.y, 0) / (found.length || 1);
  const ordered = [...found].sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
  const start = ordered.reduce((best, p, i) => {
    const b = ordered[best] as Point;
    return p.x + p.y < b.x + b.y || (p.x + p.y === b.x + b.y && p.x > b.x) ? i : best;
  }, 0);
  return [...ordered.slice(start), ...ordered.slice(0, start)];
}

/** The best value of px + qy among all whole-number points of a region, with every point reaching it. */
export function latticeBest(limits: readonly Limit[], p: number, q: number, want: 'max' | 'min', reach: number) {
  let best = want === 'max' ? -Infinity : Infinity;
  let at: Point[] = [];
  for (let x = 0; x <= reach; x++) {
    for (let y = 0; y <= reach; y++) {
      const here = P(x, y);
      if (!inRegion(limits, here)) continue;
      const z = p * x + q * y;
      if (z === best) at.push(here);
      else if (want === 'max' ? z > best : z < best) {
        best = z;
        at = [here];
      }
    }
  }
  return { best, at };
}

/** The limit ax + by ≤ c through two whole-number points on a falling line, in lowest terms; null when too large. */
export function lineThrough(p: Point, q: Point, maxCoef: number): Limit | null {
  const dx = Math.abs(p.x - q.x);
  const dy = Math.abs(p.y - q.y);
  const g = hcf(dx, dy);
  if (g === 0) return null;
  const a = dy / g;
  const b = dx / g;
  if (a < 1 || b < 1 || a > maxCoef || b > maxCoef) return null;
  return { a, b, c: a * p.x + b * p.y, op: '≤' };
}

const turnsLeft = (o: Point, p: Point, q: Point) => (p.x - o.x) * (q.y - p.y) - (p.y - o.y) * (q.x - p.x) > 0;

export interface Polygon {
  /** Where the outer path meets the x-axis and the y-axis. */
  X: number;
  Y: number;
  /** Corners away from the axes, going from the x-axis towards the y-axis. */
  inner: Point[];
  /** The ≤ limits, one for each side away from the axes, in the same order. */
  lines: Limit[];
}

/**
 * A region with corners (0, 0), (X, 0), the inner corners and (0, Y), all whole numbers, bounded by
 * one more line than it has inner corners. Null when the draw is not convex or a coefficient is too large.
 */
export function drawPolygon(rng: Rng, innerCount: 1 | 2, maxCoef = 9, reach = 24): Polygon | null {
  const X = rng.int(4, reach);
  const Y = rng.int(4, reach);
  const inner: Point[] = [];
  let x = X;
  let y = 0;
  for (let i = 0; i < innerCount; i++) {
    if (x < 2 || y >= Y - 1) return null;
    x = rng.int(1, x - 1);
    y = rng.int(y + 1, Y - 1);
    inner.push(P(x, y));
  }
  const path = [P(X, 0), ...inner, P(0, Y)];
  const lines: Limit[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const line = lineThrough(path[i] as Point, path[i + 1] as Point, maxCoef);
    if (line === null) return null;
    lines.push(line);
  }
  for (let i = 0; i + 2 < path.length; i++) {
    if (!turnsLeft(path[i] as Point, path[i + 1] as Point, path[i + 2] as Point)) return null;
  }
  return { X, Y, inner, lines };
}
