/**
 * Q16 walk templates: net displacement (c3), the shortest distance back to the start (c4) and the
 * direction of the end point from the start (c5). Every walk is built from east–north coordinates
 * and printed in words with right and left turns; each straight-line distance comes from a
 * Pythagorean triple (or is printed in its simplest root form). Each verify reads the walk back from
 * the words, follows it turn by turn and measures the result itself.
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
  PLACES,
  SHORTEST,
  STRAIGHT,
  SURD,
  TURNS,
  answerIs,
  axisCounts,
  count,
  describeWalk,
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
  person,
  placeText,
  randomSteps,
  splitAxis,
  stretch,
  surdText,
  textMcq,
  trace,
  tripleNet,
  twoPeople,
  walkFromSteps,
  walksIn,
  whole,
  withRetries,
  type McqBody,
  type Unit,
  type Walk,
} from './Q16.shared';

const pickUnit = (rng: Rng): Unit => (rng.bool() ? 'm' : 'km');

/** A walk of n stretches that ends dx east and dy north of its start; null when the draw does not fit. */
function walkWithNet(rng: Rng, dx: number, dy: number, n: number, unit: Unit): Walk | null {
  const startOnY = rng.bool();
  const [first, second] = axisCounts(n);
  const [ny, nx] = startOnY ? [first, second] : [second, first];
  const step = unit === 'm' ? 5 : 1;
  const max = unit === 'm' ? 150 : 30;
  const ys = splitAxis(rng, dy, ny, step, max);
  const xs = splitAxis(rng, dx, nx, step, max);
  if (!ys || !xs) return null;
  return walkFromSteps(interleave(ys, xs, startOnY));
}

/** The unit printed in a walk ('m' or 'km'). */
function unitIn(text: string): Unit {
  return /walks \d[\d,]* km/.test(text) ? 'km' : 'm';
}

/** The end point of the first walk printed in a text. */
function endOf(text: string) {
  const [w] = walksIn(text);
  if (!w || w.start < 0) return null;
  return trace(w);
}

/** The direction of a stretch in steps (each step along one axis). */
const stepDir = ([x, y]: [number, number]) => directionOf(x, y) as number;
const stepsText = (steps: [number, number][], unit: Unit) =>
  steps.map((s) => `${count(Math.abs(s[0]) + Math.abs(s[1]))} ${unit} ${dirText(stepDir(s))}`).join(', ');

/** East–west and north–south totals of a walk, in words. */
function netWorking(steps: [number, number][], unit: Unit) {
  const x = steps.reduce((a, s) => a + s[0], 0);
  const y = steps.reduce((a, s) => a + s[1], 0);
  const ew = x === 0 ? 'none east or west' : `${count(Math.abs(x))} ${unit} ${x > 0 ? 'east' : 'west'}`;
  const ns = y === 0 ? 'none north or south' : `${count(Math.abs(y))} ${unit} ${y > 0 ? 'north' : 'south'}`;
  return { x, y, text: `${ew.charAt(0).toUpperCase()}${ew.slice(1)} and ${ns}.` };
}

/** '{who} walks 6 km north, then turns right and walks 3 km, and then turns left and walks 2 km.' */
function walkSentence(who: string, w: Walk, unit: Unit): string {
  const first = `${who} walks ${count(w.dists[0] as number)} ${unit} ${dirText(w.start)}`;
  const rest = w.turns.map((t, i) => `turns ${t} and walks ${count(w.dists[i + 1] as number)} ${unit}`);
  if (rest.length === 0) return `${first}.`;
  if (rest.length === 1) return `${first} and then ${rest[0]}.`;
  return `${first}, then ${rest.slice(0, -1).join(', then ')}, and then ${rest[rest.length - 1]}.`;
}

/** '30 m east and 20 m north', leaving out a zero part. */
function posText(x: number, y: number, unit: Unit): string {
  const parts: string[] = [];
  if (x !== 0) parts.push(`${count(Math.abs(x))} ${unit} ${x > 0 ? 'east' : 'west'}`);
  if (y !== 0) parts.push(`${count(Math.abs(y))} ${unit} ${y > 0 ? 'north' : 'south'}`);
  return parts.length === 0 ? 'back at the point' : parts.join(' and ');
}

// ---------------------------------------------------------------- c3: back and forth along one line

