/**
 * E01 templates on what economics is and how it divides: economics and business economics (c1),
 * microeconomics and macroeconomics (c2), and positive and normative economics (c3). Every wrong
 * option is a named confusion: an industry taken for an aggregate, a disputed claim taken for a value
 * judgement, a recommendation with figures in it taken for a fact.
 */
import { err, fixedMcqTemplate, gridTemplate, pickTemplate, statementTemplate, termTemplate, tfStatementTemplate } from './E01.shared';
import type { Axis, FixedMcq, GridItem, Sided, Statement, Term } from './E01.shared';

// ---------------------------------------------------------------- c1 easy: the branches by name

export const BRANCH_TERMS: Term[] = [
  {
    term: 'Economics',
    definition: 'The study of how people, firms and societies use resources that are scarce and have alternative uses to satisfy wants that are many.',
    confused: 'Business economics',
  },
  {
    term: 'Business economics',
    definition: 'The use of economic theory and its tools of analysis to solve the decision problems that a business firm faces.',
    confused: 'Economics',
  },
  {
    term: 'Microeconomics',
    definition: 'The branch of economics that studies individual units such as one consumer, one firm, one industry or one market.',
    confused: 'Macroeconomics',
  },
  {
    term: 'Macroeconomics',
    definition: 'The branch of economics that studies the economy as a whole: national income, total employment, the general price level and growth.',
    confused: 'Microeconomics',
  },
  {
    term: 'Positive economics',
    definition: 'Economics that describes and explains what is, was or will be, in statements that can be checked against facts.',
    confused: 'Normative economics',
  },
  {
    term: 'Normative economics',
    definition: 'Economics that says what ought to be, using value judgements about what is good, fair or desirable.',
    confused: 'Positive economics',
  },
];

export const branchTermTemplate = termTemplate({
  name: 'branch-term',
  conceptId: 'c1',
  difficulty: 'easy',
  terms: BRANCH_TERMS,
  noun: 'term',
  hint: 'Ask three things: is it about choice under scarcity in general or about a firm’s decisions; about one unit or the whole economy; about what is or what ought to be?',
});

// ---------------------------------------------------------------- c1 medium: statements about economics and business economics

export const ECONOMICS_STATEMENTS: Statement[] = [
  {
    text: 'Business economics applies economic theory to the decision problems of a business firm.',
    truth: true,
    reason: 'It takes the concepts and tools of economics and uses them to choose the best course of action for a firm.',
    mistake: 'Did not see that applying theory to a firm’s decisions is what business economics is.',
    why: 'Business economics is economics put to work on the choices a firm has to make.',
  },
  {
    text: 'Business economics is also known as managerial economics.',
    truth: true,
    reason: 'Both names are used for the application of economics to the decisions taken by the managers of a business.',
    mistake: 'Thought managerial economics is a different subject.',
    why: 'The two names describe the same applied field.',
  },
  {
    text: 'The economic problem arises because resources are scarce and have alternative uses, while wants are many.',
    truth: true,
    reason: 'If resources were unlimited, or could be put to only one use, nobody would need to choose how to use them.',
    mistake: 'Did not connect the economic problem with scarcity and choice.',
    why: 'Scarce resources with many possible uses force a choice; that choice is the economic problem.',
  },
  {
    text: 'Business economics bridges the gap between abstract economic theory and actual business practice.',
    truth: true,
    reason: 'Theory rests on simplifying assumptions, and business economics adapts it to the facts a particular firm faces.',
    mistake: 'Thought business economics stays at the level of theory.',
    why: 'Its purpose is to make theory usable in the decisions of real firms.',
  },
  {
    text: 'Unlike much of economic theory, business economics has to deal with risk and uncertainty about the future.',
    truth: true,
    reason: 'A firm’s decisions take effect in the future, so its demand, costs and prices cannot be known for certain and must be estimated.',
    mistake: 'Thought a business economist can treat future figures as known.',
    why: 'Business decisions look ahead, and the future is uncertain.',
  },
  {
    text: 'Business economics is concerned with the economy as a whole and not with individual firms.',
    truth: false,
    reason: 'Business economics is mainly about the decisions of an individual firm; it studies the whole economy only as the setting in which the firm decides.',
    mistake: 'Thought business economics is a branch of macroeconomics.',
    why: 'Its subject is the firm; economy-wide conditions matter to it as the firm’s environment.',
  },
  {
    text: 'Business economics is a purely theoretical subject with no concern for practical decisions.',
    truth: false,
    reason: 'Business economics exists to help a firm decide; it uses theory only as a means to practical answers.',
    mistake: 'Took business economics for pure economic theory.',
    why: 'It is an applied subject built around business decisions.',
  },
  {
    text: 'Economics would still be needed in the same way if every resource were available in unlimited quantity.',
    truth: false,
    reason: 'Without scarcity there would be no need to choose between uses, so the economic problem of allocating resources would not arise.',
    mistake: 'Did not see that scarcity is what gives rise to economics.',
    why: 'Economics is about choosing how to use scarce resources; unlimited resources remove the need to choose.',
  },
  {
    text: 'Business economics uses only the ideas of economics and takes nothing from statistics, accounting or other subjects.',
    truth: false,
    reason: 'Business economics draws on statistics, mathematics, accounting and management along with economics to analyse decisions.',
    mistake: 'Did not know that business economics is interdisciplinary.',
    why: 'Forecasting needs statistics and costing needs accounts, so business economics borrows from both.',
  },
  {
    text: 'Because much of economic theory assumes perfect knowledge, business economics also treats every future figure as certain.',
    truth: false,
    reason: 'Business economics departs from that assumption, because real decisions are made with uncertain forecasts of demand, costs and prices.',
    mistake: 'Carried a simplifying assumption of theory over into practice.',
    why: 'Dealing with uncertainty is one of the ways business economics differs from pure theory.',
  },
];

