/**
 * Q20 geometric- and harmonic-mean templates (c7): the GM of a few numbers, average rates of growth,
 * average speeds and average prices, the AM–GM–HM relation for two numbers and the HM of a frequency
 * table. Each verify checks the defining property of the chosen option (its n-th power is the
 * product, or total distance over total time is recovered) instead of repeating the formula.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Rng } from '../rng';
import type { Template } from '../api';
import {
  DP2,
  PEOPLE,
  PERCENT2,
  RUPEES_PAISE,
  TOWNS,
  TRADERS,
  answerText,
  err,
  exactTo,
  fig,
  listText,
  mcqMeta,
  mean,
  near,
  numbersIn,
  numericMcq,
  optionNumber,
  range,
  roundSafe,
  shows,
  sorted,
  sum,
  valueFormat,
  withRetries,
  type McqBody,
} from './Q20.shared';

const AVERAGE_SPEED = 'Average speed = total distance ÷ total time.';

const product = (xs: readonly number[]) => xs.reduce((p, x) => p * x, 1);
const gm = (xs: readonly number[]) => product(xs) ** (1 / xs.length);
const hm = (xs: readonly number[]) => xs.length / sum(xs.map((x) => 1 / x));

/** Whole-number pairs and triples whose geometric mean is a whole number. */
const GM_PAIRS: [number, number][] = [];
for (let k = 1; k <= 8; k++) {
  for (let s = 1; s <= 6; s++) {
    for (let t = s + 1; t <= 7; t++) {
      const a = k * s * s;
      const b = k * t * t;
      if (a >= 2 && b <= 200 && k * s * t <= 20) GM_PAIRS.push([a, b]);
    }
  }
}
const GM_TRIPLES: [number, number, number][] = [];
for (let a = 2; a <= 60; a++) {
  for (let b = a + 1; b <= 60; b++) {
    for (let c = b + 1; c <= 80; c++) {
      const g = Math.round(Math.cbrt(a * b * c));
      if (g * g * g === a * b * c) GM_TRIPLES.push([a, b, c]);
    }
  }
}

// ---------------------------------------------------------------- GM of a few numbers

export const gmNumbersTemplate: Template<McqQuestion> = {
  ...mcqMeta('gm-numbers', 'c7', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const xs = rng.shuffle(rng.bool() ? rng.pick(GM_PAIRS) : rng.pick(GM_TRIPLES));
    const n = xs.length;
    const g = Math.round(gm(xs));
    const root = n === 2 ? 'square root' : 'cube root';
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `Find the geometric mean of ${listText(xs)}.`,
          `What is the geometric mean of the ${n === 2 ? 'two' : 'three'} numbers ${listText(xs)}?`,
          `The ${n === 2 ? 'two' : 'three'} observations of a variable are ${listText(xs)}. Find their geometric mean.`,
        ]),
      ),
      conventions: [DP2],
      hints: ['Multiply the numbers together.', `Take the ${root} of the product, because there are ${n} numbers.`],
      working: [
        { title: 'Product', text: `${xs.join(' × ')} = ${fig(product(xs))}` },
        { title: 'Geometric mean', text: `${root.charAt(0).toUpperCase()}${root.slice(1)} of ${fig(product(xs))} = ${g}` },
      ],
      explanation: `The geometric mean of ${n} numbers is the ${root} of their product: ${g}.`,
      answer: g,
      errors: [
        err(mean(xs), 'Worked out the arithmetic mean.', 'The arithmetic mean adds the numbers; the geometric mean multiplies them and takes a root.', true),
        err(hm(xs), 'Worked out the harmonic mean.', 'The harmonic mean averages reciprocals; the geometric mean takes a root of the product.'),
        err(sum(xs) ** (1 / n), `Took the ${root} of the sum instead of the product.`, 'The geometric mean is a root of the product of the numbers.'),
        n === 2
          ? err(product(xs) / 2, 'Multiplied the numbers and halved the product.', 'The geometric mean of two numbers is the square root of their product, not half of it.')
          : err(Math.sqrt(product(xs)), 'Took the square root of the product of three numbers.', 'With three numbers the root is the cube root.'),
      ],
      format: valueFormat(2),
    });
  }),
  verify(q) {
    const xs = numbersIn(q.prompt.text.replace(/^.*?(are|of the (two|three) numbers|of) /, '')).filter((x) => x > 0);
    const v = optionNumber(answerText(q));
    // The answer raised to the n-th power must give back the product.
    return xs.length >= 2 && near(v ** xs.length, product(xs), 1e-6 * product(xs));
  },
};

