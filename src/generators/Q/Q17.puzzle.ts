/**
 * Q17 template factory. A template is a layout (a row, two rows, or a table), a range of sizes, the
 * kinds of clue allowed and the kind of question asked. Each question is built the same way:
 *
 * 1. seat the people (and give out what they like) at random: the hidden arrangement;
 * 2. pick the question and work out its answer and the named slips from the hidden arrangement;
 * 3. choose true clues until exactly one arrangement fits, then drop any clue the others make
 *    unnecessary (`chooseClues`), never a clue that states the answer outright;
 * 4. print the setup, the numbered clues and the question in words.
 *
 * `verify` reads the printed words back (`Q17.solve.ts`), solves by brute force over every
 * arrangement, and checks there is exactly one and that the marked option is its answer.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  arrangementText,
  attributeOrders,
  chooseClues,
  cluesText,
  extremeSeat,
  kthFrom,
  occupants,
  oppSeat,
  peopleIn,
  rowOf,
  seatings,
  setupText,
  type Arrangement,
  type Clue,
  type ClueType,
  type Face,
  type Layout,
  type LayoutKind,
} from './Q17.model';
import {
  ATTR_SETS,
  NAMES,
  answerText,
  cap,
  err,
  mcqMeta,
  numberWord,
  ordinal,
  other,
  placeWord,
  textMcq,
  withRetries,
  type McqBody,
  type Side,
} from './Q17.shared';
import { checkPuzzle } from './Q17.solve';

export type AskKind = 'kth' | 'endpos' | 'position' | 'count' | 'ccount' | 'oppkth' | 'facesside' | 'attrkth';

export interface Spec {
  name: string;
  concept: string;
  difficulty: Difficulty;
  kind: LayoutKind;
  /** Number of people (for two rows, the total). */
  people: readonly number[];
  /** Facing: for a row 'north', 'south' or 'any'; for a circle 'in', 'out', 'any' or 'mixed'. */
  face?: 'north' | 'south' | 'in' | 'out' | 'any' | 'mixed';
  attr?: boolean;
  types: readonly ClueType[];
  clues: readonly [number, number];
  /** Largest “k-th to the right” used in clues. */
  kMax: number;
  ask: AskKind;
  /** Choices of k (or of the place from an end) in the question. */
  askK?: readonly number[];
  version?: number;
}

// ---------------------------------------------------------------- clue sets

export const LINE: ClueType[] = ['kth', 'next', 'notnext', 'end', 'notend', 'extreme', 'gap', 'between'];
export const ROWS: ClueType[] = ['kth', 'next', 'notnext', 'end', 'notend', 'extreme', 'opp', 'facesside'];
export const ROUND: ClueType[] = ['kth', 'next', 'notnext', 'between', 'opp'];
export const LIKES_ROW: ClueType[] = ['attr', 'notattr', 'vkth', 'vnext', 'vend'];
export const LIKES_ROUND: ClueType[] = ['attr', 'notattr', 'vkth', 'vnext'];

// ---------------------------------------------------------------- the layout

function layoutFor(rng: Rng, s: Spec): Layout {
  const n = rng.pick(s.people);
  const names = rng.shuffle(NAMES).slice(0, n);
  const k = s.kind === 'rows' ? n / 2 : n;
  let face: Face[];
  let mixed = false;
  if (s.kind === 'row') {
    const f: Face = s.face === 'north' || s.face === 'south' ? s.face : rng.pick(['north', 'south'] as const);
    face = names.map(() => f);
  } else if (s.kind === 'rows') {
    face = names.map((_, p) => (p < k ? 'south' : 'north'));
  } else if (s.face === 'mixed') {
    mixed = true;
    const outward = rng.int(2, n - 2);
    const order = rng.shuffle(names.map((_, p) => p));
    face = names.map(() => 'in');
    for (const p of order.slice(0, outward)) face[p] = 'out';
  } else {
    const f: Face = s.face === 'out' ? 'out' : s.face === 'any' ? rng.pick(['in', 'out'] as const) : 'in';
    face = names.map(() => f);
  }
  const set = s.attr === true ? rng.pick(ATTR_SETS) : null;
  const values = set ? rng.shuffle(set.values).slice(0, n) : [];
  return { kind: s.kind, n, k, face, names, attr: set, values, mixed };
}

