/**
 * Q22 two-stage problems and Bayes' theorem (c5): the total probability of a defective item, the
 * source of a defective (or good) item from two or three sources, and the bag a red ball came from.
 * Each verify counts a notional batch of 10,000 items (or equally likely die-and-ball cells) instead
 * of applying the theorem.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  AS_FRACTION,
  FRACTION,
  capital,
  cellValue,
  decimals,
  err,
  frac,
  fractionMcq,
  mcqMeta,
  person,
  ratio,
  showsExactly,
  sum,
  withRetries,
  type McqBody,
} from './Q22.shared';

const FOUR_DP = decimals(4);

const SOURCES: { kind: string; kinds: string; head: string; names: string[]; item: string; flaw: string; good: string }[] = [
  { kind: 'machine', kinds: 'machines', head: 'Machine', names: ['M1', 'M2', 'M3'], item: 'bolt', flaw: 'defective', good: 'not defective' },
  { kind: 'supplier', kinds: 'suppliers', head: 'Supplier', names: ['Kaveri Traders', 'Noor Textiles', 'Balaji Agencies'], item: 'bale', flaw: 'damaged', good: 'not damaged' },
  { kind: 'packing line', kinds: 'packing lines', head: 'Line', names: ['Line 1', 'Line 2', 'Line 3'], item: 'bottle', flaw: 'faulty', good: 'not faulty' },
  { kind: 'branch', kinds: 'branches', head: 'Branch', names: ['Hosapete', 'Karimnagar', 'Bhilwara'], item: 'loan file', flaw: 'in error', good: 'free of errors' },
];

/** Shares of output (whole percentages, multiples of 5) that add to 100. */
function shares(rng: Parameters<typeof person>[0], k: number): number[] | null {
  if (k === 2) {
    const a = rng.step(25, 75, 5);
    return a === 50 ? null : [a, 100 - a];
  }
  const a = rng.step(20, 50, 5);
  const b = rng.step(15, 45, 5);
  const c = 100 - a - b;
  return c < 10 ? null : [a, b, c];
}

/** Table rows: source, share of output and flaw rate, as printed. */
const rowsOf = (names: string[], s: number[], r: number[]) => names.map((nm, i) => [nm, `${s[i]}%`, `${r[i]}%`]);

/** Shares and flaw rates read back from the printed table, in whole percentages. */
function readTable(q: McqQuestion): { names: string[]; s: number[]; r: number[] } {
  const rows = q.prompt.tables?.[0]?.rows ?? [];
  const pct = (cell: string | undefined) => Math.round((cellValue(cell)?.toNumber() ?? NaN) * 100);
  return { names: rows.map((x) => x[0] ?? ''), s: rows.map((x) => pct(x[1])), r: rows.map((x) => pct(x[2])) };
}

// ---------------------------------------------------------------- total probability