export const backAndForthTemplate: Template<McqQuestion> = {
  ...mcqMeta('back-and-forth', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const unit = pickUnit(rng);
    const place = rng.pick(PLACES);
    const d = rng.pick([0, 2, 4, 6]);
    const [a, b, c] = [stretch(rng, unit), stretch(rng, unit), stretch(rng, unit)];
    const net = a - b + c;
    if (net === 0 || a === b) return null;
    const dir = net > 0 ? d : opposite(d);
    const firstTwo = a - b;
    const allBack = a - b - c;
    const at = (n: number) => placeText(Math.abs(n), unit, n > 0 ? d : opposite(d));
    const errors: CommonError<string>[] = [
      err(placeText(a + b + c, unit, dir), 'Added the distances instead of finding the net displacement.', `The ${count(b)} ${unit} ${dirText(d + 4)} takes ${who} back towards the start, so it is taken away.`, true),
      err(placeText(Math.abs(net), unit, opposite(dir)), 'Gave the opposite direction.', `More of the walking went ${dirText(dir)}, so ${who} ends up ${dirText(dir)} of the start.`),
      err(at(firstTwo), 'Left out the last stretch.', `The last ${count(c)} ${unit} ${dirText(d)} also moves ${who}.`),
    ];
    if (allBack !== 0) errors.push(err(at(allBack), 'Took the last stretch as going back as well.', `Only the ${dirText(d + 4)} stretch goes back; the last stretch is ${dirText(d)} again.`));
    return textMcq(rng, {
      prompt: rich(
        `${who} walks ${count(a)} ${unit} ${dirText(d)} from ${place}, then ${count(b)} ${unit} ${dirText(d + 4)}, and then ${count(c)} ${unit} ${dirText(d)}. How far, and in which direction, is ${who} now from ${place}?`,
      ),
      conventions: [STRAIGHT, SHORTEST],
      hints: [`Count ${dirText(d)} as plus and ${dirText(d + 4)} as minus.`],
      working: [
        { title: 'Net', text: `${count(a)} − ${count(b)} + ${count(c)} = ${net < 0 ? '−' : ''}${count(Math.abs(net))} ${unit}` },
        { title: 'Position', text: `${who} is ${placeText(Math.abs(net), unit, dir)} of ${place}.` },
      ],
      explanation: `Stretches in opposite directions cancel, so only the net ${count(Math.abs(net))} ${unit} ${dirText(dir)} counts.`,
      correct: placeText(Math.abs(net), unit, dir),
      errors,
    });
  }),
  verify(q) {
    const legs = [...q.prompt.text.matchAll(new RegExp(`(\\d[\\d,]*) (m|km) ${DIR_RE}(?![-\\w])`, 'g'))];
    if (legs.length !== 3) return false;
    let x = 0;
    let y = 0;
    for (const m of legs) {
      const d = dirIndex(m[3]);
      const n = Number((m[1] ?? '').replace(/,/g, ''));
      if (d < 0 || d % 2 !== 0) return false;
      x += [0, 1, 0, -1][d / 2]! * n;
      y += [1, 0, -1, 0][d / 2]! * n;
    }
    const dir = directionOf(x, y);
    if (dir === null || (x !== 0 && y !== 0)) return false;
    return answerIs(q.options, q.answer, placeText(Math.abs(x + y), (legs[0]?.[2] ?? 'm') as Unit, dir));
  },
};

// ---------------------------------------------------------------- c3: out, across and back

export const returnToLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('return-to-line', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const unit = pickUnit(rng);
    const place = rng.pick(PLACES);
    const a = stretch(rng, unit);
    const b = stretch(rng, unit);
    const sa = rng.bool() ? 1 : -1;
    const sb = rng.bool() ? 1 : -1;
    const startOnY = rng.bool();
    const steps: [number, number][] = startOnY ? [[0, sa * a], [sb * b, 0], [0, -sa * a]] : [[sa * a, 0], [0, sb * b], [-sa * a, 0]];
    const w = walkFromSteps(steps);
    return numericMcq(rng, {
      prompt: rich(`${describeWalk(who, place, w, unit)} How far is ${who} now from ${place}?`),
      conventions: [TURNS, STRAIGHT, SHORTEST],
      hints: ['Two turns the same way send the third stretch back parallel to the first.', 'The first and third stretches are equal, so they cancel.'],
      working: [
        { title: 'Stretches', text: stepsText(steps, unit) },
        { title: 'Net', text: `The ${count(a)} ${unit} out and the ${count(a)} ${unit} back cancel; only the ${count(b)} ${unit} across is left.` },
      ],
      explanation: `${who} comes back to the line of the start, ${count(b)} ${unit} to one side of it, so the distance is ${count(b)} ${unit}.`,
      answer: b,
      errors: [
        err(2 * a + b, 'Added the distances instead of finding the net displacement.', 'That is how far was walked, not how far the end is from the start.', true),
        err(a + b, 'Measured from the corner after the second stretch, adding the first two stretches.', 'The third stretch brings the walk back level with the start.'),
        err(2 * a, 'Added the two equal stretches instead of cancelling them.', 'They run in opposite directions, so one undoes the other.'),
        err(a, 'Gave the length of the first stretch.', 'The first stretch is undone by the third.'),
      ],
      format: lengthFormat(unit),
    });
  }),
  verify(q) {
    const t = endOf(q.prompt.text);
    if (!t) return false;
    const d = Math.hypot(t.x, t.y);
    return whole(d) && answerIs(q.options, q.answer, lengthText(Math.round(d), unitIn(q.prompt.text)));
  },
};

