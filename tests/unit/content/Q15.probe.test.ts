/**
 * Examiner probe for Q15. For seeds 1000 to 1300 of every template the question is re-read from its
 * printed prompt and checked against rules written here, independently of the generators' own rule
 * families: a wider set of series rules (polynomial differences, ratios, multiply-and-add with a
 * fixed or growing add, growing multipliers, 'add the two before', sub-series of every kind,
 * two steps by turns, squares and cubes with alternating constants, differences that are squares,
 * cubes, primes or a ratio series), letter codes (fixed, growing and alternating moves, reversal,
 * opposite letters), number codes (place times a number plus a number, counted from either end,
 * squares, position and length terms), and odd-one-out properties and pair relations. A wrong
 * option that a simple rule of these also gives fails. The answers and the named slips of the
 * code, digit and changed series templates are recomputed exactly, and every branch the generators
 * can take must appear.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q15';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const wrongs = (q: McqQuestion) => q.options.filter((o) => o.id !== q.answer).map((o) => o.text);

// ---------------------------------------------------------------- independent series rules

const df = (s: number[]) => s.slice(1).map((x, i) => x - (s[i] as number));
const same = (xs: number[]) => xs.length > 0 && xs.every((x) => x === xs[0]);
const isInt = (x: number) => Number.isInteger(x);
const PR: number[] = [];
for (let n = 2; PR.length < 60; n++) {
  let p = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) p = false;
  if (p) PR.push(n);
}

/** A rule gives the next term after `s`, or null when `s` does not follow it (or is too short to show it). */
type Rule = [string, (s: number[]) => number | null];

function polyNext(s: number[], k: number, min: number): number | null {
  if (s.length < min) return null;
  const t = [s];
  for (let i = 0; i < k; i++) t.push(df(t[i] as number[]));
  if (!same(t[k] as number[]) || (t[k] as number[]).length < 2) return null;
  let add = (t[k] as number[]).at(-1) as number;
  for (let i = k - 1; i >= 0; i--) add += (t[i] as number[]).at(-1) as number;
  return add;
}

function gpNext(s: number[], min: number): number | null {
  if (s.length < min || s.some((x) => x === 0) || s[0] === s[1]) return null;
  for (let i = 1; i < s.length - 1; i++) if ((s[i] as number) ** 2 !== (s[i - 1] as number) * (s[i + 1] as number)) return null;
  const v = ((s.at(-1) as number) ** 2) / (s.at(-2) as number);
  return isInt(v) ? v : null;
}

/** Sub-rules for a short list (sub-series, differences): name and next. */
const SUBS: Rule[] = [
  ['AP', (s) => (s.length >= 2 && same(df(s)) ? (s.at(-1) as number) + (df(s)[0] as number) : null)],
  ['GP', (s) => gpNext(s, 2)],
  ['quadratic', (s) => polyNext(s, 2, 4)],
  ['squares', (s) => {
    if (s.length < 2) return null;
    const r = s.map((x) => Math.round(Math.sqrt(Math.max(0, x))));
    return s.every((x, i) => (r[i] as number) ** 2 === x && (i === 0 || r[i] === (r[i - 1] as number) + 1)) ? ((r.at(-1) as number) + 1) ** 2 : null;
  }],
  ['cubes', (s) => {
    if (s.length < 2) return null;
    const r = s.map((x) => Math.round(Math.cbrt(x)));
    return s.every((x, i) => (r[i] as number) ** 3 === x && (i === 0 || r[i] === (r[i - 1] as number) + 1)) ? ((r.at(-1) as number) + 1) ** 3 : null;
  }],
  ['primes', (s) => {
    if (s.length < 2) return null;
    const at = PR.indexOf(s[0] as number);
    return at >= 0 && s.every((x, i) => PR[at + i] === x) ? (PR[at + s.length] ?? null) : null;
  }],
  ['fibonacci', (s) => (s.length >= 2 && s.every((x, i) => i < 2 || x === (s[i - 1] as number) + (s[i - 2] as number)) ? (s.at(-1) as number) + (s.at(-2) as number) : null)],
];

function altOpsNext(s: number[]): number | null {
  if (s.length < 5) return null;
  const steps = s.slice(1).map((y, i) => [s[i] as number, y] as const);
  const opOf = (group: (readonly [number, number])[]): ((x: number) => number) | null => {
    const adds = group.map(([x, y]) => y - x);
    if (same(adds)) return (x) => x + (adds[0] as number);
    if (group.every(([x, y]) => x !== 0 && isInt(y / x)) && same(group.map(([x, y]) => y / x))) {
      const r = (group[0] as readonly [number, number])[1] / (group[0] as readonly [number, number])[0];
      return (x) => x * r;
    }
    if (group.every(([x, y]) => y !== 0 && isInt(x / y)) && same(group.map(([x, y]) => x / y))) {
      const r = (group[0] as readonly [number, number])[0] / (group[0] as readonly [number, number])[1];
      return (x) => x / r;
    }
    return null;
  };
  const even = opOf(steps.filter((_, i) => i % 2 === 0));
  const odd = opOf(steps.filter((_, i) => i % 2 === 1));
  if (even === null || odd === null) return null;
  const f = steps.length % 2 === 0 ? even : odd;
  const v = f(s.at(-1) as number);
  return isInt(v) ? v : null;
}

