/**
 * Examiner probe for Q23 (theoretical distributions). Every answer is worked again from the printed prompt and its
 * printed tables alone, over seeds 1000 to 1300, by routes that do not use the generator code. The second block
 * forces every branch the generators can take and checks that each one turns up.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/Q/Q23';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const byId = (id: string): Template => {
  const t = templates.find((x) => x.id === `Q23.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return t;
};
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionOf = (q: McqQuestion, value: string) => q.options.find((o) => o.id === value)?.text ?? '';
const n = (s: string | undefined) => Number((s ?? 'NaN').replace(/,/g, '').replace('−', '-').replace(/\.$/, ''));
const fix = (x: number, dp: number) => (Math.round(x * 10 ** dp + 1e-7) / 10 ** dp).toFixed(dp);
const fixC = (x: number, dp: number) => {
  const [i, d] = fix(x, dp).split('.');
  // Indian grouping for whole counts (1,014); the counts in Q23 stay below 1,00,000.
  const g = (i as string).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return d === undefined ? g : `${g}.${d}`;
};
const choose = (a: number, b: number) => {
  let out = 1;
  for (let i = 1; i <= b; i++) out = (out * (a - b + i)) / i;
  return Math.round(out);
};
const fact = (k: number): number => (k <= 1 ? 1 : k * fact(k - 1));
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lowest = (a: number, b: number) => `${a / gcd(a, b)}/${b / gcd(a, b)}`;
const binom = (N: number, p: number, r: number) => choose(N, r) * p ** r * (1 - p) ** (N - r);
const table = (q: McqQuestion, head: string) => new Map((q.prompt.tables?.find((t) => t.head[0] === head)?.rows ?? []).map((r) => [Number(r[0]), Number(r[1])]));
const area = (q: McqQuestion, z: number) => {
  const a = table(q, 'z').get(Math.round(Math.abs(z) * 100) / 100);
  if (a === undefined) throw new Error(`no row for z = ${z} in ${q.id}`);
  return a;
};
const zFor = (q: McqQuestion, a: number) => {
  const hit = [...table(q, 'z').entries()].find(([, v]) => Math.abs(v - a) < 1e-9);
  if (!hit) throw new Error(`no z for area ${a} in ${q.id}`);
  return hit[0];
};
const eTo = (q: McqQuestion, m: number) => {
  const v = table(q, 'm').get(m);
  if (v === undefined) throw new Error(`no e^−${m} in ${q.id}`);
  return v;
};
/** p and n of a binomial scene: the chance after "probability", the count is the first whole number after it. */
function pn(text: string): { p: number; N: number } {
  const direct = /n = (\d+) and p = ([\d.]+)/.exec(text);
  if (direct) return { N: n(direct[1]), p: n(direct[2]) };
  const m = /probability ([\d.]+)[^\d]*?(\d+)/.exec(text);
  return { p: n(m?.[1]), N: n(m?.[2]) };
}
const muSd = (text: string) => {
  const mu = n(/mean ([\d,.]+)/.exec(text)?.[1]);
  const v = /variance ([\d,.]+)/.exec(text);
  const sd = v ? Math.sqrt(n(v[1])) : n(/standard deviation ([\d,.]+)/.exec(text)?.[1]);
  return { mu, sd };
};

