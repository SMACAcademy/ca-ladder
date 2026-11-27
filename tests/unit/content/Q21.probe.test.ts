/**
 * Examiner probe for Q21. For seeds 1000 to 1200 of every template, the answer and every wrong
 * option are recomputed from the printed question alone (prompt text, tables, conventions and, for
 * the step-deviation origin, the hint), with plain arithmetic written here. Each wrong option must be
 * the exact result of the slip it names: its mistake text is matched to a slip worked out here, and
 * the figure shown must be that slip rounded as the options are. Each template also records which
 * branch every seed took (scene, variant, what is asked, rounding note or not) and fails if a branch
 * the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q21';

const SEEDS = Array.from({ length: 201 }, (_, i) => 1000 + i);

const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

/** First number in a string, with a true minus sign: '1,250', '−36', '4.5', '12.50%'. */
function num(s: string | undefined): number {
  const m = /([−-])?\d[\d,]*(\.\d+)?/.exec(s ?? '');
  if (!m) return NaN;
  const v = Number(m[0].replace(/[−-]/, '').replace(/,/g, ''));
  return m[1] ? -v : v;
}
/** The figures of the data line, the last line of the prompt. */
function data(q: McqQuestion): number[] {
  const last = q.prompt.text.split('\n').at(-1) ?? '';
  return last.slice(last.lastIndexOf(': ') + 2).split(', ').map(num);
}
const rows = (q: McqQuestion): string[][] => q.prompt.tables?.[0]?.rows ?? [];
const cells = (q: McqQuestion, r = 0): number[] => (rows(q)[r] ?? []).map(num);
const head = (q: McqQuestion): string => (q.prompt.tables?.[0]?.head ?? []).join('|');
const conv = (q: McqQuestion) => q.conventions.join(' ');
const pick = (re: RegExp, s: string): number => num(re.exec(s)?.[1]);
/** '60–69' or '2,000–2,500' as [60, 69]. */
const limits = (cell: string | undefined) => (cell ?? '').split('–').map(num) as [number, number];

// ---------------------------------------------------------------- plain statistics

const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const avg = (xs: number[]) => total(xs) / xs.length;
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
function med(xs: number[]): number {
  const s = sorted(xs);
  const n = s.length;
  return n % 2 ? (s[(n - 1) / 2] as number) : ((s[n / 2 - 1] as number) + (s[n / 2] as number)) / 2;
}
const sumSq = (xs: number[], about: number) => total(xs.map((x) => (x - about) ** 2));
const popVar = (xs: number[]) => sumSq(xs, avg(xs)) / xs.length;
const popSd = (xs: number[]) => Math.sqrt(popVar(xs));
const sampleSd = (xs: number[]) => Math.sqrt(sumSq(xs, avg(xs)) / (xs.length - 1));
const md = (xs: number[], about: number) => total(xs.map((x) => Math.abs(x - about))) / xs.length;
const expand = (values: number[], fs: number[]) => values.flatMap((x, i) => Array.from({ length: fs[i] as number }, () => x));

// ---------------------------------------------------------------- checking options against slips

type Slip = [RegExp, number | string];

/** Round as the options are shown: a hair below an exact half on paper still rounds up. */
const shown = (v: number, dp: number) => Math.round(Number(v.toFixed(dp + 6)) * 10 ** dp) / 10 ** dp;

/**
 * The answer is `answer` at the decimals shown, the rounding is stated when it was needed, every
 * wrong option is the slip its mistake names, and the key slip is shown.
 */
function expectOptions(q: McqQuestion, where: string, answer: number | string, slips: Slip[]): void {
  expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
  const keys = q.errors.filter((e) => e.key === true);
  expect(keys.length, `${where}: one key slip`).toBe(1);
  expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort());
  const textOf = (id: string) => q.options.find((o) => o.id === id)?.text ?? '';
  const ans = textOf(q.answer);
  const dp = (/\d\.(\d+)/.exec(ans)?.[1] ?? '').length;
  if (typeof answer === 'number') {
    expect(num(ans), `${where}: answer ${ans}, expected ${answer}`).toBeCloseTo(shown(answer, dp), 9);
    if (Math.abs(answer - shown(answer, dp)) > 1e-9) expect(conv(q), `${where}: rounding not stated`).toMatch(/decimal place|nearest whole/);
  } else {
    expect(ans, where).toBe(answer);
  }
  let rounded = false;
  for (const e of q.errors) {
    const slip = slips.find(([re]) => re.test(e.mistake));
    expect(slip, `${where}: no slip worked out for "${e.mistake}"`).toBeDefined();
    const value = slip?.[1];
    const text = textOf(e.value);
    if (typeof value === 'number') {
      expect(num(text), `${where}: "${e.mistake}" shows ${text}, slip gives ${value}`).toBeCloseTo(shown(value, dp), 9);
      if (Math.abs(value - shown(value, dp)) > 1e-9) rounded = true;
    } else {
      expect(text, `${where}: "${e.mistake}"`).toBe(value);
    }
  }
  if (rounded) expect(conv(q), `${where}: a rounded option with no rounding stated`).toMatch(/decimal place|nearest whole/);
  for (const s of visibleStrings(q)) {
    expect(s, where).not.toMatch(/study material|\bthe book\b|\bpage \d|chapter/i);
    expect(s, where).not.toMatch(/\b(he|she|his|her|him|hers|himself|herself)\b/i);
  }
}

const POP = /population form: divide by the number of observations, n\./;
const noted = (q: McqQuestion) => (/rounded to/.test(conv(q)) ? 'note' : 'no-note');

