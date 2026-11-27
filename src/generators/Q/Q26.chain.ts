/**
 * Q26 working with index series (c6): percentage change between two index values, chain indices
 * from link relatives, link relatives from a fixed-base series, shifting the base, splicing two
 * series and a chain index on a later base. Each verify reads the printed series and works by a
 * different route (year-by-year ratios, or the answer put back into the series).
 */
import type { CommonError, McqQuestion, WorkingStep } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  BASE_100,
  INDEX,
  INDEX_2DP,
  PERCENT,
  PERCENT_2DP,
  TOWNS,
  KEEPERS,
  err,
  idx,
  mcqMeta,
  numericMcq,
  person,
  readNumber,
  roundSafe,
  shows,
  sum,
  withRetries,
  type McqBody,
} from './Q26.shared';
import type { Rng } from '../rng';

const SERIES = [
  'consumer price index for industrial workers in',
  'wholesale price index of farm goods in',
  'index of retail food prices in',
  'cost of living index for teachers in',
  'price index of building materials in',
] as const;

/** 'the consumer price index for industrial workers in Hosapete' */
function seriesName(rng: Rng): string {
  return `the ${rng.pick(SERIES)} ${rng.pick(TOWNS)}`;
}

/** Consecutive years ending no later than this year. */
function years(rng: Rng, n: number): number[] {
  const first = rng.int(2014, 2026 - n + 1);
  return Array.from({ length: n }, (_, i) => first + i);
}

/** Cells of the row whose first cell matches `label`, read as numbers ('—' reads as NaN). */
function rowOf(q: McqQuestion, label: RegExp): number[] {
  const row = q.prompt.tables?.[0]?.rows.find((r) => label.test(r[0] ?? '')) ?? [];
  return row.slice(1).map(readNumber);
}
/** Year headings of table 0 (after the first column). */
function headYears(q: McqQuestion): number[] {
  return (q.prompt.tables?.[0]?.head ?? []).slice(1).map(readNumber);
}

// ---------------------------------------------------------------- c6: percentage change between two index values

