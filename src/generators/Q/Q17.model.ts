/**
 * Q17 seating model used by the generators: seats by index, the clues as data, their text, and the
 * search that picks clues from a hidden arrangement until exactly one arrangement fits.
 *
 * Seats: a row is numbered 0 to n − 1 from west to east. Two rows of k: seats 0 to k − 1 are row 1
 * (facing south) and k to 2k − 1 are row 2 (facing north), each from west to east, and seat i of
 * row 1 faces seat i of row 2. Round tables are numbered clockwise as seen from above; for someone
 * facing the centre the right hand points anticlockwise (one seat down), and for someone facing out
 * it points clockwise.
 *
 * The verify of every template does not use this file: it reads the printed puzzle back in
 * `Q17.solve.ts`, which places the seats by coordinates and solves by brute force.
 */
import type { Rng } from '../rng';
import { cap, listText, numberWord, placeWord, type AttrSet, type Side } from './Q17.shared';

export type LayoutKind = 'row' | 'rows' | 'circle';
export type Face = 'north' | 'south' | 'in' | 'out';

export interface Layout {
  kind: LayoutKind;
  /** People, and seats. */
  n: number;
  /** Seats in each row for two rows; n otherwise. */
  k: number;
  /** Facing of each person. */
  face: Face[];
  /** Name of each person. */
  names: string[];
  /** The kind of thing liked, and the value of each attribute index, in an attribute puzzle. */
  attr: AttrSet | null;
  values: string[];
  /** Round table with people facing both ways. */
  mixed: boolean;
}

export interface Arrangement {
  /** Seat of each person. */
  seat: ArrayLike<number>;
  /** Attribute index of each person, or null. */
  attr: ArrayLike<number> | null;
}

export type Clue =
  | { t: 'kth'; a: number; b: number; side: Side; k: number }
  | { t: 'next'; a: number; b: number }
  | { t: 'notnext'; a: number; b: number }
  | { t: 'end'; a: number }
  | { t: 'notend'; a: number }
  | { t: 'extreme'; a: number; side: Side }
  | { t: 'gap'; a: number; b: number; m: number }
  | { t: 'opp'; a: number; b: number }
  | { t: 'between'; a: number; b: number; c: number }
  | { t: 'facesside'; a: number; b: number; side: Side }
  | { t: 'attr'; a: number; v: number }
  | { t: 'notattr'; a: number; v: number }
  | { t: 'vkth'; v: number; b: number; side: Side; k: number }
  | { t: 'vnext'; v: number; b: number }
  | { t: 'vend'; v: number };

export type ClueType = Clue['t'];

const NEGATIVE: ReadonlySet<ClueType> = new Set<ClueType>(['notnext', 'notend', 'notattr']);

// ---------------------------------------------------------------- geometry by index

/** +1 or −1: the seat-number step that a person's right hand points to. */
export const rightSign = (f: Face) => (f === 'north' || f === 'out' ? 1 : -1);

function move(L: Layout, seat: number, dir: number): number | null {
  if (L.kind === 'row') {
    const t = seat + dir;
    return t >= 0 && t < L.n ? t : null;
  }
  if (L.kind === 'rows') {
    const base = seat < L.k ? 0 : L.k;
    const t = seat + dir;
    return t >= base && t < base + L.k ? t : null;
  }
  return (seat + dir + L.n) % L.n;
}

/** The seat k places to the given side of a person in `seat`, or null past an end of a row. */
export function kthFrom(L: Layout, person: number, seat: number, side: Side, k: number): number | null {
  const face = L.face[person] ?? 'north';
  const dir = (side === 'right' ? 1 : -1) * rightSign(face);
  let s: number | null = seat;
  for (let i = 0; i < k && s !== null; i++) s = move(L, s, dir);
  return s;
}

/** The seat directly across from `seat` (the seat faced, in two rows). */
export function oppSeat(L: Layout, seat: number): number {
  if (L.kind === 'rows') return seat < L.k ? seat + L.k : seat - L.k;
  return (seat + L.n / 2) % L.n;
}

export function isEnd(L: Layout, seat: number): boolean {
  if (L.kind === 'row') return seat === 0 || seat === L.n - 1;
  if (L.kind === 'rows') return seat % L.k === 0 || seat % L.k === L.k - 1;
  return false;
}

