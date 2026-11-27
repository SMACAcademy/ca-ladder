/**
 * Shared pieces for the Q16 direction templates: template metadata, the convention sentences every
 * question states, the eight compass directions and the arithmetic on them, walks (built from
 * east–north coordinates, described in words with right and left turns, and read back from the
 * printed words for `verify`), turns on the spot, place-to-place statements, and distance texts
 * (whole numbers from Pythagorean triples, or simplest root forms). Every walk is in words; no
 * question needs a diagram. The option builders come from `shared/objective`.
 */
import type { Difficulty } from '@/content/types';
import { count, type OptionFormat } from '../shared/objective';
import type { Rng } from '../rng';

export { PEOPLE, person, twoPeople } from './Q05.shared';
export {
  answerText,
  count,
  err,
  numericMcq,
  readNumber,
  textMcq,
  withRetries,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'Q16';

/** Static fields of a Q16 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const EIGHT =
  'The eight directions, going clockwise, are north, north-east, east, south-east, south, south-west, west and north-west, each 45° from the next.';
export const TURNS = 'A right turn is a quarter turn (90°) clockwise and a left turn is a quarter turn (90°) anticlockwise.';
export const ABOUT = 'An about-turn is a half turn (180°).';
export const ANGLE_TURNS = 'A turn of a stated angle to the right is clockwise, and to the left is anticlockwise.';
export const BETWEEN =
  'A place that is both north and east of another is north-east of it, whatever the angle; south-east, south-west and north-west are read the same way.';
export const STRAIGHT = 'Each stretch is walked in a straight line on level ground.';
export const SHORTEST = 'The distance between two places means the straight-line (shortest) distance.';
export const FACING_LAST = 'At the end of a walk a person faces the direction of the last stretch walked.';
export const SUN =
  'The sun rises in the east and sets in the west, so a shadow falls towards the west in the morning and towards the east in the evening.';
export const SURD = 'A distance that is not a whole number is given in its simplest root form, such as 2√13 km.';

// ---------------------------------------------------------------- the eight directions

/** Index 0 to 7, clockwise from north: one step is 45°. */
export const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] as const;

/** A direction name in a regular expression; the two-word names come first so they win. */
export const DIR_RE = '(north-east|north-west|south-east|south-west|north|south|east|west)';

export const mod8 = (n: number) => ((n % 8) + 8) % 8;
export const dirText = (d: number): string => DIRS[mod8(d)] as string;
/** 'North-east' for an option. */
export const Dir = (d: number): string => {
  const t = dirText(d);
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Index of a direction name (any case), or -1. */
export function dirIndex(name: string | undefined): number {
  return DIRS.indexOf((name ?? '').toLowerCase() as (typeof DIRS)[number]);
}

/** One step east (x) and north (y) for each of the eight directions. */
export const VEC: readonly [number, number][] = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
];

/** The direction of a point (dx east, dy north) from the origin, by the signs alone; null for the origin itself. */
export function directionOf(dx: number, dy: number): number | null {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (sx === 0 && sy === 0) return null;
  return VEC.findIndex(([x, y]) => x === sx && y === sy);
}

export const opposite = (d: number) => mod8(d + 4);
/** East and west swapped: north-east becomes north-west. */
export const mirrorEW = (d: number) => mod8(-d);
/** North and south swapped: north-east becomes south-east. */
export const mirrorNS = (d: number) => mod8(4 - d);

// ---------------------------------------------------------------- turns on the spot

/** A turn on the spot, in steps of 45° (clockwise positive), with its words. */
export interface Rot {
  eighths: number;
  text: string;
}

export const RIGHT: Rot = { eighths: 2, text: 'turns right' };
export const LEFT: Rot = { eighths: -2, text: 'turns left' };
export const ABOUT_TURN: Rot = { eighths: 4, text: 'makes an about-turn' };
/** 'turns 135° clockwise' */
export const angleRot = (deg: 45 | 90 | 135 | 180, clockwise: boolean): Rot => ({
  eighths: ((clockwise ? 1 : -1) * deg) / 45,
  text: `turns ${deg}° ${clockwise ? 'clockwise' : 'anticlockwise'}`,
});
/** 'turns 45° to the right' (a walk that turns through a stated angle). */
export const sideRot = (deg: 45 | 90 | 135, right: boolean): Rot => ({
  eighths: ((right ? 1 : -1) * deg) / 45,
  text: deg === 90 ? `turns ${right ? 'right' : 'left'}` : `turns ${deg}° to the ${right ? 'right' : 'left'}`,
});

/**
 * Every turn in a text, in order, as signed steps of 45°: 'turns right', 'turns left',
 * 'makes an about-turn', 'turns 135° clockwise', 'turns 45° to the left'.
 */
