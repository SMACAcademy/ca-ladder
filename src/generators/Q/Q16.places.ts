/**
 * Q16 place templates (c7): a chain of statements such as 'Rampur is 6 km north of Sonpur' fixes
 * where each village lies; the question asks the direction or distance between two of them. Each
 * verify reads every statement back, places the villages on east–north coordinates and measures.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  BETWEEN,
  DIR_RE,
  Dir,
  EIGHT,
  SHORTEST,
  VEC,
  answerIs,
  count,
  dirIndex,
  dirText,
  directionOf,
  err,
  interleave,
  lengthFormat,
  lengthText,
  mcqMeta,
  mirrorEW,
  numericMcq,
  opposite,
  placeText,
  splitAxis,
  textMcq,
  tripleNet,
  whole,
  withRetries,
  type McqBody,
} from './Q16.shared';

const VILLAGES = [
  'Rampur', 'Sonpur', 'Devgaon', 'Kalyani', 'Bhimnagar', 'Chandpur', 'Lakhanpur', 'Shivpur', 'Madhopur', 'Ratanpur',
  'Ambala', 'Navgaon', 'Haripur', 'Gopalpur', 'Sitapur', 'Bilaspur',
] as const;

/** 'a is dist km dir of b': a = b + dist × VEC[dir]. */
interface Statement {
  a: string;
  b: string;
  dist: number;
  dir: number;
}

const sentence = (s: Statement) => `${s.a} is ${count(s.dist)} km ${dirText(s.dir)} of ${s.b}.`;

/**
 * A chain of villages joined by the given east–north steps: village i + 1 = village i + step i.
 * Each statement is printed one way or the other round at random, for variety.
 */
function chain(rng: Rng, steps: [number, number][]): { names: string[]; statements: Statement[] } {
  const names = rng.shuffle(VILLAGES).slice(0, steps.length + 1);
  const statements = steps.map(([x, y], i): Statement => {
    const dir = directionOf(x, y) as number;
    const dist = Math.abs(x) + Math.abs(y);
    const from = names[i] as string;
    const to = names[i + 1] as string;
    return rng.bool() ? { a: to, b: from, dist, dir } : { a: from, b: to, dist, dir: opposite(dir) };
  });
  return { names, statements };
}

/** Positions of every village named in the statements of a text, from the first one named. */
function positionsIn(text: string): Map<string, [number, number]> | null {
  const re = new RegExp(`([A-Z][a-z]+) is (\\d[\\d,]*) km ${DIR_RE} of ([A-Z][a-z]+)\\.`, 'g');
  const st = [...text.matchAll(re)].map((m) => ({ a: m[1] as string, dist: Number((m[2] ?? '').replace(/,/g, '')), dir: dirIndex(m[3]), b: m[4] as string }));
  if (st.length === 0 || st.some((s) => s.dir < 0)) return null;
  const pos = new Map<string, [number, number]>([[st[0]?.b as string, [0, 0]]]);
  for (let round = 0; round < st.length; round++) {
    for (const s of st) {
      const [vx, vy] = VEC[s.dir] as [number, number];
      const pb = pos.get(s.b);
      const pa = pos.get(s.a);
      if (pb && !pa) pos.set(s.a, [pb[0] + vx * s.dist, pb[1] + vy * s.dist]);
      if (pa && !pb) pos.set(s.b, [pa[0] - vx * s.dist, pa[1] - vy * s.dist]);
    }
  }
  return pos;
}

/** The two villages a question asks about: '… is X from Y?' or '… X and Y?'. */
function askedIn(text: string): [string, string] | null {
  const m = /is ([A-Z][a-z]+) (?:now )?from ([A-Z][a-z]+)(?:, in a straight line)?\?$/.exec(text);
  return m ? [m[1] as string, m[2] as string] : null;
}

/** East–north gap from village `from` to village `to`, read from the text. */
function gapIn(text: string): [number, number] | null {
  const pos = positionsIn(text);
  const asked = askedIn(text);
  if (!pos || !asked) return null;
  const to = pos.get(asked[0]);
  const from = pos.get(asked[1]);
  if (!to || !from) return null;
  return [to[0] - from[0], to[1] - from[1]];
}