/** Run `check` over the probe seeds; it returns the branch taken. Every branch in `branches` must appear. */
function probe(id: string, branches: string[], check: (q: McqQuestion, where: string) => string | string[]): void {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build(id, seed);
    const b = check(q, `${id} seed ${seed}`);
    for (const x of Array.isArray(b) ? b : [b]) seen.add(x);
  }
  for (const b of branches) expect(seen.has(b), `${id}: branch ${b} never taken; saw ${[...seen].join(', ')}`).toBe(true);
}

// ---------------------------------------------------------------- c1 and c2: range and quartile deviation

describe('Q21 probe: range and quartile deviation', () => {
  it('range-coefficient', () => {
    probe('Q21.range-coefficient', ['Find', 'What', 'Work'], (q, where) => {
      const xs = data(q);
      const L = Math.max(...xs);
      const S = Math.min(...xs);
      const [f, l] = [xs[0] as number, xs.at(-1) as number];
      expect([f, l], `${where}: an extreme sits first or last`).not.toContain(L);
      expect([f, l], `${where}: an extreme sits first or last`).not.toContain(S);
      const c = ((L - S) / (L + S)) * 100;
      expect(conv(q)).toMatch(/percentage correct to two decimal places/);
      expectOptions(q, where, c, [
        [/first and last figures/, (Math.abs(f - l) / (f + l)) * 100],
        [/largest value only/, ((L - S) / L) * 100],
        [/smallest value only/, ((L - S) / S) * 100],
        [/Halved the coefficient/, c / 2],
        [/by the mean/, ((L - S) / avg(xs)) * 100],
      ]);
      return q.prompt.text.split(' ')[0] as string;
    });
  });

  it('range-grouped-boundaries: boundaries half a unit beyond the limits', () => {
    probe('Q21.range-grouped-boundaries', ['Marks|Number of students', 'Age (in years)|Number of members', 'Units made in a day|Number of workers'], (q, where) => {
      const r = rows(q);
      const [lo1, up1] = limits(r[0]?.[0]);
      const [, upK] = limits(r.at(-1)?.[0]);
      const fs = r.map((x) => num(x[1]));
      expect(limits(r[1]?.[0])[0] - up1, `${where}: inclusive classes one unit apart`).toBe(1);
      const S = lo1 - 0.5;
      const L = upK + 0.5;
      const firstMid = (lo1 + up1) / 2;
      const lastMid = (limits(r.at(-1)?.[0])[0] + upK) / 2;
      expect(conv(q)).toMatch(/measured between class boundaries/);
      expectOptions(q, where, ((L - S) / (L + S)) * 100, [
        [/class limits instead/, ((upK - lo1) / (upK + lo1)) * 100],
        [/mid-points of the first and last/, ((lastMid - firstMid) / (lastMid + firstMid)) * 100],
        [/lowest boundary only/, ((L - S) / S) * 100],
        [/largest and smallest frequencies/, ((Math.max(...fs) - Math.min(...fs)) / (Math.max(...fs) + Math.min(...fs))) * 100],
      ]);
      return head(q);
    });
  });

  it('range-largest-from-coefficient', () => {
    probe('Q21.range-largest-from-coefficient', ['price', 'cups', 'kg', 'note', 'no-note'], (q, where) => {
      const t = q.prompt.text;
      const S = pick(/(?:₹ |was |weighed )(\d+)/, t);
      const k = pick(/coefficient of range (?:of the [a-z ]+ )?(?:was|is) (\d+)%/, t) / 100;
      const L = (S * (1 + k)) / (1 - k);
      expectOptions(q, where, L, [
        [/divided by the smallest/, S * (1 + k)],
        [/divided by the largest/, S / (1 - k)],
        [/Gave the range/, L - S],
        [/Stopped at L \+ S/, L + S],
      ]);
      return [/closing price/.test(t) ? 'price' : /cups/.test(t) ? 'cups' : 'kg', noted(q)];
    });
  });

  it('qd-from-quartiles and qd-coefficient', () => {
    const scene = (t: string) => (/rents/.test(t) ? 'rents' : /wages/.test(t) ? 'wages' : /marks/.test(t) ? 'marks' : 'units');
    probe('Q21.qd-from-quartiles', ['rents', 'wages', 'marks', 'units', 'note', 'no-note'], (q, where) => {
      const [q1, m, q3] = cells(q) as [number, number, number];
      expect(head(q)).toBe('Q1|Median|Q3');
      expectOptions(q, where, (q3 - q1) / 2, [
        [/Did not halve/, q3 - q1],
        [/median up to Q3/, q3 - m],
        [/Q1 up to the median/, m - q1],
        [/by 4/, (q3 - q1) / 4],
        [/mid-quartile/, (q1 + q3) / 2],
      ]);
      return [scene(q.prompt.text), noted(q)];
    });
    probe('Q21.qd-coefficient', ['rents', 'wages', 'marks', 'units'], (q, where) => {
      const [q1, m, q3] = cells(q) as [number, number, number];
      expectOptions(q, where, ((q3 - q1) / (q3 + q1)) * 100, [
        [/Put the quartile deviation/, ((q3 - q1) / 2 / (q3 + q1)) * 100],
        [/^Divided by Q3 only/, ((q3 - q1) / q3) * 100],
        [/^Divided by Q1 only/, ((q3 - q1) / q1) * 100],
        [/quartile deviation by Q3/, ((q3 - q1) / 2 / q3) * 100],
        [/quartile deviation by the median/, ((q3 - q1) / 2 / m) * 100],
      ]);
      return scene(q.prompt.text);
    });
  });

  it('qd-raw-data: quartiles at the (n + 1) ÷ 4 positions of the ordered figures', () => {
    probe('Q21.qd-raw-data', ['n7', 'n11', 'n15', 'note', 'no-note'], (q, where) => {
      const xs = data(q);
      const s = sorted(xs);
      const n = xs.length;
      const p = (n + 1) / 4;
      const at = (pos: number) => {
        const i = Math.floor(pos);
        return (s[i - 1] as number) + (pos - i) * ((s[i] as number) - (s[i - 1] as number));
      };
      const [q1, q3, m] = [at(p), at(3 * p), at((n + 1) / 2)];
      expect(conv(q)).toMatch(/\(\(n \+ 1\) ÷ 4\)th value and Q3 the \(3\(n \+ 1\) ÷ 4\)th/);
      expectOptions(q, where, (q3 - q1) / 2, [
        [/Did not halve/, q3 - q1],
        [/without arranging/, Math.abs((xs[3 * p - 1] as number) - (xs[p - 1] as number)) / 2],
        [/half the range/, ((s.at(-1) as number) - (s[0] as number)) / 2],
        [/\(n ÷ 4\)th/, (at((3 * n) / 4) - at(n / 4)) / 2],
        [/median up to Q3/, q3 - m],
        [/Q1 up to the median/, m - q1],
      ]);
      return [`n${n}`, noted(q)];
    });
  });

  it('qd-grouped: interpolation at N ÷ 4 and 3N ÷ 4, exclusive classes', () => {
    probe('Q21.qd-grouped', ['Marks', 'Weekly wages (in ₹)', 'Life (in hours)', 'Age (in years)'], (q, where) => {
      const r = rows(q);
      const cls = r.map((x) => limits(x[0]));
      const fs = r.map((x) => num(x[1]));
      const N = total(fs);
      const at = (t: number, byCum = false) => {
        let cf = 0;
        for (let i = 0; i < fs.length; i++) {
          const f = fs[i] as number;
          const [lo, up] = cls[i] as [number, number];
          if (cf + f >= t) return lo + ((t - cf) / (byCum ? cf + f : f)) * (up - lo);
          cf += f;
        }
        return NaN;
      };
      const [q1, q3, m] = [at(N / 4), at((3 * N) / 4), at(N / 2)];
      expect(conv(q)).toMatch(/Classes are exclusive/);
      expect(conv(q)).toMatch(/interpolation at the \(N ÷ 4\)th and \(3N ÷ 4\)th/);
      for (const o of q.options) if (num(o.text) >= 1000) expect(o.text, `${where}: grouping`).toMatch(/^\d{1,2},\d{3}\./);
      expectOptions(q, where, (q3 - q1) / 2, [
        [/Did not halve/, q3 - q1],
        [/\(N \+ 1\) ÷ 4/, (at((3 * (N + 1)) / 4) - at((N + 1) / 4)) / 2],
        [/cumulative frequency instead/, (at((3 * N) / 4, true) - at(N / 4, true)) / 2],
        [/half the range of the distribution/, ((cls.at(-1)?.[1] as number) - (cls[0]?.[0] as number)) / 2],
        [/median up to Q3/, q3 - m],
        [/Q1 up to the median/, m - q1],
      ]);
      return (q.prompt.tables?.[0]?.head ?? [])[0] as string;
    });
  });

  it('qd-quartile-from-coefficient', () => {
    probe('Q21.qd-quartile-from-coefficient', ['Q1', 'Q3', 'wages', 'marks', 'litres'], (q, where) => {
      const t = q.prompt.text;
      const QD = pick(/quartile deviation is ([\d,]+)/, t);
      const k = pick(/coefficient of quartile deviation is (\d+)%/, t);
      const sumQ = (2 * QD * 100) / k;
      const Q3 = (sumQ + 2 * QD) / 2;
      const Q1 = (sumQ - 2 * QD) / 2;
      const askQ3 = /upper quartile/.test(t);
      const wrongSum = (QD * 100) / k;
      expectOptions(q, where, askQ3 ? Q3 : Q1, [
        [/equal to the quartile deviation/, askQ3 ? (wrongSum + QD) / 2 : (wrongSum - QD) / 2],
        [/Gave Q1 instead/, Q1],
        [/Gave Q3 instead/, Q3],
        [/mid-quartile/, (Q1 + Q3) / 2],
        [/Stopped at Q3 \+ Q1/, Q1 + Q3],
      ]);
      return [askQ3 ? 'Q3' : 'Q1', /wages/.test(t) ? 'wages' : /marks/.test(t) ? 'marks' : 'litres'];
    });
  });
});