export function rotsIn(text: string): number[] {
  const out: number[] = [];
  const re = /turns (\d+)° (clockwise|anticlockwise)|turns (\d+)° to the (right|left)|turns (right|left)|makes an about-turn/g;
  for (const m of text.matchAll(re)) {
    if (m[1] !== undefined) out.push(((m[2] === 'clockwise' ? 1 : -1) * Number(m[1])) / 45);
    else if (m[3] !== undefined) out.push(((m[4] === 'right' ? 1 : -1) * Number(m[3])) / 45);
    else if (m[5] !== undefined) out.push(m[5] === 'right' ? 2 : -2);
    else out.push(4);
  }
  return out;
}

/** The direction named right after the first 'facing ' in a text, or -1. */
export function facingIn(text: string): number {
  const m = new RegExp(`facing ${DIR_RE}`).exec(text);
  return dirIndex(m?.[1]);
}

// ---------------------------------------------------------------- walks

export type Unit = 'm' | 'km';
export type Side = 'right' | 'left';

/** A walk: the first stretch goes `start` (a cardinal direction); each later stretch follows a right or left turn. */
export interface Walk {
  start: number;
  dists: number[];
  /** turns[i] is made before stretch i + 1. */
  turns: Side[];
}

/**
 * The walk whose stretches are the given east–north steps. Each step lies along one axis and
 * consecutive steps lie along different axes, so every change of direction is a right or left turn.
 */
export function walkFromSteps(steps: readonly [number, number][]): Walk {
  const dirs = steps.map(([x, y]) => {
    if ((x === 0) === (y === 0)) throw new Error('a step must lie along one axis');
    return directionOf(x, y) as number;
  });
  const turns = dirs.slice(1).map((d, i): Side => {
    const diff = mod8(d - (dirs[i] as number));
    if (diff === 2) return 'right';
    if (diff === 6) return 'left';
    throw new Error('consecutive steps must be at right angles');
  });
  return { start: dirs[0] as number, dists: steps.map(([x, y]) => Math.abs(x) + Math.abs(y)), turns };
}

export interface Trace {
  x: number;
  y: number;
  /** The direction of the last stretch. */
  facing: number;
  /** Distance walked in all. */
  total: number;
  /** The east–north step of each stretch. */
  steps: [number, number][];
}

/** Follow a walk turn by turn. `flipped(i)` reads turn i the wrong way round (right for left), for slips. */
export function trace(w: Walk, flipped: (i: number) => boolean = () => false): Trace {
  let facing = w.start;
  let x = 0;
  let y = 0;
  const steps: [number, number][] = [];
  w.dists.forEach((dist, i) => {
    if (i > 0) {
      const t = w.turns[i - 1];
      const right = (t === 'right') !== flipped(i - 1);
      facing = mod8(facing + (right ? 2 : -2));
    }
    const [vx, vy] = VEC[facing] as [number, number];
    x += vx * dist;
    y += vy * dist;
    steps.push([vx * dist, vy * dist]);
  });
  return { x, y, facing, total: w.dists.reduce((a, b) => a + b, 0), steps };
}

/** 'Meera starts from the bus stand and walks 30 m north. Meera then turns right and walks 40 m, and finally turns left and walks 20 m.' */
export function describeWalk(who: string, place: string, w: Walk, unit: Unit): string {
  const first = `${who} starts from ${place} and walks ${count(w.dists[0] as number)} ${unit} ${dirText(w.start)}.`;
  const rest = w.turns.map((t, i) => `turns ${t} and walks ${count(w.dists[i + 1] as number)} ${unit}`);
  if (rest.length === 0) return first;
  if (rest.length === 1) return `${first} ${who} then ${rest[0]}.`;
  const head = rest.slice(0, -1).join(', ');
  return `${first} ${who} then ${head}, and finally ${rest[rest.length - 1]}.`;
}

/** Every walk in a text, in order: a walk starts at 'walks 30 m north' and takes each 'turns right and walks 40 m' after it. */
export function walksIn(text: string): Walk[] {
  const out: Walk[] = [];
  const re = new RegExp(`walks (\\d[\\d,]*) (?:m|km) ${DIR_RE}(?![-\\w])|turns (right|left) and walks (\\d[\\d,]*) (?:m|km)`, 'g');
  for (const m of text.matchAll(re)) {
    if (m[1] !== undefined) {
      out.push({ start: dirIndex(m[2]), dists: [Number(m[1].replace(/,/g, ''))], turns: [] });
    } else {
      const w = out[out.length - 1];
      if (!w) return [];
      w.turns.push(m[3] as Side);
      w.dists.push(Number((m[4] ?? '').replace(/,/g, '')));
    }
  }
  return out;
}

export const PLACES = [
  'the bus stand',
  'the school gate',
  'the temple',
  'the post office',
  'the petrol pump',
  'the railway station',
  'the tea stall',
  'the village well',
  'the library',
  'the bank',
  'the market square',
  'the college canteen',
] as const;

