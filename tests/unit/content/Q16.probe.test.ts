/**
 * Examiner probe for Q16. Every answer is recomputed from the printed question alone, with a walker
 * written here (no Q16 helper is imported), for seeds 1000 to 1400 of every template. The probe also
 * recomputes each wrong option whose named mistake it recognises, checks that no second option is
 * defensible (two options naming the same place or facing), and records which branch every seed took
 * (morning or evening, where the shadow falls, metres or kilometres, which question is asked), failing
 * if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q16';
import { pack } from '@/content/Q/Q16.pack';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

const probed = new Set<string>();
function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- compass

const NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const D = '(north-east|north-west|south-east|south-west|north|south|east|west)';
const m8 = (n: number) => ((n % 8) + 8) % 8;
const idx = (s: string) => {
  const i = NAMES.indexOf(s.toLowerCase());
  if (i < 0) throw new Error(`not a direction: ${s}`);
  return i;
};
const name = (i: number) => NAMES[m8(i)] as string;
const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const DX = [0, 1, 1, 1, 0, -1, -1, -1];
const DY = [1, 1, 0, -1, -1, -1, 0, 1];
/** Direction of (x, y) by signs alone, as the stated convention reads it. */
function dirOf(x: number, y: number): number {
  const sx = Math.sign(x);
  const sy = Math.sign(y);
  for (let i = 0; i < 8; i++) if (DX[i] === sx && DY[i] === sy) return i;
  throw new Error('no direction for the origin');
}

const ansText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const num = (s: string) => Number(s.replace(/,/g, ''));

// ---------------------------------------------------------------- my walker

interface Leg {
  turn: number; // eighths turned before this leg (0 for the first)
  dist: number;
}
interface MyWalk {
  start: number;
  legs: Leg[];
  unit: string;
}

/** Each walk printed in a text: starts at 'walks N u DIR', takes every following turn-and-walk. */
function readWalks(text: string): MyWalk[] {
  const re = new RegExp(
    `walks (\\d[\\d,]*) (m|km) ${D}(?![-\\w])|turns (right|left) and walks (\\d[\\d,]*) (m|km)|turns (\\d+)° to the (right|left) and walks (\\d[\\d,]*) (m|km)`,
    'g',
  );
  const out: MyWalk[] = [];
  for (const m of text.matchAll(re)) {
    if (m[1]) out.push({ start: idx(m[3] as string), legs: [{ turn: 0, dist: num(m[1]) }], unit: m[2] as string });
    else if (m[4]) out[out.length - 1]!.legs.push({ turn: m[4] === 'right' ? 2 : -2, dist: num(m[5] as string) });
    else out[out.length - 1]!.legs.push({ turn: ((m[8] === 'right' ? 1 : -1) * Number(m[7])) / 45, dist: num(m[9] as string) });
  }
  return out;
}

function walk(w: MyWalk, flip = false, skipLastTurn = false) {
  let f = m8(w.start);
  let x = 0;
  let y = 0;
  let total = 0;
  w.legs.forEach((l, i) => {
    if (i > 0 && !(skipLastTurn && i === w.legs.length - 1)) f = m8(f + (flip ? -l.turn : l.turn));
    x += DX[f]! * l.dist;
    y += DY[f]! * l.dist;
    total += l.dist;
  });
  return { x, y, f, total };
}

/** Turns on the spot printed in a text, in order, in eighths. */
function readSpotTurns(text: string): number[] {
  const re = /turns (\d+)° (clockwise|anticlockwise)|turns (right|left)(?! and)|makes an about-turn/g;
  return [...text.matchAll(re)].map((m) => (m[1] ? ((m[2] === 'clockwise' ? 1 : -1) * Number(m[1])) / 45 : m[3] ? (m[3] === 'right' ? 2 : -2) : 4));
}