// ---------------------------------------------------------------- c3: mean deviation

describe('Q21 probe: mean deviation', () => {
  it('md-about-mean', () => {
    probe('Q21.md-about-mean', ['n5', 'n6', 'n7', 'n8'], (q, where) => {
      const xs = data(q);
      const m = avg(xs);
      const n = xs.length;
      expectOptions(q, where, md(xs, m), [
        [/with their signs/, 0],
        [/n − 1/, (md(xs, m) * n) / (n - 1)],
        [/from the median/, md(xs, med(xs))],
        [/standard deviation/, popSd(xs)],
        [/half the range/, (Math.max(...xs) - Math.min(...xs)) / 2],
      ]);
      return `n${n}`;
    });
  });

  it('md-about-median', () => {
    probe('Q21.md-about-median', ['n7', 'n9'], (q, where) => {
      const xs = data(q);
      const n = xs.length;
      const M = med(xs);
      expect(xs[(n - 1) / 2], `${where}: the printed middle is not the median`).not.toBe(M);
      expectOptions(q, where, md(xs, M), [
        [/from the mean/, md(xs, avg(xs))],
        [/middle figure of the list as printed/, md(xs, xs[(n - 1) / 2] as number)],
        [/n − 1/, (md(xs, M) * n) / (n - 1)],
        [/standard deviation/, popSd(xs)],
        [/with their signs/, total(xs.map((x) => x - M)) / n],
        [/negative deviations/, total(xs.filter((x) => x > M).map((x) => x - M)) / n],
      ]);
      return `n${n}`;
    });
  });

  it('md-coefficient', () => {
    probe('Q21.md-coefficient', ['n6', 'n7', 'n8', 'n9'], (q, where) => {
      const xs = data(q);
      const m = avg(xs);
      const n = xs.length;
      expectOptions(q, where, (md(xs, m) / m) * 100, [
        [/standard deviation: that gives/, (popSd(xs) / m) * 100],
        [/Divided by the median/, (md(xs, m) / med(xs)) * 100],
        [/n − 1/, ((md(xs, m) * n) / (n - 1) / m) * 100],
        [/from the median/, (md(xs, med(xs)) / m) * 100],
      ]);
      return `n${n}`;
    });
  });

  it('md-discrete-frequency', () => {
    probe('Q21.md-discrete-frequency', ['Children', 'Rooms', 'Defects', 'Books', 'Marks', 'mean-centre', 'mean-off-centre'], (q, where) => {
      const values = rows(q).map((r) => num(r[0]));
      const fs = rows(q).map((r) => num(r[1]));
      const all = expand(values, fs);
      const N = all.length;
      const m = avg(all);
      const devs = values.map((x) => Math.abs(x - m));
      const fd = total(devs.map((d, i) => d * (fs[i] as number)));
      expectOptions(q, where, fd / N, [
        [/Left out the frequencies/, total(devs) / values.length],
        [/number of distinct values/, fd / values.length],
        [/N − 1/, fd / (N - 1)],
        [/from the median/, md(all, med(all))],
        [/standard deviation/, popSd(all)],
      ]);
      return [(q.prompt.tables?.[0]?.head[0] ?? '').split(' ')[0] as string, m === avg(values) ? 'mean-centre' : 'mean-off-centre'];
    });
  });
});

