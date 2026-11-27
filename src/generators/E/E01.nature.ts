/**
 * E01 templates on the nature of business economics: a science and an art (c4), and its other
 * features (c5): pragmatic, normative or prescriptive, interdisciplinary, based largely on
 * microeconomics and using elements of macroeconomics. The key confusions are swapping the science
 * and art sides and taking a feature of the subject for its opposite.
 */
import {
  categoryTemplate,
  err,
  fixedMcqTemplate,
  pickTemplate,
  statementTemplate,
  termTemplate,
  tfStatementTemplate,
  type Category,
  type FixedMcq,
  type Sided,
  type Statement,
  type Term,
} from './E01.shared';

// ---------------------------------------------------------------- c4 easy: which side is it?

export const SCIENCE = 'Science';
export const ART = 'Art';

export const SCIENCE_ART_ITEMS: Sided[] = [
  {
    text: 'It is a systematic body of knowledge built from observation and reasoning.',
    side: SCIENCE,
    why: 'Organised knowledge built by observation and reasoning is what makes a subject a science.',
    mistake: 'Took the body of knowledge for its practical use.',
  },
  {
    text: 'It establishes cause-and-effect relationships, such as how a change in price changes the quantity demanded.',
    side: SCIENCE,
    why: 'Finding how one variable affects another is the work of a science.',
    mistake: 'Took the explanation of cause and effect for the application of it.',
  },
  {
    text: 'Its relationships can be used to predict what is likely to happen, for example to sales after a price cut.',
    side: SCIENCE,
    why: 'Prediction from established relationships is a feature of a science; acting on the prediction is the art.',
    mistake: 'Thought predicting an outcome is the same as acting on it.',
    trap: true,
  },
  {
    text: 'Its relationships are tested by observing and measuring what actually happens.',
    side: SCIENCE,
    why: 'Testing relationships against observed facts is the method of a science.',
    mistake: 'Took the testing of relationships for their use in a decision.',
  },
  {
    text: 'A manager uses its principles to choose the price that best meets the firm’s profit target.',
    side: ART,
    why: 'Applying principles to reach a set objective is the art side of business economics.',
    mistake: 'Thought any use of economic principles shows a science.',
    trap: true,
  },
  {
    text: 'It is the practical application of rules and principles to attain stated objectives.',
    side: ART,
    why: 'Applying knowledge to reach a goal is what makes a subject an art.',
    mistake: 'Took the application of knowledge for the knowledge itself.',
  },
  {
    text: 'A firm uses a sales forecast to decide how many units to produce next quarter.',
    side: ART,
    why: 'Turning a forecast into a production decision is applying knowledge to a goal, which is the art side.',
    mistake: 'Took the use of a forecast for the making of it.',
  },
  {
    text: 'It needs skill and judgement to fit general principles to the facts of one firm.',
    side: ART,
    why: 'Skill in applying principles to a particular case is the mark of an art.',
    mistake: 'Took practical skill for systematic knowledge.',
  },
];

export const scienceOrArtTemplate = pickTemplate({
  name: 'science-or-art',
  conceptId: 'c4',
  difficulty: 'easy',
  asks: { [SCIENCE]: 'Which of these shows business economics as a science?', [ART]: 'Which of these shows business economics as an art?' },
  leads: [
    () => 'Business economics is said to be both a science and an art.',
    (c) => `${c.who} is listing what makes business economics a science and what makes it an art.`,
    (c) => `A lecturer in ${c.town} reads out four descriptions of business economics.`,
  ],
  items: SCIENCE_ART_ITEMS,
  hints: ['A science explains: it is organised knowledge of cause and effect that can predict. An art applies: it uses that knowledge to reach a goal.'],
});

// ---------------------------------------------------------------- c4 medium: statements

