/**
 * Q17 checker: reads a printed seating puzzle back from its words and solves it by brute force,
 * without the generator's seat numbering. Seats are placed by coordinates and every person gets a
 * facing direction; “to the right” is the neighbouring seat on the side of the person's right hand
 * (the facing direction turned a quarter turn clockwise, seen from above), and counting goes on
 * round the table or along the row in that same direction.
 *
 * `solve` tries every way of seating the people (one person held still at a round table, because
 * turning the whole table changes nothing), and every way of giving out the liked things, and
 * returns the arrangements that pass every clue. `answer` then answers the question line.
 */

type Vec = [number, number];

interface Seat {
  pos: Vec;
  /** Neighbouring seats (along the row, or round the table). */
  nbrs: number[];
  /** Facing direction of whoever sits here, for seats whose facing does not depend on the person. */
  face: Vec | null;
  row: number;
}

export interface Puzzle {
  kind: 'row' | 'rows' | 'circle';
  names: string[];
  seats: Seat[];
  /** Facing of each person at a mixed round table: true for facing the centre. */
  inward: boolean[] | null;
  outward: boolean;
  /** Row number each person must sit in (two rows). */
  rowOf: number[] | null;
  /** Seats the first named person may take at a round table (turning the table changes nothing). */
  firstSeats: number[] | null;
  noun: string | null;
  values: string[];
  clues: string[];
  question: string;
}

export interface Solution {
  seatOf: number[];
  likes: number[] | null;
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const PLACE: Record<string, number> = { immediately: 1, second: 2, third: 3, fourth: 4 };
const ORD = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];

const splitList = (s: string) => s.split(/, | and /).map((x) => x.trim());
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const samePos = (p: Vec, q: Vec) => near(p[0], q[0]) && near(p[1], q[1]);

function ring(points: Vec[]): Seat[] {
  const n = points.length;
  return points.map((pos, i) => ({ pos, nbrs: [(i + 1) % n, (i + n - 1) % n], face: null, row: 0 }));
}

function line(xs: number, y: number, face: Vec, row: number, offset: number): Seat[] {
  return Array.from({ length: xs }, (_, i) => ({
    pos: [i, y] as Vec,
    nbrs: [i - 1, i + 1].filter((j) => j >= 0 && j < xs).map((j) => j + offset),
    face,
    row,
  }));
}

/** Read the setup, clues and question of a puzzle. Throws on a line it cannot read. */
export function parse(text: string): Puzzle {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l !== '');
  const head = lines[0] ?? '';
  const clues = lines.filter((l) => /^\d+\. /.test(l)).map((l) => l.replace(/^\d+\. /, ''));
  const question = lines[lines.length - 1] ?? '';
  const attrLine = lines.find((l) => l.startsWith('Each of them likes a different '));
  let noun: string | null = null;
  let values: string[] = [];
  if (attrLine) {
    const m = /^Each of them likes a different (\w+): (.+)\.$/.exec(attrLine);
    if (!m) throw new Error('attribute line');
    noun = m[1] ?? '';
    values = splitList(m[2] ?? '');
  }

  const p: Puzzle = {
    kind: 'row', names: [], seats: [], inward: null, outward: false, rowOf: null, firstSeats: null, noun, values, clues, question,
  };
  if (head.includes('two rows of')) {
    const m = /sit in two rows of (\w+), each person directly facing one person in the other row\. (.+) sit in row 1, facing south; (.+) sit in row 2, facing north\.$/.exec(head);
    if (!m) throw new Error('rows setup');
    const k = WORDS.indexOf(m[1] ?? '');
    const a = splitList(m[2] ?? '');
    const b = splitList(m[3] ?? '');
    p.kind = 'rows';
    p.names = [...a, ...b];
    p.rowOf = [...a.map(() => 1), ...b.map(() => 2)];
    p.seats = [...line(k, 1, [0, -1], 1, 0), ...line(k, 0, [0, 1], 2, k)];
    return p;
  }
  const m = /^\w+ friends, (.+?), sit (in a row|around a circular table)/.exec(head);
  if (!m) throw new Error('setup');
  p.names = splitList(m[1] ?? '');
  const n = p.names.length;
  if (m[2] === 'in a row') {
    const f = /all facing (north|south)\.$/.exec(head)?.[1];
    if (!f) throw new Error('row facing');
    p.kind = 'row';
    p.seats = line(n, 0, f === 'north' ? [0, 1] : [0, -1], 0, 0);
    return p;
  }
  p.kind = 'circle';
  p.seats = ring(Array.from({ length: n }, (_, i) => {
    const t = Math.PI / 2 - (2 * Math.PI * i) / n;
    return [Math.cos(t), Math.sin(t)] as Vec;
  }));
  p.firstSeats = [0];
  if (head.includes('all facing away from the centre')) p.outward = true;
  else if (!head.includes('all facing the centre')) {
    const f = /\. (.+) face the centre; (.+) face away from the centre\.$/.exec(head);
    if (!f) throw new Error('mixed facing');
    const inside = new Set(splitList(f[1] ?? ''));
    p.inward = p.names.map((x) => inside.has(x));
  }
  return p;
}

