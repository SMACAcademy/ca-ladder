/**
 * Q19 templates on frequency distributions and their graphs (c5, c6): class marks, widths and
 * boundaries, relative and cumulative frequencies, frequencies recovered from cumulative tables,
 * histogram heights for unequal classes, the ends of a frequency polygon, the points of an ogive, and
 * values read from an ogive by straight-line interpolation. Each verify reads the printed table and
 * recomputes the answer by another route.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  COUNT,
  PERCENT,
  VALUE,
  answerText,
  cast,
  classText,
  count,
  cumulative,
  err,
  exclusiveClasses,
  humpFrequencies,
  mcqMeta,
  near,
  numericMcq,
  pct,
  plain,
  readClass,
  readNumber,
  rowsOf,
  shows,
  textMcq,
  withRetries,
  type Cast,
  type Klass,
  type McqBody,
} from './Q19.shared';

// ---------------------------------------------------------------- shared pieces

interface Variable {
  head: string;
  noun: string;
  /** The measured quantity on its own, as in 'the weight below which'. */
  quantity: string;
  units: string;
  what: (n: number, c: Cast) => string;
  starts: number[];
  widths: number[];
}

export const VARIABLES: Variable[] = [
  { head: 'Marks', noun: 'marks', quantity: 'mark', units: 'students', what: (n, c) => `the marks of ${count(n)} students of a college in ${c.town} in a test`, starts: [10, 20, 30], widths: [10] },
  { head: 'Daily wage (₹)', noun: 'a daily wage', quantity: 'daily wage', units: 'workers', what: (n, c) => `the daily wages, in rupees, of ${count(n)} workers at ${c.firm}`, starts: [200, 300, 400], widths: [50, 100] },
  { head: 'Weight (kg)', noun: 'a weight', quantity: 'weight', units: 'parcels', what: (n, c) => `the weights, in kg, of ${count(n)} parcels handled by ${c.firm}`, starts: [5, 10, 15], widths: [5] },
  { head: 'Age (years)', noun: 'an age', quantity: 'age', units: 'members', what: (n, c) => `the ages, in years, of ${count(n)} members of a club in ${c.town}`, starts: [15, 20, 25, 30], widths: [5, 10] },
];

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The convention for exclusive classes, shown with the table's own figures. */
const exclusive = (ks: Klass[]) =>
  `Classes include the lower limit and exclude the upper limit: a value of ${plain((ks[0] as Klass).hi)} falls in the class ${classText(ks[1] as Klass)}.`;
const STRAIGHT = 'The ogive is drawn by joining the plotted points with straight lines, so the values within a class are taken as spread evenly over it.';

const freqTable = (v: Variable, ks: Klass[], fs: number[], dp = 0) =>
  table([v.head, `Number of ${v.units}`], ks.map((k, i) => [classText(k, dp), count(fs[i] as number)]));

/** Classes and frequencies from a class-and-frequency table. */
function readFreq(q: McqQuestion): { ks: Klass[]; fs: number[] } | null {
  const ks: Klass[] = [];
  const fs: number[] = [];
  for (const r of rowsOf(q)) {
    const k = readClass(r[0]);
    if (k === null) return null;
    ks.push(k);
    fs.push(readNumber(r[1]));
  }
  return ks.length > 0 ? { ks, fs } : null;
}

/** Frequencies whose `j`-th entry is a multiple of `m`. */
function framedFrequencies(rng: Rng, n: number, j: number, m: number): number[] {
  const fs = humpFrequencies(rng, n, 4, 30);
  fs[j] = m * rng.int(Math.max(1, Math.ceil(6 / m)), Math.floor(36 / m));
  return fs;
}

// ---------------------------------------------------------------- c5: mid-value and width of a class

export const classMarkTemplate: Template<McqQuestion> = {
  ...mcqMeta('class-mark-width', 'c5', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const h = rng.pick(v.widths);
    const start = rng.pick(v.starts);
    const n = rng.int(5, 6);
    const inclusive = rng.bool();
    const ks: Klass[] = inclusive ? Array.from({ length: n }, (_, i) => ({ lo: start + i * h, hi: start + (i + 1) * h - 1 })) : exclusiveClasses(start, h, n);
    const fs = humpFrequencies(rng, n, 3, 30);
    const ask = inclusive ? rng.pick(['mid', 'width']) : 'mid';
    const j = rng.int(0, n - 1);
    const k = ks[j] as Klass;
    const mid = (k.lo + k.hi) / 2;
    const name = classText(k);
    const conventions = inclusive
      ? [`The classes are inclusive: both limits belong to the class, and the data are whole numbers.`]
      : [exclusive(ks)];
    const prompt = rich(
      ask === 'mid'
        ? `The table shows ${v.what(sum(fs), c)}. What is the mid-value (class mark) of the class ${name}?`
        : `The table shows ${v.what(sum(fs), c)}. What is the width (class interval) of each class?`,
      [freqTable(v, ks, fs)],
    );
    if (ask === 'width') {
      return numericMcq(rng, {
        prompt,
        conventions,
        hints: ['For inclusive classes, find the width from the class boundaries, or from one lower limit to the next.'],
        working: [
          { title: 'Boundaries', text: `${name} runs from ${plain(k.lo - 0.5)} to ${plain(k.hi + 0.5)}.` },
          { title: 'Width', text: `${plain(k.hi + 0.5)} − ${plain(k.lo - 0.5)} = ${h}` },
        ],
        explanation: `The width of an inclusive class is the gap between successive lower limits, ${h}, not the difference of its own limits, ${h - 1}.`,
        answer: h,
        errors: [
          err(h - 1, 'Subtracted the two limits of an inclusive class.', `The class ${name} holds ${h} whole values, from ${k.lo} to ${k.hi}; its boundaries are ${h} apart.`, true),
          err(h / 2, 'Halved the width.', 'Half the width is the distance from a boundary to the mid-value, not the width.'),
          err(k.hi + 0.5 - k.lo, 'Used the upper boundary but the lower limit.', `Both ends must be boundaries: ${plain(k.hi + 0.5)} − ${plain(k.lo - 0.5)}.`),
        ],
        format: VALUE,
      });
    }
    const errors: CommonError<number>[] = [
      err(k.lo + k.hi, 'Added the limits but did not halve the total.', 'The mid-value is half-way between the limits: their sum divided by 2.', true),
      err((k.hi - k.lo) / 2, 'Halved the difference of the limits instead of their sum.', 'That is the distance from a limit to the middle, not the middle itself.'),
      err(k.hi, 'Gave the upper limit.', 'The class mark is the middle of the class.'),
      err(k.lo, 'Gave the lower limit.', 'The class mark is the middle of the class.'),
    ];
    if (inclusive) {
      errors.push(err(k.lo + h / 2, 'Took the middle of this lower limit and the next.', `The class ends at ${k.hi}, so its middle is (${k.lo} + ${k.hi}) ÷ 2.`));
      errors.push(err(k.hi + 0.5, 'Gave the upper class boundary.', 'The class mark is the middle of the class, not its upper boundary.'));
    }
    return numericMcq(rng, {
      prompt,
      conventions,
      hints: ['Mid-value = (lower limit + upper limit) ÷ 2.'],
      working: [{ title: 'Mid-value', text: `(${plain(k.lo)} + ${plain(k.hi)}) ÷ 2 = ${plain(mid)}` }],
      explanation: `The class mark is half-way between the limits of the class: ${plain(mid)}. The class boundaries give the same middle.`,
      answer: mid,
      errors,
      format: VALUE,
    });
  }),
  verify(q) {
    const data = readFreq(q);
    if (data === null) return false;
    const { ks } = data;
    if (/mid-value/.test(q.prompt.text)) {
      const k = readClass(/the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
      // Average of the two boundaries: the middle of the class however its limits are written.
      const gap = (ks[1] as Klass).lo - (ks[0] as Klass).hi;
      return k !== null && shows(q, (k.lo - gap / 2 + (k.hi + gap / 2)) / 2);
    }
    return shows(q, (ks[1] as Klass).lo - (ks[0] as Klass).lo);
  },
};

