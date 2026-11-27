/**
 * E21 Exchange rates: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Paper 4 conventions: rates are question data, printed as such, never a claim about the
 * market today; curves are given in words, tables or straight lines, never as a picture to read. No
 * dated figure is used, so nothing here goes through facts.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E21';
const HW = 'hw';
const GIVEN = 'Every rate and price here is given data for this exercise, not a current market figure.';
const CETERIS = 'Other things remain equal apart from the change stated.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'The exchange rate and its quotes',
    oneLiner: 'An exchange rate prices one currency in another: a direct quote is local currency per foreign unit, an indirect quote the reverse, and a cross rate comes through a third currency.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c2',
    title: 'Exchange rate regimes',
    oneLiner: 'Rates may float freely, float under management, or be fixed; a fixed rate gives stability without flexibility, and a floating rate gives flexibility with less stability.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c3',
    title: 'Nominal, real and effective rates',
    oneLiner: 'The nominal rate trades currencies, the real rate trades goods, and REER is NEER divided by a price deflator; a rise in REER means a loss of competitiveness.',
    links: ['c1', 'c8'],
  },
  {
    id: 'c4',
    title: 'The foreign exchange market',
    oneLiner: 'An over-the-counter network of active and passive players, with spot and forward deals, where arbitrage keeps rates alike and the dollar serves as vehicle currency.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c5',
    title: 'Determination of the exchange rate',
    oneLiner: 'Demand for and supply of foreign currency set the nominal rate where the quantities are equal, and payments abroad and receipts from abroad feed the two sides.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Appreciation and depreciation',
    oneLiner: 'A rise in the home currency price of foreign currency is home depreciation and foreign appreciation at once; each currency’s percentage is measured on its own price.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Devaluation and revaluation',
    oneLiner: 'Devaluation and revaluation are official changes in a fixed par value; depreciation and appreciation are market movements under a floating rate.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c8',
    title: 'Effects on the domestic economy',
    oneLiner: 'Depreciation helps exports and output but adds to inflation and to foreign debt burdens; appreciation does the reverse, and the result depends on the cycle and on elasticities.',
    links: ['c3', 'c6'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E21:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'The rate moves from ₹ 88 per dollar to ₹ 92 per dollar. What has happened?' },
    conventions: [GIVEN],
    hints: ['Does one rupee now buy more of a dollar, or less?'],
    working: [{ title: 'Reading the move', text: 'More rupees are needed for each dollar, so the rupee buys less.' }],
    explanation: 'A rise in rupees per dollar is rupee depreciation and dollar appreciation at the same time.',
    options: [
      { id: 'a', text: 'The rupee has appreciated and the dollar has depreciated' },
      { id: 'b', text: 'The rupee has depreciated and the dollar has appreciated' },
      { id: 'c', text: 'Both currencies have appreciated' },
      { id: 'd', text: 'Both currencies have depreciated' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Read a higher rupee figure as a stronger rupee.', why: 'The figure counts rupees per dollar, so a higher figure means a weaker rupee.', key: true },
      { value: 'c', mistake: 'Saw no link between the two currencies.', why: 'If one currency gains against another, the other must lose.' },
      { value: 'd', mistake: 'Saw no link between the two currencies.', why: 'If one currency loses against another, the other must gain.' },
    ],
  },
  {
    id: 'lesson:E21:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'The rupee depreciates against the dollar. What does this do to an Indian textile exporter paid in dollars and to an Indian refinery paying for crude oil in dollars?' },
    conventions: [CETERIS],
    hints: ['Who turns dollars into rupees, and who turns rupees into dollars?'],
    working: [{ title: 'Each party', text: 'The exporter gets more rupees for each dollar; the refinery needs more rupees for each dollar.' }],
    explanation: 'Depreciation helps those who receive foreign currency and hurts those who pay it.',
    options: [
      { id: 'a', text: 'Both gain' },
      { id: 'b', text: 'Both lose' },
      { id: 'c', text: 'The refinery gains and the exporter loses' },
      { id: 'd', text: 'The exporter gains and the refinery loses' },
    ],
    answer: 'd',
    errors: [
      { value: 'c', mistake: 'Reversed the winner and the loser.', why: 'That is the effect of an appreciation.', key: true },
      { value: 'a', mistake: 'Took depreciation as good for all firms.', why: 'A payer of dollars needs more rupees.' },
      { value: 'b', mistake: 'Took depreciation as bad for all firms.', why: 'A receiver of dollars gets more rupees.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A price for money itself**',
      'Sunita in Surat buys cotton yarn from Vietnam, and a bank in Chennai lends to a client in dollars. Each deal needs one currency swapped for another, so each needs a price: the exchange rate, the rate at which the currency of one country exchanges for the currency of another.',
      '',
      'A **foreign currency transaction** is one denominated in, or settled in, a foreign currency. It covers buying or selling goods and services priced in a foreign currency, borrowing or lending such amounts, becoming a party to an unperformed forward contract, and otherwise acquiring or disposing of assets or incurring or settling liabilities in a foreign currency.',
      '',
      '• **Direct quote** (European quotation): local currency per one unit of foreign currency, such as ₹ 88 per $ 1 in India. The foreign currency is the **base**, and the domestic currency is the **counter**.',
      '• **Indirect quote** (American quotation): foreign currency per one unit of local currency, such as $ 0.0125 per ₹ 1. The domestic currency is the base.',
      '• **Cross rate**: the rate between Y and Z, derived from the pairs X and Y, and X and Z.',
      '',
      'The two quotes are reciprocals: ₹ 80 per $ 1 is $ 0.0125 per ₹ 1.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Exchange rate regimes, from no official role to a fixed value. Under a soft peg the market generally sets the rate; under a hard peg the central bank sets a fixed and unchanging value',
      head: ['Feature', 'Free float (flexible)', 'Managed float', 'Fixed (pegged)'],
      rows: [
        ['Who sets the rate', 'Demand and supply alone', 'Demand and supply, with the central bank buying or selling to influence it', 'Government policy: a value against a currency, a basket or gold'],
        ['Main merits', 'Independent monetary policy; the rate can be a policy tool; no need for huge reserves; self-regulating, and a buffer against world swings', 'Sudden large swings can be held back', 'No fluctuation, so less risk and lower transaction costs; more trade and investment; less speculation; discipline and lower inflation; credibility of monetary policy'],
        ['Main drawback', 'Unpredictable: volatile rates add a risk premium to cross-border deals', 'Intervention is likely to have only a small effect, and reserves are needed', 'No flexibility; the central bank must stand ready to intervene and hold adequate reserves'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why trade depends on the real rate**',
      'A buyer of a currency cares about what it can buy. The **nominal rate** trades one currency for another, and a country has many of them, so economists use an exchange rate index: a single measure of a currency’s international value.',
      'The **real rate** trades goods for goods: how many of a good in one country exchange for one in another. Convert the two prices into one currency, then compare them.',
      'Say a kilogram of tea costs ₹ 900 in India and $ 8 abroad, with $ 1 = ₹ 90. In dollars, the Indian tea costs $ 10, so one kilogram of Indian tea trades for 1.25 kilograms abroad.',
      '**Real rate = nominal rate × domestic price ÷ foreign price**, with the nominal rate stated as foreign currency per one unit of domestic currency: 1 ÷ 90 × 900 ÷ 8 = 1.25. For a whole economy, use price indices in place of prices.',
      '**NEER** measures a currency’s value against a weighted average of various foreign currencies. **REER** is NEER ÷ a price deflator or index of costs. A rise in REER means exports become dearer and imports cheaper, which indicates a loss in trade competitiveness.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**How the forex market works**',
      'The foreign exchange market is an over-the-counter, electronically linked network with very narrow spreads, not a physical place.',
      '',
      '• **Active players (market makers)**: commercial banks and brokerage houses, which come out with their own prices.',
      '• **Passive players**: those who trade at offered quotations, for payment of trade contracts, foreign investment, tourism, speculation or hedging (insurance against an unfavourable rate change).',
      '• **Spot rate**: for current transactions with immediate delivery; settlement by and large takes two days.',
      '• **Forward rate**: agreed now for a future date. Above the spot rate it is a **forward premium**, and below it a **forward discount**. Futures do the same job but differ in settlement and delivery.',
      '• **Arbitrage**: risk-less profit from price differences at different dealing places. It keeps rates alike everywhere.',
      '• **Vehicle currency**: the US dollar, used in most deals even when it is the national currency of neither party.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: the rate in a free market',
    steps: [
      { title: 'Who wants dollars', md: 'Demand for foreign currency comes from buying goods and services abroad, gifts and grants, investment income paid abroad, buying financial assets, opening foreign bank accounts, acquiring real capital, and speculation and hedging.' },
      { title: 'Who brings dollars', md: 'Supply comes from exports, transfers to the home country, investment income received, foreign direct and portfolio investment, bank deposits placed here, and speculation.' },
      { title: 'Equilibrium', md: 'The demand curve for dollars slopes down and the supply curve slopes up. With D = 900 − 4R and S = 100 + 6R, in $ million, D = S gives 800 = 10R, so R = ₹ 80 and $ 580 million changes hands.' },
      { title: 'More demand', md: 'Imports rise, and dollars demanded rise by 50 million at every rate: D = 950 − 4R. Now 850 = 10R, so R = ₹ 85. More rupees are needed for a dollar, so the rupee has depreciated.' },
      { title: 'More supply', md: 'Starting again, dollars supplied rise by 50 million at every rate: S = 150 + 6R. Now 750 = 10R, so R = ₹ 75. Fewer rupees are needed for a dollar, so the rupee has appreciated.' },
    ],
  },
  {
    type: 'steps',
    title: 'Worked example: measuring the change',
    steps: [
      { title: 'The two currencies', md: 'The rate moves from ₹ 80 to ₹ 100 per dollar. Home-currency depreciation is the same event as foreign-currency appreciation.' },
      { title: 'The dollar', md: 'Its own price is in rupees: (100 − 80) ÷ 80 = 25%. The dollar has appreciated by 25%.' },
      { title: 'The rupee', md: 'Its own price is in dollars: from $ 0.0125 to $ 0.01, a fall of 0.0025 ÷ 0.0125 = 20%. The rupee has depreciated by 20%.' },
      { title: 'Official or market', md: 'If a central bank had cut a fixed par value this way, the word would be **devaluation**; an official rise is **revaluation**. Depreciation and appreciation are the words for market movements under a floating rate.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'What a change in the rate does at home, other things equal. An official devaluation or revaluation works through prices in the same direction as a depreciation or an appreciation',
      head: ['Area', 'Depreciation', 'Appreciation'],
      rows: [
        ['Relative prices', 'Exports cheaper, imports dearer', 'Exports dearer, imports cheaper'],
        ['Winners and losers', 'Exporters gain; importers lose', 'Importers and consumers gain; exporters lose'],
        ['Output and jobs', 'Spending switches to home goods, so output expands if the economy can meet the demand; a gain to labour-intensive exporters', 'Aggregate demand falls, and growth is likely to suffer; firms have reason to innovate and cut costs'],
        ['Prices', 'Consumer inflation in the short run through imported goods and demand, and cost-push through imported inputs; no incentive to cut policy rates', 'Less inflation through cheaper imports, lower costs and lower demand; better living standards'],
        ['Current account (chiefly exports less imports of goods and services)', 'Improves only if export earnings rise faster than import spending', 'Tends to worsen; may improve if demand for exports and imports is relatively inelastic'],
        ['Debt', 'Burden rises on unhedged foreign borrowings and on foreign currency government debt', 'Burden falls'],
        ['Cycle', '—', 'In a recession, demand falls further and unemployment rises; in a boom, inflationary pressure is trimmed'],
        ['Investors', 'Forecasting and hedging get harder; foreign investors turn cautious, and portfolio and direct flows are likely to shrink', 'Loss of competitiveness is insignificant if the strength comes from strong fundamentals'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why no country simply wants a weak or a strong currency**',
      'All countries would like steady rates, which remove risk from trade and investment. Yet a country may accept a weaker rate to stimulate exports and aggregate demand, or a stronger rate to fight inflation.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E21.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Exchange rate and foreign currency transactions', 'An exchange rate is the rate at which one country’s currency exchanges for another’s. A foreign currency transaction is denominated in, or settled in, a foreign currency: trade, loans, unperformed forward contracts and other such assets or liabilities.', 'A Pune firm buying machines priced in euros has a foreign currency transaction.', 'Thinking only imports and exports count.'),
  card(2, 'c1', 'Direct and indirect quotes', 'Direct (European) quote: local currency per one foreign unit. Indirect (American) quote: foreign currency per one local unit. In a direct quote the foreign currency is the base; in an indirect quote the domestic currency is the base.', 'In India, ₹ 80 per $ 1 is direct, and $ 0.0125 per ₹ 1 is indirect.', 'Swapping the currency labels without inverting the figure.'),
  card(3, 'c1', 'Cross rate', 'The rate between two currencies derived from each one’s rate against a third.', 'With $ 1 = ₹ 80 and € 1 = ₹ 100, € 1 = $ 1.25.', 'Dividing the rates the wrong way round.'),
  card(4, 'c2', 'Free float and managed float', 'Free float: market forces alone set the rate. Managed float: the rate still moves, but the government or central bank buys or sells currency to influence it, typically against sudden large swings.', 'A central bank selling its currency to slow a sharp rise is managing a float.', 'Calling any official buying of currency a fixed rate.'),
  card(5, 'c2', 'Fixed rate, hard peg and soft peg', 'A fixed or pegged rate is announced by a government against a currency, a basket or gold. Under a hard peg the central bank sets a fixed and unchanging value; under a soft peg the market generally sets the rate.', 'A value held unchanged against the dollar for years is a hard peg.', 'Swapping the hard and soft pegs.'),
  card(6, 'c2', 'Merits of a fixed rate', 'No currency fluctuation, so less risk and lower transaction costs; more trade and investment; less speculation; discipline on the central bank and lower inflation; credibility of monetary policy. But it needs reserves and readiness to intervene.', 'An exporter can price next year’s sales without worrying about the rate.', 'Forgetting that a fixed rate needs reserves.'),
  card(7, 'c2', 'Merits of a floating rate', 'Greatest advantage: independent monetary policy. The rate can also be a policy tool, and no huge reserves are needed. Greatest disadvantage: volatile rates create uncertainty and add a risk premium to cross-border deals.', 'A central bank can set rates for home needs with no peg to defend.', 'Listing exchange stability as a merit of a float.'),
  card(8, 'c3', 'Nominal and real exchange rates', 'The nominal rate trades currency for currency. The real rate trades goods for goods. Real rate = nominal rate × domestic price ÷ foreign price, with the nominal rate as foreign currency per one domestic unit. Trade flows follow the real rate.', 'Tea at ₹ 900 in India and $ 8 abroad, with $ 1 = ₹ 90, gives 1.25 kilograms abroad for one in India.', 'Comparing prices in two currencies without converting first.'),
  card(9, 'c3', 'NEER and REER', 'NEER measures a currency against a weighted average of various foreign currencies. REER is NEER ÷ a price deflator or index of costs. A rise in REER means dearer exports, cheaper imports and a loss of trade competitiveness.', 'NEER of 126 with a deflator of 1.20 gives REER of 105.', 'Reading a rise in REER as a gain in competitiveness.'),
  card(10, 'c4', 'Forex market players', 'An over-the-counter electronic network, not a place. Active players, or market makers, are commercial banks and brokerage houses that quote their own prices. Passive players trade at offered quotations.', 'A tourist buying dollars from a bank is a passive player.', 'Thinking the market meets in one building.'),
  card(11, 'c4', 'Spot and forward rates', 'Spot rate: for current deals, with settlement generally in two days. Forward rate: agreed now for a future date. Forward above spot is a premium; forward below spot is a discount. Selling euros for dollars forward is sold euros forward and bought dollars forward.', 'Spot ₹ 88 and three-month forward ₹ 89 give a premium of ₹ 1.', 'Calling a higher forward rate a discount.'),
  card(12, 'c4', 'Arbitrage, speculation and hedging', 'Arbitrage is risk-less profit from price gaps at different places, and it keeps rates alike everywhere. Speculation is a risky bet on future rates. Hedging is cover against an unfavourable rate change.', 'Buying dollars at ₹ 80 in one centre and selling at ₹ 81 in another at the same moment is arbitrage.', 'Calling a bet on tomorrow’s rate arbitrage.'),
  card(13, 'c4', 'Vehicle currency', 'A currency used in most deals even when it is the national currency of neither party. The US dollar holds this role.', 'A Thai exporter and a Kenyan importer may settle in dollars.', 'Thinking a vehicle currency must belong to one of the parties.'),
  card(14, 'c5', 'Demand for foreign currency', 'Comes from buying foreign goods and services, unilateral transfers, investment income paid abroad, buying assets or real capital abroad, foreign bank accounts, and speculation and hedging.', 'Repaying a foreign loan needs dollars, so it adds to demand.', 'Putting a payment abroad on the supply side.'),
  card(15, 'c5', 'Supply of foreign currency', 'Comes from exports, unilateral transfers to the home country, investment income received, foreign direct and portfolio investment, bank deposits placed at home, and speculation.', 'Money sent home by workers abroad adds to supply.', 'Putting a receipt from abroad on the demand side.'),
  card(16, 'c5', 'Equilibrium exchange rate', 'The demand curve for foreign currency slopes down and the supply curve slopes up; their intersection gives the equilibrium rate and quantity.', 'With D = 900 − 4R and S = 100 + 6R, R = ₹ 80 and $ 580 million changes hands.', 'Adding the two constants instead of subtracting.'),
  card(17, 'c6', 'Appreciation and depreciation', 'Home depreciation, the same event as foreign appreciation: the home currency price of foreign currency rises. Home appreciation, or foreign depreciation: that price falls.', 'From ₹ 80 to ₹ 84 per dollar, the rupee depreciates and the dollar appreciates.', 'Reading a higher rupee figure as a stronger rupee.'),
  card(18, 'c6', 'Shifts in a floating market', 'Demand for foreign currency shifting right, or its supply shifting left, raises the rate, and the home currency depreciates. Supply shifting right, or demand shifting left, lowers the rate, and the home currency appreciates.', 'A surge of foreign investment raises dollar supply, and the rupee appreciates.', 'Moving the wrong curve for the event.'),
  card(19, 'c6', 'Size of a change', 'Each currency’s percentage is measured on its own price, so the two differ. From ₹ 80 to ₹ 100 per dollar, the dollar rises by 25% and the rupee falls by 20%.', 'From ₹ 90 to ₹ 108, the dollar rises by 20% and the rupee falls by 16.67%.', 'Using the same percentage for both currencies.'),
  card(20, 'c7', 'Devaluation and revaluation', 'Devaluation is a deliberate official cut in the otherwise fixed par value of a currency; revaluation is a discrete official increase. Both belong to fixed or nearly fixed rates.', 'A central bank declaring a new par value 12% lower has devalued.', 'Calling a market fall devaluation.'),
  card(21, 'c7', 'Market against official change', 'Depreciation and appreciation are market movements under a floating rate. Devaluation and revaluation are official acts on a par value.', 'Heavy imports weakening a floating currency is depreciation.', 'Treating the two pairs of words as the same.'),
  card(22, 'c8', 'Depreciation: trade and output', 'Exports get cheaper for foreigners and imports dearer at home. Spending switches to home goods, so the overall effect on output is expansionary, if the economy can supply the goods. Exporters gain and importers lose.', 'A ₹ 900 Indian shirt costs a foreigner less after the rupee falls.', 'Assuming more output with no capacity to supply it.'),
  card(23, 'c8', 'Depreciation: costs and risks', 'Adds to consumer inflation in the short run and to cost-push through imported inputs. Raises the burden of unhedged foreign borrowing and of foreign currency government debt. May widen the current account deficit. Foreign investors turn cautious.', 'A firm with an unhedged dollar loan needs more rupees to repay it.', 'Treating depreciation as good news for everyone.'),
  card(24, 'c8', 'Appreciation', 'Exports fall and imports rise, so aggregate demand falls. Inflation eases through cheaper imports and lower costs. In a recession it adds to unemployment; in a boom it trims inflation. Firms have reason to innovate. Loss of competitiveness is slight if fundamentals are strong.', 'A boom cools when appreciation cuts net exports.', 'Forgetting that the effect depends on the stage of the cycle.'),
  card(25, 'c8', 'Appreciation and the current account', 'The current account records a country’s current dealings with the world, chiefly exports and imports of goods and services. After an appreciation, larger deficits are the usual result, but the effect depends on elasticity. Relatively inelastic demand for exports and imports may improve the current account. The higher the elasticity of export demand, the greater the fall in export value.', 'Goods with few substitutes may hold their value after an appreciation.', 'Saying appreciation always worsens the current account.'),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  options: [string, string, string, string];
  answer: OptionId;
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

function hw(s: HwSpec): McqQuestion {
  return {
    id: `hw:${T}:${String(s.n).padStart(2, '0')}`,
    templateId: HW,
    topicId: T,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks: 1,
    prompt: { text: s.text },
    conventions: s.conventions,
    hints: s.hints,
    working: s.working.map(([title, text]) => ({ title, text })),
    explanation: s.explanation,
    options: s.options.map((text, i) => ({ id: IDS[i] as OptionId, text })),
    answer: s.answer,
    errors: IDS.filter((id) => id !== s.answer).map((id) => {
      const e = s.errors[id];
      if (!e) throw new Error(`hw ${s.n}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'For a resident of India, which of these is a direct quote?',
    conventions: [GIVEN],
    hints: ['Which currency is counted as one unit?'],
    working: [['Reasoning', 'A direct quote is local currency per one unit of foreign currency: rupees per euro.']],
    explanation: 'In India, a direct quote prices one foreign unit in rupees.',
    options: ['$ 0.02 per ₹ 1', '€ 0.90 per $ 1', '₹ 90 per € 1', '£ 0.80 per € 1'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took an indirect quote as direct.', why: 'Foreign currency per one rupee is an indirect quote.', key: true },
      b: { mistake: 'Picked a rate with no rupee in it.', why: 'A rate between two foreign currencies is neither form for a resident of India.' },
      d: { mistake: 'Picked a rate with no rupee in it.', why: 'A rate between two foreign currencies is neither form for a resident of India.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Under which regime must the central bank stand ready to intervene and hold adequate reserves for this purpose?',
    conventions: [],
    hints: ['Who has a rate to defend?'],
    working: [['Reasoning', 'A fixed rate has to be defended by buying and selling in the market.']],
    explanation: 'The duty to intervene is the price of a fixed rate.',
    options: ['A fixed exchange rate', 'A free float', 'Any regime with no central bank', 'A regime with no foreign trade'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took a free float as needing reserves.', why: 'Under a free float, the central bank has no duty to intervene.', key: true },
      c: { mistake: 'Removed the body that acts.', why: 'The duty rests on a central bank.' },
      d: { mistake: 'Removed the need for foreign exchange.', why: 'With no foreign trade, there would be little use for foreign exchange reserves.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c7',
    difficulty: 'easy',
    text: 'A floating currency loses value because more of it is sold than bought. What is this called?',
    conventions: [],
    hints: ['Did an official decide it?'],
    working: [['Reasoning', 'A market-driven fall under a floating rate is depreciation.']],
    explanation: 'Depreciation comes from the market; devaluation is an official act.',
    options: ['Revaluation', 'Depreciation', 'Devaluation', 'Appreciation'],
    answer: 'b',
    errors: {
      c: { mistake: 'Used the official word for a market movement.', why: 'Devaluation is an official cut in a fixed par value.', key: true },
      a: { mistake: 'Used the official word for a rise.', why: 'Revaluation is an official increase.' },
      d: { mistake: 'Got the direction wrong.', why: 'Appreciation is a rise in value.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'Which of these is the same thing as home-currency depreciation?',
    conventions: [],
    hints: ['One currency’s fall is another’s rise.'],
    working: [['Reasoning', 'If the home currency buys less foreign currency, foreign currency buys more home currency.']],
    explanation: 'Home-currency depreciation is foreign-currency appreciation.',
    options: ['A fall in the home currency price of foreign currency', 'A rise in the foreign currency price of home currency', 'A rise in the home currency price of foreign currency', 'A rise in the home currency’s value against foreign currency'],
    answer: 'c',
    errors: {
      a: { mistake: 'Described home-currency appreciation.', why: 'A fall in the home price of foreign currency means the home currency has gained.', key: true },
      b: { mistake: 'Described the same appreciation from the other side.', why: 'A rise in the foreign price of the home currency means the home currency has gained.' },
      d: { mistake: 'Used the opposite direction.', why: 'A rise in the home currency’s value is appreciation.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'One rupee exchanges for 2 units of a foreign currency. India’s price index is 130 and the foreign country’s is 100. What is India’s real exchange rate?',
    conventions: ['Real exchange rate = nominal exchange rate × domestic price level ÷ foreign price level.', 'The nominal rate is stated as units of foreign currency per one unit of domestic currency.', GIVEN],
    hints: ['Domestic prices go on top.'],
    working: [['Real rate', '2 × 130 ÷ 100 = 2.60']],
    explanation: 'The nominal rate is scaled up by the ratio of domestic to foreign prices.',
    options: ['1.54', '2.60', '2.00', '1.30'],
    answer: 'b',
    errors: {
      a: { mistake: 'Turned the price ratio upside down.', why: '2 × 100 ÷ 130 is 1.54; the domestic index goes on top.', key: true },
      c: { mistake: 'Ignored the price levels.', why: 'That is the nominal rate.' },
      d: { mistake: 'Left out the nominal rate.', why: 'The price ratio must be multiplied by the nominal rate.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c1',
    difficulty: 'medium',
    text: 'In Delhi, £ 1 = ₹ 120 and € 1 = ₹ 100. What is the cross rate: how many euros does £ 1 buy?',
    conventions: [GIVEN],
    hints: ['Divide the rupee price of the pound by the rupee price of the euro.'],
    working: [['Cross rate', '₹ 120 ÷ ₹ 100 = 1.20, so £ 1 = € 1.20']],
    explanation: 'The rupees that buy a pound would buy 1.20 euros.',
    options: ['€ 1.20', '€ 0.83', '€ 0.20', '€ 0.17'],
    answer: 'a',
    errors: {
      b: { mistake: 'Divided the rates the wrong way round.', why: '100 ÷ 120 gives the pounds bought by one euro.', key: true },
      c: { mistake: 'Found the percentage gap between the rates.', why: '(120 − 100) ÷ 100 is a gap, not a rate.' },
      d: { mistake: 'Found the gap as a share of the larger rate.', why: '(120 − 100) ÷ 120 is a share, not a rate.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'The rate moves from ₹ 90 to ₹ 108 per dollar. By what percentage has the rupee depreciated?',
    conventions: ['The percentage change in a currency’s value is the change in its own price in the other currency ÷ its old price.', 'Percentages are rounded to two decimal places.', GIVEN],
    hints: ['Use the rupee’s own price, in dollars.'],
    working: [['Rupee', '(1 ÷ 90 − 1 ÷ 108) ÷ (1 ÷ 90) = 18 ÷ 108 = 16.67%']],
    explanation: 'The dollar has risen by 20%, but the rupee has fallen by less, because each is measured on its own price.',
    options: ['20.00%', '18.18%', '18.00%', '16.67%'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave the dollar’s percentage change.', why: '18 ÷ 90 is the rise in the dollar, measured in rupees.', key: true },
      b: { mistake: 'Measured the change from the average of the two rates.', why: '18 ÷ 99 uses a base that belongs to neither currency.' },
      c: { mistake: 'Took the gap in rupees as a percentage.', why: 'A gap must be divided by a base.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'The spot rate is ₹ 88 per dollar and the six-month forward rate is ₹ 86 per dollar. What does this show about the dollar?',
    conventions: ['A forward premium means the forward rate is above the spot rate; a forward discount means it is below.', GIVEN],
    hints: ['Compare the forward rate with the spot rate.'],
    working: [['Compare', '₹ 86 is below ₹ 88 by ₹ 2.']],
    explanation: 'A forward rate below the spot rate is a forward discount.',
    options: ['A forward premium of ₹ 2 per dollar', 'A forward discount of ₹ 4 per dollar', 'A forward discount of ₹ 86 per dollar', 'A forward discount of ₹ 2 per dollar'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took a lower forward rate as a premium.', why: 'The forward rate is below the spot rate here.', key: true },
      b: { mistake: 'Doubled the gap to make it yearly.', why: 'The question asks for the gap per dollar over the six months.' },
      c: { mistake: 'Gave the forward rate as the gap.', why: 'The discount is the gap between the rates.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Under a floating rate, the rupee price of the dollar stands above its equilibrium. What happens next?',
    conventions: [CETERIS],
    hints: ['Compare quantities at a rate above equilibrium.'],
    working: [['Reasoning', 'Above equilibrium, dollars supplied exceed dollars demanded, so the rate falls and the rupee gains.']],
    explanation: 'A surplus of dollars pushes the rate down to equilibrium.',
    options: ['Dollars are in surplus, the rate falls and the rupee appreciates', 'Dollars are in shortage, the rate rises and the rupee depreciates', 'Dollars are in surplus, the rate rises and the rupee depreciates', 'Nothing happens, as any rate can last under a float'],
    answer: 'a',
    errors: {
      b: { mistake: 'Reversed the two sides of the market.', why: 'The demand curve slopes down, so at a high rate fewer dollars are wanted.', key: true },
      c: { mistake: 'Moved the rate the wrong way.', why: 'A surplus pushes a price down.' },
      d: { mistake: 'Took any rate as an equilibrium.', why: 'Only the rate that clears the market can last.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'An Indian exporter expects $ 40,000 and has not hedged. The rate moves from ₹ 82 to ₹ 78 per dollar before the money arrives. What happens to the rupee proceeds?',
    conventions: ['The rate on the day of receipt applies.', GIVEN],
    hints: ['Find the change in the rate, then apply it to the dollars.'],
    working: [['Change', '$ 40,000 × (₹ 82 − ₹ 78) = ₹ 1,60,000 less']],
    explanation: 'An appreciation of the rupee cuts what exporters receive for each dollar.',
    options: ['They rise by ₹ 1,60,000', 'They fall by ₹ 40,000', 'They fall by ₹ 1,60,000', 'They fall by ₹ 31,20,000'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took a lower rate as good for an exporter.', why: 'Each dollar now fetches fewer rupees.', key: true },
      b: { mistake: 'Took the fall as ₹ 1 per dollar.', why: 'The rate has fallen by ₹ 4.' },
      d: { mistake: 'Gave the new proceeds as the fall.', why: '₹ 31,20,000 is the amount received, not the change.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c3',
    difficulty: 'complex',
    text: 'A country’s NEER stands at 126 and its price deflator at 120. What is its REER?',
    conventions: ['REER = NEER ÷ (price deflator ÷ 100).', GIVEN],
    hints: ['Express the deflator as a ratio to 100.'],
    working: [['REER', '126 ÷ 1.20 = 105']],
    explanation: 'REER takes NEER and strips out the price level.',
    options: ['151.20', '105.00', '126.00', '1.05'],
    answer: 'b',
    errors: {
      c: { mistake: 'Stopped at NEER.', why: 'REER needs the division by the deflator.', key: true },
      a: { mistake: 'Multiplied by the deflator.', why: 'REER divides NEER by the deflator.' },
      d: { mistake: 'Divided by 120, not by 1.20.', why: 'The deflator is first taken as a ratio to 100.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'A country wants to steer interest rates by its home needs and does not want to hold large reserves. It accepts more uncertainty in trade. Which regime fits these aims?',
    conventions: [],
    hints: ['Which regime leaves monetary policy free?'],
    working: [['Reasoning', 'A floating rate gives independent monetary policy and needs no large reserves; its cost is volatile rates.']],
    explanation: 'The aims listed match the merits and the drawback of a floating rate.',
    options: ['A floating exchange rate', 'A fixed exchange rate', 'A hard peg', 'A peg to a basket of currencies'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took a fixed rate as leaving policy free.', why: 'A fixed rate ties monetary policy and needs reserves.', key: true },
      c: { mistake: 'Took the most rigid regime.', why: 'A hard peg needs the most defence and gives the least freedom.' },
      d: { mistake: 'Took a basket as removing the peg.', why: 'A basket peg is still a fixed rate.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a price for money itself'),
  cardsLevel(T, 2, 'Cards: quotes, regimes, markets and effects'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E21.exchange-terms', 'E21.regime-terms', 'E21.real-terms', 'E21.forex-terms', 'E21.devaluation-terms', 'E21.demand-or-supply'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First quotes and effects', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2, 3, 4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Cross, real and percentage figures', 10, 0.7, {
    templateIds: ['E21.cross-rate', 'E21.real-rate-one-good', 'E21.real-rate-indices', 'E21.percent-change', 'E21.rupee-bill'],
    handwrittenIds: hwIds(6, 7),
  }),
  questionLevel(T, 7, 'medium', 'Regimes, forwards and market moves', 10, 0.7, {
    templateIds: ['E21.regime-merits', 'E21.forward-premium', 'E21.equilibrium-from-schedule', 'E21.event-and-rupee', 'E21.policy-or-market'],
    handwrittenIds: hwIds(8, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(10, 11, 12) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 10) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Exchange rate', definition: 'The rate at which the currency of one country exchanges for the currency of another.' },
  { term: 'Direct quote', definition: 'Local currency per one unit of foreign currency.' },
  { term: 'Indirect quote', definition: 'Foreign currency per one unit of local currency.' },
  { term: 'Cross rate', definition: 'A rate between two currencies derived from each one’s rate against a third.' },
  { term: 'Managed float', definition: 'A floating rate that the government or central bank influences by buying or selling currency.' },
  { term: 'Pegged rate', definition: 'A fixed rate announced against a currency, a basket of currencies or gold.' },
  { term: 'Real exchange rate', definition: 'The rate at which goods and services of one country trade for those of another.' },
  { term: 'NEER', definition: 'Nominal effective exchange rate: a currency’s value against a weighted average of foreign currencies.' },
  { term: 'REER', definition: 'Real effective exchange rate: NEER divided by a price deflator or index of costs.' },
  { term: 'Forward premium', definition: 'The excess of a forward rate over the spot rate.' },
  { term: 'Forward discount', definition: 'The shortfall of a forward rate below the spot rate.' },
  { term: 'Arbitrage', definition: 'Risk-less profit from price differences of an asset at different dealing places.' },
  { term: 'Hedging', definition: 'Insurance against losses from an unfavourable change in a rate.' },
  { term: 'Vehicle currency', definition: 'A currency used in deals even when it is the national currency of neither party.' },
  { term: 'Current account', definition: 'The record of a country’s current dealings with the rest of the world, chiefly its exports and imports of goods and services.' },
  { term: 'Devaluation', definition: 'A deliberate official cut in the otherwise fixed par value of a currency.' },
  { term: 'Revaluation', definition: 'A discrete official increase in the otherwise fixed par value of a currency.' },
  { term: 'Depreciation', definition: 'A fall in a currency’s value through market forces under a floating rate.' },
  { term: 'Appreciation', definition: 'A rise in a currency’s value through market forces under a floating rate.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U9',
    unitTitle: 'International Trade',
    title: 'Exchange rates',
    summary:
      'How currencies are quoted and priced, the regimes that govern them, nominal, real and effective rates, how the foreign exchange market works and sets a rate, the difference between market and official changes in value, and what a change in the rate does to the domestic economy.',
    order: 21,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