const RULES: Rule[] = [
  ['AP', (s) => polyNext(s, 1, 4)],
  ['second differences', (s) => polyNext(s, 2, 5)],
  ['third differences', (s) => polyNext(s, 3, 6)],
  ['GP', (s) => gpNext(s, 4)],
  ['x·a + b', (s) => {
    if (s.length < 5) return null;
    for (let a = -3; a <= 10; a++) {
      if (a === 0 || a === 1) continue;
      const b = (s[1] as number) - a * (s[0] as number);
      if (s.every((x, i) => i === 0 || x === a * (s[i - 1] as number) + b)) return a * (s.at(-1) as number) + b;
    }
    return null;
  }],
  ['x·a + growing add', (s) => {
    if (s.length < 5) return null;
    for (let a = 2; a <= 5; a++) {
      const e = s.slice(1).map((y, i) => y - a * (s[i] as number));
      if (same(df(e)) && (df(e)[0] as number) !== 0) return a * (s.at(-1) as number) + (e.at(-1) as number) + (df(e)[0] as number);
    }
    return null;
  }],
  ['multipliers in AP', (s) => {
    if (s.length < 4 || s.some((x) => x === 0)) return null;
    const r = s.slice(1).map((y, i) => y / (s[i] as number));
    if (!r.every(isInt) || !same(df(r)) || (df(r)[0] as number) === 0) return null;
    return (s.at(-1) as number) * ((r.at(-1) as number) + (df(r)[0] as number));
  }],
  ['×n then ±n', (s) => {
    if (s.length < 4) return null;
    for (let m = 1; m <= 5; m++) {
      for (const sg of [1, -1]) {
        if (s.every((x, i) => i === 0 || x === (s[i - 1] as number) * (m + i - 1) + sg * (m + i - 1))) {
          const k = m + s.length - 1;
          return (s.at(-1) as number) * k + sg * k;
        }
      }
    }
    return null;
  }],
  ['×n then + constant', (s) => {
    if (s.length < 5) return null;
    for (let m = 1; m <= 5; m++) {
      const c = (s[1] as number) - (s[0] as number) * m;
      if (c !== 0 && s.every((x, i) => i === 0 || x === (s[i - 1] as number) * (m + i - 1) + c)) return (s.at(-1) as number) * (m + s.length - 1) + c;
    }
    return null;
  }],
  ['fibonacci + c', (s) => {
    if (s.length < 5) return null;
    const c = (s[2] as number) - (s[1] as number) - (s[0] as number);
    return s.every((x, i) => i < 2 || x === (s[i - 1] as number) + (s[i - 2] as number) + c) ? (s.at(-1) as number) + (s.at(-2) as number) + c : null;
  }],
  ['sum of three before', (s) => (s.length >= 5 && s.every((x, i) => i < 3 || x === (s[i - 1] as number) + (s[i - 2] as number) + (s[i - 3] as number)) ? (s.at(-1) as number) + (s.at(-2) as number) + (s.at(-3) as number) : null)],
  ['x² + c', (s) => {
    if (s.length < 4) return null;
    const c = (s[1] as number) - (s[0] as number) ** 2;
    return s.every((x, i) => i === 0 || x === (s[i - 1] as number) ** 2 + c) ? (s.at(-1) as number) ** 2 + c : null;
  }],
  ...SUBS.filter(([n]) => n !== 'AP' && n !== 'quadratic').map(([n, f]): Rule => [`differences: ${n}`, (s) => {
    const d = df(s);
    if (d.length < 4) return null;
    const nd = f(d);
    return nd === null ? null : (s.at(-1) as number) + nd;
  }]),
  ...SUBS.flatMap(([na, fa]) => SUBS.map(([nb, fb]): Rule => [`two sub-series: ${na} and ${nb}`, (s) => {
    const a = s.filter((_, i) => i % 2 === 0);
    const b = s.filter((_, i) => i % 2 === 1);
    if (a.length < 3 || b.length < 3) return null;
    if (fa(a.slice(0, -1)) !== a.at(-1) || fb(b.slice(0, -1)) !== b.at(-1)) return null;
    return s.length % 2 === 0 ? fa(a) : fb(b);
  }])),
  ['two steps by turns', altOpsNext],
  ['powers ± alternating constant', (s) => {
    if (s.length < 4) return null;
    for (const p of [2, 3]) {
      for (let n0 = 0; n0 <= 30; n0++) {
        const c0 = (s[0] as number) - n0 ** p;
        const c1 = (s[1] as number) - (n0 + 1) ** p;
        if (Math.abs(c0) > 6 || Math.abs(c1) > 6) continue;
        if (s.every((x, i) => x === (n0 + i) ** p + (i % 2 === 0 ? c0 : c1))) return (n0 + s.length) ** p + (s.length % 2 === 0 ? c0 : c1);
      }
    }
    return null;
  }],
  ['squares and cubes by turns ± c', (s) => {
    if (s.length < 4) return null;
    for (let n0 = 0; n0 <= 25; n0++) {
      for (const first of [2, 3]) {
        const pw = (j: number) => (j % 2 === 0 ? first : 5 - first);
        const c = (s[0] as number) - n0 ** pw(0);
        if (Math.abs(c) > 5) continue;
        if (s.every((x, j) => x === (n0 + j) ** pw(j) + c)) return (n0 + s.length) ** pw(s.length) + c;
      }
    }
    return null;
  }],
  ['primes + c', (s) => {
    if (s.length < 4) return null;
    for (let k = 0; k < 40; k++) {
      const c = (s[0] as number) - (PR[k] as number);
      if (s.every((x, i) => x === (PR[k + i] as number) + c)) return (PR[k + s.length] as number) + c;
    }
    return null;
  }],
];

const tail = (text: string) => text.slice(text.lastIndexOf(': ') + 2).split(', ');
const L = (c: string) => c.charCodeAt(0) - 64;
const C4 = ['Q15.alternating-next', 'Q15.alternating-mixed-missing', 'Q15.alternating-nth-term'];

/**
 * The rules a learner could fairly defend for a template. Two exotic readings are left out: the
 * consecutive primes shifted by a constant, and 'add the two before' inside two interleaved
 * sub-series of a series that is not set as an alternating one.
 */
function simpleRules(id: string): Rule[] {
  return RULES.filter(([n]) => n !== 'primes + c' && (C4.includes(id) || !(n.startsWith('two sub-series') && n.includes('fibonacci'))));
}
const nextBy = (rules: Rule[], s: number[]) => {
  const out = new Map<number, string>();
  for (const [n, f] of rules) {
    const v = f(s);
    if (v !== null && isInt(v) && !out.has(v)) out.set(v, n);
  }
  return out;
};
const wholeBy = (rules: Rule[], s: number[]) => rules.filter(([, f]) => f(s.slice(0, -1)) === s.at(-1)).map(([n]) => n);

