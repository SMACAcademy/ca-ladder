/**
 * Q17 examiner probe. An independent reading of each printed puzzle: the setup, the numbered clues
 * and the question are read back from the words alone (none of the generator or of Q17.solve.ts is
 * used), every seating is tried, and the probe checks that
 *
 * - exactly one seating fits (one person held still at a round table, since turning the table
 *   changes nothing; a reflection is a different seating, because it swaps everyone's left and right);
 * - every clue is needed (some seating breaks that clue alone);
 * - the marked option is what that one seating gives, and the key slip is the answer for the other
 *   side (or the other way round the table);
 * - each counting slip is the exact answer of the count it names.
 *
 * Geometry here is numbered differently from the generator on purpose: round-table seats go
 * anticlockwise seen from above, so for someone facing the centre the right hand is seat + 1.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q17';
import { pack } from '@/content/Q/Q17.pack';

type Side = 'left' | 'right';
const PLACE: Record<string, number> = { immediately: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
const ORD = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const list = (s: string) => s.split(/, | and /).map((x) => x.trim());

interface P {
  kind: 'row' | 'rows' | 'circle';
  names: string[];
  n: number;
  k: number;
  /** +1 or -1: seat step of each person's right hand (rows and row: fixed by row). */
  rightOf: (person: number, seat: number) => number;
  rowOfPerson: number[] | null;
  values: string[];
  noun: string | null;
  clues: string[];
  question: string;
}

function parse(text: string): P {
  const lines = text.split('\n');
  const head = lines[0] ?? '';
  const clues = lines.filter((l) => /^\d+\. /.test(l)).map((l) => l.replace(/^\d+\. /, ''));
  const question = lines[lines.length - 1] ?? '';
  let values: string[] = [];
  let noun: string | null = null;
  const al = lines.find((l) => l.startsWith('Each of them likes'));
  if (al) {
    const m = /^Each of them likes a different (\w+): (.+)\.$/.exec(al);
    if (!m) throw new Error(al);
    noun = m[1] ?? null;
    values = list(m[2] ?? '');
  }
  let m = /^\w+ friends, (.+), sit in a row, all facing (north|south)\.$/.exec(head);
  if (m) {
    const names = list(m[1] ?? '');
    const r = m[2] === 'north' ? 1 : -1; // seats numbered west to east
    return { kind: 'row', names, n: names.length, k: names.length, rightOf: () => r, rowOfPerson: null, values, noun, clues, question };
  }
  m = /^\w+ colleagues sit in two rows of (\w+), each person directly facing one person in the other row\. (.+) sit in row 1, facing south; (.+) sit in row 2, facing north\.$/.exec(head);
  if (m) {
    const r1 = list(m[2] ?? '');
    const r2 = list(m[3] ?? '');
    const names = [...r1, ...r2];
    const k = r1.length;
    // row 1 seats 0..k-1 west to east, facing south; row 2 seats k..2k-1 west to east, facing north;
    // seat i faces seat i + k.
    return { kind: 'rows', names, n: names.length, k, rightOf: (_p, s) => (s < k ? -1 : 1), rowOfPerson: names.map((_, i) => (i < k ? 1 : 2)), values, noun, clues, question };
  }
  m = /^\w+ friends, (.+), sit around a circular table, all facing (the centre|away from the centre)\.$/.exec(head);
  if (m) {
    const names = list(m[1] ?? '');
    const r = m[2] === 'the centre' ? 1 : -1;
    return { kind: 'circle', names, n: names.length, k: names.length, rightOf: () => r, rowOfPerson: null, values, noun, clues, question };
  }
  throw new Error(`setup not read: ${head}`);
}

/** Seat k places to the side of a person, or -1 past the end of a row. */
function kth(p: P, person: number, seat: number, side: Side, k: number): number {
  const d = p.rightOf(person, seat) * (side === 'right' ? 1 : -1);
  if (p.kind === 'circle') return (((seat + d * k) % p.n) + p.n) % p.n;
  const lo = p.kind === 'rows' ? (seat < p.k ? 0 : p.k) : 0;
  const hi = p.kind === 'rows' ? lo + p.k - 1 : p.n - 1;
  const t = seat + d * k;
  return t >= lo && t <= hi ? t : -1;
}
const adj = (p: P, s: number, t: number) => kth(p, -1, s, 'right', 1) === t || kth(p, -1, s, 'left', 1) === t;
const across = (p: P, s: number) => (p.kind === 'rows' ? (s < p.k ? s + p.k : s - p.k) : p.n % 2 === 0 ? (s + p.n / 2) % p.n : -1);
const isEnd = (p: P, s: number) => (p.kind === 'row' ? s === 0 || s === p.n - 1 : p.kind === 'rows' ? s % p.k === 0 || s % p.k === p.k - 1 : false);