// ---------------------------------------------------------------- c3: a longer walk that ends on the starting line

export const netAxisTemplate: Template<McqQuestion> = {
  ...mcqMeta('net-axis', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const unit = pickUnit(rng);
    const place = rng.pick(PLACES);
    const D = stretch(rng, unit) * (rng.bool() ? 1 : -1);
    const alongX = rng.bool();
    const w = walkWithNet(rng, alongX ? D : 0, alongX ? 0 : D, 5, unit);
    if (!w) return null;
    const t = trace(w);
    const dir = directionOf(t.x, t.y);
    if (dir === null) return null;
    const along = t.steps.reduce((s, [x, y]) => s + Math.abs(alongX ? x : y), 0);
    const net = netWorking(t.steps, unit);
    const errors: CommonError<string>[] = [
      err(placeText(t.total, unit, dir), 'Added all the distances instead of finding the net displacement.', 'Stretches in opposite directions cancel; only the net movement counts.', true),
      err(placeText(Math.abs(D), unit, opposite(dir)), 'Gave the opposite direction.', `More of the walking went ${dirText(dir)} than ${dirText(dir + 4)}.`),
      err(placeText(along, unit, dir), `Added the ${alongX ? 'east–west' : 'north–south'} stretches without netting them.`, 'Stretches that go opposite ways along that line must be taken away from each other.'),
    ];
    const s = trace(w, () => true);
    const sd = directionOf(s.x, s.y);
    const sr = Math.hypot(s.x, s.y);
    if (sd !== null && whole(sr)) errors.push(err(placeText(sr, unit, sd), 'Read every right turn as left and every left turn as right.', 'A right turn is clockwise: from north it leads east.'));
    return textMcq(rng, {
      prompt: rich(`${describeWalk(who, place, w, unit)} How far, and in which direction, is ${who} now from ${place}?`),
      conventions: [TURNS, STRAIGHT, SHORTEST],
      hints: ['Write the direction of every stretch first.', 'Add the east–west stretches with east as plus, and the north–south stretches with north as plus.'],
      working: [
        { title: 'Stretches', text: stepsText(t.steps, unit) },
        { title: 'Net', text: net.text },
      ],
      explanation: `The ${alongX ? 'north–south' : 'east–west'} stretches cancel, so ${who} ends on a line through the start, ${placeText(Math.abs(D), unit, dir)} of it.`,
      correct: placeText(Math.abs(D), unit, dir),
      errors,
    });
  }),
  verify(q) {
    const t = endOf(q.prompt.text);
    if (!t || (t.x !== 0 && t.y !== 0)) return false;
    const dir = directionOf(t.x, t.y);
    if (dir === null) return false;
    return answerIs(q.options, q.answer, placeText(Math.abs(t.x) + Math.abs(t.y), unitIn(q.prompt.text), dir));
  },
};

// ---------------------------------------------------------------- c3: the shortest walk to a point due north or south of the start

export const dueOfStartTemplate: Template<McqQuestion> = {
  ...mcqMeta('due-of-start', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const unit = pickUnit(rng);
    const place = rng.pick(PLACES);
    const w = walkFromSteps(randomSteps(rng, rng.pick([4, 5]), unit));
    const t = trace(w);
    if (t.x === 0 || t.y === 0 || Math.abs(t.x) === Math.abs(t.y)) return null;
    const side = t.y > 0 ? 0 : 4;
    const go = t.x > 0 ? 6 : 2;
    const ew = t.steps.reduce((s, [x]) => s + Math.abs(x), 0);
    const net = netWorking(t.steps, unit);
    return textMcq(rng, {
      prompt: rich(
        `${describeWalk(who, place, w, unit)} ${who} now wants to stand due ${dirText(side)} of ${place}, walking as little as possible. How far, and in which direction, must ${who} walk?`,
      ),
      conventions: [TURNS, STRAIGHT],
      hints: ['Find how far east or west, and how far north or south, the end point is from the start.', `A point due ${dirText(side)} of the start is exactly level with it east to west.`],
      working: [
        { title: 'Stretches', text: stepsText(t.steps, unit) },
        { title: 'Net', text: net.text },
        { title: 'Walk', text: `${who} is already ${dirText(side)} of the start, so only the ${count(Math.abs(t.x))} ${unit} ${t.x > 0 ? 'east' : 'west'} must be undone: walk ${placeText(Math.abs(t.x), unit, go)}.` },
      ],
      explanation: `Cancelling the net east–west distance puts ${who} on the north–south line through the start, on its ${dirText(side)} side.`,
      correct: placeText(Math.abs(t.x), unit, go),
      errors: [
        err(placeText(Math.abs(t.x), unit, go + 4), 'Gave the opposite direction.', `${who} ends ${t.x > 0 ? 'east' : 'west'} of the start, so must walk ${dirText(go)} to get back level with it.`, true),
        err(placeText(Math.abs(t.y), unit, side + 4), 'Cancelled the north–south distance instead of the east–west one.', `That puts ${who} due ${t.x > 0 ? 'east' : 'west'} of the start, not due ${dirText(side)}.`),
        err(placeText(ew, unit, go), 'Added the east–west stretches without netting them.', 'East and west stretches cancel each other; only the net amount must be undone.'),
      ],
    });
  }),
  verify(q) {
    const t = endOf(q.prompt.text);
    const m = new RegExp(`stand due ${DIR_RE} of`).exec(q.prompt.text);
    if (!t || t.x === 0) return false;
    const side = dirIndex(m?.[1]);
    if (side !== (t.y > 0 ? 0 : 4)) return false;
    return answerIs(q.options, q.answer, placeText(Math.abs(t.x), unitIn(q.prompt.text), t.x > 0 ? 6 : 2));
  },
};