// ---------------------------------------------------------------- geometry

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1];
/** A quarter turn clockwise, seen from above: the right hand of someone facing `f`. */
const rightHand = (f: Vec): Vec => [f[1], -f[0]];

function faceOf(P: Puzzle, person: number, seat: number): Vec {
  const s = P.seats[seat] as Seat;
  if (s.face) return s.face;
  // A round table: towards the centre is minus the position.
  const toCentre: Vec = [-s.pos[0], -s.pos[1]];
  const inward = P.inward ? P.inward[person] === true : !P.outward;
  return inward ? toCentre : [-toCentre[0], -toCentre[1]];
}

/** Seat k places to the side of whoever sits in `seat`, or -1 past the end of a row. */
function walk(P: Puzzle, person: number, seat: number, side: 'left' | 'right', k: number): number {
  const r = rightHand(faceOf(P, person, seat));
  const dir: Vec = side === 'right' ? r : [-r[0], -r[1]];
  const here = P.seats[seat] as Seat;
  const first = here.nbrs.find((nb) => dot(sub((P.seats[nb] as Seat).pos, here.pos), dir) > 1e-9);
  if (first === undefined) return -1;
  let prev = seat;
  let cur = first;
  for (let i = 1; i < k; i++) {
    const next = (P.seats[cur] as Seat).nbrs.find((nb) => nb !== prev);
    if (next === undefined) return -1;
    prev = cur;
    cur = next;
  }
  return cur;
}

function opposite(P: Puzzle, seat: number): number {
  const s = (P.seats[seat] as Seat).pos;
  const target: Vec = P.kind === 'rows' ? [s[0], 1 - s[1]] : [-s[0], -s[1]];
  return P.seats.findIndex((x) => samePos(x.pos, target));
}

const isRowEnd = (P: Puzzle, seat: number) => (P.seats[seat] as Seat).nbrs.length === 1;
const touching = (P: Puzzle, s: number, t: number) => (P.seats[s] as Seat).nbrs.includes(t);

/** The seat at the given end of a row (row 0 is the single row), for the people of that row. */
function endSeat(P: Puzzle, row: number, side: 'left' | 'right'): number {
  return P.seats.findIndex((s, i) => {
    if (s.row !== row || s.face === null) return false;
    const r = rightHand(s.face);
    const dir: Vec = side === 'right' ? r : [-r[0], -r[1]];
    return !s.nbrs.some((nb) => dot(sub((P.seats[nb] as Seat).pos, (P.seats[i] as Seat).pos), dir) > 1e-9);
  });
}

// ---------------------------------------------------------------- clues

type Check = { people: number[]; usesLikes: boolean; test: (seat: number[], likes: number[] | null) => boolean };