const branches = new Map<string, Set<string>>();
const saw = (id: string, b: string) => branches.set(id, (branches.get(id) ?? new Set()).add(b));

/** Each wrong option is the value of the first slip whose pattern matches its mistake. */
type Slip = [RegExp, number | string];
function slips(q: McqQuestion, where: string, list: Slip[]): void {
  for (const e of q.errors) {
    const shown = q.options.find((o) => o.id === e.value)?.text ?? '';
    const s = list.find(([re]) => re.test(e.mistake));
    expect(s, `${where}: unknown mistake "${e.mistake}"`).toBeDefined();
    expect(shown, `${where}: ${e.mistake}`).toBe(String(s?.[1]));
  }
}

const SERIES = [
  'Q15.ap-next', 'Q15.rising-difference-next', 'Q15.ratio-next', 'Q15.square-series-next', 'Q15.alternating-next',
  'Q15.second-difference-missing', 'Q15.special-difference-next', 'Q15.multiply-add-next', 'Q15.successive-multiplier-next',
  'Q15.cube-series-next', 'Q15.alternating-mixed-missing', 'Q15.alternating-operations-next', 'Q15.square-cube-alternate-next',
  'Q15.letter-step-next', 'Q15.letter-rising-gap-next',
];

describe('Q15 examiner probe: one answer under rules of the examiner’s own', () => {
  for (const id of SERIES) {
    it(`${id}: the answer is what the rules give and no wrong option fits a simple rule (seeds 1000 to 1300)`, () => {
      const letters = id.includes('letter');
      const rules = simpleRules(id);
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const where = `${id} seed ${seed}`;
        const val = (t: string) => (letters ? L(t) : Number(t));
        const toks = tail(q.prompt.text);
        const gap = toks.indexOf('?');
        const terms = toks.map((t) => (t === '?' ? NaN : val(t)));
        const ans = val(answerText(q));
        const wrong = wrongs(q).map(val);
        saw(id, gap === toks.length - 1 ? 'gap at end' : `gap at ${gap}`);
        if (gap === toks.length - 1) {
          const nx = nextBy(rules, terms.slice(0, -1));
          expect(nx.has(ans), `${where}: answer ${ans} from no rule`).toBe(true);
          for (const w of wrong) expect(nx.get(w), `${where}: wrong option ${w}`).toBeUndefined();
        } else {
          expect(wholeBy(rules, terms.map((t, i) => (i === gap ? ans : t))).length, `${where}: answer`).toBeGreaterThan(0);
          for (const w of wrong) expect(wholeBy(rules, terms.map((t, i) => (i === gap ? w : t))), `${where}: wrong option ${w}`).toEqual([]);
        }
      }
    });
  }

  it('wrong-term: only the answer can be put right, under the examiner’s rules', () => {
    const rules = simpleRules('Q15.wrong-term');
    for (const seed of SEEDS) {
      const q = build('Q15.wrong-term', seed);
      const s = tail(q.prompt.text).map(Number);
      for (const t of [answerText(q), ...wrongs(q)]) {
        const at = s.indexOf(Number(t));
        let fixable = false;
        for (let v = Math.max(0, (s[Math.max(0, at - 1)] as number) - 5); v <= (s[Math.min(6, at + 1)] as number) + 60 && !fixable; v++) {
          if (v !== s[at] && wholeBy(rules, s.map((x, i) => (i === at ? v : x))).length > 0) fixable = true;
        }
        expect(fixable, `seed ${seed}: ${t}`).toBe(t === answerText(q));
      }
      saw('Q15.wrong-term', `wrong at place ${s.indexOf(Number(answerText(q))) + 1}`);
    }
  });

  it('alternating-nth-term: every rule that fits the eight terms gives the answer', () => {
    for (const seed of SEEDS) {
      const q = build('Q15.alternating-nth-term', seed);
      const n = Number(/the (\d+)(st|nd|rd|th) term/.exec(q.prompt.text)?.[1]);
      const g = tail(q.prompt.text).map(Number);
      const odd = g.filter((_, i) => i % 2 === 0);
      const even = g.filter((_, i) => i % 2 === 1);
      const sub = n % 2 === 1 ? odd : even;
      const k = n % 2 === 1 ? (n + 1) / 2 : n / 2;
      const d = (sub[1] as number) - (sub[0] as number);
      expect(answerText(q), `seed ${seed}`).toBe(String((sub[0] as number) + (k - 1) * d));
      saw('Q15.alternating-nth-term', n % 2 === 1 ? 'odd place' : 'even place');
      for (const [name, f] of simpleRules('Q15.alternating-nth-term')) {
        if (f(g.slice(0, -1)) !== g.at(-1)) continue;
        let seq = [...g];
        while (seq.length < n) {
          const v = f(seq);
          if (v === null) break;
          seq = [...seq, v];
        }
        if (seq.length === n) expect(String(seq[n - 1]), `seed ${seed}: ${name}`).toBe(answerText(q));
      }
    }
  });

  it('letter-group-next: no wrong group continues every column under a simple rule', () => {
    const rules = SUBS.filter(([n]) => n !== 'fibonacci' && n !== 'primes');
    for (const seed of SEEDS) {
      const q = build('Q15.letter-group-next', seed);
      const groups = tail(q.prompt.text).filter((g) => g !== '?');
      const cols = (o: string) => [0, 1, 2].every((c) => wholeBy(rules, [...groups.map((g) => L(g[c] as string)), L(o[c] as string)]).length > 0);
      expect(cols(answerText(q)), `seed ${seed}`).toBe(true);
      for (const w of wrongs(q)) expect(cols(w), `seed ${seed}: ${w}`).toBe(false);
      const steps = [...(groups[0] as string)].slice(1).map((c, i) => L(c) - L((groups[0] as string)[i] as string));
      saw('Q15.letter-group-next', (steps[0] as number) > 0 ? 'letters rise in a group' : 'letters fall in a group');
    }
  });
});

