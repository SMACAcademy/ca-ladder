/**
 * Q16 turn templates: turning on the spot (c1) and the direction faced at the end of a walk (c2).
 * Directions are indices 0 to 7 clockwise from north, so a turn adds or takes away steps of 45°.
 * Each verify reads the starting direction and every turn back from the printed words and turns
 * them on its own.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ABOUT,
  ABOUT_TURN,
  ANGLE_TURNS,
  DIR_RE,
  Dir,
  EIGHT,
  FACING_LAST,
  LEFT,
  PLACES,
  RIGHT,
  SPOTS,
  TURNS,
  angleRot,
  answerIs,
  count,
  describeWalk,
  dirIndex,
  dirText,
  directionOf,
  err,
  facingIn,
  mcqMeta,
  mod8,
  person,
  randomSteps,
  rotsIn,
  sideRot,
  stretch,
  textMcq,
  trace,
  walkFromSteps,
  walksIn,
  withRetries,
  type McqBody,
  type Rot,
  type Unit,
} from './Q16.shared';

const sense = (eighths: number) => (eighths > 0 ? 'clockwise' : 'anticlockwise');
const degrees = (eighths: number) => `${Math.abs(eighths) * 45}°`;
/** 'a net turn of 90° clockwise', or 'no net turn'. */
function netWords(eighths: number): string {
  const n = mod8(eighths);
  if (n === 0) return 'no net turn at all';
  if (n === 4) return 'a net half turn (180°)';
  return n < 4 ? `a net turn of ${n * 45}° clockwise` : `a net turn of ${(8 - n) * 45}° anticlockwise`;
}
/**
 * A summed turn in words. When the sum is already the net turn this is just the net turn; otherwise
 * the sum comes first: '225° clockwise, which is the same as a net turn of 135° anticlockwise'.
 */
function sumWords(eighths: number): string {
  const n = mod8(eighths);
  const reduced = n <= 4 ? n : n - 8;
  if (eighths === 0 || eighths === reduced || (n === 4 && Math.abs(eighths) === 4)) return netWords(eighths);
  return `${Math.abs(eighths) * 45}° ${sense(eighths)}, which is the same as ${netWords(eighths)}`;
}
const ORDER_HINT = 'Write the eight directions round a circle, clockwise: N, NE, E, SE, S, SW, W, NW. Each step is 45°.';

// ---------------------------------------------------------------- c1: one quarter turn

export const turnOnceTemplate: Template<McqQuestion> = {
  ...mcqMeta('turn-once', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const d = rng.int(0, 7);
    const right = rng.bool();
    const s = right ? 2 : -2;
    const side = right ? 'right' : 'left';
    const other = right ? 'left' : 'right';
    return textMcq(rng, {
      prompt: rich(`${who} stands ${rng.pick(SPOTS)}, facing ${dirText(d)}. ${who} turns ${side}. Which direction is ${who} facing now?`),
      conventions: [EIGHT, TURNS],
      hints: [ORDER_HINT, `A ${side} turn is 90° ${sense(s)}: two steps round the circle.`],
      working: [
        { title: 'Start', text: `Facing ${dirText(d)}.` },
        { title: 'Turn', text: `Turn ${side}: 90° ${sense(s)}, two steps of 45°, from ${dirText(d)} to ${dirText(d + s)}.` },
      ],
      explanation: `A ${side} turn moves the facing two steps ${sense(s)} round the eight directions, so ${who} now faces ${dirText(d + s)}.`,
      correct: Dir(d + s),
      errors: [
        err(Dir(d - s), `Turned ${other} instead of ${side}.`, `A ${side} turn is ${sense(s)}; ${dirText(d - s)} is what a ${other} turn gives.`, true),
        err(Dir(d + s / 2), 'Took the quarter turn as one step of the eight directions.', 'Next-door directions are 45° apart, so a 90° turn moves two steps, not one.'),
        err(Dir(d + 4), 'Took the turn as an about-turn.', 'A right or left turn is a quarter turn (90°); only a half turn faces the opposite way.'),
      ],
    });
  }),
  verify(q) {
    const start = facingIn(q.prompt.text);
    const rots = rotsIn(q.prompt.text);
    if (start < 0 || rots.length !== 1) return false;
    return answerIs(q.options, q.answer, Dir(start + (rots[0] as number)));
  },
};

// ---------------------------------------------------------------- c1: two turns through stated angles

const ANGLES = [45, 90, 135, 180] as const;