export const totalProbabilityTemplate: Template<McqQuestion> = {
  ...mcqMeta('total-probability', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const src = rng.pick(SOURCES);
    const k = rng.pick([2, 3]);
    const s = shares(rng, k);
    if (!s) return null;
    const r = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, k);
    const names = src.names.slice(0, k);
    const parts = s.map((x, i) => x * (r[i] as number));
    const answer = frac(parts.reduce((a, b) => a + b, 0), 10000);
    const rotated = s.map((x, i) => x * (r[(i + 1) % k] as number));
    const biggest = s.indexOf(Math.max(...s));
    const errors: CommonError<Fraction>[] = [
      err(frac(r.reduce((a, b) => a + b, 0), 100 * k), `Took the simple average of the ${k} rates.`, `The ${src.kinds} handle different shares, so each rate must be weighted by its share.`, true),
      err(frac(r.reduce((a, b) => a + b, 0), 100), `Added the ${k} rates.`, `Each rate applies only to its own share of the ${src.item}s: weight the rates by the shares.`),
      err(frac(parts[biggest] as number, 10000), `Counted only the ${src.item}s from ${names[biggest]} that are ${src.flaw}.`, `${capital(src.item)}s that are ${src.flaw} can come from every ${src.kind}: add all the paths.`),
      err(frac(parts.reduce((a, b) => a + b, 0), 10000 * k), `Averaged the ${k} paths instead of adding them.`, `Each path is already a share of all the ${src.item}s, so the total probability is their sum.`),
      ...(k === 2 ? [err(frac(rotated.reduce((a, b) => a + b, 0), 10000), `Matched each rate with the other ${src.kind}’s share.`, `Each ${src.kind}’s rate goes with that ${src.kind}’s own share.`)] : []),
    ];
    const who = person(rng);
    const text = rng.pick([
      `The table shows each ${src.kind}’s share of the ${src.item}s handled by ${who}’s firm and the percentage of its ${src.item}s that are ${src.flaw}. One ${src.item} is picked at random from the whole lot. What is the probability that it is ${src.flaw}?`,
      `${who} checks the ${src.item}s from ${k} ${src.kinds}, as below. A ${src.item} is chosen at random from all of them. Find the probability that it is ${src.flaw}.`,
    ]);
    const d = (f: Fraction) => FOUR_DP.text(f) ?? '';
    return fractionMcq(rng, {
      prompt: rich(text, [table([src.head, 'Share of all items', `Rate ${src.flaw}`], rowsOf(names, s, r))]),
      conventions: [`Each rate is the share of that ${src.kind}’s own ${src.item}s that are ${src.flaw}.`, 'Give the probability as a decimal to four places.'],
      hints: ['Total probability: P(D) = Σ P(source) × P(D | source).', 'Turn each percentage into a decimal before multiplying.'],
      working: [
        { title: 'Paths', text: names.map((nm, i) => `${nm}: ${(s[i] as number) / 100} × ${(r[i] as number) / 100} = ${d(frac(parts[i] as number, 10000))}`).join('; ') },
        { title: 'Total', text: `${parts.map((x) => d(frac(x, 10000))).join(' + ')} = ${d(answer)}` },
      ],
      explanation: `Weighting each rate by its share and adding gives ${d(answer)}.`,
      answer,
      errors,
      show: FOUR_DP,
    });
  }),
  verify(q) {
    const { s, r } = readTable(q);
    if (s.length < 2 || s.some((x) => !Number.isFinite(x))) return false;
    // A batch of 10,000 items: items from each source, then the flawed ones among them.
    let flawed = 0;
    s.forEach((x, i) => {
      const items = x * 100;
      flawed += (items * (r[i] as number)) / 100;
    });
    return showsExactly(q, FOUR_DP, frac(flawed, 10000));
  },
};

// ---------------------------------------------------------------- source of an item (two or three sources)