export const pointsVsPercentTemplate: Template<McqQuestion> = {
  ...mcqMeta('percent-change-from-indices', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [b, a, c] = (() => {
      const y = years(rng, 8);
      return [y[0] as number, y[rng.int(2, 4)] as number, y[7] as number];
    })();
    // The earlier index may sit below the base (prices fell after it) or above it.
    const ia = rng.bool(0.35) ? rng.int(80, 94) : rng.int(110, 180);
    const ic = ia + rng.int(6, 40);
    const answer = roundSafe(((ic - ia) / ia) * 100, 2);
    if (answer === null) return null;
    const name = seriesName(rng);
    const text = rng.pick([
      `On base ${b} = 100, ${name} was ${ia} in ${a} and ${ic} in ${c}. By what percentage did prices rise from ${a} to ${c}?`,
      `${person(rng)} reads that ${name} rose from ${ia} in ${a} to ${ic} in ${c} (base ${b} = 100). What was the percentage rise in prices between those two years?`,
      `For ${rng.pick(KEEPERS)}: ${name} stood at ${ia} in ${a} and at ${ic} in ${c}, base ${b}. Find the percentage increase in prices from ${a} to ${c}.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [BASE_100, PERCENT_2DP],
      hints: ['A rise in index points is not a percentage rise unless the earlier index is 100.', 'Percentage rise = rise in points ÷ earlier index × 100.'],
      working: [
        { title: 'Rise in points', text: `${ic} − ${ia} = ${ic - ia}` },
        { title: 'Percentage rise', text: `${ic - ia} ÷ ${ia} × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `The rise of ${ic - ia} points is measured against the ${a} index of ${ia}: ${answer.toFixed(2)}%.`,
      answer,
      errors: [
        err(ic - ia, 'Took the rise in index points as the percentage rise.', `Points equal percent only from the base year; from ${a} the rise is measured against ${ia}.`, true),
        err(((ic - ia) / ic) * 100, 'Measured the rise against the later index.', 'A percentage change is measured against the starting value.'),
        err(ic - 100, 'Measured the rise from the base year.', `The question asks for the rise from ${a}, not from ${b}.`),
        err((100 * ic) / ia, `Gave the ${c} index on base ${a} instead of the change.`, 'The percentage rise is that figure less 100.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const [ia = NaN, ic = NaN] = [...q.prompt.text.matchAll(/\b(\d{2,3})\b/g)].map((m) => Number(m[1])).filter((n) => n !== 100);
    return shows(q, (ic / ia - 1) * 100);
  },
};

// ---------------------------------------------------------------- c6: chain index from link relatives

const LINKS = [92, 94, 95, 96, 98, 102, 104, 105, 106, 108, 110, 112, 115, 118, 120];

function linkTable(ys: number[], links: number[]) {
  return table(['Year', ...ys.map(String)], [['Link relative', '—', ...links.map((l) => idx(l))]]);
}

export const chainFromLinksTemplate: Template<McqQuestion> = {
  ...mcqMeta('chain-from-link-relatives', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const ys = years(rng, 5);
    const links = ys.slice(1).map(() => rng.pick(LINKS));
    const upto = rng.int(3, 4); // index into ys of the target year
    const used = links.slice(0, upto);
    const chain = used.reduce((c, l) => (c * l) / 100, 100);
    const answer = roundSafe(chain, 2);
    if (answer === null) return null;
    const target = ys[upto] as number;
    const text = rng.pick([
      `The link relatives of ${seriesName(rng)} are given below. Find the chain index for ${target} with ${ys[0]} = 100.`,
      `${person(rng)} has each year’s price as a percentage of the year before (link relatives). What is the chain-base index for ${target}, taking ${ys[0]} as 100?`,
      `For ${rng.pick(KEEPERS)}, convert the link relatives below into a chain index and give its value for ${target} (${ys[0]} = 100).`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [linkTable(ys, links)]),
      conventions: [BASE_100, 'A link relative is the year’s figure as a percentage of the year before.', INDEX_2DP],
      hints: ['Chain index for a year = link relative of the year × chain index of the year before ÷ 100.', `Start from ${ys[0]} = 100 and chain forward one year at a time.`],
      working: used.map((l, i) => {
        const before = used.slice(0, i).reduce((c, x) => (c * x) / 100, 100);
        return { title: String(ys[i + 1]), text: `${idx(before)} × ${idx(l)} ÷ 100 = ${idx((before * l) / 100)}` };
      }),
      explanation: `Multiplying the link relatives in turn from ${ys[0]} = 100 gives ${idx(answer)} for ${target}.`,
      answer,
      errors: [
        err(100 + sum(used.map((l) => l - 100)), 'Added the yearly percentage changes.', 'Each year’s change is on the level of the year before, so the links multiply.', true),
        err(sum(used) / used.length, 'Averaged the link relatives.', 'The chain index builds up the changes; it is not their average.'),
        err(used[used.length - 1] as number, `Gave the link relative of ${target}.`, `That compares ${target} with the year before only, not with ${ys[0]}.`),
        err(links.reduce((c, l) => (c * l) / 100, 100), 'Chained every link in the table.', `The question asks for ${target}; links after it do not count.`),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const ys = headYears(q);
    const links = rowOf(q, /Link/);
    const target = Number(/index for (\d{4})|value for (\d{4})|index for (\d{4})/.exec(q.prompt.text)?.slice(1).find((s) => s !== undefined));
    // Product of the ratios as logs, from the year after the first to the target year.
    let logSum = 0;
    for (let i = 1; i < ys.length && (ys[i] as number) <= target; i++) logSum += Math.log((links[i] as number) / 100);
    return shows(q, 100 * Math.exp(logSum));
  },
};

// ---------------------------------------------------------------- c6: link relative from a fixed-base series

/** A fixed-base series of whole numbers starting at 100 in the first year. */
function fixedSeries(rng: Rng, n: number, lo = 0.95, hi = 1.15): number[] {
  const out = [100];
  for (let i = 1; i < n; i++) {
    const prev = out[i - 1] as number;
    let next = Math.round(prev * (lo + (hi - lo) * rng.next()));
    if (next === prev) next += 3;
    out.push(next);
  }
  return out;
}

export const linkFromFixedTemplate: Template<McqQuestion> = {
  ...mcqMeta('link-relative-from-fixed-base', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const ys = years(rng, 5);
    const series = fixedSeries(rng, 5, 1.0, 1.18);
    const t = rng.int(3, 4);
    const now = series[t] as number;
    const before = series[t - 1] as number;
    if (before < 110) return null;
    const answer = roundSafe((100 * now) / before, 2);
    if (answer === null) return null;
    const text = rng.pick([
      `${seriesName(rng).replace(/^the /, 'The ')} is given below on base ${ys[0]} = 100. Find the link relative for ${ys[t]}.`,
      `${person(rng)} has a fixed-base index series (base ${ys[0]} = 100). What is the link relative of ${ys[t]}, that is, ${ys[t]} as a percentage of ${ys[t - 1]}?`,
      `For ${rng.pick(KEEPERS)}, convert the fixed-base index below into a link relative for ${ys[t]}.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Year', ...ys.map(String)], [[`Index (base ${ys[0]})`, ...series.map(String)]])]),
      conventions: [BASE_100, 'A link relative is the year’s figure as a percentage of the year before.', INDEX_2DP],
      hints: ['Link relative = this year’s index ÷ last year’s index × 100.'],
      working: [{ title: `Link relative ${ys[t]}`, text: `${now} ÷ ${before} × 100 = ${idx(answer)}` }],
      explanation: `${ys[t]} stands at ${idx(answer)}% of ${ys[t - 1]}, so its link relative is ${idx(answer)}.`,
      answer,
      errors: [
        err(now - before + 100, 'Added the rise in points to 100.', `The rise of ${now - before} points is on ${before}, not on 100.`, true),
        err((100 * before) / now, 'Put last year’s index on top.', 'The link relative is this year over last year.'),
        err(now, 'Gave the fixed-base index.', `That compares ${ys[t]} with ${ys[0]}, not with the year before.`),
        err((100 * now) / (series[t - 2] as number), 'Compared with two years before.', 'A link relative compares each year with the one just before it.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const ys = headYears(q);
    const series = rowOf(q, /^Index/);
    const year = Number(/relative (?:for|of) (\d{4})/.exec(q.prompt.text)?.[1]);
    const i = ys.indexOf(year);
    // The percentage rise over last year, plus 100.
    return shows(q, 100 + (((series[i] as number) - (series[i - 1] as number)) / (series[i - 1] as number)) * 100);
  },
};

// ---------------------------------------------------------------- c6: shifting the base

export const baseShiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('shift-the-base', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const ys = years(rng, 6);
    const old = ys[0] as number;
    const shown = ys.slice(1);
    const series = fixedSeries(rng, 6, 1.02, 1.14).slice(1);
    const nb = rng.int(0, 2);
    const target = rng.pick([3, 4].filter((i) => i !== nb));
    const iNew = series[nb] as number;
    const iT = series[target] as number;
    const answer = roundSafe((100 * iT) / iNew, 2);
    if (answer === null) return null;
    const text = rng.pick([
      `${seriesName(rng).replace(/^the /, 'The ')} is published on base ${old} = 100. Shift the base to ${shown[nb]} = 100 and give the index for ${shown[target]}.`,
      `${person(rng)} wants the series below on base ${shown[nb]} = 100 instead of ${old} = 100. What does the ${shown[target]} index become?`,
      `For ${rng.pick(KEEPERS)}, restate the index below with ${shown[nb]} as the base year. What is the new index for ${shown[target]}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Year', ...shown.map(String)], [[`Index (base ${old})`, ...series.map(String)]])]),
      conventions: [BASE_100, INDEX_2DP],
      hints: ['Divide every index by the index of the new base year and multiply by 100.', 'The new base year then reads 100.'],
      working: [{ title: `${shown[target]} on base ${shown[nb]}`, text: `${iT} ÷ ${iNew} × 100 = ${idx(answer)}` }],
      explanation: `On the new base ${shown[nb]} reads 100, and ${shown[target]} reads ${iT} ÷ ${iNew} × 100 = ${idx(answer)}.`,
      answer,
      errors: [
        err(iT - iNew + 100, `Subtracted the ${shown[nb]} index and added 100.`, 'Shifting the base rescales the series by division; points do not carry across bases.', true),
        err((100 * iNew) / iT, 'Divided the new base year’s index by the year’s index.', 'The year’s own index goes on top.'),
        err(iT, 'Left the index on the old base.', `The question asks for the index with ${shown[nb]} = 100.`),
        err((iT * iNew) / 100, 'Multiplied by the new base year’s index.', 'To make the new base year read 100, divide by its index.'),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const ys = headYears(q);
    const series = rowOf(q, /^Index/);
    const nb = Number(/(?:base to|below on base|with) (\d{4})/.exec(q.prompt.text)?.[1]);
    const target = Number(/index for (\d{4})|the (\d{4}) index/.exec(q.prompt.text)?.slice(1).find((s) => s !== undefined));
    const iNew = series[ys.indexOf(nb)] as number;
    const iT = series[ys.indexOf(target)] as number;
    // Rescale the whole series so the new base reads 100, then read the target year.
    const scaled = series.map((v) => (v / iNew) * 100);
    return shows(q, scaled[ys.indexOf(target)] as number) && shows(q, (iT * 100) / iNew);
  },
};

// ---------------------------------------------------------------- c6: splicing two series

export const spliceTemplate: Template<McqQuestion> = {
  ...mcqMeta('splice-two-series', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const ys = years(rng, 6);
    const o = rng.int(2, 3); // the year the new series starts at 100
    const oldBase = (ys[0] as number) - rng.int(2, 6);
    const oldSeries = ys.slice(0, o + 1).map(() => 0);
    oldSeries[0] = rng.int(120, 160);
    for (let i = 1; i <= o; i++) oldSeries[i] = Math.round((oldSeries[i - 1] as number) * (1.03 + 0.1 * rng.next()));
    const newSeries = ys.slice(o).map(() => 0);
    newSeries[0] = 100;
    for (let i = 1; i < newSeries.length; i++) newSeries[i] = Math.round((newSeries[i - 1] as number) * (1.02 + 0.08 * rng.next()));
    const forward = rng.bool();
    const linkOld = oldSeries[o] as number;
    const rows = [
      [`Old series (base ${oldBase})`, ...ys.map((_, i) => (i <= o ? String(oldSeries[i]) : '—'))],
      [`New series (base ${ys[o]})`, ...ys.map((_, i) => (i >= o ? String(newSeries[i - o]) : '—'))],
    ];
    let answer: number | null;
    let text: string;
    let errors: CommonError<number>[];
    let working: WorkingStep[];
    if (forward) {
      const t = rng.int(o + 1, ys.length - 1);
      const v = newSeries[t - o] as number;
      answer = roundSafe((v * linkOld) / 100, 2);
      text = rng.pick([
        `The old series below stops in ${ys[o]}, where a new series starts at 100. Splice the new series on to the old base: what is the index for ${ys[t]} on base ${oldBase} = 100?`,
        `${person(rng)} wants one continuous series on base ${oldBase} = 100. Using the overlap in ${ys[o]}, what is the spliced index for ${ys[t]}?`,
      ]);
      errors = [
        err((v * 100) / linkOld, `Divided by the old series’ ${ys[o]} index instead of multiplying.`, `In ${ys[o]} the new series reads 100 where the old reads ${linkOld}, so new figures are scaled up by ${linkOld} ÷ 100.`, true),
        err(v + linkOld - 100, 'Added the points of the two series.', 'Splicing rescales by the ratio of the two series in the overlap year.'),
        err(v, 'Left the figure on the new base.', `The question asks for the index on base ${oldBase} = 100.`),
      ];
      working = [
        { title: 'Scale factor', text: `In ${ys[o]}: old ${linkOld}, new 100, so multiply new figures by ${linkOld} ÷ 100.` },
        { title: String(ys[t]), text: `${v} × ${linkOld} ÷ 100 = ${answer === null ? '' : idx(answer)}` },
      ];
    } else {
      const t = rng.int(0, o - 1);
      const v = oldSeries[t] as number;
      answer = roundSafe((v * 100) / linkOld, 2);
      text = rng.pick([
        `The old series below stops in ${ys[o]}, where a new series starts at 100. Bring the old series on to the new base: what is the index for ${ys[t]} on base ${ys[o]} = 100?`,
        `${person(rng)} wants the earlier years restated on base ${ys[o]} = 100. Using the overlap year, what is the spliced index for ${ys[t]}?`,
      ]);
      errors = [
        err((v * linkOld) / 100, `Multiplied by the old series’ ${ys[o]} index instead of dividing.`, `In ${ys[o]} the old series reads ${linkOld} where the new reads 100, so old figures are scaled down by 100 ÷ ${linkOld}.`, true),
        err(v - linkOld + 100, 'Subtracted the points of the overlap year and added 100.', 'Splicing rescales by the ratio of the two series in the overlap year.'),
        err(v, 'Left the figure on the old base.', `The question asks for the index on base ${ys[o]} = 100.`),
      ];
      working = [
        { title: 'Scale factor', text: `In ${ys[o]}: old ${linkOld}, new 100, so multiply old figures by 100 ÷ ${linkOld}.` },
        { title: String(ys[t]), text: `${v} × 100 ÷ ${linkOld} = ${answer === null ? '' : idx(answer)}` },
      ];
    }
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(text, [table(['Series', ...ys.map(String)], rows)]),
      conventions: [BASE_100, 'Splice by the ratio of the two series in the year they overlap.', INDEX_2DP],
      hints: ['In the overlap year both series describe the same prices.', 'Scale by the ratio of the two series in that year.'],
      working,
      explanation: `The overlap year links the two bases: ${forward ? 'new figures × old overlap index ÷ 100' : 'old figures × 100 ÷ old overlap index'} gives ${idx(answer)}.`,
      answer,
      errors,
      format: INDEX,
    });
  }),
  verify(q) {
    const ys = headYears(q);
    const oldRow = rowOf(q, /^Old/);
    const newRow = rowOf(q, /^New/);
    const o = newRow.findIndex((v) => v === 100);
    const target = Number(/index for (\d{4})/.exec(q.prompt.text)?.[1]);
    const t = ys.indexOf(target);
    // Ratio of old to new in the overlap year carries every figure across.
    const ratio = (oldRow[o] as number) / (newRow[o] as number);
    // A year after the overlap is carried back to the old base; a year before it, on to the new one.
    return t > o
      ? shows(q, (newRow[t] as number) * ratio)
      : shows(q, (oldRow[t] as number) / ratio);
  },
};

// ---------------------------------------------------------------- c6: chain index on a later base

export const chainShiftedTemplate: Template<McqQuestion> = {
  ...mcqMeta('chain-index-later-base', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const ys = years(rng, 6);
    const links = ys.slice(1).map(() => rng.pick(LINKS));
    const b = rng.int(1, 3); // new base year index
    const t = ys.length - 1;
    const after = links.slice(b, t); // links of years b+1 .. t
    const answer = roundSafe(after.reduce((c, l) => (c * l) / 100, 100), 2);
    if (answer === null) return null;
    const text = rng.pick([
      `Link relatives of ${seriesName(rng)} are given below. Find the chain index for ${ys[t]} taking ${ys[b]} = 100.`,
      `${person(rng)} has the link relatives below and wants the chain index for ${ys[t]} on base ${ys[b]} = 100. What is it?`,
      `For ${rng.pick(KEEPERS)}, build a chain index from the link relatives below with ${ys[b]} as the base year, and give its value for ${ys[t]}.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [linkTable(ys, links)]),
      conventions: [BASE_100, 'A link relative is the year’s figure as a percentage of the year before.', INDEX_2DP],
      hints: [`With ${ys[b]} = 100, the first link that counts is the one for ${ys[b + 1]}.`, 'Multiply the link relatives in turn, dividing by 100 each time.'],
      working: [
        { title: 'Links used', text: after.map((l) => idx(l)).join(', ') },
        { title: String(ys[t]), text: `100 × ${after.map((l) => `${idx(l / 100)}`).join(' × ')} = ${idx(answer)}` },
      ],
      explanation: `Starting from ${ys[b]} = 100 and chaining the links of the later years gives ${idx(answer)} for ${ys[t]}.`,
      answer,
      errors: [
        err(links.reduce((c, l) => (c * l) / 100, 100), `Chained from ${ys[0]} instead of from ${ys[b]}.`, `The base is ${ys[b]}, so the links up to and including ${ys[b]} do not count.`, true),
        err(links.slice(b - 1, t).reduce((c, l) => (c * l) / 100, 100), `Included the link relative of ${ys[b]} itself.`, `${ys[b]} is the base and reads 100; its own link compares it with ${ys[b - 1]}.`),
        err(100 + sum(after.map((l) => l - 100)), 'Added the yearly percentage changes.', 'Each year’s change is on the level of the year before, so the links multiply.'),
        err(links[t - 1] as number, `Gave the link relative of ${ys[t]}.`, `That compares ${ys[t]} with the year before only.`),
      ],
      format: INDEX,
    });
  }),
  verify(q) {
    const ys = headYears(q);
    const links = rowOf(q, /Link/);
    const base = Number(/(?:taking|on base|with) (\d{4})(?: = 100| as the base)/.exec(q.prompt.text)?.[1]);
    // Build the chain on the first year, then shift it to the stated base.
    const chain = [100];
    for (let i = 1; i < ys.length; i++) chain.push(((chain[i - 1] as number) * (links[i] as number)) / 100);
    const last = chain[chain.length - 1] as number;
    return shows(q, (last / (chain[ys.indexOf(base)] as number)) * 100);
  },
};
