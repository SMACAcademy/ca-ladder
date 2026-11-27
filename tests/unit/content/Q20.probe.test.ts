/**
 * Examiner probe for Q20. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions) with plain arithmetic written here, for seeds 1000 to 1300 of every
 * template, and the key slip is recomputed from its own named mistake. Each test also records which
 * branch every seed took (what is asked, which rule or context, odd or even counts, whole or
 * fractional positions) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q20';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

/** Every template the probe has built, so the last test can check none was left out. */
const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

/** First number in a string: '₹ 3,050.76', '12.00%', '45.25 marks'. */
function num(s: string | undefined): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
/** Every number in a string, grouping commas removed. */
const nums = (s: string): number[] => [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
/** The figures of a list such as ': 41, 71, 69, 60 and 33. What' between `open` and `close`. */
function listBetween(text: string, close: string): number[] {
  const at = text.indexOf(': ');
  const end = text.indexOf(close, at);
  return nums(text.slice(at + 2, end));
}
const rows = (q: McqQuestion, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
const head = (q: McqQuestion, t = 0): string[] => q.prompt.tables?.[t]?.head ?? [];
const textOf = (q: McqQuestion, id: string | undefined) => q.options.find((o) => o.id === id)?.text ?? '';
const answerText = (q: McqQuestion) => textOf(q, q.answer);
const keyError = (q: McqQuestion) => q.errors.find((e) => e.key === true);
const said = (q: McqQuestion) => [q.prompt.text, ...q.conventions].join(' ');
const total = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const ordered = (xs: number[]) => [...xs].sort((a, b) => a - b);

/** Classes of a printed grouped table: limits and frequencies (NaN for a missing f₁ or f₂). */
function classes(q: McqQuestion): { lo: number; hi: number; f: number }[] {
  return rows(q).map(([label = '', f = '']) => {
    const [lo = NaN, hi = NaN] = label.split('–').map((x) => Number(x.replace(/,/g, '')));
    return { lo, hi, f: /^\d+$/.test(f) ? Number(f) : NaN };
  });
}

/** The value at cumulative position `pos` of a grouped table, by the class formula: first class whose cf reaches pos. */
function interpolate(cs: { lo: number; hi: number; f: number }[], pos: number): { value: number; at: number; F: number } {
  let F = 0;
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i] as { lo: number; hi: number; f: number };
    if (F + c.f >= pos) return { value: c.lo + ((pos - F) / c.f) * (c.hi - c.lo), at: i, F };
    F += c.f;
  }
  throw new Error(`position ${pos} beyond the table`);
}

/** Value at a 1-based position of a list, interpolating between neighbours for a fraction. */
function at(xs: number[], pos: number): number {
  const w = Math.floor(pos);
  const below = xs[w - 1] as number;
  return pos === w ? below : below + (pos - w) * ((xs[w] as number) - below);
}

/** `x` rounded half up to `dp` places, as an option shows it. */
const shown = (x: number, dp: number) => Math.round(x * 10 ** dp + 1e-7) / 10 ** dp;
const decimals = (text: string) => (/\d[\d,]*(?:\.(\d+))?/.exec(text)?.[1] ?? '').length;

/**
 * The option `text` is `expected` rounded to `dp` places; when the figure had to be rounded, the
 * question states the rounding.
 */
function expectFigure(q: McqQuestion, text: string, expected: number, dp: number, where: string): void {
  expect(decimals(text), `${where}: decimals of ${text}`).toBe(dp);
  expect(Math.abs(num(text) - shown(expected, dp)), `${where}: shows ${text}, expected ${expected}`).toBeLessThan(1e-6);
  if (Math.abs(num(text) - expected) > 1e-6 * Math.max(1, expected)) {
    expect(q.conventions.join(' '), `${where}: ${text} is rounded without a stated rounding`).toMatch(/nearest whole|decimal place/);
  }
}
const expectAnswer = (q: McqQuestion, expected: number, dp: number, where: string) => expectFigure(q, answerText(q), expected, dp, `${where} answer`);
/** The key slip is the named one and shows the exact result of that slip. */
function expectKey(q: McqQuestion, mistake: RegExp, expected: number, dp: number, where: string): void {
  const k = keyError(q);
  expect(k?.mistake, `${where}: key mistake`).toMatch(mistake);
  expectFigure(q, textOf(q, k?.value as string), expected, dp, `${where} key`);
}
/** When the slip named by `mistake` is shown, its option is the exact result of the slip. */
function expectSlip(q: McqQuestion, mistake: RegExp, expected: number, dp: number, where: string): boolean {
  const e = q.errors.find((x) => mistake.test(x.mistake));
  if (!e) return false;
  expectFigure(q, textOf(q, e.value as string), expected, dp, `${where} slip ${e.mistake}`);
  return true;
}

/** Every option list: four distinct options, one key slip on a wrong option, a named slip on every wrong option, clean text. */
function expectWellFormed(q: McqQuestion, where: string): void {
  expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
  const keys = q.errors.filter((e) => e.key === true);
  expect(keys.length, where).toBe(1);
  expect(keys[0]?.value, where).not.toBe(q.answer);
  expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort());
  for (const s of visibleStrings(q)) {
    expect(s, where).not.toMatch(/study material|\bthe book\b|\bpage \d|\bchapter\b|\bICAI\b/i);
    expect(s, where).not.toMatch(/\b(he|she|his|her|him|hers|himself|herself)\b/i);
    // Floating-point noise such as 32.00000000000003, and whole numbers of four or more digits without grouping.
    expect(s, where).not.toMatch(/\d\.\d{7,}/);
    expect(s, `${where}: ungrouped figure in "${s}"`).not.toMatch(/(?<![\d,.])\d{4,}(?![\d,])/);
    // A sentence or cell does not open with a lower-case word (a single-letter symbol such as l, u or y is fine).
    expect(s, `${where}: lower-case opening in "${s}"`).not.toMatch(/^[a-z]{2,}\b/);
  }
}