function bayesSource(name: string, k: 2 | 3, difficulty: 'complex') {
  const template: Template<McqQuestion> = {
    ...mcqMeta(name, 'c5', difficulty, 2),
    generate: withRetries((rng): McqBody | null => {
      const src = rng.pick(SOURCES);
      const s = shares(rng, k);
      if (!s) return null;
      const r = rng.shuffle([1, 2, 3, 4, 5, 6, 8, 10]).slice(0, k);
      const names = src.names.slice(0, k);
      const j = rng.int(0, k - 1);
      const good = k === 2 && rng.bool(0.3);
      const rate = (i: number) => (good ? 100 - (r[i] as number) : (r[i] as number));
      const parts = s.map((x, i) => x * rate(i));
      const total = parts.reduce((a, b) => a + b, 0);
      const answer = frac(parts[j] as number, total);
      const state = good ? src.good : src.flaw;
      const errors: CommonError<Fraction>[] = [
        err(frac(rate(j), r.reduce((a, _, i) => a + rate(i), 0)), 'Compared the rates and ignored the shares.', `${names[j]} handles ${s[j]}% of the ${src.item}s, so its rate must be weighted by that share.`, true),
        err(frac(s[j] as number, 100), `Gave ${names[j]}’s share of all ${src.item}s.`, `Knowing the ${src.item} is ${state} changes the chances: weight each share by its rate.`),
        err(frac(rate(j), 100), `Gave the chance that a ${src.item} from ${names[j]} is ${state}.`, `That is P(${state} | ${names[j]}); the question asks for P(${names[j]} | ${state}).`),
        err(frac(parts[j] as number, 10000), `Gave P(${names[j]} and ${state}) without dividing by P(${state}).`, `Divide by the total probability P(${state}) = ${total / 10000}.`),
      ];
      const who = person(rng);
      const text = rng.pick([
        `The table shows each ${src.kind}’s share of the ${src.item}s handled by ${who}’s firm and the percentage of its ${src.item}s that are ${src.flaw}. A ${src.item} picked at random is found to be ${state}. What is the probability that it came from ${names[j]}?`,
        `${who} receives ${src.item}s from ${k} ${src.kinds}, as below. One ${src.item}, chosen at random, turns out to be ${state}. Find the probability that it came from ${names[j]}.`,
      ]);
      const d = (x: number) => String(x / 10000);
      return fractionMcq(rng, {
        prompt: rich(text, [table([src.head, 'Share of all items', `Rate ${src.flaw}`], rowsOf(names, s, r))]),
        conventions: [`Each rate is the share of that ${src.kind}’s own ${src.item}s that are ${src.flaw}.`, AS_FRACTION],
        hints: [`P(${names[j]} | ${state}) = P(${names[j]}) × P(${state} | ${names[j]}) ÷ P(${state}).`, `P(${state}) adds the paths through every ${src.kind}.`],
        working: [
          { title: 'Paths', text: names.map((nm, i) => `${nm}: ${(s[i] as number) / 100} × ${rate(i) / 100} = ${d(parts[i] as number)}`).join('; ') },
          { title: `P(${state})`, text: `${parts.map((x) => d(x)).join(' + ')} = ${d(total)}` },
          { title: "Bayes' theorem", text: `${d(parts[j] as number)} ÷ ${d(total)} = ${ratio(parts[j] as number, total)}` },
        ],
        explanation: `Of all the ${src.item}s that are ${state}, the share that came through ${names[j]} is ${d(parts[j] as number)} ÷ ${d(total)} = ${answer.toString()}.`,
        answer,
        errors,
        show: FRACTION,
      });
    }),
    verify(q) {
      const { names, s, r } = readTable(q);
      const m = /found to be (.+?)\. What|turns out to be (.+?)\. Find/.exec(q.prompt.text);
      const from = /came from (.+?)[?.]$/.exec(q.prompt.text)?.[1];
      if (!m || from === undefined || s.some((x) => !Number.isFinite(x))) return false;
      const state = m[1] ?? m[2] ?? '';
      const good = SOURCES.some((x) => x.good === state);
      // A batch of 10,000 items: count the items in the stated state, and those of them from the named source.
      let inState = 0;
      let fromNamed = 0;
      s.forEach((x, i) => {
        const items = x * 100;
        const flawed = (items * (r[i] as number)) / 100;
        const count = good ? items - flawed : flawed;
        inState += count;
        if (names[i] === from) fromNamed += count;
      });
      return showsExactly(q, FRACTION, frac(fromNamed, inState));
    },
  };
  return template;
}

export const bayesTwoSourcesTemplate = bayesSource('bayes-two-sources', 2, 'complex');
export const bayesThreeSourcesTemplate = bayesSource('bayes-three-sources', 3, 'complex');

// ---------------------------------------------------------------- which bag

const CHOOSERS: { text: string; chance: Fraction; faces: number; first: number }[] = [
  { text: 'A fair die is thrown: if it shows 1 or 2, Bag I is used; otherwise Bag II is used.', chance: frac(1, 3), faces: 6, first: 2 },
  { text: 'A fair die is thrown: if it shows a number greater than 4, Bag I is used; otherwise Bag II is used.', chance: frac(1, 3), faces: 6, first: 2 },
  { text: 'A fair die is thrown: if it shows 1, 2 or 3, Bag I is used; otherwise Bag II is used.', chance: frac(1, 2), faces: 6, first: 3 },
  { text: 'A fair coin is tossed: heads means Bag I is used, tails means Bag II.', chance: frac(1, 2), faces: 2, first: 1 },
];