/** The answer worked again from the printed question, as the option text it must match. */
const SOLVE: Record<string, (q: McqQuestion) => string> = {
  'binomial-exactly': (q) => {
    const { p, N } = pn(q.prompt.text);
    return fix(binom(N, p, n(/exactly (\d+)/.exec(q.prompt.text)?.[1])), 4);
  },
  'binomial-fair-coin': (q) => {
    const N = n(/(\d+) (?:fair coins|times)/.exec(q.prompt.text)?.[1]);
    return lowest(choose(N, n(/exactly (\d+)/.exec(q.prompt.text)?.[1])), 2 ** N);
  },
  'binomial-mean': (q) => {
    const { p, N } = pn(q.prompt.text);
    return fix(N * p, 2);
  },
  'binomial-standard-deviation': (q) => {
    const { p, N } = pn(q.prompt.text);
    return fix(Math.sqrt(N * p * (1 - p)), 2);
  },
  'poisson-single-term': (q) => {
    const m = n(/mean ([\d.]+)/.exec(q.prompt.text)?.[1]);
    const r = n(/exactly (\d+)/.exec(q.prompt.text)?.[1]);
    return fix((eTo(q, m) * m ** r) / fact(r), 4);
  },
  'poisson-zero-from-variance': (q) => fix(eTo(q, n(/variance ([\d.]+)/.exec(q.prompt.text)?.[1])), 4),
  'normal-points-of-inflexion': (q) => {
    const { mu, sd } = muSd(q.prompt.text.replace(/\. At/, ' At'));
    return `${mu - sd} and ${mu + sd}`;
  },
  'normal-standard-variate': (q) => {
    const { mu, sd } = muSd(q.prompt.text.replace(/\. Find/, ' Find'));
    const x = n(/value of ([\d,.]+?)\.?$/.exec(q.prompt.text)?.[1]);
    return fix((x - mu) / sd, 2);
  },
  'normal-tail-area': (q) => {
    const m = /P\(Z ([<>]) (−?)([\d.]+)\)/.exec(q.prompt.text);
    const z = n(m?.[3]) * (m?.[2] ? -1 : 1);
    const below = 0.5 + Math.sign(z) * area(q, z);
    return fix(m?.[1] === '<' ? below : 1 - below, 4);
  },
  'binomial-at-least-one': (q) => {
    const { p, N } = pn(q.prompt.text);
    return fix(1 - (1 - p) ** N, 4);
  },
  'binomial-at-most': (q) => {
    const { p, N } = pn(q.prompt.text);
    const k = n(/at most (\d+)/.exec(q.prompt.text)?.[1]);
    let s = 0;
    for (let r = 0; r <= k; r++) s += binom(N, p, r);
    return fix(s, 4);
  },
  'binomial-mode': (q) => {
    const { p, N } = pn(q.prompt.text);
    // The most likely count by direct search of the terms.
    let best = 0;
    for (let r = 1; r <= N; r++) if (binom(N, p, r) > binom(N, p, best)) best = r;
    return String(best);
  },
  'poisson-at-most': (q) => {
    const m = n(/mean ([\d.]+)/.exec(q.prompt.text)?.[1]);
    const k = n(/at most (\d+)/.exec(q.prompt.text)?.[1]);
    let s = 0;
    for (let r = 0; r <= k; r++) s += (eTo(q, m) * m ** r) / fact(r);
    return fix(s, 4);
  },
  'poisson-mean-from-ratio': (q) => {
    const m = /exactly (\d+) \w+ is (.+?) the probability of exactly (\d+)/.exec(q.prompt.text);
    const words: Record<string, number> = { 'equal to': 1, half: 0.5, twice: 2, 'three times': 3, 'one and a half times': 1.5, 'a third of': 1 / 3, 'two thirds of': 2 / 3 };
    const k = words[m?.[2] ?? ''];
    if (k === undefined) throw new Error(`ratio words "${m?.[2]}"`);
    const [hi, lo] = [n(m?.[1]), n(m?.[3])];
    // P(hi) / P(lo) = m^(hi − lo) · lo! / hi!, with hi − lo = ±1.
    const ratioFact = fact(Math.max(hi, lo)) / fact(Math.min(hi, lo));
    const mean = hi > lo ? k * ratioFact : ratioFact / k;
    return fix(mean, 2);
  },
  'normal-quartiles': (q) => {
    const { mu, sd } = muSd(q.prompt.text.replace(/\. Find/, ' Find'));
    // Checked with both forms of the rule: they must agree on every seed served.
    const k = /upper/.test(q.prompt.text) ? 1 : -1;
    expect(fix(mu + k * 0.675 * sd, 2), q.id).toBe(fix(mu + k * 0.6745 * sd, 2));
    return fix(mu + k * 0.6745 * sd, 2);
  },
  'normal-qd-md-sd': (q) => {
    const m = /the (quartile|mean) deviation is ([\d.]+)\. Find the (\w+) deviation/.exec(q.prompt.text);
    // 6 QD = 5 MD = 4 SD.
    const sd = m?.[1] === 'quartile' ? (6 * n(m?.[2])) / 4 : (5 * n(m?.[2])) / 4;
    const out = m?.[3] === 'standard' ? sd : m?.[3] === 'mean' ? (4 * sd) / 5 : (4 * sd) / 6;
    return fix(out, 2);
  },
  'normal-between-either-side': (q) => between(q),
  'normal-between-same-side': (q) => between(q),
  'normal-two-tails': (q) => {
    const { sd } = muSd(q.prompt.text);
    const d = n(/(?:within|more than) ([\d,.]+?)(?: of|\?)/.exec(q.prompt.text)?.[1]);
    const inside = 2 * area(q, d / sd);
    return fix(/within/.test(q.prompt.text) ? inside : 1 - inside, 4);
  },
  'binomial-at-least-k': (q) => {
    const { p, N } = pn(q.prompt.text);
    const k = n(/at least (\d+)/.exec(q.prompt.text)?.[1]);
    let s = 0;
    for (let r = k; r <= N; r++) s += binom(N, p, r);
    return fix(s, 4);
  },
  'binomial-die-throws': (q) => {
    const t = q.prompt.text;
    const N = n(/die (?:is thrown )?(?:throws a fair die )?(\d+) times/.exec(t)?.[1] ?? /(\d+) times/.exec(t)?.[1]);
    const r = n(/exactly (\d+) times?/.exec(t)?.[1]);
    const faces: Record<string, number> = { 'a six': 1, 'a one': 1, 'a number greater than 4': 2, 'a multiple of 3': 2, 'a number less than 3': 2, 'a number greater than 2': 4 };
    const ev = Object.keys(faces).find((k) => t.includes(`${k} exactly`) || t.includes(`${k} turns up`));
    const a = faces[ev ?? ''] as number;
    return lowest(choose(N, r) * a ** r * (6 - a) ** (N - r), 6 ** N);
  },
  'binomial-two-modes': (q) => {
    const { p, N } = pn(q.prompt.text);
    const terms = Array.from({ length: N + 1 }, (_, r) => binom(N, p, r));
    const top = Math.max(...terms);
    return terms.flatMap((v, r) => (Math.abs(v - top) / top < 1e-9 ? [r] : [])).join(' and ');
  },
  'binomial-p-from-mean-sd': (q) => {
    const mean = n(/mean ([\d.]+)/.exec(q.prompt.text)?.[1]);
    const sd = n(/standard deviation ([\d.]+?)\.? Find/.exec(q.prompt.text)?.[1]);
    return fix(1 - (sd * sd) / mean, 2);
  },
  'poisson-mean-two-apart': (q) => {
    const m = /P\(X = (\d+)\) = ([\d.]+) × P\(X = (\d+)\)/.exec(q.prompt.text);
    const [hi, k, lo] = [n(m?.[1]), n(m?.[2]), n(m?.[3])];
    return fix(Math.sqrt((k * fact(hi)) / fact(lo)), 2);
  },
  'poisson-fit-expected-frequency': (q) => {
    const data = q.prompt.tables?.[0]?.rows.map((r) => [n(r[0]), n(r[1])] as [number, number]) ?? [];
    const N = data.reduce((s, [, f]) => s + f, 0);
    const m = Math.round((data.reduce((s, [x, f]) => s + x * f, 0) / N) * 1e6) / 1e6;
    const r = n(/frequency of (\d+)/.exec(q.prompt.text)?.[1]);
    expect(String(N), q.id).toBe(/each of ([\d,]+)/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
    return fixC((N * eTo(q, m) * m ** r) / fact(r), 0);
  },
  'normal-expected-count-two-tails': (q) => {
    const { sd } = muSd(q.prompt.text);
    const N = n(/Out of ([\d,]+)/.exec(q.prompt.text)?.[1]);
    const d = n(/more than ([\d,.]+?)\?/.exec(q.prompt.text)?.[1]);
    return fixC(N * (1 - 2 * area(q, d / sd)), 0);
  },
  'normal-mean-sd-from-tails': (q) => {
    const t = /([\d.]+)% of the \w+ .*? than ([\d,.]+).*?, and ([\d.]+)% .*? than ([\d,.]+)/.exec(q.prompt.text);
    const [p1, a, p2, b] = [n(t?.[1]) / 100, n(t?.[2]), n(t?.[3]) / 100, n(t?.[4])];
    const z1 = -zFor(q, Math.round((0.5 - p1) * 1e4) / 1e4);
    const z2 = zFor(q, Math.round((0.5 - p2) * 1e4) / 1e4);
    const sd = (b - a) / (z2 - z1);
    return `Mean ${fixC(a - z1 * sd, 2)}, SD ${fixC(sd, 2)}`;
  },
  'normal-cut-off-value': (q) => {
    const { mu, sd } = muSd(q.prompt.text.replace(/\. Find/, ' Find'));
    const p = n(/([\d.]+)%/.exec(q.prompt.text)?.[1]) / 100;
    const z = zFor(q, Math.round((0.5 - p) * 1e4) / 1e4);
    return fix(mu + (/above/.test(q.prompt.text) ? z : -z) * sd, 2);
  },
  'normal-mean-from-tail': (q) => {
    const t = q.prompt.text;
    const sd = Math.sqrt(n(/variance ([\d.]+)/.exec(t)?.[1]));
    const m = /([\d.]+)% of the \w+ (.*?) ([\d,]+(?:\.\d+)?)\D*\. Find/.exec(t);
    const p = n(m?.[1]) / 100;
    const x = n(m?.[3]);
    const z = zFor(q, Math.round((0.5 - p) * 1e4) / 1e4);
    const below = /less|shorter|lighter/.test(m?.[2] ?? '');
    // A small share below x puts x below the mean; a small share above puts it above.
    return fix(below ? x + z * sd : x - z * sd, 2);
  },
};

function between(q: McqQuestion): string {
  const { mu, sd } = muSd(q.prompt.text);
  const m = /between ([\d,.]+)(?: \w+)? and ([\d,.]+)/.exec(q.prompt.text);
  const [z1, z2] = [(n(m?.[1]) - mu) / sd, (n(m?.[2]) - mu) / sd];
  const signed = (z: number) => Math.sign(z) * area(q, z);
  return fix(Math.abs(signed(z2) - signed(z1)), 4);
}

describe('Q23 examiner probe', () => {
  for (const [id, solve] of Object.entries(SOLVE)) {
    it(`${id}: the answer worked again from the printed question, seeds 1000 to 1300`, () => {
      for (const seed of SEEDS) {
        const q = build(id, seed);
        expect(answerText(q), `${id} seed ${seed}: ${q.prompt.text}`).toBe(solve(q));
      }
    });
  }

  it('normal-properties: every property is served and its answer is the fact', () => {
    const facts: Record<string, string> = {
      'How are the mean, the median and the mode of a normal distribution related?': 'Mean = median = mode',
      'About what share of the area under a normal curve lies within one standard deviation of the mean?': 'About 68.27%',
      'About what share of the area under a normal curve lies within two standard deviations of the mean?': 'About 95.45%',
      'What is the total area under a normal curve?': 'Exactly 1',
      'Where does a normal curve meet the horizontal axis?': 'Nowhere: it comes closer and closer to the axis on both sides',
      'Where are the points of inflexion of a normal curve?': 'At μ − σ and μ + σ',
      'Which of these describes the shape of a normal curve?': 'Bell-shaped and symmetric about the mean',
    };
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('normal-properties', seed);
      const ask = Object.keys(facts).find((k) => q.prompt.text.endsWith(k));
      expect(ask, q.prompt.text).toBeDefined();
      seen.add(ask as string);
      expect(answerText(q)).toBe(facts[ask as string]);
    }
    expect(seen.size).toBe(Object.keys(facts).length);
  });

  it('the named slips are the exact results they claim, on every seed', () => {
    for (const seed of SEEDS) {
      // Binomial: swapping p and q.
      let q = build('binomial-exactly', seed);
      let { p, N } = pn(q.prompt.text);
      const r = n(/exactly (\d+)/.exec(q.prompt.text)?.[1]);
      expect(optionOf(q, q.errors.find((e) => e.key)?.value as string)).toBe(fix(binom(N, 1 - p, r), 4));
      // Mode: rounding (n + 1)p to the nearest whole number.
      q = build('binomial-mode', seed);
      ({ p, N } = pn(q.prompt.text));
      expect(optionOf(q, q.errors.find((e) => e.key)?.value as string)).toBe(String(Math.round((N + 1) * p)));
      // Poisson: the variance taken as m².
      q = build('poisson-zero-from-variance', seed);
      const v = n(/variance ([\d.]+)/.exec(q.prompt.text)?.[1]);
      expect(optionOf(q, q.errors.find((e) => e.key)?.value as string)).toBe(fix(eTo(q, Math.round(Math.sqrt(v) * 1e6) / 1e6), 4));
      // Normal: the variance used as the divisor of z.
      q = build('normal-standard-variate', seed);
      const ms = muSd(q.prompt.text.replace(/\. Find/, ' Find'));
      const x = n(/value of ([\d,.]+?)\.?$/.exec(q.prompt.text)?.[1]);
      expect(optionOf(q, q.errors.find((e) => e.key)?.value as string)).toBe(fix((x - ms.mu) / (ms.sd * ms.sd), 2));
      // Normal mean and SD: both z taken as positive.
      q = build('normal-mean-sd-from-tails', seed);
      const t = /([\d.]+)% of the \w+ .*? than ([\d,.]+).*?, and ([\d.]+)% .*? than ([\d,.]+)/.exec(q.prompt.text);
      const [p1, a, p2, b] = [n(t?.[1]) / 100, n(t?.[2]), n(t?.[3]) / 100, n(t?.[4])];
      const z1 = zFor(q, Math.round((0.5 - p1) * 1e4) / 1e4);
      const z2 = zFor(q, Math.round((0.5 - p2) * 1e4) / 1e4);
      const s = (b - a) / (z2 - z1);
      expect(optionOf(q, q.errors.find((e) => e.key)?.value as string)).toBe(`Mean ${fixC(a - z1 * s, 2)}, SD ${fixC(s, 2)}`);
      expect(a - z1 * s).toBeGreaterThan(0);
    }
  });

  it('every branch of the generators turns up', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const tail = build('normal-tail-area', seed).prompt.text;
      seen.add(`tail:${/</.test(tail) ? 'below' : 'above'}:${/−/.test(tail) ? 'neg' : 'pos'}`);
      seen.add(`quartile:${/upper/.test(build('normal-quartiles', seed).prompt.text) ? 'Q3' : 'Q1'}`);
      const qd = /the (\w+) deviation is [\d.]+\. Find the (\w+)/.exec(build('normal-qd-md-sd', seed).prompt.text);
      seen.add(`qd:${qd?.[1]}->${qd?.[2]}`);
      seen.add(`twotails:${/within/.test(build('normal-two-tails', seed).prompt.text) ? 'within' : 'outside'}`);
      seen.add(`cutoff:${/above/.test(build('normal-cut-off-value', seed).prompt.text) ? 'top' : 'bottom'}`);
      seen.add(`meanfromtail:${/less|shorter|lighter/.test(build('normal-mean-from-tail', seed).prompt.text) ? 'below' : 'above'}`);
      const same = build('normal-between-same-side', seed);
      const ms = muSd(same.prompt.text);
      seen.add(`sameside:${n(/between ([\d,.]+)/.exec(same.prompt.text)?.[1]) > ms.mu ? 'above' : 'below'}`);
      const fit = build('poisson-fit-expected-frequency', seed);
      seen.add(`fit:classes0to${(fit.prompt.tables?.[0]?.rows.length ?? 0) - 1}`);
      const ratio = /is (.+?) the probability/.exec(build('poisson-mean-from-ratio', seed).prompt.text);
      seen.add(`ratio:${ratio?.[1]}`);
      const die = build('binomial-die-throws', seed).prompt.text;
      seen.add(`die:${/exactly 1 time\b/.test(die) ? 'r1' : 'r>1'}`);
      const mode = build('binomial-mode', seed);
      const pm = pn(mode.prompt.text);
      const frac = Math.round(((pm.N + 1) * pm.p) * 1e6) / 1e6 % 1;
      expect(frac, mode.prompt.text).toBeGreaterThanOrEqual(0.5);
      seen.add(`mode:${/n = /.test(mode.prompt.text) ? 'bare' : 'scene'}`);
    }
    const want = [
      'tail:below:pos', 'tail:above:pos', 'tail:below:neg',
      'quartile:Q3', 'quartile:Q1',
      'qd:quartile->mean', 'qd:quartile->standard', 'qd:mean->quartile', 'qd:mean->standard',
      'twotails:within', 'twotails:outside', 'cutoff:top', 'cutoff:bottom', 'meanfromtail:below', 'meanfromtail:above',
      'sameside:above', 'sameside:below', 'fit:classes0to3', 'fit:classes0to4', 'fit:classes0to5',
      'ratio:equal to', 'ratio:half', 'ratio:three times', 'ratio:one and a half times',
      'die:r1', 'die:r>1', 'mode:bare', 'mode:scene',
    ];
    for (const w of want) expect(seen.has(w), `branch ${w} never served; seen ${[...seen].sort().join(', ')}`).toBe(true);
  });

  it('the die template no longer prints “1 successes” or “p = 1/6 = 1/6”', () => {
    for (const seed of SEEDS) {
      const q = build('binomial-die-throws', seed);
      const all = [...q.errors.map((e) => e.why), ...q.working.map((w) => w.text)].join(' | ');
      expect(all).not.toMatch(/\b1 successes\b/);
      expect(all).not.toMatch(/p = (\d)\/6 = \1\/6;/);
    }
  });
});