function compile(P: Puzzle, text: string): Check {
  const who = (s: string | undefined) => {
    const i = P.names.indexOf(s ?? '');
    if (i < 0) throw new Error(`unknown name ${s ?? ''}`);
    return i;
  };
  const val = (s: string | undefined) => {
    const i = P.values.indexOf(s ?? '');
    if (i < 0) throw new Error(`unknown value ${s ?? ''}`);
    return i;
  };
  const rowNo = (s: string | undefined) => (s === 'the row' ? 0 : Number((s ?? '').replace('row ', '')));
  const holder = (likes: number[] | null, v: number) => (likes ?? []).indexOf(v);
  let m: RegExpExecArray | null;
  const seatOnly = (people: number[], test: (seat: number[]) => boolean): Check => ({ people, usesLikes: false, test: (s) => test(s) });
  const withLikes = (people: number[], test: (seat: number[], likes: number[]) => boolean): Check => ({
    people,
    usesLikes: true,
    test: (s, l) => l !== null && test(s, l),
  });
  const at = (seat: number[], p: number) => seat[p] ?? -1;

  if ((m = /^The person who likes (.+) sits (immediately|second|third) to the (left|right) of (\w+)\.$/.exec(text))) {
    const v = val(m[1]); const k = PLACE[m[2] ?? ''] ?? 0; const side = m[3] as 'left' | 'right'; const b = who(m[4]);
    return withLikes([b], (s, l) => { const h = holder(l, v); return h !== b && walk(P, b, at(s, b), side, k) === at(s, h); });
  }
  if ((m = /^The person who likes (.+) sits next to (\w+)\.$/.exec(text))) {
    const v = val(m[1]); const b = who(m[2]);
    return withLikes([b], (s, l) => { const h = holder(l, v); return h !== b && touching(P, at(s, h), at(s, b)); });
  }
  if ((m = /^The person who likes (.+) sits at one end of the row\.$/.exec(text))) {
    const v = val(m[1]);
    return withLikes([], (s, l) => isRowEnd(P, at(s, holder(l, v))));
  }
  if ((m = /^(\w+) does not like (.+)\.$/.exec(text))) {
    const a = who(m[1]); const v = val(m[2]);
    return withLikes([a], (_s, l) => l[a] !== v);
  }
  if ((m = /^(\w+) likes (.+)\.$/.exec(text))) {
    const a = who(m[1]); const v = val(m[2]);
    return withLikes([a], (_s, l) => l[a] === v);
  }
  if ((m = /^(\w+) faces the person who sits immediately to the (left|right) of (\w+)\.$/.exec(text))) {
    const a = who(m[1]); const side = m[2] as 'left' | 'right'; const b = who(m[3]);
    return seatOnly([a, b], (s) => { const t = walk(P, b, at(s, b), side, 1); return t >= 0 && opposite(P, at(s, a)) === t; });
  }
  if ((m = /^(\w+) faces (\w+)\.$/.exec(text))) {
    const a = who(m[1]); const b = who(m[2]);
    return seatOnly([a, b], (s) => opposite(P, at(s, a)) === at(s, b));
  }
  if ((m = /^(\w+) sits (immediately|second|third) to the (left|right) of (\w+)\.$/.exec(text))) {
    const a = who(m[1]); const k = PLACE[m[2] ?? ''] ?? 0; const side = m[3] as 'left' | 'right'; const b = who(m[4]);
    return seatOnly([a, b], (s) => walk(P, b, at(s, b), side, k) === at(s, a));
  }
  if ((m = /^(\w+) sits between (\w+) and (\w+), next to both\.$/.exec(text))) {
    const a = who(m[1]); const b = who(m[2]); const c = who(m[3]);
    return seatOnly([a, b, c], (s) => touching(P, at(s, a), at(s, b)) && touching(P, at(s, a), at(s, c)));
  }
  if ((m = /^(\w+) sits next to (\w+)\.$/.exec(text))) {
    const a = who(m[1]); const b = who(m[2]);
    return seatOnly([a, b], (s) => touching(P, at(s, a), at(s, b)));
  }
  if ((m = /^(\w+) does not sit next to (\w+)\.$/.exec(text))) {
    const a = who(m[1]); const b = who(m[2]);
    return seatOnly([a, b], (s) => !touching(P, at(s, a), at(s, b)));
  }
  if ((m = /^(\w+) sits at the extreme (left|right) end of (the row|row [12])\.$/.exec(text))) {
    const a = who(m[1]); const side = m[2] as 'left' | 'right'; const row = rowNo(m[3]);
    const e = endSeat(P, row, side);
    return seatOnly([a], (s) => at(s, a) === e);
  }
  if ((m = /^(\w+) sits at one end of (the row|row [12])\.$/.exec(text))) {
    const a = who(m[1]); const row = rowNo(m[2]);
    return seatOnly([a], (s) => (P.seats[at(s, a)] as Seat).row === row && isRowEnd(P, at(s, a)));
  }
  if ((m = /^(\w+) does not sit at either end of (the row|row [12])\.$/.exec(text))) {
    const a = who(m[1]); const row = rowNo(m[2]);
    return seatOnly([a], (s) => (P.seats[at(s, a)] as Seat).row === row && !isRowEnd(P, at(s, a)));
  }
  if ((m = /^Exactly (\w+) (?:person sits|people sit) between (\w+) and (\w+)\.$/.exec(text))) {
    const g = WORDS.indexOf(m[1] ?? ''); const a = who(m[2]); const b = who(m[3]);
    return seatOnly([a, b], (s) => {
      const xa = (P.seats[at(s, a)] as Seat).pos[0]; const xb = (P.seats[at(s, b)] as Seat).pos[0];
      return P.seats.filter((q) => q.pos[0] > Math.min(xa, xb) + 1e-9 && q.pos[0] < Math.max(xa, xb) - 1e-9).length === g;
    });
  }
  if ((m = /^(\w+) sits opposite (\w+)\.$/.exec(text))) {
    const a = who(m[1]); const b = who(m[2]);
    return seatOnly([a, b], (s) => opposite(P, at(s, a)) === at(s, b));
  }
  throw new Error(`cannot read clue: ${text}`);
}