// ---------------------------------------------------------------- c4: standard deviation and variance

describe('Q21 probe: standard deviation and variance', () => {
  it('sd-raw-data and variance-raw-data state the population form', () => {
    probe('Q21.sd-raw-data', ['n5', 'n6', 'n7', 'n8'], (q, where) => {
      const xs = data(q);
      const m = avg(xs);
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, popSd(xs), [
        [/n − 1, the sample form/, sampleSd(xs)],
        [/mean deviation/, md(xs, m)],
        [/that is the variance/, popVar(xs)],
        [/Did not subtract/, Math.sqrt(avg(xs.map((x) => x * x)))],
        [/half the range/, (Math.max(...xs) - Math.min(...xs)) / 2],
      ]);
      return `n${xs.length}`;
    });
    probe('Q21.variance-raw-data', ['n5', 'n6', 'n7', 'n8'], (q, where) => {
      const xs = data(q);
      const n = xs.length;
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, popVar(xs), [
        [/Took the square root/, popSd(xs)],
        [/n − 1/, sumSq(xs, avg(xs)) / (n - 1)],
        [/absolute deviations/, md(xs, avg(xs))],
        [/Did not subtract/, avg(xs.map((x) => x * x))],
      ]);
      return `n${n}`;
    });
  });

  it('sd-two-values: both variants, with and without a rounded option', () => {
    probe('Q21.sd-two-values', ['variance', 'sd', 'sd-note', 'sd-no-note', 'sd-below'], (q, where) => {
      const [a, b] = data(q) as [number, number];
      const h = Math.abs(a - b) / 2;
      const askVar = /Find the variance/.test(q.prompt.text);
      expect(conv(q)).toMatch(POP);
      expectOptions(
        q,
        where,
        askVar ? h * h : h,
        askVar
          ? [
              [/standard deviation instead/, h],
              [/n − 1 = 1/, 2 * h * h],
              [/whole difference/, 4 * h * h],
              [/difference of the two figures/, 2 * h],
            ]
          : [
              [/difference of the two figures/, 2 * h],
              [/n − 1 = 1/, Math.SQRT2 * h],
              [/that is the variance/, h * h],
              [/mean of the two/, (a + b) / 2],
              [/before dividing by n = 2/, h / Math.SQRT2],
            ],
      );
      if (askVar) return 'variance';
      const below = q.options.some((o) => num(o.text) < h) ? ['sd-below'] : [];
      return ['sd', `sd-${noted(q)}`, ...below];
    });
  });

  it('sd-from-sums: variance and standard deviation', () => {
    probe('Q21.sd-from-sums', ['variance', 'sd'], (q, where) => {
      const [n, sx, sxx] = cells(q) as [number, number, number];
      const m = sx / n;
      const v = sxx / n - m * m;
      const askVar = /Find the variance/.test(q.prompt.text);
      expect(conv(q)).toMatch(POP);
      const sv = (sxx - n * m * m) / (n - 1);
      expectOptions(
        q,
        where,
        askVar ? v : Math.sqrt(v),
        askVar
          ? [
              [/Did not subtract/, sxx / n],
              [/Took the square root/, Math.sqrt(v)],
              [/n − 1/, sv],
              [/mean instead of its square/, sxx / n - m],
            ]
          : [
              [/Did not subtract/, Math.sqrt(sxx / n)],
              [/that is the variance/, v],
              [/n − 1/, Math.sqrt(sv)],
              [/mean instead of its square/, Math.sqrt(sxx / n - m)],
              [/each term separately/, Math.sqrt(sxx / n) - m],
            ],
      );
      return askVar ? 'variance' : 'sd';
    });
  });

  it('sd-assumed-mean: every slip, for Σd of either sign', () => {
    probe('Q21.sd-assumed-mean', ['negative', 'positive'], (q, where) => {
      const [n, sd1, sdd] = cells(q) as [number, number, number];
      const A = pick(/assumed mean of (\d+)/, q.prompt.text);
      expect(q.prompt.text).toContain(`d = x − ${A}`);
      const dbar = sd1 / n;
      const sd = Math.sqrt(sdd / n - dbar * dbar);
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, sd, [
        [/Left out the correction/, Math.sqrt(sdd / n)],
        [/Added the correction/, Math.sqrt(sdd / n + dbar * dbar)],
        [/\(Σd\)² ÷ n instead/, Math.sqrt(sdd / n - (sd1 * sd1) / n)],
        [/without squaring/, Math.sqrt(sdd / n - dbar)],
        [/that is the variance/, sd * sd],
        // √(Σd² ÷ n) − √((Σd ÷ n)²), exactly as the mistake now reads.
        [/each term separately: √\(Σd² ÷ n\) − √\(\(Σd ÷ n\)²\)/, Math.sqrt(sdd / n) - Math.sqrt(dbar * dbar)],
      ]);
      return sd1 < 0 ? 'negative' : 'positive';
    });
  });

  it('sd-discrete-frequency', () => {
    probe('Q21.sd-discrete-frequency', ['Children', 'Rooms', 'Defects', 'Books', 'Marks'], (q, where) => {
      const values = rows(q).map((r) => num(r[0]));
      const fs = rows(q).map((r) => num(r[1]));
      const all = expand(values, fs);
      const N = all.length;
      const m = avg(all);
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, popSd(all), [
        [/Ignored the frequencies/, popSd(values)],
        [/number of distinct values/, Math.sqrt(sumSq(all, m) / values.length)],
        [/N − 1/, Math.sqrt(sumSq(all, m) / (N - 1))],
        [/mean deviation/, md(all, m)],
        [/Did not subtract/, Math.sqrt(avg(all.map((x) => x * x)))],
      ]);
      return (q.prompt.tables?.[0]?.head[0] ?? '').split(' ')[0] as string;
    });
  });

  it('sd-step-deviation-grouped: 5 and 7 classes, origin from the hint', () => {
    probe('Q21.sd-step-deviation-grouped', ['k5', 'k7', 'Age', 'Weight', 'Daily', 'Monthly'], (q, where) => {
      const cls = rows(q).map((r) => limits(r[0]));
      const fs = rows(q).map((r) => num(r[1]));
      const mids = cls.map(([lo, up]) => (lo + up) / 2);
      const c = (cls[0]?.[1] as number) - (cls[0]?.[0] as number);
      const A = pick(/mid-point − ([\d.]+)\)/, q.hints.join(' '));
      const us = mids.map((x) => (x - A) / c);
      const N = total(fs);
      const k = fs.length;
      const sfu = total(us.map((u, i) => u * (fs[i] as number)));
      const sfuu = total(us.map((u, i) => u * u * (fs[i] as number)));
      const vu = sfuu / N - (sfu / N) ** 2;
      expect(conv(q)).toMatch(POP);
      expect(conv(q)).toMatch(/represented by its mid-point/);
      expectOptions(q, where, popSd(expand(mids, fs)), [
        [/Did not multiply by the class width/, Math.sqrt(vu)],
        [/Left out the correction/, c * Math.sqrt(sfuu / N)],
        [/number of classes/, c * Math.sqrt(sfuu / k - (sfu / k) ** 2)],
        [/that is the variance/, c * c * vu],
        [/Divided Σfu² by N − 1/, c * Math.sqrt(sfuu / (N - 1) - (sfu / N) ** 2)],
        [/each term separately/, c * (Math.sqrt(sfuu / N) - Math.abs(sfu / N))],
      ]);
      return [`k${k}`, (q.prompt.tables?.[0]?.head[0] ?? '').split(' ')[0] as string];
    });
  });

  it('sd-corrected-observation', () => {
    probe('Q21.sd-corrected-observation', ['students', 'parcels', 'days', 'players', 'up', 'down'], (q, where) => {
      const t = q.prompt.text;
      const [m, s] = (/worked out as (\d+) and (\d+)/.exec(t)?.slice(1) ?? []).map(Number) as [number, number];
      const [a, b] = (/copied as (\d+) instead of (\d+)/.exec(t)?.slice(1) ?? []).map(Number) as [number, number];
      const what = /(\d+) (students|parcels|days|players)/.exec(t);
      const n = Number(what?.[1]);
      const sx = n * m - a + b;
      const sxx = n * (s * s + m * m) - a * a + b * b;
      const m2 = sx / n;
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, Math.sqrt(sxx / n - m2 * m2), [
        [/kept the old mean/, Math.sqrt(sxx / n - m * m)],
        [/Corrected the mean but not/, Math.sqrt(s * s + m * m - m2 * m2)],
        [/unchanged/, s],
        [/n − 1/, Math.sqrt((sxx - n * m2 * m2) / (n - 1))],
      ]);
      return [what?.[2] as string, b > a ? 'up' : 'down'];
    });
  });
});