// ---------------------------------------------------------------- slips named by facing

const faceName: Record<Face, string> = { north: 'north', south: 'south', in: 'the centre', out: 'away from the centre' };

/** The key slip of a left-right question: the other side, named by how the person faces. */
function flipSlip(L: Layout, ref: number, side: Side): { mistake: string; why: string } {
  const R = L.names[ref] ?? '';
  const f = L.face[ref] ?? 'north';
  switch (f) {
    case 'north':
      return {
        mistake: `Swapped ${R}’s left and right.`,
        why: `${R} faces north, so ${R}’s right is towards the east and ${R}’s left towards the west; the ${side} is the ${side === 'right' ? 'east' : 'west'} side.`,
      };
    case 'south':
      return {
        mistake: `Took ${R}’s right as if ${R} faced north, but ${R} faces south.`,
        why: `For someone facing south the right hand points west, so ${R}’s ${side} is towards the ${side === 'right' ? 'west' : 'east'}.`,
      };
    case 'in':
      return {
        mistake: `Took ${R}’s right as if ${R} faced away from the centre.`,
        why: `${R} faces the centre, so going to ${R}’s right is anticlockwise seen from above; for someone facing outward it would be clockwise.`,
      };
    case 'out':
      return {
        mistake: `Took ${R}’s right as if ${R} faced the centre.`,
        why: `${R} faces away from the centre, so going to ${R}’s right is clockwise seen from above; for someone facing the centre it would be anticlockwise.`,
      };
  }
}

const betweenWords = (m: number) => `${numberWord(m)} ${m === 1 ? 'person sits' : 'people sit'}`;
const peopleWord = (m: number) => `${numberWord(m)} ${m === 1 ? 'person' : 'people'}`;

/** What “k-th to the side” means, in words. */
const meaning = (k: number, side: Side, X: string) =>
  k === 1
    ? `“Immediately to the ${side} of ${X}” is the very next seat that way.`
    : `“${cap(placeWord(k))} to the ${side} of ${X}” leaves ${numberWord(k - 1)} ${k === 2 ? 'person' : 'people'} between them.`;

/** The usual off-by-one slips of a k-th question, as [k used, flipped side, mistake, why]. */
function countingSlips(k: number, side: Side, X: string): [number, boolean, string, string][] {
  const out: [number, boolean, string, string][] = [
    [
      k + 1,
      false,
      k === 1 ? `Skipped the person right next to ${X}.` : `Took “${placeWord(k)} to the ${side}” to mean ${betweenWords(k)} between them.`,
      meaning(k, side, X),
    ],
    [k + 1, true, `Swapped left and right, and also went one seat too far.`, meaning(k, side, X)],
  ];
  if (k >= 2) {
    out.push([k - 1, false, `Counted ${X} as the first place, so stopped one seat short.`, `Counting starts at the seat next to ${X}; ${X} is not counted. ${meaning(k, side, X)}`]);
    out.push([k - 1, true, `Swapped left and right, and also stopped one seat short.`, meaning(k, side, X)]);
  }
  return out;
}

// ---------------------------------------------------------------- asks

interface Asked {
  question: string;
  correct: string;
  errors: CommonError<string>[];
  forbid: (c: Clue) => boolean;
  /** Person to start the written arrangement from. */
  start: number;
  answerLine: string;
  hint: string;
}