export const economicsStatementTemplate = statementTemplate({
  name: 'economics-and-business-economics',
  conceptId: 'c1',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is comparing economics in general with business economics.`,
    (c) => `In a first class on business economics in ${c.town}, the students are asked to judge four statements.`,
    () => 'Read these statements about economics and business economics.',
  ],
  statements: ECONOMICS_STATEMENTS,
  hints: ['Economics studies choice under scarcity in general; business economics applies it to the decisions of a firm, with all the uncertainty of real business.'],
  keyTexts: ['Business economics is concerned with the economy as a whole and not with individual firms.', 'Business economics is a purely theoretical subject with no concern for practical decisions.'],
});

// ---------------------------------------------------------------- c1 complex: theory and its application

export const ECONOMICS_CASES: FixedMcq[] = [
  {
    prompt:
      'An economist shows that, other things being equal, a rise in the price of a good reduces the quantity demanded. The pricing manager of a biscuit company then uses this idea, with the company’s own sales records, to decide whether to raise the price of its glucose biscuits. Which statement best describes the two pieces of work?',
    correct: 'The first is economic theory; the second is business economics, applying that theory to one firm’s decision.',
    wrong: [
      err('Both are business economics, because both are about prices.', 'Thought any work about prices is business economics.', 'Stating a relationship that holds in general is economic theory; business economics begins when it is used for a firm’s decision.', true),
      err('The first is business economics and the second is macroeconomics, because it uses sales data.', 'Thought the use of data makes a study macroeconomic.', 'A firm’s own sales are about one unit, and the decision is the firm’s, so it is business economics, not macroeconomics.'),
      err('Neither is economics, because neither studies the whole economy.', 'Thought economics covers only the whole economy.', 'Economics studies individual units as well as the whole economy; the law of demand is a microeconomic idea.'),
    ],
    working: 'The economist states a general cause-and-effect relationship; the manager uses it for one company’s pricing decision.',
    explanation: 'Economic theory explains how prices and quantities are related; business economics puts that explanation to work on a particular firm’s decision.',
  },
  {
    prompt: 'Which of these questions is a business economist working for a cement company most likely to be asked to answer?',
    correct: 'How much cement should the company plan to produce next year, given the demand it expects?',
    wrong: [
      err('What determines the level of employment in the whole economy?', 'Chose a question of macroeconomic theory rather than a decision of the firm.', 'Total employment is a macroeconomic question; a business economist uses such knowledge only as background for the firm’s own choices.', true),
      err('Why do human wants keep growing over time?', 'Chose a general question about wants.', 'That is a question for economics in general, not a decision the cement company has to take.'),
      err('Which economic system should the country adopt?', 'Chose a question of national policy.', 'The choice of an economic system is a value-laden question for society, not a decision of one firm.'),
    ],
    working: 'A business economist helps the firm decide; planning next year’s output from expected demand is such a decision.',
    explanation: 'Business economics deals with the firm’s own decisions, such as how much to produce; economy-wide questions are its background, not its task.',
  },
  {
    prompt: 'Many economic models assume that a firm knows its demand and costs exactly. Why can a business economist not simply make the same assumption?',
    correct: 'Real decisions concern the future, so demand and costs are uncertain and have to be estimated and forecast.',
    wrong: [
      err('Because business economics does not use economic theory at all.', 'Thought business economics rejects theory.', 'Business economics uses theory but adapts its assumptions to the conditions the firm actually faces.', true),
      err('Because firms are not interested in their costs.', 'Thought costs do not matter to a firm’s decisions.', 'Costs are central to output and pricing decisions; the point is that they are not known exactly.'),
      err('Because uncertainty matters only for the economy as a whole.', 'Thought uncertainty is only a macroeconomic issue.', 'Uncertainty about its own sales, costs and prices is one of the main problems a single firm faces.'),
    ],
    working: 'A decision taken today works out over the coming months and years, and nobody knows those figures for certain.',
    explanation: 'Business economics has to work with estimates and allow for risk, because the firm decides now for a future that is uncertain.',
  },
  {
    prompt: 'Which statement correctly compares economics with business economics?',
    correct: 'Economics covers both individual units and the whole economy; business economics concentrates on the firm and uses the economy-wide picture as its setting.',
    wrong: [
      err('Business economics is wider than economics, because it adds the study of business to economics.', 'Thought business economics is wider in scope than economics.', 'Business economics is a narrower, applied field that takes from economics what helps a firm decide.', true),
      err('Economics deals only with what ought to be, and business economics only with what is.', 'Got the positive and normative sides the wrong way round.', 'Economics has both positive and normative parts, and business economics is mainly normative: it advises what a firm should do.'),
      err('The two are the same subject under different names.', 'Did not see any difference between the two.', 'Managerial economics is another name for business economics, but economics as a whole is much broader.'),
    ],
    working: 'Economics is the broad discipline, micro and macro; business economics applies the parts that help a firm decide.',
    explanation: 'Economics is the whole discipline; business economics is its applied branch for the firm, mainly microeconomic, with macroeconomics as the setting.',
  },
  {
    prompt: 'A student says: ‘Economics explains how prices are determined; business economics tells a firm what price it should charge.’ What does this show about business economics?',
    correct: 'It is applied and prescriptive: it uses explanations of how prices are set to advise a firm on what to do.',
    wrong: [
      err('It is purely descriptive, like positive economics.', 'Thought business economics only describes.', 'Telling a firm what it should charge is a prescription, which is why business economics is called normative.', true),
      err('It has nothing to do with economic theory.', 'Thought advice to a firm needs no theory.', 'The advice rests on the theory of how demand, costs and competition determine price.'),
      err('It deals only with prices fixed by the government.', 'Thought business economics is about government price control.', 'The student’s example is the firm’s own pricing decision.'),
    ],
    working: 'Explaining how prices are determined is theory; telling a firm what to charge is applying it to give advice.',
    explanation: 'Business economics uses positive explanations as the basis for normative advice to a firm.',
  },
];

export const economicsCaseTemplate = fixedMcqTemplate({
  name: 'theory-and-application',
  conceptId: 'c1',
  difficulty: 'complex',
  items: ECONOMICS_CASES,
  hint: 'Economics explains in general; business economics applies the explanation to the decisions of a particular firm.',
});

// ---------------------------------------------------------------- c2 easy: is it micro or macro?

export const MICRO = 'Microeconomics';
export const MACRO = 'Macroeconomics';

export const MICRO_MACRO_ITEMS: Sided[] = [
  {
    text: 'How the price of onions is set in a wholesale market',
    side: MICRO,
    why: 'It is the price of one commodity in one market, a question about an individual market.',
    mistake: 'Took the price of one commodity for the general price level.',
  },
  {
    text: 'The demand for one company’s scooters',
    side: MICRO,
    why: 'It concerns the product of a single firm.',
    mistake: 'Took one firm’s demand for an economy-wide total.',
  },
  {
    text: 'The output and costs of the cement industry',
    side: MICRO,
    why: 'An industry is a group of firms making one product, and microeconomics studies it as an individual market, not as a total for the whole economy.',
    mistake: 'Thought an industry is large enough to be a macroeconomic total.',
    trap: true,
  },
  {
    text: 'How a household divides its income between food and clothing',
    side: MICRO,
    why: 'It is the choice of one consumer unit.',
    mistake: 'Took the spending of one household for total consumption in the economy.',
  },
  {
    text: 'The wage paid to weavers in the handloom industry',
    side: MICRO,
    why: 'It is the price of one kind of labour in one industry.',
    mistake: 'Took the wage of one group of workers for the level of employment in the economy.',
  },
  {
    text: 'The national income of a country',
    side: MACRO,
    why: 'It is the total income of the whole economy.',
    mistake: 'Took national income for the income of an individual unit.',
  },
  {
    text: 'The general level of prices and the rate of inflation',
    side: MACRO,
    why: 'It is an average of all prices in the economy, a total measure, not the price of one good.',
    mistake: 'Thought inflation is microeconomic because it is about prices.',
    trap: true,
  },
  {
    text: 'The level of unemployment in the whole economy',
    side: MACRO,
    why: 'It is a total for the whole economy.',
    mistake: 'Took unemployment in the economy for the staffing of one firm.',
  },
  {
    text: 'Total saving and investment in the economy',
    side: MACRO,
    why: 'Both are totals for the whole economy.',
    mistake: 'Took economy-wide saving for one household’s saving.',
  },
  {
    text: 'The rate of growth of a country’s output',
    side: MACRO,
    why: 'It measures the change in the output of the whole economy.',
    mistake: 'Took the growth of the whole economy for the growth of one firm.',
  },
];

export const microOrMacroTemplate = pickTemplate({
  name: 'micro-or-macro',
  conceptId: 'c2',
  difficulty: 'easy',
  asks: { [MICRO]: 'Which of these is studied in microeconomics?', [MACRO]: 'Which of these is studied in macroeconomics?' },
  leads: [
    (c) => `${c.who} is sorting topics for an economics revision list.`,
    () => 'Economics is divided into microeconomics and macroeconomics.',
    (c) => `A teacher in ${c.town} writes four topics on the board.`,
  ],
  items: MICRO_MACRO_ITEMS,
  hints: ['Microeconomics looks at one consumer, one firm, one industry or one market; macroeconomics looks at totals and averages for the whole economy.'],
});

// ---------------------------------------------------------------- c2 medium: statements about micro and macro

export const MICRO_MACRO_STATEMENTS: Statement[] = [
  {
    text: 'Microeconomics is often called price theory, because it explains how the prices of goods and factors are determined.',
    truth: true,
    reason: 'Microeconomics explains the price and output of individual goods and the rewards of individual factors, which is why it is called price theory.',
    mistake: 'Did not know that microeconomics is called price theory.',
    why: 'The prices of individual goods and factors are the central questions of microeconomics.',
  },
  {
    text: 'Macroeconomics is often called income theory, because national income and employment are its central questions.',
    truth: true,
    reason: 'Macroeconomics explains the level of national income, output and employment of the whole economy.',
    mistake: 'Did not know that macroeconomics is called income theory.',
    why: 'National income and employment are the central questions of macroeconomics.',
  },
  {
    text: 'An industry, even a very large one, is studied in microeconomics.',
    truth: true,
    reason: 'An industry is the group of firms producing one product, so it is an individual market and not a total for the whole economy.',
    mistake: 'Thought a large industry must be studied in macroeconomics.',
    why: 'Size does not make a unit macroeconomic; only economy-wide totals are.',
  },
  {
    text: 'Microeconomics and macroeconomics depend on each other: the totals are made up of individual decisions, and the totals in turn shape those decisions.',
    truth: true,
    reason: 'National income is the result of what households and firms do, and its level affects what each household and firm can sell and buy.',
    mistake: 'Thought the two branches are independent.',
    why: 'Individual choices add up to the totals, and the totals feed back into individual choices.',
  },
  {
    text: 'Business economics draws mostly on microeconomics, but a firm also needs macroeconomics to understand its environment.',
    truth: true,
    reason: 'The firm’s own decisions are microeconomic, while inflation, growth and government policy are macroeconomic conditions it must allow for.',
    mistake: 'Thought business economics uses only one of the two branches.',
    why: 'Internal decisions use microeconomics; the environment of the firm is studied with macroeconomics.',
  },
  {
    text: 'Macroeconomics studies the price of each good separately, so it is called price theory.',
    truth: false,
    reason: 'Price theory is microeconomics; macroeconomics deals with the general price level, not with the prices of individual goods.',
    mistake: 'Swapped price theory and income theory.',
    why: 'Prices of individual goods are a microeconomic question.',
  },
  {
    text: 'An industry is a macroeconomic unit because it is made up of many firms.',
    truth: false,
    reason: 'An industry is still one market for one product; macroeconomics studies totals for the whole economy.',
    mistake: 'Thought a group of firms is a macroeconomic total.',
    why: 'Grouping firms into an industry does not make it the whole economy.',
  },
  {
    text: 'Microeconomics and macroeconomics are independent, so the manager of a firm never needs macroeconomics.',
    truth: false,
    reason: 'A firm’s sales, costs and borrowing depend on economy-wide conditions such as inflation, growth and interest rates, which macroeconomics studies.',
    mistake: 'Thought a firm can ignore the state of the whole economy.',
    why: 'A slowdown or a rise in interest rates changes what a firm can sell and what it pays.',
  },
  {
    text: 'The general price level is a subject of microeconomics because it is about prices.',
    truth: false,
    reason: 'The general price level is an average of all prices in the economy, a total measure studied in macroeconomics.',
    mistake: 'Thought anything about prices is microeconomic.',
    why: 'One price is micro; the level of all prices together is macro.',
  },
  {
    text: 'Macroeconomics deals only with the government and has nothing to say about households and firms.',
    truth: false,
    reason: 'Macroeconomics studies total consumption, investment and output, which come from households and firms as well as from the government.',
    mistake: 'Thought macroeconomics is only about the government.',
    why: 'Households and firms make up most of the totals that macroeconomics studies.',
  },
];

export const microMacroStatementTemplate = statementTemplate({
  name: 'micro-macro-statements',
  conceptId: 'c2',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is revising the difference between microeconomics and macroeconomics.`,
    () => 'Read these statements about the two branches of economics.',
    (c) => `A study group in ${c.town} is discussing how microeconomics and macroeconomics are related.`,
  ],
  statements: MICRO_MACRO_STATEMENTS,
  hints: ['Micro: individual units, even large ones such as an industry. Macro: totals and averages for the whole economy.'],
  keyTexts: ['An industry is a macroeconomic unit because it is made up of many firms.', 'Macroeconomics studies the price of each good separately, so it is called price theory.'],
});