// ---------------------------------------------------------------- c5: combined standard deviation

describe('Q21 probe: combined standard deviation', () => {
  const groups = (q: McqQuestion) => rows(q).map((r) => r.slice(1).map(num)) as [number, number, number][];
  const scene = (q: McqQuestion) => (q.prompt.tables?.[0]?.head ?? [])[1] as string;

  it('combined-sd-equal-means', () => {
    probe('Q21.combined-sd-equal-means', ['Students', 'Days recorded', 'Workers', 'Households'], (q, where) => {
      const [[n1, m1, s1], [n2, m2, s2]] = groups(q) as [[number, number, number], [number, number, number]];
      expect(m1, where).toBe(m2);
      const N = n1 + n2;
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, Math.sqrt((n1 * s1 * s1 + n2 * s2 * s2) / N), [
        [/Weighted the standard deviations/, (n1 * s1 + n2 * s2) / N],
        [/simple average/, (s1 + s2) / 2],
        [/Added the two variances/, Math.sqrt(s1 * s1 + s2 * s2)],
        [/without weighting/, Math.sqrt((s1 * s1 + s2 * s2) / 2)],
      ]);
      return scene(q);
    });
  });

  it('combined-sd', () => {
    probe('Q21.combined-sd', ['Students', 'Days recorded', 'Workers', 'Households'], (q, where) => {
      const [[n1, m1, s1], [n2, m2, s2]] = groups(q) as [[number, number, number], [number, number, number]];
      const N = n1 + n2;
      const m = (n1 * m1 + n2 * m2) / N;
      expect(m1, where).not.toBe(m2);
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, Math.sqrt((n1 * (s1 * s1 + (m1 - m) ** 2) + n2 * (s2 * s2 + (m2 - m) ** 2)) / N), [
        [/Left out d1² and d2²/, Math.sqrt((n1 * s1 * s1 + n2 * s2 * s2) / N)],
        [/Weighted the standard deviations/, (n1 * s1 + n2 * s2) / N],
        [/simple average/, (s1 + s2) / 2],
        [/Added the two variances/, Math.sqrt(s1 * s1 + s2 * s2)],
      ]);
      return scene(q);
    });
  });

  it('combined-sd-missing-group', () => {
    probe('Q21.combined-sd-missing-group', ['Students', 'Days recorded', 'Workers', 'Households'], (q, where) => {
      const [n1, m1, s1] = cells(q, 0).slice(1) as [number, number, number];
      const [n2, m2] = cells(q, 1).slice(1) as [number, number];
      expect(rows(q)[1]?.[3]).toBe('?');
      const V = pick(/taken together is ([\d,.]+)/, q.prompt.text);
      const N = n1 + n2;
      const m = (n1 * m1 + n2 * m2) / N;
      const s2sq = (N * V - n1 * (s1 * s1 + (m1 - m) ** 2)) / n2 - (m2 - m) ** 2;
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, Math.sqrt(s2sq), [
        [/Left out d1² and d2²/, Math.sqrt((N * V - n1 * s1 * s1) / n2)],
        [/variance of the group/, s2sq],
        [/combined standard deviation as/, Math.sqrt(V)],
        [/like totals/, (N * Math.sqrt(V) - n1 * s1) / n2],
      ]);
      return scene(q);
    });
  });
});