describe('Q23 probe: the answer is not always at one end of the options', () => {
  it('normal-points-of-inflexion: the quartile pair sits inside the answer pair, and is exact', () => {
    let middle = 0;
    let quartiles = 0;
    for (const seed of SEEDS) {
      const q = build('normal-points-of-inflexion', seed);
      // Each option is a pair 'a and b' symmetric about μ; compare the lower values.
      const low = (s: string) => n(s.split(' and ')[0]);
      const vals = q.options.map((o) => low(o.text));
      const a = low(answerText(q));
      if (a !== Math.min(...vals) && a !== Math.max(...vals)) middle += 1;
      const e = q.errors.find((x) => x.mistake.startsWith('Gave the quartiles'));
      if (e !== undefined) {
        quartiles += 1;
        const { mu, sd } = muSd(q.prompt.text.replace(/\. At/, ' At'));
        const [lo, hi] = optionOf(q, e.value).split(' and ').map(n) as [number, number];
        // Printed exactly, as no rounding is stated: 0.6745σ has at most four places.
        expect(Math.abs(lo - (mu - 0.6745 * sd)), q.prompt.text).toBeLessThan(1e-9);
        expect(Math.abs(hi - (mu + 0.6745 * sd)), q.prompt.text).toBeLessThan(1e-9);
        expect(lo, q.prompt.text).toBeGreaterThan(mu - sd);
      }
    }
    expect(middle / SEEDS.length).toBeGreaterThanOrEqual(0.25);
    expect(quartiles).toBeGreaterThan(0);
  });
});