/** Where a person stands to turn on the spot. */
export const SPOTS = [
  'in a park',
  'at a road crossing',
  'on a school playground',
  'on a terrace',
  'in a field',
  'at the centre of a hall',
  'on a cricket ground',
  'on a railway platform',
] as const;

/** One stretch length: metres in fives from 10 to 95, or whole kilometres from 2 to 15. */
export function stretch(rng: Rng, unit: Unit): number {
  return unit === 'm' ? rng.step(10, 95, 5) : rng.int(2, 15);
}

/** Steps along alternating axes, all of random length, starting on a random axis. */
export function randomSteps(rng: Rng, n: number, unit: Unit): [number, number][] {
  const startOnY = rng.bool();
  return Array.from({ length: n }, (_, i): [number, number] => {
    const v = stretch(rng, unit) * (rng.bool() ? 1 : -1);
    return (i % 2 === 0) === startOnY ? [0, v] : [v, 0];
  });
}

/**
 * n non-zero stretch lengths (signed, multiples of `step`, each at most `max` in size) adding to
 * `total`; null when the draw does not fit.
 */
export function splitAxis(rng: Rng, total: number, n: number, step: number, max: number): number[] | null {
  const out: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const v = rng.step(step, max, step) * (rng.bool() ? 1 : -1);
    out.push(v);
  }
  const last = total - out.reduce((a, b) => a + b, 0);
  if (last === 0 || Math.abs(last) > max) return null;
  out.push(last);
  return out;
}

/** Alternate the y stretches and x stretches into steps, starting on y when `startOnY`. */
export function interleave(ys: number[], xs: number[], startOnY: boolean): [number, number][] {
  const [a, b] = startOnY ? [ys, xs] : [xs, ys];
  const out: [number, number][] = [];
  for (let i = 0; i < a.length + b.length; i++) {
    const v = (i % 2 === 0 ? a : b)[Math.floor(i / 2)];
    if (v === undefined) throw new Error('stretch counts do not alternate');
    const onY = (i % 2 === 0) === startOnY;
    out.push(onY ? [0, v] : [v, 0]);
  }
  return out;
}

/** How many stretches of a walk of n stretches lie on the first axis and on the second. */
export const axisCounts = (n: number): [number, number] => [Math.ceil(n / 2), Math.floor(n / 2)];

// ---------------------------------------------------------------- distances

/** Primitive Pythagorean triples (a² + b² = c²). */
export const TRIPLES: readonly [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
  [12, 35, 37],
  [9, 40, 41],
];

/**
 * Net legs (east, north), signed, that make a whole straight-line distance: a scaled triple with
 * the hypotenuse at most 50 km, or at most 200 m in multiples of 5 m.
 */
export function tripleNet(rng: Rng, unit: Unit): { dx: number; dy: number; r: number } {
  const fits = TRIPLES.flatMap(([a, b, c]) => {
    const ks = unit === 'km' ? [1, 2, 3, 4, 5].filter((k) => c * k <= 50) : [5, 10, 15, 20, 25, 30, 40].filter((k) => c * k <= 200);
    return ks.map((k) => [a * k, b * k, c * k] as [number, number, number]);
  });
  const [a, b, c] = rng.pick(fits);
  const [p, q] = rng.bool() ? [a, b] : [b, a];
  return { dx: p * (rng.bool() ? 1 : -1), dy: q * (rng.bool() ? 1 : -1), r: c };
}

/** A whole number `n` as `a·√b` with b square-free: [a, b]. */
export function surd(n: number): [number, number] {
  let a = 1;
  let b = n;
  for (let f = 2; f * f <= b; f++) {
    while (b % (f * f) === 0) {
      b /= f * f;
      a *= f;
    }
  }
  return [a, b];
}

/** √(n) in its simplest form with the unit: '5 km', '√41 km', '2√13 km'. */
export function surdText(n: number, unit: Unit): string {
  const [a, b] = surd(n);
  if (b === 1) return `${count(a)} ${unit}`;
  return a === 1 ? `√${b} ${unit}` : `${a}√${b} ${unit}`;
}

/** '25 m' */
export const lengthText = (n: number, unit: Unit) => `${count(n)} ${unit}`;
/** '25 m north-east' */
export const placeText = (n: number, unit: Unit, d: number) => `${count(n)} ${unit} ${dirText(d)}`;

/** Whole distances shown as '25 m'. */
export function lengthFormat(unit: Unit): OptionFormat {
  return {
    dp: 0,
    text: (n) => lengthText(n, unit),
    roundingNote: `Distances in the options are rounded to the nearest whole ${unit === 'm' ? 'metre' : 'kilometre'}.`,
  };
}

/** True when the number is whole (to rounding error). */
export const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

/** The single option whose text is `expected` is the answer. */
export function answerIs(options: readonly { id: string; text: string }[], answer: string, expected: string): boolean {
  const hits = options.filter((o) => o.text === expected);
  return hits.length === 1 && hits[0]?.id === answer;
}