function ask(rng: Rng, s: Spec, L: Layout, A: Arrangement): Asked | null {
  const at = occupants(L, A);
  const N = (p: number) => L.names[p] ?? '';
  const seat = (p: number) => A.seat[p] ?? -1;
  const person = (st: number | null) => (st === null || st < 0 ? -1 : (at[st] ?? -1));
  const kthP = (p: number, side: Side, k: number) => person(kthFrom(L, p, seat(p), side, k));
  const n = L.n;
  const k = rng.pick(s.askK ?? [1]);
  const side: Side = rng.pick(['left', 'right'] as const);
  const both = (x: number, y: number) => (c: Clue) => {
    const ps = peopleIn(c, A);
    return ps.includes(x) && ps.includes(y);
  };
  const named = (errors: [number, string, string, boolean?][]) =>
    errors.filter(([p]) => p >= 0).map(([p, mistake, why, key]) => err(N(p), mistake, why, key === true ? true : undefined));

  switch (s.ask) {
    case 'kth': {
      const x = rng.int(0, n - 1);
      const t = kthP(x, side, k);
      if (t < 0 || t === x) return null;
      const X = N(x);
      const flip = flipSlip(L, x, side);
      const list: [number, string, string, boolean?][] = [[kthP(x, other(side), k), flip.mistake, flip.why, true]];
      for (const [kk, flipped, mistake, why] of countingSlips(k, side, X)) list.push([kthP(x, flipped ? other(side) : side, kk), mistake, why]);
      return {
        question: `Who sits ${placeWord(k)} to the ${side} of ${X}?`,
        correct: N(t),
        errors: named(list.filter(([p]) => p !== x)),
        forbid: both(x, t),
        start: x,
        answerLine: `Counting ${k === 1 ? 'one seat' : `${numberWord(k)} seats`} from ${X} towards ${X}’s ${side} reaches ${N(t)}.`,
        hint: `With the order fixed, count from ${X} towards ${X}’s own ${side}.`,
      };
    }
    case 'attrkth': {
      const x = rng.int(0, n - 1);
      const t = kthP(x, side, k);
      if (t < 0 || t === x || A.attr === null || L.attr === null) return null;
      const attr = A.attr;
      const like = (p: number) => cap(L.values[attr[p] ?? -1] ?? '');
      const X = N(x);
      const flip = flipSlip(L, x, side);
      const list: [number, string, string, boolean?][] = [
        [kthP(x, other(side), k), flip.mistake, flip.why, true],
        [x, `Gave ${X}’s own ${L.attr.noun}.`, `The question asks about the person ${placeWord(k)} to the ${side} of ${X}, not about ${X}.`],
      ];
      for (const [kk, flipped, mistake, why] of countingSlips(k, side, X)) list.push([kthP(x, flipped ? other(side) : side, kk), mistake, why]);
      const tv = attr[t] ?? -1;
      return {
        question: `Which ${L.attr.noun} does the person who sits ${placeWord(k)} to the ${side} of ${X} like?`,
        correct: like(t),
        errors: list.filter(([p]) => p >= 0 && p !== t).map(([p, mistake, why, key]) => err(like(p), mistake, why, key === true ? true : undefined)),
        forbid: (c) => (c.t === 'attr' && c.a === t) || ((c.t === 'vkth' || c.t === 'vnext') && c.v === tv && c.b === x),
        start: x,
        answerLine: `${N(t)} sits ${placeWord(k)} to the ${side} of ${X} and likes ${L.values[tv] ?? ''}.`,
        hint: `First find who sits ${placeWord(k)} to ${X}’s ${side}, then what that person likes.`,
      };
    }
    case 'endpos': {
      const ref = L.kind === 'rows' ? rng.pick([0, L.k]) : 0;
      const f = L.face[ref] ?? 'north';
      const rowText = L.kind === 'rows' ? `row ${rowOf(L, ref)}` : 'the row';
      const fromEnd = (sd: Side, place: number) => person(kthFrom(L, ref, extremeSeat(L, seat(ref), sd, f), other(sd), place - 1));
      const t = fromEnd(side, k);
      if (t < 0) return null;
      const why =
        k === 1
          ? `The extreme ${side} end is the end seat itself on the people’s own ${side}.`
          : `${cap(ordinal(k))} from the ${side} end means ${betweenWords(k - 1)} nearer that end.`;
      const sideWhy =
        f === 'south'
          ? `These people face south, so their ${side} end is the ${side === 'right' ? 'west' : 'east'} end.`
          : `These people face north, so their ${side} end is the ${side === 'right' ? 'east' : 'west'} end.`;
      const list: [number, string, string, boolean?][] = [
        [fromEnd(other(side), k), f === 'south' ? `Took the ${side} end as if the people faced north, but they face south.` : `Counted from the ${other(side)} end instead of the ${side} end.`, sideWhy, true],
        [fromEnd(side, k + 1), `Went one seat too far in from the ${side} end.`, why],
        [fromEnd(other(side), k + 1), `Counted from the ${other(side)} end and went one seat too far.`, `${sideWhy} ${why}`],
      ];
      if (k >= 2) list.push([fromEnd(side, k - 1), `Stopped one seat short of the count from the ${side} end.`, why]);
      return {
        question: k === 1 ? `Who sits at the extreme ${side} end of ${rowText}?` : `Who sits ${ordinal(k)} from the ${side} end of ${rowText}?`,
        correct: N(t),
        errors: named(list),
        forbid: (c) => (c.t === 'extreme' || c.t === 'end') && c.a === t,
        start: t,
        answerLine: `${k === 1 ? 'At the extreme' : `${cap(ordinal(k))} from the`} ${side} end of ${rowText} sits ${N(t)}.`,
        hint: `Picture the people of ${rowText} facing ${faceName[f]} and find their own ${side} end.`,
      };
    }
    case 'position': {
      const x = rng.int(0, n - 1);
      let p = 1;
      while (kthP(x, side, p) >= 0) p += 1;
      if (2 * p === n + 1 || 2 * p === n + 2 || p < 2 || p > n - 1) return null;
      const X = N(x);
      const text = (v: number) => `${cap(ordinal(v))} from the ${side} end`;
      const f = L.face[x] ?? 'north';
      return {
        question: `What is ${X}’s position from the ${side} end of the row?`,
        correct: text(p),
        errors: [
          err(text(n + 1 - p), f === 'south' ? `Took the ${side} end as if the people faced north, but they face south.` : `Counted from the ${other(side)} end of the row.`, `${X} is ${ordinal(n + 1 - p)} from the ${other(side)} end, and ${ordinal(p)} from the ${side} end.`, true),
          err(text(p - 1), `Counted only the people to ${X}’s ${side}, leaving ${X} out.`, `${cap(betweenWords(p - 1))} to ${X}’s ${side}, and ${X}’s own seat is counted too, so ${X} is ${ordinal(p)}.`),
          err(text(n - p), `Counted the people on ${X}’s other side, leaving ${X} out.`, `${cap(betweenWords(n - p))} to ${X}’s ${other(side)}; the position from the ${side} end counts the seats on the ${side} side, ${X} included.`),
        ],
        forbid: (c) => (c.t === 'extreme' || c.t === 'end') && c.a === x,
        start: x,
        answerLine: `${cap(betweenWords(p - 1))} to ${X}’s ${side}, so ${X} is ${ordinal(p)} from the ${side} end.`,
        hint: `Count the seats from the ${side} end up to ${X}, counting the end seat as first.`,
      };
    }
    case 'count': {
      const [x, y] = rng.shuffle(Array.from({ length: n }, (_, i) => i)) as [number, number];
      const g = Math.abs(seat(x) - seat(y)) - 1;
      if (g < 1) return null;
      const X = N(x);
      const Y = N(y);
      const list: [number, string, string, boolean?][] = [
        [g + 1, `Subtracted the two places in the row, which counts one of ${X} and ${Y} as well.`, `The places of ${X} and ${Y} differ by ${g + 1}, but only the people strictly between them are counted, and there ${g === 1 ? 'is' : 'are'} ${peopleWord(g)}.`, true],
        [g + 2, `Counted ${X} and ${Y} themselves as well.`, `Only the people strictly between the two are counted.`],
        [n - 2 - g >= 1 ? n - 2 - g : -1, `Counted the people outside ${X} and ${Y}, not those between them.`, `${cap(betweenWords(n - 2 - g))} beyond the two of them; ${numberWord(g)} between.`],
      ];
      return {
        question: `How many people sit between ${X} and ${Y}?`,
        correct: String(g),
        errors: list.filter(([v]) => v >= 0).map(([v, mistake, why, key]) => err(String(v), mistake, why, key === true ? true : undefined)),
        forbid: both(x, y),
        start: x,
        answerLine: `${cap(betweenWords(g))} strictly between ${X} and ${Y}.`,
        hint: `Count only the people strictly between ${X} and ${Y}.`,
      };
    }
    case 'ccount': {
      const [x, y] = rng.shuffle(Array.from({ length: n }, (_, i) => i)) as [number, number];
      let steps = 1;
      while (kthP(x, side, steps) !== y) steps += 1;
      const g = steps - 1;
      if (g < 1 || n - 2 - g < 1 || g === n - 2 - g) return null;
      const X = N(x);
      const Y = N(y);
      const flip = flipSlip(L, x, side);
      const list: [number, string, string, boolean?][] = [
        [n - 2 - g, `Went round the other way, towards ${X}’s ${other(side)}.`, `Going towards ${X}’s ${side}, ${peopleWord(g)} sit between them; the other way round there ${n - 2 - g === 1 ? 'is' : 'are'} ${peopleWord(n - 2 - g)}. ${flip.why}`, true],
        [g + 1, `Counted ${Y} as well.`, `Only the people strictly between ${X} and ${Y} are counted.`],
        [g + 2, `Counted ${X} and ${Y} as well.`, `Only the people strictly between ${X} and ${Y} are counted.`],
        [n - 1 - g, `Went round the other way and counted ${Y} as well.`, `Going towards ${X}’s ${side}, ${betweenWords(g)} strictly between them.`],
      ];
      return {
        question: `Going round the table from ${X} towards ${X}’s ${side}, how many people sit between ${X} and ${Y}?`,
        correct: String(g),
        errors: list.map(([v, mistake, why, key]) => err(String(v), mistake, why, key === true ? true : undefined)),
        forbid: both(x, y),
        start: x,
        answerLine: `Going from ${X} towards ${X}’s ${side}, ${betweenWords(g)} before ${Y} is reached.`,
        hint: `Go round from ${X} one seat at a time towards ${X}’s own ${side} and stop at ${Y}.`,
      };
    }
    case 'facesside': {
      const x = rng.int(0, n - 1);
      const nb = kthP(x, side, 1);
      const nbFlip = kthP(x, other(side), 1);
      if (nb < 0 || nbFlip < 0) return null;
      const t = person(oppSeat(L, seat(nb)));
      const X = N(x);
      const flip = flipSlip(L, x, side);
      const list: [number, string, string, boolean?][] = [
        [person(oppSeat(L, seat(nbFlip))), flip.mistake, flip.why, true],
        [nb, `Stopped at ${N(nb)}, who sits immediately to the ${side} of ${X}.`, `The question asks who faces ${N(nb)}.`],
        [person(oppSeat(L, seat(x))), `Gave the person who faces ${X}, leaving out the step to ${X}’s ${side}.`, `First move to the person immediately to ${X}’s ${side}, ${N(nb)}, then look across.`],
      ];
      return {
        question: `Who faces the person who sits immediately to the ${side} of ${X}?`,
        correct: N(t),
        errors: named(list),
        forbid: (c) => both(x, t)(c) || both(nb, t)(c),
        start: x,
        answerLine: `${N(nb)} sits immediately to the ${side} of ${X}, and ${N(t)} faces ${N(nb)}.`,
        hint: `Find the person to ${X}’s own ${side} first, then look straight across.`,
      };
    }
    case 'oppkth': {
      const x = rng.int(0, n - 1);
      const r = person(oppSeat(L, seat(x)));
      const t = kthP(r, side, k);
      if (r < 0 || t < 0 || t === r) return null;
      const X = N(x);
      const R = N(r);
      const across = L.kind === 'rows' ? 'who faces' : 'sitting opposite';
      const flip = flipSlip(L, r, side);
      const list: [number, string, string, boolean?][] = [
        [kthP(r, other(side), k), flip.mistake, flip.why, true],
        [kthP(x, side, k), `Counted from ${X} instead of from ${R}, the person ${across} ${X}.`, `The count starts from ${R}, and goes towards ${R}’s own ${side}.`],
        [r, `Stopped at ${R}, the person ${across} ${X}.`, `The question asks for the person ${placeWord(k)} to the ${side} of ${R}.`],
      ];
      for (const [kk, flipped, mistake, why] of countingSlips(k, side, R)) list.push([kthP(r, flipped ? other(side) : side, kk), mistake, why]);
      return {
        question: `Who sits ${placeWord(k)} to the ${side} of the person ${across} ${X}?`,
        correct: N(t),
        errors: named(list.filter(([p]) => p !== t)),
        forbid: (c) => both(x, t)(c) || both(r, t)(c),
        start: r,
        answerLine: `${R} sits ${L.kind === 'rows' ? 'facing' : 'opposite'} ${X}, and ${N(t)} sits ${placeWord(k)} to the ${side} of ${R}.`,
        hint: `Find the person ${across} ${X}, then count towards that person’s own ${side}.`,
      };
    }
  }
}