/** Gap when one statement is read the wrong way round (its direction reversed). */
function gapWithReversed(steps: [number, number][], k: number): [number, number] {
  return steps.reduce<[number, number]>((acc, [x, y], i) => (i === k ? [acc[0] - x, acc[1] - y] : [acc[0] + x, acc[1] + y]), [0, 0]);
}

const placeHints = (to: string, from: string) => [
  'Put the first village named at the centre and place each other village from the statements, east–west and north–south.',
  `“${to} from ${from}” means standing at ${from} and looking towards ${to}.`,
];

function placeWorking(names: string[], steps: [number, number][]) {
  let x = 0;
  let y = 0;
  const lines = [`${names[0]}: start`];
  steps.forEach(([sx, sy], i) => {
    x += sx;
    y += sy;
    const ew = x === 0 ? '' : `${count(Math.abs(x))} km ${x > 0 ? 'east' : 'west'}`;
    const ns = y === 0 ? '' : `${count(Math.abs(y))} km ${y > 0 ? 'north' : 'south'}`;
    lines.push(`${names[i + 1]}: ${[ew, ns].filter((s) => s !== '').join(' and ')} of ${names[0]}`);
  });
  return { title: 'Positions', text: lines.join('; ') };
}

// ---------------------------------------------------------------- c7: two statements about one village

export const placeChainTemplate: Template<McqQuestion> = {
  ...mcqMeta('place-chain', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [P, Q, R] = rng.shuffle(VILLAGES) as [string, string, string];
    const d1 = rng.pick([0, 2, 4, 6]);
    const d2 = d1 + rng.pick([2, 6]);
    const a = rng.int(2, 15);
    const b = rng.int(2, 15);
    const p = [VEC[d1]![0] * a, VEC[d1]![1] * a];
    const r = [VEC[d2 % 8]![0] * b, VEC[d2 % 8]![1] * b];
    const dir = directionOf(p[0]! - r[0]!, p[1]! - r[1]!) as number;
    return textMcq(rng, {
      prompt: rich(`${P} is ${count(a)} km ${dirText(d1)} of ${Q}. ${R} is ${count(b)} km ${dirText(d2)} of ${Q}. In which direction is ${P} from ${R}?`),
      conventions: [EIGHT, BETWEEN],
      hints: placeHints(P, R),
      working: [
        { title: 'Positions', text: `${P} is ${count(a)} km ${dirText(d1)} of ${Q}; ${R} is ${count(b)} km ${dirText(d2)} of ${Q}.` },
        { title: 'From ' + R, text: `Going from ${R} to ${P} means going ${dirText(d2 + 4)} and ${dirText(d1)}: ${dirText(dir)}.` },
      ],
      explanation: `From ${R}, ${P} lies both ${dirText(d1)} and ${dirText(d2 + 4)}, so ${P} is ${dirText(dir)} of ${R}.`,
      correct: Dir(dir),
      errors: [
        err(Dir(opposite(dir)), `Gave the direction of ${R} from ${P}, the opposite way round.`, `“${P} from ${R}” means standing at ${R} and looking towards ${P}.`, true),
        err(Dir(mirrorEW(dir)), 'Mixed up east and west.', 'East is to the right of north on a compass, west to the left.'),
        err(Dir(d1), `Gave the direction of ${P} from ${Q}.`, `The question looks from ${R}, not from ${Q}.`),
      ],
    });
  }),
  verify(q) {
    const g = gapIn(q.prompt.text);
    const dir = g ? directionOf(g[0], g[1]) : null;
    return dir !== null && answerIs(q.options, q.answer, Dir(dir));
  },
};

// ---------------------------------------------------------------- c7: a chain of three statements, direction