export const whichBagTemplate: Template<McqQuestion> = {
  ...mcqMeta('bayes-which-bag', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const ch = rng.pick(CHOOSERS);
    const [r1, w1, r2, w2] = [rng.int(2, 8), rng.int(2, 8), rng.int(2, 8), rng.int(2, 8)];
    const n1 = r1 + w1;
    const n2 = r2 + w2;
    const p1 = ch.chance;
    const p2 = frac(1, 1).sub(p1);
    const path1 = p1.mul(frac(r1, n1));
    const path2 = p2.mul(frac(r2, n2));
    const red = path1.add(path2);
    const answer = path1.div(red);
    const equal = frac(r1, n1).div(frac(r1, n1).add(frac(r2, n2)));
    const errors: CommonError<Fraction>[] = [
      p1.eq(frac(1, 2))
        ? err(frac(r1, r1 + r2), 'Compared the numbers of red balls in the two bags.', `The bags hold different numbers of balls, so compare the chances ${r1}/${n1} and ${r2}/${n2}, not the counts.`, true)
        : err(equal, 'Took the two bags as equally likely to be used.', `The die picks Bag I with probability ${p1.toString()}, not 1/2.`, true),
      err(path1, 'Gave P(Bag I and red) without dividing by P(red).', `Divide by P(red) = ${red.toString()}.`),
      err(p1, 'Gave the chance that Bag I is used.', 'Seeing a red ball changes the chances: weight each bag by its chance of giving red.'),
      err(frac(r1, n1), 'Gave the chance of red from Bag I.', 'That is P(red | Bag I); the question asks for P(Bag I | red).'),
    ];
    const text = `Bag I has ${r1} red and ${w1} white balls; Bag II has ${r2} red and ${w2} white balls. ${ch.text} ${who} draws one ball at random from the chosen bag, and it is red. What is the probability that it came from Bag I?`;
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['Every ball in the chosen bag is equally likely to be drawn.', AS_FRACTION],
      hints: ['P(Bag I | red) = P(Bag I) × P(red | Bag I) ÷ P(red).', 'P(red) adds the two paths: through Bag I and through Bag II.'],
      working: [
        { title: 'Through Bag I', text: `${p1.toString()} × ${r1}/${n1} = ${path1.toString()}` },
        { title: 'Through Bag II', text: `${p2.toString()} × ${r2}/${n2} = ${path2.toString()}` },
        { title: "Bayes' theorem", text: `${path1.toString()} ÷ (${path1.toString()} + ${path2.toString()}) = ${answer.toString()}` },
      ],
      explanation: `Of all the ways to get a red ball, the share through Bag I is ${path1.toString()} ÷ ${red.toString()} = ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /Bag I has (\d+) red and (\d+) white balls; Bag II has (\d+) red and (\d+) white balls\. (.+?\.) /.exec(t);
    if (!m) return false;
    const ch = CHOOSERS.find((c) => c.text === m[5]);
    if (!ch) return false;
    const bagI = [Number(m[1]), Number(m[2])];
    const bagII = [Number(m[3]), Number(m[4])];
    // Equally likely cells: each face of the die (or coin), then each ball of the chosen bag
    // copied so that both bags have the same number of cells.
    const n1 = (bagI[0] ?? 0) + (bagI[1] ?? 0);
    const n2 = (bagII[0] ?? 0) + (bagII[1] ?? 0);
    const copies1 = n2;
    const copies2 = n1;
    let red = 0;
    let redFromI = 0;
    for (let face = 1; face <= ch.faces; face++) {
      const useI = face <= ch.first;
      const reds = useI ? (bagI[0] ?? 0) * copies1 : (bagII[0] ?? 0) * copies2;
      red += reds;
      if (useI) redFromI += reds;
    }
    return showsExactly(q, FRACTION, frac(redFromI, red));
  },
};

/** Exposed for tests. */
export const _internal = { SOURCES, CHOOSERS, sum };