// ---------------------------------------------------------------- c4: shortest distance

function distanceErrors(t: { x: number; y: number; total: number }, keyTotal: boolean): CommonError<number>[] {
  const p = Math.abs(t.x);
  const q = Math.abs(t.y);
  const legs = err(p + q, 'Added the two net legs instead of using Pythagoras.', 'The net legs are at right angles; the straight line across is √(east² + north²), shorter than their sum.');
  const total = err(t.total, 'Added the distances walked instead of finding the net displacement.', 'Stretches in opposite directions cancel before the straight-line distance is found.');
  const out = [
    keyTotal ? { ...total, key: true as const } : { ...legs, key: true as const },
    keyTotal ? legs : total,
    err(p * p + q * q, 'Left out the square root.', 'Pythagoras gives the square of the distance; its square root is the distance.'),
    err(Math.abs(p - q), 'Took the difference of the net legs.', 'The legs are at right angles, so they combine by Pythagoras, not by subtraction.'),
  ];
  return out;
}

function distanceWorking(t: { x: number; y: number; steps: [number, number][] }, unit: Unit) {
  const net = netWorking(t.steps, unit);
  const p = Math.abs(t.x);
  const q = Math.abs(t.y);
  const r = Math.hypot(p, q);
  return [
    { title: 'Stretches', text: stepsText(t.steps, unit) },
    { title: 'Net', text: net.text },
    { title: 'Pythagoras', text: `√(${count(p)}² + ${count(q)}²) = √${count(p * p + q * q)} = ${count(r)} ${unit}` },
  ];
}

export const twoLegDistanceTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-leg-distance', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const unit = pickUnit(rng);
    const place = rng.pick(PLACES);
    const { dx, dy, r } = tripleNet(rng, unit);
    const steps: [number, number][] = rng.bool() ? [[0, dy], [dx, 0]] : [[dx, 0], [0, dy]];
    const w = walkFromSteps(steps);
    const t = trace(w);
    const errors = distanceErrors(t, false);
    errors.push(err(Math.max(Math.abs(dx), Math.abs(dy)), 'Gave the longer stretch.', 'The straight line back to the start is the third side of the right-angled triangle.'));
    return numericMcq(rng, {
      prompt: rich(`${describeWalk(who, place, w, unit)} How far is ${who} now from ${place}, in a straight line?`),
      conventions: [TURNS, STRAIGHT, SHORTEST],
      hints: ['The two stretches meet at a right angle.', 'The straight line back is the longest side of a right-angled triangle: use Pythagoras.'],
      working: distanceWorking(t, unit),
      explanation: `The two stretches are the shorter sides of a right-angled triangle, so the distance is √(${count(Math.abs(dx))}² + ${count(Math.abs(dy))}²) = ${count(r)} ${unit}.`,
      answer: r,
      errors,
      format: lengthFormat(unit),
    });
  }),
  verify(q) {
    const t = endOf(q.prompt.text);
    if (!t || walksIn(q.prompt.text)[0]?.dists.length !== 2) return false;
    const d = Math.hypot(t.x, t.y);
    return whole(d) && answerIs(q.options, q.answer, lengthText(Math.round(d), unitIn(q.prompt.text)));
  },
};

