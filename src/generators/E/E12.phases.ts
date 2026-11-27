/**
 * E12 templates on what a business cycle is (c1), the four phases and their order (c2) and what
 * happens inside them (c3). Wrong options are named confusions: reading the cycle backwards, taking
 * the top for the climb, expecting low interest rates to bring borrowers in a depression.
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import {
  correctText,
  err,
  fixedMcqTemplate,
  mcqMeta,
  statementTemplate,
  termTemplate,
  textMcq,
  tfStatementTemplate,
  withRetries,
  categoryTemplate,
  type Category,
  type FixedMcq,
  type McqBody,
  type Statement,
  type Term,
} from './E12.shared';

// ---------------------------------------------------------------- c1 easy: the terms

export const MEANING_TERMS: Term[] = [
  {
    term: 'Business cycle',
    definition: 'Repeated upward and downward swings in the total economic activity of a country, seen in measures such as national output, employment and income.',
    confused: 'Trend',
  },
  {
    term: 'Trend',
    definition: 'The steady path of growth an economy would follow over the years if there were no ups and downs.',
    confused: 'Business cycle',
  },
  {
    term: 'Turning points',
    definition: 'The peak and the trough: the two places where economic activity changes direction.',
    confused: 'Economic indicators',
  },
  {
    term: 'Economic indicators',
    definition: 'Measurable activities that economists follow to gauge the cycle and judge where the economy is heading.',
    confused: 'Turning points',
  },
];

export const meaningTermTemplate = termTemplate({
  name: 'meaning-term',
  conceptId: 'c1',
  difficulty: 'easy',
  terms: MEANING_TERMS,
  askTerm: 'Which term does this describe?',
  askMeaning: (t) => `What does “${t}” mean when economists study the cycle?`,
  hint: 'Ask whether the words describe the swings themselves, the smooth path under them, the points of reversal, or the measures used to follow them.',
});

// ---------------------------------------------------------------- c1 easy: true or false

export const MEANING_TF: Statement[] = [
  {
    text: 'A business cycle is a swing in the overall activity of an economy, not merely in one industry.',
    truth: true,
    reason: 'The term describes alternate expansion and contraction of aggregate activity, measured by national output, employment and income.',
    mistake: 'Thought a business cycle can be the ups and downs of a single industry.',
    why: 'One industry’s ups and downs are not a business cycle; the swing must show in aggregate activity.',
  },
  {
    text: 'The terms business cycle and trade cycle mean the same thing.',
    truth: true,
    reason: 'Both name the rhythmic rise and fall of aggregate economic activity over time.',
    mistake: 'Thought a trade cycle is only about foreign trade.',
    why: 'Trade here means business in general, so a trade cycle is the same thing as a business cycle.',
  },
  {
    text: 'Business cycles keep recurring, but some last longer than others.',
    truth: true,
    reason: 'They occur again and again, yet not at regular intervals, and some run for several years while others end in two or three.',
    mistake: 'Thought recurring means repeating at equal lengths.',
    why: 'A cycle can recur without being the same length as the one before it.',
  },
  {
    text: 'Periods of good trade, with rising prices and low unemployment, alternate with periods of bad trade, with falling prices and high unemployment.',
    truth: true,
    reason: 'That alternation of good and bad trade is the classic description of a trade cycle.',
    mistake: 'Did not recognise the alternation that makes up a cycle.',
    why: 'Good and bad spells following each other are exactly what the word cycle refers to.',
  },
  {
    text: 'A business cycle means a steady decline in economic activity over many years.',
    truth: false,
    reason: 'A cycle contains both expansion and contraction; a one-way fall would not be a cycle at all.',
    mistake: 'Took the cycle for its downward half alone.',
    why: 'The word cycle needs both the rise and the fall.',
  },
  {
    text: 'Business cycles arrive at exact, equal intervals, as the seasons of the year do.',
    truth: false,
    reason: 'They recur, but not at regular intervals, and they differ in length and intensity.',
    mistake: 'Thought a cycle follows a fixed timetable.',
    why: 'Cycles have no set pattern; that is why they are hard to predict.',
  },
  {
    text: 'A business cycle is the rise and fall of one company’s sales during a year.',
    truth: false,
    reason: 'A business cycle concerns the aggregate activity of the whole economy, not the sales of one firm.',
    mistake: 'Took a firm’s own sales pattern for a business cycle.',
    why: 'One firm’s sales are a microeconomic matter; the cycle is an economy-wide movement.',
  },
  {
    text: 'If an economy has business cycles, it cannot grow over the long run.',
    truth: false,
    reason: 'The swings take place around a trend, and that trend can be one of steady growth.',
    mistake: 'Thought swings rule out long-run growth.',
    why: 'An economy can grow over the years while still moving above and below its trend.',
  },
];

export const tfMeaningTemplate = tfStatementTemplate({
  name: 'tf-meaning',
  conceptId: 'c1',
  difficulty: 'easy',
  leads: [(c) => `${c.who} is writing notes on business cycles in ${c.town}.`, () => 'Consider this statement about business cycles.'],
  statements: MEANING_TF,
  hints: ['A business cycle is economy-wide, has both a rise and a fall, and recurs without a fixed length.'],
});

// ---------------------------------------------------------------- c2 easy: the four phases by name

export const EXPANSION = 'Expansion';
export const PEAK = 'Peak';
export const CONTRACTION = 'Contraction';
export const TROUGH = 'Trough';

/** The four phases in the order the cycle runs through them. */
export const CYCLE = [EXPANSION, PEAK, CONTRACTION, TROUGH] as const;