/** Every arrangement that passes all the clues; stops once `limit` are found. */
export function solve(P: Puzzle, limit = 2): Solution[] {
  const checks = P.clues.map((c) => compile(P, c));
  const n = P.names.length;
  const seatChecks = checks.filter((c) => !c.usesLikes);
  const likeChecks = checks.filter((c) => c.usesLikes);
  // A seat check runs as soon as the last person it names has a seat.
  const byPerson: Check[][] = Array.from({ length: n }, () => []);
  for (const c of seatChecks) byPerson[c.people.length === 0 ? n - 1 : Math.max(...c.people)]?.push(c);

  const out: Solution[] = [];
  const seat = new Array<number>(n).fill(-1);
  const used = new Array<boolean>(P.seats.length).fill(false);
  const likes = new Array<number>(n).fill(-1);
  const taken = new Array<boolean>(n).fill(false);

  const giveLikes = (p: number) => {
    if (out.length >= limit) return;
    if (p === n) {
      if (likeChecks.every((c) => c.test(seat, likes))) out.push({ seatOf: [...seat], likes: [...likes] });
      return;
    }
    for (let v = 0; v < n; v++) {
      if (taken[v]) continue;
      taken[v] = true;
      likes[p] = v;
      giveLikes(p + 1);
      taken[v] = false;
    }
  };
  const place = (p: number) => {
    if (out.length >= limit) return;
    if (p === n) {
      if (P.noun === null) out.push({ seatOf: [...seat], likes: null });
      else giveLikes(0);
      return;
    }
    for (let s = 0; s < P.seats.length; s++) {
      if (used[s]) continue;
      if (p === 0 && P.firstSeats && !P.firstSeats.includes(s)) continue;
      if (P.rowOf && (P.seats[s] as Seat).row !== P.rowOf[p]) continue;
      used[s] = true;
      seat[p] = s;
      if ((byPerson[p] ?? []).every((c) => c.test(seat, null))) place(p + 1);
      used[s] = false;
      seat[p] = -1;
    }
  };
  place(0);
  return out;
}

// ---------------------------------------------------------------- the question