function walkDistanceBody(rng: Rng, legs: number, keyTotal: boolean): McqBody | null {
  const who = person(rng);
  const unit = pickUnit(rng);
  const place = rng.pick(PLACES);
  const { dx, dy, r } = tripleNet(rng, unit);
  const w = walkWithNet(rng, dx, dy, legs, unit);
  if (!w) return null;
  const t = trace(w);
  if (t.total === Math.abs(dx) + Math.abs(dy)) return null;
  const errors = distanceErrors(t, keyTotal);
  const flipAt = 1 + rng.int(0, w.turns.length - 2);
  const f = trace(w, (i) => i === flipAt);
  const fr = Math.hypot(f.x, f.y);
  if (whole(fr)) errors.push(err(fr, `Read turn ${flipAt + 1} the wrong way round.`, 'A right turn is clockwise: from north it leads east, from east it leads south.'));
  return numericMcq(rng, {
    prompt: rich(`${describeWalk(who, place, w, unit)} How far is ${who} now from ${place}, in a straight line?`),
    conventions: [TURNS, STRAIGHT, SHORTEST],
    hints: ['Write the direction of each stretch, then add the east–west and the north–south stretches separately.', 'The two net figures are at right angles: use Pythagoras.'],
    working: distanceWorking(t, unit),
    explanation: `Net, ${who} is ${count(Math.abs(dx))} ${unit} ${dx > 0 ? 'east' : 'west'} and ${count(Math.abs(dy))} ${unit} ${dy > 0 ? 'north' : 'south'} of the start, so the straight-line distance is ${count(r)} ${unit}.`,
    answer: r,
    errors,
    format: lengthFormat(unit),
  });
}

export const walkDistanceTemplate: Template<McqQuestion> = {
  ...mcqMeta('walk-distance', 'c4', 'medium'),
  generate: withRetries((rng) => walkDistanceBody(rng, 4, false)),
  verify(q) {
    const t = endOf(q.prompt.text);
    if (!t || walksIn(q.prompt.text)[0]?.dists.length !== 4) return false;
    const d = Math.hypot(t.x, t.y);
    return whole(d) && answerIs(q.options, q.answer, lengthText(Math.round(d), unitIn(q.prompt.text)));
  },
};

export const walkDistanceLongTemplate: Template<McqQuestion> = {
  ...mcqMeta('walk-distance-long', 'c4', 'complex'),
  generate: withRetries((rng) => walkDistanceBody(rng, 6, true)),
  verify(q) {
    const t = endOf(q.prompt.text);
    if (!t || walksIn(q.prompt.text)[0]?.dists.length !== 6) return false;
    const d = Math.hypot(t.x, t.y);
    return whole(d) && answerIs(q.options, q.answer, lengthText(Math.round(d), unitIn(q.prompt.text)));
  },
};

// ---------------------------------------------------------------- c4: a distance in root form

const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));

export const rootDistanceTemplate: Template<McqQuestion> = {
  ...mcqMeta('root-distance', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const unit: Unit = 'km';
    const place = rng.pick(PLACES);
    const p = rng.int(1, 12) * (rng.bool() ? 1 : -1);
    const q = rng.int(1, 12) * (rng.bool() ? 1 : -1);
    const s = p * p + q * q;
    if (Math.abs(p) === Math.abs(q) || isSquare(s)) return null;
    const w = walkWithNet(rng, p, q, 4, unit);
    if (!w) return null;
    const t = trace(w);
    const diff = Math.abs(p * p - q * q);
    const errors: CommonError<string>[] = [
      err(lengthText(Math.abs(p) + Math.abs(q), unit), 'Added the two net legs instead of using Pythagoras.', 'The net legs are at right angles; the straight line across is √(east² + north²).', true),
      err(lengthText(s, unit), 'Left out the square root.', `${count(s)} is the square of the distance, not the distance.`),
      err(surdText(diff, unit), 'Took the difference of the squares.', 'Subtracting squares finds a shorter side; the distance across is the longest side, so the squares are added.'),
      err(lengthText(t.total, unit), 'Added the distances walked instead of finding the net displacement.', 'Stretches in opposite directions cancel before the distance is found.'),
    ];
    return textMcq(rng, {
      prompt: rich(`${describeWalk(who, place, w, unit)} How far is ${who} now from ${place}, in a straight line?`),
      conventions: [TURNS, STRAIGHT, SHORTEST, SURD],
      hints: ['Find the net east–west and north–south figures first.', 'Use Pythagoras, then take out any square factor from under the root.'],
      working: [
        { title: 'Stretches', text: stepsText(t.steps, unit) },
        { title: 'Net', text: netWorking(t.steps, unit).text },
        { title: 'Pythagoras', text: `√(${Math.abs(p)}² + ${Math.abs(q)}²) = √${s}${surdText(s, unit) === `√${s} ${unit}` ? ` ${unit}` : ` = ${surdText(s, unit)}`}` },
      ],
      explanation: `The net legs are ${Math.abs(p)} km and ${Math.abs(q)} km at right angles, so the distance is √${s} km${surdText(s, unit) === `√${s} ${unit}` ? ', already in its simplest form' : `, which is ${surdText(s, unit)}`}.`,
      correct: surdText(s, unit),
      errors,
    });
  }),
  verify(q) {
    const t = endOf(q.prompt.text);
    if (!t) return false;
    return answerIs(q.options, q.answer, surdText(t.x * t.x + t.y * t.y, unitIn(q.prompt.text)));
  },
};

