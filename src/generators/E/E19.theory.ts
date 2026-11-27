/**
 * E19 theory banks: why nations trade and the case against open trade (c1), mercantilism and the
 * theories by name (c2), comparative advantage in words (c3), Heckscher-Ohlin and how it differs from
 * the theory of comparative costs (c4), and new trade theory (c5). Every wrong option is a named
 * confusion: a greater advantage taken for a lower absolute cost, stocks taken for abundance, or a
 * gain from scale taken for a gain from factor endowments.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { fixedMcqTemplate, pickTemplate, statementTemplate, termTemplate, tfStatementTemplate } from './E01.shared';
import type { FixedMcq, Sided, Statement, Term } from './E01.shared';
import { CAPITAL_GOODS, LABOUR_GOODS } from './E19.advantage';
import { answerText, err, mcqMeta, own, textMcq, withRetries, type McqBody } from './E19.shared';

// ---------------------------------------------------------------- c1 easy: gain or cost of open trade

export const CLAIM_FOR = 'For';
export const CLAIM_AGAINST = 'Against';

export const TRADE_CLAIMS: Sided[] = [
  { text: 'A wider market lets firms reap the gains from division of labour.', side: CLAIM_FOR, why: 'Selling to more buyers allows finer specialisation and larger-scale production.', mistake: 'Took a gain from a wider market for a cost of trade.' },
  { text: 'Foreign competition makes a domestic monopoly less likely.', side: CLAIM_FOR, why: 'Rivals from abroad limit the power of a single home seller.', mistake: 'Took more competition for a harm to the country.', trap: true },
  { text: 'Inputs and components can be sourced abroad at competitive prices.', side: CLAIM_FOR, why: 'Cheaper inputs lead to better products at lower prices.', mistake: 'Thought buying inputs abroad can only harm a country.' },
  { text: 'New markets broaden the productive base and diversify exports.', side: CLAIM_FOR, why: 'New outlets open up new production possibilities.', mistake: 'Took export diversification for risky dependence.' },
  { text: 'Exchanges between trading partners strengthen bonds between nations.', side: CLAIM_FOR, why: 'Mutually gainful dealings between citizens promote harmony and cooperation.', mistake: 'Thought trade only breeds rivalry.' },
  { text: 'Emerging economies can move up the global value chain.', side: CLAIM_FOR, why: 'Better quality and standards raise the value of their products.', mistake: 'Thought trade always keeps poor countries at the low end.' },
  { text: 'An economic crisis in one country is carried quickly to others.', side: CLAIM_AGAINST, why: 'Trade links transmit trade cycles from one country to the next.', mistake: 'Took the spread of crises for a gain from integration.', trap: true },
  { text: 'Large global firms can easily outperform domestic firms in poor countries.', side: CLAIM_AGAINST, why: 'Financially stronger transnational companies can exploit weaker economies.', mistake: 'Took the power of large firms for simple efficiency.' },
  { text: 'Natural resources may be exhausted in a shorter span of time.', side: CLAIM_AGAINST, why: 'Environmental damage of this kind can harm society at large.', mistake: 'Took faster use of resources for efficient use.', trap: true },
  { text: 'Dependence on foreign nations can weaken a poor country’s economic autonomy.', side: CLAIM_AGAINST, why: 'Heavy reliance can be dangerous in wars and in other political disturbances.', mistake: 'Thought reliance on foreign supplies carries no risk.' },
  { text: 'Too much export orientation can pull investment away from genuine domestic needs.', side: CLAIM_AGAINST, why: 'Investment may follow export markets rather than what the country most needs.', mistake: 'Thought more exports are always the best use of investment.' },
  { text: 'A trading partner’s policy can change suddenly, through a ban or high tariffs.', side: CLAIM_AGAINST, why: 'Trade carries risks from a lack of transparency and predictability in partners’ policies.', mistake: 'Did not see policy risk as a cost of trade.' },
];

export const tradeClaimTemplate = own(
  pickTemplate({
    name: 'for-or-against-open-trade',
    conceptId: 'c1',
    difficulty: 'easy',
    asks: { [CLAIM_FOR]: 'Which of these is an argument in favour of open trade?', [CLAIM_AGAINST]: 'Which of these is an argument against open trade?' },
    leads: [(c) => `${c.who} is preparing for a debate on open trade.`, () => 'Open international trade has its supporters and its critics.', (c) => `A college in ${c.town} is holding a discussion on liberal trade.`],
    items: TRADE_CLAIMS,
    hints: ['Ask whether the point describes a gain to efficiency, growth or cooperation, or a danger to a country’s firms, resources or independence.'],
  }),
);

// ---------------------------------------------------------------- c1 medium: statements about trade

export const TRADE_STATEMENTS: Statement[] = [
  { text: 'International trade is more complex than internal trade, because it can involve several currencies and different legal systems.', truth: true, reason: 'Trade across borders deals with varied currencies, laws and customers, which trade within a country does not.', mistake: 'Thought trade across borders is just like trade at home.', why: 'Crossing a border adds currencies, laws and policies to deal with.' },
  { text: 'International trade covers the exchange of services and resources as well as goods.', truth: true, reason: 'It is the exchange of goods, services and resources between countries.', mistake: 'Thought international trade covers only physical goods.', why: 'Services and resources also cross borders.' },
  { text: 'Trade can give a country the foreign exchange it needs to pay for imports.', truth: true, reason: 'Exports earn foreign currency, and that currency pays for what the country buys abroad.', mistake: 'Did not connect exports with paying for imports.', why: 'Imports must be paid for, and exports earn the means of payment.' },
  { text: 'Trade may not benefit all nations equally, especially if they differ greatly in wealth.', truth: true, reason: 'Unequal market access and an unfair trading system can widen the gaps between countries.', mistake: 'Thought gains from trade are always equal.', why: 'Trade can gain both sides without gaining them equally.' },
  { text: 'International trade is confined to goods that a country cannot produce at all.', truth: false, reason: 'Countries also import many goods they can produce, because buying them abroad may be gainful.', mistake: 'Thought trade happens only for goods a country cannot make.', why: 'The theories of trade explain why a country imports even what it can make.' },
  { text: 'International trade is the same as internal trade, as both use one currency and one set of laws.', truth: false, reason: 'International trade involves many currencies and legal systems, unlike trade within a country.', mistake: 'Thought trade across borders has no added complexity.', why: 'Different currencies and laws set international trade apart.' },
  { text: 'Open trade has no effect on innovation, because firms only sell the same goods in more places.', truth: false, reason: 'Trade supports technological change and stimulates innovation and research.', mistake: 'Thought trade leaves technology untouched.', why: 'Wider markets and rivals push firms to improve.' },
  { text: 'Critics of open trade hold that it always raises living standards equally in every country.', truth: false, reason: 'Critics argue the opposite: that trade may be unequal and may leave poorer countries exposed.', mistake: 'Gave the critics the view of the supporters.', why: 'The critics’ point is unequal gains and exposure to risk.' },
];

export const tradeStatementTemplate = own(
  statementTemplate({
    name: 'trade-statements',
    conceptId: 'c1',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is revising what international trade is and why it is debated.`, () => 'Read these statements about international trade.', (c) => `A study group in ${c.town} is judging these statements.`],
    statements: TRADE_STATEMENTS,
    hints: ['Trade across borders is wider and more complex than trade at home, and its gains are real but not always equal.'],
    keyTexts: ['International trade is confined to goods that a country cannot produce at all.', 'International trade is the same as internal trade, as both use one currency and one set of laws.'],
  }),
);

// ---------------------------------------------------------------- c2 easy: the theories by name

export const THEORY_TERMS: Term[] = [
  { term: 'Mercantilism', definition: 'The view that a nation grows rich and powerful by keeping exports large and imports small, so that precious metals flow in.', confused: 'Theory of absolute advantage' },
  { term: 'Theory of absolute advantage', definition: 'The view that a country should specialise in the good it can produce with fewer resources than the other country.', confused: 'Theory of comparative advantage' },
  { term: 'Theory of comparative advantage', definition: 'The view that even a country better at everything gains by exporting what it does relatively best and importing the rest.', confused: 'Theory of absolute advantage' },
  { term: 'Heckscher-Ohlin theory', definition: 'The view that countries export goods that use their relatively abundant factor of production intensively.', confused: 'Theory of comparative advantage' },
  { term: 'New trade theory', definition: 'The view that economies of scale and imperfect competition explain much trade between similar countries in similar goods.', confused: 'Heckscher-Ohlin theory' },
];

export const theoryTermTemplate = own(
  termTemplate({
    name: 'theory-by-name',
    conceptId: 'c2',
    difficulty: 'easy',
    terms: THEORY_TERMS,
    noun: 'theory',
    hint: 'Ask what each theory says trade rests on: precious metals, lower absolute cost, lower relative cost, factor endowments, or scale.',
  }),
);

// ---------------------------------------------------------------- c2 easy: true or false

export const THEORY_TF: Statement[] = [
  { text: 'Mercantilists wanted the state to push exports up and hold imports down.', truth: true, reason: 'They held that national power comes from a lasting excess of exports over imports, with the state controlling trade and industry.', mistake: 'Thought mercantilists favoured free trade.', why: 'Mercantilism relied on state control of trade.' },
  { text: 'Under the theory of absolute advantage, a country with no absolute advantage in anything does not trade.', truth: true, reason: 'That theory bases trade on a lower absolute cost, so without one there is no ground for trade.', mistake: 'Applied comparative advantage to a question about absolute advantage.', why: 'Absolute advantage needs each country to be better at something.' },
  { text: 'Adam Smith’s analysis used labour as the only input and assumed that labour does not move between countries.', truth: true, reason: 'Costs were measured by the labour needed, and labour was taken as mobile within a country but not between countries.', mistake: 'Thought the theory had many inputs or mobile labour.', why: 'Those are among the assumptions of the theory.' },
  { text: 'Ricardo showed that a country better at everything can still gain from trade.', truth: true, reason: 'Such a country exports the goods where its advantage is greatest and imports those where it is less.', mistake: 'Thought a country better at everything has nothing to gain.', why: 'Trade rests on relative, not absolute, costs.' },
  { text: 'Mercantilism held that all nations gain equally when imports are freely allowed.', truth: false, reason: 'Mercantilists saw wealth as coming from an excess of exports and wanted imports kept down by high tariffs.', mistake: 'Gave mercantilism the view of free traders.', why: 'Mercantilism aimed to minimise imports.' },
  { text: 'The theory of absolute advantage says that a country gains by making goods that take more hours than abroad.', truth: false, reason: 'An absolute advantage means producing the good with fewer resources than the other country.', mistake: 'Read more hours as an advantage.', why: 'Fewer hours, not more, mark the advantage.' },
  { text: 'Ricardo’s theory of comparative advantage was built on factor endowments.', truth: false, reason: 'Ricardo’s theory rests on the labour theory of value; factor endowments come from the Heckscher-Ohlin theory.', mistake: 'Swapped Ricardo’s basis with that of the modern theory.', why: 'Ricardo’s theory had labour as its one factor.' },
  { text: 'Comparative advantage shows that trade is a zero-sum game, as one country’s gain is the other’s loss.', truth: false, reason: 'Comparative advantage shows that total output rises with specialisation, so both sides can gain.', mistake: 'Thought gains from trade must come at the partner’s cost.', why: 'Specialising by comparative advantage makes the total larger.' },
];

export const tfTheoryTemplate: Template<TfQuestion> = own(
  tfStatementTemplate({
    name: 'tf-trade-theories',
    conceptId: 'c2',
    difficulty: 'easy',
    leads: [() => 'Here is a statement about the early theories of trade.', (c) => `${c.who} writes this sentence in a revision note on trade theories.`],
    statements: THEORY_TF,
    hints: ['Mercantilists: exports up, imports down. Smith: lower absolute cost. Ricardo: lower relative cost, on the labour theory of value.'],
  }),
);

// ---------------------------------------------------------------- c3 complex: comparative advantage in words

export const COMPARATIVE_CASES: FixedMcq[] = [
  {
    prompt: 'A lawyer in Kochi types faster than the office assistant, yet the lawyer leaves the typing to the assistant. Which idea of trade theory does this best show?',
    correct: 'Comparative advantage: the lawyer gives up more by typing, even with an absolute advantage in it.',
    wrong: [
      err('Absolute advantage: the lawyer should type, because the lawyer is faster.', 'Let absolute advantage decide the task.', 'By that logic the lawyer would do the typing; the point is what is given up by doing it.', true),
      err('Mercantilism: the lawyer wants to keep money in the office.', 'Brought in a theory about national stocks of precious metals.', 'Nothing here concerns exports, imports or precious metals.'),
      err('Heckscher-Ohlin: the lawyer has a larger stock of capital.', 'Brought in factor endowments.', 'The choice turns on opportunity cost, not on stocks of capital.'),
    ],
    working: 'An hour of typing costs the lawyer an hour of legal work, which is worth much more.',
    explanation: 'Each person should do the work where the opportunity cost is lower, as each country should under comparative advantage.',
  },
  {
    prompt: 'A country is three times as productive as its partner in footwear and five times as productive in turbines. What should it do?',
    correct: 'Export turbines and import footwear.',
    wrong: [
      err('Export both, as it is more productive in both.', 'Let absolute advantage decide.', 'It gains more by putting its resources where its lead is greatest, and buying the rest.', true),
      err('Export footwear and import turbines.', 'Reversed the two goods.', 'Its lead is wider in turbines, so that is its comparative advantage.'),
      err('Stay away from trade, because its partner has nothing to offer.', 'Thought a weaker partner cannot be useful.', 'The partner has a comparative advantage in footwear, where its disadvantage is smaller.'),
    ],
    working: 'Its lead is five times in turbines and three times in footwear, so turbines are where its advantage is greatest.',
    explanation: 'A country exports the good of its greatest advantage and imports the good of its lesser advantage.',
  },
  {
    prompt: 'Who removed the comparative cost theory’s dependence on labour alone, and how?',
    correct: 'Haberler, by restating it in terms of opportunity cost.',
    wrong: [
      err('Ricardo, by bringing in factor endowments.', 'Gave Ricardo a later development.', 'Ricardo’s own theory rests on the labour theory of value.', true),
      err('Adam Smith, by comparing absolute costs.', 'Named the earlier theory.', 'Absolute costs in Smith’s analysis were also measured in labour.'),
      err('Krugman, by bringing in economies of scale.', 'Named the theorist of intra-industry trade.', 'Economies of scale explain a different pattern of trade.'),
    ],
    working: 'Opportunity cost measures the cost of a good by what is given up, not by labour alone.',
    explanation: 'Haberler’s opportunity cost restatement freed comparative advantage from the labour theory of value.',
  },
  {
    prompt: 'Two countries specialise by comparative advantage. The total output of one good stays the same, and the total output of the other rises. What does the rise measure?',
    correct: 'The gain from trade.',
    wrong: [
      err('The loss to the country that gave up that good.', 'Thought one country must lose.', 'The extra output is new; it is not taken from either country.', true),
      err('The tariff revenue of the two countries.', 'Brought in a tariff.', 'No tariff is involved in this exchange.'),
      err('The difference in their factor endowments.', 'Brought in factor stocks.', 'Output totals show the result of specialisation, not the factor stocks.'),
    ],
    working: 'The same resources now make more in total, and that extra output can be shared.',
    explanation: 'Specialising by comparative advantage raises total output, and the increase is the gain from trade.',
  },
  {
    prompt: 'Why can a developing country trade profitably with advanced countries even if it has no absolute advantage in anything?',
    correct: 'Every country has a comparative advantage in some good.',
    wrong: [
      err('Advanced countries are required to buy its goods.', 'Thought trade depends on an obligation.', 'Trade here rests on relative costs, not on any requirement.', true),
      err('Its labour moves freely to the advanced countries.', 'Dropped the assumption that labour stays put.', 'The theory assumes that labour does not move between countries.'),
      err('It has an absolute advantage after all, in every good.', 'Contradicted the question.', 'The question says it has no absolute advantage.'),
    ],
    working: 'Comparative advantage compares each country’s own costs, so a country always has a good where its disadvantage is smallest.',
    explanation: 'Absolute advantage may be missing, but comparative advantage cannot be: it depends on relative costs within each country.',
  },
];

export const comparativeReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'comparative-reasoning',
    conceptId: 'c3',
    difficulty: 'complex',
    items: COMPARATIVE_CASES,
    hint: 'Comparative advantage is about what is given up, not about who is better outright.',
  }),
);

// ---------------------------------------------------------------- c4 medium: what Heckscher-Ohlin predicts

type Rich = 'labour' | 'capital';

const ENDOWMENT_LEAD: Record<Rich, string> = {
  labour: 'has many workers and few factories and machines, compared with its trading partner',
  capital: 'has many factories and machines and few workers, compared with its trading partner',
};

const ASK_HO = 'Which good does the Heckscher-Ohlin theory say it will tend to export?';
const RICARDIAN = 'Whichever good its workers make in the fewest hours';

export const hoPredictsTemplate: Template<McqQuestion> = {
  ...mcqMeta('factor-endowment-prediction', 'c4', 'medium'),
  generate: withRetries((rng: Rng): McqBody | null => {
    const kind = rng.pick<Rich>(['labour', 'capital']);
    const name = rng.pick(['Country F', 'Country G', 'Country H', 'Country K']);
    const abundant = kind === 'labour' ? LABOUR_GOODS : CAPITAL_GOODS;
    const scarce = kind === 'labour' ? CAPITAL_GOODS : LABOUR_GOODS;
    const right = rng.pick(abundant);
    const [w1, w2] = rng.shuffle([...scarce]) as [string, string];
    const label = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
    return textMcq(rng, {
      prompt: { text: `${name} ${ENDOWMENT_LEAD[kind]}. ${ASK_HO}` },
      conventions: [],
      hints: ['A country exports what uses its relatively abundant factor intensively.'],
      working: [
        { title: 'Abundant factor', text: `${name} is ${kind}-abundant.` },
        { title: 'Match', text: `${label(right)} use ${kind} intensively.` },
      ],
      explanation: `${name} tends to export ${right}, whose production uses its abundant factor, ${kind}, intensively.`,
      correct: label(right),
      errors: [
        err(label(w1), 'Matched the export to the scarce factor.', `${label(w1)} use intensively the factor that is scarce in ${name}, so they would be imported.`, true),
        err(label(w2), 'Matched the export to the scarce factor.', `${label(w2)} use intensively the factor that is scarce in ${name}, so they would be imported.`),
        err(RICARDIAN, 'Gave a labour-cost basis in place of factor endowments.', 'The Heckscher-Ohlin theory looks to factor endowments, not to labour productivity.'),
      ],
    });
  }),
  verify(q) {
    const kind: Rich | null = q.prompt.text.includes('many workers') ? 'labour' : q.prompt.text.includes('many factories') ? 'capital' : null;
    if (kind === null) return false;
    const list: readonly string[] = kind === 'labour' ? LABOUR_GOODS : CAPITAL_GOODS;
    return list.map((s) => s.toLowerCase()).includes(answerText(q).toLowerCase());
  },
};

// ---------------------------------------------------------------- c4 complex: reasoning on the factor-endowment theory

export const ENDOWMENT_CASES: FixedMcq[] = [
  {
    prompt: 'Before trade, wages are low in a labour-abundant country and high in a capital-abundant country. The two then move to free trade. What does the factor-price equalisation theorem predict?',
    correct: 'Wages and returns on capital converge across the two countries.',
    wrong: [
      err('Only the prices of goods converge, and wages stay as far apart as before.', 'Took the theorem to be about goods alone.', 'The theorem is about the prices of factors: wages and returns on capital.', true),
      err('Wages move further apart, because each country specialises.', 'Thought specialisation widens the gap.', 'Each country uses more of its abundant factor, which raises the price of that factor where it was low.'),
      err('Wages fall to the lower level in both countries, and returns on capital stay put.', 'Thought only one factor price moves, and only downwards.', 'The theorem says that both factor prices move towards each other across the countries.'),
    ],
    working: 'International trade tends to equalise factor prices, so wages and returns on capital move closer together.',
    explanation: 'With free trade, the factor-price equalisation theorem says that wages and returns on capital converge across countries.',
  },
  {
    prompt: 'Which question did the Heckscher-Ohlin theory answer that the theory of comparative costs had left open?',
    correct: 'Why comparative costs differ between countries.',
    wrong: [
      err('Whether a country better at everything can gain from trade.', 'Gave the result of the theory of comparative costs.', 'Ricardo had already shown that such a country gains.', true),
      err('Why similar countries trade similar goods.', 'Gave the question of new trade theory.', 'New trade theory takes up that pattern, which factor endowments do not explain.'),
      err('Why a nation should keep its exports above its imports.', 'Gave the concern of mercantilism.', 'That is a policy aim of mercantilism, not a question about the cause of cost differences.'),
    ],
    working: 'The theory of comparative costs takes the differences as given; the modern theory explains them by factor endowments.',
    explanation: 'The Heckscher-Ohlin theory explains differences in comparative costs by differences in factor endowments.',
  },
  {
    prompt: 'Which of these patterns of trade does the factor-endowment approach not account for?',
    correct: 'Two-way trade in similar products between countries with similar endowments.',
    wrong: [
      err('A labour-abundant country exporting labour-intensive goods.', 'Picked the theory’s own prediction.', 'This is exactly what the factor-endowment approach predicts.', true),
      err('A capital-abundant country exporting capital-intensive goods.', 'Picked the theory’s own prediction.', 'This is exactly what the factor-endowment approach predicts.'),
      err('A labour-abundant country importing capital-intensive goods.', 'Picked the theory’s own prediction.', 'A country imports goods that use its scarce factor intensively, as the approach predicts.'),
    ],
    working: 'Intra-industry trade between similar countries does not rest on differences in factor endowments.',
    explanation: 'Differences in endowments explain trade between unlike countries, not intra-industry trade between similar ones.',
  },
  {
    prompt: 'What is the view of economists today on factor endowments as a cause of trade?',
    correct: 'Factor endowments matter, but there are also other important influences on trade patterns.',
    wrong: [
      err('Factor endowments alone explain every pattern of trade.', 'Treated one influence as the only one.', 'Technology, scale and product variety also shape trade.', true),
      err('Factor endowments have no influence on trade.', 'Dismissed the theory altogether.', 'Endowments still matter, though they are not the whole story.'),
      err('Factor endowments matter only for trade in services.', 'Narrowed the theory to services.', 'The theory is mainly about goods and the factors used to make them.'),
    ],
    working: 'Endowments are one influence among several.',
    explanation: 'Factor endowments still matter, alongside other influences such as scale and variety.',
  },
];

export const endowmentReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'endowment-reasoning',
    conceptId: 'c4',
    difficulty: 'complex',
    items: ENDOWMENT_CASES,
    hint: 'Ask what factor endowments explain, and what they leave out.',
  }),
);

// ---------------------------------------------------------------- c4 medium: comparative costs or modern

export const CLASSICAL = 'Comparative costs';
export const MODERN = 'Modern';

export const CLASSICAL_MODERN: Sided[] = [
  { text: 'Rests on the labour theory of value.', side: CLASSICAL, why: 'The theory of comparative costs measures cost by the labour used.', mistake: 'Gave the modern theory a labour basis.' },
  { text: 'A one-factor model, with labour as the sole factor.', side: CLASSICAL, why: 'The theory of comparative costs considers labour alone.', mistake: 'Took the one-factor model for the modern theory.', trap: true },
  { text: 'Treats international trade as quite distinct from domestic trade.', side: CLASSICAL, why: 'The theory of comparative costs sees trade between countries as a separate case.', mistake: 'Thought the modern theory keeps the two apart.' },
  { text: 'Puts differences in advantage down to the productive efficiency of workers.', side: CLASSICAL, why: 'The theory of comparative costs attributes the differences to how productive labour is.', mistake: 'Took a labour explanation for an endowment explanation.' },
  { text: 'Normative: it tries to show the gains from international trade.', side: CLASSICAL, why: 'The theory of comparative costs tries to show the gains that trade can bring.', mistake: 'Swapped the normative and positive labels.', trap: true },
  { text: 'Does not explain why comparative costs differ.', side: CLASSICAL, why: 'The theory of comparative costs takes the differences as given.', mistake: 'Thought the modern theory leaves the differences unexplained.' },
  { text: 'Explains differences in comparative costs by differences in factor endowments.', side: MODERN, why: 'Factor endowments are the central explanation of the modern theory.', mistake: 'Gave the theory of comparative costs the explanation of the modern one.' },
  { text: 'A two-factor model that can be extended to more factors.', side: MODERN, why: 'The modern theory brings in labour and capital and can add others.', mistake: 'Gave the theory of comparative costs more than one factor.' },
  { text: 'Based on money cost, which is more realistic.', side: MODERN, why: 'The modern theory reasons from money costs, not from labour value.', mistake: 'Gave the theory of comparative costs a money-cost basis.' },
  { text: 'Treats international trade as a special case of inter-regional trade.', side: MODERN, why: 'The modern theory applies the same reasoning to regions and countries.', mistake: 'Thought the theory of comparative costs unites the two.', trap: true },
  { text: 'Sees factor price differences as the main cause of commodity price differences.', side: MODERN, why: 'The modern theory traces prices of goods back to prices of factors.', mistake: 'Thought the theory of comparative costs considers factor prices.' },
  { text: 'Positive: it concentrates on the basis of trade.', side: MODERN, why: 'The modern theory explains why trade happens.', mistake: 'Swapped the positive and normative labels.' },
];

export const classicalModernTemplate = own(
  pickTemplate({
    name: 'comparative-costs-or-modern',
    conceptId: 'c4',
    difficulty: 'medium',
    asks: { [CLASSICAL]: 'Which of these describes the theory of comparative costs?', [MODERN]: 'Which of these describes the modern (Heckscher-Ohlin) theory?' },
    leads: [(c) => `${c.who} is comparing the theory of comparative costs with the modern theory of trade.`, () => 'The theory of comparative costs and the modern theory of trade differ in several ways.'],
    items: CLASSICAL_MODERN,
    hints: ['Comparative costs: labour, one factor, gains from trade. Modern theory: endowments, two or more factors, the basis of trade.'],
  }),
);

// ---------------------------------------------------------------- c5 medium: statements on new trade theory

export const NEW_TRADE_STATEMENTS: Statement[] = [
  { text: 'New trade theory brings imperfect competition and increasing returns into the study of trade.', truth: true, reason: 'It holds that many traded goods come from oligopolistic industries with economies of scale.', mistake: 'Did not see what new trade theory adds.', why: 'Scale and imperfect competition are its central ideas.' },
  { text: 'New trade theory keeps the point that trade is a positive-sum game.', truth: true, reason: 'It adds gains from scale and competition on top of those from comparative advantage.', mistake: 'Thought new trade theory rejects the gains from trade.', why: 'It adds to the gains; it does not remove them.' },
  { text: 'Krugman noticed that most trade takes place between countries with roughly the same ratio of capital to labour.', truth: true, reason: 'That pattern did not fit the prediction based on differences in factor endowments.', mistake: 'Did not connect Krugman with trade between similar countries.', why: 'Trade between similar countries is the puzzle he addressed.' },
  { text: 'Network effects mean that a product’s value to one user rises as more people use it.', truth: true, reason: 'This is also called the bandwagon effect, and it favours products already widely used.', mistake: 'Took network effects for a cost saving.', why: 'The gain comes from the number of users, not from cheaper production.' },
  { text: 'By serving foreign buyers as well as home buyers, a firm can lower its cost per unit.', truth: true, reason: 'Larger output gives economies of scale, which can raise profits.', mistake: 'Did not connect a larger market with lower unit cost.', why: 'More output spreads costs over more units.' },
  { text: 'New trade theory says that trade happens only between countries with very different factor endowments.', truth: false, reason: 'It explains the large trade between similar countries, which endowment differences cannot explain.', mistake: 'Gave new trade theory the view of Heckscher-Ohlin.', why: 'Similar countries trading similar goods is what it sets out to explain.' },
  { text: 'New trade theory holds that markets for traded goods are perfectly competitive and always reach the best result.', truth: false, reason: 'It pictures oligopolistic industries in which markets normally lead to results that are less than the best.', mistake: 'Kept the assumption of perfect competition.', why: 'Imperfect competition is central to the theory.' },
  { text: 'Intra-industry trade means a country exporting one kind of good and importing a completely different kind.', truth: false, reason: 'Intra-industry trade means exporting and importing goods of the same industry, such as cars for cars.', mistake: 'Took inter-industry trade for intra-industry trade.', why: 'Intra means within the same industry.' },
  { text: 'New trade theory shows that gains from trade come only from comparative advantage.', truth: false, reason: 'It adds gains from greater competition and scale, over and above those due to comparative advantage.', mistake: 'Left out the extra gains.', why: 'Scale and competition are further sources of gain.' },
];

export const newTradeStatementTemplate = own(
  statementTemplate({
    name: 'new-trade-statements',
    conceptId: 'c5',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is revising new trade theory.`, () => 'Read these statements about new trade theory.', (c) => `A class in ${c.town} is discussing why similar countries trade with each other.`],
    statements: NEW_TRADE_STATEMENTS,
    hints: ['New trade theory explains trade between similar countries through economies of scale, network effects and imperfect competition.'],
    keyTexts: ['New trade theory says that trade happens only between countries with very different factor endowments.', 'Intra-industry trade means a country exporting one kind of good and importing a completely different kind.'],
  }),
);

// ---------------------------------------------------------------- c5 complex: reasoning on new trade theory

export const NEW_TRADE_CASES: FixedMcq[] = [
  {
    prompt: 'India makes motorcycles and sells them abroad, and Indian buyers also buy motorcycles made abroad. Why is this hard for the Heckscher-Ohlin theory to explain?',
    correct: 'That theory predicts one country exporting one type of good in exchange for a good of a different factor intensity, not two-way trade in the same product.',
    wrong: [
      err('That theory says that no country can export motorcycles.', 'Read too much into the theory.', 'It allows capital-intensive exports; what it does not cover is two-way trade in the same product.', true),
      err('That theory assumes that motorcycles are not traded at all.', 'Thought the theory rules out particular goods.', 'The theory is about factor intensity, not about a list of goods.'),
      err('That theory counts only trade in services.', 'Thought the theory is about services.', 'It is mainly about goods and the factors used to make them.'),
    ],
    working: 'The two-way flow of motorcycles is intra-industry trade, which factor endowments do not explain.',
    explanation: 'Differences in factor endowments do not explain why a country both exports and imports the same kind of product.',
  },
  {
    prompt: 'A software firm in Pune finds that the more users its messaging app has, the more each user wants it. Which idea does this show?',
    correct: 'Network effects',
    wrong: [
      err('Economies of scale', 'Took a gain on the demand side for a saving in cost.', 'Economies of scale lower cost per unit; here the value to each user is what rises.', true),
      err('Factor endowments', 'Brought in the stock of factors.', 'The rise in value comes from the number of users, not from a country’s stocks of factors.'),
      err('Comparative advantage', 'Brought in relative costs.', 'The scene compares no costs between countries.'),
    ],
    working: 'One person’s value for the app depends on how many others use it.',
    explanation: 'When a product’s value grows with the number of users, it shows network effects, also called the bandwagon effect.',
  },
  {
    prompt: 'A plant making railway coaches has very high fixed costs. It sells to both home and foreign buyers, rather than to home buyers alone. What is the gain, according to new trade theory?',
    correct: 'Larger output lowers its cost per unit, and its profits are likely to be higher.',
    wrong: [
      err('Its country gains a greater abundance of capital.', 'Brought in factor endowments.', 'Selling abroad does not change the country’s factor stocks; the gain comes from scale.', true),
      err('Its workers move to the foreign market.', 'Thought exports need labour to move.', 'The goods are moved, not the workers.'),
      err('It avoids all competition from abroad.', 'Thought exporting removes rivals.', 'Larger markets bring more competition, not less.'),
    ],
    working: 'High fixed costs are spread over more units when the market is wider.',
    explanation: 'Economies of scale mean that serving a larger market reduces cost per unit.',
  },
  {
    prompt: 'A country exports window air conditioners and imports large central chillers. What is the best description of this trade?',
    correct: 'Intra-industry trade, in differentiated products of one industry',
    wrong: [
      err('Inter-industry trade, based on factor endowments', 'Thought any two products mean two industries.', 'Both products belong to one industry; this is two-way trade within it.', true),
      err('Dumping, because the same industry both exports and imports', 'Brought in unfair pricing.', 'Nothing here says the goods are sold below a fair price.'),
      err('Absolute advantage, because the country makes one of the products', 'Brought in a theory about costs.', 'Absolute advantage does not explain two-way trade in one industry.'),
    ],
    working: 'Two varieties from one industry move in opposite directions.',
    explanation: 'Trade lets buyers choose among varieties, and two-way trade within an industry is intra-industry trade.',
  },
  {
    prompt: 'Which statement correctly compares new trade theory with traditional trade theory?',
    correct: 'New trade theory keeps the mutual gains of traditional theory and adds gains from scale and greater competition.',
    wrong: [
      err('New trade theory proves that traditional theory is wholly wrong.', 'Thought new theory replaces old theory.', 'It leaves many of the insights of traditional theory intact.', true),
      err('New trade theory says that trade makes all countries worse off.', 'Thought it denies the gains from trade.', 'It still treats trade as generally beneficial to both sides.'),
      err('New trade theory and traditional theory both assume perfect competition.', 'Missed what new theory changes.', 'New trade theory brings in imperfect competition.'),
    ],
    working: 'Trade remains positive-sum; larger markets add further gains.',
    explanation: 'New trade theory adds to the positive sum: wider markets increase competition and allow greater exploitation of economies of scale.',
  },
];

export const newTradeReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'new-trade-reasoning',
    conceptId: 'c5',
    difficulty: 'complex',
    items: NEW_TRADE_CASES,
    hint: 'Ask what the theory explains: similar countries, similar goods, larger markets.',
  }),
);
