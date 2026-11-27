/**
 * E19 tables of cost and endowment: absolute advantage (c2), opportunity cost, comparative advantage,
 * the gain in labour hours and the range of exchange rates (c3), and Heckscher-Ohlin from a table of
 * factor stocks (c4). Each verify works the verdict out again from the printed table by a different
 * route: where generate compares hours country by country, verify compares opportunity costs.
 */
import { rich, table } from '@/content/rich';
import type { McqQuestion } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  OC_MEANS,
  RATES_TWO_DP,
  TWO_COUNTRIES,
  TWO_DP,
  answerText,
  costTable,
  count,
  err,
  exportsLine,
  figureMcq,
  hoursFormat,
  mcqMeta,
  numericMcq,
  readNumber,
  scene,
  shows,
  textMcq,
  withRetries,
  type FigureFormat,
  type McqBody,
} from './E19.shared';

const HOURS = [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30] as const;

const hoursTable = (a: string, b: string, g1: string, g2: string, a1: number, a2: number, b1: number, b2: number) =>
  table(
    ['Labour hours for 1 unit', g1, g2],
    [
      [a, `${a1} hours`, `${a2} hours`],
      [b, `${b1} hours`, `${b2} hours`],
    ],
  );

const outputTable = (a: string, b: string, g1: string, g2: string, a1: number, a2: number, b1: number, b2: number) =>
  table(
    ['Output of 1 hour of labour', g1, g2],
    [
      [a, `${a1} units`, `${a2} units`],
      [b, `${b1} units`, `${b2} units`],
    ],
  );

const fmt2 = (n: number) => roundTo(n, 2).toFixed(2);

// ---------------------------------------------------------------- c2 easy: absolute advantage

export const absoluteTemplate: Template<McqQuestion> = {
  ...mcqMeta('absolute-from-table', 'c2', 'easy'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const { a, b, g1, g2 } = scene(rng);
    const a1 = rng.pick(HOURS);
    const b1 = rng.pick(HOURS);
    const a2 = rng.pick(HOURS);
    const b2 = rng.pick(HOURS);
    if (a1 >= b1 || b2 >= a2 || a1 + a2 === b1 + b2) return null;
    const lower = a1 + a2 < b1 + b2 ? a : b;
    return textMcq(rng, {
      prompt: rich(`The table gives the labour hours each country needs for 1 unit of each good. Under the theory of absolute advantage, what trade should take place?`, [hoursTable(a, b, g1, g2, a1, a2, b1, b2)]),
      conventions: [TWO_COUNTRIES],
      hints: ['Compare the two countries on one good at a time: fewer hours for the same good is an absolute advantage.'],
      working: [
        { title: g1, text: `${a} needs ${a1} hours and ${b} needs ${b1}, so ${a} has the absolute advantage.` },
        { title: g2, text: `${b} needs ${b2} hours and ${a} needs ${a2}, so ${b} has the absolute advantage.` },
      ],
      explanation: `Each country has an absolute advantage in one good, so each specialises in that good: ${exportsLine(a, g1, b, g2)}.`,
      correct: exportsLine(a, g1, b, g2),
      errors: [
        err(exportsLine(a, g2, b, g1), 'Read more hours as an advantage.', 'An absolute advantage means fewer hours for the same good, not more.', true),
        err(`${lower} exports both goods`, 'Added the hours of the two goods and let the lower total decide.', 'Absolute advantage compares the countries good by good, and here each is better at one good.'),
        err('No trade takes place, because neither country is better at both goods', 'Thought a country must be better at both goods before trade can start.', 'Having an absolute advantage in one good each is exactly what makes trade gainful in this theory.'),
      ],
    });
  }),
  verify(q) {
    const t = costTable(q);
    if (t === null) return false;
    // Output per hour is the reciprocal of hours: the higher output marks the advantage.
    const aBetter1 = 1 / t.a1 > 1 / t.b1;
    const bBetter2 = 1 / t.b2 > 1 / t.a2;
    return aBetter1 && bBetter2 && answerText(q) === exportsLine(t.a, t.g1, t.b, t.g2);
  },
};

// ---------------------------------------------------------------- c3 easy: opportunity cost

const ocFormat = (good: string): FigureFormat => ({ dp: 2, text: (n) => `${n.toFixed(2)} units of ${good}`, signed: false });