type Seating = { seat: number[]; like: number[] | null; who: number[] };
type Check = (z: Seating) => boolean;

function clueCheck(p: P, c: string): Check {
  const I = (nm: string) => {
    const i = p.names.indexOf(nm);
    if (i < 0) throw new Error(`name ${nm} in ${c}`);
    return i;
  };
  const V = (v: string) => {
    const i = p.values.indexOf(v);
    if (i < 0) throw new Error(`value ${v} in ${c}`);
    return i;
  };
  const holder = (z: Seating, v: number) => (z.like ?? []).indexOf(v);
  let m: RegExpExecArray | null;
  if ((m = /^(\w+) sits (immediately|second|third|fourth|fifth) to the (left|right) of (\w+)\.$/.exec(c))) {
    const a = I(m[1]!), b = I(m[4]!), k = PLACE[m[2]!]!, sd = m[3] as Side;
    return (z) => kth(p, b, z.seat[b]!, sd, k) === z.seat[a];
  }
  if ((m = /^The person who likes (\w+) sits (immediately|second|third|fourth|fifth) to the (left|right) of (\w+)\.$/.exec(c))) {
    const v = V(m[1]!), b = I(m[4]!), k = PLACE[m[2]!]!, sd = m[3] as Side;
    return (z) => kth(p, b, z.seat[b]!, sd, k) === z.seat[holder(z, v)];
  }
  if ((m = /^(\w+) sits next to (\w+)\.$/.exec(c))) {
    const a = I(m[1]!), b = I(m[2]!);
    return (z) => adj(p, z.seat[a]!, z.seat[b]!);
  }
  if ((m = /^The person who likes (\w+) sits next to (\w+)\.$/.exec(c))) {
    const v = V(m[1]!), b = I(m[2]!);
    return (z) => adj(p, z.seat[holder(z, v)]!, z.seat[b]!);
  }
  if ((m = /^(\w+) does not sit next to (\w+)\.$/.exec(c))) {
    const a = I(m[1]!), b = I(m[2]!);
    return (z) => !adj(p, z.seat[a]!, z.seat[b]!);
  }
  if ((m = /^(\w+) sits at one end of (the row|row 1|row 2)\.$/.exec(c))) {
    const a = I(m[1]!);
    return (z) => isEnd(p, z.seat[a]!);
  }
  if ((m = /^The person who likes (\w+) sits at one end of the row\.$/.exec(c))) {
    const v = V(m[1]!);
    return (z) => isEnd(p, z.seat[holder(z, v)]!);
  }
  if ((m = /^(\w+) does not sit at either end of (the row|row 1|row 2)\.$/.exec(c))) {
    const a = I(m[1]!);
    return (z) => !isEnd(p, z.seat[a]!);
  }
  if ((m = /^(\w+) sits at the extreme (left|right) end of (the row|row 1|row 2)\.$/.exec(c))) {
    const a = I(m[1]!), sd = m[2] as Side;
    return (z) => kth(p, a, z.seat[a]!, sd, 1) === -1;
  }
  if ((m = /^Exactly (\w+) (?:person sits|people sit) between (\w+) and (\w+)\.$/.exec(c))) {
    if (p.kind !== 'row') throw new Error(`gap at a table: ${c}`);
    const g = NUM.indexOf(m[1]!), a = I(m[2]!), b = I(m[3]!);
    return (z) => Math.abs(z.seat[a]! - z.seat[b]!) - 1 === g;
  }
  if ((m = /^(\w+) faces (\w+)\.$/.exec(c))) {
    const a = I(m[1]!), b = I(m[2]!);
    return (z) => across(p, z.seat[a]!) === z.seat[b];
  }
  if ((m = /^(\w+) sits opposite (\w+)\.$/.exec(c))) {
    const a = I(m[1]!), b = I(m[2]!);
    return (z) => across(p, z.seat[a]!) === z.seat[b];
  }
  if ((m = /^(\w+) sits between (\w+) and (\w+), next to both\.$/.exec(c))) {
    const a = I(m[1]!), b = I(m[2]!), d = I(m[3]!);
    return (z) => adj(p, z.seat[a]!, z.seat[b]!) && adj(p, z.seat[a]!, z.seat[d]!);
  }
  if ((m = /^(\w+) faces the person who sits immediately to the (left|right) of (\w+)\.$/.exec(c))) {
    const a = I(m[1]!), sd = m[2] as Side, b = I(m[3]!);
    return (z) => {
      const t = kth(p, b, z.seat[b]!, sd, 1);
      return t >= 0 && across(p, z.seat[a]!) === t;
    };
  }
  if ((m = /^(\w+) likes (\w+)\.$/.exec(c))) {
    const a = I(m[1]!), v = V(m[2]!);
    return (z) => z.like![a] === v;
  }
  if ((m = /^(\w+) does not like (\w+)\.$/.exec(c))) {
    const a = I(m[1]!), v = V(m[2]!);
    return (z) => z.like![a] !== v;
  }
  throw new Error(`clue not read: ${c}`);
}