export const SCIENCE_ART_STATEMENTS: Statement[] = [
  {
    text: 'Business economics is both a science and an art.',
    truth: true,
    reason: 'It is systematic knowledge of economic relationships, which makes it a science, and it applies that knowledge to a firm’s goals, which makes it an art.',
    mistake: 'Thought business economics can be only one of the two.',
    why: 'Knowing how things work and using that knowledge to reach a goal are two sides of the same subject.',
  },
  {
    text: 'As a science, business economics explains the relationships between economic variables; as an art, it applies them to reach a firm’s goals.',
    truth: true,
    reason: 'The science side explains cause and effect, and the art side uses the explanation to decide what to do.',
    mistake: 'Mixed up the science side and the art side.',
    why: 'Science explains; art applies.',
  },
  {
    text: 'Business economics is still a science, though it cannot run controlled laboratory experiments, because its knowledge is systematic and its relationships can be tested against data.',
    truth: true,
    reason: 'A social science observes and measures behaviour instead of experimenting in a laboratory, and its relationships can still be tested.',
    mistake: 'Thought only a laboratory subject can be a science.',
    why: 'What makes a science is systematic, testable knowledge, not a laboratory.',
  },
  {
    text: 'The art side of business economics needs judgement, because general principles must be fitted to the facts of a particular firm.',
    truth: true,
    reason: 'No two firms face exactly the same conditions, so applying principles calls for skill and judgement.',
    mistake: 'Thought applying principles is mechanical.',
    why: 'Fitting general principles to one firm’s facts needs judgement.',
  },
  {
    text: 'The predictions of business economics hold on average and under stated conditions, because they depend on human behaviour.',
    truth: true,
    reason: 'People and firms do not all react in exactly the same way, so economic predictions hold as tendencies rather than exact laws.',
    mistake: 'Thought economic predictions are exact.',
    why: 'Economic relationships describe how people tend to behave, other things being equal.',
  },
  {
    text: 'As a science, business economics tells a firm how to reach its goals, and as an art it explains cause and effect.',
    truth: false,
    reason: 'It is the other way round: the science side explains cause and effect, and the art side applies the explanation to reach goals.',
    mistake: 'Swapped the science side and the art side.',
    why: 'Science explains; art applies.',
  },
  {
    text: 'Business economics is only an art, because it cannot run laboratory experiments.',
    truth: false,
    reason: 'It is also a science, because its knowledge is systematic and its relationships can be tested against observed data.',
    mistake: 'Thought only laboratory subjects can be sciences.',
    why: 'Systematic, testable knowledge makes a science, with or without a laboratory.',
  },
  {
    text: 'Because it is a science, the predictions of business economics hold as exactly as the laws of physics.',
    truth: false,
    reason: 'Its predictions depend on human behaviour, so they hold on average and under stated conditions, not exactly.',
    mistake: 'Thought being a science makes every prediction exact.',
    why: 'Economic relationships are tendencies of behaviour, not exact physical laws.',
  },
  {
    text: 'Business economics is a science only, since applying its principles is the work of the firm and not of the subject.',
    truth: false,
    reason: 'Applying principles to reach a firm’s goals is part of business economics itself, which is why it is also an art.',
    mistake: 'Left the art side out of business economics.',
    why: 'Business economics exists to be applied to decisions.',
  },
  {
    text: 'A subject cannot be a science and an art at the same time.',
    truth: false,
    reason: 'A subject can explain how things work and also guide how to use that knowledge; business economics does both.',
    mistake: 'Thought science and art exclude each other.',
    why: 'Knowledge and its application go together in an applied subject.',
  },
];