/** The answer to the question line, as the correct option reads. */
export function answer(P: Puzzle, S: Solution, question = P.question): string {
  const who = (s: string | undefined) => {
    const i = P.names.indexOf(s ?? '');
    if (i < 0) throw new Error(`unknown name ${s ?? ''}`);
    return i;
  };
  const at = (p: number) => S.seatOf[p] ?? -1;
  const inSeat = (seat: number) => P.names[S.seatOf.indexOf(seat)] ?? '?';
  const rowNo = (s: string | undefined) => (s === 'the row' ? 0 : Number((s ?? '').replace('row ', '')));
  let m: RegExpExecArray | null;

  if ((m = /^Who sits (immediately|second|third) to the (left|right) of the person (?:who faces|sitting opposite) (\w+)\?$/.exec(question))) {
    const o = opposite(P, at(who(m[3])));
    const ref = S.seatOf.indexOf(o);
    return inSeat(walk(P, ref, o, m[2] as 'left' | 'right', PLACE[m[1] ?? ''] ?? 0));
  }
  if ((m = /^Who sits (immediately|second|third) to the (left|right) of (\w+)\?$/.exec(question))) {
    const x = who(m[3]);
    return inSeat(walk(P, x, at(x), m[2] as 'left' | 'right', PLACE[m[1] ?? ''] ?? 0));
  }
  if ((m = /^Who sits at the extreme (left|right) end of (the row|row [12])\?$/.exec(question))) {
    return inSeat(endSeat(P, rowNo(m[2]), m[1] as 'left' | 'right'));
  }
  if ((m = /^Who sits (second|third) from the (left|right) end of (the row|row [12])\?$/.exec(question))) {
    const side = m[2] as 'left' | 'right';
    const row = rowNo(m[3]);
    const e = endSeat(P, row, side);
    const opp = side === 'left' ? 'right' : 'left';
    return inSeat(walk(P, S.seatOf.indexOf(e), e, opp, (PLACE[m[1] ?? ''] ?? 0) - 1));
  }
  if ((m = /^What is (\w+)’s position from the (left|right) end of the row\?$/.exec(question))) {
    const x = who(m[1]);
    const side = m[2] as 'left' | 'right';
    let place = 1;
    let s = at(x);
    while ((s = walk(P, x, s, side, 1)) >= 0) place += 1;
    const word = ORD[place] ?? '';
    return `${word.charAt(0).toUpperCase()}${word.slice(1)} from the ${side} end`;
  }
  if ((m = /^How many people sit between (\w+) and (\w+)\?$/.exec(question))) {
    const xa = (P.seats[at(who(m[1]))] as Seat).pos[0];
    const xb = (P.seats[at(who(m[2]))] as Seat).pos[0];
    return String(Math.abs(xa - xb) - 1);
  }
  if ((m = /^Going round the table from (\w+) towards (\w+)’s (left|right), how many people sit between (\w+) and (\w+)\?$/.exec(question))) {
    const x = who(m[1]);
    const y = who(m[5]);
    let count = 0;
    for (let k = 1; k < P.names.length; k++) {
      if (walk(P, x, at(x), m[3] as 'left' | 'right', k) === at(y)) return String(count);
      count += 1;
    }
    throw new Error('not found');
  }
  if ((m = /^Who faces the person who sits immediately to the (left|right) of (\w+)\?$/.exec(question))) {
    const x = who(m[2]);
    return inSeat(opposite(P, walk(P, x, at(x), m[1] as 'left' | 'right', 1)));
  }
  if ((m = /^Who faces (\w+)\?$/.exec(question))) {
    return inSeat(opposite(P, at(who(m[1]))));
  }
  if ((m = /^Which (\w+) does the person who sits (immediately|second|third) to the (left|right) of (\w+) like\?$/.exec(question))) {
    const x = who(m[4]);
    const s = walk(P, x, at(x), m[3] as 'left' | 'right', PLACE[m[2] ?? ''] ?? 0);
    const v = P.values[S.likes?.[S.seatOf.indexOf(s)] ?? -1] ?? '?';
    return v.charAt(0).toUpperCase() + v.slice(1);
  }
  throw new Error(`cannot read question: ${question}`);
}

/** True when the printed puzzle has exactly one arrangement and the marked answer follows from it. */
export function checkPuzzle(text: string, marked: string): boolean {
  const P = parse(text);
  const found = solve(P, 2);
  return found.length === 1 && answer(P, found[0] as Solution) === marked;
}