export const turnAnglesTemplate: Template<McqQuestion> = {
  ...mcqMeta('turn-angles', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const d = rng.int(0, 7);
    const [a, b] = rng.shuffle(ANGLES);
    const firstClockwise = rng.bool();
    const r1 = angleRot(a as 45, firstClockwise);
    const r2 = angleRot(b as 45, !firstClockwise);
    const net = r1.eighths + r2.eighths;
    const end = d + net;
    const same = d + Math.sign(r1.eighths) * (Math.abs(r1.eighths) + Math.abs(r2.eighths));
    return textMcq(rng, {
      prompt: rich(`${who} stands ${rng.pick(SPOTS)}, facing ${dirText(d)}. ${who} ${r1.text}, and then ${r2.text}. Which direction is ${who} facing now?`),
      conventions: [EIGHT],
      hints: [ORDER_HINT, 'A clockwise turn and an anticlockwise turn work against each other: find the net turn first.'],
      working: [
        { title: 'Net turn', text: `${degrees(r1.eighths)} ${sense(r1.eighths)} and ${degrees(r2.eighths)} ${sense(r2.eighths)} make ${netWords(net)}.` },
        { title: 'Facing', text: `From ${dirText(d)}, ${netWords(net)} gives ${dirText(end)}.` },
      ],
      explanation: `The two turns go opposite ways, so they partly cancel: ${netWords(net)} from ${dirText(d)} leaves ${who} facing ${dirText(end)}.`,
      correct: Dir(end),
      errors: [
        err(Dir(same), 'Turned both times the same way, as in the first turn.', 'The second turn is the other way round, so it undoes part of the first instead of adding to it.', true),
        err(Dir(d - net), 'Read clockwise as anticlockwise and anticlockwise as clockwise.', 'Clockwise goes north, east, south, west; anticlockwise goes north, west, south, east.'),
        err(Dir(d + r1.eighths), 'Made only the first turn.', `${who} also ${r2.text} after the first turn.`),
        err(Dir(d + r2.eighths), 'Made only the second turn.', `${who} first ${r1.text}, and that turn counts too.`),
      ],
    });
  }),
  verify(q) {
    const start = facingIn(q.prompt.text);
    const rots = rotsIn(q.prompt.text);
    if (start < 0 || rots.length !== 2) return false;
    return answerIs(q.options, q.answer, Dir(start + rots.reduce((x, y) => x + y, 0)));
  },
};

// ---------------------------------------------------------------- c1: three turns of different kinds

function pickRot(rng: Rng): Rot {
  const pool: Rot[] = [RIGHT, LEFT, ABOUT_TURN, angleRot(45, true), angleRot(45, false), angleRot(135, true), angleRot(135, false)];
  return rng.pick(pool);
}

export const turnSequenceTemplate: Template<McqQuestion> = {
  ...mcqMeta('turn-sequence', 'c1', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const d = rng.int(0, 7);
    const rots = [pickRot(rng), pickRot(rng), pickRot(rng)];
    if (new Set(rots.map((r) => r.text)).size < 3) return null;
    if (!rots.some((r) => r === RIGHT || r === LEFT)) return null;
    const sum = (rs: Rot[]) => rs.reduce((x, r) => x + r.eighths, 0);
    const net = sum(rots);
    const end = d + net;
    const conventions = [EIGHT, TURNS];
    if (rots.includes(ABOUT_TURN)) conventions.push(ABOUT);
    const [r1, r2, r3] = rots as [Rot, Rot, Rot];
    return textMcq(rng, {
      prompt: rich(`${who} stands ${rng.pick(SPOTS)}, facing ${dirText(d)}. ${who} ${r1.text}, then ${r2.text}, and then ${r3.text}. Which direction is ${who} facing now?`),
      conventions,
      hints: [ORDER_HINT, 'Write each turn as steps of 45°, clockwise plus and anticlockwise minus, and add them.'],
      working: [
        {
          title: 'Each turn',
          text: rots.map((r) => `${r.text.replace(/^turns |^makes an /, '')}: ${r.eighths > 0 ? '+' : '−'}${Math.abs(r.eighths) * 45}°`).join('; '),
        },
        { title: 'Net turn', text: `In all, ${sumWords(net)}.` },
        { title: 'Facing', text: `From ${dirText(d)} that gives ${dirText(end)}.` },
      ],
      explanation: `Adding the turns with clockwise as plus gives ${netWords(net)}, so ${who} ends facing ${dirText(end)}.`,
      correct: Dir(end),
      errors: [
        err(Dir(d - net), 'Read every right turn as left and every left turn as right.', 'Right and clockwise go the same way, north towards east; left and anticlockwise go north towards west.', true),
        err(Dir(d + r1.eighths + r2.eighths), 'Left out the last turn.', `${who} ${r3.text} after the other two, and it changes the facing.`),
        err(Dir(d + r2.eighths + r3.eighths), 'Left out the first turn.', `The turns start from ${dirText(d)} with ${who} ${r1.text.replace(/^turns/, 'turning').replace(/^makes/, 'making')}.`),
        err(Dir(end + 4), 'Gave the direction behind instead of the direction faced.', `${who} faces ${dirText(end)}; ${dirText(end + 4)} is directly behind.`),
      ],
    });
  }),
  verify(q) {
    const start = facingIn(q.prompt.text);
    const rots = rotsIn(q.prompt.text);
    if (start < 0 || rots.length !== 3) return false;
    return answerIs(q.options, q.answer, Dir(start + rots.reduce((x, y) => x + y, 0)));
  },
};

