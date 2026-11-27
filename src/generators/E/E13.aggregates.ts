/**
 * E13 aggregate templates (c1): the vocabulary of the national accounts, GDP to GNP through net
 * factor income from abroad, gross to net through depreciation, market prices to factor cost
 * through net indirect taxes, and basic prices. Each verify reads the printed item table and
 * rebuilds the aggregate in a different order from the generator.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { nfia, nit, nnpFcFromGdpMp } from './E13.math';
import {
  CRORE_YEAR,
  L,
  NFIA_RULE,
  NIT_RULE,
  NI_IS_NNP_FC,
  PRODUCT_TAXES,
  aggregateMcq,
  amount,
  amt,
  correctText,
  crore,
  economy,
  err,
  fixedItems,
  fixedVerdict,
  items,
  itemsOf,
  mcqMeta,
  readNumber,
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

// ---------------------------------------------------------------- c1: what a term means

interface Term {
  term: string;
  definition: string;
  confused: string;
  /** Words found in this definition and in no other. */
  marker: RegExp;
}

export const TERMS: Term[] = [
  {
    term: 'Gross domestic product',
    definition: 'The market value of all final goods and services produced within the domestic territory of a country during a year.',
    confused: 'Gross national product',
    marker: /produced within the domestic territory/,
  },
  {
    term: 'Gross national product',
    definition: 'The market value of all final goods and services produced by the normal residents of a country during a year, at home or abroad.',
    confused: 'Gross domestic product',
    marker: /produced by the normal residents/,
  },
  {
    term: 'Net factor income from abroad',
    definition: 'Factor income earned by normal residents from abroad less factor income earned by non-residents within the domestic territory.',
    confused: 'Gross national product',
    marker: /less factor income earned by non-residents/,
  },
  {
    term: 'Depreciation',
    definition: 'The fall in the value of fixed capital during the year through normal wear and tear and expected obsolescence.',
    confused: 'Intermediate consumption',
    marker: /normal wear and tear/,
  },
  {
    term: 'Net indirect taxes',
    definition: 'Indirect taxes less subsidies.',
    confused: 'Depreciation',
    marker: /Indirect taxes less subsidies\./,
  },
  {
    term: 'National income',
    definition: 'Net national product at factor cost: the total factor income earned by the normal residents of a country during a year.',
    confused: 'Personal income',
    marker: /total factor income earned by the normal residents/,
  },
  {
    term: 'Transfer payment',
    definition: 'A payment received without any good or service being given in return, such as an old-age pension.',
    confused: 'Mixed income',
    marker: /without any good or service being given in return/,
  },
  {
    term: 'Intermediate consumption',
    definition: 'The value of goods and services used up as inputs in producing other goods and services during the year.',
    confused: 'Depreciation',
    marker: /used up as inputs/,
  },
  {
    term: 'Mixed income',
    definition: 'The income of self-employed persons, in which the returns to their labour, land and capital cannot be separated.',
    confused: 'Transfer payment',
    marker: /cannot be separated/,
  },
  {
    term: 'Personal income',
    definition: 'The income actually received by households from all sources, transfer payments included, before personal direct taxes.',
    confused: 'National income',
    marker: /actually received by households/,
  },
  {
    term: 'Real GDP',
    definition: 'GDP valued at the constant prices of a base year.',
    confused: 'Nominal GDP',
    marker: /constant prices of a base year/,
  },
  {
    term: 'Nominal GDP',
    definition: 'GDP valued at the prices of the year in which the output is produced.',
    confused: 'Real GDP',
    marker: /prices of the year in which the output is produced/,
  },
];

/** Lower-case the first letter of a sentence, but leave an acronym such as GDP alone. */
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