// ---------------------------------------------------------------- c2 medium: true or false

export const MICRO_MACRO_TF: Statement[] = [
  {
    text: 'Unemployment in a country as a whole is a subject of macroeconomics.',
    truth: true,
    reason: 'Total unemployment is a measure for the whole economy, which is the subject of macroeconomics.',
    mistake: 'Thought unemployment is a matter for individual firms.',
    why: 'The number out of work in the whole country is an economy-wide total.',
  },
  {
    text: 'A study of the demand for tea at a tea auction centre belongs to microeconomics.',
    truth: true,
    reason: 'The demand for one commodity in one market is a question about an individual market.',
    mistake: 'Thought a big market makes the study macroeconomic.',
    why: 'One commodity in one market is an individual unit, however large the market is.',
  },
  {
    text: 'The theory of the firm, which explains how a firm decides its output and price, belongs to microeconomics.',
    truth: true,
    reason: 'A single firm’s output and price are decisions of an individual unit.',
    mistake: 'Thought the theory of the firm is part of macroeconomics.',
    why: 'The firm is an individual unit, so its theory is microeconomic.',
  },
  {
    text: 'A business economist who forecasts the firm’s own sales uses microeconomics, and one who studies how inflation will affect the firm uses macroeconomics.',
    truth: true,
    reason: 'The firm’s own demand is a microeconomic question, while inflation is an economy-wide condition studied in macroeconomics.',
    mistake: 'Thought a business economist uses only one branch of economics.',
    why: 'The firm’s own sales are micro; the economy-wide price level is macro.',
  },
  {
    text: 'The wage rate in the steel industry belongs to macroeconomics, because the industry employs many workers.',
    truth: false,
    reason: 'The wage in one industry is the price of one kind of labour in one market, which microeconomics studies however many workers it employs.',
    mistake: 'Thought a large industry is a macroeconomic total.',
    why: 'Size does not make a unit macroeconomic; an industry is still one market.',
  },
  {
    text: 'Macroeconomics is the study of large firms and microeconomics the study of small firms.',
    truth: false,
    reason: 'The split is between individual units, of any size, and totals for the whole economy; every firm, large or small, is a microeconomic unit.',
    mistake: 'Read micro and macro as small and large firms.',
    why: 'Micro and macro differ in individual unit against whole economy, not in the size of a firm.',
  },
  {
    text: 'A rise in a country’s general price level is studied in microeconomics because it concerns prices.',
    truth: false,
    reason: 'The general price level is an average of all prices in the economy, a total measure studied in macroeconomics.',
    mistake: 'Thought anything about prices is microeconomic.',
    why: 'The price of one good is micro; the level of all prices together is macro.',
  },
  {
    text: 'Microeconomics is concerned with national income and macroeconomics with the incomes of individual households.',
    truth: false,
    reason: 'It is the other way round: a household’s income is a microeconomic question, and national income is the central question of macroeconomics.',
    mistake: 'Swapped the subjects of the two branches.',
    why: 'National income is an economy-wide total, so it belongs to macroeconomics.',
  },
];