// ---------------------------------------------------------------- c6: change of origin and scale

/** a and b of y = a + bx from 'y = 2x + 60', 'y = 2x − 60' or 'y = 67 − 3x'. */
function rule(t: string): { a: number; b: number } {
  let m = /y = ([\d.]+) − ([\d.]+)x/.exec(t);
  if (m) return { a: Number(m[1]), b: -Number(m[2]) };
  m = /y = ([\d.]+)x ([+−]) ([\d.]+)/.exec(t);
  if (m) return { b: Number(m[1]), a: (m[2] === '−' ? -1 : 1) * Number(m[3]) };
  throw new Error(`no rule in ${t}`);
}
/** a and b from the conversion sentence. */
function conversion(t: string): { a: number; b: number; kind: string } {
  let m = /°F = (\d+) \+ ([\d.]+) × °C/.exec(t);
  if (m) return { a: Number(m[1]), b: Number(m[2]), kind: 'fahrenheit' };
  m = /doubled and then (\d+) grace marks/.exec(t);
  if (m) return { a: Number(m[1]), b: 2, kind: 'grace' };
  m = /raised by (\d+)% and then ₹ (\d+) is added/.exec(t);
  if (m) return { a: Number(m[2]), b: 1 + Number(m[1]) / 100, kind: 'raise' };
  throw new Error(`no conversion in ${t}`);
}

describe('Q21 probe: change of origin and scale', () => {
  it('sd-change-origin-scale', () => {
    probe('Q21.sd-change-origin-scale', ['b+a+', 'b+a-', 'b-a+', 'note', 'no-note'], (q, where) => {
      const s = pick(/standard deviation of ([\d.]+)\./, q.prompt.text);
      const { a, b } = rule(q.prompt.text);
      expectOptions(q, where, Math.abs(b) * s, [
        [/same rule/, b * s + a],
        [/square of the multiplier/, b * b * s],
        [/Ignored the change of scale/, s],
        [/Divided by the multiplier/, s / Math.abs(b)],
      ]);
      return [`b${b > 0 ? '+' : '-'}a${a > 0 ? '+' : '-'}`, noted(q)];
    });
  });

  it('origin-scale-effect: every measure, multipliers of either sign', () => {
    const measures = ['standard deviation', 'variance', 'range', 'quartile deviation', 'mean deviation'];
    probe('Q21.origin-scale-effect', [...measures.flatMap((m) => [`${m} b+`, `${m} b-`])], (q, where) => {
      const m = /multiplied by ([−\d]+) and then (\d+) is (added|subtracted)/.exec(q.prompt.text);
      const b = num(m?.[1]);
      const a = Number(m?.[2]);
      const shift = `${m?.[3] === 'added' ? 'increased' : 'decreased'} by ${a}`;
      const measure = measures.find((x) => q.prompt.text.endsWith(`What happens to the ${x}?`)) as string;
      const by = (k: number) => `It is multiplied by ${k < 0 ? `−${-k}` : k}`;
      const factor = measure === 'variance' ? b * b : Math.abs(b);
      expectOptions(q, where, by(factor), [
        [/Let the added constant/, `${by(factor)} and then ${shift}`],
        [/Squared the multiplier/, by(b * b)],
        [/Used the multiplier itself/, by(Math.abs(b))],
        [/scale leaves the spread alone/, 'It is unchanged'],
        [/Kept the minus sign/, by(b)],
      ]);
      return `${measure} b${b > 0 ? '+' : '-'}`;
    });
  });

  it('variance-coded-data: standard deviation and variance asked', () => {
    probe('Q21.variance-coded-data', ['standard deviation', 'variance'], (q, where) => {
      const m = /u = \(x − (\d+)\) ÷ (\d+)\. The variance of u is ([\d.]+)\. Find the (variance|standard deviation) of x/.exec(q.prompt.text);
      const [A, h, V] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      const askSd = m?.[4] === 'standard deviation';
      expectOptions(
        q,
        where,
        askSd ? h * Math.sqrt(V) : h * h * V,
        askSd
          ? [
              [/Did not multiply by h/, Math.sqrt(V)],
              [/variance of x instead/, h * h * V],
              [/Multiplied the variance of u by h/, h * V],
              [/Added the assumed mean/, h * Math.sqrt(V) + A],
            ]
          : [
              [/instead of h²/, h * V],
              [/Left the variance unchanged/, V],
              [/Added the assumed mean/, h * h * V + A],
              [/standard deviation of x instead/, h * Math.sqrt(V)],
            ],
      );
      return m?.[4] as string;
    });
  });

  it('spread-after-conversion: every rule and every measure', () => {
    const spreads = ['quartile deviation', 'mean deviation', 'standard deviation', 'range'];
    probe('Q21.spread-after-conversion', ['fahrenheit', 'grace', 'raise', ...spreads], (q, where) => {
      const M = pick(/ is ([\d.]+)\. /, q.prompt.text);
      const { a, b, kind } = conversion(q.prompt.text);
      const spread = spreads.find((s) => q.prompt.text.startsWith(`The ${s} of`)) as string;
      expectOptions(q, where, b * M, [
        [/to the .* as well/, b * M + a],
        [/Left the measure unchanged/, M],
        [/square of the factor/, b * b * M],
        [/Added the constant and ignored/, M + a],
      ]);
      return [kind, spread];
    });
  });

  it('cv-after-change: every rule', () => {
    probe('Q21.cv-after-change', ['fahrenheit', 'grace', 'raise'], (q, where) => {
      const m = pick(/the mean is ([\d.,]+)/, q.prompt.text);
      const s = pick(/standard deviation is ([\d.,]+)\./, q.prompt.text);
      const { a, b, kind } = conversion(q.prompt.text);
      const my = a + b * m;
      expectOptions(q, where, ((b * s) / my) * 100, [
        [/does not change/, (s / m) * 100],
        [/constant to the standard deviation/, ((b * s + a) / my) * 100],
        [/Changed the mean but not/, (s / my) * 100],
        [/Changed the standard deviation but not/, ((b * s) / m) * 100],
      ]);
      return kind;
    });
  });
});