// ---------------------------------------------------------------- c4: how far apart two walkers end

export const twoWalkersTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-walkers', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [A, B] = twoPeople(rng);
    const unit = pickUnit(rng);
    const place = rng.pick(PLACES);
    const { dx, dy, r } = tripleNet(rng, unit);
    const step = unit === 'm' ? 5 : 1;
    const max = unit === 'm' ? 120 : 25;
    const ya = rng.step(step, max, step) * (rng.bool() ? 1 : -1);
    const xa = rng.step(step, max, step) * (rng.bool() ? 1 : -1);
    const yb = ya - dy;
    const xb = xa - dx;
    if (yb === 0 || xb === 0 || Math.abs(yb) > max || Math.abs(xb) > max) return null;
    const startY = rng.bool();
    const wa = walkFromSteps(startY ? [[0, ya], [xa, 0]] : [[xa, 0], [0, ya]]);
    const wb = walkFromSteps(startY ? [[0, yb], [xb, 0]] : [[xb, 0], [0, yb]]);
    const gx = Math.abs(dx);
    const gy = Math.abs(dy);
    const walked = wa.dists[0]! + wa.dists[1]! + wb.dists[0]! + wb.dists[1]!;
    return numericMcq(rng, {
      prompt: rich(`${A} and ${B} start together from ${place}. ${walkSentence(A, wa, unit)} ${walkSentence(B, wb, unit)} How far apart are ${A} and ${B} now, in a straight line?`),
      conventions: [TURNS, STRAIGHT, SHORTEST],
      hints: ['Put the start at the centre and find where each person ends, east–west and north–south.', 'Find the east–west gap and the north–south gap between them, then use Pythagoras.'],
      working: [
        { title: A, text: `ends ${count(Math.abs(xa))} ${unit} ${xa > 0 ? 'east' : 'west'} and ${count(Math.abs(ya))} ${unit} ${ya > 0 ? 'north' : 'south'} of the start.` },
        { title: B, text: `ends ${count(Math.abs(xb))} ${unit} ${xb > 0 ? 'east' : 'west'} and ${count(Math.abs(yb))} ${unit} ${yb > 0 ? 'north' : 'south'} of the start.` },
        { title: 'Gaps', text: `East–west ${count(gx)} ${unit}, north–south ${count(gy)} ${unit}.` },
        { title: 'Pythagoras', text: `√(${count(gx)}² + ${count(gy)}²) = ${count(r)} ${unit}` },
      ],
      explanation: `The gaps between the two end points are ${count(gx)} ${unit} and ${count(gy)} ${unit} at right angles, so they are ${count(r)} ${unit} apart.`,
      answer: r,
      errors: [
        err(gx + gy, 'Added the two gaps instead of using Pythagoras.', 'The gaps are at right angles; the straight line between the two people is √(gap² + gap²).', true),
        err(gx * gx + gy * gy, 'Left out the square root.', 'Pythagoras gives the square of the distance.'),
        err(gy, 'Used only the north–south gap.', 'The two people are also apart east to west.'),
        err(gx, 'Used only the east–west gap.', 'The two people are also apart north to south.'),
        err(walked, 'Added every distance either person walked.', 'Only the positions where they end matter.'),
      ],
      format: lengthFormat(unit),
    });
  }),
  verify(q) {
    const ws = walksIn(q.prompt.text);
    if (ws.length !== 2) return false;
    const [a, b] = ws.map((w) => trace(w)) as [ReturnType<typeof trace>, ReturnType<typeof trace>];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    return whole(d) && answerIs(q.options, q.answer, lengthText(Math.round(d), unitIn(q.prompt.text)));
  },
};

// ---------------------------------------------------------------- c5: direction of the end point from the start