// ---------------------------------------------------------------- average speed over equal distances

const SPEED_PAIRS: [number, number][] = [];
for (const v1 of range(20, 90, 5)) {
  for (const v2 of range(20, 90, 5)) {
    if (v1 !== v2 && (2 * v1 * v2) % (v1 + v2) === 0) SPEED_PAIRS.push([v1, v2]);
  }
}

export const hmAverageSpeedTemplate: Template<McqQuestion> = {
  ...mcqMeta('hm-average-speed', 'c7', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const [v1, v2] = rng.pick(SPEED_PAIRS);
    const H = (2 * v1 * v2) / (v1 + v2);
    const D = rng.step(60, 300, 30);
    const who = rng.pick(PEOPLE);
    const [from, to] = rng.shuffle(TOWNS) as [string, string];
    const findReturn = rng.bool();
    const trip = `${who} drives from ${from} to ${to}, ${D} km away, at ${v1} km/h`;
    if (findReturn) {
      return numericMcq(rng, {
        prompt: rich(`${trip}. At what speed must ${who} drive back along the same road so that the average speed for the whole journey is ${fig(H)} km/h?`),
        conventions: [AVERAGE_SPEED, DP2],
        hints: ['Over two equal distances, the average speed is the harmonic mean of the two speeds.', `Solve 2 × ${v1} × v ÷ (${v1} + v) = ${fig(H)} for v.`],
        working: [
          { title: 'Harmonic mean', text: `2 × ${v1} × v ÷ (${v1} + v) = ${fig(H)}` },
          { title: 'Solve', text: `v = ${fig(H)} × ${v1} ÷ (2 × ${v1} − ${fig(H)}) = ${v2} km/h` },
        ],
        explanation: `Equal distances make the average speed the harmonic mean of the two speeds, so the return speed is ${v2} km/h. Check: ${D} km at ${v1} km/h and ${D} km at ${v2} km/h take ${fig(D / v1 + D / v2)} hours for ${2 * D} km.`,
        answer: v2,
        errors: [
          err(2 * H - v1, 'Treated the average speed as the arithmetic mean of the two speeds.', 'The slower leg takes longer, so the average speed is the harmonic mean, not the arithmetic mean.', true),
          err((H * H) / v1, 'Treated the average speed as the geometric mean of the two speeds.', 'For equal distances the average speed is the harmonic mean.'),
          err(H, 'Took the return speed to be the average speed wanted.', `The outward leg at ${v1} km/h already pulls the average away from ${fig(H)} km/h.`),
        ],
        format: valueFormat(2, 'km/h'),
      });
    }
    return numericMcq(rng, {
      prompt: rich(`${trip} and returns along the same road at ${v2} km/h. What is the average speed for the whole journey?`),
      conventions: [AVERAGE_SPEED, DP2],
      hints: ['Over two equal distances, the average speed is the harmonic mean of the two speeds.', 'Harmonic mean of a and b = 2ab ÷ (a + b).'],
      working: [
        { title: 'Total time', text: `${D} ÷ ${v1} + ${D} ÷ ${v2} = ${fig(D / v1 + D / v2, 4)} hours` },
        { title: 'Average speed', text: `${2 * D} km ÷ ${fig(D / v1 + D / v2, 4)} hours = ${fig(H)} km/h, which is 2 × ${v1} × ${v2} ÷ (${v1} + ${v2})` },
      ],
      explanation: `More time is spent at the slower speed, so the average speed is the harmonic mean ${fig(H)} km/h, below the arithmetic mean ${fig((v1 + v2) / 2)} km/h.`,
      answer: H,
      errors: [
        err((v1 + v2) / 2, 'Took the arithmetic mean of the two speeds.', 'The journey spends more time at the slower speed, so the speeds are not weighted equally.', true),
        err(Math.sqrt(v1 * v2), 'Took the geometric mean of the two speeds.', 'For equal distances the average speed is the harmonic mean.'),
        err(H / 2, 'Left out the 2 in 2ab ÷ (a + b).', `The whole journey is ${2 * D} km, both ways.`),
      ],
      format: valueFormat(2, 'km/h'),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const D = Number(/, (\d+) km away/.exec(t)?.[1]);
    const v1 = Number(/ at (\d+) km\/h/.exec(t)?.[1]);
    const v = optionNumber(answerText(q));
    const target = /average speed for the whole journey is ([\d.]+) km\/h/.exec(t);
    const v2 = Number(/at (\d+) km\/h\. What/.exec(t)?.[1]);
    // Total distance over total time.
    if (target) return near((2 * D) / (D / v1 + D / v), Number(target[1]), 1e-6);
    return shows(q, (2 * D) / (D / v1 + D / v2));
  },
};

// ---------------------------------------------------------------- average rate of growth

/** Yearly changes in percent whose growth factors multiply to a whole-number power. */
const GROWTH_PAIRS: number[][] = [];
for (let p1 = -10; p1 <= 60; p1++) {
  for (let p2 = -10; p2 <= 60; p2++) {
    const prod = (100 + p1) * (100 + p2);
    const g = Math.round(Math.sqrt(prod));
    if (p1 !== p2 && p1 !== 0 && p2 !== 0 && g * g === prod && g - 100 >= 2) GROWTH_PAIRS.push([p1, p2]);
  }
}
const GROWTH_TRIPLES: number[][] = [];
for (let p1 = -5; p1 <= 45; p1++) {
  for (let p2 = -5; p2 <= 45; p2++) {
    for (let p3 = -5; p3 <= 45; p3++) {
      const prod = (100 + p1) * (100 + p2) * (100 + p3);
      const g = Math.round(Math.cbrt(prod));
      if (new Set([p1, p2, p3]).size === 3 && p1 * p2 * p3 !== 0 && g * g * g === prod && g - 100 >= 2) GROWTH_TRIPLES.push([p1, p2, p3]);
    }
  }
}

const YEAR_WORDS = ['first', 'second', 'third'];
const change = (p: number) => (p >= 0 ? `rose by ${p}%` : `fell by ${-p}%`);

export const gmGrowthRateTemplate: Template<McqQuestion> = {
  ...mcqMeta('gm-growth-rate', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const ps = rng.bool(0.6) ? rng.pick(GROWTH_PAIRS) : rng.pick(GROWTH_TRIPLES);
    const n = ps.length;
    const factors = ps.map((p) => 100 + p);
    const g = Math.round(product(factors) ** (1 / n));
    const answer = g - 100;
    const what = rng.pick([`The sales of ${rng.pick(TRADERS)}`, `The output of a factory in ${rng.pick(TOWNS)}`, `The number of members of a cooperative society`]);
    const story = listText(ps.map((p, i) => `${change(p)} in the ${YEAR_WORDS[i]} year`));
    const overall = (product(factors) / 100 ** (n - 1) - 100) / n;
    const errors: CommonError<number>[] = [
      err(mean(ps), 'Took the arithmetic mean of the yearly rates.', 'Each year’s change works on the figure left by the year before, so the growth factors multiply; their geometric mean gives the average rate.', true),
      err(overall, 'Divided the overall growth by the number of years.', 'That treats the growth as simple; the yearly changes compound.'),
    ];
    if (ps.every((p) => p > 0)) {
      errors.push(err(gm(ps), 'Took the geometric mean of the rates instead of the growth factors.', `The growth factors are ${factors.map((f) => fig(f / 100)).join(', ')}; their geometric mean, less 1, is the average rate.`));
    }
    const overallPct = product(factors) / 100 ** (n - 1) - 100;
    if (overallPct > 0) {
      errors.push(err(overallPct, 'Gave the overall growth over all the years.', `The question asks for a yearly rate; ${fig(overallPct)}% is the growth over ${n} years together.`));
      errors.push(err(overallPct ** (1 / n), `Took the ${n === 2 ? 'square' : 'cube'} root of the overall percentage growth instead of the overall growth factor.`, `The root is taken of the overall factor ${fig(product(factors) / 100 ** n, 6)}, and 1 is subtracted afterwards.`));
    }
    return numericMcq(rng, {
      prompt: rich(`${what} ${story}. Find the average yearly rate of growth over the ${n} years.`),
      conventions: ['The average yearly rate is the single rate which, applied every year, gives the same overall change.', DP2],
      hints: ['Turn each change into a growth factor: 1 + rate ÷ 100.', `Take the geometric mean of the ${n} factors and subtract 1.`],
      working: [
        { title: 'Growth factors', text: factors.map((f) => fig(f / 100)).join(' × ') + ` = ${fig(product(factors) / 100 ** n, 6)}` },
        { title: 'Geometric mean', text: `${n === 2 ? 'Square root' : 'Cube root'} of ${fig(product(factors) / 100 ** n, 6)} = ${fig(g / 100)}` },
        { title: 'Average rate', text: `${fig(g / 100)} − 1 = ${fig(answer / 100)}, that is ${answer}% a year` },
      ],
      explanation: `Growing at ${answer}% every year for ${n} years gives the same overall change as the actual rates, so the average yearly rate of growth is ${answer}%.`,
      answer,
      errors,
      format: PERCENT2,
    });
  }),
  verify(q) {
    const ps = [...q.prompt.text.matchAll(/(rose|fell) by (\d+)%/g)].map((m) => (m[1] === 'rose' ? 1 : -1) * Number(m[2]));
    const r = optionNumber(answerText(q));
    // Compound the answer for the same number of years and compare with the actual overall change.
    return ps.length >= 2 && near((1 + r / 100) ** ps.length, product(ps.map((p) => 1 + p / 100)), 1e-9);
  },
};

// ---------------------------------------------------------------- average price: equal money or equal quantity

const BUYS = [
  {
    per: 'unit',
    lo: 18,
    hi: 64,
    money: (who: string, x: string) => `${who} invests ${x} in a mutual fund at the start of each month`,
    qty: (who: string, q: number) => `${who} buys ${q} units of a mutual fund at the start of each month`,
  },
  {
    per: 'kg',
    lo: 20,
    hi: 80,
    money: (who: string, x: string) => `A hotel run by ${who} buys tomatoes for ${x} each week`,
    qty: (who: string, q: number) => `A hotel run by ${who} buys ${q} kg of tomatoes each week`,
  },
  {
    per: 'kg',
    lo: 38,
    hi: 56,
    money: (who: string, x: string) => `A canteen run by ${who} buys sugar for ${x} each month`,
    qty: (who: string, q: number) => `A canteen run by ${who} buys ${q} kg of sugar each month`,
  },
  {
    per: 'share',
    lo: 140,
    hi: 380,
    money: (who: string, x: string) => `${who} invests ${x} in the shares of a company each quarter`,
    qty: (who: string, q: number) => `${who} buys ${q} shares of a company each quarter`,
  },
];

const PURCHASES = ['First', 'Second', 'Third'];

export const averagePriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('average-price', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick(BUYS);
    const who = rng.pick(PEOPLE);
    const prices = rng.shuffle(range(b.lo, b.hi)).slice(0, 3);
    if (Math.max(...prices) - Math.min(...prices) < (b.hi - b.lo) / 3) return null;
    const equalMoney = rng.bool();
    const s = sorted(prices);
    const median = s[1] as number;
    const am = mean(prices);
    const h = hm(prices);
    const g = gm(prices);
    const amount = rng.step(2000, 12000, 500);
    const qty = rng.step(10, 100, 10);
    const answer = roundSafe(equalMoney ? h : am, 2);
    if (answer === null) return null;
    const priceTable = table(['Purchase', `Price per ${b.per} (₹)`], prices.map((p, i) => [PURCHASES[i] as string, String(p)]));
    const lead = equalMoney ? `${b.money(who, `₹ ${fig(amount)}`)}, the same sum each time.` : `${b.qty(who, qty)}, the same quantity each time.`;
    const text = `${lead} The prices on three occasions are given below. What is the average price paid per ${b.per} over the three purchases?`;
    return numericMcq(rng, {
      prompt: rich(text, [priceTable]),
      conventions: ['Average price = total amount spent ÷ total quantity bought.', DP2],
      hints: equalMoney
        ? ['The same sum is spent each time, so more is bought when the price is low.', 'Average price = harmonic mean of the prices.']
        : ['The same quantity is bought each time, so each price counts equally.', 'Average price = arithmetic mean of the prices.'],
      working: equalMoney
        ? [
            { title: 'Quantity bought', text: prices.map((p) => `${fig(amount)} ÷ ${p} = ${fig(amount / p, 4)}`).join('; ') },
            { title: 'Average price', text: `${fig(3 * amount)} ÷ ${fig(sum(prices.map((p) => amount / p)), 4)} = ₹ ${fig(answer)}, the harmonic mean of the prices` },
          ]
        : [
            { title: 'Amount spent', text: prices.map((p) => `${qty} × ${p} = ${fig(qty * p)}`).join('; ') },
            { title: 'Average price', text: `${fig(qty * sum(prices))} ÷ ${3 * qty} = ₹ ${fig(answer)}, the arithmetic mean of the prices` },
          ],
      explanation: equalMoney
        ? `Spending the same sum each time buys more when the price is low, so the average price is the harmonic mean of the prices: ₹ ${fig(answer)}.`
        : `Buying the same quantity each time weights every price equally, so the average price is the arithmetic mean of the prices: ₹ ${fig(answer)}.`,
      answer,
      errors: equalMoney
        ? [
            err(am, 'Took the arithmetic mean of the prices.', 'The same sum buys more when the price is low, so the low prices count for more.', true),
            err(g, 'Took the geometric mean of the prices.', 'Total spent ÷ total quantity with equal sums is the harmonic mean.'),
            err(median, 'Took the middle price.', 'The average price is total spent ÷ total quantity bought.'),
          ]
        : [
            err(h, 'Took the harmonic mean of the prices.', 'The harmonic mean applies when equal sums are spent; here equal quantities are bought, so each price counts equally.', true),
            err(g, 'Took the geometric mean of the prices.', 'With equal quantities, total spent ÷ total quantity is the arithmetic mean.'),
            err(median, 'Took the middle price.', 'The average price is total spent ÷ total quantity bought.'),
          ],
      format: RUPEES_PAISE,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const prices = (q.prompt.tables?.[0]?.rows ?? []).map((r) => Number(r[1]));
    const spend = /₹ ([\d,]+)/.exec(t);
    const qty = /buys (\d+) /.exec(t);
    // Rebuild the totals spent and bought.
    if (spend) {
      const x = Number((spend[1] ?? '').replace(/,/g, ''));
      return shows(q, (x * prices.length) / sum(prices.map((p) => x / p)));
    }
    const k = Number(qty?.[1]);
    return shows(q, sum(prices.map((p) => k * p)) / (k * prices.length));
  },
};

// ---------------------------------------------------------------- AM, GM and HM of two numbers

export const amGmHmTemplate: Template<McqQuestion> = {
  ...mcqMeta('am-gm-hm-two-numbers', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = rng.pick(GM_PAIRS);
    const A = (a + b) / 2;
    const G = Math.sqrt(a * b);
    const H = (2 * a * b) / (a + b);
    if (!exactTo(H, 2)) return null;
    const findHM = rng.bool();
    const ask = findHM ? 'harmonic mean' : 'arithmetic mean';
    const given = findHM ? `the arithmetic mean is ${fig(A)} and the geometric mean is ${fig(G)}` : `the geometric mean is ${fig(G)} and the harmonic mean is ${fig(H)}`;
    const answer = findHM ? H : A;
    return numericMcq(rng, {
      prompt: rich(`For two positive numbers, ${given}. Find their ${ask}.`),
      conventions: [DP2],
      hints: ['For two positive numbers, GM² = AM × HM.', findHM ? 'HM = GM² ÷ AM.' : 'AM = GM² ÷ HM.'],
      working: [{ title: findHM ? 'Harmonic mean' : 'Arithmetic mean', text: findHM ? `${fig(G)}² ÷ ${fig(A)} = ${fig(G * G)} ÷ ${fig(A)} = ${fig(H)}` : `${fig(G)}² ÷ ${fig(H)} = ${fig(G * G)} ÷ ${fig(H)} = ${fig(A)}` }],
      explanation: `For two positive numbers the GM is the geometric mean of the AM and the HM, so GM² = AM × HM. Here that gives ${fig(answer)}; the numbers are ${a} and ${b}.`,
      answer,
      errors: findHM
        ? [
            err((A * A) / G, 'Swapped the AM and the GM in GM² = AM × HM.', 'The GM is the one squared: HM = GM² ÷ AM.', true),
            err(2 * G - A, 'Assumed the GM lies midway between the AM and the HM.', 'The GM is the geometric mean of the AM and HM, not their average.'),
            err((2 * A * G) / (A + G), 'Took the harmonic mean of the AM and the GM.', 'The relation for two numbers is GM² = AM × HM.'),
          ]
        : [
            err((H * H) / G, 'Swapped the HM and the GM in GM² = AM × HM.', 'The GM is the one squared: AM = GM² ÷ HM.', true),
            err(2 * G - H, 'Assumed the GM lies midway between the AM and the HM.', 'The GM is the geometric mean of the AM and HM, not their average.'),
            err((G + H) / 2, 'Took the arithmetic mean of the GM and the HM.', 'The relation for two numbers is GM² = AM × HM.'),
          ],
      format: valueFormat(2),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const read = (name: string) => Number(new RegExp(`the ${name} mean is (\\d+(?:\\.\\d+)?)`).exec(t)?.[1]);
    const v = optionNumber(answerText(q));
    const A = /Find their arithmetic/.test(t) ? v : read('arithmetic');
    const G = read('geometric');
    const H = /Find their harmonic/.test(t) ? v : read('harmonic');
    // The two numbers rebuilt from A and G must have the stated HM: they are A ± √(A² − G²).
    const spread = Math.sqrt(A * A - G * G);
    const [x, y] = [A - spread, A + spread];
    return near((2 * x * y) / (x + y), H, 0.006);
  },
};

// ---------------------------------------------------------------- GM of four numbers

const PRIMES = [2, 3, 5, 7];

/** Four different whole numbers from 2 to 250, not all equal, whose product is G⁴, or null. */
function fourWithGm(rng: Rng, G: number): number[] | null {
  const xs = [1, 1, 1, 1];
  let rest = G;
  for (const p of PRIMES) {
    let e = 0;
    while (rest % p === 0) {
      rest /= p;
      e++;
    }
    for (let k = 0; k < 4 * e; k++) {
      const i = rng.int(0, 3);
      xs[i] = (xs[i] as number) * p;
    }
  }
  if (rest !== 1) return null;
  if (new Set(xs).size < 4 || xs.some((x) => x < 2 || x > 250)) return null;
  return xs;
}

export const gmFourNumbersTemplate: Template<McqQuestion> = {
  ...mcqMeta('gm-four-numbers', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const G = rng.pick([6, 10, 12, 14, 15, 18, 20, 21, 24, 30]);
    const xs = fourWithGm(rng, G);
    if (xs === null) return null;
    const P = product(xs);
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `Find the geometric mean of ${listText(xs)}.`,
          `Four observations of a variable are ${listText(xs)}. Find their geometric mean.`,
        ]),
      ),
      conventions: [DP2],
      hints: ['Multiply the four numbers.', 'Take the fourth root of the product, for example as the square root of the square root, or with logarithms.'],
      working: [
        { title: 'Product', text: `${xs.join(' × ')} = ${fig(P)}` },
        { title: 'Fourth root', text: `√${fig(P)} = ${fig(G * G)} and √${fig(G * G)} = ${G}` },
      ],
      explanation: `The geometric mean of four numbers is the fourth root of their product: ${G}.`,
      answer: G,
      errors: [
        err(mean(xs), 'Worked out the arithmetic mean.', 'The geometric mean multiplies the numbers and takes a root.', true),
        err(hm(xs), 'Worked out the harmonic mean.', 'The harmonic mean averages reciprocals; the geometric mean takes a root of the product.'),
        err(Math.cbrt(P), 'Took the cube root of the product of four numbers.', 'With four numbers the root is the fourth root.'),
        err(sum(xs) ** 0.25, 'Took the fourth root of the sum instead of the product.', 'The geometric mean is a root of the product of the numbers.'),
      ],
      format: valueFormat(2),
    });
  }),
  verify(q) {
    const xs = numbersIn(q.prompt.text.replace(/^.*?(are|of) /, '')).filter((x) => x > 0);
    const v = optionNumber(answerText(q));
    // The fourth power of the answer must equal the product, checked with logarithms.
    return xs.length === 4 && near(4 * Math.log10(v), sum(xs.map((x) => Math.log10(x))), 1e-9);
  },
};