// ---------------------------------------------------------------- c1: work back to the starting direction

export const turnReverseTemplate: Template<McqQuestion> = {
  ...mcqMeta('turn-reverse', 'c1', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const final = rng.int(0, 7);
    const [a, b] = rng.shuffle([45, 90, 135] as const);
    const firstClockwise = rng.bool();
    const r1 = angleRot(a as 45, firstClockwise);
    const r2 = angleRot(b as 45, rng.bool());
    const net = r1.eighths + r2.eighths;
    if (mod8(net) === 0 || mod8(net) === 4) return null;
    const start = final - net;
    return textMcq(rng, {
      prompt: rich(
        `${who} stands ${rng.pick(SPOTS)}. ${who} ${r1.text}, then ${r2.text}, and ends up facing ${dirText(final)}. Which direction was ${who} facing before the two turns?`,
      ),
      conventions: [EIGHT],
      hints: ['Work backwards: undo the last turn first, by turning the other way.', 'Or find the net turn and turn the same amount the other way from the final direction.'],
      working: [
        { title: 'Net turn', text: `${degrees(r1.eighths)} ${sense(r1.eighths)} and ${degrees(r2.eighths)} ${sense(r2.eighths)} make ${sumWords(net)}.` },
        { title: 'Undo it', text: `From ${dirText(final)}, turn the same amount the other way: ${dirText(start)}.` },
        { title: 'Check', text: `From ${dirText(start)}, ${netWords(net)} gives ${dirText(final)}.` },
      ],
      explanation: `The turns took ${who} through ${netWords(net)}, so the starting direction is that much the other way from ${dirText(final)}: ${dirText(start)}.`,
      correct: Dir(start),
      errors: [
        err(Dir(final + net), 'Made the turns again from the final direction instead of undoing them.', 'To go back, each turn is reversed: clockwise becomes anticlockwise.', true),
        err(Dir(final - r2.eighths), 'Undid only the second turn.', `Undoing the second turn gives the facing after the first turn; the first turn, ${r1.text.replace(/^turns /, '')}, must be undone too.`),
        err(Dir(final - r1.eighths), 'Undid only the first turn.', 'Both turns moved the facing, so both must be undone.'),
        err(Dir(final), 'Gave the final direction.', 'The question asks where the turns began, not where they ended.'),
      ],
    });
  }),
  verify(q) {
    const m = new RegExp(`ends up facing ${DIR_RE}`).exec(q.prompt.text);
    const final = dirIndex(m?.[1]);
    const rots = rotsIn(q.prompt.text);
    if (final < 0 || rots.length !== 2) return false;
    return answerIs(q.options, q.answer, Dir(final - rots.reduce((x, y) => x + y, 0)));
  },
};

// ---------------------------------------------------------------- c2: the direction of the last stretch

/** Facing for a walk read back from the prompt, turn by turn. */
function facingFromPrompt(text: string): number | null {
  const [w] = walksIn(text);
  if (!w || w.start < 0) return null;
  return trace(w).facing;
}

function lastStretchBody(rng: Rng, legs: number): McqBody | null {
  const who = person(rng);
  const unit: Unit = rng.bool() ? 'm' : 'km';
  const w = walkFromSteps(randomSteps(rng, legs, unit));
  const t = trace(w);
  const end = directionOf(t.x, t.y);
  if (end === null) return null;
  const beforeLast = trace({ ...w, dists: w.dists.slice(0, -1), turns: w.turns.slice(0, -1) }).facing;
  const flips = w.turns.length;
  const ask = rng.bool() ? `Which direction is ${who} facing at the end of the walk?` : `In which direction is ${who} walking on the last stretch?`;
  return textMcq(rng, {
    prompt: rich(`${describeWalk(who, rng.pick(PLACES), w, unit)} ${ask}`),
    conventions: [TURNS, FACING_LAST],
    hints: ['Only the turns change the direction; the distances do not matter here.', 'After each turn, write down the new direction before reading on.'],
    working: [
      {
        title: 'Direction of each stretch',
        text: t.steps.map((_, i) => dirText(trace({ ...w, dists: w.dists.slice(0, i + 1), turns: w.turns.slice(0, i) }).facing)).join(', then '),
      },
      { title: 'Last stretch', text: `${who} ends walking ${dirText(t.facing)}.` },
    ],
    explanation: `Following the ${flips} turns one at a time, the last stretch runs ${dirText(t.facing)}, so that is the way ${who} faces.`,
    correct: Dir(t.facing),
    errors: [
      err(Dir(trace(w, () => true).facing), 'Read every right turn as left and every left turn as right.', 'A right turn is clockwise: from north it leads east, from east it leads south.', true),
      err(Dir(beforeLast), 'Left out the last turn.', 'The last turn comes before the last stretch, so it sets the final direction.'),
      err(Dir(end), 'Gave the direction of the end point from the start, not the direction faced.', 'Where a person stands and which way the person faces are different questions.'),
      err(Dir(w.start), 'Gave the direction of the first stretch.', 'Every turn after the first stretch changes the direction.'),
    ],
  });
}