function chainSteps(rng: Rng, n: number): [number, number][] {
  const startOnY = rng.bool();
  return Array.from({ length: n }, (_, i): [number, number] => {
    const v = rng.int(2, 15) * (rng.bool() ? 1 : -1);
    return (i % 2 === 0) === startOnY ? [0, v] : [v, 0];
  });
}

export const placeChainDirectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('place-chain-direction', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const steps = chainSteps(rng, 3);
    const { names, statements } = chain(rng, steps);
    const gx = steps.reduce((s, [x]) => s + x, 0);
    const gy = steps.reduce((s, [, y]) => s + y, 0);
    const dir = directionOf(gx, gy);
    if (dir === null) return null;
    const first = names[0] as string;
    const last = names[3] as string;
    const errors: CommonError<string>[] = [
      err(Dir(opposite(dir)), `Gave the direction of ${first} from ${last}, the opposite way round.`, `“${last} from ${first}” means standing at ${first} and looking towards ${last}.`, true),
      err(Dir(mirrorEW(dir)), 'Mixed up east and west.', 'East is to the right of north on a compass, west to the left.'),
      err(Dir(directionOf(steps[2]![0], steps[2]![1]) as number), `Gave only the direction of the last step, from ${names[2]} to ${last}.`, `${last} must be placed from ${first} through every village in between.`),
    ];
    for (const k of [0, 1, 2]) {
      const [rx, ry] = gapWithReversed(steps, k);
      const rd = directionOf(rx, ry);
      if (rd !== null) errors.push(err(Dir(rd), `Read the statement linking ${names[k]} and ${names[k + 1]} the wrong way round.`, `“A is north of B” puts A to the north; B is then south of A.`));
    }
    return textMcq(rng, {
      prompt: rich(`${rng.shuffle(statements).map(sentence).join(' ')} In which direction is ${last} from ${first}?`),
      conventions: [EIGHT, BETWEEN],
      hints: placeHints(last, first),
      working: [placeWorking(names, steps), { title: 'Direction', text: `${last} is ${dirText(dir)} of ${first}.` }],
      explanation: `Placing the villages one after another, ${last} ends ${dirText(dir)} of ${first}.`,
      correct: Dir(dir),
      errors,
    });
  }),
  verify(q) {
    const g = gapIn(q.prompt.text);
    const dir = g ? directionOf(g[0], g[1]) : null;
    return dir !== null && answerIs(q.options, q.answer, Dir(dir));
  },
};

// ---------------------------------------------------------------- c7: the distance between the ends of a chain

/** Steps for a chain of n statements whose ends are a Pythagorean distance apart. */
function tripleChain(rng: Rng, n: number): { steps: [number, number][]; dx: number; dy: number; r: number } | null {
  const { dx, dy, r } = tripleNet(rng, 'km');
  const startOnY = rng.bool();
  const ny = startOnY ? Math.ceil(n / 2) : Math.floor(n / 2);
  const nx = n - ny;
  const ys = splitAxis(rng, dy, ny, 1, 30);
  const xs = splitAxis(rng, dx, nx, 1, 30);
  if (!ys || !xs) return null;
  return { steps: interleave(ys, xs, startOnY), dx, dy, r };
}