// ---------------------------------------------------------------- average speed over unequal distances

export const averageSpeedUnequalTemplate: Template<McqQuestion> = {
  ...mcqMeta('average-speed-unequal', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const legs = rng.int(2, 3);
    const speeds = rng.shuffle(range(20, 80, 10)).slice(0, legs);
    const times = speeds.map(() => rng.pick([0.5, 1, 1.5, 2, 2.5, 3]));
    const dists = speeds.map((v, i) => v * (times[i] as number));
    const D = sum(dists);
    const T = sum(times);
    const answer = D / T;
    if (!exactTo(answer, 2) || new Set(dists).size === 1) return null;
    const who = rng.pick(PEOPLE);
    const parts = dists.map((d, i) => `${d} km at ${speeds[i]} km/h`);
    const route = legs === 2 ? `${parts[0]} and then ${parts[1]}` : `${parts[0]}, then ${parts[1]} and then ${parts[2]}`;
    return numericMcq(rng, {
      prompt: rich(`On a delivery round, ${who} drives ${route}. What is the average speed for the whole round?`),
      conventions: [AVERAGE_SPEED, DP2],
      hints: ['Find the time for each part: distance ÷ speed.', 'Divide the total distance by the total time.'],
      working: [
        { title: 'Times', text: dists.map((d, i) => `${d} ÷ ${speeds[i]} = ${fig(times[i] as number)} h`).join('; ') },
        { title: 'Average speed', text: `${D} ÷ ${fig(T)} = ${fig(answer)} km/h` },
      ],
      explanation: `The distances differ, so the average speed is the total distance over the total time: ${D} km in ${fig(T)} hours, ${fig(answer)} km/h. It is a harmonic mean of the speeds weighted by the distances.`,
      answer,
      errors: [
        err(hm(speeds), 'Took the simple harmonic mean of the speeds, as if every distance were the same.', 'The distances differ, so each speed is weighted by its distance.', true),
        err(mean(speeds), 'Took the arithmetic mean of the speeds.', 'Average speed is total distance ÷ total time, not an average of the speeds.'),
        err(sum(dists.map((d, i) => d * (speeds[i] as number))) / D, 'Weighted the speeds by the distances in an arithmetic mean.', 'Weighting speeds by distance needs the harmonic mean; an arithmetic mean of speeds is weighted by time.'),
      ],
      format: valueFormat(2, 'km/h'),
    });
  }),
  verify(q) {
    const legs = [...q.prompt.text.matchAll(/(\d+(?:\.\d+)?) km at (\d+) km\/h/g)].map((m) => ({ d: Number(m[1]), v: Number(m[2]) }));
    // Time each leg separately and add.
    let dist = 0;
    let time = 0;
    for (const { d, v } of legs) {
      dist += d;
      time += d / v;
    }
    return legs.length >= 2 && shows(q, dist / time);
  },
};