export const termDefinitionTemplate: Template<McqQuestion> = {
  ...mcqMeta('term-definition', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const target = rng.pick(TERMS);
    const askTerm = rng.bool();
    const where = rng.pick(['a news report on the economy', 'a revision note', 'a budget speech summary', 'an economics quiz', 'a statistics office release']);
    const others = TERMS.filter((t) => t.term !== target.term);
    const errors = others.map((t) =>
      err(
        askTerm ? t.term : t.definition,
        t.term === target.confused ? `Mixed up “${target.term}” with “${t.term}”.` : `Picked “${t.term}”, which means something else.`,
        `${t.term}: ${lowerFirst(t.definition)}`,
        t.term === target.confused ? true : undefined,
      ),
    );
    const text = askTerm
      ? rng.pick([
          `This description appears in ${where}: “${target.definition}” Which term does it describe?`,
          `Which term matches this description, taken from ${where}?\n\n${target.definition}`,
        ])
      : rng.pick([`In ${where}, the term “${target.term}” is used. What does it mean?`, `What does the term “${target.term}”, used in ${where}, mean?`]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: [askTerm ? 'Ask whether the description is about where output is produced, who produces it, or what is deducted.' : 'Think of where the term sits in the chain from GDP to national income.'],
      working: [{ title: 'Meaning', text: `${target.term}: ${lowerFirst(target.definition)}` }],
      explanation: `${target.term} means ${lowerFirst(target.definition)}`,
      correct: askTerm ? target.term : target.definition,
      errors,
    });
  }),
  verify(q) {
    const answer = correctText(q);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const byMarker = (s: string) => TERMS.filter((t) => t.marker.test(s)).map((t) => t.term);
    const named = TERMS.find((t) => t.term === quoted);
    if (named) return byMarker(answer).join() === named.term;
    return byMarker(q.prompt.text).join() === answer;
  },
};

// ---------------------------------------------------------------- c1: GNP from GDP

export const gnpFromGdpTemplate: Template<McqQuestion> = {
  ...mcqMeta('gnp-from-gdp', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const gdp = amt(rng, 20000, 400000, 100);
    const fia = share(gdp, 1, 6, rng);
    const fpa = share(gdp, 1, 6, rng);
    if (Math.abs(fia - fpa) < gdp * 0.01) return null;
    const dep = share(gdp, 6, 12, rng);
    const withDep = rng.bool();
    const net = nfia(fia, fpa);
    const answer = gdp + net;
    const rows: [string, number][] = [[L.gdpMp, gdp], [L.fia, fia], [L.fpa, fpa]];
    if (withDep) rows.push([L.dep, dep]);
    const errors = [
      err(gdp - net, 'Applied net factor income from abroad with the wrong sign.', 'Income received from abroad is added and income paid to abroad is subtracted, not the other way round.', true),
      err(gdp + fia + fpa, 'Added the factor income paid to abroad as well.', 'Factor income paid to non-residents is earned inside the country by others, so it is taken out of GDP to reach GNP.'),
      err(gdp + fia, 'Added the income received from abroad but forgot the income paid to abroad.', 'GNP adds net factor income from abroad: received less paid.'),
      err(gdp, 'Took GNP to be the same as GDP.', 'GNP differs from GDP by net factor income from abroad.'),
    ];
    if (withDep) errors.push(err(answer - dep, 'Also subtracted depreciation.', 'Subtracting depreciation gives net national product; GNP is a gross figure.'));
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows,
      ask: 'What is the gross national product at market prices?',
      conventions: [CRORE_YEAR, NFIA_RULE],
      hints: ['GNP = GDP + net factor income from abroad.', 'Net factor income from abroad is received less paid; it can be negative.'],
      working: [
        { title: 'Net factor income from abroad', text: `${crore(fia)} − ${crore(fpa)} = ${net < 0 ? '−' : ''}${crore(Math.abs(net))}` },
        { title: 'GNP at market prices', text: `${crore(gdp)} ${net < 0 ? '−' : '+'} ${crore(Math.abs(net))} = ${crore(answer)}` },
      ],
      explanation: `GNP adds to GDP what residents earn abroad and takes out what non-residents earn here, giving ${crore(answer)}.`,
      answer,
      errors,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const value = amount(m, L.gdpMp) - amount(m, L.fpa) + amount(m, L.fia);
    return shows(q, value);
  },
};

// ---------------------------------------------------------------- c1: NDP at factor cost from GDP at market prices