function perms(xs: number[]): number[][] {
  if (xs.length <= 1) return [xs.slice()];
  const out: number[][] = [];
  xs.forEach((x, i) => {
    for (const r of perms([...xs.slice(0, i), ...xs.slice(i + 1)])) out.push([x, ...r]);
  });
  return out;
}
const permMemo = new Map<string, number[][]>();
const permsOf = (xs: number[]) => {
  const key = xs.join(',');
  let v = permMemo.get(key);
  if (!v) permMemo.set(key, (v = perms(xs)));
  return v;
};
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);

function* seatings(p: P): Generator<Seating> {
  const likes = p.noun === null ? [null] : permsOf(range(0, p.n));
  let seatLists: number[][];
  if (p.kind === 'rows') {
    const a = permsOf(range(0, p.k));
    const b = permsOf(range(p.k, p.n));
    seatLists = [];
    for (const x of a) for (const y of b) seatLists.push([...x, ...y]);
  } else if (p.kind === 'circle') {
    seatLists = permsOf(range(1, p.n)).map((r) => [0, ...r]);
  } else seatLists = permsOf(range(0, p.n));
  for (const seat of seatLists) {
    const who = new Array<number>(p.n);
    seat.forEach((s, i) => (who[s] = i));
    for (const like of likes) yield { seat, like, who };
  }
}

interface Result {
  p: P;
  count: number;
  sol: Seating | null;
  needed: boolean[];
}

function solveText(text: string): Result {
  const p = parse(text);
  const checks = p.clues.map((c) => clueCheck(p, c));
  let count = 0;
  let sol: Seating | null = null;
  const needed = checks.map(() => false);
  for (const z of seatings(p)) {
    let fails = 0;
    let which = -1;
    for (let i = 0; i < checks.length && fails < 2; i++) {
      if (!checks[i]!(z)) {
        fails++;
        which = i;
      }
    }
    if (fails === 0) {
      count++;
      sol = { seat: z.seat.slice(), like: z.like?.slice() ?? null, who: z.who.slice() };
    } else if (fails === 1) needed[which] = true;
  }
  return { p, count, sol, needed };
}