// ---------------------------------------------------------------- HM of a frequency table

export const hmFrequencyTemplate: Template<McqQuestion> = {
  ...mcqMeta('hm-frequency', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const xs = sorted(rng.shuffle([2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 40, 60]).slice(0, 4));
    const fs = xs.map(() => rng.int(2, 12));
    const N = sum(fs);
    const recip = sum(xs.map((x, i) => (fs[i] as number) / x));
    const answer = roundSafe(N / recip, 2);
    if (answer === null) return null;
    const am = sum(xs.map((x, i) => x * (fs[i] as number))) / N;
    const g = 10 ** (sum(xs.map((x, i) => (fs[i] as number) * Math.log10(x))) / N);
    return numericMcq(rng, {
      prompt: rich('Find the harmonic mean of the following frequency distribution.', [table(['Value (x)', 'Frequency (f)'], xs.map((x, i) => [String(x), String(fs[i])]))]),
      conventions: [DP2],
      hints: ['Divide each frequency by its value and add: Σ(f ÷ x).', 'HM = N ÷ Σ(f ÷ x).'],
      working: [
        { title: 'Σ(f ÷ x)', text: `${xs.map((x, i) => `${fs[i]}/${x}`).join(' + ')} = ${fig(recip, 4)}` },
        { title: 'Harmonic mean', text: `${N} ÷ ${fig(recip, 4)} = ${fig(answer)}` },
      ],
      explanation: `The harmonic mean is the reciprocal of the mean of the reciprocals: N ÷ Σ(f ÷ x) = ${N} ÷ ${fig(recip, 4)} = ${fig(answer)}.`,
      answer,
      errors: [
        err(am, 'Worked out the arithmetic mean.', 'The harmonic mean averages the reciprocals 1/x and then inverts.', true),
        err(g, 'Worked out the geometric mean.', 'The harmonic mean is N ÷ Σ(f ÷ x).'),
        err(hm(xs), 'Took the harmonic mean of the values, ignoring the frequencies.', 'Each value counts as many times as its frequency.'),
      ],
      format: valueFormat(2),
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    // Add the reciprocal of every single observation, one at a time.
    let n = 0;
    let total = 0;
    for (const [x = '', f = ''] of rows) {
      for (let i = 0; i < Number(f); i++) {
        n += 1;
        total += 1 / Number(x);
      }
    }
    return n > 0 && shows(q, n / total);
  },
};