export function adjacent(L: Layout, s: number, t: number): boolean {
  return move(L, s, 1) === t || move(L, s, -1) === t;
}

/** The end seat of a row (or of the person's row) on the given side, for people facing `face`. */
export function extremeSeat(L: Layout, rowOfSeat: number, side: Side, face: Face): number {
  const dir = (side === 'right' ? 1 : -1) * rightSign(face);
  if (L.kind === 'rows') {
    const base = rowOfSeat < L.k ? 0 : L.k;
    return dir > 0 ? base + L.k - 1 : base;
  }
  return dir > 0 ? L.n - 1 : 0;
}

/** Row number (1 or 2) of a person in two rows. */
export const rowOf = (L: Layout, person: number) => (person < L.k ? 1 : 2);

const holderOf = (attr: ArrayLike<number>, v: number) => {
  for (let i = 0; i < attr.length; i++) if (attr[i] === v) return i;
  return -1;
};

export function holds(L: Layout, c: Clue, A: Arrangement): boolean {
  const s = A.seat as Int8Array;
  const at = (p: number) => s[p] as number;
  switch (c.t) {
    case 'kth':
      return kthFrom(L, c.b, at(c.b), c.side, c.k) === at(c.a);
    case 'next':
      return adjacent(L, at(c.a), at(c.b));
    case 'notnext':
      return !adjacent(L, at(c.a), at(c.b));
    case 'end':
      return isEnd(L, at(c.a));
    case 'notend':
      return !isEnd(L, at(c.a));
    case 'extreme':
      return at(c.a) === extremeSeat(L, at(c.a), c.side, L.face[c.a] ?? 'north');
    case 'gap':
      return Math.abs(at(c.a) - at(c.b)) - 1 === c.m;
    case 'opp':
      return oppSeat(L, at(c.a)) === at(c.b);
    case 'between':
      return adjacent(L, at(c.a), at(c.b)) && adjacent(L, at(c.a), at(c.c));
    case 'facesside':
      return oppSeat(L, at(c.a)) === kthFrom(L, c.b, at(c.b), c.side, 1);
    case 'attr':
      return A.attr?.[c.a] === c.v;
    case 'notattr':
      return A.attr !== null && A.attr[c.a] !== c.v;
    case 'vkth': {
      if (A.attr === null) return false;
      const h = holderOf(A.attr, c.v);
      return h !== c.b && kthFrom(L, c.b, at(c.b), c.side, c.k) === at(h);
    }
    case 'vnext': {
      if (A.attr === null) return false;
      const h = holderOf(A.attr, c.v);
      return h !== c.b && adjacent(L, at(h), at(c.b));
    }
    case 'vend': {
      if (A.attr === null) return false;
      return isEnd(L, at(holderOf(A.attr, c.v)));
    }
  }
}

/** Every true clue of the allowed types about the hidden arrangement. */
export function trueClues(L: Layout, A: Arrangement, types: ReadonlySet<ClueType>, kMax: number): Clue[] {
  const out: Clue[] = [];
  const n = L.n;
  const sides: Side[] = ['left', 'right'];
  const add = (c: Clue) => {
    if (types.has(c.t) && holds(L, c, A)) out.push(c);
  };
  for (let a = 0; a < n; a++) {
    add({ t: 'end', a });
    add({ t: 'notend', a });
    for (const side of sides) add({ t: 'extreme', a, side });
    for (let b = 0; b < n; b++) {
      if (b === a) continue;
      for (let k = 1; k <= kMax; k++) for (const side of sides) add({ t: 'kth', a, b, side, k });
      if (L.kind === 'rows' && rowOf(L, a) !== rowOf(L, b)) for (const side of sides) add({ t: 'facesside', a, b, side });
      if (b > a) {
        if (L.kind !== 'rows' || rowOf(L, a) === rowOf(L, b)) {
          add({ t: 'next', a, b });
          add({ t: 'notnext', a, b });
        }
        if (L.kind === 'row') for (let m = 1; m <= 3; m++) add({ t: 'gap', a, b, m });
      }
      if (L.kind === 'rows' ? rowOf(L, a) === 1 && rowOf(L, b) === 2 : b > a) {
        if (L.kind === 'rows' || (L.kind === 'circle' && n % 2 === 0)) add({ t: 'opp', a, b });
      }
      for (let c = b + 1; c < n; c++) if (c !== a) add({ t: 'between', a, b, c });
    }
    if (A.attr !== null) {
      for (let v = 0; v < n; v++) {
        add({ t: 'attr', a, v });
        add({ t: 'notattr', a, v });
      }
    }
  }
  if (A.attr !== null) {
    for (let v = 0; v < n; v++) {
      add({ t: 'vend', v });
      for (let b = 0; b < n; b++) {
        for (let k = 1; k <= kMax; k++) for (const side of sides) add({ t: 'vkth', v, b, side, k });
        add({ t: 'vnext', v, b });
      }
    }
  }
  return out;
}