// ---------------------------------------------------------------- conventions and hints

const OWN_VIEW = 'Left and right are each person’s own left and right, as that person faces.';
const KTH = '“Second to the right of X” is the second seat counted from X towards X’s right, so one person sits between them; “immediately to the right” is the very next seat.';
const TURNING = 'Only the order round the table matters: the same arrangement turned round the table counts as one.';
const BETWEEN = '“X sits between Y and Z, next to both” means Y and Z are X’s two neighbours.';
const STRICT = 'People “between” two others are those strictly between them; the two named people are not counted.';

function conventionsFor(s: Spec, L: Layout, clues: Clue[]): string[] {
  const out = [OWN_VIEW, KTH];
  if (L.kind !== 'row' && L.kind !== 'rows') out.push(TURNING);
  if (L.kind === 'rows') out.push('An end of a row is either end seat of that row.');
  if (clues.some((c) => c.t === 'between')) out.push(BETWEEN);
  if (s.ask === 'count' || s.ask === 'ccount' || clues.some((c) => c.t === 'gap')) out.push(STRICT);
  if (s.ask === 'position') out.push('A position is counted from the end named, the end seat being first.');
  return out;
}

function facingHint(L: Layout): string {
  if (L.kind === 'row') {
    return L.face[0] === 'south'
      ? 'Draw the row with north at the top of the page: these people face down the page, so their right is on your left.'
      : 'Draw the row with north at the top of the page: these people face up the page, so their left and right are your left and right.';
  }
  if (L.kind === 'rows') return 'Draw row 1 above row 2: row 2 faces up the page, so its right is your right; row 1 faces down, so its right is your left.';
  if (L.mixed) return 'Seen from above, going to the right is anticlockwise for someone facing the centre and clockwise for someone facing outward.';
  return L.face[0] === 'out'
    ? 'Seen from above, going to the right of someone facing away from the centre is clockwise.'
    : 'Seen from above, going to the right of someone facing the centre is anticlockwise.';
}