export const ndpFcFromGdpMpTemplate: Template<McqQuestion> = {
  ...mcqMeta('ndp-fc-from-gdp-mp', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const gdp = amt(rng, 20000, 400000, 100);
    const dep = share(gdp, 6, 12, rng);
    const it = share(gdp, 8, 14, rng);
    const sub = share(gdp, 1, 4, rng);
    const net = nit(it, sub);
    const answer = gdp - dep - net;
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: [[L.gdpMp, gdp], [L.dep, dep], [L.it, it], [L.sub, sub]],
      ask: 'What is the net domestic product at factor cost?',
      conventions: [CRORE_YEAR, NIT_RULE],
      hints: ['Gross to net: subtract depreciation.', 'Market prices to factor cost: subtract net indirect taxes (indirect taxes less subsidies).'],
      working: [
        { title: 'Net indirect taxes', text: `${crore(it)} − ${crore(sub)} = ${crore(net)}` },
        { title: 'NDP at factor cost', text: sumLine([['+', gdp], ['−', dep], ['−', net]], answer) },
      ],
      explanation: `Taking out depreciation and net indirect taxes from GDP at market prices leaves ${crore(answer)}.`,
      answer,
      errors: [
        err(gdp - dep + net, 'Added net indirect taxes instead of subtracting them.', 'Market prices include indirect taxes (less subsidies); factor cost is what producers receive, so they are taken out.', true),
        err(gdp - net, 'Left depreciation in.', 'That is GDP at factor cost; net product needs depreciation deducted.'),
        err(gdp - dep - it - sub, 'Subtracted the subsidies as well as the indirect taxes.', 'Subsidies raise what producers receive above the market price, so they are added back: net indirect taxes = taxes − subsidies.'),
        err(gdp - dep - it, 'Ignored the subsidies.', 'Factor cost = market price − indirect taxes + subsidies.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const value = amount(m, L.gdpMp) - amount(m, L.it) + amount(m, L.sub) - amount(m, L.dep);
    return shows(q, value);
  },
};

// ---------------------------------------------------------------- c1: basic prices

export const basicPricesTemplate: Template<McqQuestion> = {
  ...mcqMeta('basic-prices', 'c1', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const fc = amt(rng, 20000, 400000, 100);
    const pTax = share(fc, 1, 3, rng);
    const pSub = share(fc, 1, 2, rng);
    const prodTax = share(fc, 8, 13, rng);
    const prodSub = share(fc, 1, 4, rng);
    if (pTax === pSub || prodTax <= prodSub) return null;
    const basic = fc + pTax - pSub;
    const mp = basic + prodTax - prodSub;
    const askMp = rng.bool();
    const answer = askMp ? mp : basic;
    const errors = askMp
      ? [
          err(basic, 'Stopped at GVA at basic prices.', 'GDP at market prices adds product taxes and takes out product subsidies on top of basic prices.', true),
          err(fc + prodTax - prodSub, 'Left out the production taxes and subsidies.', 'Basic prices already include production taxes less production subsidies; they stay in market prices.'),
          err(fc + pTax + pSub + prodTax + prodSub, 'Added every subsidy as though it were a tax.', 'Subsidies lower the price paid, so they are subtracted.'),
          err(basic + prodTax + prodSub, 'Added the product subsidies.', 'Product subsidies make the market price lower than the basic price, so they are subtracted.'),
        ]
      : [
          err(mp, 'Included product taxes and subsidies in basic prices.', 'Basic prices include production taxes less production subsidies only; product taxes and subsidies come in at market prices.', true),
          err(fc + pTax + pSub, 'Added the production subsidies.', 'Production subsidies are subtracted: basic prices = factor cost + production taxes − production subsidies.'),
          err(fc - pTax + pSub, 'Reversed the signs: subtracted production taxes and added production subsidies.', 'Production taxes raise the price producers charge above factor cost, so they are added.'),
          err(fc + prodTax - prodSub, 'Used the product taxes and subsidies in place of the production taxes and subsidies.', 'Product taxes and subsidies are charged per unit sold and belong in market prices, not basic prices.'),
        ];
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: [[L.gvaFc, fc], [L.pTax, pTax], [L.pSub, pSub], [L.prodTax, prodTax], [L.prodSub, prodSub]],
      ask: askMp ? 'What is the gross domestic product at market prices?' : 'What is the gross value added at basic prices?',
      conventions: [CRORE_YEAR, PRODUCT_TAXES],
      hints: ['Basic prices = factor cost + production taxes − production subsidies.', 'Market prices = basic prices + product taxes − product subsidies.'],
      working: [
        { title: 'GVA at basic prices', text: sumLine([['+', fc], ['+', pTax], ['−', pSub]], basic) },
        ...(askMp ? [{ title: 'GDP at market prices', text: sumLine([['+', basic], ['+', prodTax], ['−', prodSub]], mp) }] : []),
      ],
      explanation: askMp
        ? `Production taxes less production subsidies take factor cost to basic prices (${crore(basic)}); product taxes less product subsidies take basic prices to market prices (${crore(mp)}).`
        : `Basic prices add only production taxes less production subsidies to factor cost, giving ${crore(basic)}.`,
      answer,
      errors,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const production = amount(m, L.pTax) - amount(m, L.pSub);
    const product = amount(m, L.prodTax) - amount(m, L.prodSub);
    const askMp = /market prices\?$/.test(q.prompt.text);
    return shows(q, amount(m, L.gvaFc) + production + (askMp ? product : 0));
  },
};

// ---------------------------------------------------------------- c1: national income from GDP at market prices

export const nnpFcFromGdpMpTemplate: Template<McqQuestion> = {
  ...mcqMeta('national-income-from-gdp', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const gdp = amt(rng, 20000, 400000, 100);
    const dep = share(gdp, 6, 12, rng);
    const fia = share(gdp, 1, 5, rng);
    const fpa = share(gdp, 1, 5, rng);
    const it = share(gdp, 8, 14, rng);
    const sub = share(gdp, 1, 4, rng);
    if (Math.abs(fia - fpa) < gdp * 0.01) return null;
    const n = nfia(fia, fpa);
    const t = nit(it, sub);
    const answer = nnpFcFromGdpMp({ gdpMp: gdp, depreciation: dep, nfia: n, nit: t });
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: [[L.gdpMp, gdp], [L.dep, dep], [L.fia, fia], [L.fpa, fpa], [L.it, it], [L.sub, sub]],
      ask: rng.pick(['What is the national income?', 'Find the national income (net national product at factor cost).']),
      conventions: [CRORE_YEAR, NI_IS_NNP_FC, NIT_RULE, NFIA_RULE],
      hints: ['Make three moves from GDP at market prices: domestic to national, gross to net, market prices to factor cost.', 'NNP at factor cost = GDP at market prices + NFIA − depreciation − net indirect taxes.'],
      working: [
        { title: 'Net factor income from abroad', text: `${crore(fia)} − ${crore(fpa)} = ${n < 0 ? '−' : ''}${crore(Math.abs(n))}` },
        { title: 'Net indirect taxes', text: `${crore(it)} − ${crore(sub)} = ${crore(t)}` },
        { title: 'National income', text: sumLine([['+', gdp], [n < 0 ? '−' : '+', Math.abs(n)], ['−', dep], ['−', t]], answer) },
      ],
      explanation: `Adding net factor income from abroad and taking out depreciation and net indirect taxes gives national income of ${crore(answer)}.`,
      answer,
      errors: [
        err(gdp + n - dep + t, 'Added net indirect taxes instead of subtracting them.', 'Net indirect taxes are part of market prices but not of factor incomes, so they are subtracted.', true),
        err(gdp + n - t, 'Left depreciation in.', 'That is GNP at factor cost; national income is a net figure.'),
        err(gdp - n - dep - t, 'Applied net factor income from abroad with the wrong sign.', 'Income received from abroad is added and income paid to abroad is subtracted.'),
        err(gdp + n - dep - it - sub, 'Subtracted the subsidies as well as the indirect taxes.', 'Subsidies are added back on the way to factor cost.'),
        err(gdp - dep - t, 'Left out net factor income from abroad.', 'That is NDP at factor cost; national income is a national, not a domestic, figure.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const ndpFc = amount(m, L.gdpMp) - amount(m, L.dep) - amount(m, L.it) + amount(m, L.sub);
    return shows(q, ndpFc + amount(m, L.fia) - amount(m, L.fpa));
  },
};

// ---------------------------------------------------------------- c1: true or false on the aggregates

const AGGREGATE_FACTS: FixedTf[] = [
  {
    statement: 'When net factor income from abroad is negative, gross national product is smaller than gross domestic product.',
    answer: true,
    reason: 'GNP = GDP + net factor income from abroad, so a negative net factor income makes GNP smaller than GDP.',
    mistake: 'Thought GNP is always larger than GDP.',
    why: 'GNP exceeds GDP only when residents earn more abroad than non-residents earn here.',
  },
  {
    statement: 'Gross national product exceeds gross domestic product when factor income paid to abroad exceeds factor income received from abroad.',
    answer: false,
    reason: 'When more factor income is paid to abroad than received, net factor income from abroad is negative, so GNP is smaller than GDP.',
    mistake: 'Applied net factor income from abroad with the wrong sign.',
    why: 'Factor income paid to abroad is subtracted from GDP to reach GNP.',
  },
  {
    statement: 'When subsidies exceed indirect taxes, GDP at factor cost is larger than GDP at market prices.',
    answer: true,
    reason: 'Factor cost = market prices − net indirect taxes; negative net indirect taxes make factor cost the larger figure.',
    mistake: 'Thought market-price figures are always the larger.',
    why: 'Market prices exceed factor cost only when indirect taxes exceed subsidies.',
  },
  {
    statement: 'Net national product at market prices is always larger than national income.',
    answer: false,
    reason: 'National income = NNP at market prices − net indirect taxes; when subsidies exceed indirect taxes, national income is the larger.',
    mistake: 'Assumed net indirect taxes are always positive.',
    why: 'Net indirect taxes are taxes less subsidies, and subsidies can be the larger.',
  },
  {
    statement: 'Net domestic product at market prices can never exceed gross domestic product at market prices.',
    answer: true,
    reason: 'NDP = GDP − depreciation, and depreciation cannot be negative, so NDP is never larger than GDP.',
    mistake: 'Confused gross-to-net with domestic-to-national.',
    why: 'Only depreciation separates gross from net, and it is never negative.',
  },
  {
    statement: 'Gross domestic product includes the income earned in India by a foreign bank’s Indian branch.',
    answer: true,
    reason: 'Domestic product counts all production within the domestic territory, whoever owns the producer.',
    mistake: 'Treated domestic product as production by residents only.',
    why: 'That is the national concept; domestic product is about where production takes place.',
  },
];

function ndpClaim(rng: Rng): TfItem | null {
  const gdp = amt(rng, 20000, 300000, 100);
  const dep = share(gdp, 6, 12, rng);
  const it = share(gdp, 8, 14, rng);
  const sub = share(gdp, 1, 4, rng);
  const right = gdp - dep - (it - sub);
  const slip = gdp - dep + (it - sub);
  const truth = rng.bool();
  const claimed = truth ? right : slip;
  return {
    statement: `From the figures below, net domestic product at factor cost is ${crore(claimed)}.`,
    answer: truth,
    reason: truth
      ? `GDP at market prices − depreciation − (indirect taxes − subsidies) = ${crore(right)}, as claimed.`
      : `Net indirect taxes must be subtracted, not added: NDP at factor cost = ${crore(right)}.`,
    mistake: truth ? 'Rejected a correct figure.' : 'Added net indirect taxes on the way to factor cost.',
    why: truth ? 'Depreciation and net indirect taxes taken out of GDP at market prices give exactly the claimed figure.' : 'Factor cost is market price less indirect taxes plus subsidies.',
    working: `${crore(gdp)} − ${crore(dep)} − (${crore(it)} − ${crore(sub)}) = ${crore(right)}`,
    tables: [items([[L.gdpMp, gdp], [L.dep, dep], [L.it, it], [L.sub, sub]])],
    conventions: [CRORE_YEAR, NIT_RULE],
  };
}

export const tfAggregateTemplate: Template<TfQuestion> = tfTemplate({
  name: 'tf-aggregates',
  conceptId: 'c1',
  difficulty: 'medium',
  items: [...fixedItems(AGGREGATE_FACTS), ndpClaim, ndpClaim, ndpClaim],
  hints: ['Write the link as an equation: GNP = GDP + NFIA; net = gross − depreciation; factor cost = market prices − net indirect taxes.', 'Ask what happens when the item linking the two is negative.'],
  judge(q) {
    const fixed = fixedVerdict(AGGREGATE_FACTS, q);
    if (fixed !== undefined) return fixed;
    const m = itemsOf(q);
    const claimed = readNumber(/is (₹ [\d,]+ crore)/.exec(statementOf(q))?.[1]);
    if (!Number.isFinite(claimed) || m.size === 0) return undefined;
    return claimed === amount(m, L.gdpMp) - amount(m, L.it) + amount(m, L.sub) - amount(m, L.dep);
  },
});