export const opportunityCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('opportunity-cost', 'c3', 'easy'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const { a, b, g1, g2 } = scene(rng);
    const a1 = rng.pick(HOURS);
    const a2 = rng.pick(HOURS);
    const b1 = rng.pick(HOURS);
    const b2 = rng.pick(HOURS);
    if (a1 === a2 || b1 * a2 === a1 * b2 || a1 === b1) return null;
    const oc = a1 / a2;
    return figureMcq(rng, {
      prompt: rich(`The table gives the labour hours needed for 1 unit of each good. In ${a}, what is the opportunity cost of 1 unit of ${g1}?`, [hoursTable(a, b, g1, g2, a1, a2, b1, b2)]),
      conventions: [OC_MEANS, TWO_COUNTRIES, TWO_DP],
      hints: [`Stay in ${a}’s row. The hours used for 1 unit of ${g1} could have made some ${g2} instead.`],
      working: [
        { title: 'Hours moved', text: `1 unit of ${g1} takes ${a1} hours in ${a}.` },
        { title: 'Other good given up', text: `${a1} ÷ ${a2} = ${fmt2(oc)} units of ${g2}` },
      ],
      explanation: `Each unit of ${g2} takes ${a2} hours in ${a}, so the ${a1} hours spent on ${g1} give up ${fmt2(oc)} units of ${g2}.`,
      answer: oc,
      errors: [
        err(a2 / a1, 'Turned the ratio upside down.', `That is the opportunity cost of 1 unit of ${g2}, measured in ${g1}.`, true),
        err(b1 / b2, `Used the row of ${b}.`, `The question asks about ${a}, so only ${a}’s hours are used.`),
        err(a1 / b1, 'Compared the same good across the two countries.', 'That compares labour productivity; opportunity cost compares two goods within one country.'),
        err(a1 / b2, 'Mixed figures from the two countries.', 'Both figures must come from the same country’s row.'),
      ],
      format: ocFormat(g2),
    });
  }),
  verify(q) {
    const t = costTable(q);
    if (t === null) return false;
    // The hours in 1 unit of the second good make 1 ÷ (hours per unit) units in one hour.
    const outputPerHour = 1 / t.a2;
    return shows(q, t.a1 * outputPerHour);
  },
};

// ---------------------------------------------------------------- c3 medium: comparative advantage