function endDirectionBody(rng: Rng, legs: number, askStart: boolean): McqBody | null {
  const who = person(rng);
  const unit = pickUnit(rng);
  const place = rng.pick(PLACES);
  const w = walkFromSteps(randomSteps(rng, legs, unit));
  const t = trace(w);
  const end = directionOf(t.x, t.y);
  if (end === null) return null;
  const correct = askStart ? opposite(end) : end;
  const s = trace(w, () => true);
  const sd = directionOf(s.x, s.y);
  const question = askStart
    ? `In which direction is ${place} from ${who} now?`
    : `In which direction is ${who} now from ${place}?`;
  const errors: CommonError<string>[] = [
    askStart
      ? err(Dir(end), `Gave the direction of ${who} from ${place}, the opposite way round.`, `“${capitalise(place)} from ${who}” looks back from where ${who} stands to the start.`, true)
      : err(Dir(t.facing), 'Gave the final facing direction instead of the direction from the start.', `${who} faces ${dirText(t.facing)} on the last stretch, but the end point lies ${dirText(end)} of the start.`, true),
    askStart
      ? err(Dir(t.facing), 'Gave the final facing direction.', 'The way a person faces says nothing about where the start lies.')
      : err(Dir(opposite(end)), `Gave the direction of ${place} from ${who}, the opposite way round.`, `The question asks where ${who} is, seen from ${place}.`),
    err(Dir(mirrorEW(correct)), 'Mixed up east and west.', 'East is to the right of north on a compass, west to the left.'),
  ];
  if (sd !== null) {
    const sc = askStart ? opposite(sd) : sd;
    errors.push(err(Dir(sc), 'Read every right turn as left and every left turn as right.', 'A right turn is clockwise: from north it leads east.'));
  }
  const net = netWorking(t.steps, unit);
  return textMcq(rng, {
    prompt: rich(`${describeWalk(who, place, w, unit)} ${question}`),
    conventions: [EIGHT, TURNS, BETWEEN],
    hints: ['Write the direction of each stretch, then net the east–west and north–south distances.', askStart ? `Find where ${who} is from ${place}, then turn it round.` : 'The signs of the two net figures give the direction.'],
    working: [
      { title: 'Stretches', text: stepsText(t.steps, unit) },
      { title: 'Net', text: net.text },
      { title: 'Direction', text: askStart ? `${who} is ${dirText(end)} of ${place}, so ${place} is ${dirText(correct)} of ${who}.` : `${who} is ${dirText(end)} of ${place}.` },
    ],
    explanation: askStart
      ? `${who} ends ${dirText(end)} of ${place}; looking back the other way, ${place} is ${dirText(correct)} of ${who}.`
      : `The net movement is ${net.text.charAt(0).toLowerCase()}${net.text.slice(1).replace(/\.$/, '')}, so ${who} is ${dirText(end)} of ${place}.`,
    correct: Dir(correct),
    errors,
  });
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function endDirectionVerify(q: McqQuestion, legs: number): boolean {
  const t = endOf(q.prompt.text);
  if (!t || walksIn(q.prompt.text)[0]?.dists.length !== legs) return false;
  const end = directionOf(t.x, t.y);
  if (end === null) return false;
  const askStart = / from [A-Z][a-z]+ now\?$/.test(q.prompt.text);
  return answerIs(q.options, q.answer, Dir(askStart ? opposite(end) : end));
}

export const endDirectionTwoLegTemplate: Template<McqQuestion> = {
  ...mcqMeta('end-direction-two-leg', 'c5', 'easy'),
  generate: withRetries((rng) => endDirectionBody(rng, 2, false)),
  verify: (q) => endDirectionVerify(q, 2),
};

export const endDirectionWalkTemplate: Template<McqQuestion> = {
  ...mcqMeta('end-direction-walk', 'c5', 'medium'),
  generate: withRetries((rng) => endDirectionBody(rng, 4, false)),
  verify: (q) => endDirectionVerify(q, 4),
};

export const startFromEndTemplate: Template<McqQuestion> = {
  ...mcqMeta('start-from-end', 'c5', 'medium'),
  generate: withRetries((rng) => endDirectionBody(rng, 4, true)),
  verify: (q) => endDirectionVerify(q, 4),
};

// ---------------------------------------------------------------- c5: distance and direction together

export const distanceAndDirectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('distance-and-direction', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const unit = pickUnit(rng);
    const place = rng.pick(PLACES);
    const { dx, dy, r } = tripleNet(rng, unit);
    const w = walkWithNet(rng, dx, dy, 5, unit);
    if (!w) return null;
    const t = trace(w);
    const dir = directionOf(dx, dy) as number;
    return textMcq(rng, {
      prompt: rich(`${describeWalk(who, place, w, unit)} How far, and in which direction, is ${who} now from ${place}?`),
      conventions: [EIGHT, TURNS, STRAIGHT, SHORTEST, BETWEEN],
      hints: ['Net the east–west and the north–south stretches separately.', 'Pythagoras gives the distance; the signs of the net figures give the direction.'],
      working: [...distanceWorking(t, unit), { title: 'Direction', text: `${dx > 0 ? 'East' : 'West'} and ${dy > 0 ? 'north' : 'south'} of the start: ${dirText(dir)}.` }],
      explanation: `${who} ends ${count(Math.abs(dx))} ${unit} ${dx > 0 ? 'east' : 'west'} and ${count(Math.abs(dy))} ${unit} ${dy > 0 ? 'north' : 'south'} of ${place}: ${placeText(r, unit, dir)}.`,
      correct: placeText(r, unit, dir),
      errors: [
        err(placeText(Math.abs(dx) + Math.abs(dy), unit, dir), 'Added the two net legs instead of using Pythagoras.', 'The net legs are at right angles; the straight line is √(east² + north²).', true),
        err(placeText(r, unit, opposite(dir)), `Gave the direction of ${place} from ${who}, the opposite way round.`, `The question asks where ${who} is, seen from ${place}.`),
        err(placeText(r, unit, t.facing), 'Gave the final facing direction instead of the direction from the start.', `${who} faces ${dirText(t.facing)} on the last stretch; the end point lies ${dirText(dir)} of the start.`),
        err(placeText(r, unit, mirrorEW(dir)), 'Mixed up east and west.', 'East is to the right of north on a compass, west to the left.'),
        err(placeText(t.total, unit, dir), 'Added the distances walked instead of finding the net displacement.', 'Stretches in opposite directions cancel.'),
      ],
    });
  }),
  verify(q) {
    const t = endOf(q.prompt.text);
    if (!t) return false;
    const d = Math.hypot(t.x, t.y);
    const dir = directionOf(t.x, t.y);
    return dir !== null && whole(d) && answerIs(q.options, q.answer, placeText(Math.round(d), unitIn(q.prompt.text), dir));
  },
};

