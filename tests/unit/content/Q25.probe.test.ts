/**
 * Q25 examiner probe. Recomputes every template's answer from the printed question alone, over
 * seeds 1000 to 1300, by routes written afresh here; checks that every wrong option shown is its named
 * slip applied to the exact figures (never to a rounded intermediate); forces every branch the
 * generators can take; and pins the examiner corrections (no "arithmetic mean at least r" property,
 * which the current ICAI chapter does not teach; no negative standard deviation among the options;
 * believable scenes, means and coding origins; estimate-x-from-two-lines at medium like its mirror).
 */
import { describe, expect, it } from 'vitest';
import { pack } from '@/content/Q/Q25.pack';
import type { McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/Q/Q25';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === `Q25.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const all = (id: string) => SEEDS.map((s) => [s, build(id, s)] as const);

const optText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answerText = (q: McqQuestion) => optText(q, q.answer);
const num = (s: string | undefined) => {
  const m = /([−-])?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace(/[−-]/, '').replace(/,/g, ''));
  return m[1] ? -v : v;
};
/** The figure printed right after `label = `, the label not glued to a longer name. */
const after = (t: string, label: string) => {
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?<![\\wσΣ])${esc} = ([−-]?\\d[\\d,]*(?:\\.\\d+)?)`).exec(t);
  return m ? num(m[1]) : NaN;
};
/** Half-up rounding as an option shows it. */
const rd = (x: number, dp = 2) => Math.round(x * 10 ** dp + (x >= 0 ? 1e-7 : -1e-7)) / 10 ** dp;
const shows = (text: string, v: number, where: string) => expect(num(text), `${where}: ${text} vs ${v}`).toBeCloseTo(rd(v), 9);

interface Eq {
  a: number;
  b: number;
  c: number;
}
const eqs = (t: string): Eq[] =>
  [...t.matchAll(/(\d*)x ([+−]) (\d*)y = (−?\d+)/g)].map((m) => ({
    a: m[1] ? Number(m[1]) : 1,
    b: (m[2] === '−' ? -1 : 1) * (m[3] ? Number(m[3]) : 1),
    c: num(m[4]),
  }));
/** Cramer's rule. */
const meet = (p: Eq, q: Eq) => {
  const d = p.a * q.b - q.a * p.b;
  return { x: (p.c * q.b - q.c * p.b) / d, y: (p.a * q.c - q.a * p.c) / d };
};
const slopeYx = (e: Eq) => -e.a / e.b;
const slopeXy = (e: Eq) => -e.b / e.a;
/** Which equation is y on x: the reading whose coefficients share a sign and multiply to at most 1. */
const which = (p: Eq, q: Eq) => {
  const one = slopeYx(p) * slopeXy(q);
  const two = slopeYx(q) * slopeXy(p);
  expect(one > 0 && two > 0, 'both readings share a sign').toBe(true);
  expect((one <= 1) !== (two <= 1), 'exactly one reading fits').toBe(true);
  return one <= 1 ? { yx: p, xy: q } : { yx: q, xy: p };
};
interface Solved {
  lhs: string;
  k: number;
  m: number;
}
const solvedAll = (t: string): Solved[] =>
  [...t.matchAll(/\b([xy]) = (−?[\d.,]+) ([+−]) ([\d.,]+)([xy])\b/g)].map((m) => ({ lhs: m[1] as string, k: num(m[2]), m: (m[3] === '−' ? -1 : 1) * num(m[4]) }));
/** Signed scale of a coding: (x − A) ÷ h gives h, (A − x) ÷ h gives −h; and the origin. */
const coding = (t: string, c: 'u' | 'v') => {
  const v = c === 'u' ? 'x' : 'y';
  let m = new RegExp(`${c} = \\(${v} − (\\d+)\\) ÷ (\\d+)`).exec(t);
  if (m) return { origin: Number(m[1]), scale: Number(m[2]) };
  m = new RegExp(`${c} = \\((\\d+) − ${v}\\) ÷ (\\d+)`).exec(t);
  if (m) return { origin: Number(m[1]), scale: -Number(m[2]) };
  throw new Error(`no coding for ${c} in ${t}`);
};
const given = (t: string) => {
  const m = /when ([xy]) = (−?[\d.,]+)/.exec(t);
  return { v: m?.[1] as 'x' | 'y', at: num(m?.[2]) };
};
const tableOf = (q: McqQuestion) => {
  const tb = q.prompt.tables?.[0];
  return { xs: (tb?.head ?? []).slice(1).map(num), ys: (tb?.rows[0] ?? []).slice(1).map(num) };
};
const devs = (xs: number[], ys: number[]) => {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  xs.forEach((x, i) => {
    sxy += (x - mx) * ((ys[i] as number) - my);
    sxx += (x - mx) ** 2;
    syy += ((ys[i] as number) - my) ** 2;
  });
  return { n, mx, my, sxy, sxx, syy };
};

/**
 * Every wrong option shown must be one of the named slips, and its figure that slip worked on the
 * exact figures; the key mistake must be the one named key.
 */
function slips(q: McqQuestion, where: string, table: [RegExp, number | string][], key: RegExp) {
  for (const e of q.errors) {
    const hits = table.filter(([re]) => re.test(e.mistake));
    expect(hits.length, `${where}: one slip named by "${e.mistake}"`).toBe(1);
    const want = hits[0]?.[1];
    const text = optText(q, e.value);
    if (typeof want === 'string') expect(text, `${where}: ${e.mistake}`).toBe(want);
    else shows(text, want as number, `${where}: ${e.mistake}`);
    if (e.key) expect(e.mistake, `${where}: key`).toMatch(key);
  }
  expect(q.errors.filter((e) => e.key).length, where).toBe(1);
}

/** Branches seen, so that the test can insist every one is reached. */
const seen = (set: Set<string>, ...tags: string[]) => tags.forEach((t) => set.add(t));

describe('Q25 examiner probe, seeds 1000 to 1300', () => {
  it('has 30 MCQ templates, 10 easy, 11 medium and 9 complex, the x estimate at medium like its mirror', () => {
    expect(templates).toHaveLength(30);
    const count = (d: string) => templates.filter((t) => t.difficulty === d && t.kind === 'mcq').length;
    expect([count('easy'), count('medium'), count('complex')]).toEqual([10, 11, 9]);
    expect(byId('estimate-x-from-two-lines').difficulty).toBe(byId('estimate-y-from-two-lines').difficulty);
  });

  it('teaches nothing the chapter does not: no "arithmetic mean at least r" property anywhere', () => {
    const text = JSON.stringify(pack) + templates.map((t) => SEEDS.slice(0, 60).map((s) => JSON.stringify(buildQuestion(t, s).question)).join('')).join('');
    expect(text).not.toMatch(/never (smaller|below|less) than r|≥ r|at least r|never more than r|never less than r/);
    expect(text).not.toMatch(/arithmetic mean is/);
  });

  it('coefficient-from-equation: reads the coefficient off the named line, every slip exact', () => {
    const b = new Set<string>();
    for (const [s, q] of all('coefficient-from-equation')) {
      const t = q.prompt.text;
      const [e] = eqs(t) as [Eq];
      const yx = t.includes('line of y on x');
      seen(b, yx ? 'yx' : 'xy', e.b < 0 ? 'neg-b' : 'pos-b');
      const ans = yx ? slopeYx(e) : slopeXy(e);
      shows(answerText(q), ans, `seed ${s}`);
      const [mine, theirs] = yx ? [e.b, e.a] : [e.a, e.b];
      slips(q, `seed ${s}`, [
        [/Solved the line for/, 1 / ans],
        [/without changing its sign/, -ans],
        [/did not divide/, -theirs],
        [/constant term/, e.c / mine],
      ], /Solved the line for/);
    }
    expect(b).toEqual(new Set(['yx', 'xy', 'neg-b', 'pos-b']));
  });

  it('line-from-means-and-coefficient and line-from-r-and-sds: the line through the means, every slip exact', () => {
    const b = new Set<string>();
    for (const id of ['line-from-means-and-coefficient', 'line-from-r-and-sds']) {
      for (const [s, q] of all(id)) {
        const t = q.prompt.text;
        const mx = after(t, 'x̄');
        const my = after(t, 'ȳ');
        const yx = /line of y on x\?/.test(t);
        const lhs = yx ? 'y' : 'x';
        const other = yx ? 'x' : 'y';
        let slope: number;
        let wrongSlope = NaN;
        if (id === 'line-from-r-and-sds') {
          const r = after(t, 'r');
          const sx = after(t, 'σx');
          const sy = after(t, 'σy');
          slope = yx ? (r * sy) / sx : (r * sx) / sy;
          wrongSlope = yx ? (r * sx) / sy : (r * sy) / sx;
        } else slope = after(t, yx ? 'byx' : 'bxy');
        seen(b, `${id}:${lhs}`, slope < 0 ? 'neg' : 'pos');
        const [own, oth] = yx ? [my, mx] : [mx, my];
        const read = (text: string) => solvedAll(text)[0] as Solved;
        const line = (l: string, k: number, m: number) => `${l}|${rd(k)}|${rd(m)}`;
        const asKey = (text: string) => {
          const r = read(text);
          return line(r.lhs, r.k, r.m);
        };
        expect(asKey(answerText(q)), `${id} seed ${s}`).toBe(line(lhs, own - slope * oth, slope));
        const table: [RegExp, string][] = [
          [new RegExp(`Wrote the line of ${other} on ${lhs}`), line(other, oth - slope * own, slope)],
          [/instead of subtracting it/, line(lhs, own + slope * oth, slope)],
          [/as the constant, forgetting/, line(lhs, own, slope)],
          [/Swapped the two means/, line(lhs, oth - slope * own, slope)],
        ];
        if (id === 'line-from-r-and-sds') table.push([/as the slope/, line(lhs, own - wrongSlope * oth, wrongSlope)]);
        for (const e of q.errors) {
          const hit = table.filter(([re]) => re.test(e.mistake));
          expect(hit.length, `${id} seed ${s}: ${e.mistake}`).toBe(1);
          expect(asKey(optText(q, e.value)), `${id} seed ${s}: ${e.mistake}`).toBe(hit[0]?.[1]);
        }
        expect(q.errors.find((e) => e.key)?.mistake, id).toMatch(id === 'line-from-r-and-sds' ? /as the slope/ : /Wrote the line of/);
      }
    }
    expect(b).toEqual(new Set(['line-from-means-and-coefficient:y', 'line-from-means-and-coefficient:x', 'line-from-r-and-sds:y', 'line-from-r-and-sds:x', 'neg', 'pos']));
  });

  it('coefficient-from-r-and-sds, other-coefficient-from-r and r-from-coefficients: formulas and slips exact', () => {
    const b = new Set<string>();
    for (const [s, q] of all('coefficient-from-r-and-sds')) {
      const t = q.prompt.text;
      const r = after(t, 'r');
      const sx = after(t, 'σx');
      const sy = after(t, 'σy');
      const yx = t.includes('(byx)');
      seen(b, yx ? 'c:yx' : 'c:xy', r < 0 ? 'c:neg' : 'c:pos');
      const ans = yx ? (r * sy) / sx : (r * sx) / sy;
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `coef-r seed ${s}`, [
        [/which gives/, yx ? (r * sx) / sy : (r * sy) / sx],
        [/^Left out r/, yx ? sy / sx : sx / sy],
        [/covariance/, r * sx * sy],
        [/to be r itself/, r],
        [/Dropped the minus sign/, -ans],
      ], /which gives/);
    }
    for (const [s, q] of all('other-coefficient-from-r')) {
      const t = q.prompt.text;
      const r = after(t, 'r');
      const gYx = Number.isFinite(after(t, 'byx'));
      const g = gYx ? after(t, 'byx') : after(t, 'bxy');
      seen(b, gYx ? 'o:given-yx' : 'o:given-xy', r < 0 ? 'o:neg' : 'o:pos');
      const ans = (r * r) / g;
      expect(Math.sign(ans), `seed ${s}`).toBe(Math.sign(r));
      expect(Math.abs(r) <= Math.sqrt(Math.abs(g * ans)) + 1e-12).toBe(true);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `other seed ${s}`, [
        [/Divided r, not r²/, r / g],
        [/Multiplied r²/, r * r * g],
        [/reciprocal/, 1 / g],
        [/by r²\.$/, g / (r * r)],
        [/Dropped the minus sign/, -ans],
      ], /Divided r, not r²/);
    }
    for (const [s, q] of all('r-from-coefficients')) {
      const t = q.prompt.text;
      const byx = after(t, 'byx');
      const bxy = after(t, 'bxy');
      expect(Math.sign(byx), `seed ${s}`).toBe(Math.sign(bxy));
      expect(byx * bxy).toBeLessThanOrEqual(1);
      seen(b, byx < 0 ? 'r:neg' : 'r:pos');
      const ans = Math.sign(byx) * Math.sqrt(byx * bxy);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `r seed ${s}`, [
        [/product of the coefficients/, byx * bxy],
        [/arithmetic mean/, (byx + bxy) / 2],
        [/Divided the coefficients/, Math.sign(byx) * Math.sqrt(byx / bxy)],
        [/Dropped the minus sign/, -ans],
      ], /product of the coefficients/);
    }
    expect(b.size).toBe(10);
  });

  it('regression-properties: every fact is drawn, each answer is the chapter rule, figures exact', () => {
    const asks = new Map<string, string>([
      ['At which point do the two regression lines cut each other?', 'At the point (x̄, ȳ)'],
      ['If r = 0, the two regression lines are', 'perpendicular to each other'],
      ['If r = ±1, the two regression lines', 'coincide'],
      ['In relation to byx and bxy, r is their', 'geometric mean, with their common sign'],
      ['If r = 0, the two regression coefficients are', 'both 0'],
      ['About the signs of byx, bxy and r, which is true?', 'All three have the same sign'],
      ['If byx is greater than 1, then bxy', 'must be less than 1'],
      ['To estimate x for a given value of y, which line is used?', 'The regression line of x on y'],
    ]);
    const drawn = new Set<string>();
    for (const [s, q] of all('regression-properties')) {
      const t = q.prompt.text;
      const ask = [...asks.keys()].find((a) => t.endsWith(a));
      if (ask !== undefined) {
        drawn.add(ask);
        expect(answerText(q), `seed ${s}`).toBe(asks.get(ask));
        expect(q.conventions.join(' '), `seed ${s}`).not.toMatch(/decimal/);
        continue;
      }
      const byx = after(t, 'byx');
      const bxy = after(t, 'bxy');
      if (t.includes('Can these be')) {
        drawn.add('product above 1');
        expect(byx * bxy).toBeGreaterThan(1);
        expect(Math.sign(byx)).toBe(Math.sign(bxy));
        expect(answerText(q)).toBe('No: their product would make r² greater than 1');
        slips(q, `seed ${s}`, [
          [/without checking that it can be at most 1/, `Yes, and r = ${(Math.sign(byx) * Math.sqrt(byx * bxy) < 0 ? '−' : '') + Math.abs(rd(Math.sqrt(byx * bxy))).toFixed(2)}`],
          [/average of the coefficients/, `Yes, and r = ${(byx < 0 ? '−' : '') + Math.abs(rd((byx + bxy) / 2)).toFixed(2)}`],
          [/both coefficients can exceed 1/, 'Yes: each coefficient may be greater than 1'],
        ], /without checking/);
      } else {
        drawn.add('mixed signs');
        expect(t).toContain('Are these figures possible');
        expect(byx * bxy).toBeLessThan(0);
        expect(answerText(q)).toBe('No: the two coefficients must have the same sign');
        const root = Math.sqrt(Math.abs(byx * bxy));
        slips(q, `seed ${s}`, [
          [/without checking the signs/, `Yes, and r = −${rd(root).toFixed(2)}`],
          [/Ignored the signs/, `Yes, and r = ${rd(root).toFixed(2)}`],
          [/product of the coefficients/, `Yes, and r = −${rd(Math.abs(byx * bxy)).toFixed(2)}`],
        ], /without checking the signs/);
      }
      expect(q.conventions.join(' '), `seed ${s}`).toMatch(/rounded to two decimal places/);
    }
    expect(drawn.size).toBe(10);
  });

  it('means-from-lines and means-from-solved-lines: the lines meet at whole means, slips exact', () => {
    const b = new Set<string>();
    for (const [s, q] of all('means-from-lines')) {
      const t = q.prompt.text;
      const [p, r] = eqs(t) as [Eq, Eq];
      which(p, r);
      const m = meet(p, r);
      expect(Number.isInteger(rd(m.x, 6)) && Number.isInteger(rd(m.y, 6)), `seed ${s}`).toBe(true);
      const askX = /mean of x\./.test(t);
      seen(b, askX ? 'l:x' : 'l:y');
      shows(answerText(q), askX ? m.x : m.y, `seed ${s}`);
      // Combining so the matched terms add rather than cancel, and dropping them anyway.
      const added = askX ? (p.c * r.b + r.c * p.b) / (p.a * r.b + r.a * p.b) : (p.a * r.c + r.a * p.c) / (p.a * r.b + r.a * p.b);
      slips(q, `means seed ${s}`, [
        [/Gave the mean of/, askX ? m.y : m.x],
        [/= 0 in the first equation/, askX ? p.c / p.a : p.c / p.b],
        [/sign slip in eliminating/, added],
      ], /Gave the mean of/);
    }
    for (const [s, q] of all('means-from-solved-lines')) {
      const t = q.prompt.text;
      const ls = solvedAll(t);
      const ly = ls.find((l) => l.lhs === 'y') as Solved;
      const lx = ls.find((l) => l.lhs === 'x') as Solved;
      seen(b, ls[0]?.lhs === 'y' ? 's:y-first' : 's:x-first');
      // y = k1 + p x and x = k2 + q y, solved by substitution afresh.
      const x = (lx.k + lx.m * ly.k) / (1 - lx.m * ly.m);
      const y = ly.k + ly.m * x;
      const askX = /mean of x\./.test(t);
      seen(b, askX ? 's:x' : 's:y');
      expect(Number.isInteger(rd(x, 6)) && Number.isInteger(rd(y, 6)), `seed ${s}`).toBe(true);
      shows(answerText(q), askX ? x : y, `seed ${s}`);
      slips(q, `solved seed ${s}`, [
        [/constant term/, askX ? lx.k : ly.k],
        [/Gave the mean of/, askX ? y : x],
        [/1 \+ byx × bxy/, askX ? (lx.k + lx.m * ly.k) / (1 + lx.m * ly.m) : (ly.k + ly.m * lx.k) / (1 + lx.m * ly.m)],
      ], /constant term/);
    }
    expect(b.size).toBe(6);
  });

  it('missing-constant-from-mean: k from the means, slips exact', () => {
    const b = new Set<string>();
    for (const [s, q] of all('missing-constant-from-mean')) {
      const t = q.prompt.text;
      const [p] = eqs(t) as [Eq];
      const m = /(\d*)x ([+−]) (\d*)y = k/.exec(t);
      const a2 = m?.[1] ? Number(m[1]) : 1;
      const b2 = (m?.[2] === '−' ? -1 : 1) * (m?.[3] ? Number(m[3]) : 1);
      const giveX = Number.isFinite(after(t, 'x̄'));
      seen(b, giveX ? 'x' : 'y');
      const mx = giveX ? after(t, 'x̄') : (p.c - p.b * after(t, 'ȳ')) / p.a;
      const my = giveX ? (p.c - p.a * mx) / p.b : after(t, 'ȳ');
      expect(Number.isInteger(rd(mx, 6)) && Number.isInteger(rd(my, 6))).toBe(true);
      // The pair must be a possible pair of regression lines.
      which(p, { a: a2, b: b2, c: 0 });
      shows(answerText(q), a2 * mx + b2 * my, `seed ${s}`);
      const otherWrong = giveX ? (p.c + p.a * mx) / p.b : (p.c + p.b * my) / p.a;
      slips(q, `seed ${s}`, [
        [/known term across/, giveX ? a2 * mx + b2 * otherWrong : a2 * otherWrong + b2 * my],
        [/Left out the/, giveX ? a2 * mx : b2 * my],
        [/equal to the given mean/, giveX ? (a2 + b2) * mx : (a2 + b2) * my],
        [/Changed the sign of the y term/, a2 * mx - b2 * my],
      ], /known term across/);
    }
    expect(b.size).toBe(2);
  });

  it('identify-lines, r-from-two-lines and coefficient-from-two-lines: the product test, slips exact', () => {
    const b = new Set<string>();
    const lineStr = (e: Eq) => `${Math.abs(e.a) === 1 ? '' : e.a}x ${e.b < 0 ? '−' : '+'} ${Math.abs(e.b) === 1 ? '' : Math.abs(e.b)}y = ${e.c < 0 ? '−' : ''}${Math.abs(e.c)}`;
    for (const [s, q] of all('identify-lines')) {
      const t = q.prompt.text;
      const [p, r] = eqs(t) as [Eq, Eq];
      const { yx, xy } = which(p, r);
      const askYx = /line of y on x\?/.test(t);
      seen(b, askYx ? 'i:yx' : 'i:xy', yx === p ? 'i:first-is-yx' : 'i:second-is-yx');
      expect(answerText(q)).toBe(lineStr(askYx ? yx : xy));
      expect(q.conventions.join(' '), `seed ${s}`).not.toMatch(/decimal/);
      const wrong = optText(q, q.errors.find((e) => e.key)?.value ?? '');
      expect(wrong).toBe(lineStr(askYx ? xy : yx));
    }
    for (const [s, q] of all('r-from-two-lines')) {
      const [p, r] = eqs(q.prompt.text) as [Eq, Eq];
      const { yx, xy } = which(p, r);
      const byx = slopeYx(yx);
      const bxy = slopeXy(xy);
      seen(b, byx < 0 ? 'r:neg' : 'r:pos');
      const ans = Math.sign(byx) * Math.sqrt(byx * bxy);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `r2 seed ${s}`, [
        [/wrong way round/, Math.sign(byx) / Math.sqrt(byx * bxy)],
        [/product of the coefficients/, byx * bxy],
        [/arithmetic mean/, (byx + bxy) / 2],
        [/read upside down/, Math.sign(byx) * Math.sqrt(byx * (1 / bxy))],
        [/Dropped the minus sign/, -ans],
      ], /wrong way round/);
    }
    for (const [s, q] of all('coefficient-from-two-lines')) {
      const t = q.prompt.text;
      const [p, r] = eqs(t) as [Eq, Eq];
      const { yx, xy } = which(p, r);
      const askYx = /Find byx\./.test(t);
      seen(b, askYx ? 'c:yx' : 'c:xy');
      const byx = slopeYx(yx);
      const bxy = slopeXy(xy);
      const ans = askYx ? byx : bxy;
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `c2 seed ${s}`, [
        [/from the wrong line/, askYx ? slopeYx(xy) : slopeXy(yx)],
        [/for the wrong variable/, askYx ? slopeXy(yx) : slopeYx(xy)],
        [/instead\.$/, askYx ? bxy : byx],
        [/Dropped the minus sign/, -ans],
      ], /from the wrong line/);
    }
    expect(b.size).toBe(8);
  });

  it('estimating templates: the right line, a believable estimate, slips exact', () => {
    const b = new Set<string>();
    for (const id of ['estimate-y-from-two-lines', 'estimate-x-from-two-lines']) {
      for (const [s, q] of all(id)) {
        const t = q.prompt.text;
        const [p, r] = eqs(t) as [Eq, Eq];
        const { yx, xy } = which(p, r);
        const m = meet(p, r);
        const g = given(t);
        const estY = g.v === 'x';
        expect(estY).toBe(id === 'estimate-y-from-two-lines');
        const coef = estY ? slopeYx(yx) : slopeXy(xy);
        const [own, from] = estY ? [m.y, m.x] : [m.x, m.y];
        const ans = own + coef * (g.at - from);
        seen(b, `${id}:${coef < 0 ? 'neg' : 'pos'}`);
        expect(ans, `${id} seed ${s}`).toBeGreaterThan(0);
        shows(answerText(q), ans, `${id} seed ${s}`);
        const wrongLine = estY ? (xy.c - xy.a * g.at) / xy.b : (yx.c - yx.b * g.at) / yx.a;
        slips(q, `${id} seed ${s}`, [
          [/from the line of [xy] on [xy]\.$/, wrongLine],
          [/without using the given/, own],
          [/Forgot to add the mean/, coef * (g.at - from)],
          [/Did not subtract the mean/, own + coef * g.at],
          [/Subtracted the change/, own - coef * (g.at - from)],
        ], /from the line of/);
      }
    }
    for (const [s, q] of all('estimate-from-means')) {
      const t = q.prompt.text;
      const mx = after(t, 'x̄');
      const my = after(t, 'ȳ');
      const byx = after(t, 'byx');
      const bxy = after(t, 'bxy');
      const g = given(t);
      const estY = g.v === 'x';
      seen(b, `means:${estY ? 'y' : 'x'}`);
      const [own, from, c, w] = estY ? [my, mx, byx, bxy] : [mx, my, bxy, byx];
      const ans = own + c * (g.at - from);
      expect(ans, `seed ${s}`).toBeGreaterThan(0);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `means seed ${s}`, [
        [/^Used b/, own + w * (g.at - from)],
        [/Forgot to add the mean/, c * (g.at - from)],
        [/Did not subtract the mean/, own + c * g.at],
        [/Subtracted the change/, own - c * (g.at - from)],
      ], /^Used b/);
    }
    for (const [s, q] of all('estimate-from-named-lines')) {
      const t = q.prompt.text;
      const ls = solvedAll(t);
      const ly = ls.find((l) => l.lhs === 'y') as Solved;
      const lx = ls.find((l) => l.lhs === 'x') as Solved;
      const g = given(t);
      const estY = g.v === 'x';
      seen(b, `named:${estY ? 'y' : 'x'}`);
      const [right, wrong] = estY ? [ly, lx] : [lx, ly];
      const ans = right.k + right.m * g.at;
      expect(ans, `seed ${s}`).toBeGreaterThan(0);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `named seed ${s}`, [
        [/solved for/, (g.at - wrong.k) / wrong.m],
        [/constant term/, right.m * g.at],
        [/in place of/, wrong.k + wrong.m * g.at],
        [/Subtracted the slope term/, right.k - right.m * g.at],
      ], /solved for/);
    }
    for (const [s, q] of all('estimate-from-r-and-sds')) {
      const t = q.prompt.text;
      const r = after(t, 'r');
      const sx = after(t, 'σx');
      const sy = after(t, 'σy');
      const mx = after(t, 'x̄');
      const my = after(t, 'ȳ');
      const g = given(t);
      const estY = g.v === 'x';
      seen(b, `rsd:${estY ? 'y' : 'x'}`);
      const byx = (r * sy) / sx;
      const bxy = (r * sx) / sy;
      const [own, from, c, w] = estY ? [my, mx, byx, bxy] : [mx, my, bxy, byx];
      const ans = own + c * (g.at - from);
      expect(ans, `seed ${s}`).toBeGreaterThan(0);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `rsd seed ${s}`, [
        [/= r × σ. ÷ σ. as the slope/, own + w * (g.at - from)],
        [/solved for/, own + (g.at - from) / w],
        [/Forgot to add the mean/, c * (g.at - from)],
        [/Used r as the slope/, own + r * (g.at - from)],
      ], /= r × σ. ÷ σ. as the slope/);
    }
    for (const [s, q] of all('estimate-from-raw-data')) {
      const { xs, ys } = tableOf(q);
      const d = devs(xs, ys);
      const g = given(q.prompt.text);
      const estY = g.v === 'x';
      seen(b, `raw:${estY ? 'y' : 'x'}`);
      const [own, from, c, w] = estY ? [d.my, d.mx, d.sxy / d.sxx, d.sxy / d.syy] : [d.mx, d.my, d.sxy / d.syy, d.sxy / d.sxx];
      const ans = own + c * (g.at - from);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `raw seed ${s}`, [
        [/solved for/, own + (g.at - from) / w],
        [/as the slope of the line/, own + w * (g.at - from)],
        [/Forgot to add the mean/, c * (g.at - from)],
        [/Did not subtract the mean/, own + c * g.at],
      ], /solved for/);
    }
    expect(b.size).toBe(12);
  });

  it('coefficients from deviation sums, raw data and raw sums: exact, slips exact', () => {
    const b = new Set<string>();
    for (const [s, q] of all('coefficient-from-deviation-sums')) {
      const t = q.prompt.text;
      const sxx = after(t, 'Σdx²');
      const syy = after(t, 'Σdy²');
      const sxy = after(t, 'Σdxdy');
      const n = after(t, 'n');
      expect(sxy * sxy, `seed ${s}`).toBeLessThan(sxx * syy);
      const yx = /Find byx/.test(t);
      seen(b, yx ? 'd:yx' : 'd:xy', sxy < 0 ? 'd:neg' : 'd:pos');
      const ans = sxy / (yx ? sxx : syy);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `dev seed ${s}`, [
        [/which gives/, sxy / (yx ? syy : sxx)],
        [/that is r/, sxy / Math.sqrt(sxx * syy)],
        [/covariance/, sxy / n],
        [/upside down/, (yx ? sxx : syy) / sxy],
        [/Dropped the minus sign/, -ans],
      ], /which gives/);
    }
    for (const [s, q] of all('coefficient-from-raw-data')) {
      const { xs, ys } = tableOf(q);
      const d = devs(xs, ys);
      const yx = /\(byx\)/.test(q.prompt.text);
      seen(b, yx ? 'raw:yx' : 'raw:xy');
      const ans = d.sxy / (yx ? d.sxx : d.syy);
      shows(answerText(q), ans, `seed ${s}`);
      const sxyRaw = xs.reduce((a, x, i) => a + x * (ys[i] as number), 0);
      const sq = (yx ? xs : ys).reduce((a, v) => a + v * v, 0);
      slips(q, `rawdata seed ${s}`, [
        [/which gives/, d.sxy / (yx ? d.syy : d.sxx)],
        [/without taking deviations/, sxyRaw / sq],
        [/correlation coefficient r/, d.sxy / Math.sqrt(d.sxx * d.syy)],
        [/covariance/, d.sxy / 5],
      ], /which gives/);
    }
    for (const [s, q] of all('coefficient-from-raw-sums')) {
      const t = q.prompt.text;
      expect(t, `seed ${s}`).not.toMatch(/figures are below/);
      const n = after(t, 'n');
      const Sx = after(t, 'Σx');
      const Sy = after(t, 'Σy');
      const Sxx = after(t, 'Σx²');
      const Syy = after(t, 'Σy²');
      const Sxy = after(t, 'Σxy');
      // Through the means: cov = Σxy ÷ n − x̄ȳ, var = Σx² ÷ n − x̄².
      const mx = Sx / n;
      const my = Sy / n;
      const cov = Sxy / n - mx * my;
      const vx = Sxx / n - mx * mx;
      const vy = Syy / n - my * my;
      expect(cov * cov, `seed ${s}`).toBeLessThan(vx * vy);
      const yx = /Find byx/.test(t);
      seen(b, yx ? 'sums:yx' : 'sums:xy');
      shows(answerText(q), cov / (yx ? vx : vy), `seed ${s}`);
      slips(q, `sums seed ${s}`, [
        [/without correcting/, Sxy / (yx ? Sxx : Syy)],
        [/which gives/, cov / (yx ? vy : vx)],
        [/Did not subtract/, (n * cov) / (yx ? Sxx : Syy)],
        [/correlation coefficient r/, cov / Math.sqrt(vx * vy)],
      ], /without correcting/);
    }
    expect(b.size).toBe(8);
  });

  it('possible-other-coefficient: exactly one possible value, the reciprocal branch both ways', () => {
    const b = new Set<string>();
    for (const [s, q] of all('possible-other-coefficient')) {
      const t = q.prompt.text;
      const g = Number.isFinite(after(t, 'byx')) ? after(t, 'byx') : after(t, 'bxy');
      const ok = q.options.filter((o) => g * num(o.text) > 0 && g * num(o.text) < 1);
      expect(ok.map((o) => o.id), `seed ${s}`).toEqual([q.answer]);
      seen(b, q.errors.some((e) => /reciprocal/.test(e.mistake)) ? 'recip' : 'no-recip', g < 0 ? 'neg' : 'pos');
      for (const e of q.errors) {
        const v = num(optText(q, e.value));
        if (/opposite sign/.test(e.mistake)) expect(v).toBeCloseTo(-num(answerText(q)), 9);
        if (/above 1/.test(e.mistake)) expect(g * v).toBeGreaterThan(1);
        if (/can be 0/.test(e.mistake)) expect(v).toBe(0);
        if (/reciprocal/.test(e.mistake)) expect(g * v).toBeCloseTo(1, 9);
      }
    }
    expect(b.size).toBe(4);
  });

  it('standard deviations: positive answers, no negative option, slips exact', () => {
    const b = new Set<string>();
    for (const [s, q] of all('sd-from-coefficients')) {
      const t = q.prompt.text;
      const byx = after(t, 'byx');
      const bxy = after(t, 'bxy');
      const r = Math.sqrt(byx * bxy);
      const findY = /Find σy/.test(t);
      seen(b, findY ? 'c:y' : 'c:x', byx < 0 ? 'c:neg' : 'c:pos');
      const known = findY ? after(t, 'σx') : after(t, 'σy');
      const [top, bot] = findY ? [byx, bxy] : [bxy, byx];
      const ans = (Math.abs(top) * known) / r;
      shows(answerText(q), ans, `seed ${s}`);
      for (const o of q.options) expect(num(o.text), `seed ${s}`).toBeGreaterThan(0);
      slips(q, `sdc seed ${s}`, [
        [/square root of the ratio/, (known * top) / bot],
        [/upside down/, known * Math.sqrt(bot / top)],
        [/leaving out r/, known * Math.abs(top)],
        [/by r\.$/, known * r],
        [/used it as r/, (known * Math.abs(top)) / (r * r)],
      ], /square root of the ratio/);
    }
    for (const [s, q] of all('sd-from-line-and-r')) {
      const t = q.prompt.text;
      const [e] = eqs(t) as [Eq];
      const yx = t.includes('line of y on x');
      const r = after(t, 'r');
      const known = yx ? after(t, 'σx') : after(t, 'σy');
      const bc = yx ? slopeYx(e) : slopeXy(e);
      expect(Math.sign(bc)).toBe(Math.sign(r));
      seen(b, yx ? 'l:yx' : 'l:xy', r < 0 ? 'l:neg' : 'l:pos');
      const ans = (bc * known) / r;
      shows(answerText(q), ans, `seed ${s}`);
      for (const o of q.options) expect(num(o.text), `seed ${s}`).toBeGreaterThan(0);
      slips(q, `sdl seed ${s}`, [
        [/Multiplied by r/, bc * known * r],
        [/[Ll]eft out r|leaving out r/, Math.abs(bc) * known],
        [/upside down/, known / bc / r],
        [/Rearranged/, (r * known) / bc],
      ], /Multiplied by r/);
    }
    for (const [s, q] of all('sd-from-two-lines')) {
      const t = q.prompt.text;
      const [p, r] = eqs(t) as [Eq, Eq];
      const { yx, xy } = which(p, r);
      const byx = slopeYx(yx);
      const bxy = slopeXy(xy);
      const vx = after(t, 'σx²');
      const sx = Math.sqrt(vx);
      seen(b, byx < 0 ? 't:neg' : 't:pos');
      const ans = sx * Math.sqrt(byx / bxy);
      // Read the other way round the ratio is the same, which is why the key slip is the upside-down ratio.
      expect(slopeYx(xy) / slopeXy(yx)).toBeCloseTo(byx / bxy, 9);
      shows(answerText(q), ans, `seed ${s}`);
      for (const o of q.options) expect(num(o.text), `seed ${s}`).toBeGreaterThan(0);
      slips(q, `sdt seed ${s}`, [
        [/upside down/, sx * Math.sqrt(bxy / byx)],
        [/square root of the ratio/, (sx * byx) / bxy],
        [/variance of x as its standard deviation/, vx * Math.sqrt(byx / bxy)],
        [/leaving out r/, sx * Math.abs(byx)],
      ], /upside down/);
    }
    expect(b.size).toBe(10);
  });

  it('change of origin and scale: every direction and reversal, origins that suit the scene, slips exact', () => {
    const b = new Set<string>();
    for (const [s, q] of all('coefficient-after-coding')) {
      const t = q.prompt.text;
      const h = coding(t, 'u').scale;
      const k = coding(t, 'v').scale;
      const gName = ['byx', 'bvu', 'bxy', 'buv'].find((nm) => Number.isFinite(after(t, nm))) as string;
      const g = after(t, gName);
      const want = /Find (b..),/.exec(t)?.[1];
      seen(b, `cc:${gName}>${want}`);
      // Through standard deviations: bvu = byx × σu-free form, σu = σx ÷ h, σv = σy ÷ k.
      const f = gName === 'byx' || gName === 'bvu' ? h / k : k / h;
      const toCoded = gName === 'byx' || gName === 'bxy';
      const ans = toCoded ? g * f : g / f;
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `cc seed ${s}`, [
        [/wrong way up/, toCoded ? g / f : g * f],
        [/leaves the coefficient alone/, g],
        [/both scales/, toCoded ? g * h * k : g / (h * k)],
        [/Squared/, toCoded ? g * f * f : g / (f * f)],
      ], /wrong way up/);
    }
    for (const [s, q] of all('r-from-coded-coefficient')) {
      const t = q.prompt.text;
      const h = coding(t, 'u').scale;
      const k = coding(t, 'v').scale;
      const byx = after(t, 'byx');
      const buv = after(t, 'buv');
      const bxy = (buv * h) / k;
      seen(b, byx < 0 ? 'rc:neg' : 'rc:pos');
      const ans = Math.sign(byx) * Math.sqrt(byx * bxy);
      expect(Math.abs(ans)).toBeLessThan(1);
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `rc seed ${s}`, [
        [/without undoing/, Math.sign(byx) * Math.sqrt(byx * buv)],
        [/wrong way up/, Math.sign(byx) * Math.sqrt((byx * buv * k) / h)],
        [/not its square root/, byx * bxy],
        [/Dropped the minus sign/, -ans],
      ], /without undoing/);
    }
    for (const [s, q] of all('coefficient-from-coded-sums')) {
      const t = q.prompt.text;
      const h = coding(t, 'u').scale;
      const k = coding(t, 'v').scale;
      const n = after(t, 'n');
      const Su = after(t, 'Σu');
      const Sv = after(t, 'Σv');
      const Suu = after(t, 'Σu²');
      const Svv = after(t, 'Σv²');
      const Suv = after(t, 'Σuv');
      const top = n * Suv - Su * Sv;
      const du = n * Suu - Su * Su;
      const dv = n * Svv - Sv * Sv;
      expect(top * top, `seed ${s}`).toBeLessThan(du * dv);
      const yx = /Find byx\./.test(t);
      seen(b, yx ? 'cs:yx' : 'cs:xy');
      // Back in x and y: cov = h k cov(u, v), var(x) = h² var(u).
      const ans = yx ? (top * h * k) / (du * h * h) : (top * h * k) / (dv * k * k);
      const f = yx ? k / h : h / k;
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `cs seed ${s}`, [
        [/Stopped at/, ans / f],
        [/wrong way up/, ans / f / f],
        [/without correcting/, (Suv / (yx ? Suu : Svv)) * f],
        [/bracket in the denominator/, (top / (yx ? dv : du)) * f],
      ], /Stopped at/);
    }
    for (const [s, q] of all('coefficient-after-reversed-coding')) {
      const t = q.prompt.text;
      const h = coding(t, 'u').scale;
      const k = coding(t, 'v').scale;
      expect(h * k, `seed ${s}`).toBeLessThan(0);
      const vu = /Find bvu/.test(t);
      seen(b, `rv:${h < 0 ? 'u' : 'v'}-reversed`, vu ? 'rv:vu' : 'rv:uv');
      const g = vu ? after(t, 'byx') : after(t, 'bxy');
      const f = vu ? h / k : k / h;
      const ans = g * f;
      shows(answerText(q), ans, `seed ${s}`);
      slips(q, `rv seed ${s}`, [
        [/^Ignored the minus sign that/, g * Math.abs(f)],
        [/^Used the ratio of the scales the wrong way up/, g / f],
        [/^Ignored the minus sign and/, g / Math.abs(f)],
        [/Changed only the sign/, -g],
      ], /^Ignored the minus sign that/);
    }
    // Origins and scales belong to the scene: nothing coded around 200 °C or a 250-year-old machine.
    for (const id of ['coefficient-after-coding', 'r-from-coded-coefficient', 'coefficient-from-coded-sums', 'coefficient-after-reversed-coding']) {
      for (const [s, q] of all(id)) {
        const t = q.prompt.text;
        const A = coding(t, 'u').origin;
        const B = coding(t, 'v').origin;
        if (t.includes('height (in cm)')) {
          expect(A, `${id} seed ${s}`).toBeGreaterThanOrEqual(150);
          expect(B, `${id} seed ${s}`).toBeLessThanOrEqual(75);
        }
        expect(t, `${id} seed ${s}`).not.toMatch(/°C|age of a machine|in years/);
      }
    }
    expect(b.size).toBe(12);
  });

  it('keeps every scene believable: printed means between 5 and 60, no temperatures or ages in years among the summary scenes', () => {
    for (const t of templates) {
      for (const s of SEEDS.slice(0, 120)) {
        const text = buildQuestion(t, s).question.prompt.text;
        for (const label of ['x̄', 'ȳ']) {
          const v = after(text, label);
          if (Number.isFinite(v)) {
            expect(v, `${t.id} seed ${s}`).toBeGreaterThanOrEqual(5);
            expect(v, `${t.id} seed ${s}`).toBeLessThanOrEqual(60);
          }
        }
        expect(text, `${t.id} seed ${s}`).not.toMatch(/the following figures are (known|given)/);
        expect(text, `${t.id} seed ${s}`).not.toMatch(/scooter \(in years\)|machine \(in years\)/);
      }
    }
  });

  it('wording: a dropped-sign slip never capitalises a symbol', () => {
    for (const t of templates) {
      for (const s of SEEDS.slice(0, 80)) {
        const q = buildQuestion(t, s).question as McqQuestion;
        for (const e of q.errors) expect(e.why, `${t.id} seed ${s}`).not.toMatch(/^(R|Bxy|Byx) is negative/);
      }
    }
  });
});