function simplestRoot(n: number, unit: string): string {
  let a = 1;
  let b = n;
  for (let f = Math.floor(Math.sqrt(n)); f >= 2; f--) {
    if (b % (f * f) === 0) {
      a *= f;
      b /= f * f;
    }
  }
  if (b === 1) return `${a} ${unit}`;
  return a === 1 ? `√${b} ${unit}` : `${a}√${b} ${unit}`;
}

const dist = (x: number, y: number) => Math.sqrt(x * x + y * y);
const intText = (n: number, unit: string) => `${n.toLocaleString('en-IN')} ${unit}`;

/** Shadow direction from the time words: west (6) in the morning, east (2) in the evening. */
function shadowOf(text: string): number {
  const m = /sunrise|morning|a\.m\./.test(text);
  const e = /sunset|evening|p\.m\./.test(text);
  if (m === e) throw new Error('time of day not clear');
  return m ? 6 : 2;
}
const facingWithShadow = (shadow: number, rel: string) =>
  m8(rel === 'straight ahead' ? shadow : rel === 'straight behind' ? shadow + 4 : rel === 'to the left' ? shadow + 2 : shadow - 2);

// ---------------------------------------------------------------- places

function readPlaces(text: string) {
  const st = [...text.matchAll(new RegExp(`([A-Z][a-z]+) is (\\d+) km ${D} of ([A-Z][a-z]+)\\.`, 'g'))].map((m) => ({
    a: m[1] as string,
    d: Number(m[2]),
    dir: idx(m[3] as string),
    b: m[4] as string,
  }));
  const pos = new Map<string, [number, number]>([[st[0]!.b, [0, 0]]]);
  for (let k = 0; k < 6; k++)
    for (const s of st) {
      const pb = pos.get(s.b);
      const pa = pos.get(s.a);
      if (pb && !pa) pos.set(s.a, [pb[0] + DX[s.dir]! * s.d, pb[1] + DY[s.dir]! * s.d]);
      if (pa && !pb) pos.set(s.b, [pa[0] - DX[s.dir]! * s.d, pa[1] - DY[s.dir]! * s.d]);
    }
  const q = /is ([A-Z][a-z]+) (?:now )?from ([A-Z][a-z]+)(?:, in a straight line)?\?$/.exec(text)!;
  const to = pos.get(q[1] as string)!;
  const from = pos.get(q[2] as string)!;
  return { gx: to[0] - from[0], gy: to[1] - from[1], stated: st.reduce((s, x) => s + x.d, 0), n: st.length };
}

// ---------------------------------------------------------------- the checks

const branches = new Map<string, Set<string>>();
const saw = (id: string, b: string) => {
  if (!branches.has(id)) branches.set(id, new Set());
  branches.get(id)!.add(b);
};

/** Checks every recognised named mistake: `slips` maps a mistake's opening words to the option text it must give. */
function checkSlips(q: McqQuestion, slips: [RegExp, string | undefined][]) {
  for (const e of q.errors) {
    for (const [re, want] of slips) {
      if (re.test(e.mistake) && want !== undefined) {
        expect(optText(q, e.value), `${q.id}: "${e.mistake}"`).toBe(want);
        break;
      }
    }
  }
}

function common(q: McqQuestion) {
  expect(q.options).toHaveLength(4);
  expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
  expect(q.errors.some((e) => e.key === true)).toBe(true);
  expect(q.prompt.text).not.toMatch(/\b(he|she|his|her|him)\b/i);
}

type Solver = (q: McqQuestion, id: string) => void;

const facingSolver: Solver = (q, id) => {
  const w = readWalks(q.prompt.text)[0]!;
  const r = walk(w);
  saw(id, w.unit);
  saw(id, `turns ${w.legs.length - 1}`);
  expect(ansText(q)).toBe(Cap(name(r.f)));
  checkSlips(q, [
    [/^Read every right turn/, Cap(name(walk(w, true).f))],
    [/^Left out the last turn/, Cap(name(walk(w, false, true).f))],
    [/^Gave the direction of the first stretch/, Cap(name(w.start))],
    [/^Gave the direction of the end point/, r.x === 0 && r.y === 0 ? undefined : Cap(name(dirOf(r.x, r.y)))],
  ]);
};