// ---------------------------------------------------------------- letter codes of the examiner's own

const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const P = (w: string) => [...w].map((c) => A.indexOf(c) + 1);
const W = (ps: number[]) => (ps.every((p) => p >= 1 && p <= 26) ? ps.map((p) => A[p - 1]).join('') : '');
const rev = (w: string) => [...w].reverse().join('');
type Code = [string, (w: string) => string];
/** Moves that are fixed, grow letter by letter, or take turns; the word reversed and moved; opposite letters, moved or reversed. */
const MY_CODES: Code[] = (() => {
  const out: Code[] = [];
  for (let a = -25; a <= 25; a++) {
    for (let d = -6; d <= 6; d++) out.push([`move ${a} growing ${d}`, (w) => W(P(w).map((p, i) => p + a + d * i))]);
    for (let b = -25; b <= 25; b++) if (b !== a) out.push([`moves ${a} and ${b} by turns`, (w) => W(P(w).map((p, i) => p + (i % 2 === 0 ? a : b)))]);
    out.push([`reversed, move ${a}`, (w) => W(P(rev(w)).map((p) => p + a))]);
  }
  for (let k = -3; k <= 3; k++) {
    out.push([`opposite, move ${k}`, (w) => W(P(w).map((p) => 27 - p + k))]);
    out.push([`reversed, opposite, move ${k}`, (w) => W(P(rev(w)).map((p) => 27 - p + k))]);
  }
  return out;
})();
const CAPS = (s: string) => [...s.matchAll(/\b[A-Z]{3,}\b/g)].map((m) => m[0]);