export const comparativeTemplate: Template<McqQuestion> = {
  ...mcqMeta('comparative-from-table', 'c3', 'medium'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const { a, b, g1, g2 } = scene(rng);
    const byHours = rng.bool();
    // Strong and weak country: the strong one is better at both goods.
    const s1 = rng.pick([2, 3, 4, 5, 6]);
    const s2 = rng.pick([2, 3, 4, 5, 6]);
    const w1 = s1 + rng.pick([1, 2, 3, 4, 6, 8]);
    const w2 = s2 + rng.pick([1, 2, 3, 4, 6, 8]);
    if (s1 * w2 === s2 * w1) return null;
    const [strong, weak] = rng.bool() ? [a, b] : [b, a];
    const rowOf = (x: string, strongValue: number, weakValue: number) => (x === strong ? strongValue : weakValue);
    const first = byHours ? rowOf : (x: string, s: number, w: number) => rowOf(x, w, s);
    const cells = [first(a, s1, w1), first(a, s2, w2), first(b, s1, w1), first(b, s2, w2)] as [number, number, number, number];
    // The strong country's lead is the wider where weak ÷ strong is the greater.
    const lead1 = w1 * s2 > w2 * s1;
    const best = lead1 ? g1 : g2;
    const rest = lead1 ? g2 : g1;
    const ratioText = (g: string, s: number, w: number) => `${g}: ${w} ÷ ${s} = ${fmt2(w / s)}`;
    return textMcq(rng, {
      prompt: rich(
        byHours
          ? `The table gives the labour hours each country needs for 1 unit of each good. Under the theory of comparative advantage, what trade should take place?`
          : `The table gives the output of 1 hour of labour in each country. Under the theory of comparative advantage, what trade should take place?`,
        [(byHours ? hoursTable : outputTable)(a, b, g1, g2, ...cells)],
      ),
      conventions: [TWO_COUNTRIES],
      hints: ['Being better at both goods does not settle the matter. Find the good where the stronger country’s lead is the wider.', 'Or compare opportunity costs: each country exports the good it gives up less to make.'],
      working: [
        { title: 'Who is stronger', text: `${strong} is better than ${weak} at both goods.` },
        { title: 'How wide is the lead', text: `${ratioText(g1, s1, w1)}; ${ratioText(g2, s2, w2)}.` },
        { title: 'Decide', text: `${strong}’s lead is wider in ${best}, so ${strong} exports ${best} and ${weak} exports ${rest}.` },
      ],
      explanation: `${strong} has an absolute advantage in both goods, but a comparative advantage only in ${best}. ${weak} has a comparative advantage in ${rest}, where its disadvantage is smaller.`,
      correct: exportsLine(strong, best, weak, rest),
      errors: [
        err(`No trade takes place, because ${strong} is better at both goods`, 'Applied absolute advantage instead of comparative advantage.', 'A country better at everything still gains by exporting what it does best and importing the rest.', true),
        err(exportsLine(strong, rest, weak, best), 'Gave the stronger country the good with the narrower lead.', `${strong}’s lead is wider in ${best}, so that is the good it should export.`),
        err(`${strong} exports both goods`, 'Thought the stronger country should supply everything.', 'Trade runs both ways: each country imports the good in which it has a comparative disadvantage.'),
      ],
    });
  }),
  verify(q) {
    const t = costTable(q);
    if (t === null) return false;
    const hours = q.prompt.tables?.[0]?.head[0]?.startsWith('Labour hours') === true;
    // Opportunity cost of 1 unit of the first good, in units of the second, in each country.
    const ocA = hours ? t.a1 / t.a2 : t.a2 / t.a1;
    const ocB = hours ? t.b1 / t.b2 : t.b2 / t.b1;
    if (ocA === ocB) return false;
    const [first, second] = ocA < ocB ? [t.a, t.b] : [t.b, t.a];
    return [exportsLine(first, t.g1, second, t.g2), exportsLine(second, t.g2, first, t.g1)].includes(answerText(q));
  },
};

// ---------------------------------------------------------------- c3 medium: gain in labour hours

export const gainInHoursTemplate: Template<McqQuestion> = {
  ...mcqMeta('gain-in-hours', 'c3', 'medium'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const { a, b, g1, g2 } = scene(rng);
    const a1 = rng.pick([4, 6, 8, 10, 12]);
    const a2 = rng.pick([8, 10, 12, 16, 18, 20, 24]);
    const b1 = rng.pick([12, 15, 16, 18, 20, 24, 30]);
    const b2 = rng.pick([4, 6, 8, 10, 12]);
    const r = rng.pick([1, 1, 1.5, 2]);
    if (!(a1 / a2 < r && r < b1 / b2) || !Number.isInteger(r * a2) || !Number.isInteger(r * b2)) return null;
    const value = r * a2;
    const gain = value - a1;
    const lots = r === 1 ? `1 unit of ${g2}` : `${r} units of ${g2}`;
    return numericMcq(rng, {
      prompt: rich(`The table gives the labour hours needed for 1 unit of each good. ${a} specialises in ${g1}, and sells 1 unit of ${g1} to ${b} for ${lots}. How many labour hours does ${a} gain on this exchange, compared with making ${lots} at home?`, [
        hoursTable(a, b, g1, g2, a1, a2, b1, b2),
      ]),
      conventions: [TWO_COUNTRIES, 'The gain is the hours the imported goods would have taken at home less the hours spent on the export paid for them.'],
      hints: [`Find what ${lots} would cost ${a} at home, then take off what ${a} really spent.`],
      working: [
        { title: 'Cost at home', text: `${lots} would take ${r} × ${a2} = ${value} hours in ${a}.` },
        { title: 'Cost through trade', text: `1 unit of ${g1} takes ${a1} hours.` },
        { title: 'Gain', text: `${value} − ${a1} = ${gain} hours` },
      ],
      explanation: `${a} spends ${a1} hours on the export and gets goods that would have taken ${value} hours at home, so it gains ${gain} labour hours.`,
      answer: gain,
      errors: [
        err(value, 'Counted the home cost of the imports and left out the hours spent on the export.', 'The export has to be made, so its hours are taken off.', true),
        err(a2 - a1, 'Ignored the rate of exchange and took 1 unit of the import.', `${a} receives ${lots}, so the home cost is for that amount.`),
        err(value + a1, 'Added the hours spent on the export.', 'The hours spent on the export are a cost, so they reduce the gain.'),
        err(b1 - r * b2, `Worked out the gain of ${b}.`, `The question asks about ${a}.`),
        err(a1, 'Gave the hours spent on the export.', 'Those hours are what the imports cost through trade, not the gain.'),
      ],
      format: hoursFormat,
    });
  }),
  verify(q) {
    const t = costTable(q);
    const m = /sells 1 unit of .+? to .+? for (\d+(?:\.\d+)?) units? of /.exec(q.prompt.text);
    if (t === null || m === null) return false;
    const r = Number(m[1]);
    // Hours saved per unit of the import, multiplied by the units received.
    return shows(q, r * (t.a2 - t.a1 / r));
  },
};

