/**
 * Q16 shadow templates (c6). The sun is in the east in the morning and in the west in the evening,
 * so a shadow points west in the morning and east in the evening. Every question gives the time of
 * day in words and the side on which the shadow falls; verify reads both back from the prompt.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  BETWEEN,
  Dir,
  EIGHT,
  PLACES,
  SPOTS,
  SUN,
  TURNS,
  angleRot,
  answerIs,
  count,
  dirText,
  directionOf,
  err,
  mcqMeta,
  mirrorEW,
  mod8,
  opposite,
  person,
  rotsIn,
  stretch,
  textMcq,
  trace,
  twoPeople,
  withRetries,
  type McqBody,
  type Rot,
  type Side,
  type Unit,
  type Walk,
} from './Q16.shared';

const MORNING = ['At sunrise', 'Early in the morning', 'At 7 a.m.', 'Soon after sunrise'] as const;
const EVENING = ['At sunset', 'In the evening', 'At 5:30 p.m.', 'Just before sunset'] as const;

/** The time of day, and the direction a shadow points then: west (6) in the morning, east (2) in the evening. */
function timeOfDay(rng: Rng): { words: string; shadow: number; morning: boolean } {
  const morning = rng.bool();
  return { words: rng.pick(morning ? MORNING : EVENING), shadow: morning ? 6 : 2, morning };
}

/** The shadow direction implied by the time words in a text, or -1. */
function shadowIn(text: string): number {
  const m = /sunrise|morning|a\.m\./.test(text);
  const e = /sunset|evening|p\.m\./.test(text);
  if (m === e) return -1;
  return m ? 6 : 2;
}

const sunWords = (morning: boolean) =>
  morning ? 'In the morning the sun is in the east, so a shadow points west.' : 'In the evening the sun is in the west, so a shadow points east.';
const SUN_HINT = 'A shadow always points away from the sun.';

// ---------------------------------------------------------------- c6: which way the shadow falls

export const shadowWhichWayTemplate: Template<McqQuestion> = {
  ...mcqMeta('shadow-which-way', 'c6', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const time = timeOfDay(rng);
    const facing = rng.pick([0, 4]);
    return textMcq(rng, {
      prompt: rich(`${time.words}, ${who} stands in an open field, facing ${dirText(facing)}. In which direction does ${who}’s shadow fall?`),
      conventions: [SUN],
      hints: [SUN_HINT, 'The direction the person faces does not change where the shadow points.'],
      working: [{ title: 'Sun and shadow', text: sunWords(time.morning) }],
      explanation: `${sunWords(time.morning)} The shadow of ${who} falls ${dirText(time.shadow)}, whichever way ${who} faces.`,
      correct: Dir(time.shadow),
      errors: [
        err(Dir(time.shadow + 4), 'Put the shadow on the same side as the sun.', `A shadow points away from the sun; ${time.morning ? 'in the morning the sun is in the east' : 'in the evening the sun is in the west'}.`, true),
        err(Dir(facing), 'Gave the direction the person faces.', 'The shadow’s direction depends on the sun, not on the way the person faces.'),
        err(Dir(facing + 4), 'Assumed a shadow always falls behind the person.', 'A shadow falls behind only when the person faces the sun.'),
      ],
    });
  }),
  verify(q) {
    const s = shadowIn(q.prompt.text);
    return s >= 0 && answerIs(q.options, q.answer, Dir(s));
  },
};

// ---------------------------------------------------------------- c6: facing, from the side the shadow falls on

/** The facing that puts a shadow pointing `shadow` on the person's `side`: right of F is F + 90°. */
const facingFor = (shadow: number, side: Side) => (side === 'right' ? shadow - 2 : shadow + 2);

export const shadowFacingTemplate: Template<McqQuestion> = {
  ...mcqMeta('shadow-facing', 'c6', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const time = timeOfDay(rng);
    const side: Side = rng.bool() ? 'right' : 'left';
    const f = facingFor(time.shadow, side);
    return textMcq(rng, {
      prompt: rich(`${time.words}, ${who} stands in a field and the shadow of ${who} falls exactly to ${who}’s ${side}. Which direction is ${who} facing?`),
      conventions: [SUN, EIGHT],
      hints: [SUN_HINT, `Your right is 90° clockwise from the way you face; your left is 90° anticlockwise.`],
      working: [
        { title: 'Shadow', text: sunWords(time.morning) },
        { title: 'Facing', text: `${Dir(time.shadow)} is on the ${side} of someone facing ${dirText(f)}.` },
      ],
      explanation: `The shadow points ${dirText(time.shadow)}, and ${dirText(time.shadow)} is to the ${side} only when facing ${dirText(f)}.`,
      correct: Dir(f),
      errors: [
        err(Dir(f + 4), 'Put the shadow on the same side as the sun.', `${time.morning ? 'In the morning' : 'In the evening'} a shadow points ${dirText(time.shadow)}, away from the sun.`, true),
        err(Dir(time.shadow), 'Gave the direction of the shadow.', 'The question asks the way the person faces; the shadow is off to one side.'),
        err(Dir(time.shadow + 4), 'Gave the direction of the sun.', 'The sun is on the side opposite the shadow, not ahead of the person.'),
      ],
    });
  }),
  verify(q) {
    const s = shadowIn(q.prompt.text);
    const m = /falls exactly to \S+ (right|left)\./.exec(q.prompt.text);
    if (s < 0 || !m) return false;
    return answerIs(q.options, q.answer, Dir(facingFor(s, m[1] as Side)));
  },
};