export const PHASE_TERMS: Term[] = [
  {
    term: EXPANSION,
    definition: 'The stretch of the cycle in which output, employment, sales, profits and bank credit keep on rising.',
    confused: PEAK,
  },
  {
    term: PEAK,
    definition: 'The highest point of the cycle, where inputs are short, prices are climbing fast and demand has stopped growing.',
    confused: EXPANSION,
  },
  {
    term: CONTRACTION,
    definition: 'The stretch of the cycle in which supply outruns demand and investment, output and employment decline.',
    confused: TROUGH,
  },
  {
    term: TROUGH,
    definition: 'The lowest point of the cycle, where activity has touched bottom and revival is about to begin.',
    confused: CONTRACTION,
  },
];

export const phaseTermTemplate = termTemplate({
  name: 'phase-term',
  conceptId: 'c2',
  difficulty: 'easy',
  terms: PHASE_TERMS,
  askTerm: 'Which phase of the business cycle does this describe?',
  askMeaning: (t) => `Which of these describes the phase called “${t}”?`,
  hint: 'Two phases are stretches of time, rising or falling; two are single turning points, the top and the bottom.',
});

// ---------------------------------------------------------------- c2 easy: the order of the phases

const next = (i: number) => CYCLE[(i + 1) % 4] as string;
const previous = (i: number) => CYCLE[(i + 3) % 4] as string;
const opposite = (i: number) => CYCLE[(i + 2) % 4] as string;

/** Asks what follows a phase; the slips are reading backwards, jumping a phase and staying put. */
export const phaseOrderTemplate: Template<McqQuestion> = {
  ...mcqMeta('phase-order', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const i = rng.int(0, 3);
    const phase = CYCLE[i] as string;
    const order = CYCLE.join(', then ');
    return textMcq(rng, {
      prompt: { text: `An economy is in the ${phase.toLowerCase()} phase of a typical business cycle. Which phase comes next?` },
      conventions: [],
      hints: ['Picture the wave: climb, top, fall, bottom, and then the climb again.'],
      working: [{ title: 'The order', text: `${order}, and then the cycle starts again. So ${next(i).toLowerCase()} follows ${phase.toLowerCase()}.` }],
      explanation: `${next(i)} follows ${phase.toLowerCase()}. The phases always run ${order}.`,
      correct: next(i),
      errors: [
        err(previous(i), 'Read the cycle backwards.', `${previous(i)} comes before ${phase.toLowerCase()}, not after it.`, true),
        err(opposite(i), 'Jumped over a phase.', `${opposite(i)} comes two steps after ${phase.toLowerCase()}; ${next(i).toLowerCase()} lies between them.`),
        err(phase, 'Thought the economy starts the same phase over.', `The economy moves on from ${phase.toLowerCase()}; it is not followed by itself.`),
      ],
    });
  }),
  verify(q) {
    const m = /in the (\w+) phase/.exec(q.prompt.text)?.[1];
    const i = CYCLE.findIndex((p) => p.toLowerCase() === m);
    return i >= 0 && correctText(q) === next(i) && q.options.every((o) => (CYCLE as readonly string[]).includes(o.text));
  },
};

