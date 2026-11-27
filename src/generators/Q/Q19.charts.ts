/**
 * Q19 templates that work with figures in tables and diagrams (c3, c4): sector angles of a pie chart,
 * the amount behind a sector, the top of a segment in a percentage bar diagram, and a missing cell of a
 * two-way table. Each verify reads the printed table and recomputes the answer by another route.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  COUNT,
  DEGREES,
  PERCENT,
  RUPEES,
  cast,
  count,
  deg,
  err,
  mcqMeta,
  numericMcq,
  pct,
  plain,
  readNumber,
  rowsOf,
  rupees,
  shows,
  withRetries,
  type Cast,
  type McqBody,
} from './Q19.shared';

/** `n` shares, each a multiple of `unit` per cent and at least `unit`, adding to 100. */
export function shares(rng: Rng, n: number, unit = 5): number[] {
  const units = 100 / unit;
  const out = Array.from({ length: n }, () => 1);
  for (let left = units - n; left > 0; left--) {
    const i = rng.int(0, n - 1);
    out[i] = (out[i] ?? 0) + 1;
  }
  return out.map((u) => u * unit);
}

// ---------------------------------------------------------------- c4: sector angle of a pie chart

interface PieContext {
  intro: (c: Cast) => string;
  head: [string, string];
  items: string[];
  money: boolean;
}

const PIE_CONTEXTS: PieContext[] = [
  { intro: (c) => `the monthly spending of ${c.who}’s household`, head: ['Item', 'Amount (₹)'], items: ['Food', 'Rent', 'Education', 'Travel', 'Savings', 'Others'], money: true },
  { intro: (c) => `the costs of ${c.firm} for a year`, head: ['Cost', 'Amount (₹)'], items: ['Raw material', 'Wages', 'Power', 'Rent', 'Advertising', 'Other expenses'], money: true },
  { intro: (c) => `the students of a college in ${c.town} by stream`, head: ['Stream', 'Students'], items: ['Commerce', 'Science', 'Arts', 'Law', 'Management'], money: false },
];

export const pieAngleTemplate: Template<McqQuestion> = {
  ...mcqMeta('pie-angle', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(PIE_CONTEXTS);
    const items = rng.shuffle(ctx.items).slice(0, 5);
    const parts = shares(rng, 5);
    const total = ctx.money ? (ctx.head[0] === 'Item' ? rng.step(20000, 90000, 1000) : rng.step(400000, 4000000, 20000)) : rng.step(400, 2400, 40);
    const values = parts.map((s) => (total * s) / 100);
    const j = rng.int(0, 4);
    const share = parts[j] as number;
    const v = values[j] as number;
    const name = items[j] as string;
    const fmt = ctx.money ? rupees : count;
    const angle = share * 3.6;
    const c = cast(rng);
    return numericMcq(rng, {
      prompt: rich(`The table shows ${ctx.intro(c)}. The figures are to be drawn as a pie chart. What is the angle of the sector for ${name}?`, [
        table(ctx.head, items.map((it, i) => [it, fmt(values[i] as number)])),
      ]),
      conventions: ['The whole circle, 360°, stands for the total of all the items.'],
      hints: ['Add the items to get the total first.', 'Angle of a sector = item ÷ total × 360°.'],
      working: [
        { title: 'Total', text: `${values.map(fmt).join(' + ')} = ${fmt(total)}` },
        { title: 'Angle', text: `${fmt(v)} ÷ ${fmt(total)} × 360° = ${deg(angle)}` },
      ],
      explanation: `${name} is ${pct(share)} of the total, and ${pct(share)} of 360° is ${deg(angle)}.`,
      answer: angle,
      errors: [
        err(share, 'Gave the percentage share as the angle.', `${name} is ${pct(share)} of the total, but a pie chart shares out 360°, not 100.`, true),
        err(share * 1.8, 'Shared out 180° instead of 360°.', 'The whole circle stands for the total, and a circle has 360°.'),
        err(360 - angle, 'Gave the angle of all the other items together.', `The question asks for the sector of ${name} alone.`),
        err((v / (total - v)) * 360, 'Divided by the total of the other items instead of the grand total.', 'Each sector is the item’s share of the whole total.'),
      ],
      format: DEGREES,
    });
  }),
  verify(q) {
    const name = /the sector for (.+)\?$/.exec(q.prompt.text)?.[1];
    const rows = rowsOf(q);
    const total = rows.reduce((s, r) => s + readNumber(r[1]), 0);
    const row = rows.find((r) => r[0] === name);
    if (!row) return false;
    // Percentage share first, then 3.6 degrees for every per cent.
    return shows(q, ((readNumber(row[1]) * 100) / total) * 3.6);
  },
};

