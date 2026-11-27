import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/Q/Q16';
import { directionOf, surd, surdText, walkFromSteps, walksIn } from '@/generators/Q/Q16.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['Q16.turn-once', 'easy', 'c1'],
  ['Q16.turn-angles', 'easy', 'c1'],
  ['Q16.leg-direction', 'easy', 'c2'],
  ['Q16.back-and-forth', 'easy', 'c3'],
  ['Q16.return-to-line', 'easy', 'c3'],
  ['Q16.two-leg-distance', 'easy', 'c4'],
  ['Q16.end-direction-two-leg', 'easy', 'c5'],
  ['Q16.shadow-which-way', 'easy', 'c6'],
  ['Q16.place-chain', 'easy', 'c7'],
  ['Q16.turn-sequence', 'medium', 'c1'],
  ['Q16.final-facing', 'medium', 'c2'],
  ['Q16.net-axis', 'medium', 'c3'],
  ['Q16.walk-distance', 'medium', 'c4'],
  ['Q16.end-direction-walk', 'medium', 'c5'],
  ['Q16.start-from-end', 'medium', 'c5'],
  ['Q16.shadow-facing', 'medium', 'c6'],
  ['Q16.shadow-each-other', 'medium', 'c6'],
  ['Q16.shadow-walk', 'medium', 'c6'],
  ['Q16.place-chain-direction', 'medium', 'c7'],
  ['Q16.place-chain-distance', 'medium', 'c7'],
  ['Q16.turn-reverse', 'complex', 'c1'],
  ['Q16.final-facing-angles', 'complex', 'c2'],
  ['Q16.due-of-start', 'complex', 'c3'],
  ['Q16.walk-distance-long', 'complex', 'c4'],
  ['Q16.root-distance', 'complex', 'c4'],
  ['Q16.two-walkers', 'complex', 'c4'],
  ['Q16.distance-and-direction', 'complex', 'c5'],
  ['Q16.walker-from-walker', 'complex', 'c5'],
  ['Q16.shadow-after-turns', 'complex', 'c6'],
  ['Q16.place-chain-full', 'complex', 'c7'],
];

/** Templates whose options are distances built by `numericMcq` (minimum gap and ten-times rules). */
const NUMERIC = new Set(['Q16.return-to-line', 'Q16.two-leg-distance', 'Q16.walk-distance', 'Q16.walk-distance-long', 'Q16.two-walkers', 'Q16.place-chain-distance']);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);

// ---------------------------------------------------------------- an independent walker for the tests