// ---------------------------------------------------------------- the template

export function puzzleTemplate(s: Spec): Template<McqQuestion> {
  const types = new Set(s.types);
  return {
    ...mcqMeta(s.name, s.concept, s.difficulty, s.version ?? 1),
    generate: withRetries((rng): McqBody | null => {
      const L = layoutFor(rng, s);
      const hidden: Arrangement = {
        seat: rng.pick(seatings(L)),
        attr: L.attr === null ? null : rng.pick(attributeOrders(L.n)),
      };
      const q = ask(rng, s, L, hidden);
      // The options must be workable before any clue is chosen: a key slip and three different wrong answers.
      if (q === null || !q.errors.some((e) => e.key === true && e.value !== q.correct)) return null;
      if (new Set(q.errors.map((e) => e.value).filter((v) => v !== q.correct)).size < 3) return null;
      const clues = chooseClues(rng, L, hidden, { types, minClues: s.clues[0], maxClues: s.clues[1], kMax: s.kMax, forbid: q.forbid });
      if (clues === null) return null;
      const text = [...setupText(L), ...cluesText(L, clues), q.question].join('\n');
      return textMcq(rng, {
        prompt: rich(text),
        conventions: conventionsFor(s, L, clues),
        hints: [
          facingHint(L),
          'Start from a clue that ties two people firmly together, such as one sitting next to, opposite or a fixed number of seats from another, and place the rest one clue at a time.',
          q.hint,
        ],
        working: [
          { title: 'The only arrangement', text: arrangementText(L, hidden, q.start) },
          { title: 'Answer', text: q.answerLine },
        ],
        explanation: `Only one arrangement fits all ${numberWord(clues.length)} clues. ${q.answerLine}`,
        correct: q.correct,
        errors: q.errors,
      });
    }, 30),
    verify(q) {
      try {
        if (q.options.length !== 4) return false;
        return checkPuzzle(q.prompt.text, answerText(q));
      } catch {
        return false;
      }
    },
  };
}