/**
 * Run `check` over the probe seeds; `check` returns the branch the seed took. Fails when a seed
 * breaks a rule or when one of `branches` never appears.
 */
function probe(id: string, branches: string[], check: (q: McqQuestion, where: string) => string): void {
  const seen = new Map<string, number>();
  for (const seed of SEEDS) {
    const q = build(id, seed);
    const where = `${id} seed ${seed}`;
    expectWellFormed(q, where);
    const branch = check(q, where);
    seen.set(branch, (seen.get(branch) ?? 0) + 1);
  }
  for (const b of branches) expect(seen.get(b) ?? 0, `${id}: branch "${b}" never appeared (${[...seen.keys()].join(', ')})`).toBeGreaterThan(0);
  for (const b of seen.keys()) expect(branches, `${id}: unexpected branch "${b}"`).toContain(b);
}

const middle = (s: number[]) => (s.length % 2 === 1 ? (s[(s.length - 1) / 2] as number) : ((s[s.length / 2 - 1] as number) + (s[s.length / 2] as number)) / 2);

// ---------------------------------------------------------------- c1 to c4: arithmetic and weighted means

describe('Q20 probe: arithmetic and weighted means', () => {
  it('am-raw: Σx ÷ n; key is the median of the list', () => {
    probe('Q20.am-raw', ['odd', 'even'], (q, where) => {
      const xs = listBetween(q.prompt.text, '. What');
      expect(xs.length, where).toBeGreaterThanOrEqual(5);
      expect(said(q), where).toMatch(/two decimal places/);
      expectAnswer(q, total(xs) / xs.length, 2, where);
      expectKey(q, /middle figure/, middle(ordered(xs)), 2, where);
      return xs.length % 2 === 1 ? 'odd' : 'even';
    });
  });

  it('am-discrete: Σfx ÷ N; key divides by the number of values', () => {
    probe('Q20.am-discrete', ['unique mode', 'shared top frequency'], (q, where) => {
      const x = rows(q).map((r) => num(r[0]));
      const f = rows(q).map((r) => num(r[1]));
      const sfx = total(x.map((v, i) => v * (f[i] as number)));
      expectAnswer(q, sfx / total(f), 2, where);
      expectKey(q, /number of different values/, sfx / x.length, 2, where);
      const top = Math.max(...f);
      return f.filter((v) => v === top).length === 1 ? 'unique mode' : 'shared top frequency';
    });
  });

  it('am-grouped: Σfm ÷ N with mid-values; key uses the lower limits', () => {
    probe('Q20.am-grouped', ['rupees', 'other units'], (q, where) => {
      const cs = classes(q);
      const N = total(cs.map((c) => c.f));
      expect(said(q), where).toMatch(/mid-value/);
      expectAnswer(q, total(cs.map((c) => c.f * ((c.lo + c.hi) / 2))) / N, 2, where);
      expectKey(q, /lower class limits/, total(cs.map((c) => c.f * c.lo)) / N, 2, where);
      expectSlip(q, /upper class limits/, total(cs.map((c) => c.f * c.hi)) / N, 2, where);
      return /₹/.test(head(q)[0] ?? '') ? 'rupees' : 'other units';
    });
  });

  it('origin-scale-mean: the measure follows the rule applied to every observation', () => {
    const branches = ['linear', 'coded', 'words'].flatMap((k) => ['mean', 'median', 'mode'].map((m) => `${k}/${m}`));
    probe('Q20.origin-scale-mean', branches, (q, where) => {
      const t = q.prompt.text;
      const measure = /What is the (mean|median|mode) of the new values/.exec(t)?.[1] ?? '';
      const M = Number(/ is (\d+(?:\.\d+)?)\./.exec(t)?.[1]);
      const linear = /y = (\d+) \+ (\d+)x/.exec(t);
      const coded = /y = \(x − (\d+)\) ÷ (\d+)/.exec(t);
      const words = /increased by (\d+) and the result is multiplied by (\d+)/.exec(t);
      expect(q.conventions, where).toContain('The same rule is applied to every observation.');
      if (linear) {
        const [a, b] = [Number(linear[1]), Number(linear[2])];
        expectAnswer(q, a + b * M, 2, where);
        expectKey(q, /left out the added constant/, b * M, 2, where);
        return `linear/${measure}`;
      }
      if (coded) {
        const [a, h] = [Number(coded[1]), Number(coded[2])];
        expectAnswer(q, (M - a) / h, 2, where);
        expectKey(q, /did not subtract the origin/, M / h, 2, where);
        return `coded/${measure}`;
      }
      expect(words, where).not.toBeNull();
      const [a, b] = [Number(words?.[1]), Number(words?.[2])];
      expectAnswer(q, (M + a) * b, 2, where);
      expectKey(q, /Multiplied first/, M * b + a, 2, where);
      return `words/${measure}`;
    });
  });

  it('am-step-deviation: A + (Σfu ÷ N) × c equals the direct mean; key leaves out × c', () => {
    probe('Q20.am-step-deviation', ['below A', 'above A'], (q, where) => {
      const t = q.prompt.text;
      const A = num(/A = ([\d,.]+)/.exec(t)?.[1]);
      const c = Number(/\) ÷ (\d+), where/.exec(t)?.[1]);
      const cs = classes(q);
      const N = total(cs.map((x) => x.f));
      // A is a printed mid-value and c the class width.
      expect(cs.some((x) => (x.lo + x.hi) / 2 === A), where).toBe(true);
      expect(cs.every((x) => x.hi - x.lo === c), where).toBe(true);
      const sfu = total(cs.map((x) => (((x.lo + x.hi) / 2 - A) / c) * x.f));
      const direct = total(cs.map((x) => x.f * ((x.lo + x.hi) / 2))) / N;
      expect(A + (sfu / N) * c, where).toBeCloseTo(direct, 9);
      expectAnswer(q, direct, 2, where);
      expectKey(q, /Did not multiply/, A + sfu / N, 2, where);
      expectSlip(q, /Subtracted the correction/, A - (sfu / N) * c, 2, where);
      return sfu < 0 ? 'below A' : 'above A';
    });
  });

  it('origin-scale-relation: y = (c − ax) ÷ b for the measure; key adds ax', () => {
    const branches = ['mean', 'median', 'mode'].flatMap((m) => [`${m}/related by`, `${m}/for every`]);
    probe('Q20.origin-scale-relation', branches, (q, where) => {
      const t = q.prompt.text;
      const m = /(\d)x \+ (\d)y = ([\d,.]+)/.exec(t);
      const measure = /the (mean|median|mode) of x is/i.exec(t)?.[1] ?? '';
      const M = Number(/of x is (\d+)/.exec(t)?.[1]);
      const [a, b, c] = [Number(m?.[1]), Number(m?.[2]), num(m?.[3])];
      expectAnswer(q, (c - a * M) / b, 2, where);
      expectKey(q, /Added \dx instead of subtracting/, (c + a * M) / b, 2, where);
      expectSlip(q, /Swapped the coefficients/, (c - b * M) / a, 2, where);
      return `${measure}/${/^Two variables/.test(t) ? 'related by' : 'for every'}`;
    });
  });

  it('combined-mean-two: (n₁x̄₁ + n₂x̄₂) ÷ (n₁ + n₂); key is the simple average', () => {
    const heads = ['Mean mark', 'Mean daily wage (₹)', 'Mean weight (kg)', 'Mean monthly mess bill (₹)', 'Mean daily distance (km)'];
    probe('Q20.combined-mean-two', heads, (q, where) => {
      const [r1 = [], r2 = []] = rows(q);
      const [n1, x1, n2, x2] = [num(r1[1]), num(r1[2]), num(r2[1]), num(r2[2])];
      expect(n1, where).not.toBe(n2);
      expectAnswer(q, (n1 * x1 + n2 * x2) / (n1 + n2), 2, where);
      expectKey(q, /simple average/, (x1 + x2) / 2, 2, where);
      expectSlip(q, /other group/, (n2 * x1 + n1 * x2) / (n1 + n2), 2, where);
      return head(q)[2] ?? '';
    });
  });

  it('missing-value: n × mean less the known figures; key multiplies the mean by n − 1', () => {
    probe('Q20.missing-value', ['has', 'have'], (q, where) => {
      const t = q.prompt.text;
      const m = Number(/arithmetic mean of (\d+)/.exec(t)?.[1]);
      const shownFigures = nums(/the other \d+ are ([\d, and]+)\. Find/.exec(t)?.[1] ?? '');
      const n = shownFigures.length + 1;
      expect(Number(/the other (\d+) are/.exec(t)?.[1]), where).toBe(n - 1);
      const lost = n * m - total(shownFigures);
      expectAnswer(q, lost, 0, where);
      // The lost figure is believable: inside the range of a figure of this kind.
      expect(lost, where).toBeGreaterThan(0);
      expectKey(q, /Multiplied the mean by the \d+ figures shown/, (n - 1) * m - total(shownFigures), 0, where);
      return / has an arithmetic mean/.test(t) ? 'has' : 'have';
    });
  });

  it('corrected-mean: rebuild, correct and divide; key corrects the wrong way', () => {
    const flip = (v: number) => (v % 10) * 10 + Math.floor(v / 10);
    probe('Q20.corrected-mean', ['removal', 'misread/flip', 'misread/shift'], (q, where) => {
      const t = q.prompt.text;
      const copied = [...t.matchAll(/(\d+) (?:had been copied )?as (\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
      if (copied.length === 2) {
        const [n, m] = [Number(/mean of (\d+) observations/.exec(t)?.[1]), Number(/to be (\d+)\./.exec(t)?.[1])];
        const delta = total(copied.map(([right, wrong]) => right - wrong));
        expectAnswer(q, m + delta / n, 2, where);
        expectKey(q, /wrong way round/, m - delta / n, 2, where);
        const [first, second] = copied as [[number, number], [number, number]];
        expect(first[1], where).toBe(flip(first[0]));
        expectSlip(q, /only the first/, m + (first[0] - first[1]) / n, 2, where);
        return second[1] === flip(second[0]) ? 'misread/flip' : 'misread/shift';
      }
      const m = /mean of (\d+) observations recorded by \w+ is (\d+)\. One observation, (\d+),/.exec(t);
      const [n, mean, x] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      expectAnswer(q, (n * mean - x) / (n - 1), 2, where);
      expectKey(q, /Divided by \d+ after removing/, (n * mean - x) / n, 2, where);
      return 'removal';
    });
  });

  it('combined-find-other: (N × M − n₁x̄₁) ÷ n₂; key treats M as a simple average', () => {
    const groups = ['Section A', 'The morning shift', 'The first batch', 'The girls’ hostel', 'The Pune depot'];
    probe('Q20.combined-find-other', groups, (q, where) => {
      const t = q.prompt.text;
      const [n1, x1, n2, M] = nums(t) as [number, number, number, number];
      expectAnswer(q, ((n1 + n2) * M - n1 * x1) / n2, 2, where);
      expectKey(q, /simple average/, 2 * M - x1, 2, where);
      return groups.find((g) => t.startsWith(g)) ?? t.slice(0, 20);
    });
  });

  it('corrected-combined-mean: correct Section A, then combine; key combines uncorrected', () => {
    probe('Q20.corrected-combined-mean', ['one'], (q, where) => {
      const [n1, x1, n2, x2, right, wrong] = nums(q.prompt.text) as [number, number, number, number, number, number];
      expect(Number(/all (\d+) students/.exec(q.prompt.text)?.[1]), where).toBe(n1 + n2);
      expectAnswer(q, (n1 * x1 + right - wrong + n2 * x2) / (n1 + n2), 2, where);
      expectKey(q, /without correcting/, (n1 * x1 + n2 * x2) / (n1 + n2), 2, where);
      return 'one';
    });
  });

  it('missing-two-frequencies: f₁ + f₂ from N and Σfm from the mean; key swaps them; no slip above f₁ + f₂', () => {
    probe('Q20.missing-two-frequencies', ['f₁', 'f₂'], (q, where) => {
      const t = q.prompt.text;
      const N = Number(/total frequency is (\d+)/.exec(t)?.[1]);
      const m = num(/arithmetic mean is ([\d,.]+)\./.exec(t)?.[1]);
      const cs = classes(q);
      const gaps = cs.map((c, i) => (Number.isNaN(c.f) ? i : -1)).filter((i) => i >= 0) as [number, number];
      expect(gaps.length, where).toBe(2);
      const known = cs.filter((c) => !Number.isNaN(c.f));
      const S = N - total(known.map((c) => c.f));
      const T = m * N - total(known.map((c) => c.f * ((c.lo + c.hi) / 2)));
      const [mi, mj] = gaps.map((g) => ((cs[g]?.lo as number) + (cs[g]?.hi as number)) / 2) as [number, number];
      // mi f₁ + mj (S − f₁) = T.
      const f1 = (mj * S - T) / (mj - mi);
      const f2 = S - f1;
      expect(Number.isInteger(Math.round(f1 * 1e9) / 1e9) && f1 > 0 && f2 > 0, where).toBe(true);
      const askFirst = /Find f₁/.test(t);
      expectAnswer(q, askFirst ? f1 : f2, 0, where);
      expectKey(q, /swapped the two unknowns/, askFirst ? f2 : f1, 0, where);
      for (const o of q.options) expect(num(o.text), `${where}: ${o.text} above f₁ + f₂ = ${S}`).toBeLessThanOrEqual(S);
      return askFirst ? 'f₁' : 'f₂';
    });
  });

  it('weighted-mean: Σwx ÷ Σw; key ignores the weights', () => {
    probe('Q20.weighted-mean', ['Paper', 'Vegetable', 'Part'], (q, where) => {
      const x = rows(q).map((r) => num(r[1]));
      const w = rows(q).map((r) => num(r[2]));
      expectAnswer(q, total(x.map((v, i) => v * (w[i] as number))) / total(w), 2, where);
      expectKey(q, /ignoring the weights/, total(x) / x.length, 2, where);
      const heaviest = w.indexOf(Math.max(...w));
      expectSlip(q, /bought in the largest quantity/, x[heaviest] as number, 2, where);
      return head(q)[0] ?? '';
    });
  });

  it('weighted-pass-percent: passes ÷ candidates; key is the simple average', () => {
    probe('Q20.weighted-pass-percent', ['3 colleges', '4 colleges'], (q, where) => {
      const n = rows(q).map((r) => num(r[1]));
      const p = rows(q).map((r) => num(r[2]));
      expectAnswer(q, (total(n.map((v, i) => (v * (p[i] as number)) / 100)) * 100) / total(n), 2, where);
      expectKey(q, /simple average/, total(p) / p.length, 2, where);
      expectSlip(q, /middle percentage/, middle(ordered(p)), 2, where);
      return `${n.length} colleges`;
    });
  });

  it('weighted-mix-quantity: w₁(m − p₁) = w₂(p₂ − m); key turns the ratio over', () => {
    probe('Q20.weighted-mix-quantity', ['tea', 'rice', 'groundnut oil', 'coffee powder'], (q, where) => {
      const t = q.prompt.text;
      const [w1, p1, p2, m] = nums(t) as [number, number, number, number];
      expectAnswer(q, (w1 * (m - p1)) / (p2 - m), 0, where);
      expectKey(q, /upside down/, (w1 * (p2 - m)) / (m - p1), 0, where);
      expectSlip(q, /gap between the two prices/, (w1 * (m - p1)) / (p2 - p1), 0, where);
      return /of a second grade of ([a-z ]+) costing/.exec(t)?.[1] ?? '';
    });
  });
});

// ---------------------------------------------------------------- c5 and c6: median, partition values and mode

describe('Q20 probe: median, partition values and mode', () => {
  it('median-raw: the ((n + 1)/2)-th ordered figure; key skips the ordering', () => {
    probe('Q20.median-raw', ['odd', 'even'], (q, where) => {
      const xs = listBetween(q.prompt.text, '. Find');
      const odd = xs.length % 2 === 1;
      expectAnswer(q, middle(ordered(xs)), odd ? 0 : 1, where);
      expectKey(q, /without first arranging/, middle(xs), odd ? 0 : 1, where);
      return odd ? 'odd' : 'even';
    });
  });

  it('median-discrete: the value where the cumulative frequency reaches (N + 1)/2, N odd', () => {
    probe('Q20.median-discrete', ['unique mode', 'shared top frequency'], (q, where) => {
      const x = rows(q).map((r) => num(r[0]));
      const f = rows(q).map((r) => num(r[1]));
      const N = total(f);
      expect(N % 2, where).toBe(1);
      let run = 0;
      const value = x.find((_, i) => (run += f[i] as number) >= (N + 1) / 2);
      expect(num(answerText(q)), where).toBe(value);
      expect(num(textOf(q, keyError(q)?.value as string)), `${where} key is the position`).toBe((N + 1) / 2);
      const top = Math.max(...f);
      return f.filter((v) => v === top).length === 1 ? 'unique mode' : 'shared top frequency';
    });
  });

  it('median-grouped: l + ((N/2 − F) ÷ f) × c; the (N + 1)/2 slip is read from its own class', () => {
    probe('Q20.median-grouped', ['inside a class', 'N/2 on a class limit'], (q, where) => {
      const cs = classes(q);
      const N = total(cs.map((c) => c.f));
      const { value, at: i } = interpolate(cs, N / 2);
      expectAnswer(q, value, 2, where);
      const c = (cs[i]?.hi as number) - (cs[i]?.lo as number);
      expectKey(q, /up to and including the median class/, value - c, 2, where);
      expectSlip(q, /\(N \+ 1\)\/2/, interpolate(cs, (N + 1) / 2).value, 2, where);
      let run = 0;
      return cs.some((x) => (run += x.f) === N / 2) ? 'N/2 on a class limit' : 'inside a class';
    });
  });

  it('quartile-raw: the (k(n + 1)/4)-th ordered figure, interpolated; key counts the unordered list', () => {
    probe('Q20.quartile-raw', ['Q₁/whole', 'Q₁/fraction', 'Q₃/whole', 'Q₃/fraction'], (q, where) => {
      const t = q.prompt.text;
      const xs = listBetween(t, '. Find');
      const k = /third/.test(t) ? 3 : 1;
      const n = xs.length;
      const pos = (k * (n + 1)) / 4;
      expect(said(q), where).toMatch(/k\(n \+ 1\)\/4/);
      expectAnswer(q, at(ordered(xs), pos), 2, where);
      expectKey(q, /without first arranging/, at(xs, pos), 2, where);
      expectSlip(q, /n\/4 for the position/, at(ordered(xs), Math.max(1, (k * n) / 4)), 2, where);
      return `Q${k === 1 ? '₁' : '₃'}/${Number.isInteger(pos) ? 'whole' : 'fraction'}`;
    });
  });

  it('quartile-grouped: located from kN/4 and interpolated; key includes the quartile class in F', () => {
    probe('Q20.quartile-grouped', ['Q₁', 'Q₃'], (q, where) => {
      const cs = classes(q);
      const N = total(cs.map((c) => c.f));
      const k = /third/.test(q.prompt.text) ? 3 : 1;
      const { value, at: i } = interpolate(cs, (k * N) / 4);
      expectAnswer(q, value, 2, where);
      expectKey(q, /up to and including the quartile class/, value - ((cs[i]?.hi as number) - (cs[i]?.lo as number)), 2, where);
      expectSlip(q, /median instead/, interpolate(cs, N / 2).value, 2, where);
      return k === 1 ? 'Q₁' : 'Q₃';
    });
  });

  it('percentile-grouped: deciles at kN/10, percentiles at kN/100; key includes the class in F', () => {
    probe('Q20.percentile-grouped', ['decile', 'percentile'], (q, where) => {
      const t = q.prompt.text;
      const cs = classes(q);
      const N = total(cs.map((c) => c.f));
      const ord = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
      const d = /(\w+) decile/.exec(t);
      const pos = d ? ((ord.indexOf(d[1] ?? '') + 1) * N) / 10 : (Number(/(\d+)th percentile/.exec(t)?.[1]) * N) / 100;
      const { value, at: i } = interpolate(cs, pos);
      expectAnswer(q, value, 2, where);
      expectKey(q, /up to and including the class/, value - ((cs[i]?.hi as number) - (cs[i]?.lo as number)), 2, where);
      if (d) expectSlip(q, /as if it were a percentile/, interpolate(cs, ((ord.indexOf(d[1] ?? '') + 1) * N) / 100).value, 2, where);
      return d ? 'decile' : 'percentile';
    });
  });

  it('median-missing-frequencies: F from the median, f₁ from F, f₂ from the total; every option possible', () => {
    probe('Q20.median-missing-frequencies', ['f₁', 'f₂'], (q, where) => {
      const t = q.prompt.text;
      const N = Number(/total frequency is (\d+)/.exec(t)?.[1]);
      const median = num(/median is ([\d,.]+)\./.exec(t)?.[1]);
      const cs = classes(q);
      // The median lies strictly inside one class, which is the median class.
      const mc = cs.findIndex((c) => c.lo < median && median < c.hi);
      expect(mc, `${where}: median ${median} inside a class`).toBeGreaterThan(0);
      const cls = cs[mc] as { lo: number; hi: number; f: number };
      const F = N / 2 - ((median - cls.lo) * cls.f) / (cls.hi - cls.lo);
      const gaps = cs.map((c, i) => (Number.isNaN(c.f) ? i : -1)).filter((i) => i >= 0) as [number, number];
      expect(gaps[0] < mc && gaps[1] > mc, where).toBe(true);
      const knownBefore = total(cs.slice(0, mc).filter((c) => !Number.isNaN(c.f)).map((c) => c.f));
      const f1 = F - knownBefore;
      const S = N - total(cs.filter((c) => !Number.isNaN(c.f)).map((c) => c.f));
      const f2 = S - f1;
      expect(f1 > 0 && f2 > 0, where).toBe(true);
      const askFirst = /Find f₁/.test(t);
      expectAnswer(q, askFirst ? f1 : f2, 0, where);
      expectKey(q, /other missing frequency/, askFirst ? f2 : f1, 0, where);
      // The working shows a whole F, and no option is a frequency the total already rules out.
      expect(q.working.map((w) => w.text).join(' '), where).toContain(`so F = ${Math.round(F)}`);
      for (const o of q.options) {
        expect(num(o.text), where).toBeGreaterThan(0);
        expect(num(o.text), `${where}: ${o.text} above f₁ + f₂ = ${S}`).toBeLessThanOrEqual(S);
      }
      expectSlip(q, /Stopped at f₁ \+ f₂/, S, 0, where);
      expectSlip(q, /Stopped at F,/, F, 0, where);
      expectSlip(q, /Split the missing total/, S / 2, 0, where);
      return askFirst ? 'f₁' : 'f₂';
    });
  });

  it('mode-discrete: the value with the highest frequency; key gives the frequency', () => {
    probe('Q20.mode-discrete', ['one'], (q, where) => {
      const x = rows(q).map((r) => num(r[0]));
      const f = rows(q).map((r) => num(r[1]));
      const top = Math.max(...f);
      expect(f.filter((v) => v === top).length, where).toBe(1);
      expect(num(answerText(q)), where).toBe(x[f.indexOf(top)]);
      expect(num(textOf(q, keyError(q)?.value as string)), where).toBe(top);
      return 'one';
    });
  });

  it('mode-grouped: l + Δ₁ ÷ (Δ₁ + Δ₂) × c; key swaps f₀ and f₂', () => {
    probe('Q20.mode-grouped', ['one'], (q, where) => {
      const cs = classes(q);
      const f = cs.map((c) => c.f);
      const i = f.indexOf(Math.max(...f));
      expect(i > 0 && i < f.length - 1, where).toBe(true);
      const [f0, f1, f2] = [f[i - 1], f[i], f[i + 1]] as [number, number, number];
      const { lo, hi } = cs[i] as { lo: number; hi: number };
      expectAnswer(q, lo + ((f1 - f0) / (f1 - f0 + (f1 - f2))) * (hi - lo), 2, where);
      expectKey(q, /Swapped the frequencies/, lo + ((f1 - f2) / (f1 - f0 + (f1 - f2))) * (hi - lo), 2, where);
      return 'one';
    });
  });

  it('empirical-relation: mean − mode = 3(mean − median) for whichever is asked', () => {
    probe('Q20.empirical-relation', ['mode', 'median', 'mean'], (q, where) => {
      const t = q.prompt.text;
      const asked = /Find the (\w+)\./.exec(t)?.[1] ?? '';
      const read = (name: string) => Number(new RegExp(`the ${name} is (\\d+(?:\\.\\d+)?)`).exec(t)?.[1]);
      expect(said(q), where).toMatch(/moderately skewed/);
      if (asked === 'mode') {
        const [M, Me] = [read('mean'), read('median')];
        expectAnswer(q, 3 * Me - 2 * M, 1, where);
        expectKey(q, /Swapped the mean and the median/, 3 * M - 2 * Me, 1, where);
        expectSlip(q, /mode − mean on the left/, M + 3 * (M - Me), 1, where);
      } else if (asked === 'median') {
        const [M, Mo] = [read('mean'), read('mode')];
        expectAnswer(q, (Mo + 2 * M) / 3, 1, where);
        expectKey(q, /mode twice/, (M + 2 * Mo) / 3, 1, where);
      } else {
        const [Me, Mo] = [read('median'), read('mode')];
        expectAnswer(q, (3 * Me - Mo) / 2, 1, where);
        expectKey(q, /Swapped the median and the mode/, (3 * Mo - Me) / 2, 1, where);
      }
      return asked;
    });
  });

  it('empirical-with-transform: mode of x from the relation, then the rule; key stops at x', () => {
    probe('Q20.empirical-with-transform', ['y = a + bx', 'y = bx − a'], (q, where) => {
      const t = q.prompt.text;
      const M = Number(/mean is (\d+(?:\.\d+)?)/.exec(t)?.[1]);
      const Me = Number(/median is (\d+(?:\.\d+)?)/.exec(t)?.[1]);
      const plus = /y = (\d+) \+ (\d+)x/.exec(t);
      const less = /y = (\d+)x − (\d+)/.exec(t);
      const y = plus ? (x: number) => Number(plus[1]) + Number(plus[2]) * x : (x: number) => Number(less?.[1]) * x - Number(less?.[2]);
      const mode = 3 * Me - 2 * M;
      expectAnswer(q, y(mode), 1, where);
      expectKey(q, /did not convert it to y/, mode, 1, where);
      return plus ? 'y = a + bx' : 'y = bx − a';
    });
  });
});

// ---------------------------------------------------------------- c7: geometric and harmonic means

describe('Q20 probe: geometric and harmonic means', () => {
  const gmOf = (xs: number[]) => Math.exp(total(xs.map(Math.log)) / xs.length);
  const hmOf = (xs: number[]) => xs.length / total(xs.map((x) => 1 / x));

  it('gm-numbers: n-th root of the product; key is the AM; no price relatives', () => {
    const branches = ['2', '3'].flatMap((n) => ['find', 'what', 'observations'].map((v) => `${n}/${v}`));
    probe('Q20.gm-numbers', branches, (q, where) => {
      const t = q.prompt.text;
      expect(t, where).not.toMatch(/price relative/);
      const xs = nums(t);
      expectAnswer(q, gmOf(xs), 2, where);
      expectKey(q, /arithmetic mean/, total(xs) / xs.length, 2, where);
      expectSlip(q, /harmonic mean/, hmOf(xs), 2, where);
      return `${xs.length}/${/^Find/.test(t) ? 'find' : /^What/.test(t) ? 'what' : 'observations'}`;
    });
  });

  it('gm-four-numbers: fourth root of the product; key is the AM', () => {
    probe('Q20.gm-four-numbers', ['find', 'observations'], (q, where) => {
      const t = q.prompt.text;
      expect(t, where).not.toMatch(/price relative/);
      const xs = nums(t);
      expect(xs.length, where).toBe(4);
      expectAnswer(q, gmOf(xs), 2, where);
      expectKey(q, /arithmetic mean/, total(xs) / 4, 2, where);
      expectSlip(q, /cube root/, Math.cbrt(xs.reduce((p, x) => p * x, 1)), 2, where);
      return /^Find/.test(t) ? 'find' : 'observations';
    });
  });

  it('hm-average-speed: total distance ÷ total time over equal legs; key is the AM', () => {
    probe('Q20.hm-average-speed', ['average speed', 'return speed'], (q, where) => {
      const t = q.prompt.text;
      const D = Number(/, (\d+) km away/.exec(t)?.[1]);
      const v1 = Number(/ at (\d+) km\/h/.exec(t)?.[1]);
      expect(q.conventions, where).toContain('Average speed = total distance ÷ total time.');
      const target = /average speed for the whole journey is ([\d.]+) km\/h/.exec(t);
      if (target) {
        const H = Number(target[1]);
        // Solve 2D ÷ (D/v1 + D/v) = H for v.
        const v = D / ((2 * D) / H - D / v1);
        expectAnswer(q, v, 2, where);
        expectKey(q, /arithmetic mean/, 2 * H - v1, 2, where);
        return 'return speed';
      }
      const v2 = Number(/at (\d+) km\/h\. What/.exec(t)?.[1]);
      const time = D / v1 + D / v2;
      expectAnswer(q, (2 * D) / time, 2, where);
      expectKey(q, /arithmetic mean/, (v1 + v2) / 2, 2, where);
      // The working's total time, as printed, divides back to the answer at two decimals.
      const printed = num(/= ([\d.]+) hours/.exec(q.working[0]?.text ?? '')?.[1]);
      expect(shown((2 * D) / printed, 2), where).toBeCloseTo(num(answerText(q)), 9);
      return 'average speed';
    });
  });

  it('gm-growth-rate: GM of the growth factors less 1; key averages the rates', () => {
    probe('Q20.gm-growth-rate', ['2 years/a fall', '2 years/all rises', '3 years/a fall', '3 years/all rises'], (q, where) => {
      const t = q.prompt.text;
      const ps = [...t.matchAll(/(rose|fell) by (\d+)%/g)].map((m) => (m[1] === 'rose' ? 1 : -1) * Number(m[2]));
      expect(said(q), where).toMatch(/single rate which, applied every year, gives the same overall change/);
      const factor = ps.reduce((p, r) => p * (1 + r / 100), 1);
      expectAnswer(q, (factor ** (1 / ps.length) - 1) * 100, 2, where);
      expectKey(q, /arithmetic mean of the yearly rates/, total(ps) / ps.length, 2, where);
      expectSlip(q, /Divided the overall growth/, ((factor - 1) * 100) / ps.length, 2, where);
      return `${ps.length} years/${ps.some((p) => p < 0) ? 'a fall' : 'all rises'}`;
    });
  });

  it('average-price: equal sums give the HM, equal quantities the AM; key is the other one', () => {
    const items = ['mutual fund', 'tomatoes', 'sugar', 'shares'];
    const branches = items.flatMap((i) => [`${i}/equal sums`, `${i}/equal quantities`]);
    probe('Q20.average-price', branches, (q, where) => {
      const t = q.prompt.text;
      const item = items.find((i) => t.includes(i)) ?? '';
      const prices = rows(q).map((r) => num(r[1]));
      expect(q.conventions, where).toContain('Average price = total amount spent ÷ total quantity bought.');
      const sum = /₹ ([\d,]+)/.exec(t);
      if (sum) {
        const x = num(sum[1]);
        // Total spent ÷ units bought.
        expectAnswer(q, (3 * x) / total(prices.map((p) => x / p)), 2, where);
        expectKey(q, /arithmetic mean/, total(prices) / 3, 2, where);
        return `${item}/equal sums`;
      }
      const k = Number(/buys (\d+) /.exec(t)?.[1]);
      expectAnswer(q, total(prices.map((p) => k * p)) / (3 * k), 2, where);
      expectKey(q, /harmonic mean/, hmOf(prices), 2, where);
      return `${item}/equal quantities`;
    });
  });

  it('am-gm-hm-two-numbers: GM² = AM × HM; key squares the wrong mean', () => {
    probe('Q20.am-gm-hm-two-numbers', ['find HM', 'find AM'], (q, where) => {
      const t = q.prompt.text;
      const read = (name: string) => Number(new RegExp(`the ${name} mean is (\\d+(?:\\.\\d+)?)`).exec(t)?.[1]);
      const G = read('geometric');
      if (/Find their harmonic/.test(t)) {
        const A = read('arithmetic');
        // The two numbers are A ± √(A² − G²); their HM is 2ab ÷ (a + b).
        const s = Math.sqrt(A * A - G * G);
        expectAnswer(q, (2 * (A - s) * (A + s)) / (2 * A), 2, where);
        expectKey(q, /Swapped the AM and the GM/, (A * A) / G, 2, where);
        return 'find HM';
      }
      const H = read('harmonic');
      expectAnswer(q, (G * G) / H, 2, where);
      expectKey(q, /Swapped the HM and the GM/, (H * H) / G, 2, where);
      return 'find AM';
    });
  });

  it('average-speed-unequal: total distance ÷ total time; key is the simple HM', () => {
    probe('Q20.average-speed-unequal', ['2 legs', '3 legs'], (q, where) => {
      const legs = [...q.prompt.text.matchAll(/(\d+(?:\.\d+)?) km at (\d+) km\/h/g)].map((m) => ({ d: Number(m[1]), v: Number(m[2]) }));
      expectAnswer(q, total(legs.map((l) => l.d)) / total(legs.map((l) => l.d / l.v)), 2, where);
      expectKey(q, /simple harmonic mean/, hmOf(legs.map((l) => l.v)), 2, where);
      return `${legs.length} legs`;
    });
  });

  it('hm-frequency: N ÷ Σ(f ÷ x); key is the weighted AM', () => {
    probe('Q20.hm-frequency', ['one'], (q, where) => {
      const x = rows(q).map((r) => num(r[0]));
      const f = rows(q).map((r) => num(r[1]));
      const N = total(f);
      expectAnswer(q, N / total(x.map((v, i) => (f[i] as number) / v)), 2, where);
      expectKey(q, /arithmetic mean/, total(x.map((v, i) => v * (f[i] as number))) / N, 2, where);
      expectSlip(q, /ignoring the frequencies/, hmOf(x), 2, where);
      return 'one';
    });
  });
});

// ---------------------------------------------------------------- c8: choosing and comparing averages

/** The examiner's own reading of every statement the property templates can print: true or false. */
const STATEMENTS: [RegExp, boolean][] = [
  [/^The sum of the deviations of the observations from their arithmetic mean is zero\.$/, true],
  [/^The sum of the deviations of the observations from their median is zero\.$/, false],
  [/^The sum of the squares of the deviations is least when the deviations are taken from the arithmetic mean\.$/, true],
  [/^The sum of the squares of the deviations is least when the deviations are taken from the median\.$/, false],
  [/^The sum of the absolute deviations is least when the deviations are taken from the median\.$/, true],
  [/^The sum of the absolute deviations is least when the deviations are taken from the arithmetic mean\.$/, false],
  [/^For positive observations that are not all equal, AM > GM > HM\.$/, true],
  [/^For positive observations that are not all equal, HM > GM > AM\.$/, false],
  [/^For two positive numbers, GM² = AM × HM\.$/, true],
  [/^For two positive numbers, GM = \(AM \+ HM\) ÷ 2\.$/, false],
  [/^The median can be read off a graph as the value where the “less than” and “more than” ogives cross\.$/, true],
  [/^The mode can be read off a graph as the value where the “less than” and “more than” ogives cross\.$/, false],
  [/^If every observation is multiplied by 3 and then increased by 5, the mean is also multiplied by 3 and then increased by 5\.$/, true],
  [/^If every observation is multiplied by 3 and then increased by 5, the mean is multiplied by 3 but is not affected by the 5\.$/, false],
  [/^For a moderately skewed distribution, mean − mode = 3 × \(mean − median\)\.$/, true],
  [/^For a moderately skewed distribution, mean − median = 3 × \(mean − mode\)\.$/, false],
  [/^In a positively skewed distribution, the mean is greater than the median, and the median is greater than the mode\.$/, true],
  [/^In a positively skewed distribution, the mode is greater than the median, and the median is greater than the mean\.$/, false],
  [/^The median is not affected by how extreme the largest and smallest observations are\.$/, true],
  [/^The arithmetic mean is not affected by how extreme the largest and smallest observations are\.$/, false],
  [/^In a symmetrical distribution, the mean, median and mode are equal\.$/, true],
  [/^The mean, median and mode can be equal only when all the observations are equal\.$/, false],
  [/^The combined mean of two groups is \(n₁x̄₁ \+ n₂x̄₂\) ÷ \(n₁ \+ n₂\)\.$/, true],
  [/^The combined mean of two groups is always the simple average of the two group means\.$/, false],
];

function truthOf(statement: string, where: string): boolean {
  const hit = STATEMENTS.find(([re]) => re.test(statement));
  if (!hit) throw new Error(`${where}: statement the examiner has not judged: ${statement}`);
  return hit[1];
}

describe('Q20 probe: choosing and comparing averages', () => {
  it('choose-measure: the average each situation calls for', () => {
    const SITUATIONS: [RegExp, string][] = [
      [/same 12 km to college each day/, 'Harmonic mean'],
      [/grew by a different percentage in each of the last five years/, 'Geometric mean'],
      [/shirt size its customers buy most often/, 'Mode'],
      [/include a few very large incomes/, 'Median'],
      [/open-ended classes .* gives the middle wage/, 'Median'],
      [/same sum in a mutual fund every month/, 'Harmonic mean'],
      [/same quantity of rice every month/, 'Arithmetic mean'],
      [/total marks of the class were shared equally/, 'Arithmetic mean'],
      [/price relatives of several items are to be averaged for an index number/, 'Geometric mean'],
    ];
    probe('Q20.choose-measure', SITUATIONS.map((_, i) => `situation ${i + 1}`), (q, where) => {
      const i = SITUATIONS.findIndex(([re]) => re.test(q.prompt.text));
      expect(i, where).toBeGreaterThanOrEqual(0);
      expect(answerText(q), where).toBe(SITUATIONS[i]?.[1]);
      // Where the mode is also a fair choice (extreme incomes, open-ended classes) it is never offered as wrong.
      if (SITUATIONS[i]?.[1] === 'Median') expect(q.options.map((o) => o.text), where).not.toContain('Mode');
      return `situation ${i + 1}`;
    });
  });

  it('property-true: exactly one statement is true', () => {
    probe('Q20.property-true', ['Which of the following', 'Which one of these'], (q, where) => {
      for (const o of q.options) expect(truthOf(o.text, where), `${where}: ${o.text}`).toBe(o.id === q.answer);
      return q.prompt.text.startsWith('Which of the following') ? 'Which of the following' : 'Which one of these';
    });
  });

  it('property-false: exactly one statement is false', () => {
    probe('Q20.property-false', ['NOT correct', 'Three of these'], (q, where) => {
      for (const o of q.options) expect(truthOf(o.text, where), `${where}: ${o.text}`).toBe(o.id !== q.answer);
      return /NOT correct/.test(q.prompt.text) ? 'NOT correct' : 'Three of these';
    });
  });
});

describe('Q20 probe coverage', () => {
  it('probes every Q20 template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