/** People named by a clue (attribute clues name the holder of the value as well). */
export function peopleIn(c: Clue, A: Arrangement): number[] {
  const holder = (v: number) => (A.attr === null ? -1 : holderOf(A.attr, v));
  switch (c.t) {
    case 'kth':
    case 'next':
    case 'notnext':
    case 'gap':
    case 'opp':
    case 'facesside':
      return [c.a, c.b];
    case 'between':
      return [c.a, c.b, c.c];
    case 'attr':
    case 'notattr':
      return [c.a];
    case 'vkth':
    case 'vnext':
      return [holder(c.v), c.b];
    case 'vend':
      return [holder(c.v)];
    default:
      return [c.a];
  }
}

// ---------------------------------------------------------------- arrangements to search

const permCache = new Map<string, Int8Array[]>();

/** Every assignment of people to seats in which person p takes a seat from allowed[p]. */
function assignments(allowed: number[][], seats: number): Int8Array[] {
  const out: Int8Array[] = [];
  const cur = new Int8Array(allowed.length);
  const used = new Array<boolean>(seats).fill(false);
  const go = (p: number) => {
    if (p === allowed.length) {
      out.push(cur.slice());
      return;
    }
    for (const s of allowed[p] ?? []) {
      if (used[s]) continue;
      used[s] = true;
      cur[p] = s;
      go(p + 1);
      used[s] = false;
    }
  };
  go(0);
  return out;
}

const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);

/** One arrangement of seats for each arrangement that differs other than by turning the table. */
export function seatings(L: Layout): Int8Array[] {
  const key = `${L.kind}:${L.n}:${L.k}`;
  const hit = permCache.get(key);
  if (hit) return hit;
  const all = range(0, L.n);
  let allowed: number[][];
  if (L.kind === 'rows') allowed = all.map((p) => (p < L.k ? range(0, L.k) : range(L.k, L.n)));
  else if (L.kind === 'row') allowed = all.map(() => all);
  else allowed = all.map((p) => (p === 0 ? [0] : all));
  const out = assignments(allowed, L.n);
  permCache.set(key, out);
  return out;
}

export function attributeOrders(n: number): Int8Array[] {
  const key = `attr:${n}`;
  const hit = permCache.get(key);
  if (hit) return hit;
  const all = range(0, n);
  const out = assignments(all.map(() => all), n);
  permCache.set(key, out);
  return out;
}

const arrCache = new Map<string, Arrangement[]>();

/** Every arrangement to search, with what each person likes in an attribute puzzle. */
export function arrangements(L: Layout): Arrangement[] {
  const key = `${L.kind}:${L.n}:${L.k}:${L.attr === null ? 0 : 1}`;
  const hit = arrCache.get(key);
  if (hit) return hit;
  const out: Arrangement[] = [];
  const P = L.attr === null ? [null] : attributeOrders(L.n);
  for (const seat of seatings(L)) for (const attr of P) out.push({ seat, attr });
  arrCache.set(key, out);
  return out;
}

// ---------------------------------------------------------------- choosing the clues

export interface PuzzleOptions {
  types: ReadonlySet<ClueType>;
  minClues: number;
  maxClues: number;
  kMax: number;
  /** Clues that would give the answer away. */
  forbid: (c: Clue) => boolean;
}

/**
 * Clues, all true of the hidden arrangement, that together leave exactly one arrangement (up to
 * turning a round table), with no clue that the others make unnecessary. Null when the clue count
 * falls outside the allowed range.
 */