export const legDirectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('leg-direction', 'c2', 'easy'),
  generate: withRetries((rng) => lastStretchBody(rng, 4)),
  verify(q) {
    const f = facingFromPrompt(q.prompt.text);
    return f !== null && walksIn(q.prompt.text)[0]?.dists.length === 4 && answerIs(q.options, q.answer, Dir(f));
  },
};

export const finalFacingTemplate: Template<McqQuestion> = {
  ...mcqMeta('final-facing', 'c2', 'medium'),
  generate: withRetries((rng) => lastStretchBody(rng, 6)),
  verify(q) {
    const f = facingFromPrompt(q.prompt.text);
    return f !== null && walksIn(q.prompt.text)[0]?.dists.length === 6 && answerIs(q.options, q.answer, Dir(f));
  },
};

// ---------------------------------------------------------------- c2: a walk with turns through stated angles

export const finalFacingAnglesTemplate: Template<McqQuestion> = {
  ...mcqMeta('final-facing-angles', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const unit: Unit = rng.bool() ? 'm' : 'km';
    const start = rng.pick([0, 2, 4, 6]);
    const rots: Rot[] = Array.from({ length: 4 }, () => sideRot(rng.pick([45, 90, 135] as const), rng.bool()));
    if (!rots.some((r) => Math.abs(r.eighths) !== 2)) return null;
    const dists = Array.from({ length: 5 }, () => stretch(rng, unit));
    const sum = rots.reduce((x, r) => x + r.eighths, 0);
    const end = start + sum;
    const quarter = start + rots.reduce((x, r) => x + 2 * Math.sign(r.eighths), 0);
    const facings = rots.reduce<number[]>((acc, r) => [...acc, (acc[acc.length - 1] as number) + r.eighths], [start]);
    const rest = rots.map((r, i) => `${r.text} and walks ${count(dists[i + 1] as number)} ${unit}`);
    const text =
      `${who} starts from ${rng.pick(PLACES)} and walks ${count(dists[0] as number)} ${unit} ${dirText(start)}. ` +
      `${who} then ${rest.slice(0, -1).join(', ')}, and finally ${rest[rest.length - 1]}. Which direction is ${who} facing at the end of the walk?`;
    const errors: CommonError<string>[] = [
      err(Dir(start - sum), 'Read every right turn as left and every left turn as right.', 'A turn to the right is clockwise, whatever its angle.', true),
      err(Dir(quarter), 'Took every turn as a quarter turn, whatever its angle.', 'A 45° turn is one step of the eight directions and a 135° turn is three; only a plain right or left turn is two.'),
      err(Dir(end - (rots[3] as Rot).eighths), 'Left out the last turn.', 'The last turn comes before the last stretch, so it sets the final direction.'),
      err(Dir(start), 'Gave the direction of the first stretch.', 'Every turn after the first stretch changes the direction.'),
    ];
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [EIGHT, ANGLE_TURNS, TURNS, FACING_LAST],
      hints: [ORDER_HINT, 'Count each turn in steps of 45°: right is plus, left is minus. The distances do not matter.'],
      working: [
        { title: 'Turns in steps of 45°', text: rots.map((r) => `${r.eighths > 0 ? '+' : '−'}${Math.abs(r.eighths)}`).join(', ') + ` (in all ${sum >= 0 ? '+' : '−'}${Math.abs(sum)})` },
        { title: 'Direction of each stretch', text: facings.map((f) => dirText(f)).join(', then ') },
      ],
      explanation: `The turns add up to ${sumWords(sum)}, so from ${dirText(start)} the last stretch runs ${dirText(end)}.`,
      correct: Dir(end),
      errors,
    });
  }),
  verify(q) {
    const m = new RegExp(`walks \\d+ (?:m|km) ${DIR_RE}\\.`).exec(q.prompt.text);
    const start = dirIndex(m?.[1]);
    const rots = rotsIn(q.prompt.text);
    if (start < 0 || rots.length !== 4) return false;
    return answerIs(q.options, q.answer, Dir(start + rots.reduce((x, y) => x + y, 0)));
  },
};