// ---------------------------------------------------------------- c2 medium: which phase is this?

export const PHASES: Category[] = [
  {
    name: EXPANSION,
    meaning: 'Output, employment, spending, profits, share prices and bank credit are all rising.',
    confused: PEAK,
    scenes: [
      'Across the country factories are adding shifts, sales and profits are climbing, share prices are rising and banks are lending more each quarter.',
      'Firms keep adding plant and machinery, households buy more goods of every kind, and employment and incomes rise quarter after quarter.',
    ],
  },
  {
    name: PEAK,
    meaning: 'Activity is at its highest: inputs are short, prices are rising fast and actual demand has stopped growing.',
    confused: EXPANSION,
    scenes: [
      'Factories cannot find enough raw material or skilled labour, prices are rising fast, people on fixed salaries are under strain, and households are rethinking plans to buy flats and cars. Actual demand has stopped growing.',
      'After years of growth, activity stands at its highest level. Inputs are scarce and dear, demand no longer rises, and the economy is about to change direction.',
    ],
  },
  {
    name: CONTRACTION,
    meaning: 'Supply runs ahead of demand, and investment, output, employment, credit and share prices are falling.',
    confused: TROUGH,
    scenes: [
      'Demand has begun to fall, but factories went on producing as before and unsold stock is piling up. Firms are cancelling orders for machines and materials, and the trouble is spreading from one sector to another.',
      'Wages and interest incomes are slipping, firms are cutting prices to clear stock, and buyers are holding back in the hope of still lower prices. Jobs are being lost, and bank credit is shrinking.',
    ],
  },
  {
    name: TROUGH,
    meaning: 'Activity has touched bottom after a severe fall, and it is about to begin reviving.',
    confused: CONTRACTION,
    scenes: [
      'After a long and severe slump, production and employment stand at their lowest. Many factories are shut and many firms have gone under, but activity has stopped falling and the first signs of optimism are appearing.',
      'Economic activity has reached the bottom. Prices are at their lowest and unemployment is at its worst, and business people are just beginning to think that things cannot get any worse.',
    ],
  },
];

export const phaseSceneTemplate = categoryTemplate({
  name: 'phase-scene',
  conceptId: 'c2',
  difficulty: 'medium',
  categories: PHASES,
  ask: 'Which phase of the business cycle does this describe?',
  hint: 'Is activity rising, at its top, falling, or at its bottom? A phase at the top or bottom is one where the movement has stopped.',
});

// ---------------------------------------------------------------- c3 medium: inside the phases