/** Unit vectors by name, east and north. */
const UNIT: Record<string, [number, number]> = {
  north: [0, 1],
  east: [1, 0],
  south: [0, -1],
  west: [-1, 0],
};
const S2 = Math.SQRT1_2;
const NAMED: Record<string, [number, number]> = {
  ...UNIT,
  'north-east': [S2, S2],
  'south-east': [S2, -S2],
  'south-west': [-S2, -S2],
  'north-west': [-S2, S2],
};
/** Rotate a vector clockwise by `deg` degrees. */
const rotate = ([x, y]: [number, number], deg: number): [number, number] => {
  const a = (-deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
/** The name of a unit vector, from the table above. */
const nameOf = (v: [number, number]) => {
  const hit = Object.entries(NAMED).find(([, [x, y]]) => Math.abs(x - v[0]) < 1e-9 && Math.abs(y - v[1]) < 1e-9);
  if (!hit) throw new Error(`no direction for ${v}`);
  return hit[0];
};
const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The compass direction of a point from the origin by its angle sector, for points off and on the axes. */
const sector = (x: number, y: number) => {
  const ew = x > 0 ? 'east' : x < 0 ? 'west' : '';
  const ns = y > 0 ? 'north' : y < 0 ? 'south' : '';
  return ns && ew ? `${ns}-${ew}` : ns || ew;
};

/** Every walk in a prompt, followed by vector rotation (not by the template's own index arithmetic). */
function walk(text: string): { x: number; y: number; facing: string; total: number }[] {
  const out: { x: number; y: number; v: [number, number]; total: number }[] = [];
  for (const m of text.matchAll(/walks (\d+) (?:m|km) (north|south|east|west)\b(?!-)|turns (right|left) and walks (\d+) (?:m|km)/g)) {
    if (m[1] !== undefined) {
      const v = UNIT[m[2] as string] as [number, number];
      const d = Number(m[1]);
      out.push({ x: v[0] * d, y: v[1] * d, v, total: d });
    } else {
      const w = out[out.length - 1] as (typeof out)[number];
      w.v = rotate(w.v, m[3] === 'right' ? 90 : -90).map((c) => Math.round(c)) as [number, number];
      const d = Number(m[4]);
      w.x += w.v[0] * d;
      w.y += w.v[1] * d;
      w.total += d;
    }
  }
  return out.map((w) => ({ x: w.x, y: w.y, facing: nameOf(w.v), total: w.total }));
}

describe('Q16 direction generators', () => {
  it('Q16 has 30 templates as planned, all one-mark MCQs', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q16');
      expect(t.marks, id).toBe(1);
    }
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('all Q16 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every option list has 4 distinct options, one key mistake, and a mistake for each wrong option', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
      expect(q.errors.filter((e) => e.key === true), where).toHaveLength(1);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      for (const e of q.errors) {
        expect(e.mistake.length, where).toBeGreaterThan(10);
        expect(e.why.length, where).toBeGreaterThan(10);
      }
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('every walk is in words: no diagram, and the conventions say what a turn and a shadow mean', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      const said = [q.prompt.text, ...q.conventions].join(' ');
      expect(said, where).not.toMatch(/diagram|figure|shown below|map below/i);
      expect(q.prompt.tables, where).toBeUndefined();
      if (/turns (right|left)/.test(q.prompt.text)) expect(q.conventions.join(' '), where).toMatch(/quarter turn \(90°\) clockwise/);
      if (/clockwise|°/.test(q.prompt.text) || /-/.test(answerText(q))) expect(q.conventions.join(' '), where).toMatch(/eight directions|whatever the angle/);
      if (/shadow/.test(q.prompt.text)) expect(q.conventions.join(' '), where).toMatch(/sun rises in the east/);
      if (/How far/.test(q.prompt.text) && !/must/.test(q.prompt.text)) expect(q.conventions.join(' '), where).toMatch(/straight-line/);
    });
  });

  it('every numeric option list keeps the minimum gap and stays within ten times the answer', () => {
    for (const id of NUMERIC) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(id, seed);
        const answer = num(answerText(q));
        const gap = Math.max(2, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) expect(Math.abs((values[i] as number) - (values[j] as number)), `${id} seed ${seed}`).toBeGreaterThanOrEqual(gap - 1e-9);
          expect(values[i] as number, `${id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(values[i] as number, `${id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('walk answers agree with an independent walk by vector rotation', () => {
    for (let seed = 1; seed <= 100; seed++) {
      for (const id of ['Q16.leg-direction', 'Q16.final-facing']) {
        const q = build(id, seed);
        expect(answerText(q), `${id} ${seed}`).toBe(Cap(walk(q.prompt.text)[0]!.facing));
      }
      for (const id of ['Q16.return-to-line', 'Q16.two-leg-distance', 'Q16.walk-distance', 'Q16.walk-distance-long']) {
        const q = build(id, seed);
        const [w] = walk(q.prompt.text);
        const d = Math.sqrt(w!.x ** 2 + w!.y ** 2);
        expect(Number.isInteger(d), `${id} ${seed}`).toBe(true);
        expect(num(answerText(q)), `${id} ${seed}`).toBe(d);
      }
      for (const id of ['Q16.end-direction-two-leg', 'Q16.end-direction-walk']) {
        const q = build(id, seed);
        const [w] = walk(q.prompt.text);
        expect(answerText(q), `${id} ${seed}`).toBe(Cap(sector(w!.x, w!.y)));
      }
      {
        const q = build('Q16.start-from-end', seed);
        const [w] = walk(q.prompt.text);
        expect(answerText(q), `start-from-end ${seed}`).toBe(Cap(sector(-w!.x, -w!.y)));
      }
      {
        const q = build('Q16.net-axis', seed);
        const [w] = walk(q.prompt.text);
        expect(w!.x === 0 || w!.y === 0, `net-axis ${seed}`).toBe(true);
        expect(answerText(q)).toMatch(new RegExp(`^${Math.abs(w!.x + w!.y)} k?m ${sector(w!.x, w!.y)}$`));
      }
      {
        const q = build('Q16.distance-and-direction', seed);
        const [w] = walk(q.prompt.text);
        expect(answerText(q)).toMatch(new RegExp(`^${Math.round(Math.hypot(w!.x, w!.y))} k?m ${sector(w!.x, w!.y)}$`));
      }
      {
        const q = build('Q16.root-distance', seed);
        const [w] = walk(q.prompt.text);
        const s = w!.x ** 2 + w!.y ** 2;
        const [a, b] = surd(s);
        expect(a * a * b).toBe(s);
        expect(Number.isInteger(Math.sqrt(s)), `root-distance ${seed}`).toBe(false);
        expect(answerText(q)).toBe(`${a === 1 ? '' : a}√${b} km`);
      }
      {
        const q = build('Q16.two-walkers', seed);
        const [a, b] = walk(q.prompt.text);
        expect(num(answerText(q)), `two-walkers ${seed}`).toBe(Math.round(Math.hypot(a!.x - b!.x, a!.y - b!.y)));
      }
      {
        const q = build('Q16.walker-from-walker', seed);
        const [a, b] = walk(q.prompt.text);
        expect(answerText(q), `walker-from-walker ${seed}`).toBe(Cap(sector(a!.x - b!.x, a!.y - b!.y)));
      }
      {
        const q = build('Q16.due-of-start', seed);
        const [w] = walk(q.prompt.text);
        expect(answerText(q), `due-of-start ${seed}`).toMatch(new RegExp(`^${Math.abs(w!.x)} k?m ${w!.x > 0 ? 'west' : 'east'}$`));
        expect(q.prompt.text).toContain(`due ${w!.y > 0 ? 'north' : 'south'} of`);
      }
    }
  });

  it('turns on the spot agree with an independent rotation of a unit vector', () => {
    const turnsIn = (text: string) =>
      [...text.matchAll(/turns (\d+)° (clockwise|anticlockwise)|turns (\d+)° to the (right|left)|turns (right|left)|makes an about-turn/g)].map((m) =>
        m[1] ? (m[2] === 'clockwise' ? 1 : -1) * Number(m[1]) : m[3] ? (m[4] === 'right' ? 1 : -1) * Number(m[3]) : m[5] ? (m[5] === 'right' ? 90 : -90) : 180,
      );
    const turnAll = (v: [number, number], degs: number[]) => degs.reduce<[number, number]>((acc, d) => rotate(acc, d), v);
    for (let seed = 1; seed <= 100; seed++) {
      for (const id of ['Q16.turn-once', 'Q16.turn-angles', 'Q16.turn-sequence']) {
        const q = build(id, seed);
        const start = /facing (north-east|north-west|south-east|south-west|north|south|east|west)/.exec(q.prompt.text)![1]!;
        expect(answerText(q), `${id} ${seed}`).toBe(Cap(nameOf(turnAll(NAMED[start]!, turnsIn(q.prompt.text)))));
      }
      {
        const q = build('Q16.turn-reverse', seed);
        const final = /ends up facing ([a-z-]+)\./.exec(q.prompt.text)![1]!;
        const back = turnsIn(q.prompt.text).reverse().map((d) => -d);
        expect(answerText(q), `turn-reverse ${seed}`).toBe(Cap(nameOf(turnAll(NAMED[final]!, back))));
      }
      {
        const q = build('Q16.final-facing-angles', seed);
        const start = /walks \d+ (?:m|km) (north|south|east|west)\./.exec(q.prompt.text)![1]!;
        expect(answerText(q), `final-facing-angles ${seed}`).toBe(Cap(nameOf(turnAll(NAMED[start]!, turnsIn(q.prompt.text)))));
      }
    }
  });

  it('shadow answers follow the sun: west in the morning, east in the evening', () => {
    const shadowOf = (text: string): [number, number] => (/sunrise|morning|a\.m\./.test(text) ? [-1, 0] : [1, 0]);
    for (let seed = 1; seed <= 100; seed++) {
      const w = build('Q16.shadow-which-way', seed);
      expect(answerText(w)).toBe(Cap(nameOf(shadowOf(w.prompt.text))));

      const f = build('Q16.shadow-facing', seed);
      const side = /to \S+ (right|left)\./.exec(f.prompt.text)![1]!;
      // The shadow lies to the right of the facing: facing = shadow turned 90° anticlockwise.
      const facing = rotate(shadowOf(f.prompt.text), side === 'right' ? -90 : 90).map(Math.round) as [number, number];
      expect(answerText(f), `shadow-facing ${seed}`).toBe(Cap(nameOf(facing)));

      const e = build('Q16.shadow-each-other', seed);
      const sideE = /to \S+ (right|left)\./.exec(e.prompt.text)![1]!;
      const fa = rotate(shadowOf(e.prompt.text), sideE === 'right' ? -90 : 90).map(Math.round) as [number, number];
      expect(answerText(e), `shadow-each-other ${seed}`).toBe(Cap(nameOf([-fa[0], -fa[1]])));
    }
  });

  it('place answers agree with a fresh placing of every village', () => {
    const place = (text: string) => {
      const st = [...text.matchAll(/([A-Z][a-z]+) is (\d+) km (north|south|east|west) of ([A-Z][a-z]+)\./g)];
      const pos = new Map<string, [number, number]>([[st[0]![4]!, [0, 0]]]);
      while (pos.size < st.length + 1) {
        for (const m of st) {
          const [vx, vy] = UNIT[m[3]!]!;
          const d = Number(m[2]);
          const b = pos.get(m[4]!);
          const a = pos.get(m[1]!);
          if (b && !a) pos.set(m[1]!, [b[0] + vx * d, b[1] + vy * d]);
          if (a && !b) pos.set(m[4]!, [a[0] - vx * d, a[1] - vy * d]);
        }
      }
      const [, to, from] = /is ([A-Z][a-z]+) from ([A-Z][a-z]+)(?:, in a straight line)?\?$/.exec(text)!;
      const p = pos.get(to!)!;
      const q = pos.get(from!)!;
      return [p[0] - q[0], p[1] - q[1]] as [number, number];
    };
    for (let seed = 1; seed <= 100; seed++) {
      for (const id of ['Q16.place-chain', 'Q16.place-chain-direction']) {
        const q = build(id, seed);
        const [x, y] = place(q.prompt.text);
        expect(answerText(q), `${id} ${seed}`).toBe(Cap(sector(x, y)));
      }
      const d = build('Q16.place-chain-distance', seed);
      const [dx, dy] = place(d.prompt.text);
      expect(num(answerText(d)), `place-chain-distance ${seed}`).toBe(Math.round(Math.hypot(dx, dy)));
      const f = build('Q16.place-chain-full', seed);
      const [fx, fy] = place(f.prompt.text);
      expect(answerText(f), `place-chain-full ${seed}`).toBe(`${Math.round(Math.hypot(fx, fy))} km ${sector(fx, fy)}`);
    }
  });

  it('hand-checked seeds', () => {
    // Worked by hand from the printed question.
    expect(answerText(build('Q16.walk-distance-long', 1))).toBe('15 km');
    expect(answerText(build('Q16.two-walkers', 1))).toBe('20 km');
    expect(answerText(build('Q16.root-distance', 1))).toBe('√185 km');
    expect(answerText(build('Q16.place-chain-full', 1))).toBe('13 km south-east');
  });

  it('shared helpers: steps make walks, walks read back, and root forms are simplest', () => {
    const w = walkFromSteps([[0, 6], [8, 0], [0, -3]]);
    expect(w).toEqual({ start: 0, dists: [6, 8, 3], turns: ['right', 'right'] });
    expect(walksIn('Meera starts from the library and walks 6 km north. Meera then turns right and walks 8 km, and finally turns right and walks 3 km.')).toEqual([w]);
    expect(surdText(52, 'km')).toBe('2√13 km');
    expect(surdText(41, 'm')).toBe('√41 m');
    expect(surdText(100, 'm')).toBe('10 m');
    expect(directionOf(-3, 4)).toBe(7);
    expect(directionOf(0, -2)).toBe(4);
  });
});