// ---------------------------------------------------------------- c5: relative (percentage) frequency

export const relativeFrequencyTemplate: Template<McqQuestion> = {
  ...mcqMeta('relative-frequency', 'c5', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const total = rng.pick([40, 50, 80, 100, 200, 250, 400, 500]);
    const n = 5;
    const lo = Math.max(2, Math.round((0.4 * total) / n));
    const hi = Math.round((1.8 * total) / n);
    const first = Array.from({ length: n - 1 }, () => rng.int(lo, hi));
    const last = total - sum(first);
    if (last < lo || last > hi) return null;
    const fs = [...first, last];
    const ks = exclusiveClasses(rng.pick(v.starts), rng.pick(v.widths), n);
    const j = rng.int(1, n - 2);
    const f = fs[j] as number;
    const cf = sum(fs.slice(0, j + 1));
    const above = sum(fs.slice(j));
    const answer = (f * 100) / total;
    const name = classText(ks[j] as Klass);
    return numericMcq(rng, {
      prompt: rich(`The table shows ${v.what(total, c)}. What percentage of the ${v.units} fall in the class ${name}?`, [freqTable(v, ks, fs)]),
      conventions: [exclusive(ks)],
      hints: ['Relative frequency = class frequency ÷ total frequency; multiply by 100 for a percentage.'],
      working: [
        { title: 'Total', text: `${fs.map(count).join(' + ')} = ${count(total)}` },
        { title: 'Percentage', text: `${count(f)} ÷ ${count(total)} × 100 = ${pct(answer)}` },
      ],
      explanation: `${count(f)} of the ${count(total)} ${v.units} are in the class ${name}, which is ${pct(answer)}.`,
      answer,
      errors: [
        err((cf * 100) / total, 'Used the cumulative frequency up to the class.', `That counts every ${v.units.replace(/s$/, '')} below the upper limit of the class, not just those in it.`, true),
        err((above * 100) / total, 'Used the more-than cumulative frequency from the class.', 'That counts the class and every class above it.'),
        err((f * 100) / (total - f), 'Divided by the total of the other classes.', 'The relative frequency compares the class with the whole total.'),
        err(((cf - f) * 100) / total, 'Used the cumulative frequency up to the lower limit of the class.', `That counts every ${v.units.replace(/s$/, '')} in the classes below, and none in the class itself.`),
        // Both equal the answer at a total of 100, so they are left out there. The frequency itself falls below the
        // answer when the total is under 100 and above it when the total is over 100, where it is offered only below
        // 100 (a class cannot hold 100% or more of the members); f% of the total falls below the answer when the
        // total is under 100 (over 100 it can pass 100%, so it is not offered).
        ...(total === 100 || f >= 100
          ? []
          : [err(f, 'Gave the class frequency itself as the percentage.', `${count(f)} is the number of ${v.units} in the class; as a percentage of ${count(total)} it is ${count(f)} ÷ ${count(total)} × 100.`)]),
        ...(total < 100
          ? [err((f * total) / 100, `Found ${count(f)}% of the total instead of ${count(f)} as a percentage of it.`, `The share is ${count(f)} ÷ ${count(total)} × 100, not ${count(f)} × ${count(total)} ÷ 100.`)]
          : []),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const data = readFreq(q);
    const k = readClass(/the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
    if (data === null || k === null) return false;
    const at = data.ks.findIndex((x) => x.lo === k.lo && x.hi === k.hi);
    return at >= 0 && shows(q, ((data.fs[at] as number) / sum(data.fs)) * 100);
  },
};

// ---------------------------------------------------------------- c5: class boundaries of inclusive classes

const DECIMAL_WEIGHT: Variable = {
  head: 'Weight (kg)',
  noun: 'a weight',
  quantity: 'weight',
  units: 'bags',
  what: (n, c) => `the weights, in kg to one decimal place, of ${count(n)} bags of rice packed by ${c.firm}`,
  starts: [],
  widths: [],
};

const span = (a: number, b: number) => `${plain(roundTo(a, 2))} to ${plain(roundTo(b, 2))}`;

export const classBoundariesTemplate: Template<McqQuestion> = {
  ...mcqMeta('class-boundaries', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const decimal = rng.bool(0.35);
    const n = rng.int(5, 6);
    let v: Variable;
    let ks: Klass[];
    let gap: number;
    let dp: number;
    if (decimal) {
      v = DECIMAL_WEIGHT;
      const h = rng.pick([0.5, 1]);
      const start = rng.pick([2, 3, 4, 5]);
      ks = Array.from({ length: n }, (_, i) => ({ lo: roundTo(start + i * h, 1), hi: roundTo(start + (i + 1) * h - 0.1, 1) }));
      gap = 0.1;
      dp = 1;
    } else {
      v = rng.pick(VARIABLES.filter((x) => x.noun !== 'a weight'));
      const h = rng.pick(v.widths);
      const start = rng.pick(v.starts);
      ks = Array.from({ length: n }, (_, i) => ({ lo: start + i * h, hi: start + (i + 1) * h - 1 }));
      gap = 1;
      dp = 0;
    }
    const fs = humpFrequencies(rng, n, 3, 30);
    const j = rng.int(0, n - 1);
    const k = ks[j] as Klass;
    const half = gap / 2;
    const name = classText(k, dp);
    const errors: CommonError<string>[] = decimal
      ? [
          err(span(k.lo - 0.5, k.hi + 0.5), 'Adjusted by half of 1 instead of half the gap of 0.1.', 'The data are recorded to one decimal place, so the gap between classes is 0.1 and each limit moves by 0.05.', true),
          err(span(k.lo, k.hi), 'Took the class limits as the boundaries.', 'Inclusive classes leave a gap between them; the boundaries close it.'),
          err(span(k.lo, k.hi + gap), 'Kept the lower limit and took the next class’s lower limit as the upper boundary.', 'Both ends move by half the gap.'),
          err(span(k.lo - gap, k.hi + gap), 'Moved each limit by the whole gap.', 'Each limit moves by half the gap, so neighbouring classes meet exactly.'),
        ]
      : [
          err(span(k.lo, k.hi), 'Took the class limits as the boundaries.', 'Inclusive classes leave a gap of 1 between them; the boundaries close it.', true),
          err(span(k.lo - 1, k.hi + 1), 'Moved each limit by the whole gap of 1.', 'Each limit moves by half the gap, 0.5, so neighbouring classes meet exactly.'),
          err(span(k.lo, k.hi + 1), 'Kept the lower limit and took the next class’s lower limit as the upper boundary.', 'Both ends move by half the gap.'),
          err(span(k.lo - 0.5, k.hi), 'Adjusted only the lower limit.', 'The upper limit also moves up by half the gap.'),
        ];
    return textMcq(rng, {
      prompt: rich(`The table shows ${v.what(sum(fs), c)}, in inclusive classes. What are the class boundaries of the class ${name}?`, [freqTable(v, ks, fs, dp)]),
      conventions: [`The data are recorded to ${decimal ? 'one decimal place' : 'whole numbers'}, so each class ends ${plain(gap)} below the next class begins.`],
      hints: ['Find the gap between the upper limit of one class and the lower limit of the next.', 'Take half the gap off the lower limit and add half the gap to the upper limit.'],
      working: [
        { title: 'Gap', text: `${plain((ks[1] as Klass).lo)} − ${plain((ks[0] as Klass).hi)} = ${plain(gap)}; half the gap is ${plain(half)}` },
        { title: 'Boundaries', text: `${plain(k.lo)} − ${plain(half)} = ${plain(roundTo(k.lo - half, 2))}; ${plain(k.hi)} + ${plain(half)} = ${plain(roundTo(k.hi + half, 2))}` },
      ],
      explanation: `Moving each limit by half the gap makes the classes meet: the class ${name} runs from ${span(k.lo - half, k.hi + half)}.`,
      correct: span(k.lo - half, k.hi + half),
      errors,
    });
  }),
  verify(q) {
    const data = readFreq(q);
    const k = readClass(/the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
    if (data === null || k === null) return false;
    const gap = roundTo((data.ks[1] as Klass).lo - (data.ks[0] as Klass).hi, 6);
    const m = /^([\d.]+) to ([\d.]+)$/.exec(answerText(q));
    return m !== null && near(Number(m[1]), k.lo - gap / 2) && near(Number(m[2]), k.hi + gap / 2);
  },
};

// ---------------------------------------------------------------- c5: cumulative frequency at a boundary

export const cumulativeFrequencyTemplate: Template<McqQuestion> = {
  ...mcqMeta('cumulative-frequency', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const n = 6;
    const ks = exclusiveClasses(rng.pick(v.starts), rng.pick(v.widths), n);
    const fs = humpFrequencies(rng, n, 4, 32);
    const total = sum(fs);
    const j = rng.int(1, n - 2);
    const below = rng.bool();
    const k = ks[j] as Klass;
    const x = below ? k.hi : k.lo;
    const upTo = (i: number) => sum(fs.slice(0, i + 1));
    const from = (i: number) => sum(fs.slice(i));
    const answer = below ? upTo(j) : from(j);
    const counted = below ? ks.slice(0, j + 1) : ks.slice(j);
    const errors = below
      ? [
          err(upTo(j + 1), `Included the class that starts at ${plain(x)}.`, `Values of ${plain(x)} and above are not below ${plain(x)}.`, true),
          err(upTo(j - 1), `Left out the class that ends at ${plain(x)}.`, `Every value in the class ${classText(k)} is below ${plain(x)}.`),
          err(total - upTo(j), 'Counted from the wrong end.', `That is the number with ${v.noun} of ${plain(x)} or more.`),
          err(fs[j] as number, 'Gave the frequency of one class only.', 'Every class below the point must be added in.'),
        ]
      : [
          err(from(j + 1), `Left out the class that starts at ${plain(x)}.`, `Values of exactly ${plain(x)} and the rest of the class ${classText(k)} are ${plain(x)} or more.`, true),
          err(from(j - 1), `Included the class that ends at ${plain(x)}.`, `Every value in the class ${classText(ks[j - 1] as Klass)} is below ${plain(x)}.`),
          err(total - from(j), 'Counted from the wrong end.', `That is the number below ${plain(x)}.`),
          err(fs[j] as number, 'Gave the frequency of one class only.', 'Every class from the point upwards must be added in.'),
        ];
    return numericMcq(rng, {
      prompt: rich(
        `The table shows ${v.what(total, c)}. How many ${v.units} have ${v.noun} ${below ? `below ${plain(x)}` : `of ${plain(x)} or more`}?`,
        [freqTable(v, ks, fs)],
      ),
      conventions: [exclusive(ks)],
      hints: [below ? `Add the frequencies of every class that ends at or before ${plain(x)}.` : `Add the frequencies of every class that starts at or after ${plain(x)}.`],
      working: [{ title: below ? 'Less-than cumulative frequency' : 'More-than cumulative frequency', text: `${counted.map((kk) => classText(kk)).join(', ')}:${counted.map((kk) => count(fs[ks.indexOf(kk)] as number)).join(' + ')} = ${count(answer)}` }],
      explanation: `${count(answer)} ${v.units} have ${v.noun} ${below ? `below ${plain(x)}` : `of ${plain(x)} or more`}: this is the ${below ? 'less-than' : 'more-than'} cumulative frequency at ${plain(x)}.`,
      answer,
      errors,
      format: COUNT,
    });
  }),
  verify(q) {
    const data = readFreq(q);
    if (data === null) return false;
    const below = /below ([\d.]+)\?$/.exec(q.prompt.text);
    const above = /of ([\d.]+) or more\?$/.exec(q.prompt.text);
    const x = Number((below ?? above)?.[1]);
    // Count class by class against the point itself.
    const total = data.ks.reduce((s, k, i) => s + ((below ? k.hi <= x : k.lo >= x) ? (data.fs[i] as number) : 0), 0);
    return Number.isFinite(x) && shows(q, total);
  },
};

// ---------------------------------------------------------------- c5: class frequency from a cumulative table

const cumTable = (v: Variable, labels: string[], cfs: number[]) =>
  table([v.head, `Number of ${v.units}`], labels.map((l, i) => [l, count(cfs[i] as number)]));

export const frequencyFromCumulativeTemplate: Template<McqQuestion> = {
  ...mcqMeta('frequency-from-cumulative', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const n = 6;
    const ks = exclusiveClasses(rng.pick(v.starts), rng.pick(v.widths), n);
    const fs = humpFrequencies(rng, n, 4, 32);
    const total = sum(fs);
    const less = rng.bool();
    const j = rng.int(1, n - 2);
    const k = ks[j] as Klass;
    const f = fs[j] as number;
    let labels: string[];
    let cfs: number[];
    let errors: CommonError<number>[];
    let step: string;
    if (less) {
      const cf = [0, ...cumulative(fs)];
      labels = [`Less than ${plain((ks[0] as Klass).lo)}`, ...ks.map((kk) => `Less than ${plain(kk.hi)}`)];
      cfs = cf;
      const at = (i: number) => cf[i + 1] as number; // cumulative frequency at the upper limit of class i
      errors = [
        err(at(j), `Gave the number below ${plain(k.hi)}.`, `That counts every class below ${plain(k.hi)}, not just ${classText(k)}.`, true),
        err(at(j + 1) - at(j), 'Took the next class.', `The class ${classText(k)} lies between “Less than ${plain(k.lo)}” and “Less than ${plain(k.hi)}”.`),
        err(at(j) + at(j - 1), 'Added the two cumulative figures.', 'The class frequency is the difference between them.'),
        err(at(j - 1), `Gave the number below ${plain(k.lo)}.`, `That counts the classes below ${classText(k)}.`),
      ];
      step = `${count(at(j))} − ${count(at(j - 1))} = ${count(f)}`;
    } else {
      const ge = ks.map((_, i) => sum(fs.slice(i)));
      labels = [...ks.map((kk) => `${plain(kk.lo)} or more`), `${plain((ks[n - 1] as Klass).hi)} or more`];
      cfs = [...ge, 0];
      const at = (i: number) => cfs[i] as number; // number at or above the lower limit of class i
      errors = [
        err(at(j), `Gave the number at ${plain(k.lo)} or more.`, `That counts ${classText(k)} and every class above it.`, true),
        err(at(j - 1) - at(j), 'Took the class before.', `The class ${classText(k)} lies between “${plain(k.lo)} or more” and “${plain(k.hi)} or more”.`),
        err(at(j) + at(j + 1), 'Added the two cumulative figures.', 'The class frequency is the difference between them.'),
        err(at(j + 1), `Gave the number at ${plain(k.hi)} or more.`, `That counts the classes above ${classText(k)}.`),
      ];
      step = `${count(at(j))} − ${count(at(j + 1))} = ${count(f)}`;
    }
    return numericMcq(rng, {
      prompt: rich(`The table gives the ${less ? 'less-than' : 'more-than'} cumulative frequencies of ${v.what(total, c)}. How many ${v.units} are in the class ${classText(k)}?`, [cumTable(v, labels, cfs)]),
      conventions: [`A class such as ${classText(k)} includes ${plain(k.lo)} but not ${plain(k.hi)}.`],
      hints: ['A class frequency is the difference between two successive cumulative frequencies.'],
      working: [{ title: `Class ${classText(k)}`, text: step }],
      explanation: `The ${count(f)} ${v.units} in ${classText(k)} are the difference between the cumulative figures at ${plain(k.lo)} and ${plain(k.hi)}.`,
      answer: f,
      errors,
      format: COUNT,
    });
  }),
  verify(q) {
    const k = readClass(/in the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
    if (k === null) return false;
    const rows = rowsOf(q);
    const less = /less-than/.test(q.prompt.text);
    const valueAt = (x: number) => {
      const r = rows.find((row) => (less ? row[0] === `Less than ${plain(x)}` : row[0] === `${plain(x)} or more`));
      return r === undefined ? NaN : readNumber(r[1]);
    };
    return shows(q, less ? valueAt(k.hi) - valueAt(k.lo) : valueAt(k.lo) - valueAt(k.hi));
  },
};

// ---------------------------------------------------------------- c5: the class with the most members, from a cumulative table

export const largestClassTemplate: Template<McqQuestion> = {
  ...mcqMeta('largest-class-from-cumulative', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const n = 6;
    const ks = exclusiveClasses(rng.pick(v.starts), rng.pick(v.widths), n);
    const fs = humpFrequencies(rng, n, 4, 34);
    const max = Math.max(...fs);
    const top = fs.indexOf(max);
    if (fs.filter((f) => f === max).length !== 1 || top === n - 1) return null;
    const cf = cumulative(fs);
    const total = sum(fs);
    const half = cf.findIndex((x) => x >= total / 2);
    const name = (i: number) => classText(ks[i] as Klass);
    const slips: CommonError<string>[] = [
      err(name(n - 1), 'Picked the class with the largest cumulative frequency.', 'The last cumulative figure is always the largest; the class frequencies are the differences.', true),
      err(name(half), 'Picked the class where the cumulative frequency passes half the total.', 'That class holds the middle value, not the most values.'),
    ];
    if (top > 0) slips.push(err(name(top - 1), 'Matched each difference to the class below it.', `The difference between “Less than ${plain((ks[top] as Klass).lo)}” and “Less than ${plain((ks[top] as Klass).hi)}” belongs to ${name(top)}.`));
    slips.push(err(name(top + 1), 'Matched each difference to the class above it.', `The difference between “Less than ${plain((ks[top] as Klass).lo)}” and “Less than ${plain((ks[top] as Klass).hi)}” belongs to ${name(top)}.`));
    const usable = slips.filter((e, i) => e.value !== name(top) && slips.findIndex((x) => x.value === e.value) === i);
    if (!usable.some((e) => e.key === true)) return null;
    const labels = [`Less than ${plain((ks[0] as Klass).lo)}`, ...ks.map((k) => `Less than ${plain(k.hi)}`)];
    return textMcq(rng, {
      prompt: rich(`The table gives the less-than cumulative frequencies of ${v.what(total, c)}. Which class has the largest number of ${v.units}?`, [cumTable(v, labels, [0, ...cf])]),
      conventions: [`Classes are of equal width and include the lower limit but not the upper limit.`],
      hints: ['Turn the cumulative figures into class frequencies by taking successive differences.', 'Then pick the largest class frequency.'],
      working: [{ title: 'Class frequencies', text: ks.map((_, i) => `${name(i)}: ${count(fs[i] as number)}`).join('; ') }],
      explanation: `The differences give the class frequencies; the largest, ${count(max)}, belongs to ${name(top)}.`,
      correct: name(top),
      errors: usable.slice(0, 4),
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const bounds = rows.map((r) => readNumber(r[0]));
    const cfs = rows.map((r) => readNumber(r[1]));
    let best = -1;
    let bestF = -1;
    let ties = 0;
    for (let i = 1; i < rows.length; i++) {
      const f = (cfs[i] as number) - (cfs[i - 1] as number);
      if (f > bestF) {
        bestF = f;
        best = i;
        ties = 1;
      } else if (f === bestF) ties += 1;
    }
    return ties === 1 && answerText(q) === `${plain(bounds[best - 1] as number)}–${plain(bounds[best] as number)}`;
  },
};

// ---------------------------------------------------------------- c6: histogram heights for unequal classes

const WIDTH_PATTERNS = [
  [1, 1, 2, 2, 4],
  [1, 1, 1, 2, 3],
  [1, 2, 2, 3, 2],
  [2, 1, 1, 2, 4],
  [1, 1, 2, 4, 2],
];

function unequalClasses(rng: Rng, v: Variable): { ks: Klass[]; b: number; mult: number[] } {
  const b = rng.pick(v.widths);
  const mult = rng.pick(WIDTH_PATTERNS);
  let lo = rng.pick(v.starts);
  const ks = mult.map((m) => {
    const k = { lo, hi: lo + m * b };
    lo = k.hi;
    return k;
  });
  return { ks, b, mult };
}

export const frequencyDensityTemplate: Template<McqQuestion> = {
  ...mcqMeta('histogram-unequal-height', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const { ks, b, mult } = unequalClasses(rng, v);
    const fs = mult.map((m) => m * rng.int(2, 16));
    const wide = mult.map((m, i) => (m > 1 ? i : -1)).filter((i) => i >= 0);
    const j = rng.pick(wide);
    const k = ks[j] as Klass;
    const h = k.hi - k.lo;
    const f = fs[j] as number;
    const answer = (f * b) / h;
    const prev = ks[j - 1];
    const errors: CommonError<number>[] = [
      err(f, 'Drew the bar to the class frequency.', `With unequal classes the area, not the height, must match the frequency; a class ${h / b} times as wide needs a bar ${h / b} times lower.`, true),
      err((f * h) / b, 'Multiplied by the width ratio instead of dividing.', 'A wider class spreads its frequency over more width, so its height comes down.'),
      err(f / h, `Gave the frequency per single unit, not per ${plain(b)}.`, `The heights are taken per class width of ${plain(b)}.`),
    ];
    if (prev !== undefined) errors.push(err((f * b) / (prev.hi - prev.lo), 'Scaled by the width of the class before.', `The class ${classText(k)} is ${plain(h)} wide.`));
    return numericMcq(rng, {
      prompt: rich(`The table shows ${v.what(sum(fs), c)}. The classes are of unequal width. In a correctly drawn histogram, what is the height of the bar for the class ${classText(k)}?`, [freqTable(v, ks, fs)]),
      conventions: [`Heights are shown as the number of ${v.units} per class width of ${plain(b)}, the narrowest width.`, `Classes include the lower limit and exclude the upper limit.`],
      hints: ['In a histogram the area of each bar stands for the class frequency.', `Height = frequency × ${plain(b)} ÷ class width.`],
      working: [
        { title: 'Width', text: `${plain(k.hi)} − ${plain(k.lo)} = ${plain(h)}` },
        { title: 'Height', text: `${count(f)} × ${plain(b)} ÷ ${plain(h)} = ${plain(answer)}` },
      ],
      explanation: `The class ${classText(k)} is ${h / b} times the narrowest width, so its ${count(f)} ${v.units} are spread to a height of ${plain(answer)}.`,
      answer,
      errors,
      format: VALUE,
    });
  }),
  verify(q) {
    const data = readFreq(q);
    const k = readClass(/the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
    if (data === null || k === null) return false;
    const narrowest = Math.min(...data.ks.map((x) => x.hi - x.lo));
    const at = data.ks.findIndex((x) => x.lo === k.lo && x.hi === k.hi);
    // Frequency density times the narrowest width.
    return at >= 0 && shows(q, ((data.fs[at] as number) / (k.hi - k.lo)) * narrowest);
  },
};

// ---------------------------------------------------------------- c6: where a frequency polygon meets the axis

export const polygonEndsTemplate: Template<McqQuestion> = {
  ...mcqMeta('polygon-ends', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const h = rng.pick(v.widths);
    const start = rng.pick(v.starts.filter((s) => s >= h));
    const n = rng.int(5, 6);
    const ks = exclusiveClasses(start, h, n);
    const fs = humpFrequencies(rng, n, 3, 30);
    const first = ks[0] as Klass;
    const last = ks[n - 1] as Klass;
    const pair = (a: number, b: number) => `${plain(a)} and ${plain(b)}`;
    const left = first.lo - h / 2;
    const right = last.hi + h / 2;
    return textMcq(rng, {
      prompt: rich(`The table shows ${v.what(sum(fs), c)}. A frequency polygon is drawn and closed on the horizontal axis. At which two values does it meet the axis?`, [freqTable(v, ks, fs)]),
      conventions: [exclusive(ks)],
      hints: ['The polygon joins the points plotted at the mid-values of the classes.', 'It is closed by adding an empty class at each end and joining to its mid-value on the axis.'],
      working: [
        { title: 'Empty class below', text: `${classText({ lo: first.lo - h, hi: first.lo })}, mid-value ${plain(left)}` },
        { title: 'Empty class above', text: `${classText({ lo: last.hi, hi: last.hi + h })}, mid-value ${plain(right)}` },
      ],
      explanation: `The polygon is brought down to the axis at the mid-values of the empty classes just outside the table: ${pair(left, right)}.`,
      correct: pair(left, right),
      errors: [
        err(pair(first.lo, last.hi), 'Closed the polygon at the outer class boundaries.', 'It is closed at the mid-values of the empty classes next to the first and last classes.', true),
        err(pair((first.lo + first.hi) / 2, (last.lo + last.hi) / 2), 'Stopped at the first and last mid-values.', 'Those points are at the heights of the first and last frequencies, not on the axis.'),
        err(pair(first.lo - h, last.hi + h), 'Went a whole class beyond the outer boundaries.', 'The polygon meets the axis at the middle of each empty class, half a class beyond the boundaries.'),
      ],
    });
  }),
  verify(q) {
    const data = readFreq(q);
    if (data === null) return false;
    const mids = data.ks.map((k) => (k.lo + k.hi) / 2);
    const step = (mids[1] as number) - (mids[0] as number);
    // One step of mid-values beyond each end.
    return answerText(q) === `${plain((mids[0] as number) - step)} and ${plain((mids[mids.length - 1] as number) + step)}`;
  },
};

// ---------------------------------------------------------------- c6: the point an ogive plots for a class

export const ogivePointTemplate: Template<McqQuestion> = {
  ...mcqMeta('ogive-point', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const n = 6;
    const ks = exclusiveClasses(rng.pick(v.starts), rng.pick(v.widths), n);
    const fs = humpFrequencies(rng, n, 4, 30);
    const j = rng.int(1, n - 2);
    const k = ks[j] as Klass;
    const less = rng.bool();
    const le = sum(fs.slice(0, j + 1));
    const ge = sum(fs.slice(j));
    const f = fs[j] as number;
    const mid = (k.lo + k.hi) / 2;
    const pt = (x: number, y: number) => `(${plain(x)}, ${count(y)})`;
    const errors = less
      ? [
          err(pt(k.lo, le), 'Plotted against the lower boundary.', `“Less than” counts are complete only at the upper boundary of the class, ${plain(k.hi)}.`, true),
          err(pt(k.hi, f), 'Plotted the class frequency instead of the cumulative frequency.', 'An ogive plots running totals.'),
          err(pt(mid, le), 'Plotted against the mid-value.', 'Mid-values are used for a frequency polygon; an ogive uses class boundaries.'),
          err(pt(k.hi, ge), 'Used the more-than cumulative frequency.', 'A less-than ogive plots the number below each upper boundary.'),
        ]
      : [
          err(pt(k.hi, ge), 'Plotted against the upper boundary.', `“Or more” counts start from the lower boundary of the class, ${plain(k.lo)}.`, true),
          err(pt(k.lo, f), 'Plotted the class frequency instead of the cumulative frequency.', 'An ogive plots running totals.'),
          err(pt(mid, ge), 'Plotted against the mid-value.', 'Mid-values are used for a frequency polygon; an ogive uses class boundaries.'),
          err(pt(k.lo, le), 'Used the less-than cumulative frequency.', 'A more-than ogive plots the number at or above each lower boundary.'),
        ];
    const correct = less ? pt(k.hi, le) : pt(k.lo, ge);
    return textMcq(rng, {
      prompt: rich(`The table shows ${v.what(sum(fs), c)}. A ${less ? 'less-than' : 'more-than'} ogive is drawn. Which point is plotted for the class ${classText(k)}?`, [freqTable(v, ks, fs)]),
      conventions: [exclusive(ks), 'Points are written as (value on the horizontal axis, cumulative frequency).'],
      hints: [less ? 'A less-than ogive plots each class’s running total against its upper boundary.' : 'A more-than ogive plots the number at or above each lower boundary against that boundary.'],
      working: [
        less
          ? { title: 'Less-than cumulative frequency', text: `${fs.slice(0, j + 1).map(count).join(' + ')} = ${count(le)}, plotted at ${plain(k.hi)}` }
          : { title: 'More-than cumulative frequency', text: `${fs.slice(j).map(count).join(' + ')} = ${count(ge)}, plotted at ${plain(k.lo)}` },
      ],
      explanation: `The point is ${correct}: ${less ? `${count(le)} ${v.units} lie below ${plain(k.hi)}` : `${count(ge)} ${v.units} have ${v.noun} of ${plain(k.lo)} or more`}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const data = readFreq(q);
    const k = readClass(/the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
    if (data === null || k === null) return false;
    const less = /A less-than ogive/.test(q.prompt.text);
    const x = less ? k.hi : k.lo;
    const y = data.ks.reduce((s, kk, i) => s + ((less ? kk.hi <= x : kk.lo >= x) ? (data.fs[i] as number) : 0), 0);
    return answerText(q) === `(${plain(x)}, ${count(y)})`;
  },
};

// ---------------------------------------------------------------- c6: reading a count from the ogive

const FRACTIONS: [number, number][] = [
  [0.2, 5],
  [0.4, 5],
  [0.6, 5],
  [0.8, 5],
  [0.25, 4],
  [0.75, 4],
];

export const ogiveCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('ogive-read-count', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const n = 6;
    const h = rng.pick(v.widths);
    const ks = exclusiveClasses(rng.pick(v.starts), h, n);
    const j = rng.int(1, n - 1);
    const [t, m] = rng.pick(FRACTIONS);
    if (!isWhole(2 * t * h)) return null;
    const fs = framedFrequencies(rng, n, j, m);
    const k = ks[j] as Klass;
    const x = k.lo + t * h;
    const before = sum(fs.slice(0, j));
    const f = fs[j] as number;
    const answer = before + t * f;
    return numericMcq(rng, {
      prompt: rich(`The table shows ${v.what(sum(fs), c)}. A less-than ogive is drawn from it. Read from the ogive the number of ${v.units} with ${v.noun} below ${plain(x)}.`, [freqTable(v, ks, fs)]),
      conventions: [exclusive(ks), STRAIGHT],
      hints: [`Find the number below ${plain(k.lo)}, the start of the class that holds ${plain(x)}.`, `${plain(x)} is ${plain(t)} of the way through that class, so add ${plain(t)} of its frequency.`],
      working: [
        { title: `Below ${plain(k.lo)}`, text: j > 1 ? `${fs.slice(0, j).map(count).join(' + ')} = ${count(before)}` : `${count(before)}, all in the first class` },
        { title: 'Part of the class', text: `(${plain(x)} − ${plain(k.lo)}) ÷ ${plain(h)} × ${count(f)} = ${plain(t)} × ${count(f)} = ${count(t * f)}` },
        { title: 'Reading', text: `${count(before)} + ${count(t * f)} = ${count(answer)}` },
      ],
      explanation: `On the straight segment from (${plain(k.lo)}, ${count(before)}) to (${plain(k.hi)}, ${count(before + f)}), the value ${plain(x)} reads ${count(answer)}.`,
      answer,
      errors: [
        err(before + (1 - t) * f, 'Measured the part of the class from its upper end.', `${plain(x)} is ${plain(x - k.lo)} above the lower boundary ${plain(k.lo)}, so ${plain(t)} of the class lies below it.`, true),
        err(before, 'Read only up to the start of the class.', `Part of the class ${classText(k)} also lies below ${plain(x)}.`),
        err(before + f, 'Counted the whole class.', `Only the part of ${classText(k)} below ${plain(x)} counts.`),
        err(t * f, 'Left out the classes below.', `Every ${v.units.replace(/s$/, '')} in the earlier classes is also below ${plain(x)}.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const data = readFreq(q);
    const x = Number(/below ([\d.]+)\.$/.exec(q.prompt.text)?.[1]);
    if (data === null || !Number.isFinite(x)) return false;
    // Walk the ogive point by point and interpolate on the segment that spans x.
    let run = 0;
    for (let i = 0; i < data.ks.length; i++) {
      const k = data.ks[i] as Klass;
      const f = data.fs[i] as number;
      if (x < k.hi) return shows(q, run + (f * (x - k.lo)) / (k.hi - k.lo));
      run += f;
    }
    return false;
  },
};

// ---------------------------------------------------------------- c6: reading a value from the ogive

export const ogiveValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('ogive-read-value', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const n = 6;
    const h = rng.pick(v.widths);
    const ks = exclusiveClasses(rng.pick(v.starts), h, n);
    const j = rng.int(1, n - 1);
    const [t, m] = rng.pick(FRACTIONS);
    if (!isWhole(2 * t * h)) return null;
    const fs = framedFrequencies(rng, n, j, m);
    const cf = cumulative(fs);
    const total = sum(fs);
    const k = ks[j] as Klass;
    const before = cf[j - 1] as number;
    const f = fs[j] as number;
    const target = before + t * f;
    const answer = k.lo + t * h;
    const labels = [`Less than ${plain((ks[0] as Klass).lo)}`, ...ks.map((kk) => `Less than ${plain(kk.hi)}`)];
    return numericMcq(rng, {
      prompt: rich(
        `The table gives the less-than cumulative frequencies of ${v.what(total, c)}. A less-than ogive is drawn from it. Read from the ogive the ${v.quantity} below which ${count(target)} of the ${v.units} lie.`,
        [cumTable(v, labels, [0, ...cf])],
      ),
      conventions: [STRAIGHT],
      hints: [`Find the two plotted points whose cumulative frequencies lie either side of ${count(target)}.`, 'Move along the straight segment between them in proportion.'],
      working: [
        { title: 'Segment', text: `From (${plain(k.lo)}, ${count(before)}) to (${plain(k.hi)}, ${count(before + f)}): the class ${classText(k)} holds ${count(f)}.` },
        { title: 'Value', text: `${plain(k.lo)} + (${count(target)} − ${count(before)}) ÷ ${count(f)} × ${plain(h)} = ${plain(answer)}` },
      ],
      explanation: `${count(target)} lies ${plain(t)} of the way from ${count(before)} to ${count(before + f)}, so the value is ${plain(t)} of the way through ${classText(k)}: ${plain(answer)}.`,
      answer,
      errors: [
        err(k.hi - t * h, 'Measured the part of the class from its upper end.', `${count(target - before)} more ${v.units} are counted from the lower boundary ${plain(k.lo)} upwards.`, true),
        err(k.lo + ((target - before) / (cf[j] as number)) * h, 'Divided by the cumulative frequency instead of the class frequency.', `Only the ${count(f)} ${v.units} of the class are spread over it.`),
        err(k.lo, 'Stopped at the lower boundary of the class.', `Only ${count(before)} lie below ${plain(k.lo)}; ${count(target)} is further along.`),
        err(k.lo + (target / f) * h, 'Did not take off the number below the class.', `${count(before)} ${v.units} lie below ${plain(k.lo)} already.`),
      ],
      format: VALUE,
    });
  }),
  verify(q) {
    const target = readNumber(/below which ([\d,]+) of/.exec(q.prompt.text)?.[1]);
    const rows = rowsOf(q);
    const xs = rows.map((r) => readNumber(r[0]));
    const ys = rows.map((r) => readNumber(r[1]));
    for (let i = 1; i < rows.length; i++) {
      const y0 = ys[i - 1] as number;
      const y1 = ys[i] as number;
      if (target > y0 && target <= y1) {
        const x0 = xs[i - 1] as number;
        const x1 = xs[i] as number;
        return shows(q, x0 + ((x1 - x0) * (target - y0)) / (y1 - y0));
      }
    }
    return false;
  },
};

// ---------------------------------------------------------------- c6: the tallest bar of a histogram with unequal classes

export const tallestBarTemplate: Template<McqQuestion> = {
  ...mcqMeta('histogram-tallest-bar', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(VARIABLES);
    const c = cast(rng);
    const { ks, b } = unequalClasses(rng, v);
    const fs = ks.map(() => rng.int(4, 40));
    const widths = ks.map((k) => k.hi - k.lo);
    const density = fs.map((f, i) => f / (widths[i] as number));
    const argmax = (xs: number[]) => {
      const m = Math.max(...xs);
      return xs.filter((x) => Math.abs(x - m) < 1e-9).length === 1 ? xs.findIndex((x) => Math.abs(x - m) < 1e-9) : -1;
    };
    const best = argmax(density);
    const most = argmax(fs);
    const area = argmax(fs.map((f, i) => f * (widths[i] as number)));
    const widest = argmax(widths);
    if (best < 0 || most < 0 || most === best) return null;
    const name = (i: number) => classText(ks[i] as Klass);
    const errors: CommonError<string>[] = [err(name(most), 'Picked the class with the largest frequency.', 'With unequal classes the bar height is the frequency per unit of width, so a wide class with many members can still be low.', true)];
    if (area >= 0) errors.push(err(name(area), 'Multiplied each frequency by its width instead of dividing.', 'Height = frequency ÷ width (scaled to a standard width); multiplying favours the wide classes.'));
    if (widest >= 0) errors.push(err(name(widest), 'Picked the widest class.', 'A wide class spreads its members thinly, which lowers its bar.'));
    errors.push(err(name(fs.indexOf(Math.min(...fs))), 'Picked the class with the fewest members.', 'A class with few members has a low bar unless it is very narrow.'));
    const distinct = errors.filter((e, i) => e.value !== name(best) && errors.findIndex((x) => x.value === e.value) === i);
    return textMcq(rng, {
      prompt: rich(`The table shows ${v.what(sum(fs), c)}. The classes are of unequal width. In a correctly drawn histogram, which class has the tallest bar?`, [freqTable(v, ks, fs)]),
      conventions: ['In the histogram the area of each bar is in proportion to the class frequency.', 'Classes include the lower limit and exclude the upper limit.'],
      hints: ['Divide each frequency by its class width.', 'The tallest bar belongs to the largest frequency per unit of width.'],
      working: [{ title: `Frequency per width of ${plain(b)}`, text: ks.map((k, i) => `${classText(k)}: ${plain(((fs[i] as number) * b) / (widths[i] as number))}`).join('; ') }],
      explanation: `${name(best)} has the most ${v.units} per unit of width, so its bar is the tallest even though ${name(most)} has more ${v.units}.`,
      correct: name(best),
      errors: distinct.slice(0, 3),
    });
  }),
  verify(q) {
    const data = readFreq(q);
    if (data === null) return false;
    const heights = data.ks.map((k, i) => (data.fs[i] as number) / (k.hi - k.lo));
    const top = Math.max(...heights);
    const winners = data.ks.filter((_, i) => Math.abs((heights[i] as number) - top) < 1e-9);
    return winners.length === 1 && answerText(q) === classText(winners[0] as Klass);
  },
};