export const tfMicroMacroTemplate = tfStatementTemplate({
  name: 'tf-micro-macro',
  conceptId: 'c2',
  difficulty: 'medium',
  leads: [() => 'Here is a statement about the two branches of economics.', (c) => `${c.who} writes this sentence in a revision note on microeconomics and macroeconomics.`],
  statements: MICRO_MACRO_TF,
  hints: ['Ask whether the statement is about one unit (a consumer, a firm, an industry, a market) or about the whole economy.'],
});

// ---------------------------------------------------------------- c3 easy: positive or normative?

export const POSITIVE = 'Positive';
export const NORMATIVE = 'Normative';

export const POSITIVE_NORMATIVE_ITEMS: Sided[] = [
  {
    text: 'A rise in the price of petrol reduces the quantity of petrol people buy, other things being equal.',
    side: POSITIVE,
    why: 'It says what happens, and it can be checked against data.',
    mistake: 'Took a statement of cause and effect for a value judgement.',
  },
  {
    text: 'Raising the tax on cigarettes will reduce smoking among the young.',
    side: POSITIVE,
    why: 'It predicts an effect that data can confirm or reject; it does not say whether the tax is good.',
    mistake: 'Thought any statement about a policy is normative.',
    trap: true,
  },
  {
    text: 'If the minimum wage is set above the market wage, some workers will lose their jobs.',
    side: POSITIVE,
    why: 'Whether it proves right or wrong, it is a claim about what happens, which can be tested.',
    mistake: 'Thought a disputed claim must be normative.',
    trap: true,
  },
  {
    text: 'When bus fares in a town rose from ₹ 20 to ₹ 25, the number of daily riders fell.',
    side: POSITIVE,
    why: 'It reports what happened, which records can confirm.',
    mistake: 'Took a report of what happened for a judgement of what should happen.',
  },
  {
    text: 'Higher interest rates make home loans costlier and reduce borrowing for houses.',
    side: POSITIVE,
    why: 'It describes cause and effect that can be checked against data.',
    mistake: 'Took a statement about interest rates for a recommendation.',
  },
  {
    text: 'The government ought to give free school meals to every child.',
    side: NORMATIVE,
    why: 'The word ought shows a judgement of what is desirable, which facts alone cannot settle.',
    mistake: 'Took a value judgement for a statement of fact.',
  },
  {
    text: 'People with higher incomes should pay a larger share of their income as tax.',
    side: NORMATIVE,
    why: 'It says what is fair, which is a value judgement.',
    mistake: 'Took a view about fairness for a statement of fact.',
  },
  {
    text: 'Controlling inflation is more important than reducing unemployment.',
    side: NORMATIVE,
    why: 'Ranking two goals is a value judgement; no data can prove that one goal matters more.',
    mistake: 'Thought a statement without the word should cannot be normative.',
    trap: true,
  },
  {
    text: 'Bus fares should be cut to ₹ 15 so that more people use buses.',
    side: NORMATIVE,
    why: 'It recommends a policy; the figures in it do not make it a statement of fact.',
    mistake: 'Thought a statement with figures in it must be positive.',
    trap: true,
  },
  {
    text: 'It is unfair that a few firms earn very high profits.',
    side: NORMATIVE,
    why: 'Calling something unfair is a value judgement.',
    mistake: 'Took a judgement of fairness for a fact about profits.',
  },
  {
    text: 'Factories that pollute rivers should be shut down.',
    side: NORMATIVE,
    why: 'It says what ought to be done, which rests on values.',
    mistake: 'Took a recommendation for a description.',
  },
];

