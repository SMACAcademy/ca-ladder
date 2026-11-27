/**
 * E13 price templates: real and nominal GDP and the deflator (c7), and how India measures its
 * national income (c8). Measurement in India is taught as a mechanism (who compiles, for what
 * period, at which prices, why a base year is revised); no official figure is printed, so none
 * needs a dated fact. Each verify recomputes from the printed figures by another route.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { deflator, growthPct, realGdp } from './E13.math';
import {
  CRORE,
  CRORE_YEAR,
  DEFLATOR_BASE,
  INDEX,
  PERCENT,
  PRODUCT_TAXES,
  YEARS,
  amt,
  correctText,
  count,
  crore,
  err,
  fixedItems,
  fixedVerdict,
  items,
  itemsOf,
  mcqMeta,
  nextYear,
  numericMcq,
  pct2,
  readNumber,
  roundSafe,
  share,
  shows,
  statementOf,
  sumLine,
  textMcq,
  tfTemplate,
  withRetries,
  type FixedTf,
  type McqBody,
  type TfItem,
} from './E13.shared';

const ROUND_CRORE = 'Round the answer to the nearest crore.';
const ROUND_2DP = 'Round the answer to two decimal places.';
const NOMINAL = 'Nominal GDP (₹ crore)';
const DEFLATOR = 'GDP deflator';

/** A deflator above the base: 101.0 to 185.0 in steps of 0.5. */
const pickDeflator = (rng: Rng) => rng.step(1010, 1850, 5) / 10;
const fmtIndex = (d: number) => (Number.isInteger(d) ? String(d) : d.toFixed(1));

// ---------------------------------------------------------------- c7: real GDP from nominal GDP and the deflator