export const PHASE_STATEMENTS: Statement[] = [
  {
    text: 'Near the height of an expansion, what unemployment remains is mainly frictional or structural.',
    truth: true,
    reason: 'Involuntary unemployment has almost gone by then, leaving people between jobs or displaced by structural change.',
    mistake: 'Did not know that expansion ends close to full employment.',
    why: 'Expansion carries on until resources are fully used, so little involuntary unemployment is left.',
  },
  {
    text: 'Late in an expansion, inputs run short of demand and their prices go up.',
    truth: true,
    reason: 'As the economy nears its limit, demand for inputs outruns what is available, and input prices rise.',
    mistake: 'Did not see why costs rise near the peak.',
    why: 'Inputs become scarce as the economy nears its maximum output.',
  },
  {
    text: 'A depression is a severe form of recession.',
    truth: true,
    reason: 'When recession deepens into extremely sluggish activity and negative growth, the economy is in depression.',
    mistake: 'Thought a depression is milder than a recession.',
    why: 'Recession gets worse until it becomes depression, not the other way round.',
  },
  {
    text: 'A fall in the rate of interest is a typical feature of a depression.',
    truth: true,
    reason: 'Interest rates fall in a depression, yet the demand for credit stays low because investors have lost confidence.',
    mistake: 'Thought interest rates rise in a depression.',
    why: 'The rate falls in a depression, while the demand for credit declines.',
  },
  {
    text: 'In a depression, capital goods and consumer durable industries suffer from excess capacity.',
    truth: true,
    reason: 'Demand for machines and durables collapses, so these industries have far more capacity than they can use.',
    mistake: 'Did not connect the fall in demand with idle capacity.',
    why: 'With demand so low, existing plant in these industries stands partly idle.',
  },
  {
    text: 'During a recession, input prices rise because firms are buying more inputs.',
    truth: false,
    reason: 'Firms cut their orders in a recession, so the lower demand for inputs pulls input prices down.',
    mistake: 'Carried a feature of late expansion into recession.',
    why: 'Rising input demand belongs to the later stages of expansion.',
  },
  {
    text: 'In a depression, low interest rates lead firms to borrow heavily.',
    truth: false,
    reason: 'The demand for credit declines in a depression despite low interest rates, because investors’ confidence has fallen.',
    mistake: 'Assumed low interest rates always bring borrowers.',
    why: 'A firm that expects no sales will not borrow, however cheap the loan.',
  },
  {
    text: 'Share prices and bank credit usually rise during a contraction.',
    truth: false,
    reason: 'In a contraction, bank credit shrinks because borrowing falls, and share prices fall as investor confidence weakens.',
    mistake: 'Took a mark of expansion for a mark of contraction.',
    why: 'Rising share prices and credit belong to an expansion.',
  },
  {
    text: 'Revival from a depression usually starts with workers winning higher wages.',
    truth: false,
    reason: 'Reversal is first felt in the labour market the other way: widespread unemployment makes workers accept lower wages, so producers expect lower costs.',
    mistake: 'Got the direction of wages at the start of recovery wrong.',
    why: 'Lower wages, not higher ones, give producers the reason to begin again.',
  },
  {
    text: 'Output and employment are at their highest at the trough.',
    truth: false,
    reason: 'The trough is the lowest point of the cycle, where production and employment are at their minimum.',
    mistake: 'Swapped trough and peak.',
    why: 'The highest point is the peak.',
  },
];