export const shadowEachOtherTemplate: Template<McqQuestion> = {
  ...mcqMeta('shadow-each-other', 'c6', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const [A, B] = twoPeople(rng);
    const time = timeOfDay(rng);
    const side: Side = rng.bool() ? 'right' : 'left';
    const fa = facingFor(time.shadow, side);
    return textMcq(rng, {
      prompt: rich(`${time.words}, ${A} and ${B} stand talking, facing each other. The shadow of ${A} falls exactly to ${A}’s ${side}. Which direction is ${B} facing?`),
      conventions: [SUN, EIGHT],
      hints: [SUN_HINT, `Find the way ${A} faces first; two people facing each other face opposite ways.`],
      working: [
        { title: 'Shadow', text: sunWords(time.morning) },
        { title: A, text: `${Dir(time.shadow)} is on the ${side} of someone facing ${dirText(fa)}, so ${A} faces ${dirText(fa)}.` },
        { title: B, text: `Facing ${A}, ${B} faces the opposite way: ${dirText(fa + 4)}.` },
      ],
      explanation: `${A} faces ${dirText(fa)}, so ${B}, facing ${A}, faces ${dirText(fa + 4)}.`,
      correct: Dir(fa + 4),
      errors: [
        err(Dir(fa), 'Put the shadow on the same side as the sun.', `${time.morning ? 'In the morning' : 'In the evening'} a shadow points ${dirText(time.shadow)}, away from the sun.`, true),
        err(Dir(fa), `Gave the direction ${A} faces.`, `${B} faces ${A}, so ${B} faces the opposite way to ${A}.`),
        err(Dir(time.shadow), 'Gave the direction of the shadow.', 'The shadow points off to one side, not the way either person faces.'),
        err(Dir(time.shadow + 4), 'Gave the direction of the sun.', 'The sun is opposite the shadow, off to one side of both people.'),
      ],
    });
  }),
  verify(q) {
    const s = shadowIn(q.prompt.text);
    const m = /falls exactly to \S+ (right|left)\./.exec(q.prompt.text);
    if (s < 0 || !m) return false;
    return answerIs(q.options, q.answer, Dir(facingFor(s, m[1] as Side) + 4));
  },
};

// ---------------------------------------------------------------- c6: a walk that starts from the shadow

type Relation = 'straight ahead' | 'straight behind' | 'to the left' | 'to the right';
const RELATIONS: Relation[] = ['straight ahead', 'straight behind', 'to the left', 'to the right'];
/** Facing when the shadow, pointing `shadow`, falls in the given place relative to the person. */
function facingFrom(shadow: number, r: Relation): number {
  switch (r) {
    case 'straight ahead':
      return shadow;
    case 'straight behind':
      return shadow + 4;
    case 'to the left':
      return shadow + 2;
    case 'to the right':
      return shadow - 2;
  }
}
const RELATION_RE = /shadow falling (straight ahead|straight behind|to the left|to the right)/;