export function chooseClues(rng: Rng, L: Layout, hidden: Arrangement, o: PuzzleOptions): Clue[] | null {
  const all = arrangements(L);

  const pool = trueClues(L, hidden, o.types, o.kMax).filter((c) => !o.forbid(c));
  const ordered = [...rng.shuffle(pool.filter((c) => !NEGATIVE.has(c.t))), ...rng.shuffle(pool.filter((c) => NEGATIVE.has(c.t)))];

  let cand: number[] = range(0, all.length);
  const chosen: Clue[] = [];
  /** The arrangements each chosen clue ruled out, in the order the clues were chosen. */
  const ruledOut: number[][] = [];
  for (const c of ordered) {
    if (cand.length === 1) break;
    if (chosen.length >= o.maxClues + 3) return null;
    const kept: number[] = [];
    const out: number[] = [];
    for (const idx of cand) (holds(L, c, all[idx] as Arrangement) ? kept : out).push(idx);
    if (out.length > 0 && kept.length > 0) {
      chosen.push(c);
      ruledOut.push(out);
      cand = kept;
    }
  }
  if (cand.length !== 1) return null;

  // Drop clues the others make unnecessary, taking them in the order chosen. Clue i is needed when
  // some arrangement breaks clue i and no other clue still kept. Such an arrangement passed every
  // clue before the one that first ruled it out, so it was ruled out by clue i or by a clue already
  // dropped; only those arrangements are checked.
  const dropped: number[] = [];
  const keptAfter = (i: number, from: number, a: Arrangement) =>
    chosen.every((c, j) => j <= from || j === i || dropped.includes(j) || holds(L, c, a));
  for (let i = 0; i < chosen.length; i++) {
    const clue = chosen[i] as Clue;
    const needed =
      (ruledOut[i] ?? []).some((idx) => keptAfter(i, i, all[idx] as Arrangement)) ||
      dropped.some((r) => (ruledOut[r] ?? []).some((idx) => !holds(L, clue, all[idx] as Arrangement) && keptAfter(i, r, all[idx] as Arrangement)));
    if (!needed) dropped.push(i);
  }
  const keep = chosen.length === 0 ? 0 : chosen.reduce((m, _, i) => (dropped.includes(i) ? m : m | (1 << i)), 0);
  const final = chosen.filter((_, i) => (keep & (1 << i)) !== 0);
  if (final.length < o.minClues || final.length > o.maxClues) return null;
  return final;
}

// ---------------------------------------------------------------- text

const rowName = (L: Layout, person: number) => (L.kind === 'rows' ? `row ${rowOf(L, person)}` : 'the row');

export function clueText(L: Layout, c: Clue): string {
  const N = (p: number) => L.names[p] ?? '';
  const V = (v: number) => L.values[v] ?? '';
  switch (c.t) {
    case 'kth':
      return `${N(c.a)} sits ${placeWord(c.k)} to the ${c.side} of ${N(c.b)}.`;
    case 'next':
      return `${N(c.a)} sits next to ${N(c.b)}.`;
    case 'notnext':
      return `${N(c.a)} does not sit next to ${N(c.b)}.`;
    case 'end':
      return `${N(c.a)} sits at one end of ${rowName(L, c.a)}.`;
    case 'notend':
      return `${N(c.a)} does not sit at either end of ${rowName(L, c.a)}.`;
    case 'extreme':
      return `${N(c.a)} sits at the extreme ${c.side} end of ${rowName(L, c.a)}.`;
    case 'gap':
      return `Exactly ${numberWord(c.m)} ${c.m === 1 ? 'person sits' : 'people sit'} between ${N(c.a)} and ${N(c.b)}.`;
    case 'opp':
      if (L.kind === 'rows') return `${N(c.a)} faces ${N(c.b)}.`;
      return `${N(c.a)} sits opposite ${N(c.b)}.`;
    case 'between':
      return `${N(c.a)} sits between ${N(c.b)} and ${N(c.c)}, next to both.`;
    case 'facesside':
      return `${N(c.a)} faces the person who sits immediately to the ${c.side} of ${N(c.b)}.`;
    case 'attr':
      return `${N(c.a)} likes ${V(c.v)}.`;
    case 'notattr':
      return `${N(c.a)} does not like ${V(c.v)}.`;
    case 'vkth':
      return `The person who likes ${V(c.v)} sits ${placeWord(c.k)} to the ${c.side} of ${N(c.b)}.`;
    case 'vnext':
      return `The person who likes ${V(c.v)} sits next to ${N(c.b)}.`;
    case 'vend':
      return `The person who likes ${V(c.v)} sits at one end of the row.`;
  }
}