export const positiveOrNormativeTemplate = pickTemplate({
  name: 'positive-or-normative',
  conceptId: 'c3',
  difficulty: 'easy',
  asks: { [POSITIVE]: 'Which of these is a positive statement?', [NORMATIVE]: 'Which of these is a normative statement?' },
  leads: [
    (c) => `${c.who} is sorting statements heard in a debate on economic policy.`,
    () => 'Economic statements can be positive or normative.',
    (c) => `A newspaper in ${c.town} prints four opinions and claims on its business page.`,
  ],
  items: POSITIVE_NORMATIVE_ITEMS,
  hints: ['A positive statement says what is, was or will be, and can be checked against facts, even if it turns out false. A normative statement says what ought to be.'],
});

// ---------------------------------------------------------------- c3 easy: true or false

export const POSITIVE_NORMATIVE_TF: Statement[] = [
  {
    text: 'The statement ‘The government should cut the GST rate on medicines’ is normative.',
    truth: true,
    reason: 'It says what the government ought to do, which is a value judgement.',
    mistake: 'Thought a statement about a tax must be positive.',
    why: 'The word should marks a recommendation, and a recommendation rests on values.',
  },
  {
    text: 'The statement ‘A fall in the price of tomatoes raises the quantity bought’ is positive.',
    truth: true,
    reason: 'It describes cause and effect, which can be checked against data.',
    mistake: 'Took a statement of cause and effect for a value judgement.',
    why: 'Nothing in it says what ought to happen; it says what does happen.',
  },
  {
    text: 'A positive statement may turn out to be false and still be a positive statement.',
    truth: true,
    reason: 'What makes a statement positive is that it can be tested against facts, not that the test confirms it.',
    mistake: 'Thought a positive statement must be true.',
    why: 'A wrong prediction is still a testable claim about what is.',
  },
  {
    text: 'Economists can agree on every fact about a tax and still disagree about whether it should be imposed.',
    truth: true,
    reason: 'Whether a tax should be imposed is a normative question, and people with the same facts can hold different values.',
    mistake: 'Thought agreement on facts settles every economic question.',
    why: 'Facts settle positive questions; normative questions also need value judgements.',
  },
  {
    text: 'The statement ‘Reducing unemployment matters more than keeping prices stable’ is positive, because it does not use the word should.',
    truth: false,
    reason: 'Ranking one goal above another is a value judgement, so the statement is normative whatever words it uses.',
    mistake: 'Judged the statement by its wording rather than by whether it can be tested.',
    why: 'No data can prove that one goal matters more than another.',
  },
  {
    text: 'A positive statement is one that every economist agrees with.',
    truth: false,
    reason: 'A positive statement is one that can be checked against facts; economists may disagree about it until the evidence settles the matter.',
    mistake: 'Thought positive means agreed.',
    why: 'Positive means testable, not accepted by everyone.',
  },
  {
    text: 'The statement ‘A higher tax on sugary drinks will reduce their sales’ is normative, because it is about a tax.',
    truth: false,
    reason: 'It predicts an effect that can be tested and does not say whether the tax is good, so it is positive.',
    mistake: 'Thought any statement about a policy is normative.',
    why: 'A prediction about what a policy will do is positive; a view on whether to adopt it is normative.',
  },
  {
    text: 'Normative statements lie outside economics, so an economist never makes them.',
    truth: false,
    reason: 'Normative economics is a part of economics, and economists do advise on what ought to be done, for example on policy or on a firm’s decisions.',
    mistake: 'Thought economics is positive only.',
    why: 'Business economics itself is mainly normative, because it advises firms what to do.',
  },
];

