/**
 * E01 Nature and scope of business economics: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). It is the first topic of Paper 4, so the lesson opens with one
 * firm's questions and shows where each part of the subject answers them. The topic is theory only:
 * no figure, rate or date is taught, and every question is a one-mark MCQ.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E01';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Economics and business economics',
    oneLiner: 'Economics studies choice under scarcity; business economics applies its theory and tools to the decisions of a firm.',
    links: ['c2', 'c5', 'c8'],
  },
  {
    id: 'c2',
    title: 'Microeconomics and macroeconomics',
    oneLiner: 'Microeconomics studies individual units, even a whole industry; macroeconomics studies totals for the whole economy.',
    links: ['c1', 'c6', 'c7'],
  },
  {
    id: 'c3',
    title: 'Positive and normative economics',
    oneLiner: 'A positive statement says what is and can be tested; a normative statement says what ought to be and rests on values.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c4',
    title: 'A science and an art',
    oneLiner: 'As a science it explains cause and effect systematically; as an art it applies that knowledge to reach a firm’s goals.',
    links: ['c5'],
  },
  {
    id: 'c5',
    title: 'Pragmatic, normative, interdisciplinary',
    oneLiner: 'Business economics is practical, prescriptive, borrows from other subjects, and is micro-based with macro elements.',
    links: ['c3', 'c4', 'c2'],
  },
  {
    id: 'c6',
    title: 'Scope: operational issues',
    oneLiner: 'Matters inside the firm and under its control (demand, cost, stock, price, investment, profit, risk), met with microeconomics.',
    links: ['c2', 'c7', 'c8'],
  },
  {
    id: 'c7',
    title: 'Scope: environmental issues',
    oneLiner: 'Conditions around the firm that it cannot control (the economic system, the business cycle, national trends, policy, finance, organised groups, society), studied with macroeconomics.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c8',
    title: 'Business decisions',
    oneLiner: 'Choosing the best of the alternatives open to the firm: what, how much and how to produce, price, investment, finance and promotion.',
    links: ['c1', 'c6'],
  },
];

// ---------------------------------------------------------------- the scope diagram

/** Business economics at the top, splitting into micro (operational) and macro (environmental). */
function scopeDiagram(): string {
  const box = (x: number, y: number, w: number, lines: string[]) => {
    const h = 16 + lines.length * 17;
    const parts = [`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/>`];
    lines.forEach((line, i) => parts.push(`<text x="${x + w / 2}" y="${y + 21 + i * 17}" text-anchor="middle">${line}</text>`));
    return parts.join('');
  };
  const arrow = (x1: number, y1: number, x2: number, y2: number) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1.5"/><path d="M${x2 - 5} ${y2 - 6} L${x2} ${y2} L${x2 + 5} ${y2 - 6}" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
  const parts = [
    box(80, 10, 180, ['Business economics']),
    arrow(120, 43, 120, 80),
    arrow(220, 43, 220, 80),
    box(10, 80, 150, ['Microeconomics']),
    box(180, 80, 150, ['Macroeconomics']),
    arrow(85, 113, 85, 140),
    arrow(255, 113, 255, 140),
    box(10, 140, 150, ['Operational issues', 'inside the firm', 'it can control']),
    box(180, 140, 150, ['Environmental issues', 'around the firm', 'it cannot control']),
  ];
  return ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 220">', '<g fill="currentColor" font-size="13">', ...parts, '</g>', '</svg>'].join('');
}

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E01:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which of these is a positive statement?' },
    conventions: [],
    hints: ['A positive statement says what is, was or will be, and can be checked against facts.'],
    working: [{ title: 'Test each one', text: 'Only the statement about onion prices and the quantity bought can be checked against records; the other three say what ought to be or what is good.' }],
    explanation: 'The statement about onions reports what happened, so it is positive. The others rest on value judgements, so they are normative.',
    options: [
      { id: 'a', text: 'Reducing unemployment should be the government’s first concern.' },
      { id: 'b', text: 'Free bus travel for students is a good idea.' },
      { id: 'c', text: 'When onion prices rose last month, households in Nashik bought fewer onions.' },
      { id: 'd', text: 'People with high incomes ought to pay more tax.' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Thought a statement about unemployment must be a fact.', why: 'The word should shows a judgement about which goal matters most, so the statement is normative.', key: true },
      { value: 'b', mistake: 'Took an opinion for a fact.', why: 'Calling a policy a good idea is a value judgement.' },
      { value: 'd', mistake: 'Took a view about fairness for a fact.', why: 'Ought marks a judgement of what is fair.' },
    ],
  },
  {
    id: 'lesson:E01:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Interest rates rise across the country, and a biscuit company decides to put off buying a new oven. Which statement is correct?' },
    conventions: [],
    hints: ['Ask who controls each event.'],
    working: [
      { title: 'The rise in interest rates', text: 'It happens in the economy and the company cannot control it: environmental.' },
      { title: 'Putting off the oven', text: 'It is the company’s own investment choice: operational.' },
    ],
    explanation: 'The rise in interest rates is part of the company’s environment; its response, delaying the oven, is an operational decision.',
    options: [
      { id: 'a', text: 'The rise in interest rates is environmental; putting off the oven is operational.' },
      { id: 'b', text: 'The rise in interest rates is operational; putting off the oven is environmental.' },
      { id: 'c', text: 'Both are environmental, because the oven is put off on account of interest rates.' },
      { id: 'd', text: 'Both are operational, because the company pays the interest.' },
    ],
    answer: 'a',
    errors: [
      { value: 'c', mistake: 'Classed the firm’s own response as environmental because an outside change caused it.', why: 'The cause is outside the firm, but the decision to delay is the firm’s own.', key: true },
      { value: 'b', mistake: 'Swapped the two.', why: 'The company cannot set interest rates, but it does decide when to buy the oven.' },
      { value: 'd', mistake: 'Thought the interest rate is internal because the firm pays it.', why: 'Paying a rate does not mean controlling it; the rate is set in the economy.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One company, many questions**',
      'Lakshmi runs a biscuit company in Hosapete. This month the company must settle a list of questions. What price should it charge for a new millet biscuit? How many packets should it bake for the festival season? Should it buy an automatic oven or hire more bakers? Should it borrow to build a second line?',
      '',
      'Other things on the list are not the company’s to decide. Prices across the country are rising, the central bank has raised interest rates, and more buyers are refusing plastic wrappers. The company cannot change any of these, but every one of them changes what its right answers are.',
      '',
      'Economics studies how people, firms and societies choose when resources are scarce and have many uses. The word comes from a Greek word for the management of a household, and until the nineteenth century the subject was called political economy. Business economics (also called managerial economics) takes that theory and its tools and uses them to answer questions like Lakshmi’s.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Two ways of dividing economics',
      head: ['Branch', 'What it studies', 'Example'],
      rows: [
        ['Microeconomics (price theory)', 'Individual units: one consumer, one firm, one industry, one market', 'The demand for the company’s millet biscuits'],
        ['Macroeconomics (income theory)', 'The economy as a whole: national income, employment, the price level, growth', 'The rate of inflation in the country'],
        ['Positive economics', 'What is, was or will be; testable against facts, even if it proves false', '‘A higher price will reduce the packets sold.’'],
        ['Normative economics', 'What ought to be; rests on value judgements', '‘The company should keep its prices low for poorer buyers.’'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why business economics is called normative, though it measures facts**',
      'To advise Lakshmi on the price of the millet biscuit, an economist first finds out what is: how sales respond to price, what each packet costs, what rivals charge. That part is positive.',
      'But the work ends in a recommendation: this is the price you should charge to reach your goal. Positive analysis is the means and the prescription is the end, so business economics is a normative, prescriptive subject.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**The nature of business economics**',
      '• **A science**: a systematic body of knowledge that establishes cause and effect (a rise in price reduces the quantity demanded) and can predict. Its relationships hold on average and under stated conditions, because they describe human behaviour.',
      '• **An art**: the practical application of those principles to reach a stated goal, which needs skill and judgement. Business economics is both.',
      '• **Pragmatic**: it uses theory only so far as it helps to solve real business problems, and adapts assumptions such as perfect knowledge to the facts the firm faces.',
      '• **Normative (prescriptive)**: it says what the firm should do to meet its objectives.',
      '• **Interdisciplinary**: it draws on mathematics, statistics, econometrics, operations research, accounting, finance, marketing and management theory along with economics.',
      '• **Largely microeconomic, with elements of macroeconomics**: its subject is the individual firm, and it studies the economy as a whole as the setting of the firm’s decisions.',
      '• **Uses the theory of markets and private enterprise**: it rests mainly on how markets and privately owned firms allocate resources.',
      '',
      '**How it differs from economics**: economics frames general principles; business economics applies them to the problems of one firm. Economics is micro and macro, positive and normative, and wide in scope; business economics is an applied branch, mainly microeconomic and mainly normative, narrower in scope, and it weighs the non-economic sides of a business problem as well as the economic ones.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: scopeDiagram(),
    alt: 'A box labelled business economics at the top, with arrows down to two boxes: microeconomics on the left and macroeconomics on the right. Below microeconomics is a box for operational issues, inside the firm and under its control. Below macroeconomics is a box for environmental issues, around the firm and outside its control.',
  },
  {
    type: 'steps',
    title: 'Worked example: sorting the company’s questions',
    steps: [
      { title: 'Operational issues', md: 'The price of the millet biscuit (pricing), the number of packets to bake (demand forecasting and output), oven or bakers (production and cost), and whether to build a second line (capital and investment). The company controls each one.' },
      { title: 'The microeconomic tools', md: 'Demand analysis and forecasting, production and cost analysis, inventory management, market structure and pricing, resource allocation, capital and investment decisions, profit analysis, and risk and uncertainty analysis.' },
      { title: 'Environmental issues', md: 'Rising prices across the country (national trends), higher interest rates (government and central bank policy) and buyers turning against plastic (social factors). The company cannot control them.' },
      { title: 'The macroeconomic picture', md: 'The economic system, the stage of the business cycle, trends in national income, employment, prices, saving and investment, government economic policies (industrial, competition, fiscal, foreign trade and globalisation policies), the working of the central bank, the financial sector and the capital market, socio-economic organisations such as trade unions, producers’ and consumers’ associations and cooperatives, and the social and political environment.' },
      { title: 'Putting them together', md: 'Higher interest rates are environmental, but the decision to delay the second line because of them is operational. The environment sets the conditions; the firm still makes the choice.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a firm studies what it cannot control**',
      'A price that suits the company today can be wrong in six months if prices across the country rise fast, and a loan that looks cheap can become costly if interest rates go up. The firm cannot change these conditions, but it can plan for them.',
      'So business economics looks both inward, at the firm’s own demand, costs and choices, and outward, at the economy around it. Every business decision is a choice among alternatives made with scarce resources and an uncertain future.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E01.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(
    1,
    'c1',
    'Economics',
    'The study of how people, firms and societies use resources that are scarce and have alternative uses to satisfy wants that are many. Scarcity forces choice, and that choice is the economic problem.',
    'A town with one plot of land must choose between a school and a market; it cannot have both on the same plot.',
    'Thinking economics would be needed in the same way if resources were unlimited.',
  ),
  card(
    2,
    'c1',
    'Business economics (managerial economics)',
    'The use of economic theory and its tools of analysis to solve the decision problems of a business firm. It bridges abstract theory and actual business practice, and deals with the risk and uncertainty that theory often assumes away. Not-for-profit bodies such as NGOs use it too.',
    'An economist states that a higher price reduces the quantity demanded; a biscuit company uses that, with its own sales records, to set the price of a new biscuit.',
    'Thinking business economics is wider than economics, or that it is pure theory.',
  ),
  card(
    3,
    'c2',
    'Microeconomics (price theory)',
    'The branch of economics that studies individual units: one consumer, one firm, one industry or one market, and how the prices of goods and factors are determined there.',
    'The price of onions in a wholesale market, the demand for one company’s scooters, and the output of the cement industry are all microeconomic questions.',
    'Calling an industry macroeconomic because it is large; an industry is still one market.',
  ),
  card(
    4,
    'c2',
    'Macroeconomics (income theory)',
    'The branch of economics that studies the economy as a whole: national income, total employment, the general price level, saving and investment, and growth.',
    'The rate of inflation, unemployment in the whole country and the growth of national income are macroeconomic questions.',
    'Calling the general price level microeconomic because it is about prices.',
  ),
  card(
    5,
    'c3',
    'Positive economics',
    'Statements about what is, was or will be. A positive statement can be checked against facts, even if the check shows it to be false.',
    '‘If the minimum wage is set above the market wage, some workers will lose their jobs’ is positive, whether or not it proves right.',
    'Thinking a positive statement must be true, or that any statement about a policy is normative.',
  ),
  card(
    6,
    'c3',
    'Normative economics',
    'Statements about what ought to be. A normative statement rests on value judgements, so people who agree on every fact can still disagree about it.',
    '‘Bus fares should be cut to ₹ 15’ and ‘Controlling inflation matters more than reducing unemployment’ are both normative.',
    'Thinking a statement with figures in it, or without the word should, must be positive.',
  ),
  card(
    7,
    'c4',
    'Business economics as a science',
    'A systematic body of knowledge, built from observation and reasoning, that establishes cause-and-effect relationships and can predict. Its relationships hold on average and under stated conditions, because they describe human behaviour.',
    'A dairy finds from its records that each 10% rise in the price of curd has cut its sales by about 6%.',
    'Thinking it cannot be a science because it runs no laboratory experiments.',
  ),
  card(
    8,
    'c4',
    'Business economics as an art',
    'The practical application of economic principles to attain stated objectives. Fitting general principles to one firm’s facts needs skill and judgement, so two managers can choose differently from the same forecast.',
    'The dairy uses its finding about curd prices to choose next season’s price so as to meet its revenue target.',
    'Swapping the two sides: science explains cause and effect, art applies it to reach a goal.',
  ),
  card(
    9,
    'c5',
    'Business economics is pragmatic',
    'It is practical in approach: it uses theory only so far as it helps to solve actual business problems, and adapts assumptions such as perfect knowledge to the conditions the firm really faces.',
    'An economist advising a small bakery works with its own costs and the prices of nearby bakeries, not with a general theory of all markets.',
    'Thinking pragmatic means doing without theory.',
  ),
  card(
    10,
    'c5',
    'Business economics is normative (prescriptive)',
    'It is concerned with what a firm should do: it recommends the course of action that best meets the firm’s objectives. It uses positive analysis as the base for its recommendations.',
    'After studying costs and demand, a paint company’s economist recommends a cheaper range to reach the company’s growth target.',
    'Thinking business economics only describes what firms do.',
  ),
  card(
    11,
    'c5',
    'Business economics is interdisciplinary',
    'It draws on mathematics, statistics, econometrics, operations research, accounting, finance, marketing and management theory along with economics, because real decisions need all of them.',
    'Planning a new product combines a statistical sales forecast, cost figures from the accounts and a survey of buyers’ attitudes.',
    'Thinking business economics uses economics alone.',
  ),
  card(
    12,
    'c5',
    'Micro-based, with elements of macroeconomics',
    'Business economics is largely microeconomic, because its subject is the individual firm. It also uses macroeconomics, because inflation, growth, interest rates and government policy form the setting of the firm’s decisions.',
    'A car company’s economist estimates the demand for its cars (micro) and studies the expected growth of national income (macro).',
    'Thinking a micro-based subject can ignore the state of the whole economy.',
  ),
  card(
    13,
    'c6',
    'Operational (internal) issues',
    'Matters that arise inside the firm and are under its control. They are met with microeconomics: demand analysis and forecasting, production and cost analysis, inventory management, market structure and pricing, resource allocation, capital and investment decisions, profit analysis, and risk and uncertainty analysis.',
    'Deciding how many weeks’ stock of each medicine a pharmacy chain keeps is an operational issue (inventory management).',
    'Thinking inventory or profit planning lies outside business economics.',
  ),
  card(
    14,
    'c7',
    'Environmental (external) issues',
    'Conditions in the economy around the firm that it cannot control but must allow for, studied with macroeconomics: the economic system, the stage of the business cycle, trends in national income, employment, prices, saving and investment, government economic policies (industrial, competition, fiscal, foreign trade and globalisation), the working of the central bank, the financial sector and the capital market, socio-economic organisations such as trade unions and cooperatives, and the social and political environment.',
    'A rise in the central bank’s policy rate and a change in import duties are environmental issues for a manufacturer.',
    'Thinking anything that affects the firm’s costs, such as inflation, is an internal issue.',
  ),
  card(
    15,
    'c7',
    'An outside change and the firm’s response',
    'The change in the economy is environmental; what the firm decides to do about it is operational. Whether an issue is internal depends on who controls it, not on whether it affects the firm.',
    'Interest rates rise (environmental), so a biscuit company puts off buying a new oven (operational investment decision).',
    'Classing the firm’s own response as environmental because an outside change caused it.',
  ),
  card(
    16,
    'c8',
    'The basic business decisions',
    'Whether to be in a business at all, what to produce, how much to produce, how to produce (the technique), whether to make or buy components, what price to charge, whether and where to invest, how to finance, and how to market the product (which buyers to aim at, which strategy and how large a budget).',
    'A cotton mill choosing between many workers with simple machines and few workers with automatic machines is deciding how to produce.',
    'Mixing up the investment decision (whether to build) with the financing decision (where the money comes from).',
  ),
  card(
    17,
    'c8',
    'Decision making',
    'Choosing the best course of action from the alternatives open to the firm. The choice is forced by scarce resources with alternative uses, is made under uncertainty about future demand, costs and prices, and is helped by the tools of business economics.',
    'An ice-cream maker whose forecast for summer ranges from 80,000 to 1,20,000 litres must plan for a range of outcomes, not one certain figure.',
    'Thinking enough information removes all uncertainty from a decision.',
  ),
  card(
    18,
    'c1',
    'Economics and business economics compared',
    'Economics frames economic principles; business economics applies them. Economics is both micro and macro, both positive and normative, and wide in scope; business economics is its applied branch, mainly microeconomic and mainly normative, with a narrower scope. It weighs the non-economic sides of a business problem as well as the economic ones, and finds that some assumptions of theory fail in practice.',
    'Economics explains why a higher price usually cuts the quantity demanded; a biscuit company’s economist uses that, with the company’s own records, to choose one price.',
    'Thinking business economics is wider than economics because it adds business to it.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  text: string;
  hints: string[];
  working: [string, string][];
  explanation: string;
  /** Options in display order a to d. */
  options: [string, string, string, string];
  answer: OptionId;
  /** Mistakes for the three wrong options, by option id; `key` marks the most important one. */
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
    conventions: [],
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
    text: 'Why does the economic problem arise?',
    hints: ['Think of what forces people and firms to choose.'],
    working: [['Reason', 'Resources are limited and can be used in more than one way, while wants are many, so a choice has to be made.']],
    explanation: 'Scarce resources with alternative uses, set against many wants, force a choice; that choice is the economic problem.',
    options: [
      'Not enough money is printed.',
      'Resources are scarce and have alternative uses, while wants are many.',
      'People do not know what they want.',
      'Firms charge prices that are too high.',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Confused scarce resources with a shortage of money.', why: 'Printing more money does not create more land, labour or machines.', key: true },
      c: { mistake: 'Blamed the problem on people not knowing their wants.', why: 'Even people who know exactly what they want cannot have it all, because resources are limited.' },
      d: { mistake: 'Blamed the problem on high prices.', why: 'Prices reflect scarcity; they do not cause it.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Microeconomics is also known as',
    hints: ['Microeconomics explains how the prices of individual goods and factors are set.'],
    working: [['Recall', 'Because it explains the prices of individual goods and factors, microeconomics is called price theory.']],
    explanation: 'Microeconomics is price theory; macroeconomics is income theory.',
    options: ['income theory', 'the theory of growth', 'price theory', 'the theory of public finance'],
    answer: 'c',
    errors: {
      a: { mistake: 'Swapped price theory and income theory.', why: 'Income theory is macroeconomics, which explains national income and employment.', key: true },
      b: { mistake: 'Picked a macroeconomic subject.', why: 'Growth of the whole economy is a macroeconomic question.' },
      d: { mistake: 'Picked the study of government finance.', why: 'Public finance studies the government’s taxes and spending; it is not another name for microeconomics.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'Business economics is best described as',
    hints: ['It explains cause and effect and also applies that knowledge to reach goals.'],
    working: [['Recall', 'Systematic knowledge of cause and effect makes it a science; applying that knowledge to a firm’s goals makes it an art.']],
    explanation: 'Business economics is both a science and an art.',
    options: ['an art only', 'a science only', 'neither a science nor an art', 'both a science and an art'],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought business economics cannot be a science because it has no laboratory.', why: 'Its knowledge is systematic and its relationships can be tested against data, so it is also a science.', key: true },
      b: { mistake: 'Left out the art side.', why: 'Applying principles to reach a firm’s goals is the art side, and it is part of business economics.' },
      c: { mistake: 'Thought the subject is neither.', why: 'It explains (science) and applies (art).' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'A brick maker has to settle four questions this month. Which of them is a decision about how to produce?',
    hints: ['How to produce is the choice of technique: which mix of labour and machines.'],
    working: [['Match', 'Hand-moulding against machine-moulding is a choice of technique.']],
    explanation: 'Choosing between hand-moulding and machine-moulding is the decision of how to produce.',
    options: [
      'Choosing between moulding the bricks by hand and moulding them by machine',
      'Choosing how many bricks to make next month',
      'Choosing the price of a thousand bricks',
      'Choosing whether to make roof tiles as well as bricks',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Mixed up how to produce with how much to produce.', why: 'The number of bricks is the level of output, not the technique.', key: true },
      c: { mistake: 'Picked the pricing decision.', why: 'The price is a separate decision from the method of production.' },
      d: { mistake: 'Picked the decision of what to produce.', why: 'Adding tiles changes the product range, not the technique.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Two economists agree that a tax on plastic bags would cut their use by about a third, but they disagree about whether the tax should be imposed. Their disagreement is about',
    hints: ['They agree on the facts; what is left is a question of values.'],
    working: [['Reasoning', 'Whether the tax should be imposed depends on how they weigh cleaner surroundings against the cost to shoppers, which is a value judgement.']],
    explanation: 'The economists agree on the positive question (the effect of the tax) and differ on the normative one (whether it is desirable).',
    options: [
      'a positive question, which more data would settle',
      'a macroeconomic question only',
      'a question that lies outside economics',
      'a normative question, which rests on value judgements',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought more data would settle a question of values.', why: 'They already agree on the effect; data cannot tell them how much to value the gain against the cost.', key: true },
      b: { mistake: 'Mixed up the normative and macroeconomic distinctions.', why: 'The question is about values, not about the size of the unit studied.' },
      c: { mistake: 'Thought normative questions are not part of economics.', why: 'Normative economics is a part of economics.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Business economics is described as pragmatic because it',
    hints: ['Pragmatic means practical.'],
    working: [['Meaning', 'A pragmatic subject uses theory only so far as it helps to solve real problems.']],
    explanation: 'Business economics is pragmatic: it keeps the useful parts of theory for real decisions and sets aside abstract questions.',
    options: [
      'recommends what a firm should do',
      'uses theory only so far as it helps to solve actual business problems',
      'draws on statistics and accounting',
      'studies the economy as a whole',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Confused pragmatic with normative.', why: 'Recommending a course of action is the normative, prescriptive feature.', key: true },
      c: { mistake: 'Confused pragmatic with interdisciplinary.', why: 'Drawing on other subjects is the interdisciplinary feature.' },
      d: { mistake: 'Thought business economics is macroeconomic.', why: 'Its subject is the firm; the whole economy is its setting.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'A firm wants to know how its cost per unit would change if it doubled its output. Which area of business economics does this fall in?',
    hints: ['The firm is asking how cost changes with the level of output.'],
    working: [['Match', 'How cost changes with output and scale is production and cost analysis.']],
    explanation: 'This is production and cost analysis, an operational issue met with microeconomics.',
    options: ['Demand analysis and forecasting', 'Inventory management', 'Production and cost analysis', 'Trends in national income'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought a question about doubling output is about demand.', why: 'The question asks what the extra output would cost, not how much could be sold.', key: true },
      b: { mistake: 'Picked inventory management.', why: 'Inventory is about how much stock to hold, not the cost of each unit at a higher output.' },
      d: { mistake: 'Picked an environmental issue.', why: 'National income is a condition of the whole economy; the firm’s cost per unit is internal.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'Which of these is NOT an environmental issue for a firm?',
    hints: ['An environmental issue is a condition around the firm that it cannot control.'],
    working: [['Test', 'The firm decides how much stock to hold; the other three are set in the economy around it.']],
    explanation: 'How much stock to hold is the firm’s own decision, an operational issue. Policy rates, inflation and trade policy are environmental.',
    options: [
      'The firm’s decision on how much stock to hold',
      'A change in the central bank’s policy rate',
      'The general rate of inflation',
      'The government’s trade policy',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Thought the policy rate is an internal matter because the firm pays interest.', why: 'The central bank sets the policy rate; the firm cannot control it, so it is environmental.', key: true },
      c: { mistake: 'Thought inflation is internal because it raises the firm’s costs.', why: 'Inflation is an economy-wide condition outside the firm’s control.' },
      d: { mistake: 'Thought trade policy is an internal matter.', why: 'The government sets trade policy; the firm must work within it.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c1',
    difficulty: 'complex',
    text: 'Which statement best explains why business economics is said to bridge economic theory and business practice?',
    hints: ['Think of what happens to a theory’s assumptions when a firm uses it.'],
    working: [['Reasoning', 'Theory is general and rests on simplifying assumptions; business economics adapts it to one firm’s real conditions so that it can guide a decision.']],
    explanation: 'Business economics takes general theory, adapts it to the firm’s actual conditions, including uncertainty, and uses it to reach decisions.',
    options: [
      'It replaces economic theory with the rules of thumb managers already use.',
      'It studies only the practice of business and leaves theory to economists.',
      'It studies the whole economy so that every firm is understood at once.',
      'It takes general economic theory, adapts its assumptions to a firm’s real conditions and uses it to reach decisions.',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought business economics throws theory away.', why: 'Business economics builds on theory; it adapts theory rather than replacing it.', key: true },
      b: { mistake: 'Thought business economics leaves out theory.', why: 'Without theory there would be nothing to bridge; business economics joins the two.' },
      c: { mistake: 'Thought business economics studies the economy as a whole.', why: 'Its subject is the individual firm.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'An ice-cream company must decide how much to produce for the summer. Its forecast says sales could be anywhere from 80,000 to 1,20,000 litres, depending on the weather. What does this show about business decisions?',
    hints: ['The forecast gives a range, not one number.'],
    working: [['Reasoning', 'Future sales cannot be known for certain, so the company must plan output, stock and staff for a range of outcomes.']],
    explanation: 'Business decisions are taken under uncertainty; good analysis narrows the range but cannot remove it.',
    options: [
      'The forecast is useless, so the company should ignore demand.',
      'They are taken under uncertainty, so the firm must plan for a range of outcomes rather than one certain figure.',
      'The output decision is an environmental issue, because the weather is outside the company’s control.',
      'The company should produce exactly 1,00,000 litres, because an average is certain.',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Thought an uncertain forecast is worthless.', why: 'A range still tells the company a great deal; uncertainty means planning for the range, not ignoring demand.' },
      c: { mistake: 'Took the firm’s output decision for an environmental issue because an outside factor affects it.', why: 'The weather is outside the firm, but how much to produce is its own decision.', key: true },
      d: { mistake: 'Thought the middle of the range is a certain figure.', why: 'Sales can still fall anywhere in the range; the average is only one possibility.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c1',
    difficulty: 'medium',
    text: 'Which of these is a difference between economics and business economics?',
    hints: ['One of the two lays down principles; the other puts them to work for a firm.'],
    working: [['Compare', 'Economics frames general principles; business economics, its applied branch, applies them to the decisions of a particular firm.']],
    explanation: 'Economics frames economic principles; business economics applies them to a firm’s problems, so it is the narrower, applied branch.',
    options: [
      'Business economics has the wider scope, because it adds the study of business to economics.',
      'Business economics is mainly macroeconomic, while economics is mainly microeconomic.',
      'Economics frames economic principles, while business economics applies them to a firm’s decisions.',
      'Business economics is purely positive, while economics is purely normative.',
    ],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought business economics is wider than economics.', why: 'Business economics is an applied branch of economics, so its scope is narrower.', key: true },
      b: { mistake: 'Reversed the micro and macro character.', why: 'Business economics is mainly microeconomic; economics covers both micro and macro.' },
      d: { mistake: 'Reversed the positive and normative character.', why: 'Business economics is mainly normative, and economics is both positive and normative.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one company, many questions'),
  cardsLevel(T, 2, 'Cards: meaning, nature and scope'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: [
      'E01.branch-term',
      'E01.micro-or-macro',
      'E01.positive-or-normative',
      'E01.science-or-art',
      'E01.feature-term',
      'E01.operational-or-environmental',
      'E01.decision-area',
      'E01.tf-positive-normative',
    ],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First practice', 10, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy'], handwrittenIds: hwIds(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Branches and nature', 10, 0.7, {
    templateIds: [
      'E01.economics-and-business-economics',
      'E01.micro-macro-statements',
      'E01.positive-normative-statements',
      'E01.science-and-art-statements',
      'E01.feature-at-work',
      'E01.tf-micro-macro',
    ],
    handwrittenIds: hwIds(6, 11),
  }),
  questionLevel(T, 7, 'medium', 'Scope and decisions', 10, 0.7, {
    templateIds: ['E01.operational-area', 'E01.environment-part', 'E01.decision-making-statements', 'E01.tf-scope'],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder questions', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Economics', definition: 'The study of how people, firms and societies use scarce resources with alternative uses to satisfy many wants.' },
  { term: 'Economic problem', definition: 'The need to choose how to use resources, which arises because resources are scarce and have alternative uses while wants are many.' },
  { term: 'Business economics', definition: 'The use of economic theory and its tools to solve the decision problems of a business firm; also called managerial economics.' },
  { term: 'Microeconomics', definition: 'The study of individual units such as a consumer, a firm, an industry or a market; also called price theory.' },
  { term: 'Macroeconomics', definition: 'The study of the economy as a whole: national income, employment, the price level and growth; also called income theory.' },
  { term: 'Positive economics', definition: 'Statements about what is, was or will be, which can be checked against facts.' },
  { term: 'Normative economics', definition: 'Statements about what ought to be, which rest on value judgements.' },
  { term: 'Pragmatic', definition: 'Practical in approach: using theory only so far as it helps to solve actual problems.' },
  { term: 'Prescriptive', definition: 'Saying what should be done to reach an objective; another word for normative as applied to business economics.' },
  { term: 'Interdisciplinary', definition: 'Drawing on several subjects, such as mathematics, statistics, operations research, accounting and management, along with economics.' },
  { term: 'Operational issues', definition: 'Matters inside the firm and under its control, met with the tools of microeconomics.' },
  { term: 'Environmental issues', definition: 'Conditions in the economy around the firm that it cannot control, studied with macroeconomics.' },
  { term: 'Decision making', definition: 'Choosing the best course of action from the alternatives open to the firm.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U1',
    unitTitle: 'Nature and Scope of Business Economics',
    title: 'Nature and scope of business economics',
    summary:
      'What economics and business economics are and how they differ, microeconomics and macroeconomics, positive and normative economics, the nature of business economics as a science and an art that is pragmatic, normative and interdisciplinary, its scope in operational and environmental issues, and the basic business decisions.',
    order: 1,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