/** The numbered clue lines. */
export function cluesText(L: Layout, clues: Clue[]): string[] {
  return clues.map((c, i) => `${i + 1}. ${clueText(L, c)}`);
}

const sorted = (xs: string[]) => [...xs].sort((a, b) => a.localeCompare(b));

/** The opening line(s) of the puzzle. */
export function setupText(L: Layout): string[] {
  const all = sorted(L.names);
  const count = cap(numberWord(L.n));
  let first: string;
  switch (L.kind) {
    case 'row':
      first = `${count} friends, ${listText(all)}, sit in a row, all facing ${L.face[0] ?? 'north'}.`;
      break;
    case 'rows': {
      const a = sorted(L.names.slice(0, L.k));
      const b = sorted(L.names.slice(L.k));
      first = `${count} colleagues sit in two rows of ${numberWord(L.k)}, each person directly facing one person in the other row. ${listText(a)} sit in row 1, facing south; ${listText(b)} sit in row 2, facing north.`;
      break;
    }
    case 'circle':
      if (L.mixed) {
        const inside = sorted(L.names.filter((_, p) => L.face[p] === 'in'));
        const outside = sorted(L.names.filter((_, p) => L.face[p] === 'out'));
        first = `${count} friends, ${listText(all)}, sit around a circular table. ${listText(inside)} face the centre; ${listText(outside)} face away from the centre.`;
      } else {
        first = `${count} friends, ${listText(all)}, sit around a circular table, all facing ${L.face[0] === 'out' ? 'away from the centre' : 'the centre'}.`;
      }
      break;
  }
  const lines = [first];
  if (L.attr !== null) lines.push(`Each of them likes a different ${L.attr.noun}: ${listText(L.values)}.`);
  return lines;
}

/** Person in each seat. */
export function occupants(L: Layout, A: Arrangement): number[] {
  const at = new Array<number>(L.n).fill(-1);
  for (let p = 0; p < L.n; p++) at[A.seat[p] ?? 0] = p;
  return at;
}

/** The arrangement in words, for the working. */
export function arrangementText(L: Layout, A: Arrangement, start: number): string {
  const at = occupants(L, A);
  const N = (p: number) => L.names[p] ?? '';
  if (L.kind === 'row') {
    const seats = range(0, L.n);
    const order = (L.face[0] === 'south' ? seats.reverse() : seats).map((s) => N(at[s] ?? -1));
    return withLikes(L, A, `From the left end of the row to the right end, as the people see it: ${order.join(', ')}.`);
  }
  if (L.kind === 'rows') {
    const row1 = range(0, L.k).reverse().map((s) => N(at[s] ?? -1));
    const row2 = range(L.k, L.n).map((s) => N(at[s] ?? -1));
    return withLikes(L, A, `Row 1, from its left end to its right end as its members see it: ${row1.join(', ')}. Row 2, the same way: ${row2.join(', ')}. The rows face each other, so the left end of row 1 faces the right end of row 2.`);
  }
  const from = A.seat[start] ?? 0;
  // The order is written the way of each person's right: seat - 1 for those facing the centre,
  // seat + 1 for those facing outward (and the centre-facing way at a table facing both ways).
  const step = L.mixed ? -1 : rightSign(L.face[0] ?? 'in');
  const order = range(0, L.n).map((i) => N(at[(from + step * i + L.n * 2) % L.n] ?? -1));
  const lead = L.mixed
    ? `Going round the table in the direction that is to the right for those facing the centre, starting from ${N(start)}`
    : `Going round the table to each person’s right, starting from ${N(start)}`;
  let text = `${lead}: ${order.join(', ')}, and back to ${N(start)}.`;
  if (L.mixed) text += ` ${listText(sorted(range(0, L.n).filter((p) => L.face[p] === 'out').map(N)))} face away from the centre, so their right is the other way round.`;
  return withLikes(L, A, text);
}

/** Adds what each person likes, in an attribute puzzle. */
function withLikes(L: Layout, A: Arrangement, text: string): string {
  if (L.attr === null || A.attr === null) return text;
  const attr = A.attr;
  return `${text} What each likes: ${range(0, L.n).map((p) => `${L.names[p] ?? ''}, ${L.values[attr[p] ?? 0] ?? ''}`).join('; ')}.`;
}