const distanceSolver: Solver = (q, id) => {
  const w = readWalks(q.prompt.text)[0]!;
  const r = walk(w);
  saw(id, w.unit);
  const d = dist(r.x, r.y);
  expect(Number.isInteger(d), q.prompt.text).toBe(true);
  expect(ansText(q)).toBe(intText(d, w.unit));
  const p = Math.abs(r.x);
  const s = Math.abs(r.y);
  checkSlips(q, [
    [/^Added the distances/, intText(r.total, w.unit)],
    [/^Added the two net legs/, intText(p + s, w.unit)],
    [/^Took the difference/, intText(Math.abs(p - s), w.unit)],
    [/^Left out the square root/, intText(p * p + s * s, w.unit)],
  ]);
};

const SOLVERS: Record<string, Solver> = {
  'Q16.turn-once': (q, id) => {
    const start = idx(/facing (\S+)\./.exec(q.prompt.text)![1]!);
    const [t] = readSpotTurns(q.prompt.text);
    saw(id, t! > 0 ? 'right' : 'left');
    expect(ansText(q)).toBe(Cap(name(start + t!)));
    checkSlips(q, [
      [/^Turned (left|right) instead/, Cap(name(start - t!))],
      [/one step/, Cap(name(start + t! / 2))],
      [/about-turn/, Cap(name(start + 4))],
    ]);
  },
  'Q16.turn-angles': (q, id) => {
    const start = idx(new RegExp(`facing ${D}\\.`).exec(q.prompt.text)![1]!);
    const ts = readSpotTurns(q.prompt.text);
    expect(ts).toHaveLength(2);
    saw(id, ts[0]! > 0 ? 'cw first' : 'acw first');
    if (ts.some((t) => Math.abs(t) === 4)) saw(id, 'has 180');
    const net = ts[0]! + ts[1]!;
    expect(ansText(q)).toBe(Cap(name(start + net)));
    checkSlips(q, [
      [/^Read clockwise as anticlockwise/, Cap(name(start - net))],
      [/^Made only the first/, Cap(name(start + ts[0]!))],
      [/^Made only the second/, Cap(name(start + ts[1]!))],
      [/^Turned both times the same way/, Cap(name(start + Math.sign(ts[0]!) * (Math.abs(ts[0]!) + Math.abs(ts[1]!))))],
    ]);
  },
  'Q16.turn-sequence': (q, id) => {
    const start = idx(new RegExp(`facing ${D}\\.`).exec(q.prompt.text)![1]!);
    const ts = readSpotTurns(q.prompt.text);
    expect(ts).toHaveLength(3);
    if (ts.includes(4)) {
      saw(id, 'about-turn');
      expect(q.conventions.join(' ')).toMatch(/about-turn is a half turn/);
    }
    const net = ts.reduce((a, b) => a + b, 0);
    expect(ansText(q)).toBe(Cap(name(start + net)));
    const netLine = q.working.find((w) => w.title === 'Net turn')?.text ?? '';
    if (Math.abs(net) > 4) expect(netLine).toMatch(new RegExp(`^In all, ${Math.abs(net) * 45}° `));
    checkSlips(q, [
      [/^Left out the last turn/, Cap(name(start + ts[0]! + ts[1]!))],
      [/^Left out the first turn/, Cap(name(start + ts[1]! + ts[2]!))],
      [/^Gave the direction behind/, Cap(name(start + net + 4))],
    ]);
  },
  'Q16.turn-reverse': (q, id) => {
    const end = idx(new RegExp(`ends up facing ${D}\\.`).exec(q.prompt.text)![1]!);
    const ts = readSpotTurns(q.prompt.text);
    saw(id, Math.sign(ts[0]!) === Math.sign(ts[1]!) ? 'same way' : 'opposite ways');
    const net = ts[0]! + ts[1]!;
    expect(ansText(q)).toBe(Cap(name(end - net)));
    // A summed turn beyond 180° is shown as the sum first, then the net turn it equals.
    const netLine = q.working.find((w) => w.title === 'Net turn')?.text ?? '';
    if (Math.abs(net) > 4) expect(netLine).toMatch(new RegExp(`make ${Math.abs(net) * 45}° (clockwise|anticlockwise), which is the same as`));
    checkSlips(q, [
      [/^Made the turns again/, Cap(name(end + net))],
      [/^Undid only the second/, Cap(name(end - ts[1]!))],
      [/^Undid only the first/, Cap(name(end - ts[0]!))],
      [/^Gave the final direction/, Cap(name(end))],
    ]);
  },
  'Q16.leg-direction': facingSolver,
  'Q16.final-facing': facingSolver,
  'Q16.final-facing-angles': (q, id) => {
    facingSolver(q, id);
    const w = readWalks(q.prompt.text)[0]!;
    const quarter = w.legs.slice(1).reduce((a, l) => a + 2 * Math.sign(l.turn), w.start);
    checkSlips(q, [[/^Took every turn as a quarter turn/, Cap(name(quarter))]]);
  },
  'Q16.back-and-forth': (q, id) => {
    const legs = [...q.prompt.text.matchAll(new RegExp(`(\\d+) (m|km) ${D}`, 'g'))];
    expect(legs).toHaveLength(3);
    const unit = legs[0]![2] as string;
    saw(id, unit);
    const d0 = idx(legs[0]![3] as string);
    saw(id, name(d0));
    const [a, b, c] = legs.map((l) => Number(l[1]));
    const net = a! - b! + c!;
    const at = (n: number) => `${Math.abs(n)} ${unit} ${name(n > 0 ? d0 : d0 + 4)}`;
    expect(ansText(q)).toBe(at(net));
    checkSlips(q, [
      [/^Added the distances/, `${a! + b! + c!} ${unit} ${name(net > 0 ? d0 : d0 + 4)}`],
      [/^Gave the opposite direction/, at(-net)],
      [/^Left out the last stretch/, at(a! - b!)],
      [/^Took the last stretch as going back/, at(a! - b! - c!)],
    ]);
  },
  'Q16.return-to-line': (q, id) => {
    distanceSolver(q, id);
    const w = readWalks(q.prompt.text)[0]!;
    expect(w.legs[1]!.turn).toBe(w.legs[2]!.turn);
    expect(w.legs[0]!.dist).toBe(w.legs[2]!.dist);
  },
  'Q16.two-leg-distance': distanceSolver,
  'Q16.walk-distance': distanceSolver,
  'Q16.walk-distance-long': distanceSolver,
  'Q16.root-distance': (q, id) => {
    const w = readWalks(q.prompt.text)[0]!;
    const r = walk(w);
    const s = r.x * r.x + r.y * r.y;
    saw(id, simplestRoot(s, 'km').includes('√') ? (/^\d/.test(simplestRoot(s, 'km')) ? 'a√b' : '√b') : 'whole');
    expect(ansText(q)).toBe(simplestRoot(s, 'km'));
    expect(ansText(q)).toMatch(/√/);
    const p = Math.abs(r.x);
    const t = Math.abs(r.y);
    checkSlips(q, [
      [/^Added the two net legs/, `${p + t} km`],
      [/^Left out the square root/, `${s} km`],
      [/^Took the difference of the squares/, simplestRoot(Math.abs(p * p - t * t), 'km')],
      [/^Added the distances walked/, `${r.total} km`],
    ]);
  },
  'Q16.net-axis': (q, id) => {
    const w = readWalks(q.prompt.text)[0]!;
    const r = walk(w);
    saw(id, w.unit);
    saw(id, r.x === 0 ? 'on north–south line' : 'on east–west line');
    expect(r.x === 0 || r.y === 0).toBe(true);
    const dir = dirOf(r.x, r.y);
    const n = Math.abs(r.x) + Math.abs(r.y);
    expect(ansText(q)).toBe(`${n} ${w.unit} ${name(dir)}`);
    checkSlips(q, [
      [/^Added all the distances/, `${r.total} ${w.unit} ${name(dir)}`],
      [/^Gave the opposite direction/, `${n} ${w.unit} ${name(dir + 4)}`],
    ]);
  },
  'Q16.due-of-start': (q, id) => {
    const w = readWalks(q.prompt.text)[0]!;
    const r = walk(w);
    const side = idx(new RegExp(`stand due ${D} of`).exec(q.prompt.text)![1]!);
    saw(id, name(side));
    saw(id, w.unit);
    // The walker is already on the asked side, so the shortest walk is straight across to the north–south line.
    expect(side).toBe(r.y > 0 ? 0 : 4);
    expect(r.x).not.toBe(0);
    expect(ansText(q)).toBe(`${Math.abs(r.x)} ${w.unit} ${r.x > 0 ? 'west' : 'east'}`);
    checkSlips(q, [
      [/^Gave the opposite direction/, `${Math.abs(r.x)} ${w.unit} ${r.x > 0 ? 'east' : 'west'}`],
      [/^Cancelled the north–south/, `${Math.abs(r.y)} ${w.unit} ${r.y > 0 ? 'south' : 'north'}`],
    ]);
  },
  'Q16.end-direction-two-leg': (q, id) => endDir(q, id),
  'Q16.end-direction-walk': (q, id) => endDir(q, id),
  'Q16.start-from-end': (q, id) => endDir(q, id),
  'Q16.distance-and-direction': (q, id) => {
    const w = readWalks(q.prompt.text)[0]!;
    const r = walk(w);
    saw(id, w.unit);
    const d = dist(r.x, r.y);
    expect(Number.isInteger(d), q.prompt.text).toBe(true);
    const dir = dirOf(r.x, r.y);
    expect(ansText(q)).toBe(`${intText(d, w.unit)} ${name(dir)}`);
    checkSlips(q, [
      [/^Added the two net legs/, `${intText(Math.abs(r.x) + Math.abs(r.y), w.unit)} ${name(dir)}`],
      [/^Added the distances walked/, `${intText(r.total, w.unit)} ${name(dir)}`],
      [/^Mixed up east and west/, `${intText(d, w.unit)} ${name(-dir)}`],
      [/opposite way round/, `${intText(d, w.unit)} ${name(dir + 4)}`],
      [/^Gave the final facing/, `${intText(d, w.unit)} ${name(r.f)}`],
    ]);
  },
  'Q16.two-walkers': (q, id) => {
    const ws = readWalks(q.prompt.text);
    expect(ws).toHaveLength(2);
    const [a, b] = ws.map((w) => walk(w));
    saw(id, ws[0]!.unit);
    const gx = Math.abs(a!.x - b!.x);
    const gy = Math.abs(a!.y - b!.y);
    const d = dist(gx, gy);
    expect(Number.isInteger(d), q.prompt.text).toBe(true);
    const u = ws[0]!.unit;
    expect(ansText(q)).toBe(intText(d, u));
    checkSlips(q, [
      [/^Added the two gaps/, intText(gx + gy, u)],
      [/^Left out the square root/, intText(gx * gx + gy * gy, u)],
      [/^Used only the north–south/, intText(gy, u)],
      [/^Used only the east–west/, intText(gx, u)],
      [/^Added every distance/, intText(a!.total + b!.total, u)],
    ]);
  },
  'Q16.walker-from-walker': (q, id) => {
    const ws = readWalks(q.prompt.text);
    expect(ws).toHaveLength(2);
    const [a, b] = ws.map((w) => walk(w));
    saw(id, ws[0]!.unit);
    const dir = dirOf(a!.x - b!.x, a!.y - b!.y);
    expect(dir % 2).toBe(1);
    expect(ansText(q)).toBe(Cap(name(dir)));
    checkSlips(q, [
      [/opposite way round/, Cap(name(dir + 4))],
      [/^Mixed up east and west/, Cap(name(-dir))],
      [/faces at the end/, Cap(name(a!.f))],
      [/, not from /, a!.x === 0 && a!.y === 0 ? undefined : Cap(name(dirOf(a!.x, a!.y)))],
    ]);
  },
  'Q16.shadow-which-way': (q, id) => {
    const s = shadowOf(q.prompt.text);
    const facing = idx(new RegExp(`facing ${D}\\.`).exec(q.prompt.text)![1]!);
    saw(id, s === 6 ? 'morning' : 'evening');
    saw(id, name(facing));
    expect(ansText(q)).toBe(Cap(name(s)));
    checkSlips(q, [
      [/same side as the sun/, Cap(name(s + 4))],
      [/^Gave the direction the person faces/, Cap(name(facing))],
      [/falls behind/, Cap(name(facing + 4))],
    ]);
  },
  'Q16.shadow-facing': (q, id) => {
    const s = shadowOf(q.prompt.text);
    const side = /falls exactly to \S+ (right|left)\./.exec(q.prompt.text)![1]!;
    saw(id, `${s === 6 ? 'morning' : 'evening'} ${side}`);
    const f = side === 'right' ? s - 2 : s + 2;
    expect(ansText(q)).toBe(Cap(name(f)));
    checkSlips(q, [
      [/same side as the sun/, Cap(name(f + 4))],
      [/^Gave the direction of the shadow/, Cap(name(s))],
      [/^Gave the direction of the sun/, Cap(name(s + 4))],
    ]);
  },
  'Q16.shadow-each-other': (q, id) => {
    const s = shadowOf(q.prompt.text);
    const side = /falls exactly to \S+ (right|left)\./.exec(q.prompt.text)![1]!;
    saw(id, `${s === 6 ? 'morning' : 'evening'} ${side}`);
    const fa = side === 'right' ? s - 2 : s + 2;
    expect(ansText(q)).toBe(Cap(name(fa + 4)));
    // The key slip and 'gave the first person's facing' give the same option; the key slip must be the one shown.
    const shownAtFa = q.errors.find((e) => optText(q, e.value) === Cap(name(fa)));
    expect(shownAtFa?.key).toBe(true);
    checkSlips(q, [
      [/same side as the sun/, Cap(name(fa))],
      [/^Gave the direction of the shadow/, Cap(name(s))],
      [/^Gave the direction of the sun/, Cap(name(s + 4))],
    ]);
  },
  'Q16.shadow-walk': (q, id) => {
    const t = q.prompt.text;
    const s = shadowOf(t);
    const rel = /shadow falling (straight ahead|straight behind|to the left|to the right)/.exec(t)![1]!;
    saw(id, `${s === 6 ? 'morning' : 'evening'}`);
    saw(id, rel);
    const first = /and walks (\d+) (m|km)\./.exec(t)!;
    const rest = [...t.matchAll(/turns (right|left) and walks (\d+) (m|km)/g)];
    const w: MyWalk = {
      start: facingWithShadow(s, rel),
      legs: [{ turn: 0, dist: Number(first[1]) }, ...rest.map((m) => ({ turn: m[1] === 'right' ? 2 : -2, dist: Number(m[2]) }))],
      unit: first[2] as string,
    };
    const r = walk(w);
    const end = dirOf(r.x, r.y);
    expect(ansText(q)).toBe(Cap(name(end)));
    const wrongStart = walk({ ...w, start: w.start + 4 });
    checkSlips(q, [
      [/same side as the sun/, Cap(name(dirOf(wrongStart.x, wrongStart.y)))],
      [/^Gave the final facing/, Cap(name(r.f))],
      [/^Mixed up east and west/, Cap(name(-end))],
      [/^Read every right turn/, (() => {
        const f = walk(w, true);
        return f.x === 0 && f.y === 0 ? undefined : Cap(name(dirOf(f.x, f.y)));
      })()],
    ]);
  },
  'Q16.shadow-after-turns': (q, id) => {
    const t = q.prompt.text;
    const s = shadowOf(t);
    const rel = /shadow falling (straight ahead|straight behind|to the left|to the right)/.exec(t)![1]!;
    saw(id, `${s === 6 ? 'morning' : 'evening'}`);
    saw(id, rel);
    const f0 = facingWithShadow(s, rel);
    const ts = readSpotTurns(t);
    expect(ts).toHaveLength(2);
    const net = ts[0]! + ts[1]!;
    expect(ansText(q)).toBe(Cap(name(f0 + net)));
    checkSlips(q, [
      [/same side as the sun/, Cap(name(f0 + 4 + net))],
      [/^Read clockwise as anticlockwise/, Cap(name(f0 - net))],
      [/^Left out the second turn/, Cap(name(f0 + ts[0]!))],
      [/^Took the direction of the shadow/, Cap(name(s + net))],
    ]);
  },
  'Q16.place-chain': (q, id) => placeDir(q, id, 2),
  'Q16.place-chain-direction': (q, id) => placeDir(q, id, 3),
  'Q16.place-chain-distance': (q, id) => {
    const p = readPlaces(q.prompt.text);
    expect(p.n).toBe(3);
    const d = dist(p.gx, p.gy);
    expect(Number.isInteger(d), q.prompt.text).toBe(true);
    saw(id, p.gx === 0 || p.gy === 0 ? 'on a line' : 'across');
    expect(ansText(q)).toBe(`${d} km`);
    const a = Math.abs(p.gx);
    const b = Math.abs(p.gy);
    checkSlips(q, [
      [/^Added the two gaps/, `${a + b} km`],
      [/^Added every distance/, `${p.stated} km`],
      [/^Left out the square root/, intText(a * a + b * b, 'km')],
      [/^Took the difference/, `${Math.abs(a - b)} km`],
    ]);
  },
  'Q16.place-chain-full': (q, id) => {
    const p = readPlaces(q.prompt.text);
    expect(p.n).toBe(4);
    const d = dist(p.gx, p.gy);
    expect(Number.isInteger(d), q.prompt.text).toBe(true);
    const dir = dirOf(p.gx, p.gy);
    saw(id, dir % 2 === 1 ? 'between' : 'cardinal');
    expect(ansText(q)).toBe(`${d} km ${name(dir)}`);
    checkSlips(q, [
      [/^Added the two gaps/, `${Math.abs(p.gx) + Math.abs(p.gy)} km ${name(dir)}`],
      [/opposite way round/, `${d} km ${name(dir + 4)}`],
      [/^Mixed up east and west/, `${d} km ${name(-dir)}`],
    ]);
  },
};