// ---------------------------------------------------------------- c4: amount behind a sector

const COST_ITEMS = ['salaries', 'rent', 'advertising', 'power', 'transport', 'repairs'];

export const pieValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('pie-sector-value', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const item = rng.pick(COST_ITEMS);
    const angle = rng.step(36, 144, 6);
    if (angle === 90) return null;
    const total = rng.step(360000, 3600000, 36000);
    const amount = (total * angle) / 360;
    if (!isWhole(amount)) return null;
    return numericMcq(rng, {
      prompt: rich(`${c.firm} shows its expenses of ${rupees(total)} for the year in a pie chart. The sector for ${item} has an angle of ${deg(angle)}. How much did ${c.firm} spend on ${item}?`),
      conventions: ['The whole circle, 360°, stands for the total expenses.'],
      hints: ['The sector’s share of the total is its angle ÷ 360°.'],
      working: [
        { title: 'Share', text: `${deg(angle)} ÷ 360° = ${plain(angle / 360, 4)}` },
        { title: 'Amount', text: `${rupees(total)} × ${angle} ÷ 360 = ${rupees(amount)}` },
      ],
      explanation: `The sector is ${angle}/360 of the circle, so ${item} took ${angle}/360 of ${rupees(total)}, which is ${rupees(amount)}.`,
      answer: amount,
      errors: [
        err((total * angle) / 100, 'Took the angle as a percentage.', `${deg(angle)} is ${angle}/360 of the circle, not ${angle}%.`, true),
        err((total * angle) / 180, 'Took the whole circle as 180°.', 'A full circle has 360°.'),
        err((total * (360 - angle)) / 360, 'Found the amount for all the other items.', `The rest of the circle, ${deg(360 - angle)}, stands for the other items.`),
        err((total * angle) / (360 - angle), 'Divided by the angle of the rest of the circle.', 'The sector is a share of the whole 360°, not of what is left.'),
        // The mirror of the key slip: the key puts the angle over 100, this puts the percentage (angle ÷ 3.6) over 360.
        // total × (angle ÷ 3.6) ÷ 360 = total × angle ÷ 1296.
        err((total * angle) / 1296, 'Turned the angle into a percentage, then divided by 360 instead of 100.', `${deg(angle)} ÷ 3.6 is the sector’s percentage of the total, and a percentage is applied by dividing by 100, not by 360.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const total = readNumber(/expenses of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
    const angle = readNumber(/an angle of ([\d.]+)°/.exec(q.prompt.text)?.[1]);
    // Value of one degree, then the sector's degrees.
    return shows(q, (total / 360) * angle);
  },
};

// ---------------------------------------------------------------- c4: top of a segment in a percentage bar diagram

const BAR_SETS = [
  { what: 'cost of production', parts: ['Material', 'Labour', 'Overheads', 'Packing'] },
  { what: 'sales', parts: ['North', 'South', 'East', 'West'] },
  { what: 'expenses', parts: ['Salaries', 'Rent', 'Travel', 'Others'] },
];

export const percentageBarTemplate: Template<McqQuestion> = {
  ...mcqMeta('percentage-bar-top', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const set = rng.pick(BAR_SETS);
    const years = ['2024–25', '2025–26'];
    const data = years.map(() => {
      const s = shares(rng, 4);
      const total = rng.pick([40, 60, 80, 100, 120, 160, 200, 240]);
      return { s, total, values: s.map((x) => (total * x) / 100) };
    });
    const y = rng.int(0, 1);
    // The top segment always ends at 100%, so ask about the second or third segment.
    const j = rng.int(1, 2);
    const d = data[y] as (typeof data)[number];
    const other = data[1 - y] as (typeof data)[number];
    const upTo = (xs: number[], n: number) => xs.slice(0, n + 1).reduce((a, b) => a + b, 0);
    const answer = upTo(d.s, j);
    const part = set.parts[j] as string;
    return numericMcq(rng, {
      prompt: rich(
        `The table gives the ${set.what} of ${c.firm} for two years (₹ in lakh). A percentage bar diagram is drawn with one bar for each year, the segments stacked from the bottom in the order of the table. In the bar for ${years[y]}, at what height on the percentage scale does the top of the ${part} segment lie?`,
        [table(['Part', ...years], set.parts.map((p, i) => [p, ...data.map((x) => plain(x.values[i] as number))]))],
      ),
      conventions: ['Each bar stands for 100% of that year’s total.'],
      hints: ['Turn each part of that year into a percentage of the year’s total.', 'The top of a segment is the running total of the percentages up to and including it.'],
      working: [
        { title: 'Percentages', text: set.parts.map((p, i) => `${p} ${pct(d.s[i] as number)}`).join('; ') },
        { title: 'Running total', text: `${d.s.slice(0, j + 1).map((x) => pct(x)).join(' + ')} = ${pct(answer)}` },
      ],
      explanation: `The ${part} segment starts at ${pct(answer - (d.s[j] as number))} and is ${pct(d.s[j] as number)} tall, so its top lies at ${pct(answer)}.`,
      answer,
      errors: [
        err(d.s[j] as number, 'Gave the height of the segment itself, not where its top lies.', 'The segments are stacked, so the top is at the running total.', true),
        err(answer - (d.s[j] as number), 'Gave where the segment starts.', 'The question asks where its top lies.'),
        err(upTo(other.s, j), 'Read the bar for the other year.', `The question is about ${years[y]}.`),
        err(upTo(d.values, j), 'Stacked the amounts instead of the percentages.', 'In a percentage bar each part is first turned into a percentage of its year’s total.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const year = /In the bar for (\S+),/.exec(q.prompt.text)?.[1];
    const part = /top of the (.+) segment lie\?$/.exec(q.prompt.text)?.[1];
    const head = q.prompt.tables?.[0]?.head ?? [];
    const col = head.indexOf(year ?? '');
    const rows = rowsOf(q);
    if (col < 1) return false;
    const total = rows.reduce((s, r) => s + readNumber(r[col]), 0);
    // Counted down from 100%: take off every segment stacked above this one.
    const at = rows.findIndex((r) => r[0] === part);
    if (at < 0) return false;
    const above = rows.slice(at + 1).reduce((s, r) => s + readNumber(r[col]), 0);
    return shows(q, 100 - (above / total) * 100);
  },
};

// ---------------------------------------------------------------- c3: missing cell of a two-way table

const TWO_WAY = [
  { what: (c: Cast) => `the employees of ${c.firm} by qualification and department`, corner: 'Qualification', rows: ['Graduates', 'Non-graduates'], cols: ['Sales', 'Accounts', 'Factory'], unit: 'employees' },
  { what: (c: Cast) => `the students of a college in ${c.town} by year and stream`, corner: 'Year', rows: ['First year', 'Second year'], cols: ['Commerce', 'Science', 'Arts'], unit: 'students' },
  { what: (c: Cast) => `the accounts opened at a bank branch in ${c.town} by type and quarter`, corner: 'Type of account', rows: ['Savings', 'Current'], cols: ['April–June', 'July–September', 'October–December'], unit: 'accounts' },
];

export const twoWayMissingTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-way-table-missing', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const ctx = rng.pick(TWO_WAY);
    const cells = [0, 1].map(() => [0, 1, 2].map(() => rng.int(12, 150)));
    const tr = rng.int(0, 1);
    const or = 1 - tr;
    const tc = rng.int(0, 2);
    const rowTotal = (r: number) => (cells[r] as number[]).reduce((a, b) => a + b, 0);
    const colTotal = (k: number) => (cells[0]?.[k] ?? 0) + (cells[1]?.[k] ?? 0);
    const grand = rowTotal(0) + rowTotal(1);
    const x = cells[tr]?.[tc] as number;
    const y = cells[or]?.[tc] as number;
    const rows = [0, 1].map((r) => [
      ctx.rows[r] as string,
      ...[0, 1, 2].map((k) => (k === tc ? '?' : count(cells[r]?.[k] as number))),
      r === tr ? '?' : count(rowTotal(r)),
    ]);
    rows.push(['Total', ...[0, 1, 2].map((k) => count(colTotal(k))), count(grand)]);
    const target = `${ctx.rows[tr]} in ${ctx.cols[tc]}`;
    const otherCells = [0, 1, 2].filter((k) => k !== tc).map((k) => cells[or]?.[k] as number);
    return numericMcq(rng, {
      prompt: rich(`The table shows ${ctx.what(c)}. Some figures are missing (marked ?). How many ${ctx.unit} are ${target}?`, [
        table([ctx.corner, ...ctx.cols, 'Total'], rows),
      ]),
      conventions: ['Each row and column total is the sum of the figures in it.'],
      hints: [`Find the missing ${ctx.rows[or]} figure in ${ctx.cols[tc]} from its row total first.`, `Then use the column total of ${ctx.cols[tc]}.`],
      working: [
        { title: `${ctx.rows[or]} in ${ctx.cols[tc]}`, text: `${count(rowTotal(or))} − ${otherCells.map(count).join(' − ')} = ${count(y)}` },
        { title: target, text: `${count(colTotal(tc))} − ${count(y)} = ${count(x)}` },
      ],
      explanation: `The ${ctx.rows[or]} row gives its missing figure, ${count(y)}, and the ${ctx.cols[tc]} column total then leaves ${count(x)} for ${target}.`,
      answer: x,
      errors: [
        err(rowTotal(tr), `Gave the row total for ${ctx.rows[tr]}.`, `That total covers all three columns; only ${ctx.cols[tc]} is asked for.`, true),
        err(y, `Gave the figure for ${ctx.rows[or]}.`, `The question asks about ${ctx.rows[tr]}.`),
        err(colTotal(tc) - rowTotal(or), 'Took the whole of the other row’s total off the column total.', `Only the ${ctx.rows[or]} figure in ${ctx.cols[tc]} belongs to that column.`),
        err(grand - colTotal(tc), 'Took the column total off the grand total.', `That leaves the other two columns, not the ${ctx.rows[tr]} figure in ${ctx.cols[tc]}.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const total = rows.find((r) => r[0] === 'Total');
    const target = rows.findIndex((r) => r[r.length - 1] === '?');
    const other = rows.findIndex((r, i) => i !== target && r[0] !== 'Total');
    const tRow = rows[target];
    const oRow = rows[other];
    if (!total || !tRow || !oRow) return false;
    // Another route: the target row's total is the grand total less the other row's total; then take off the target row's known cells.
    const grand = readNumber(total[total.length - 1]);
    const rowT = grand - readNumber(oRow[oRow.length - 1]);
    const known = tRow.slice(1, -1).filter((s) => s !== '?').reduce((a, s) => a + readNumber(s), 0);
    return shows(q, rowT - known);
  },
};