// ---------------------------------------------------------------- c7: coefficient of variation

describe('Q21 probe: coefficient of variation', () => {
  it('cv-from-summary: the median sits below the mean and the MD below the SD', () => {
    probe('Q21.cv-from-summary', ['sales', 'marks', 'output', 'weights'], (q, where) => {
      expect(head(q)).toBe('Mean|Median|Mean deviation|Standard deviation');
      const [m, me, d, s] = cells(q) as [number, number, number, number];
      expect(me, where).toBeLessThan(m);
      expect(d, where).toBeLessThan(s);
      expectOptions(q, where, (s / m) * 100, [
        [/variance in place/, ((s * s) / m) * 100],
        [/Divided by the median/, (s / me) * 100],
        [/mean deviation in place/, (d / m) * 100],
        [/itself as the percentage/, s],
      ]);
      const t = q.prompt.text;
      return /sales/.test(t) ? 'sales' : /marks/.test(t) ? 'marks' : /output/.test(t) ? 'output' : 'weights';
    });
  });

  it('cv-raw-data', () => {
    probe('Q21.cv-raw-data', ['n5', 'n6', 'n7', 'n8'], (q, where) => {
      const xs = data(q);
      const m = avg(xs);
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, (popSd(xs) / m) * 100, [
        [/mean deviation about the median/, (md(xs, med(xs)) / m) * 100],
        [/mean deviation in place/, (md(xs, m) / m) * 100],
        [/n − 1/, (sampleSd(xs) / m) * 100],
        [/Divided by the median/, (popSd(xs) / med(xs)) * 100],
        [/half the range/, ((Math.max(...xs) - Math.min(...xs)) / 2 / m) * 100],
      ]);
      return `n${xs.length}`;
    });
  });

  it('cv-from-sums', () => {
    probe('Q21.cv-from-sums', ['outlets', 'students', 'workers'], (q, where) => {
      const [n, sx, sxx] = cells(q) as [number, number, number];
      const m = sx / n;
      const v = sxx / n - m * m;
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, (Math.sqrt(v) / m) * 100, [
        [/Did not subtract/, (Math.sqrt(sxx / n) / m) * 100],
        [/variance in place/, (v / m) * 100],
        [/n − 1/, (Math.sqrt((sxx - n * m * m) / (n - 1)) / m) * 100],
        [/each term separately/, ((Math.sqrt(sxx / n) - m) / m) * 100],
      ]);
      return (/(outlets|students|workers)/.exec(q.prompt.text)?.[1] ?? '') as string;
    });
  });

  it('cv-compare-consistency: judged by CV, and the wording alone never gives it away', () => {
    probe('Q21.cv-compare-consistency', ['more', 'less', 'neither', 'direction'], (q, where) => {
      const people = rows(q).map((r) => ({ name: r[0] as string, m: num(r[1]), s: num(r[2]) }));
      const [lowCv, highCv] = [...people].sort((p, r) => p.s / p.m - r.s / r.m) as [(typeof people)[0], (typeof people)[0]];
      // The lower-SD person always has the higher CV, so comparing SDs is always a trap.
      expect(highCv.s, where).toBeLessThan(lowCv.s);
      const more = /more consistent/.test(q.prompt.text);
      const neither = 'Neither: with different means the two cannot be compared';
      expectOptions(
        q,
        where,
        more ? `${lowCv.name}, whose coefficient of variation is lower` : `${highCv.name}, whose coefficient of variation is higher`,
        more
          ? [
              [/Compared the standard deviations/, `${highCv.name}, whose standard deviation is lower`],
              [/upside down/, `${highCv.name}, whose coefficient of variation is lower`],
              [/higher coefficient of variation as more consistent/, `${highCv.name}, whose coefficient of variation is higher`],
              [/rule out a comparison/, neither],
            ]
          : [
              [/Compared the standard deviations/, `${lowCv.name}, whose standard deviation is higher`],
              [/upside down/, `${lowCv.name}, whose coefficient of variation is higher`],
              [/lower coefficient of variation as more variable/, `${lowCv.name}, whose coefficient of variation is lower`],
              [/rule out a comparison/, neither],
            ],
      );
      // Two options pair the coefficient of variation with the answer's direction word.
      const word = more ? 'lower' : 'higher';
      expect(q.options.filter((o) => o.text.endsWith(`coefficient of variation is ${word}`)).length, where).toBe(2);
      return [more ? 'more' : 'less', q.options.some((o) => o.text === neither) ? 'neither' : 'direction'];
    });
  });
});