export const shadowWalkTemplate: Template<McqQuestion> = {
  ...mcqMeta('shadow-walk', 'c6', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const time = timeOfDay(rng);
    const rel = rng.pick(RELATIONS);
    const unit: Unit = rng.bool() ? 'm' : 'km';
    const place = rng.pick(PLACES);
    const f0 = mod8(facingFrom(time.shadow, rel));
    const w: Walk = {
      start: f0,
      dists: [stretch(rng, unit), stretch(rng, unit), stretch(rng, unit)],
      turns: [rng.bool() ? 'right' : 'left', rng.bool() ? 'right' : 'left'],
    };
    const t = trace(w);
    const end = directionOf(t.x, t.y);
    if (end === null) return null;
    const s = trace(w, () => true);
    const sd = directionOf(s.x, s.y);
    const errors: CommonError<string>[] = [
      err(Dir(opposite(end)), 'Put the shadow on the same side as the sun.', `${time.morning ? 'In the morning' : 'In the evening'} a shadow points ${dirText(time.shadow)}, away from the sun; starting the other way turns the whole walk round.`, true),
      err(Dir(t.facing), 'Gave the final facing direction instead of the direction from the start.', `${who} faces ${dirText(t.facing)} on the last stretch, but the end point lies ${dirText(end)} of ${place}.`),
      err(Dir(mirrorEW(end)), 'Mixed up east and west.', 'East is to the right of north on a compass, west to the left.'),
    ];
    if (sd !== null) errors.push(err(Dir(sd), 'Read every right turn as left and every left turn as right.', 'A right turn is clockwise: from north it leads east.'));
    const [t1, t2] = w.turns as [Side, Side];
    const [a, b, c] = w.dists as [number, number, number];
    return textMcq(rng, {
      prompt: rich(
        `${time.words}, ${who} sets off from ${place} with the shadow falling ${rel} and walks ${count(a)} ${unit}. ${who} then turns ${t1} and walks ${count(b)} ${unit}, and finally turns ${t2} and walks ${count(c)} ${unit}. In which direction is ${who} now from ${place}?`,
      ),
      conventions: [SUN, EIGHT, TURNS, BETWEEN],
      hints: [SUN_HINT, 'Find the direction of the first stretch from the shadow, then follow the turns and net the distances.'],
      working: [
        { title: 'Shadow', text: sunWords(time.morning) },
        { title: 'First stretch', text: `With the shadow ${rel}, ${who} walks ${dirText(f0)}.` },
        { title: 'Stretches', text: t.steps.map(([x, y]) => `${count(Math.abs(x) + Math.abs(y))} ${unit} ${dirText(directionOf(x, y) as number)}`).join(', ') },
        { title: 'Direction', text: `${who} ends ${dirText(end)} of ${place}.` },
      ],
      explanation: `The shadow fixes the first stretch as ${dirText(f0)}; following the turns, ${who} ends ${dirText(end)} of ${place}.`,
      correct: Dir(end),
      errors,
    });
  }),
  verify(q) {
    const s = shadowIn(q.prompt.text);
    const m = RELATION_RE.exec(q.prompt.text);
    const first = /falling [a-z ]+ and walks (\d[\d,]*) (?:m|km)\./.exec(q.prompt.text);
    const rest = [...q.prompt.text.matchAll(/turns (right|left) and walks (\d[\d,]*) (?:m|km)/g)];
    if (s < 0 || !m || !first || rest.length !== 2) return false;
    const w: Walk = {
      start: mod8(facingFrom(s, m[1] as Relation)),
      dists: [Number((first[1] ?? '').replace(/,/g, '')), ...rest.map((r) => Number((r[2] ?? '').replace(/,/g, '')))],
      turns: rest.map((r) => r[1] as Side),
    };
    const t = trace(w);
    const end = directionOf(t.x, t.y);
    return end !== null && answerIs(q.options, q.answer, Dir(end));
  },
};

// ---------------------------------------------------------------- c6: turning after reading the shadow

export const shadowAfterTurnsTemplate: Template<McqQuestion> = {
  ...mcqMeta('shadow-after-turns', 'c6', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const time = timeOfDay(rng);
    const rel = rng.pick(RELATIONS);
    const f0 = facingFrom(time.shadow, rel);
    const [a, b] = rng.shuffle([45, 90, 135, 180] as const);
    const cw = rng.bool();
    const r1: Rot = angleRot(a as 45, cw);
    const r2: Rot = angleRot(b as 45, !cw);
    const net = r1.eighths + r2.eighths;
    const end = f0 + net;
    const errors: CommonError<string>[] = [
      err(Dir(end + 4), 'Put the shadow on the same side as the sun.', `${time.morning ? 'In the morning' : 'In the evening'} a shadow points ${dirText(time.shadow)}, away from the sun.`, true),
      err(Dir(f0 - net), 'Read clockwise as anticlockwise and anticlockwise as clockwise.', 'Clockwise goes north, east, south, west.'),
      err(Dir(f0 + r1.eighths), 'Left out the second turn.', `${who} also ${r2.text} after the first turn.`),
      err(Dir(time.shadow + net), 'Took the direction of the shadow as the starting direction.', `With the shadow ${rel}, ${who} starts facing ${dirText(f0)}.`),
    ];
    return textMcq(rng, {
      prompt: rich(
        `${time.words}, ${who} stands ${rng.pick(SPOTS)} with the shadow falling ${rel}. ${who} ${r1.text}, and then ${r2.text}. Which direction is ${who} facing now?`,
      ),
      conventions: [SUN, EIGHT],
      hints: [SUN_HINT, 'Find the starting direction from the shadow, then add the turns in steps of 45°.'],
      working: [
        { title: 'Shadow', text: sunWords(time.morning) },
        { title: 'Start', text: `With the shadow ${rel}, ${who} faces ${dirText(f0)}.` },
        { title: 'Turns', text: `${r1.text.replace(/^turns /, '')}, then ${r2.text.replace(/^turns /, '')}: ${dirText(f0 + r1.eighths)}, then ${dirText(end)}.` },
      ],
      explanation: `${who} starts facing ${dirText(f0)} and the turns end at ${dirText(end)}.`,
      correct: Dir(end),
      errors,
    });
  }),
  verify(q) {
    const s = shadowIn(q.prompt.text);
    const m = RELATION_RE.exec(q.prompt.text);
    const rots = rotsIn(q.prompt.text);
    if (s < 0 || !m || rots.length !== 2) return false;
    return answerIs(q.options, q.answer, Dir(facingFrom(s, m[1] as Relation) + rots.reduce((x, y) => x + y, 0)));
  },
};