function endDir(q: McqQuestion, id: string) {
  const w = readWalks(q.prompt.text)[0]!;
  const r = walk(w);
  saw(id, w.unit);
  const end = dirOf(r.x, r.y);
  saw(id, end % 2 === 1 ? 'between' : 'cardinal');
  const askStart = /In which direction is the [a-z ]+ from [A-Z][a-z]+ now\?$/.test(q.prompt.text);
  const want = askStart ? end + 4 : end;
  expect(ansText(q)).toBe(Cap(name(want)));
  const fl = walk(w, true);
  checkSlips(q, [
    [/opposite way round/, Cap(name(want + 4))],
    [/^Mixed up east and west/, Cap(name(-want))],
    [/^Gave the final facing/, Cap(name(r.f))],
    [/^Read every right turn/, fl.x === 0 && fl.y === 0 ? undefined : Cap(name(askStart ? dirOf(fl.x, fl.y) + 4 : dirOf(fl.x, fl.y)))],
  ]);
}

function placeDir(q: McqQuestion, id: string, n: number) {
  const p = readPlaces(q.prompt.text);
  expect(p.n).toBe(n);
  const dir = dirOf(p.gx, p.gy);
  saw(id, dir % 2 === 1 ? 'between' : 'cardinal');
  expect(ansText(q)).toBe(Cap(name(dir)));
  checkSlips(q, [
    [/opposite way round/, Cap(name(dir + 4))],
    [/^Mixed up east and west/, Cap(name(-dir))],
  ]);
}