/** Answer of a question line on a seating; also used for the slips, with the side or count changed. */
function answerOf(p: P, z: Seating, q: string): string {
  const I = (nm: string) => p.names.indexOf(nm);
  const N = (s: number) => (s < 0 ? '' : (p.names[z.who[s]!] ?? ''));
  let m: RegExpExecArray | null;
  if ((m = /^Who sits (immediately|second|third|fourth|fifth) to the (left|right) of (\w+)\?$/.exec(q))) {
    const x = I(m[3]!);
    return N(kth(p, x, z.seat[x]!, m[2] as Side, PLACE[m[1]!]!));
  }
  if ((m = /^Who sits (immediately|second|third|fourth|fifth) to the (left|right) of the person (?:sitting opposite|who faces) (\w+)\?$/.exec(q))) {
    const x = I(m[3]!);
    const s = across(p, z.seat[x]!);
    const r = z.who[s]!;
    return N(kth(p, r, s, m[2] as Side, PLACE[m[1]!]!));
  }
  if ((m = /^Who faces the person who sits immediately to the (left|right) of (\w+)\?$/.exec(q))) {
    const x = I(m[2]!);
    const t = kth(p, x, z.seat[x]!, m[1] as Side, 1);
    return t < 0 ? '' : N(across(p, t));
  }
  if ((m = /^Who sits at the extreme (left|right) end of (the row|row 1|row 2)\?$/.exec(q)) || (m = /^Who sits (\w+) from the (left|right) end of (the row|row 1|row 2)\?$/.exec(q))) {
    const ext = q.includes('extreme');
    const sd = (ext ? m[1] : m[2]) as Side;
    const which = ext ? m[2]! : m[3]!;
    const place = ext ? 1 : ORD.indexOf(m[1]!);
    const lo = which === 'row 2' ? p.k : 0;
    const seatsOfRow = p.kind === 'rows' ? range(lo, lo + p.k) : range(0, p.n);
    const end = seatsOfRow.find((s) => kth(p, z.who[s]!, s, sd, 1) === -1)!;
    const other: Side = sd === 'left' ? 'right' : 'left';
    return N(kth(p, z.who[end]!, end, other, place - 1));
  }
  if ((m = /^What is (\w+)’s position from the (left|right) end of the row\?$/.exec(q))) {
    const x = I(m[1]!);
    let k = 1;
    while (kth(p, x, z.seat[x]!, m[2] as Side, k) >= 0) k++;
    return `${ORD[k]![0]!.toUpperCase()}${ORD[k]!.slice(1)} from the ${m[2]} end`;
  }
  if ((m = /^How many people sit between (\w+) and (\w+)\?$/.exec(q))) {
    return String(Math.abs(z.seat[I(m[1]!)]! - z.seat[I(m[2]!)]!) - 1);
  }
  if ((m = /^Going round the table from (\w+) towards \w+’s (left|right), how many people sit between (\w+) and (\w+)\?$/.exec(q))) {
    const x = I(m[1]!), y = I(m[4]!);
    let k = 1;
    while (kth(p, x, z.seat[x]!, m[2] as Side, k) !== z.seat[y]) k++;
    return String(k - 1);
  }
  if ((m = /^Which (\w+) does the person who sits (immediately|second|third|fourth|fifth) to the (left|right) of (\w+) like\?$/.exec(q))) {
    const x = I(m[4]!);
    const s = kth(p, x, z.seat[x]!, m[3] as Side, PLACE[m[2]!]!);
    if (s < 0) return '';
    const v = p.values[z.like![z.who[s]!]!] ?? '';
    return v.charAt(0).toUpperCase() + v.slice(1);
  }
  throw new Error(`question not read: ${q}`);
}

const flip = (q: string) => q.replace(/\b(left|right)\b/g, (s) => (s === 'left' ? 'right' : 'left'));
const PLACES = ['', 'immediately', 'second', 'third', 'fourth', 'fifth'];
const withPlace = (q: string, d: number) =>
  q.replace(/\b(immediately|second|third|fourth|fifth) to the/, (_m, w: string) => `${PLACES[(PLACE[w] ?? 0) + d] ?? 'sixth'} to the`);

const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