export const deflateNominalTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-or-nominal-gdp', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const year = rng.pick(YEARS);
    const given = amt(rng, 20000, 400000, 100);
    const d = pickDeflator(rng);
    const askReal = rng.bool();
    if (askReal) {
      const real = roundSafe(realGdp(given, d), 0);
      if (real === null) return null;
      return numericMcq(rng, {
        prompt: rich(
          rng.pick([
            `In ${year}, an economy’s nominal GDP is ${crore(given)} and its GDP deflator is ${fmtIndex(d)}. What is its real GDP?`,
            `An economy’s GDP at current prices for ${year} is ${crore(given)}. The GDP deflator for the year is ${fmtIndex(d)}. Find GDP at constant prices.`,
          ]),
        ),
        conventions: [DEFLATOR_BASE, ROUND_CRORE],
        hints: ['Real GDP = nominal GDP ÷ deflator × 100.', 'A deflator above 100 means prices are higher than in the base year, so real GDP is smaller than nominal GDP.'],
        working: [{ title: 'Real GDP', text: `${crore(given)} ÷ ${fmtIndex(d)} × 100 = ${crore(real)} (to the nearest crore)` }],
        explanation: `Removing the rise in prices since the base year leaves real GDP of ${crore(real)}.`,
        answer: real,
        errors: [
          err((given * d) / 100, 'Multiplied by the deflator instead of dividing.', 'Deflating removes the price rise, so nominal GDP is divided by the deflator ÷ 100.', true),
          err((given * (200 - d)) / 100, 'Took the price rise off nominal GDP as a percentage of nominal GDP.', 'Prices are measured against the base year; nominal GDP is divided by the deflator, not reduced by the percentage.'),
          err(given, 'Took nominal GDP as real GDP.', 'Nominal GDP is at current prices; real GDP removes the change in prices.'),
        ],
        format: CRORE,
      });
    }
    const nominal = roundSafe((given * d) / 100, 0);
    if (nominal === null) return null;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `In ${year}, an economy’s real GDP is ${crore(given)} and its GDP deflator is ${fmtIndex(d)}. What is its nominal GDP?`,
          `An economy’s GDP at constant prices for ${year} is ${crore(given)}. The GDP deflator for the year is ${fmtIndex(d)}. Find GDP at current prices.`,
        ]),
      ),
      conventions: [DEFLATOR_BASE, ROUND_CRORE],
      hints: ['Nominal GDP = real GDP × deflator ÷ 100.', 'A deflator above 100 means prices are higher than in the base year, so nominal GDP is larger than real GDP.'],
      working: [{ title: 'Nominal GDP', text: `${crore(given)} × ${fmtIndex(d)} ÷ 100 = ${crore(nominal)} (to the nearest crore)` }],
      explanation: `Valuing the output at current prices, which are ${fmtIndex(d)} ÷ 100 times base-year prices, gives nominal GDP of ${crore(nominal)}.`,
      answer: nominal,
      errors: [
        err((given * 100) / d, 'Divided by the deflator instead of multiplying.', 'Going from constant to current prices puts the price rise back in, so real GDP is multiplied by the deflator ÷ 100.', true),
        err((given * (200 - d)) / 100, 'Took the price rise off real GDP instead of adding it.', 'Current prices are higher than base-year prices when the deflator is above 100.'),
        err(given, 'Took real GDP as nominal GDP.', 'Real GDP is at base-year prices; nominal GDP is at current prices.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const given = readNumber(/(₹ [\d,]+ crore)/.exec(q.prompt.text)?.[1]);
    const d = Number(/deflator (?:for the year )?is (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.[1]);
    const shown = readNumber(correctText(q));
    if (/real GDP\?|constant prices\.$/.test(q.prompt.text)) return shows(q, (given * 100) / d) && Math.abs((shown * d) / 100 - given) <= d / 100;
    return shows(q, given * (d / 100)) && Math.abs((shown * 100) / d - given) <= 1;
  },
};

// ---------------------------------------------------------------- c7: the deflator from nominal and real GDP

export const deflatorTemplate: Template<McqQuestion> = {
  ...mcqMeta('gdp-deflator', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const real = amt(rng, 20000, 300000, 100);
    const before = rng.bool();
    const pctOf = before ? rng.int(70, 96) : rng.int(104, 180);
    const nominal = Math.round((real * pctOf) / 100 / 10) * 10 + rng.pick([0, 30, 70]);
    const d = roundSafe(deflator(nominal, real), 2);
    if (d === null || d === 100 || (d < 100) !== before) return null;
    const when = before
      ? 'In a year earlier than the base year of the price series, prices were lower than in the base year.'
      : `In ${rng.pick(YEARS)}, prices are higher than in the base year.`;
    const gap = Math.abs(nominal - real);
    return numericMcq(rng, {
      prompt: rich(`${when} An economy’s GDP for that year is ${crore(nominal)} at current prices and ${crore(real)} at base-year prices. What is the GDP deflator?`),
      conventions: [DEFLATOR_BASE, ROUND_2DP],
      hints: ['GDP deflator = nominal GDP ÷ real GDP × 100.', 'The deflator is above 100 when prices are higher than in the base year and below 100 when they are lower.'],
      working: [{ title: 'Deflator', text: `${crore(nominal)} ÷ ${crore(real)} × 100 = ${d.toFixed(2)}` }],
      explanation: `Prices are on average ${Math.abs(d - 100).toFixed(2)}% ${d > 100 ? 'higher' : 'lower'} than in the base year, so the deflator is ${d.toFixed(2)}.`,
      answer: d,
      errors: before
        ? [
            err((real / nominal) * 100, 'Divided real GDP by nominal GDP.', 'The deflator puts current-price GDP over constant-price GDP.', true),
            err(100 + (gap / real) * 100, 'Added the price fall instead of subtracting it.', 'Prices were lower than in the base year, so the deflator is below 100.'),
            err(100 - (gap / nominal) * 100, 'Measured the price fall against nominal GDP.', 'The change is measured against real GDP, the base-year value.'),
            err((gap / real) * 100, 'Gave the percentage fall in prices instead of the index.', 'The deflator is an index with the base year at 100.'),
          ]
        : [
            err((real / nominal) * 100, 'Divided real GDP by nominal GDP.', 'The deflator puts current-price GDP over constant-price GDP.', true),
            err((gap / real) * 100, 'Gave the percentage rise in prices instead of the index.', 'The deflator is an index with the base year at 100; the rise is the deflator less 100.'),
            err(100 + (gap / nominal) * 100, 'Measured the price rise against nominal GDP.', 'The change is measured against real GDP, the base-year value.'),
          ],
      format: INDEX,
    });
  }),
  verify(q) {
    const [nominal, real] = [...q.prompt.text.matchAll(/₹ ([\d,]+) crore/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    return shows(q, ((nominal ?? NaN) / (real ?? NaN)) * 100);
  },
};

// ---------------------------------------------------------------- c7: growth of real GDP

function twoYears(rng: Rng, first?: number) {
  const y1 = rng.pick(YEARS.slice(0, 3));
  const y2 = nextYear(y1);
  const n1 = first ?? amt(rng, 20000, 300000, 100);
  const n2 = Math.round((n1 * rng.int(106, 120)) / 100 / 10) * 10;
  const d1 = pickDeflator(rng);
  const d2 = roundTo(d1 * (1 + rng.int(2, 9) / 100), 1);
  return { y1, y2, n1, n2, d1, d2 };
}

const growthTable = (y: ReturnType<typeof twoYears>) =>
  table(['Year', NOMINAL, DEFLATOR], [
    [y.y1, count(y.n1), fmtIndex(y.d1)],
    [y.y2, count(y.n2), fmtIndex(y.d2)],
  ]);

export const realGrowthTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-growth-rate', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const y = twoYears(rng);
    const r1 = realGdp(y.n1, y.d1);
    const r2 = realGdp(y.n2, y.d2);
    const g = roundSafe(growthPct(r1, r2), 2);
    if (g === null || g < 1) return null;
    return numericMcq(rng, {
      prompt: rich(`An economy reports the figures below. By what percentage did real GDP grow in ${y.y2}?`, [growthTable(y)]),
      conventions: [DEFLATOR_BASE, 'Real GDP = nominal GDP ÷ deflator × 100.', ROUND_2DP],
      hints: ['Turn each year’s nominal GDP into real GDP first.', 'Growth = (later real GDP − earlier real GDP) ÷ earlier real GDP × 100.'],
      working: [
        { title: 'Real GDP', text: `${y.y1}: ${crore(y.n1)} ÷ ${fmtIndex(y.d1)} × 100 = ${crore(r1)}; ${y.y2}: ${crore(y.n2)} ÷ ${fmtIndex(y.d2)} × 100 = ${crore(r2)} (to the nearest crore)` },
        { title: 'Growth', text: `(${roundTo(r2, 2)} − ${roundTo(r1, 2)}) ÷ ${roundTo(r1, 2)} × 100 = ${pct2(g)}` },
      ],
      explanation: `Once the rise in prices is removed, output grew by ${pct2(g)}, less than the ${pct2(growthPct(y.n1, y.n2))} growth in nominal GDP.`,
      answer: g,
      errors: [
        err(growthPct(y.n1, y.n2), 'Gave the growth of nominal GDP.', 'Nominal growth mixes the rise in output with the rise in prices.', true),
        err(growthPct(y.d1, y.d2), 'Gave the rise in the deflator.', 'That is the rate of inflation, not the growth of output.'),
        err(((r2 - r1) / r2) * 100, 'Measured the change against the later year.', 'Growth is measured against the earlier year’s real GDP.'),
        err(growthPct(y.n1, r2), 'Deflated only the later year.', 'Both years must be at base-year prices before they are compared.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [n1, d1] = [readNumber(rows[0]?.[1]), Number(rows[0]?.[2])];
    const [n2, d2] = [readNumber(rows[1]?.[1]), Number(rows[1]?.[2])];
    // Real growth factor = nominal growth factor ÷ price growth factor.
    return shows(q, ((n2 / n1) / (d2 / d1) - 1) * 100);
  },
};

// ---------------------------------------------------------------- c7: growth of real income per head

export const realPerCapitaTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-per-capita-growth', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    // Population in crore and income per head between ₹ 60,000 and ₹ 2,50,000, so GDP in ₹ crore = population × income per head.
    const p1 = rng.step(200, 1500, 5) / 100;
    const y = twoYears(rng, Math.round((p1 * rng.int(60, 250) * 1000) / 100) * 100);
    const p2 = roundTo(p1 * (1 + rng.int(5, 20) / 1000), 2);
    if (p2 <= p1) return null;
    const r1 = realGdp(y.n1, y.d1);
    const r2 = realGdp(y.n2, y.d2);
    const pc1 = r1 / p1;
    const pc2 = r2 / p2;
    const g = roundSafe(growthPct(pc1, pc2), 2);
    if (g === null || g < 0.5) return null;
    const head = ['Year', NOMINAL, DEFLATOR, 'Population (crore)'];
    return numericMcq(rng, {
      prompt: rich(`An economy reports the figures below. By what percentage did real GDP per head change in ${y.y2}?`, [
        table(head, [
          [y.y1, count(y.n1), fmtIndex(y.d1), p1.toFixed(2)],
          [y.y2, count(y.n2), fmtIndex(y.d2), p2.toFixed(2)],
        ]),
      ]),
      conventions: [DEFLATOR_BASE, 'Real GDP = nominal GDP ÷ deflator × 100; real GDP per head = real GDP ÷ population.', ROUND_2DP],
      hints: ['Deflate each year’s GDP, then divide by that year’s population.', 'Compare the two figures per head.'],
      working: [
        { title: 'Real GDP', text: `${y.y1}: ${crore(r1)}; ${y.y2}: ${crore(r2)} (to the nearest crore)` },
        { title: 'Real GDP per head', text: `${y.y1}: ₹ ${count(roundTo(pc1, 0))}; ${y.y2}: ₹ ${count(roundTo(pc2, 0))} (₹ crore ÷ crore persons = ₹ per person)` },
        { title: 'Change', text: `(${roundTo(pc2, 2)} − ${roundTo(pc1, 2)}) ÷ ${roundTo(pc1, 2)} × 100 = ${pct2(g)}` },
      ],
      explanation: `Real GDP per head rose by ${pct2(g)}: output grew by ${pct2(growthPct(r1, r2))}, but there were more people to share it.`,
      answer: g,
      errors: [
        err(growthPct(r1, r2), 'Ignored the growth in population.', 'A figure per head divides real GDP by the population of each year.', true),
        err(growthPct(y.n1 / p1, y.n2 / p2), 'Used nominal GDP per head.', 'Nominal figures include the rise in prices; deflate first.'),
        err(growthPct(y.n1, y.n2), 'Gave the growth of nominal GDP.', 'Both prices and population must be allowed for.'),
        err(growthPct(r1, r2) + growthPct(p1, p2), 'Added the population growth instead of allowing for it.', 'More people share the same output, so population growth lowers income per head.'),
        err(((pc2 - pc1) / pc2) * 100, 'Measured the change against the later year.', 'Growth is measured against the earlier year’s real GDP per head.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const v = (r: number, c: number) => readNumber(rows[r]?.[c]);
    const output = (v(1, 1) / v(0, 1)) / (v(1, 2) / v(0, 2));
    return shows(q, (output / (v(1, 3) / v(0, 3)) - 1) * 100);
  },
};

// ---------------------------------------------------------------- c7: true or false on real and nominal

const REAL_FACTS: FixedTf[] = [
  {
    statement: 'If nominal GDP and the GDP deflator both rise by 10% in a year, real GDP is unchanged.',
    answer: true,
    reason: 'Real GDP = nominal GDP ÷ deflator × 100; both parts rising by the same percentage leaves the ratio unchanged.',
    mistake: 'Thought any rise in nominal GDP means more output.',
    why: 'Here the whole rise in nominal GDP is a rise in prices.',
  },
  {
    statement: 'A GDP deflator of 125 means that prices are 125% higher than in the base year.',
    answer: false,
    reason: 'With the base year at 100, a deflator of 125 means prices are 25% higher than in the base year.',
    mistake: 'Read the index as the percentage rise.',
    why: 'The rise is the index less 100.',
  },
  {
    statement: 'Real GDP can rise in a year in which nominal GDP falls.',
    answer: true,
    reason: 'If prices fall faster than nominal GDP, real GDP, which is nominal GDP ÷ deflator × 100, goes up.',
    mistake: 'Assumed real and nominal GDP always move in the same direction.',
    why: 'Real GDP depends on both nominal GDP and the price level.',
  },
  {
    statement: 'In the base year, nominal GDP and real GDP are equal.',
    answer: true,
    reason: 'In the base year current prices are the base-year prices, so the deflator is 100 and the two measures coincide.',
    mistake: 'Thought the base year needs a separate adjustment.',
    why: 'The base year is the year whose prices are used for real GDP.',
  },
  {
    statement: 'Real GDP values the output of each year at that year’s prices.',
    answer: false,
    reason: 'That describes nominal GDP; real GDP values each year’s output at the constant prices of a base year.',
    mistake: 'Mixed up real and nominal GDP.',
    why: 'Real GDP holds prices fixed so that it moves only with output.',
  },
];

function realClaim(rng: Rng): TfItem | null {
  const nominal = amt(rng, 20000, 300000, 100);
  const d = pickDeflator(rng);
  const right = roundSafe(realGdp(nominal, d), 0);
  if (right === null) return null;
  const slip = Math.round((nominal * d) / 100);
  const truth = rng.bool();
  const claimed = truth ? right : slip;
  return {
    statement: `An economy’s nominal GDP is ${crore(nominal)} and its GDP deflator is ${fmtIndex(d)}, so its real GDP, to the nearest crore, is ${crore(claimed)}.`,
    answer: truth,
    reason: truth ? `${crore(nominal)} ÷ ${fmtIndex(d)} × 100 = ${crore(right)}, as claimed.` : `Real GDP divides by the deflator: ${crore(nominal)} ÷ ${fmtIndex(d)} × 100 = ${crore(right)}.`,
    mistake: truth ? 'Rejected a correct figure.' : 'Multiplied by the deflator instead of dividing.',
    why: truth ? 'Dividing nominal GDP by the deflator ÷ 100 gives exactly the claimed figure.' : 'Deflating removes the price rise, so real GDP is smaller than nominal GDP when the deflator is above 100.',
    working: `${crore(nominal)} ÷ ${fmtIndex(d)} × 100 = ${crore(right)}`,
    conventions: [DEFLATOR_BASE],
  };
}

export const tfRealNominalTemplate: Template<TfQuestion> = tfTemplate({
  name: 'tf-real-nominal',
  conceptId: 'c7',
  difficulty: 'medium',
  items: [...fixedItems(REAL_FACTS), realClaim, realClaim, realClaim],
  hints: ['Real GDP = nominal GDP ÷ deflator × 100.', 'The deflator is 100 in the base year.'],
  judge(q) {
    const fixed = fixedVerdict(REAL_FACTS, q);
    if (fixed !== undefined) return fixed;
    const s = statementOf(q);
    const m = /nominal GDP is (₹ [\d,]+ crore) and its GDP deflator is (\d+(?:\.\d+)?), so its real GDP, to the nearest crore, is (₹ [\d,]+ crore)/.exec(s);
    if (!m) return undefined;
    const nominal = readNumber(m[1]);
    const claimed = readNumber(m[3]);
    return claimed === Math.round((nominal * 100) / Number(m[2]));
  },
});

// ---------------------------------------------------------------- c8: how India measures national income

interface IndiaFact {
  ask: string;
  correct: string;
  key: { text: string; mistake: string; why: string };
  others: { text: string; mistake: string; why: string }[];
}

export const INDIA_FACTS: IndiaFact[] = [
  {
    ask: 'Which body compiles India’s official estimates of national income?',
    correct: 'The National Statistical Office (formerly the Central Statistical Organisation) of the Ministry of Statistics and Programme Implementation',
    key: { text: 'The Reserve Bank of India', mistake: 'Named the central bank.', why: 'The Reserve Bank publishes monetary and banking data; the national accounts are compiled by the National Statistical Office, which took over the work of the Central Statistical Organisation.' },
    others: [
      { text: 'NITI Aayog', mistake: 'Named the policy think tank.', why: 'NITI Aayog advises on policy; it does not compile the national accounts.' },
      { text: 'The Ministry of Finance', mistake: 'Named the ministry that prepares the budget.', why: 'The budget uses the national accounts but the Ministry of Finance does not compile them.' },
      { text: 'The Comptroller and Auditor General of India', mistake: 'Named the government auditor.', why: 'The auditor checks public accounts; it does not estimate national income.' },
    ],
  },
  {
    ask: 'For which period are India’s national income estimates prepared?',
    correct: 'The financial year, from 1 April to 31 March',
    key: { text: 'The calendar year, from 1 January to 31 December', mistake: 'Took the calendar year.', why: 'India’s national accounts follow the financial year, the same year as the Union Budget.' },
    others: [
      { text: 'The agricultural year, from 1 July to 30 June', mistake: 'Took the crop year.', why: 'Farm output is estimated, but the accounts as a whole follow the financial year.' },
      { text: 'Any twelve months that each state chooses', mistake: 'Thought each state picks its own period.', why: 'Estimates for the whole country use one common period, the financial year.' },
    ],
  },
  {
    ask: 'In India’s national accounts, at what prices is the value added of each industry shown?',
    correct: 'At basic prices',
    key: { text: 'At market prices', mistake: 'Took market prices for industry value added.', why: 'Value added by industry is shown at basic prices; market prices come in only when product taxes and subsidies are added for GDP as a whole.' },
    others: [
      { text: 'At the prices of the following year', mistake: 'Took a later year’s prices.', why: 'Estimates use the prices of the year itself (current prices) or of a base year (constant prices).' },
      { text: 'At world prices converted at the exchange rate', mistake: 'Took world prices.', why: 'India values its output at Indian prices.' },
    ],
  },
  {
    ask: 'How is GDP at market prices obtained from total gross value added at basic prices?',
    correct: 'By adding product taxes and subtracting product subsidies',
    key: { text: 'By adding production taxes and subtracting production subsidies', mistake: 'Used production taxes instead of product taxes.', why: 'Production taxes and subsidies are already inside basic prices; product taxes and subsidies take basic prices to market prices.' },
    others: [
      { text: 'By subtracting depreciation', mistake: 'Moved from gross to net instead.', why: 'Depreciation separates gross from net, not basic from market prices.' },
      { text: 'By adding net factor income from abroad', mistake: 'Moved from domestic to national instead.', why: 'Net factor income from abroad separates GDP from GNP.' },
    ],
  },
  {
    ask: 'What do India’s estimates at constant prices measure?',
    correct: 'Output valued at the prices of a chosen base year, so that changes show changes in quantity',
    key: { text: 'Output valued at the prices of the year in which it is produced', mistake: 'Described current prices.', why: 'Current-price estimates use each year’s own prices; constant-price estimates use the prices of a base year.' },
    others: [
      { text: 'Output valued at an average of the last five years’ prices', mistake: 'Thought constant prices are a moving average.', why: 'Constant prices are the prices of one fixed base year.' },
      { text: 'Output valued at world prices', mistake: 'Took world prices.', why: 'Constant prices are Indian prices of the base year.' },
    ],
  },
  {
    ask: 'In India, who prepares the estimates of state income (net state domestic product) for each state?',
    correct: 'The State Directorates of Economics and Statistics, with advice from the central statistical office',
    key: { text: 'The Finance Commission', mistake: 'Named the body that shares central taxes among the states.', why: 'The Finance Commission uses state data but does not estimate state income.' },
    others: [
      { text: 'The Reserve Bank of India', mistake: 'Named the central bank.', why: 'The Reserve Bank does not compile state income estimates.' },
      { text: 'Each state’s Legislative Assembly', mistake: 'Named the state legislature.', why: 'The legislature passes the state budget; statistics offices prepare the estimates.' },
    ],
  },
  {
    ask: 'The output of a national railway, telecom network, bank or central government office cannot be pinned to any one state. What are such activities called in India’s state income estimates, and how are they treated?',
    correct: 'Supra-regional sectors, estimated for the whole country and then allocated to the states',
    key: { text: 'The primary sector of each state', mistake: 'Took them for the primary sector.', why: 'The primary sector is agriculture, forestry, fishing and mining; these activities are services that span many states.' },
    others: [
      { text: 'Activities left out of state income altogether', mistake: 'Thought they are left out.', why: 'Their output is estimated for the country and shared among the states on suitable indicators.' },
      { text: 'Activities counted in full by every state they pass through', mistake: 'Thought each state counts them in full.', why: 'That would count the same output many times; it is allocated among the states instead.' },
    ],
  },
  {
    ask: 'India cannot estimate its national income wholly by one method. Which pairing matches how value added is usually estimated?',
    correct: 'Agriculture by the product method, small-scale industry by the income method, construction by the expenditure method',
    key: { text: 'Agriculture by the income method, small-scale industry by the product method, construction by the expenditure method', mistake: 'Swapped the methods for agriculture and small-scale industry.', why: 'Farm output is valued directly (product method); small units are reached through the incomes they pay.' },
    others: [
      { text: 'Every sector by the expenditure method alone', mistake: 'Thought one method covers every sector.', why: 'Data limits make India use different methods in different sectors.' },
      { text: 'Agriculture by the expenditure method, small-scale industry by the income method, construction by the product method', mistake: 'Swapped the methods for agriculture and construction.', why: 'Construction is reached through spending on it; agriculture through the value of its output.' },
    ],
  },
  {
    ask: 'Why is the base year of India’s national accounts revised from time to time?',
    correct: 'So that the prices and the structure of the economy used in the estimates stay up to date',
    key: { text: 'So that nominal GDP equals real GDP in every year', mistake: 'Thought revision makes the two measures equal.', why: 'Nominal and real GDP are equal only in the base year itself.' },
    others: [
      { text: 'So that the estimates follow the calendar year', mistake: 'Linked the base year to the accounting period.', why: 'The accounting period is the financial year whatever the base year.' },
      { text: 'So that depreciation no longer needs to be estimated', mistake: 'Linked the base year to depreciation.', why: 'Depreciation is estimated in every year, whatever the base year.' },
    ],
  },
];

export const indiaMeasurementTemplate: Template<McqQuestion> = {
  // v2: the body is named as both editions name it, and state income, supra-regional sectors and
  // the use of different methods in different sectors are asked about.
  ...mcqMeta('measurement-in-india', 'c8', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const f = rng.pick(INDIA_FACTS);
    return textMcq(rng, {
      prompt: rich(f.ask),
      conventions: [],
      hints: ['Think of who compiles the accounts, for which period, and at which prices.'],
      working: [{ title: 'Answer', text: f.correct }],
      explanation: `${f.correct}.`,
      correct: f.correct,
      errors: [err(f.key.text, f.key.mistake, f.key.why, true), ...f.others.map((o) => err(o.text, o.mistake, o.why))],
    });
  }),
  verify(q) {
    const f = INDIA_FACTS.find((x) => x.ask === q.prompt.text);
    return f !== undefined && correctText(q) === f.correct;
  },
};

// ---------------------------------------------------------------- c8: GDP from value added by industry

const SECTORS = ['Agriculture, forestry and fishing', 'Industry', 'Services'] as const;

export const indiaGvaToGdpTemplate: Template<McqQuestion> = {
  ...mcqMeta('gdp-from-industry-gva', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const services = amt(rng, 30000, 300000, 100);
    const agri = share(services, 25, 40, rng);
    const ind = share(services, 45, 65, rng);
    const gva = agri + ind + services;
    const prodTax = share(gva, 9, 13, rng);
    const prodSub = share(gva, 1, 3, rng);
    const gdp = gva + prodTax - prodSub;
    const year = rng.pick(YEARS);
    return numericMcq(rng, {
      prompt: rich(`Estimates of gross value added at basic prices, at current prices, for ${year} are shown with product taxes and subsidies. What is GDP at market prices?`, [
        items([[`${SECTORS[0]}: GVA at basic prices`, agri], [`${SECTORS[1]}: GVA at basic prices`, ind], [`${SECTORS[2]}: GVA at basic prices`, services], ['Product taxes', prodTax], ['Product subsidies', prodSub]]),
      ]),
      conventions: [CRORE_YEAR, PRODUCT_TAXES, 'GDP at market prices = total GVA at basic prices + product taxes − product subsidies.'],
      hints: ['Add the value added of the three sectors.', 'Then add product taxes and take out product subsidies.'],
      working: [
        { title: 'Total GVA at basic prices', text: sumLine([['+', agri], ['+', ind], ['+', services]], gva) },
        { title: 'GDP at market prices', text: sumLine([['+', gva], ['+', prodTax], ['−', prodSub]], gdp) },
      ],
      explanation: `The three sectors add ${crore(gva)} at basic prices; product taxes less product subsidies take this to GDP at market prices of ${crore(gdp)}.`,
      answer: gdp,
      errors: [
        err(gva, 'Stopped at total gross value added.', 'GDP at market prices adds product taxes and subtracts product subsidies.', true),
        err(gva + prodTax + prodSub, 'Added the product subsidies.', 'Subsidies lower market prices below basic prices, so they are subtracted.'),
        err(gva - prodTax + prodSub, 'Reversed the signs of the product taxes and subsidies.', 'Product taxes raise the price buyers pay, so they are added.'),
        err(gva + prodTax, 'Ignored the product subsidies.', 'Product subsidies are taken out of GVA plus product taxes.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    let total = 0;
    for (const [label, v] of m) total += /GVA at basic prices/.test(label) ? v : 0;
    return shows(q, total + (m.get('Product taxes') ?? NaN) - (m.get('Product subsidies') ?? NaN));
  },
};

// ---------------------------------------------------------------- c8: growth of GDP at constant prices

export const indiaConstantGrowthTemplate: Template<McqQuestion> = {
  ...mcqMeta('constant-price-gdp-growth', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const y1 = rng.pick(YEARS.slice(0, 3));
    const y2 = nextYear(y1);
    const services1 = amt(rng, 30000, 300000, 100);
    const a1 = share(services1, 25, 40, rng);
    const i1 = share(services1, 45, 65, rng);
    const grow = (x: number, lo: number, hi: number) => Math.round((x * (1000 + rng.int(lo, hi))) / 1000 / 10) * 10;
    const a2 = grow(a1, 5, 60);
    const i2 = grow(i1, 20, 110);
    const s2 = grow(services1, 40, 120);
    const t1 = share(a1 + i1 + services1, 7, 11, rng);
    const t2 = grow(t1, 50, 150);
    const g1 = a1 + i1 + services1;
    const g2 = a2 + i2 + s2;
    const gdp1 = g1 + t1;
    const gdp2 = g2 + t2;
    const g = roundSafe(growthPct(gdp1, gdp2), 2);
    const gvaGrowth = growthPct(g1, g2);
    if (g === null || Math.abs(g - gvaGrowth) < 0.03) return null;
    const rates = [growthPct(a1, a2), growthPct(i1, i2), growthPct(services1, s2)];
    const rows = [
      [`${SECTORS[0]}: GVA`, count(a1), count(a2)],
      [`${SECTORS[1]}: GVA`, count(i1), count(i2)],
      [`${SECTORS[2]}: GVA`, count(services1), count(s2)],
      ['Product taxes less product subsidies', count(t1), count(t2)],
    ];
    return numericMcq(rng, {
      prompt: rich(`The table gives gross value added at basic prices by sector, and net product taxes, all at constant (base-year) prices. By what percentage did GDP at constant prices grow in ${y2}?`, [
        table(['Item (₹ crore, constant prices)', y1, y2], rows),
      ]),
      conventions: ['GDP at market prices = total GVA at basic prices + product taxes − product subsidies.', ROUND_2DP],
      hints: ['Build GDP for each year before working out the growth.', 'Sector growth rates cannot simply be averaged, because the sectors differ in size.'],
      working: [
        { title: `GDP ${y1}`, text: `${count(a1)} + ${count(i1)} + ${count(services1)} + ${count(t1)} = ${count(gdp1)}` },
        { title: `GDP ${y2}`, text: `${count(a2)} + ${count(i2)} + ${count(s2)} + ${count(t2)} = ${count(gdp2)}` },
        { title: 'Growth', text: `(${count(gdp2)} − ${count(gdp1)}) ÷ ${count(gdp1)} × 100 = ${pct2(g)}` },
      ],
      explanation: `GDP at constant prices rose from ${crore(gdp1)} to ${crore(gdp2)}, a growth of ${pct2(g)}.`,
      answer: g,
      errors: [
        err(gvaGrowth, 'Gave the growth of total GVA, leaving out net product taxes.', 'GDP at market prices includes product taxes less subsidies in both years.', true),
        err((rates[0]! + rates[1]! + rates[2]!) / 3, 'Took a simple average of the sector growth rates.', 'Sectors of different sizes must be weighted; adding up the levels does this.'),
        err(growthPct(services1, s2), 'Gave the growth of the largest sector only.', 'GDP covers all sectors and net product taxes.'),
        err(((gdp2 - gdp1) / gdp2) * 100, 'Measured the change against the later year.', 'Growth is measured against the earlier year.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const sum = (c: number) => rows.reduce((s, r) => s + readNumber(r[c]), 0);
    return shows(q, (sum(2) / sum(1) - 1) * 100);
  },
};