export const tfPositiveNormativeTemplate = tfStatementTemplate({
  name: 'tf-positive-normative',
  conceptId: 'c3',
  difficulty: 'easy',
  leads: [() => 'Here is a statement about positive and normative economics.', (c) => `${c.who} writes this sentence in a revision note on positive and normative statements.`],
  statements: POSITIVE_NORMATIVE_TF,
  hints: ['Positive means it can be tested against facts; normative means it rests on a judgement of what ought to be.'],
});

// ---------------------------------------------------------------- c3 medium: statements about positive and normative

export const POSITIVE_NORMATIVE_STATEMENTS: Statement[] = [
  {
    text: 'A positive statement can be tested against facts, even if it turns out to be false.',
    truth: true,
    reason: 'Being testable, not being true, is what makes a statement positive.',
    mistake: 'Thought a positive statement must be true.',
    why: 'A false prediction is still a testable claim about what is.',
  },
  {
    text: 'A normative statement rests on value judgements, so economists who agree on the facts can still disagree about it.',
    truth: true,
    reason: 'Normative questions need a view of what is good or fair, which facts alone cannot supply.',
    mistake: 'Thought normative questions can be settled by facts alone.',
    why: 'Values differ between people even when the facts are agreed.',
  },
  {
    text: 'Business economics is mainly normative, because it advises a firm on what it should do to reach its goals.',
    truth: true,
    reason: 'Business economics prescribes a course of action for the firm, which makes it normative.',
    mistake: 'Thought business economics only describes what firms do.',
    why: 'Advice on what a firm should do is a prescription.',
  },
  {
    text: 'Normative advice is usually built on positive analysis: to say what a firm should do, one must first know what will happen if it does.',
    truth: true,
    reason: 'A recommendation is sound only if the predicted effects behind it are right, and those predictions are positive.',
    mistake: 'Thought positive and normative analysis never work together.',
    why: 'Advice depends on knowing the effects of each choice.',
  },
  {
    text: 'Words such as ought, should and better often signal a normative statement.',
    truth: true,
    reason: 'These words express a judgement of what is desirable, though a statement can be normative without them.',
    mistake: 'Did not recognise the usual signs of a value judgement.',
    why: 'Ought and should express what is desirable, which is the mark of a normative statement.',
  },
  {
    text: 'A statement is positive only if it is true.',
    truth: false,
    reason: 'A positive statement is one that can be checked against facts; a prediction that proves wrong is still positive.',
    mistake: 'Thought positive means true.',
    why: 'Positive means testable; the test may show the statement false.',
  },
  {
    text: 'Normative statements can be proved or disproved by collecting enough data.',
    truth: false,
    reason: 'A normative statement depends on value judgements, which data alone cannot prove or disprove.',
    mistake: 'Thought data can settle a value judgement.',
    why: 'Data tell us what happens, not what ought to happen.',
  },
  {
    text: 'Positive economics tells a firm what it ought to do, and normative economics describes what is.',
    truth: false,
    reason: 'It is the other way round: positive economics describes what is, and normative economics says what ought to be.',
    mistake: 'Swapped positive and normative.',
    why: 'Positive is about what is; normative is about what ought to be.',
  },
  {
    text: 'Business economics is a purely positive subject that never recommends a course of action.',
    truth: false,
    reason: 'Business economics is mainly normative: its purpose is to recommend the course of action that best meets the firm’s objectives.',
    mistake: 'Thought business economics only describes.',
    why: 'Advising a firm what to do is the main job of business economics.',
  },
  {
    text: 'A statement that contains figures is always a positive statement.',
    truth: false,
    reason: 'A recommendation such as ‘the fare should be cut to ₹ 15’ contains a figure but is still normative.',
    mistake: 'Thought figures make a statement positive.',
    why: 'What matters is whether the statement says what is or what ought to be.',
  },
];