describe('Q15 examiner probe: codes', () => {
  for (const id of ['Q15.shift-code', 'Q15.opposite-letter-code', 'Q15.position-shift-code', 'Q15.reverse-shift-code']) {
    it(`${id}: every code of the examiner's that fits the example gives the answer, and the slips are exact`, () => {
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const where = `${id} seed ${seed}`;
        const [w, c, t] = CAPS(q.prompt.text) as [string, string, string];
        const outs = new Set(MY_CODES.filter(([, f]) => f(w) === c).map(([, f]) => f(t)).filter((x) => x !== ''));
        expect([...outs], where).toEqual([answerText(q)]);
        const mv = P(c).map((p, i) => p - (P(w)[i] as number));
        if (id === 'Q15.shift-code') {
          const k = mv[0] as number;
          saw(id, k > 0 ? 'moves on' : 'moves back');
          slips(q, where, [
            [/wrong way/, W(P(t).map((p) => p - k))],
            [/reverse order/, rev(answerText(q))],
            [new RegExp(`Moved each letter ${Math.abs(k) + 1} places`), W(P(t).map((p) => p + k + Math.sign(k)))],
            [new RegExp(`Moved each letter ${Math.abs(k) - 1} place`), W(P(t).map((p) => p + k - Math.sign(k)))],
          ]);
        }
        if (id === 'Q15.opposite-letter-code') {
          saw(id, 'opposite');
          const k = mv[0] as number;
          slips(q, where, [
            [/26 − its place/, W(P(t).map((p) => 26 - p))],
            [/28 − its place/, W(P(t).map((p) => 28 - p))],
            [/reverse order/, rev(answerText(q))],
            [/read from the first letter/, W(P(t).map((p) => p + k))],
          ]);
        }
        if (id === 'Q15.position-shift-code') {
          const a = mv[0] as number;
          const d = (mv[1] as number) - a;
          saw(id, `${a > 0 ? 'on' : 'back'}, growing by ${Math.abs(d)}`);
          const sg = Math.sign(a);
          slips(q, where, [
            [/first letter’s move to every letter/, W(P(t).map((p) => p + a))],
            [/one letter too late/, W(P(t).map((p, i) => p + a + d * (i + 1)))],
            [/wrong way/, W(P(t).map((p, i) => p - a - d * i))],
            [/grow by \d+ from letter/, W(P(t).map((p, i) => p + a + (d + sg) * i))],
          ]);
        }
        if (id === 'Q15.reverse-shift-code') {
          const k = (P(c)[0] as number) - (P(w).at(-1) as number);
          saw(id, k > 0 ? 'moves on' : 'moves back');
          slips(q, where, [
            [/did not reverse/, W(P(t).map((p) => p + k))],
            [/moved the letters the wrong way/, W(P(rev(t)).map((p) => p - k))],
            [/moved each letter \d+ places/, W(P(rev(t)).map((p) => p + k + Math.sign(k)))],
            [/did not move the letters/, rev(t)],
          ]);
        }
      }
    });
  }

  it('decode-shift: only the answer is coded as the code word, and the slips are exact', () => {
    for (const seed of SEEDS) {
      const q = build('Q15.decode-shift', seed);
      const where = `decode-shift seed ${seed}`;
      const [w, c, coded] = CAPS(q.prompt.text) as [string, string, string];
      const k = (P(c)[0] as number) - (P(w)[0] as number);
      saw('Q15.decode-shift', k > 0 ? 'code moves on' : 'code moves back');
      expect(answerText(q), where).toBe(W(P(coded).map((p) => p - k)));
      for (const o of wrongs(q)) expect(MY_CODES.some(([, f]) => f(w) === c && f(o) === coded), `${where}: ${o}`).toBe(false);
      slips(q, where, [
        [/same way as the code/, W(P(coded).map((p) => p + k))],
        [/reverse order/, rev(answerText(q))],
        [new RegExp(`back ${Math.abs(k) + 1} places`), W(P(coded).map((p) => p - k - Math.sign(k)))],
        [new RegExp(`back ${Math.abs(k) - 1} places`), W(P(coded).map((p) => p - k + Math.sign(k)))],
        [/code itself/, coded],
      ]);
    }
  });

  it('letter-number-code: every number rule of the examiner’s that fits gives the answer, and the slips are exact', () => {
    for (const seed of SEEDS) {
      const q = build('Q15.letter-number-code', seed);
      const where = `letter-number-code seed ${seed}`;
      const [w, t] = CAPS(q.prompt.text) as [string, string];
      const code = (/\d+(?:-\d+)+/.exec(q.prompt.text)?.[0] ?? '').split('-').map(Number);
      const rules: ((p: number, i: number, n: number) => number)[] = [];
      for (let m = 1; m <= 5; m++) for (let k = -15; k <= 15; k++) rules.push((p) => m * p + k, (p) => m * (27 - p) + k);
      for (let k = -5; k <= 5; k++) rules.push((p) => p * p + k);
      rules.push((p, i) => p * (i + 1), (p, i) => p + i + 1, (p, _i, n) => p * n, (p, _i, n) => p + n);
      const outs = new Set<string>();
      for (const f of rules) {
        const enc = (x: string) => P(x).map((p, i) => f(p, i, x.length)).join('-');
        if (enc(w) === code.join('-')) outs.add(enc(t));
        if (enc(rev(w)) === code.join('-')) outs.add(enc(rev(t)));
      }
      expect([...outs], where).toEqual([answerText(q)]);
      // The rule from the first two different letters: value = m × place + k.
      const ps = P(w);
      const j = ps.findIndex((p) => p !== ps[0]);
      const m = ((code[j] as number) - (code[0] as number)) / ((ps[j] as number) - (ps[0] as number));
      const k = (code[0] as number) - m * (ps[0] as number);
      const f = (p: number) => m * p + k;
      saw('Q15.letter-number-code', m === 1 ? 'place + k' : m === -1 ? 'from Z' : `place × ${m}`);
      const enc = (g: (p: number) => number) => P(t).map(g).join('-');
      const c0 = code[0] as number;
      const p0 = ps[0] as number;
      slips(q, where, [
        [/Counted A as 0/, enc((p) => f(p - 1))],
        [/Counted A as 2/, enc((p) => f(p + 1))],
        [/places from Z instead/, enc((p) => f(27 - p))],
        [/places from A instead/, enc((p) => p)],
        [/first letter alone/, m === 1 ? enc((p) => p * (c0 / p0)) : enc((p) => p + (c0 - p0))],
      ]);
    }
  });

  for (const id of ['Q15.letter-digit-code', 'Q15.digit-letter-decode']) {
    it(`${id}: the letters and digits read off the examples give the answer, and the slips are exact`, () => {
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const where = `${id} seed ${seed}`;
        const words = CAPS(q.prompt.text);
        const codes = [...q.prompt.text.matchAll(/\b\d{3,}\b/g)].map((m) => m[0]);
        const [w1, w2] = words as [string, string];
        const [c1, c2] = codes as [string, string];
        const dig = new Map<string, string>();
        [...w1].forEach((l, i) => dig.set(l, c1[i] as string));
        [...w2].forEach((l, i) => dig.set(l, c2[i] as string));
        expect(new Set(dig.values()).size, where).toBe(dig.size);
        const letter = new Map([...dig].map(([l, d]) => [d, l]));
        const word = id === 'Q15.letter-digit-code' ? (words[2] as string) : [...(codes[2] as string)].map((d) => letter.get(d)).join('');
        const shown = id === 'Q15.letter-digit-code' ? [...word].map((l) => dig.get(l)).join('') : word;
        expect(answerText(q), where).toBe(shown);
        saw(id, w1.length === w2.length ? 'examples of one length' : 'examples of two lengths');
        const list: Slip[] = [[/reverse order/, rev(shown)]];
        for (const l of new Set(word)) {
          const [own, other] = w1.includes(l) ? [w1, w2] : [w2, w1];
          const at = other[own.indexOf(l)];
          if (at === undefined) continue;
          if (id === 'Q15.letter-digit-code') list.push([new RegExp(`digit for ${l} from the same place in ${other}`), [...word].map((x) => (x === l ? dig.get(at) : dig.get(x))).join('')]);
          else list.push([new RegExp(`Read ${dig.get(l)} as the letter in the same place of ${other}`), [...word].map((x) => (x === l ? at : x)).join('')]);
        }
        slips(q, where, list);
      }
    });
  }

  it('sentence-code: trying every pairing of words and codes leaves only the answer', () => {
    for (const seed of SEEDS) {
      const q = build('Q15.sentence-code', seed);
      const word = /code for ‘(\w+)’/.exec(q.prompt.text)?.[1] ?? '';
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => [(r[0] ?? '').split(' '), (r[1] ?? '').split(' ')] as [string[], string[]]);
      const words = [...new Set(rows.flatMap(([w]) => w))];
      const codes = [...new Set(rows.flatMap(([, c]) => c))];
      const found = new Set<string>();
      const perm = (left: string[], chosen: string[]) => {
        if (chosen.length === words.length) {
          const m = new Map(words.map((w, i) => [w, chosen[i] as string]));
          if (rows.every(([ws, cs]) => ws.map((w) => m.get(w)).sort().join() === [...cs].sort().join())) found.add(m.get(word) ?? '');
          return;
        }
        for (const c of left) perm(left.filter((x) => x !== c), [...chosen, c]);
      };
      perm(codes, []);
      expect([...found], `seed ${seed}`).toEqual([answerText(q)]);
      saw('Q15.sentence-code', 'three sentences');
    }
  });
});

// ---------------------------------------------------------------- odd ones out

const isPr = (n: number) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
const sqr = (n: number) => n >= 0 && Math.round(Math.sqrt(n)) ** 2 === n;
const cub = (n: number) => Math.round(Math.cbrt(n)) ** 3 === n;
function singled<T>(items: T[], props: ((x: T) => boolean)[], onlyLacking = false): Set<number> {
  const out = new Set<number>();
  for (const f of props) {
    const fl = items.map(f);
    const yes = fl.filter(Boolean).length;
    if (yes === 1 && !onlyLacking) out.add(fl.indexOf(true));
    if (yes === items.length - 1) out.add(fl.indexOf(false));
  }
  return out;
}