export const scienceArtStatementTemplate = statementTemplate({
  name: 'science-and-art-statements',
  conceptId: 'c4',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is asked whether business economics is a science or an art.`,
    () => 'Read these statements about business economics as a science and as an art.',
    (c) => `A debate in ${c.town} asks whether business economics is a science.`,
  ],
  statements: SCIENCE_ART_STATEMENTS,
  hints: ['Science: systematic, testable knowledge of cause and effect. Art: applying that knowledge to reach a goal. Business economics is both.'],
  keyTexts: ['As a science, business economics tells a firm how to reach its goals, and as an art it explains cause and effect.', 'Business economics is only an art, because it cannot run laboratory experiments.'],
});

// ---------------------------------------------------------------- c4 complex: science and art at work

export const SCIENCE_ART_CASES: FixedMcq[] = [
  {
    prompt:
      'A dairy cooperative studies its records and finds that each time it raised the price of curd by 10%, its sales fell by about 6%. It then uses this finding to choose next season’s price so as to meet its revenue target. Which statement is correct?',
    correct: 'Finding the link between price and sales shows the science side; choosing the price to meet the target shows the art side.',
    wrong: [
      err('Finding the link between price and sales shows the art side; choosing the price to meet the target shows the science side.', 'Swapped the science side and the art side.', 'Establishing a cause-and-effect relationship is science; using it to reach a goal is art.', true),
      err('Both steps show the art side, because a business carried them out.', 'Thought who does the work decides whether it is science or art.', 'Finding how price affects sales is systematic knowledge of cause and effect, whoever finds it.'),
      err('Both steps show the science side, because both use figures.', 'Thought the use of figures makes everything science.', 'Choosing a price to meet a target is applying knowledge to a goal, which is the art side.'),
    ],
    working: 'Step one establishes how sales respond to price (cause and effect). Step two uses that to pick a price that meets a goal (application).',
    explanation: 'The cooperative’s study is science; its pricing decision is art. Business economics needs both.',
  },
  {
    prompt: 'Which of these correctly matches each side of business economics with what it does?',
    correct: 'Science: explains what happens and why. Art: shows how to reach a chosen goal.',
    wrong: [
      err('Science: shows how to reach a chosen goal. Art: explains what happens and why.', 'Swapped the science side and the art side.', 'Explaining cause and effect is the science; using it to reach goals is the art.', true),
      err('Science: decides the firm’s goals. Art: measures its costs.', 'Thought science sets goals.', 'Goals come from the firm; science explains relationships, and art applies them to the goals.'),
      err('Science: describes the economy as a whole. Art: describes the firm.', 'Mixed up science and art with macroeconomics and microeconomics.', 'Science and art are two sides of the same subject at every level, not two levels of study.'),
    ],
    working: 'A science is organised knowledge of cause and effect; an art is the skilled use of knowledge to attain an objective.',
    explanation: 'Science explains; art applies. Business economics explains how demand, costs and prices behave and applies that to the firm’s decisions.',
  },
  {
    prompt: 'A critic says: ‘Business economics cannot be a science, because a firm’s customers do not behave as exactly as atoms.’ What is the best reply?',
    correct: 'Its relationships are systematic and can be tested, though they hold under stated conditions and on average rather than exactly.',
    wrong: [
      err('The critic is right: business economics is only an art.', 'Accepted that inexact predictions rule out a science.', 'A social science deals in tendencies of behaviour, and these can still be studied systematically and tested.', true),
      err('Customers do behave exactly as predicted, so the predictions never fail.', 'Claimed economic predictions are exact.', 'People react differently and conditions change, so predictions hold only on average.'),
      err('Business economics avoids prediction altogether, so exactness does not matter.', 'Thought business economics makes no predictions.', 'Forecasting demand and costs is central to business economics.'),
    ],
    working: 'Being a science depends on systematic, testable knowledge; human behaviour makes the results tendencies rather than exact laws.',
    explanation: 'Business economics is a social science: its relationships are real and testable, but they describe how people tend to behave, other things being equal.',
  },
  {
    prompt: 'Two managers of a footwear company study the same demand forecast. One chooses a cautious production plan and the other an ambitious one. What does this show?',
    correct: 'Applying the same knowledge to a decision is an art that calls for judgement, so it can lead to different choices.',
    wrong: [
      err('The forecast is unscientific, because a science always leads to one decision.', 'Thought a science dictates a single decision.', 'Science supplies the forecast; turning it into a plan is the art side, which needs judgement.', true),
      err('Business economics is positive only, so it cannot help with a production plan.', 'Thought business economics cannot advise on decisions.', 'Business economics is mainly normative: it helps a firm decide what to do.'),
      err('A production plan is a macroeconomic decision, outside business economics.', 'Took a firm’s output decision for a macroeconomic question.', 'How much the firm produces is the firm’s own decision, which is the core of business economics.'),
    ],
    working: 'The forecast is the same; the plans differ because each manager weighs the risks with different judgement.',
    explanation: 'The art side of business economics needs judgement in applying knowledge, so sensible managers can reach different decisions from the same facts.',
  },
  {
    prompt: 'Why is it useful that business economics is both a science and an art?',
    correct: 'Its science gives reliable knowledge of how demand, costs and prices behave, and its art turns that knowledge into decisions for the firm.',
    wrong: [
      err('Being an art lets it ignore theory, and being a science lets it ignore the firm’s goals.', 'Thought each side lets the subject drop something.', 'The two sides work together: theory informs the decision, and the decision serves the firm’s goals.', true),
      err('It is not useful; a subject should be one or the other.', 'Thought science and art exclude each other.', 'An applied subject needs knowledge and the skill to use it.'),
      err('Its science covers the firm and its art covers the whole economy.', 'Mixed up science and art with microeconomics and macroeconomics.', 'Science and art are two sides of the subject, not two levels of the economy.'),
    ],
    working: 'Knowledge without application does not help a firm decide, and application without knowledge is guesswork.',
    explanation: 'Business economics joins knowledge of economic relationships with the skill of applying it to a firm’s decisions.',
  },
];

export const scienceArtCaseTemplate = fixedMcqTemplate({
  name: 'science-and-art-at-work',
  conceptId: 'c4',
  difficulty: 'complex',
  items: SCIENCE_ART_CASES,
  hint: 'Explaining or predicting is science; using the explanation to reach a goal is art.',
});

// ---------------------------------------------------------------- c5: the other features

export const PRAGMATIC = 'Pragmatic';
export const PRESCRIPTIVE = 'Normative (prescriptive)';
export const INTERDISCIPLINARY = 'Interdisciplinary';
export const MICRO_BASED = 'Based largely on microeconomics';
export const MACRO_ELEMENTS = 'Uses elements of macroeconomics';

export const FEATURE_TERMS: Term[] = [
  {
    term: PRAGMATIC,
    definition: 'It is practical in approach: it uses theory only so far as it helps to solve actual business problems and leaves aside abstract questions.',
    confused: PRESCRIPTIVE,
  },
  {
    term: PRESCRIPTIVE,
    definition: 'It is concerned with what a firm should do: it recommends the course of action that best meets the firm’s objectives.',
    confused: PRAGMATIC,
  },
  {
    term: INTERDISCIPLINARY,
    definition: 'It draws on other subjects such as mathematics, statistics, operations research, accounting and management along with economics.',
    confused: PRAGMATIC,
  },
  {
    term: MICRO_BASED,
    definition: 'It deals mainly with the problems of an individual firm, such as its demand, costs, output and price.',
    confused: MACRO_ELEMENTS,
  },
  {
    term: MACRO_ELEMENTS,
    definition: 'It studies economy-wide conditions such as inflation, interest rates and government policy, because they form the setting in which a firm decides.',
    confused: MICRO_BASED,
  },
];

export const featureTermTemplate = termTemplate({
  name: 'feature-term',
  conceptId: 'c5',
  difficulty: 'easy',
  terms: FEATURE_TERMS,
  noun: 'feature of business economics',
  hint: 'Pragmatic is about being practical; prescriptive about saying what should be done; interdisciplinary about borrowing from other subjects; micro and macro about the unit studied.',
  // v2: the interdisciplinary feature lists the subjects both editions of the material name.
  version: 2,
});

export const FEATURES: Category[] = [
  {
    name: PRAGMATIC,
    meaning: 'It uses theory only so far as it helps to solve actual business problems.',
    confused: PRESCRIPTIVE,
    alsoFits: [MICRO_BASED],
    scenes: [
      'A consultant advising a small bakery skips the general theory of how all markets reach balance and works only with the bakery’s own costs and the prices of nearby bakeries.',
      'Instead of assuming that buyers know every price, the economist of a mobile phone maker works with the patchy information the company actually has about its buyers.',
    ],
  },
  {
    name: PRESCRIPTIVE,
    meaning: 'It recommends what the firm should do to meet its objectives.',
    confused: PRAGMATIC,
    alsoFits: [MICRO_BASED],
    scenes: [
      'After studying costs and demand, the economist of a paint company recommends that it launch a cheaper range to reach its growth target.',
      'A report for a hotel chain ends with advice on the room rates its hotels ought to charge in the off season.',
    ],
  },
  {
    name: INTERDISCIPLINARY,
    meaning: 'It draws on statistics, mathematics, operations research, accounting and management along with economics.',
    confused: PRAGMATIC,
    scenes: [
      'To plan a new product, a company’s economist combines a statistical demand forecast, cost figures from the accounts department and a survey of buyers’ attitudes.',
      'A study of a bank’s lending uses mathematical models, accounting ratios and ideas from management as well as economics.',
    ],
  },
  {
    name: MICRO_BASED,
    meaning: 'It deals mainly with the demand, costs, output and price of an individual firm.',
    confused: MACRO_ELEMENTS,
    scenes: [
      'The economist of a tyre company spends most of the year estimating the demand for its tyres and its cost per tyre at different levels of output.',
      'A study for a cement firm looks at how its own output and costs change when it adds a second kiln.',
    ],
  },
  {
    name: MACRO_ELEMENTS,
    meaning: 'It studies economy-wide conditions that form the setting of the firm’s decisions.',
    confused: MICRO_BASED,
    scenes: [
      'Before planning next year’s sales, a car company’s economist studies the expected growth of national income, the rate of inflation and changes in interest rates.',
      'A garment exporter’s economist tracks the exchange rate of the rupee and the growth of the economies it sells to, which affect every exporter in the country.',
    ],
  },
];

export const featureSceneTemplate = categoryTemplate({
  name: 'feature-at-work',
  conceptId: 'c5',
  difficulty: 'medium',
  categories: FEATURES,
  ask: 'Which feature of business economics does this mainly show?',
  hint: 'Ask what the economist is doing: being practical, recommending, borrowing from other subjects, studying the firm itself, or studying the economy around it.',
  // v2: advice to one firm, and practical work on one firm's own figures, are also about an individual
  // firm, so "Based largely on microeconomics" is no longer offered as a wrong option with those scenes.
  // v3: the interdisciplinary feature lists the subjects both editions of the material name.
  version: 3,
});

// ---------------------------------------------------------------- c5 complex: reasoning about the nature

export const NATURE_CASES: FixedMcq[] = [
  {
    prompt: 'Business economics is called normative, yet much of its work describes and measures what is happening in a firm’s markets. How are the two consistent?',
    correct: 'It first measures and explains what is happening, and then uses that analysis to prescribe what the firm should do.',
    wrong: [
      err('They are not consistent: business economics is really positive only.', 'Thought describing and prescribing cannot go together.', 'Positive analysis is the base on which business economics builds its recommendations, which makes it normative.', true),
      err('Normative means it ignores facts and relies on opinion.', 'Thought normative advice needs no facts.', 'Good advice depends on knowing the facts and the likely effects of each choice.'),
      err('Normative means it deals only with the whole economy.', 'Confused normative with macroeconomic.', 'Normative is about what ought to be done, at any level; business economics advises the firm.'),
    ],
    working: 'Describe and explain first (positive), then recommend (normative): the recommendation is the purpose.',
    explanation: 'Business economics uses positive analysis as a means and offers normative advice as its end, which is why it is called normative.',
  },
  {
    prompt: 'Which of these is NOT a feature of the nature of business economics?',
    correct: 'It is concerned mainly with the economy as a whole rather than with the firm.',
    wrong: [
      err('It draws on statistics, accounting and other subjects.', 'Did not recognise that business economics is interdisciplinary.', 'Business economics uses statistics for forecasting, accounting for costs and management for organisation, so drawing on them is one of its features.', true),
      err('It is practical in approach.', 'Did not recognise that business economics is pragmatic.', 'Business economics uses theory only so far as it helps solve actual business problems, which is what pragmatic means.'),
      err('It recommends what a firm should do to reach its goals.', 'Did not recognise that business economics is normative.', 'Recommending a course of action is what makes business economics normative or prescriptive.'),
    ],
    working: 'Business economics is about the firm; the whole economy is its setting. The other three are features it does have.',
    explanation: 'Business economics is largely microeconomic: its subject is the firm. It is also pragmatic, prescriptive and interdisciplinary.',
  },
  {
    prompt: 'Why is business economics described as largely microeconomic, though it also uses macroeconomics?',
    correct: 'Its decisions are those of an individual firm, while economy-wide conditions are a setting the firm cannot control but must allow for.',
    wrong: [
      err('Because a firm’s decisions add up to the national income, so studying the firm is studying the economy.', 'Thought studying one firm is the same as studying the economy as a whole.', 'One firm is a tiny part of the economy; the firm is studied as an individual unit, with the economy as its environment.', true),
      err('Because macroeconomics is too difficult to be of use to a business.', 'Thought business economics avoids macroeconomics.', 'Business economics does use macroeconomics, to understand the environment of the firm.'),
      err('Because firms never feel the effects of inflation or interest rates.', 'Thought economy-wide conditions do not touch a firm.', 'Inflation and interest rates change a firm’s costs and its sales, which is why macroeconomics matters to it.'),
    ],
    working: 'The decisions studied (output, price, costs, investment) belong to one firm; inflation, growth and policy are the conditions around it.',
    explanation: 'Business economics is micro in its subject, the firm, and uses macro to understand the environment in which the firm decides.',
  },
  {
    prompt:
      'An economic model assumes that a firm aims only at the largest possible profit and knows all its costs. The economist of a hospital chain adapts the model to allow for uncertain patient numbers and for the chain’s own goal of a steady return on its capital. Which feature of business economics does this adaptation show most clearly?',
    correct: 'Pragmatic: theory is adapted to the actual conditions and goals of the firm.',
    wrong: [
      err('Positive: it only describes the hospital chain.', 'Took the adaptation for a description.', 'The economist changes the model so that it can guide the chain’s decisions in real conditions; that is a practical, not a descriptive, step.', true),
      err('Macroeconomic: it studies the economy as a whole.', 'Took a study of one firm for a study of the economy.', 'The model is about one hospital chain, an individual firm.'),
      err('Purely theoretical: it keeps the model’s assumptions unchanged.', 'Missed that the assumptions were changed.', 'The economist dropped the assumptions of certainty and pure profit to fit the facts.'),
    ],
    working: 'Dropping assumptions that do not fit, so the analysis can be used for real decisions, is the pragmatic approach.',
    explanation: 'Business economics is pragmatic: it keeps what is useful in theory and adapts the rest to the conditions the firm faces.',
  },
  {
    prompt: 'Which statement about the nature of business economics is correct?',
    correct: 'It joins economic theory with business practice to help managers decide.',
    wrong: [
      err('It is a branch of pure theory that is not concerned with application.', 'Thought business economics is pure theory.', 'Business economics exists to apply theory to business decisions.', true),
      err('It studies only the problems of the government.', 'Took business economics for public policy.', 'Its subject is the business firm, though government policy is part of the firm’s environment.'),
      err('It relies only on economics and uses no other subject.', 'Did not know that business economics is interdisciplinary.', 'It draws on statistics, mathematics, accounting and management as well as economics.'),
    ],
    working: 'Business economics takes economic theory and uses it in the actual decisions of business.',
    explanation: 'Business economics joins theory and practice: it is the use of economics, along with other subjects, to help managers make better decisions.',
  },
];

export const natureCaseTemplate = fixedMcqTemplate({
  name: 'nature-reasoning',
  conceptId: 'c5',
  difficulty: 'complex',
  items: NATURE_CASES,
  hint: 'Business economics is about the firm, practical, prescriptive and interdisciplinary, and it uses macroeconomics for the firm’s setting.',
});

export const NATURE_TF: Statement[] = [
  {
    text: 'Business economics is called pragmatic because it uses theory only so far as it helps to solve actual business problems.',
    truth: true,
    reason: 'Pragmatic means practical: business economics keeps what is useful in theory for real decisions and sets aside abstract questions.',
    mistake: 'Did not know what pragmatic means for business economics.',
    why: 'Pragmatic describes the practical approach of business economics.',
  },
  {
    text: 'Business economics is normative in nature, even though it uses positive analysis of demand and costs.',
    truth: true,
    reason: 'Its purpose is to recommend what a firm should do, and the positive analysis is the means to that recommendation.',
    mistake: 'Thought the use of positive analysis makes the subject positive.',
    why: 'Positive analysis is a means; the recommendation is the end.',
  },
  {
    text: 'A business economist needs macroeconomics, because inflation, interest rates and government policy affect the firm’s decisions.',
    truth: true,
    reason: 'These economy-wide conditions change the firm’s costs, sales and borrowing, so the firm must allow for them.',
    mistake: 'Thought a firm can ignore the economy as a whole.',
    why: 'Economy-wide conditions are the environment of every firm.',
  },
  {
    text: 'Business economics is interdisciplinary: it draws on statistics, mathematics and accounting as well as economics.',
    truth: true,
    reason: 'Forecasting needs statistics, costing needs accounts and models need mathematics, so business economics borrows from all of them.',
    mistake: 'Thought business economics uses economics alone.',
    why: 'Analysing real decisions needs the tools of several subjects.',
  },
  {
    text: 'Business economics is purely positive, because it only describes what firms do.',
    truth: false,
    reason: 'Business economics is mainly normative: it recommends what firms should do, using positive analysis as its base.',
    mistake: 'Thought business economics only describes.',
    why: 'Advising a firm on what to do is a prescription.',
  },
  {
    text: 'Because business economics is mainly microeconomic, it can ignore the state of the economy as a whole.',
    truth: false,
    reason: 'It also uses macroeconomics, because inflation, growth and government policy shape the conditions in which the firm decides.',
    mistake: 'Thought being micro-based means ignoring the economy as a whole.',
    why: 'A firm’s plans can fail if the economy around it changes.',
  },
  {
    text: 'Being pragmatic, business economics has no need for economic theory.',
    truth: false,
    reason: 'Pragmatic means using theory selectively for practical ends, not doing without it; theory is the base of every analysis.',
    mistake: 'Thought pragmatic means rejecting theory.',
    why: 'Business economics applies theory; it does not discard it.',
  },
  {
    text: 'Business economics deals with the economy as a whole, so it is a branch of macroeconomics.',
    truth: false,
    reason: 'Its subject is the individual firm, so it is largely microeconomic, using macroeconomics only for the firm’s environment.',
    mistake: 'Thought business economics is macroeconomic.',
    why: 'The decisions it studies are those of a single firm.',
  },
];

export const tfNatureTemplate = tfStatementTemplate({
  name: 'tf-nature',
  conceptId: 'c5',
  difficulty: 'complex',
  leads: [() => 'Here is a statement about the nature of business economics.', (c) => `${c.who} writes this sentence in a revision note on the nature of business economics.`],
  statements: NATURE_TF,
  hints: ['Business economics is micro-based with macro elements, pragmatic, normative and interdisciplinary.'],
});