/** Branches each template must show over the seeds. */
const MUST: Record<string, string[]> = {
  'Q16.turn-once': ['right', 'left'],
  'Q16.turn-angles': ['cw first', 'acw first', 'has 180'],
  'Q16.turn-sequence': ['about-turn'],
  'Q16.turn-reverse': ['same way', 'opposite ways'],
  'Q16.leg-direction': ['m', 'km', 'turns 3'],
  'Q16.final-facing': ['m', 'km', 'turns 5'],
  'Q16.final-facing-angles': ['m', 'km', 'turns 4'],
  'Q16.back-and-forth': ['m', 'km', 'north', 'east', 'south', 'west'],
  'Q16.two-leg-distance': ['m', 'km'],
  'Q16.walk-distance': ['m', 'km'],
  'Q16.walk-distance-long': ['m', 'km'],
  'Q16.return-to-line': ['m', 'km'],
  'Q16.root-distance': ['√b', 'a√b'],
  'Q16.net-axis': ['m', 'km', 'on north–south line', 'on east–west line'],
  'Q16.due-of-start': ['north', 'south', 'm', 'km'],
  'Q16.end-direction-two-leg': ['m', 'km'],
  'Q16.end-direction-walk': ['m', 'km', 'between'],
  'Q16.start-from-end': ['m', 'km', 'between'],
  'Q16.distance-and-direction': ['m', 'km'],
  'Q16.two-walkers': ['m', 'km'],
  'Q16.walker-from-walker': ['m', 'km'],
  'Q16.shadow-which-way': ['morning', 'evening', 'north', 'south'],
  'Q16.shadow-facing': ['morning right', 'morning left', 'evening right', 'evening left'],
  'Q16.shadow-each-other': ['morning right', 'morning left', 'evening right', 'evening left'],
  'Q16.shadow-walk': ['morning', 'evening', 'straight ahead', 'straight behind', 'to the left', 'to the right'],
  'Q16.shadow-after-turns': ['morning', 'evening', 'straight ahead', 'straight behind', 'to the left', 'to the right'],
  'Q16.place-chain': ['between'],
  'Q16.place-chain-direction': ['between', 'cardinal'],
  'Q16.place-chain-distance': ['across'],
  'Q16.place-chain-full': ['between'],
};

describe('Q16 examiner probe: answers and slips recomputed from the printed words', () => {
  for (const t of templates) {
    it(`${t.id}: seeds 1000 to 1400`, () => {
      const solve = SOLVERS[t.id];
      expect(solve, `no solver for ${t.id}`).toBeDefined();
      for (const seed of SEEDS) {
        const q = build(t.id, seed);
        common(q);
        solve!(q, t.id);
      }
      for (const b of MUST[t.id] ?? []) expect(branches.get(t.id)?.has(b), `${t.id} never took branch "${b}"`).toBe(true);
    });
  }

  it('probes every template', () => {
    expect(probed.size).toBe(templates.length);
    expect(templates).toHaveLength(30);
  });

  it('card 4 works back correctly: 135° clockwise ending south started north-east', () => {
    const c = pack.cards.find((x) => x.id === 'Q16.card-04');
    // 90° + 45° clockwise is 3 steps of 45°; undoing it from south (4) gives 4 − 3 = 1, north-east.
    expect(c?.example).toMatch(new RegExp(`from south is ${name(4 - 3)}\.$`));
  });
});