describe('Q15 examiner probe: odd ones out', () => {
  it('odd-number-out: prime, square, cube, parity, small multiples and size set apart only the answer', () => {
    const props = [isPr, sqr, cub, (n: number) => n % 2 === 0, ...[3, 5, 7, 11].map((m) => (n: number) => n % m === 0), (n: number) => n < 100, (n: number) => n >= 100];
    for (const seed of SEEDS) {
      const q = build('Q15.odd-number-out', seed);
      const items = tail(q.prompt.text).map(Number);
      const ans = items.indexOf(Number(answerText(q)));
      expect([...singled(items, props)], `seed ${seed}: ${q.prompt.text}`).toEqual([ans]);
      const rest = items.filter((_, i) => i !== ans);
      saw('Q15.odd-number-out', rest.every(isPr) ? 'primes' : rest.every(cub) ? 'cubes' : 'squares');
    }
  });

  it('odd-letter-number-pair: no rule linking number to letter fits three items but the answer', () => {
    type LP = [number, number];
    const props: ((x: LP) => boolean)[] = [];
    for (let m = 1; m <= 4; m++) for (let k = -5; k <= 5; k++) props.push(([p, n]) => n === m * p + k, ([p, n]) => n === m * (27 - p) + k);
    props.push(([p, n]) => n === p * p, ([p, n]) => n % p === 0);
    for (const seed of SEEDS) {
      const q = build('Q15.odd-letter-number-pair', seed);
      const items = tail(q.prompt.text).map((x): LP => [L(x[0] as string), Number(x.slice(1))]);
      const ans = tail(q.prompt.text).indexOf(answerText(q));
      expect([...singled(items, props, true)], `seed ${seed}`).toEqual([ans]);
      expect(q.conventions.join(' '), `seed ${seed}`).toMatch(/number is found from the place of the letter/);
      const m = (items.find((_, i) => i !== ans) as LP)[1] / (items.find((_, i) => i !== ans) as LP)[0];
      saw('Q15.odd-letter-number-pair', `number = ${m} × place`);
    }
  });

  it('odd-pair-out: no relation of the examiner’s fits three pairs but the answer', () => {
    type NP = [number, number];
    const props: ((x: NP) => boolean)[] = [];
    for (let m = 1; m <= 40; m++) for (let k = -5; k <= 5; k++) props.push(([a, b]) => b === m * a + k);
    for (let k = -6; k <= 6; k++) {
      props.push(([a, b]) => b === a * a + k, ([a, b]) => b === a ** 3 + k, ([a, b]) => b === 2 * a * a + k);
      for (let m = -3; m <= 3; m++) props.push(([a, b]) => b === a * a + m * a + k);
    }
    for (let r = 0; r <= 5; r++) props.push(([a, b]) => b % a === r);
    props.push(([, b]) => b % 2 === 0, ([, b]) => isPr(b), ([, b]) => sqr(b), ([, b]) => cub(b));
    for (const seed of SEEDS) {
      const q = build('Q15.odd-pair-out', seed);
      const pairs = [...q.prompt.text.matchAll(/\((\d+), (\d+)\)/g)].map((m): NP => [Number(m[1]), Number(m[2])]);
      const ans = pairs.findIndex(([a, b]) => `(${a}, ${b})` === answerText(q));
      expect([...singled(pairs, props, true)], `seed ${seed}`).toEqual([ans]);
      saw('Q15.odd-pair-out', /^the [a-z ,0-9]+/.exec(q.explanation.split(' the second number is ')[1] ?? '')?.[0] ?? '?');
    }
  });
});

// ---------------------------------------------------------------- slips of the series templates, recomputed from the prompt