// ---------------------------------------------------------------- c5: one walker seen from another

export const walkerFromWalkerTemplate: Template<McqQuestion> = {
  ...mcqMeta('walker-from-walker', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [A, B] = twoPeople(rng);
    const unit = pickUnit(rng);
    const place = rng.pick(PLACES);
    const wa = walkFromSteps(randomSteps(rng, 3, unit));
    const wb = walkFromSteps(randomSteps(rng, 3, unit));
    const a = trace(wa);
    const b = trace(wb);
    const gx = a.x - b.x;
    const gy = a.y - b.y;
    if (gx === 0 || gy === 0) return null;
    const dir = directionOf(gx, gy) as number;
    const fromStart = directionOf(a.x, a.y);
    const errors: CommonError<string>[] = [
      err(Dir(opposite(dir)), `Gave the direction of ${B} from ${A}, the opposite way round.`, `“${A} from ${B}” means standing where ${B} is and looking towards ${A}.`, true),
      err(Dir(mirrorEW(dir)), 'Mixed up east and west.', 'East is to the right of north on a compass, west to the left.'),
      err(Dir(a.facing), `Gave the direction ${A} faces at the end.`, 'Facing is not position: the answer comes from where the two people stand.'),
    ];
    if (fromStart !== null) errors.push(err(Dir(fromStart), `Gave the direction of ${A} from ${place}, not from ${B}.`, `${B} has moved away from ${place} too, so the view is from where ${B} ends.`));
    return textMcq(rng, {
      prompt: rich(`${A} and ${B} start together from ${place}. ${walkSentence(A, wa, unit)} ${walkSentence(B, wb, unit)} In which direction is ${A} now from ${B}?`),
      conventions: [EIGHT, TURNS, BETWEEN],
      hints: ['Find where each person ends, east–west and north–south of the start.', `Then take ${B}’s position from ${A}’s.`],
      working: [
        { title: A, text: `ends ${posText(a.x, a.y, unit)} of the start.` },
        { title: B, text: `ends ${posText(b.x, b.y, unit)} of the start.` },
        { title: 'Gap', text: `${A} is ${count(Math.abs(gx))} ${unit} ${gx > 0 ? 'east' : 'west'} and ${count(Math.abs(gy))} ${unit} ${gy > 0 ? 'north' : 'south'} of ${B}: ${dirText(dir)}.` },
      ],
      explanation: `Comparing the two end points, ${A} is ${gx > 0 ? 'east' : 'west'} and ${gy > 0 ? 'north' : 'south'} of ${B}, so ${A} is ${dirText(dir)} of ${B}.`,
      correct: Dir(dir),
      errors,
    });
  }),
  verify(q) {
    const ws = walksIn(q.prompt.text);
    if (ws.length !== 2) return false;
    const [a, b] = ws.map((w) => trace(w)) as [ReturnType<typeof trace>, ReturnType<typeof trace>];
    const dir = directionOf(a.x - b.x, a.y - b.y);
    return dir !== null && answerIs(q.options, q.answer, Dir(dir));
  },
};