export const positiveNormativeStatementTemplate = statementTemplate({
  name: 'positive-normative-statements',
  conceptId: 'c3',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is revising positive and normative economics.`,
    () => 'Read these statements about positive and normative economics.',
    (c) => `A class in ${c.town} is asked to judge these statements.`,
  ],
  statements: POSITIVE_NORMATIVE_STATEMENTS,
  hints: ['Positive: what is, testable even if false. Normative: what ought to be, resting on values.'],
  keyTexts: ['A statement is positive only if it is true.', 'Positive economics tells a firm what it ought to do, and normative economics describes what is.'],
});

// ---------------------------------------------------------------- c3 complex: both questions at once

const MICRO_ADJ = 'microeconomic';
const MACRO_ADJ = 'macroeconomic';

export const STATEMENT_AXES: [Axis, Axis] = [
  {
    labels: [POSITIVE, NORMATIVE],
    meaning: {
      [POSITIVE]: 'Says what is, was or will be, and can be checked against facts.',
      [NORMATIVE]: 'Says what ought to be, and rests on a value judgement.',
    },
    slip: 'Mixed up a statement of fact with a value judgement.',
  },
  {
    labels: [MICRO_ADJ, MACRO_ADJ],
    meaning: {
      [MICRO_ADJ]: 'Is about an individual consumer, firm, industry or market.',
      [MACRO_ADJ]: 'Is about the economy as a whole: total output, employment, the price level or growth.',
    },
    slip: 'Mixed up an individual market with the economy as a whole.',
  },
];

export const pairLabel = (a: string, b: string) => `${a} and ${b}`;

export const GRID_ITEMS: GridItem[] = [
  {
    text: 'A rise in the price of milk in Pune reduced the quantity of milk bought there.',
    a: POSITIVE,
    b: MICRO_ADJ,
    trap: 'b',
    because: 'It reports what happened in one market for one good, which data can check.',
  },
  {
    text: 'The country’s unemployment rate rose last year as factories cut their output.',
    a: POSITIVE,
    b: MACRO_ADJ,
    trap: 'b',
    because: 'It reports a fact about total unemployment in the economy; the mention of factories does not make it a question about one firm.',
  },
  {
    text: 'The government should aim to keep inflation low and stable.',
    a: NORMATIVE,
    b: MACRO_ADJ,
    trap: 'b',
    because: 'It states a goal, which is a value judgement, about the general price level of the whole economy.',
  },
  {
    text: 'Sugar mills ought to pay cane farmers within two weeks of delivery.',
    a: NORMATIVE,
    b: MICRO_ADJ,
    trap: 'b',
    because: 'It says what one industry ought to do in its dealings with its suppliers, which is a value judgement about an individual market.',
  },
  {
    text: 'If interest rates rise, total investment in the economy falls.',
    a: POSITIVE,
    b: MACRO_ADJ,
    trap: 'a',
    because: 'It predicts an effect on an economy-wide total that data can test; it recommends nothing.',
  },
  {
    text: 'The cinema should lower its ticket price to fill more seats.',
    a: NORMATIVE,
    b: MICRO_ADJ,
    trap: 'a',
    because: 'It is advice to one business, and advice on what ought to be done is normative even when it is practical.',
  },
  {
    text: 'A higher tax on cigarettes will reduce the number of cigarettes a tobacco company sells.',
    a: POSITIVE,
    b: MICRO_ADJ,
    trap: 'a',
    because: 'It predicts the effect of a tax on one firm’s sales, which can be tested; it does not say whether the tax is good.',
  },
  {
    text: 'Reducing unemployment is more important than balancing the government’s budget.',
    a: NORMATIVE,
    b: MACRO_ADJ,
    trap: 'a',
    because: 'Ranking two economy-wide goals is a value judgement, even without the word should.',
  },
  {
    text: 'The output of the cotton textile industry fell after the price of raw cotton went up.',
    a: POSITIVE,
    b: MICRO_ADJ,
    trap: 'b',
    because: 'It reports a fact about one industry, which is an individual market and not the whole economy.',
  },
  {
    text: 'A steel company should install cleaner furnaces even though they cost more.',
    a: NORMATIVE,
    b: MICRO_ADJ,
    trap: 'a',
    because: 'It says what one firm ought to do, weighing cleaner air against cost, which is a value judgement.',
  },
  {
    text: 'When the general price level rises, each rupee buys less.',
    a: POSITIVE,
    b: MACRO_ADJ,
    trap: 'b',
    because: 'It states a fact about the general price level of the whole economy, not about one price.',
  },
  {
    text: 'The country’s national income ought to be shared more equally among its people.',
    a: NORMATIVE,
    b: MACRO_ADJ,
    trap: 'a',
    because: 'It is a judgement of fairness about the economy-wide total of income.',
  },
];

export const gridClassifyTemplate = gridTemplate({
  name: 'positive-normative-micro-macro',
  conceptId: 'c3',
  difficulty: 'complex',
  axes: STATEMENT_AXES,
  pair: pairLabel,
  items: GRID_ITEMS,
  ask: 'How is this statement best classified?',
  hints: [
    'Ask two separate questions: can it be checked against facts, or does it rest on a value judgement? Is it about one unit or market, or about the whole economy?',
    'An industry is one market, and a prediction about a policy is still positive.',
  ],
});