function probe(q: McqQuestion, where: string) {
  const r = solveText(q.prompt.text);
  expect(r.count, `${where}: arrangements`).toBe(1);
  expect(r.needed.every(Boolean), `${where}: a clue not needed ${JSON.stringify(r.needed)}`).toBe(true);
  const z = r.sol!;
  const question = r.p.question;
  expect(optionText(q, q.answer), `${where}: answer`).toBe(answerOf(r.p, z, question));
  // Named slips, recomputed from the one seating.
  for (const e of q.errors) {
    const shown = optionText(q, e.value);
    let expected: string | null = null;
    const kq = /(Who sits|Which \w+ does the person who sits) (immediately|second|third|fourth|fifth) to the/.test(question) && !/opposite|who faces/.test(question);
    if (e.key === true && !/How many|Going round|position|end of/.test(question)) expected = answerOf(r.p, z, flip(question));
    else if (kq && /^Counted \w+ as the first place/.test(e.mistake)) expected = answerOf(r.p, z, withPlace(question, -1));
    else if (kq && (/^Skipped the person right next/.test(e.mistake) || /^Took “.+” to mean .+ between them\.$/.test(e.mistake))) expected = answerOf(r.p, z, withPlace(question, 1));
    else if (kq && /^Swapped left and right, and also went one seat too far/.test(e.mistake)) expected = answerOf(r.p, z, withPlace(flip(question), 1));
    else if (kq && /^Swapped left and right, and also stopped one seat short/.test(e.mistake)) expected = answerOf(r.p, z, withPlace(flip(question), -1));
    else if (/^Went round the other way, towards/.test(e.mistake)) expected = answerOf(r.p, z, question.replace(/towards (\w+)’s (left|right)/, (_s, w, sd) => `towards ${w}’s ${sd === 'left' ? 'right' : 'left'}`));
    if (expected !== null) expect(shown, `${where}: slip “${e.mistake}”`).toBe(expected);
  }
  // The written arrangement goes the way it says: each name is immediately to the right of the one before.
  if (q.templateId !== 'hw' && q.templateId !== 'lesson') {
    const text = q.working[0]?.text ?? '';
    const orders: string[][] = [];
    let w: RegExpExecArray | null;
    if ((w = /^Going round the table to each person’s right, starting from \w+: (.+), and back to \w+\./.exec(text))) orders.push((w[1] ?? '').split(', '));
    if ((w = /^From the left end of the row to the right end, as the people see it: (.+?)\./.exec(text))) orders.push((w[1] ?? '').split(', '));
    if ((w = /^Row 1, from its left end to its right end as its members see it: (.+?)\. Row 2, the same way: (.+?)\./.exec(text))) orders.push((w[1] ?? '').split(', '), (w[2] ?? '').split(', '));
    expect(orders.length, `${where}: working not read: ${text}`).toBeGreaterThan(0);
    for (const order of orders) {
      for (let i = 0; i + 1 < order.length; i++) {
        const x = r.p.names.indexOf(order[i]!);
        expect(answerOf(r.p, z, `Who sits immediately to the right of ${order[i]}?`), `${where}: working order at ${order[i]}`).toBe(order[i + 1]);
        expect(x).toBeGreaterThanOrEqual(0);
      }
    }
  }
}

const SEEDS = { from: 1000, to: 1300 };

describe('Q17 examiner probe: independent brute force over the printed words', () => {
  for (const t of templates) {
    it(`${t.id}: one arrangement, every clue needed, answer and slips follow (seeds ${SEEDS.from} to ${SEEDS.to})`, () => {
      for (let seed = SEEDS.from; seed <= SEEDS.to; seed++) probe(buildQuestion(t, seed).question as McqQuestion, `${t.id} seed ${seed}`);
    }, 120_000);
  }

  it('every hand-written puzzle and lesson check reads the same way', () => {
    const checks = pack.lesson.flatMap((b) => (b.type === 'check' ? [b.question] : []));
    const failures: string[] = [];
    for (const q of [...pack.handwritten, ...checks] as McqQuestion[]) {
      try {
        probe(q, q.id);
      } catch (e) {
        failures.push(String((e as Error).message).split(' // ')[0] ?? q.id);
      }
    }
    expect(failures).toEqual([]);
  });

  it('reads left and right as the chapter teaches: facing the centre right is anticlockwise, outward clockwise', () => {
    const inward = solveText(['Four friends, Anil, Bina, Chand and Devi, sit around a circular table, all facing the centre.', '1. Bina sits immediately to the right of Anil.', '2. Chand sits opposite Anil.', 'Who sits immediately to the left of Anil?'].join('\n'));
    // Seen from above, anticlockwise from Anil: Bina, Chand, Devi; so Devi is on Anil's left.
    expect(inward.count).toBe(1);
    expect(answerOf(inward.p, inward.sol!, inward.p.question)).toBe('Devi');
    const out = solveText(['Four friends, Anil, Bina, Chand and Devi, sit around a circular table, all facing away from the centre.', '1. Bina sits immediately to the right of Anil.', '2. Chand sits opposite Anil.', 'Who sits immediately to the left of Anil?'].join('\n'));
    expect(answerOf(out.p, out.sol!, out.p.question)).toBe('Devi');
    // The same seats seen from above: facing out, Bina is clockwise of Anil.
    expect((out.sol!.seat[1]! - out.sol!.seat[0]! + 4) % 4).toBe(3);
    expect((inward.sol!.seat[1]! - inward.sol!.seat[0]! + 4) % 4).toBe(1);
  });
});