// ---------------------------------------------------------------- c3 complex: rate of exchange that suits both

const rateLine = (g1: string, x: number, g2: string) => `1 unit of ${g1} for ${fmt2(x)} units of ${g2}`;

export const exchangeRateTemplate: Template<McqQuestion> = {
  ...mcqMeta('rate-both-gain', 'c3', 'complex'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const { a, b, g1, g2 } = scene(rng);
    const a1 = rng.pick(HOURS);
    const a2 = rng.pick(HOURS);
    const b1 = rng.pick(HOURS);
    const b2 = rng.pick(HOURS);
    const low = a1 / a2;
    const high = b1 / b2;
    const rate = rng.pick([0.5, 0.75, 1.25, 1.5, 2, 2.5, 3]);
    // Both boundary options must print exactly, or a rounded one could fall inside the range.
    if (!Number.isInteger(roundTo(low * 100, 6)) || !Number.isInteger(roundTo(high * 100, 6))) return null;
    if (!(low + 0.1 < rate && rate + 0.1 < high)) return null;
    const flipped = 1 / rate;
    if (flipped >= low && flipped <= high) return null;
    if (Math.abs(flipped - low) < 0.05 || Math.abs(flipped - high) < 0.05) return null;
    return textMcq(rng, {
      prompt: rich(`The table gives the labour hours needed for 1 unit of each good. ${a} exports ${g1} and ${b} exports ${g2}. At which rate of exchange do both countries gain from trade?`, [hoursTable(a, b, g1, g2, a1, a2, b1, b2)]),
      conventions: [TWO_COUNTRIES, OC_MEANS, RATES_TWO_DP],
      hints: [`Find what 1 unit of ${g1} costs in ${g2} in each country. A rate that helps both must lie strictly between the two.`],
      working: [
        { title: `Cost in ${a}`, text: `1 unit of ${g1} gives up ${a1} ÷ ${a2} = ${fmt2(low)} units of ${g2}.` },
        { title: `Cost in ${b}`, text: `1 unit of ${g1} gives up ${b1} ÷ ${b2} = ${fmt2(high)} units of ${g2}.` },
        { title: 'Range', text: `Both gain only if 1 unit of ${g1} fetches more than ${fmt2(low)} and less than ${fmt2(high)} units of ${g2}.` },
      ],
      explanation: `${a} must receive more ${g2} than it could make at home, and ${b} must pay less than it would cost at home, so the rate lies between ${fmt2(low)} and ${fmt2(high)}.`,
      correct: rateLine(g1, rate, g2),
      errors: [
        err(rateLine(g1, flipped, g2), 'Turned the rate upside down.', `This gives units of ${g1} per unit of ${g2}, and it lies outside the range.`, true),
        err(rateLine(g1, low, g2), `Took ${a}’s own opportunity cost as the rate.`, `At this rate ${a} gets only what it could make at home, so ${a} gains nothing.`),
        err(rateLine(g1, high, g2), `Took ${b}’s own opportunity cost as the rate.`, `At this rate ${b} pays what the good would cost at home, so ${b} gains nothing.`),
      ],
    });
  }, 80),
  verify(q) {
    const t = costTable(q);
    if (t === null) return false;
    const rateOf = (s: string) => Number(/for (\d+\.\d+) units/.exec(s)?.[1]);
    // Cross-multiplied, so the test does not depend on a rounded opportunity cost.
    const helpsBoth = (s: string) => {
      const r = rateOf(s);
      return r * t.a2 > t.a1 + 1e-9 && r * t.b2 < t.b1 - 1e-9;
    };
    const fits = q.options.filter((o) => helpsBoth(o.text));
    return fits.length === 1 && fits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c4 complex: Heckscher-Ohlin from stocks

export const CAPITAL_GOODS = ['machine tools', 'chemicals', 'steel pipes', 'aircraft parts'] as const;
export const LABOUR_GOODS = ['garments', 'leather shoes', 'hand-woven carpets', 'toys'] as const;

export const endowmentTemplate: Template<McqQuestion> = {
  ...mcqMeta('factor-stocks', 'c4', 'complex'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const { a, b } = scene(rng);
    const capGood = rng.pick(CAPITAL_GOODS);
    const labGood = rng.pick(LABOUR_GOODS);
    // The large country has more of both factors but is labour-abundant.
    const bigK = rng.pick([600, 800, 900, 1200]);
    const bigL = rng.pick([3000, 3600, 4000, 4800]);
    const smallK = rng.pick([300, 400, 500]);
    const smallL = rng.pick([500, 600, 800, 1000]);
    if (bigK / bigL >= smallK / smallL) return null;
    const bigFirst = rng.bool();
    const big = bigFirst ? a : b;
    const small = bigFirst ? b : a;
    const row = (name: string, k: number, l: number) => [name, count(k), count(l)];
    return textMcq(rng, {
      prompt: rich(`The table gives each country’s stocks of capital and labour. ${capGood.charAt(0).toUpperCase()}${capGood.slice(1)} are capital-intensive and ${labGood} are labour-intensive. Under the Heckscher-Ohlin theory, what trade should take place?`, [
        table(['Stock (units)', 'Capital', 'Labour'], bigFirst ? [row(big, bigK, bigL), row(small, smallK, smallL)] : [row(small, smallK, smallL), row(big, bigK, bigL)]),
      ]),
      conventions: ['A country is capital-abundant when its capital per unit of labour is higher than the other country’s, and labour-abundant when it is lower.'],
      hints: ['Abundance is relative: compare capital per unit of labour, not the size of the stocks.'],
      working: [
        { title: 'Capital per unit of labour', text: `${big}: ${count(bigK)} ÷ ${count(bigL)} = ${fmt2(bigK / bigL)}. ${small}: ${count(smallK)} ÷ ${count(smallL)} = ${fmt2(smallK / smallL)}.` },
        { title: 'Decide', text: `${small} is capital-abundant and ${big} is labour-abundant.` },
      ],
      explanation: `${big} has the larger stocks, but ${small} has more capital per unit of labour. Each country exports the good that uses its relatively abundant factor intensively.`,
      correct: exportsLine(big, labGood, small, capGood),
      errors: [
        err(exportsLine(big, capGood, small, labGood), 'Took the larger stock of capital to mean capital abundance.', 'Abundance is measured relative to the other factor, not by the size of the stock.', true),
        err(`${big} exports both goods`, 'Thought the country with the larger stocks exports everything.', 'Each country has a relatively abundant factor, so each exports a different good.'),
        err('No trade takes place, because each country has both capital and labour', 'Thought trade needs a country to lack a factor altogether.', 'Trade rests on differences in the proportions of the factors, not on one being absent.'),
      ],
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [r1, r2] = rows;
    if (r1 === undefined || r2 === undefined) return false;
    const m = /^(.+) are capital-intensive and (.+) are labour-intensive\./.exec(q.prompt.text.split('. ')[1] + '.');
    if (m === null) return false;
    const capGood = (m[1] ?? '').toLowerCase();
    const labGood = m[2] ?? '';
    // Labour per unit of capital: the higher figure marks the labour-abundant country.
    const [x, y] = readNumber(r1[2]) / readNumber(r1[1]) > readNumber(r2[2]) / readNumber(r2[1]) ? [r1[0], r2[0]] : [r2[0], r1[0]];
    return answerText(q) === exportsLine(x ?? '', labGood, y ?? '', capGood);
  },
};