describe('Q15 examiner probe: series slips', () => {
  it('every wrong option of the changed series templates is the exact result of its named slip', () => {
    for (const seed of SEEDS) {
      // alternating-next
      let q = build('Q15.alternating-next', seed);
      let g = tail(q.prompt.text).slice(0, -1).map(Number);
      const n = g.length;
      const mine = g.filter((_, i) => i % 2 === n % 2);
      const other = g.filter((_, i) => i % 2 !== n % 2);
      const dm = (mine[1] as number) - (mine[0] as number);
      const dO = (other[1] as number) - (other[0] as number);
      const ans = (mine.at(-1) as number) + dm;
      expect(answerText(q), `alternating-next ${seed}: ${q.prompt.text}`).toBe(String(ans));
      expect(mine[0] === dm, `alternating-next seed ${seed}: a, 2a, 3a sub-series`).toBe(false);
      saw('Q15.alternating-next', `${n} terms`);
      slips(q, `alternating-next ${seed}`, [
        [/wrong sub-series/, (other.at(-1) as number) + dO],
        [/one place too far/, ans + dm],
        [/one series/, 2 * (g.at(-1) as number) - (g.at(-2) as number)],
      ]);
      // alternating-mixed-missing
      q = build('Q15.alternating-mixed-missing', seed);
      const toks = tail(q.prompt.text);
      const gap = toks.indexOf('?');
      const t = toks.map(Number);
      const mineM = t.filter((_, i) => i % 2 === gap % 2);
      const at = Math.floor(gap / 2);
      const otherM = t.filter((_, i) => i % 2 !== gap % 2);
      const isGp = same(df(otherM));
      const pairAt = mineM.findIndex((x, i) => !Number.isNaN(x) && !Number.isNaN(mineM[i + 1] as number) && i + 1 < mineM.length);
      const r = isGp ? (mineM[pairAt + 1] as number) / (mineM[pairAt] as number) : NaN;
      const e = isGp ? (df(otherM)[0] as number) : (mineM[pairAt + 1] as number) - (mineM[pairAt] as number);
      const rr = isGp ? r : (otherM[1] as number) / (otherM[0] as number);
      const subPrev = mineM[at - 1] as number;
      const answerM = isGp ? subPrev * r : subPrev + e;
      const before = t[gap - 1] as number;
      expect(answerText(q), `alternating-mixed ${seed}: ${q.prompt.text}`).toBe(String(answerM));
      saw('Q15.alternating-mixed-missing', `${isGp ? 'gap in the ratio series' : 'gap in the difference series'}${gap === 7 ? ', at the end' : ''}`);
      slips(q, `alternating-mixed-missing ${seed}`, isGp
        ? [
            [/other sub-series’ rule to the term just before/, before + e],
            [new RegExp(`Added ${e} to ${subPrev}`), subPrev + e],
            [/as a difference series/, subPrev + (subPrev - (mineM[at - 2] as number))],
            [/one place too far/, answerM * r],
          ]
        : [
            [/other sub-series’ rule to the term just before/, before * rr],
            [new RegExp(`Multiplied ${subPrev} by`), subPrev * rr],
            [/one place too far/, answerM + e],
            [/step to the term just before the gap/, before + e],
          ]);
      // alternating-operations-next
      q = build('Q15.alternating-operations-next', seed);
      g = tail(q.prompt.text).slice(0, -1).map(Number);
      const mulFirst = Number.isInteger((g[1] as number) / (g[0] as number)) && (g[3] as number) / (g[2] as number) === (g[1] as number) / (g[0] as number) && (g[5] as number) / (g[4] as number) === (g[1] as number) / (g[0] as number);
      const m = mulFirst ? (g[1] as number) / (g[0] as number) : (g[2] as number) / (g[1] as number);
      const b = mulFirst ? (g[2] as number) - (g[1] as number) : (g[1] as number) - (g[0] as number);
      const last = g[5] as number;
      const nextMul = !mulFirst;
      const a2 = nextMul ? last * m : last + b;
      expect(answerText(q), `alternating-ops ${seed}: ${q.prompt.text}`).toBe(String(a2));
      saw('Q15.alternating-operations-next', nextMul ? 'next step multiplies' : 'next step adds');
      slips(q, `alternating-operations-next ${seed}`, [
        [/Repeated the last step/, nextMul ? last + b : last * m],
        [/both steps at once/, nextMul ? last * m + b : (last + b) * m],
        [/Added the last step again/, nextMul ? (last + b) * m : 'none'],
        [/difference series/, 2 * last - (g[4] as number)],
      ]);
      // multiply-add-next
      q = build('Q15.multiply-add-next', seed);
      g = tail(q.prompt.text).slice(0, -1).map(Number);
      const mm = [2, 3].find((x) => g.every((y, i) => i === 0 || y === x * (g[i - 1] as number) + ((g[1] as number) - x * (g[0] as number)))) as number;
      const bb = (g[1] as number) - mm * (g[0] as number);
      const lastA = g[4] as number;
      expect(answerText(q)).toBe(String(mm * lastA + bb));
      expect(q.errors.map((x) => x.why).join(' ')).not.toMatch(/= -\d/);
      saw('Q15.multiply-add-next', bb > 0 ? 'adds' : 'subtracts');
      slips(q, `multiply-add-next ${seed}`, [
        [/left out/, mm * lastA],
        [/wrong order/, mm * (lastA + bb)],
        [/difference series/, 2 * lastA - (g[3] as number)],
        [/instead of/, mm * lastA - bb],
      ]);
    }
  });

  it('every branch of every template appears in seeds 1000 to 1300', () => {
    const expected: [string, string[]][] = [
      ['Q15.alternating-next', ['6 terms', '7 terms']],
      ['Q15.alternating-mixed-missing', ['gap in the ratio series', 'gap in the difference series', 'gap in the ratio series, at the end', 'gap in the difference series, at the end']],
      ['Q15.alternating-operations-next', ['next step multiplies', 'next step adds']],
      ['Q15.multiply-add-next', ['adds', 'subtracts']],
      ['Q15.second-difference-missing', ['gap at 2', 'gap at 3', 'gap at 4']],
      ['Q15.shift-code', ['moves on', 'moves back']],
      ['Q15.reverse-shift-code', ['moves on', 'moves back']],
      ['Q15.decode-shift', ['code moves on', 'code moves back']],
      ['Q15.position-shift-code', ['on, growing by 1', 'on, growing by 2', 'back, growing by 1', 'back, growing by 2']],
      ['Q15.letter-number-code', ['place + k', 'from Z', 'place × 2', 'place × 3']],
      ['Q15.letter-group-next', ['letters rise in a group', 'letters fall in a group']],
      ['Q15.odd-number-out', ['primes', 'squares', 'cubes']],
      ['Q15.odd-letter-number-pair', ['number = 1 × place', 'number = 2 × place', 'number = 3 × place']],
      ['Q15.alternating-nth-term', ['odd place', 'even place']],
      ['Q15.letter-digit-code', ['examples of one length', 'examples of two lengths']],
    ];
    for (const [id, bs] of expected) for (const b of bs) expect(branches.get(id)?.has(b), `${id}: ${b}`).toBe(true);
    expect(branches.get('Q15.odd-pair-out')?.size ?? 0).toBe(6);
  });
});

// ---------------------------------------------------------------- small-letter blank series

/**
 * Re-read from the printed row alone. The examiner's own solver: a block length q fits the row
 * when, at each place of the block, every letter shown agrees; it fixes a filling when every place
 * shows a letter. Every fitting length up to half the row must fix the marked answer, and no wrong
 * option may fill the row into any other reading checked here: a repeat of any length up to half,
 * the whole row read the same both ways, or a growing pattern of runs (aa bb aaa bbb, or one letter
 * more each time round a cycle of two or three letters). Every wrong option must equal its named
 * slip, recomputed here from the block.
 */