export const placeChainDistanceTemplate: Template<McqQuestion> = {
  ...mcqMeta('place-chain-distance', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = tripleChain(rng, 3);
    if (!c) return null;
    const { names, statements } = chain(rng, c.steps);
    const first = names[0] as string;
    const last = names[3] as string;
    const p = Math.abs(c.dx);
    const q = Math.abs(c.dy);
    const stated = statements.reduce((s, st) => s + st.dist, 0);
    if (stated === p + q) return null;
    return numericMcq(rng, {
      prompt: rich(`${rng.shuffle(statements).map(sentence).join(' ')} How far is ${last} from ${first}, in a straight line?`),
      conventions: [SHORTEST],
      hints: placeHints(last, first).slice(0, 1).concat(['The east–west gap and the north–south gap are at right angles: use Pythagoras.']),
      working: [placeWorking(names, c.steps), { title: 'Pythagoras', text: `√(${count(p)}² + ${count(q)}²) = ${count(c.r)} km` }],
      explanation: `${last} is ${count(p)} km ${c.dx > 0 ? 'east' : 'west'} and ${count(q)} km ${c.dy > 0 ? 'north' : 'south'} of ${first}, so the straight-line distance is ${count(c.r)} km.`,
      answer: c.r,
      errors: [
        err(p + q, 'Added the two gaps instead of using Pythagoras.', 'The gaps are at right angles; the straight line is √(gap² + gap²).', true),
        err(stated, 'Added every distance stated.', 'Distances in opposite directions cancel before the gap is found.'),
        err(p * p + q * q, 'Left out the square root.', 'Pythagoras gives the square of the distance.'),
        err(Math.abs(p - q), 'Took the difference of the two gaps.', 'Gaps at right angles combine by Pythagoras, not by subtraction.'),
      ],
      format: lengthFormat('km'),
    });
  }),
  verify(q) {
    const g = gapIn(q.prompt.text);
    if (!g) return false;
    const d = Math.hypot(g[0], g[1]);
    return whole(d) && answerIs(q.options, q.answer, lengthText(Math.round(d), 'km'));
  },
};

// ---------------------------------------------------------------- c7: distance and direction across four statements

export const placeChainFullTemplate: Template<McqQuestion> = {
  ...mcqMeta('place-chain-full', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = tripleChain(rng, 4);
    if (!c) return null;
    const { names, statements } = chain(rng, c.steps);
    const first = names[0] as string;
    const last = names[4] as string;
    const dir = directionOf(c.dx, c.dy) as number;
    const p = Math.abs(c.dx);
    const q = Math.abs(c.dy);
    const errors: CommonError<string>[] = [
      err(placeText(p + q, 'km', dir), 'Added the two gaps instead of using Pythagoras.', 'The gaps are at right angles; the straight line is √(gap² + gap²).', true),
      err(placeText(c.r, 'km', opposite(dir)), `Gave the direction of ${first} from ${last}, the opposite way round.`, `“${last} from ${first}” means standing at ${first} and looking towards ${last}.`),
      err(placeText(c.r, 'km', mirrorEW(dir)), 'Mixed up east and west.', 'East is to the right of north on a compass, west to the left.'),
    ];
    for (const k of [0, 1, 2, 3]) {
      const [rx, ry] = gapWithReversed(c.steps, k);
      const rr = Math.hypot(rx, ry);
      const rd = directionOf(rx, ry);
      if (rd !== null && whole(rr)) errors.push(err(placeText(rr, 'km', rd), `Read the statement linking ${names[k]} and ${names[k + 1]} the wrong way round.`, '“A is north of B” puts A to the north; B is then south of A.'));
    }
    return textMcq(rng, {
      prompt: rich(`${rng.shuffle(statements).map(sentence).join(' ')} How far, and in which direction, is ${last} from ${first}?`),
      conventions: [EIGHT, BETWEEN, SHORTEST],
      hints: placeHints(last, first),
      working: [
        placeWorking(names, c.steps),
        { title: 'Pythagoras', text: `√(${count(p)}² + ${count(q)}²) = ${count(c.r)} km` },
        { title: 'Direction', text: `${c.dx > 0 ? 'East' : 'West'} and ${c.dy > 0 ? 'north' : 'south'}: ${dirText(dir)}.` },
      ],
      explanation: `${last} is ${count(p)} km ${c.dx > 0 ? 'east' : 'west'} and ${count(q)} km ${c.dy > 0 ? 'north' : 'south'} of ${first}: ${placeText(c.r, 'km', dir)}.`,
      correct: placeText(c.r, 'km', dir),
      errors,
    });
  }),
  verify(q) {
    const g = gapIn(q.prompt.text);
    if (!g) return false;
    const d = Math.hypot(g[0], g[1]);
    const dir = directionOf(g[0], g[1]);
    return dir !== null && whole(d) && answerIs(q.options, q.answer, placeText(Math.round(d), 'km', dir));
  },
};