export const phaseStatementTemplate = statementTemplate({
  name: 'phase-statements',
  conceptId: 'c3',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is revising what happens inside each phase of the cycle.`,
    (c) => `A class in ${c.town} is discussing how an economy behaves as it moves through the cycle.`,
    () => 'Read these statements about the phases of a business cycle.',
  ],
  statements: PHASE_STATEMENTS,
  hints: ['Follow the chain in each phase: demand, then output and prices, then jobs and incomes, then credit and confidence.'],
  keyTexts: ['In a depression, low interest rates lead firms to borrow heavily.', 'During a recession, input prices rise because firms are buying more inputs.'],
});

// ---------------------------------------------------------------- c3 complex: why the phases turn

export const PHASE_CASES: FixedMcq[] = [
  {
    prompt: 'During a depression the banks in Rewa cut their lending rates, yet hardly any firm applies for a loan. What best explains this?',
    correct: 'Investors’ confidence has fallen, so the demand for credit stays low in spite of low interest rates.',
    wrong: [
      err('Firms are working at full capacity, so they have no room for more plant.', 'Thought firms are short of capacity in a depression.', 'In a depression, industries suffer from excess capacity, not a shortage of it.', true),
      err('Lending rates are still rising, which keeps borrowers away.', 'Thought interest rates rise in a depression.', 'The question says rates have been cut, and a fall in interest rates is typical of a depression.'),
      err('Profits are so high that firms do not need to borrow.', 'Thought firms have plenty of their own funds in a depression.', 'Profits are low in a depression; the firms stay away because they expect poor sales.'),
    ],
    working: 'A loan pays only if the goods it helps to make can be sold. When firms expect poor sales, cheap credit does not tempt them.',
    explanation: 'Low rates do not bring borrowers when confidence has collapsed, which is why demand for credit falls in a depression.',
  },
  {
    prompt: 'Demand for ceiling fans has started to fall, but the fan makers keep their output and investment unchanged for several months. Why does this happen at the start of a contraction?',
    correct: 'Producers do not recognise the change at once and go on expecting high demand, so supply runs ahead of demand.',
    wrong: [
      err('Producers wish to build up stock because they expect prices to rise.', 'Thought producers see the fall and are stocking up for a rise.', 'They are not reacting to a coming rise; they have simply not yet noticed that demand has turned.', true),
      err('Falling demand always raises output in the short run.', 'Reversed the link between demand and output.', 'Lower demand gives a reason to produce less, not more.'),
      err('The government requires firms to keep output unchanged during a contraction.', 'Brought in a rule that does not exist.', 'Output continues because of the producers’ own expectations, not because of a legal requirement.'),
    ],
    working: 'At the turn, firms are still acting on the demand they saw in the boom. The mismatch between supply and demand opens up before they respond.',
    explanation: 'Producers notice the change late, so supply far exceeds demand before they hold back investment and cancel orders.',
  },
  {
    prompt: 'At the bottom of a slump, a large number of jobless workers in Bokaro begin to accept wages below the going rate. How does this help the economy to revive?',
    correct: 'Producers expect lower costs and a better business climate, so they begin to invest and to build stocks again.',
    wrong: [
      err('Lower wages at once raise workers’ spending, and that is what starts the recovery.', 'Thought a wage cut raises spending directly.', 'Lower wages do not raise workers’ spending; the recovery starts with the producers’ lower expected costs and renewed investment.', true),
      err('Lower wages push interest rates up, which draws in savers.', 'Linked wages to a rise in interest rates.', 'The channel runs through producers’ costs and confidence, not through higher interest rates.'),
      err('It does not help; revival can begin only when wages rise above the going rate.', 'Thought revival needs wages to rise first.', 'Reversal is first felt in the labour market, through wages lower than the prevailing rates.'),
    ],
    working: 'Lower wages mean lower expected costs, confidence returns, firms invest, banks lend, jobs and incomes rise, and demand picks up.',
    explanation: 'The trough ends when lower costs revive business confidence; rising investment then carries the economy into expansion.',
  },
  {
    prompt: 'In a recession, buyers in Jalna expect prices to fall further and put off buying a refrigerator. What is the effect on the recession?',
    correct: 'Spending falls further, so the gap between supply and demand widens and the recession deepens.',
    wrong: [
      err('The recession ends soon, because postponed purchases are the same as new orders.', 'Treated a postponed purchase as a sale.', 'A purchase put off does not reach firms now, so current demand goes down.', true),
      err('Nothing changes, because consumer spending is not part of aggregate demand.', 'Left consumer spending out of aggregate demand.', 'Consumer spending is a large part of aggregate demand.'),
      err('Prices rise, because fewer goods are being bought.', 'Reversed the effect of lower demand on prices.', 'With reduced spending, aggregate demand falls, which generally brings prices down.'),
    ],
    working: 'Lower spending means lower aggregate demand, and prices and incomes fall further, so the process feeds on itself.',
    explanation: 'Expecting lower prices, consumers wait; that wait itself lowers demand and speeds up the recession.',
  },
  {
    prompt: 'Why can an expansion not continue for ever?',
    correct: 'Because as full use of resources nears, inputs run short, prices rise, buyers review their spending and actual demand stagnates.',
    wrong: [
      err('Because the government must by law end every expansion after a fixed period.', 'Thought a rule or timetable ends the expansion.', 'Nothing fixes the length of an expansion; it ends for economic reasons.', true),
      err('Because prices fall so fast during an expansion that firms lose interest in production.', 'Thought prices fall in an expansion.', 'Prices and costs rise in an expansion, faster still towards the peak.'),
      err('Because unemployment becomes very high near the end of an expansion.', 'Thought unemployment peaks at the end of an expansion.', 'Involuntary unemployment is almost zero by then.'),
    ],
    working: 'Scarce inputs raise costs, higher prices raise the cost of living, people on fixed incomes cut back, and growth in demand stops.',
    explanation: 'An expansion stops at the limit of available resources: rising costs and prices lead buyers to hold back, and demand stops growing.',
  },
];

export const phaseCaseTemplate = fixedMcqTemplate({
  name: 'phase-reasoning',
  conceptId: 'c3',
  difficulty: 'complex',
  items: PHASE_CASES,
  hint: 'Trace the chain: what changes first, who reacts to it, and what that reaction does to demand.',
});