describe('Q15 examiner probe: small-letter blank series', () => {
  const BL = ['Q15.letter-blanks', 'Q15.letter-blanks-hidden-block'];
  const rowOf = (q: McqQuestion) => q.prompt.text.slice(q.prompt.text.lastIndexOf(': ') + 2).split(' ');
  const blanks = (row: string[]) => row.flatMap((t, i) => (t === '_' ? [i] : []));
  const put = (row: string[], s: string) => {
    const out = [...row];
    blanks(row).forEach((i, k) => (out[i] = s[k] ?? '?'));
    return out;
  };
  /** The filling a block length q gives, or null when q does not fit or leaves a place unseen. */
  const fillFor = (row: string[], q: number): string | null => {
    const at: (string | undefined)[] = Array.from({ length: q }, () => undefined);
    for (let i = 0; i < row.length; i++) {
      const t = row[i] as string;
      if (t === '_') continue;
      if (at[i % q] !== undefined && at[i % q] !== t) return null;
      at[i % q] = t;
    }
    if (at.some((x) => x === undefined)) return null;
    return blanks(row).map((i) => at[i % q]).join('');
  };
  const periodic = (row: string[], q: number) => row.every((t, i) => i + q >= row.length || row[i + q] === t);
  const runs = (row: string[]) => {
    const out: [string, number][] = [];
    for (const t of row) {
      const last = out[out.length - 1];
      if (last && last[0] === t) last[1]++;
      else out.push([t, 1]);
    }
    return out;
  };
  /** Runs cycle through c letters, each round one longer than the last; the last run may be cut short. */
  const growing = (row: string[]) => {
    const r = runs(row);
    for (const c of [2, 3]) {
      if (r.length < 2 * c) continue;
      let ok = true;
      for (let k = 0; k < r.length && ok; k++) {
        const [t, len] = r[k] as [string, number];
        if (k >= c && t !== (r[k - c] as [string, number])[0]) ok = false;
        const want = (r[0] as [string, number])[1] + Math.floor(k / c);
        if (k === r.length - 1 ? len > want : len !== want) ok = false;
      }
      if (ok) return true;
    }
    return false;
  };

  it('every fitting block length gives the answer, and no wrong option gives another reading', () => {
    for (const id of BL) {
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const where = `${id} seed ${seed}`;
        const row = rowOf(q);
        const n = row.length;
        const fits: number[] = [];
        for (let qq = 1; 2 * qq <= n; qq++) {
          const f = fillFor(row, qq);
          if (f !== null) fits.push(qq);
          if (f !== null) expect(f, `${where}: length ${qq}`).toBe(answerText(q));
        }
        expect(fits.length, where).toBeGreaterThan(0);
        expect(n % (fits[0] as number), where).toBe(0);
        expect(n / (fits[0] as number), where).toBeGreaterThanOrEqual(3);
        for (const w of wrongs(q)) {
          const full = put(row, w);
          for (let qq = 1; 2 * qq <= n; qq++) expect(periodic(full, qq), `${where}: ${w} repeats every ${qq}`).toBe(false);
          expect(full.join(''), `${where}: ${w} reads the same both ways`).not.toBe([...full].reverse().join(''));
          expect(growing(full), `${where}: ${w} grows`).toBe(false);
        }
      }
    }
  });

  it('every wrong option is its named slip, recomputed from the block', () => {
    const named = new Map<string, Set<string>>();
    const ranks = new Map<string, Set<number>>();
    const firstHidden = { yes: 0, all: 0 };
    for (const id of BL) {
      named.set(id, new Set());
      ranks.set(id, new Set());
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const where = `${id} seed ${seed}`;
        const row = rowOf(q);
        const ans = answerText(q);
        const full = put(row, ans);
        let p = 1;
        while (!periodic(full, p)) p++;
        const bl = blanks(row);
        if (id === 'Q15.letter-blanks') expect(bl.every((i) => i >= p), where).toBe(true);
        else {
          firstHidden.all++;
          if (bl.some((i) => i < p)) firstHidden.yes++;
        }
        const copy = (qq: number) => {
          const r = [...row];
          for (const i of bl) {
            const j = i - qq >= 0 ? i - qq : i + qq;
            r[i] = r[j] as string;
          }
          return bl.map((i) => r[i]).join('');
        };
        for (const e of q.errors) {
          const m = /^Took the block as (\d+) letters long instead of (\d+)/.exec(e.mistake);
          let want: string;
          let name: string;
          if (m) {
            expect(Number(m[2]), where).toBe(p);
            want = copy(Number(m[1]));
            name = `block ${Number(m[1]) - p > 0 ? 'long' : 'short'}`;
            expect(Math.abs(Number(m[1]) - p), where).toBe(1);
            expect(e.mistake.includes('or after it'), `${where}: after`).toBe(bl.some((i) => i - Number(m[1]) < 0));
          } else if (e.mistake.startsWith('Found the right letters')) {
            want = [...ans].reverse().join('');
            name = 'reversed';
          } else if (e.mistake.startsWith('Skipped the first blank')) {
            want = ans.slice(1) + ans.slice(0, 1);
            name = 'rotated';
          } else if (e.mistake.startsWith('Gave each blank the letter one place further on')) {
            want = bl.map((i) => full[(Math.floor(i / p) * p) + ((i % p) + 1) % p]).join('');
            name = 'one on';
          } else throw new Error(`${where}: unknown slip ${e.mistake}`);
          const shown = q.options.find((o) => o.id === e.value)?.text;
          expect(shown, `${where}: ${name}`).toBe(want);
          named.get(id)?.add(name);
        }
        ranks.get(id)?.add(q.options.map((o) => o.text).sort().indexOf(ans));
      }
    }
    expect([...(named.get('Q15.letter-blanks') ?? [])].sort()).toEqual(['block short', 'one on', 'reversed', 'rotated']);
    expect([...(named.get('Q15.letter-blanks-hidden-block') ?? [])].sort()).toEqual(['block long', 'block short', 'one on', 'reversed', 'rotated']);
    for (const id of BL) expect(ranks.get(id)?.size, id).toBe(4);
    // The medium form usually hides a letter of the first block, so the block must be pieced together.
    expect(firstHidden.yes / firstHidden.all).toBeGreaterThan(0.5);
  });
});