// ---------------------------------------------------------------- c8: relations and properties

describe('Q21 probe: relations and properties', () => {
  it('sd-first-n-natural', () => {
    probe('Q21.sd-first-n-natural', ['roll', 'tokens', 'natural', 'seats'], (q, where) => {
      const n = Math.max(...[...q.prompt.text.matchAll(/\d+/g)].map((m) => Number(m[0])));
      const xs = Array.from({ length: n }, (_, i) => i + 1);
      expect(conv(q)).toMatch(POP);
      expectOptions(q, where, popSd(xs), [
        [/that is the variance/, popVar(xs)],
        [/Did not subtract/, Math.sqrt(avg(xs.map((x) => x * x)))],
        [/n − 1/, sampleSd(xs)],
        [/before dividing by 12/, Math.sqrt(n * n - 1) / 12],
        [/half the range/, (n - 1) / 2],
      ]);
      const t = q.prompt.text;
      return /roll/.test(t) ? 'roll' : /Tokens/.test(t) ? 'tokens' : /natural/.test(t) ? 'natural' : 'seats';
    });
  });

  it('relation-sd-md-qd: every given and asked pair', () => {
    const C: Record<string, number> = { 'standard deviation': 4, 'mean deviation': 5, 'quartile deviation': 6 };
    const pairs = Object.keys(C).flatMap((g) => Object.keys(C).filter((a) => a !== g).map((a) => `${g}>${a}`));
    probe('Q21.relation-sd-md-qd', pairs, (q, where) => {
      const m = /the (standard deviation|mean deviation|quartile deviation) is (\d+)\. Find the (standard deviation|mean deviation|quartile deviation)\./.exec(q.prompt.text);
      const [given, G, asked] = [m?.[1] as string, Number(m?.[2]), m?.[3] as string];
      const third = Object.keys(C).find((x) => x !== given && x !== asked) as string;
      const [cg, ca, c3] = [C[given] as number, C[asked] as number, C[third] as number];
      expect(conv(q)).toMatch(/approximate relation 4 × SD = 5 × MD = 6 × QD/);
      expectOptions(q, where, (G * cg) / ca, [
        [/upside down/, (G * ca) / cg],
        [/as equal/, G],
        [new RegExp(`multiplier of the ${third} for the ${given}`), (G * c3) / ca],
        [new RegExp(`multiplier of the ${third} for the ${asked}`), (G * cg) / c3],
      ]);
      return `${given}>${asked}`;
    });
  });

  it('dispersion-properties: every fact, with the textbook answer', () => {
    const FACTS: [string, string][] = [
      ['depends only on the largest and smallest observations', 'Range'],
      ['least affected by a few extreme observations', 'Quartile deviation'],
      ['mean deviation of a set of observations is the least', 'median'],
      ['sum of the squares of the deviations', 'mean'],
      ['relative measure of dispersion', 'Coefficient of variation'],
      ['square of the standard deviation is called', 'variance'],
      ['What is their standard deviation?', '0'],
      ['open-end classes', 'Quartile deviation'],
      ['square of the unit of the observations', 'Variance'],
      ['how does the standard deviation (SD) compare', 'SD is never less than MD'],
      ['removes the signs of the deviations', 'Mean deviation'],
    ];
    probe('Q21.dispersion-properties', FACTS.map(([m]) => m), (q, where) => {
      const fact = FACTS.filter(([m]) => q.prompt.text.includes(m));
      expect(fact.length, where).toBe(1);
      const [marker, correct] = fact[0] as [string, string];
      const textOf = (id: string) => q.options.find((o) => o.id === id)?.text ?? '';
      expect(textOf(q.answer), where).toBe(correct);
      expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
      expect(q.errors.filter((e) => e.key === true).length, where).toBe(1);
      for (const e of q.errors) {
        // "Picked the X." names the option it sits on.
        const picked = /^Picked the (.+)\.$/.exec(e.mistake)?.[1];
        if (picked) expect(textOf(e.value).toLowerCase(), `${where}: ${e.mistake}`).toBe(picked.toLowerCase());
      }
      if (marker === 'What is their standard deviation?') {
        const v = pick(/equal to (\d+)/, q.prompt.text);
        const want: Record<string, string> = { 'Gave the common value.': String(v), 'Took the square root of the common value.': String(Math.sqrt(v)), 'Gave the number of observations.': '12' };
        for (const e of q.errors) expect(textOf(e.value), where).toBe(want[e.mistake]);
      }
      if (marker === 'how does the standard deviation (SD) compare') {
        // 1.25 × MD is offered only as a wrong option, never as an exact rule.
        expect(textOf(q.answer)).not.toMatch(/1\.25/);
      }
      return marker;
    });
  });
});

describe('Q21 probe: coverage', () => {
  it('every template was probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
