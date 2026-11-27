/**
 * E12 Business cycles: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). The lesson follows one fan maker through a whole cycle, then the indicators, the causes
 * and three well-known episodes. The topic is word-based: every question is a one-mark MCQ, and the
 * only years printed are those of the historical episodes.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E12';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'What a business cycle is',
    oneLiner: 'Repeated rises and falls in the total activity of an economy, seen in output, employment and income; they recur, but not at regular intervals.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c2',
    title: 'The four phases',
    oneLiner: 'Expansion, peak, contraction and trough, always in that order; the peak and the trough are the turning points.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Inside the phases',
    oneLiner: 'Demand, prices, jobs, credit and confidence move together; recession can deepen into depression, and recovery begins when confidence returns.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Economic indicators',
    oneLiner: 'Leading indicators change before real output, coincident indicators with it, and lagging indicators after it.',
    links: ['c2', 'c9'],
  },
  {
    id: 'c5',
    title: 'Features of business cycles',
    oneLiner: 'Cycles are recurrent but irregular, pervasive, contagious, complex to predict and uneven across sectors, and they harm society’s well-being.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c6',
    title: 'Internal causes',
    oneLiner: 'Effective demand, investment, government spending, macroeconomic policies, money supply and business psychology, each with its explanation.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'External causes',
    oneLiner: 'War, post-war reconstruction, technology shocks, natural factors and population growth, which work through production, income and demand.',
    links: ['c6'],
  },
  {
    id: 'c8',
    title: 'Cycles in history',
    oneLiner: 'The Great Depression, the IT bubble and the global crisis of 2008-09 show how booms and slumps build and spread.',
    links: ['c5', 'c6'],
  },
  {
    id: 'c9',
    title: 'Cycles and business decisions',
    oneLiner: 'The phase of the cycle shapes demand and profit, so expansion, downsizing, launches and forward planning all depend on it.',
    links: ['c3', 'c4'],
  },
];

// ---------------------------------------------------------------- the phase diagram

/** A wave rising and falling about a sloping trend line, with the four phases named. */
function cycleDiagram(): string {
  const label = (x: number, y: number, text: string, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
  const parts = [
    '<line x1="20" y1="10" x2="20" y2="200" stroke="currentColor" stroke-width="1.5"/>',
    '<line x1="20" y1="200" x2="330" y2="200" stroke="currentColor" stroke-width="1.5"/>',
    '<line x1="20" y1="160" x2="325" y2="90" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/>',
    '<path d="M25 178 C60 178 80 62 115 62 C150 62 170 168 205 168 C240 168 265 42 300 42" fill="none" stroke="currentColor" stroke-width="2.5"/>',
    label(115, 52, 'Peak'),
    label(205, 188, 'Trough'),
    label(24, 68, 'Expansion', 'start'),
    label(170, 92, 'Contraction', 'start'),
    label(330, 114, 'Trend', 'end'),
    label(330, 216, 'Time', 'end'),
    label(26, 20, 'Activity', 'start'),
  ];
  return ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 222">', '<g fill="currentColor" font-size="13">', ...parts, '</g>', '</svg>'].join('');
}

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E12:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Fan sales have fallen for six months, unsold stock is piling up, and orders for motors are being cancelled across the industry. Sales are still falling. Which phase is the economy in?' },
    conventions: [],
    hints: ['Is activity still moving, or has it stopped at a top or a bottom?'],
    working: [{ title: 'Read the scene', text: 'Activity is falling and has not reached its lowest point, so this is contraction.' }],
    explanation: 'Falling sales, cancelled orders and supply running ahead of demand describe contraction. The trough comes later, when the fall has stopped.',
    options: [
      { id: 'a', text: 'Expansion' },
      { id: 'b', text: 'Peak' },
      { id: 'c', text: 'Contraction' },
      { id: 'd', text: 'Trough' },
    ],
    answer: 'c',
    errors: [
      { value: 'd', mistake: 'Took a fall that is still going on for the lowest point.', why: 'The trough is reached only when the fall has stopped.', key: true },
      { value: 'a', mistake: 'Read the movement the wrong way round.', why: 'In an expansion, sales and orders rise.' },
      { value: 'b', mistake: 'Took the fall for the top of the cycle.', why: 'At the peak, activity is at its highest and demand has just stopped growing.' },
    ],
  },
  {
    id: 'lesson:E12:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Nothing has changed in costs or policy, yet business owners across the country grow gloomy about the future and put off new projects. Output and jobs then begin to fall. Which explanation fits this best?' },
    conventions: [],
    hints: ['What changed first: money, technology or mood?'],
    working: [{ title: 'Find the first change', text: 'Only the outlook of business owners changed; the cut in projects followed from it.' }],
    explanation: 'Business activity rests on what people expect, so a wave of pessimism can bring a downturn by itself. This is the psychological explanation.',
    options: [
      { id: 'a', text: 'Waves of optimism and pessimism among business people' },
      { id: 'b', text: 'An unplanned fall in the supply of money' },
      { id: 'c', text: 'Innovations that enter the system' },
      { id: 'd', text: 'A failure of the monsoon' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Looked for a monetary cause.', why: 'The story mentions no change in money or credit.', key: true },
      { value: 'c', mistake: 'Looked for a new product or method.', why: 'No innovation appears in the story.' },
      { value: 'd', mistake: 'Looked for a natural cause.', why: 'The story mentions no change in the weather or in crops.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One fan maker, one long wave**',
      'Nandini makes ceiling fans in Hisar. For four years, orders rise, new workers join and the bank is happy to lend. Then the rise stops, orders fall, workers are let go, and for a time it seems the slide will never end. At last, buyers return and the climb begins again.',
      '',
      'Nandini’s story is not about one firm. Firms across the country are moving the same way at the same time. Such repeated rises and falls in the total activity of an economy are called **business cycles** or **trade cycles**. They show up in measures of aggregate activity such as national output, employment and income.',
      '',
      'Cycles recur, but they are not regular: they do not come at equal intervals and they differ in length. Some last for several years, and others end in two or three.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: cycleDiagram(),
    alt: 'A wave drawn over a straight dashed trend line that slopes gently upward, with time along the bottom and economic activity up the side. The wave rises through expansion to a peak, falls through contraction to a trough, and rises again. The trend line is the steady growth the economy would show with no cycles.',
  },
  {
    type: 'table',
    table: {
      caption: 'The four phases, in order',
      head: ['Phase', 'Also called', 'What you would see'],
      rows: [
        ['Expansion', 'Upswing, boom', 'Output, jobs, spending, sales, profits, share prices and bank credit rise. Near its height, involuntary unemployment almost disappears, and what remains is frictional or structural.'],
        ['Peak', 'Prosperity, the top of the boom', 'Inputs are short and dear, prices rise fast, people on fixed incomes feel the strain, and actual demand stops growing.'],
        ['Contraction', 'Downswing, recession', 'Supply outruns demand. Orders are cancelled, the trouble spreads across sectors, investment, jobs, credit and share prices fall, and wages fall too. Buyers wait for lower prices.'],
        ['Trough', 'Depression at its deepest', 'Activity touches bottom. Depression is the severe form of recession: growth is negative, firms close, and unemployment mounts. Interest rates fall, yet few wish to borrow.'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why each phase feeds itself, and then turns**',
      'On the way down, lower sales mean fewer jobs, fewer jobs mean lower incomes, and lower incomes mean lower sales. Firms that expect poor sales will not borrow even at low interest rates, because a cheap loan is no use without buyers.',
      'The turn comes from within. Widespread unemployment makes workers accept lower wages, producers expect lower costs, confidence returns, and they begin to invest and to build stocks. Banks lend again, jobs and incomes rise, and spending follows. That is **recovery**. The same chain then runs upward until inputs grow scarce.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'Economic indicators: changes in activities used to measure the cycle and judge where it is heading',
      head: ['Kind', 'Timing against real output', 'Use', 'Examples'],
      rows: [
        ['Leading', 'Changes before it', 'Signals a coming upturn or downturn; often used, but not always accurate', 'New orders for consumer goods, new orders for plant and equipment, building permits for private houses, consumer confidence, money growth, share prices'],
        ['Coincident (concurrent)', 'Changes at the same time', 'Describes the current state of the cycle', 'GDP, industrial production, personal income, retail sales, inflation'],
        ['Lagging', 'Changes after it', 'Confirms a trend that has already occurred', 'Unemployment, labour cost per unit of output, commercial lending, corporate profits, the consumer price index'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why no two cycles look alike**',
      'All cycles have distinct phases, and all recur. But they differ in length and depth, and their causes are not uniform, so accurate prediction is difficult. A few names appear under more than one kind of indicator: share prices (leading and coincident), interest rates and profits (leading and lagging), and prices (leading, with inflation coincident and the consumer price index lagging). Learn the examples with the kind they are listed under.',
      'Economists read the three kinds together. Leading series give the warning, and coincident and lagging series test it. So if a question asks which indicators serve to predict a turning point and offers all of them, it takes all of them.',
      'Cycles generally start in free market economies, where private firms control the major assets. They are **pervasive**, because trouble in one sector passes to the others, and **contagious**, because trade carries them across borders. Their effects fall on nearly all variables at once, including output, employment, investment, consumption, interest, trade and prices. They are uneven, though: capital goods and durable consumer goods suffer the most, and industry is more exposed than agriculture. And they do real harm to society’s well-being.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Causes of business cycles',
      head: ['Internal (endogenous)', 'How it works', 'External (exogenous)', 'How it works'],
      rows: [
        ['Effective demand (Keynes)', 'Higher aggregate demand brings more output and jobs; beyond supply it brings inflation. Net exports are part of it.', 'War', 'Resources go to arms, other output falls, and income and jobs follow.'],
        ['Investment', 'The most volatile part of aggregate demand; moves with expected profit, inventions and interest rates. A rise shifts aggregate demand to the right, and a fall shifts it to the left.', 'Post-war reconstruction', 'Rebuilding pushes up effective demand.'],
        ['Government spending', 'Changes in it move aggregate activity, especially during and after wars.', 'Technology shocks', 'New products need heavy investment, which raises jobs and income.'],
        ['Macroeconomic policies', 'Tax cuts and softer interest rates lift demand; anti-inflation measures press it down.', 'Natural factors', 'Weather changes farm output, farm incomes and the demand for industrial goods.'],
        ['Money supply (Hawtrey)', 'The cycle is purely monetary: unplanned changes in money move demand and activity.', 'Population growth', 'Growing faster than the economy, it lowers saving, investment and demand.'],
        ['Psychology (Pigou)', 'Waves of optimism and pessimism guide investment.', '—', '—'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Worked example: three episodes, one shape',
    steps: [
      { title: 'The Great Depression', md: 'It began in the USA and became worldwide, and production, employment and income fell. Keynes blamed low aggregate expenditure, monetarists blamed the banking crisis and low money supply, and others blamed deflation, over-indebtedness, lower profits and pessimism. More money, gold inflows and higher government spending helped recovery from 1933.' },
      { title: 'The IT bubble', md: 'In the late 1990s, low interest rates and over-optimism poured money into new internet companies, whose share prices soared on a ‘growth over profits’ outlook. Many ran out of capital, nearly half were closed or taken over, stock markets crashed and a downturn followed around 2000.' },
      { title: 'The global crisis of 2008-09', md: 'Rates were cut after the IT bust, credit became cheap, and banks lent even to sub-prime borrowers. House buying soared, too many houses were built, and prices began to fall from 2006. Borrowers defaulted, banks made huge losses, and the damage spread to the US and world economies.' },
      { title: 'The common shape', md: 'Something lifts spending or confidence, excess builds up, a fall in spending or prices breaks it, and the shock spreads through credit, jobs and trade. The causes differ, and the chain is the same.' },
      { title: 'Two more explanations', md: 'Schumpeter explained cycles by innovations entering the system from time to time. The cobweb theory of Nicholas Kaldor says that present prices strongly influence later production, so today’s price swings become later swings in output and employment. Other sources of disruption include changes in tax and trade laws, the movement of capital and production abroad, and shifts in consumer tastes.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a firm has to know where the economy stands**',
      'The cycle affects the demand for a firm’s products and so its profits. A boom opens up opportunities, and a recession closes them. So the stage of the cycle bears on expanding or downsizing, on how much labour to use, on entering a market and on launching a product. Surviving a slump calls for planning on product, price and promotion.',
      'Firms are not all alike. **Cyclical** businesses depend closely on the rate of growth: fashion retailers, electrical goods, house-builders, restaurants, advertising, overseas tours, construction and infrastructure. Others can even gain from a downturn, because buyers see them as good value or a cheaper choice. Forecasts are not perfectly reliable, and neither are hunches, but careful use of them helps a firm to get ready for a change in direction.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E12.card-${String(n).padStart(2, '0')}`,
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
    'Business cycle (trade cycle)',
    'Repeated rises and falls in the total economic activity of a country over time, seen in measures of aggregate activity such as national output, employment and income.',
    'For some years output and jobs rise across the country, and then for some years they fall.',
    'Calling the ups and downs of one firm or one industry a business cycle.',
  ),
  card(
    2,
    'c1',
    'Recurrent, but not regular',
    'Business cycles occur again and again, but not at equal intervals, and they are not of the same length. Some last for several years, and others end in two or three.',
    'One boom may run for six years and the next for only three.',
    'Thinking that recurring means repeating on a fixed timetable.',
  ),
  card(
    3,
    'c2',
    'The four phases, in order',
    'Expansion, then peak, then contraction, then trough, after which a new cycle starts. The trend line under the wave is the steady growth an economy would show with no cycles.',
    'Rising orders, then a top, then falling orders, then a bottom, then rising orders again.',
    'Reading the order backwards, or putting the trough straight after the peak.',
  ),
  card(
    4,
    'c2',
    'Peak and trough: the turning points',
    'The peak is the highest point of the cycle and the trough the lowest. Economic activity changes direction at these two points.',
    'Growth stops at a high level, and activity then starts to fall: that is the peak.',
    'Taking a fall that is still going on for the trough; the trough is reached only when the fall stops.',
  ),
  card(
    5,
    'c3',
    'Expansion and the peak',
    'In expansion, output, jobs, spending, profits, share prices and bank credit rise until resources are fully used. Near the peak, inputs run short, prices rise fast, and actual demand stops growing.',
    'Factories run extra shifts, and then cannot find enough steel or skilled workers.',
    'Thinking that unemployment is high near the peak; what remains is frictional or structural.',
  ),
  card(
    6,
    'c3',
    'Contraction (recession)',
    'Producers notice the fall in demand late, so supply runs ahead of it. Orders are cancelled, input prices and incomes fall, buyers wait for lower prices, and investment, jobs, credit and share prices decline.',
    'A fan maker goes on producing for months after demand turns, and unsold stock piles up.',
    'Thinking input prices rise in a recession; that happens late in an expansion.',
  ),
  card(
    7,
    'c3',
    'Depression and the fall in interest rates',
    'Depression is the severe form of recession. Growth is negative, firms close, capital goods and durable goods industries have excess capacity, and interest rates fall, yet demand for credit falls because confidence has gone.',
    'Banks cut their lending rates, and hardly any firm applies for a loan.',
    'Thinking low interest rates must bring borrowers in a depression.',
  ),
  card(
    8,
    'c3',
    'Recovery',
    'Widespread unemployment makes workers accept lower wages, producers expect lower costs, confidence returns and investment starts. Banks lend, jobs and incomes rise, and spending follows, carrying the economy into expansion.',
    'Workers in a slump accept lower pay, so a closed unit reopens and orders new parts.',
    'Thinking recovery starts with higher wages; it begins with lower ones.',
  ),
  card(
    9,
    'c4',
    'Leading indicator',
    'A variable that changes before real output does, so it is used to signal a coming upturn or downturn. Examples: new orders for consumer goods and for plant and equipment, building permits for private houses, consumer confidence, and money growth.',
    'Orders for machines fall in March, and output turns down in June.',
    'Thinking a leading indicator is always right; a signal may never be followed by a turn.',
  ),
  card(
    10,
    'c4',
    'Lagging indicator',
    'A variable that changes after real output does, so it confirms a trend that has already occurred. Examples: unemployment, labour cost per unit of output, and commercial lending activity.',
    'Output turns down in March, and unemployment starts to rise in July.',
    'Using unemployment as an early warning; it moves late.',
  ),
  card(
    11,
    'c4',
    'Coincident (concurrent) indicator',
    'A variable that changes at about the same time as the cycle, so it describes the current state of the economy. Examples: GDP, industrial production, personal income and retail sales.',
    'Retail sales and industrial production turn down in the same month as real output.',
    'Thinking only forecasts count as indicators; coincident series describe the present.',
  ),
  card(
    12,
    'c5',
    'Features of business cycles',
    'They recur without the same regularity, have distinct phases of no definite length, generally start in free market economies, spread across sectors and countries, are complex and hard to predict, and harm society’s well-being.',
    'A depression that began in one large economy reached nearly every country through trade.',
    'Thinking all cycles have the same length and the same cause.',
  ),
  card(
    13,
    'c5',
    'Uneven effects of cycles',
    'All sectors feel a business cycle, but not equally. Capital goods and durable consumer goods are disproportionately hit, and industry is more prone to the adverse effects than agriculture.',
    'In a slump, sales of machines and cars fall much further than sales of food.',
    'Thinking a cycle hits all sectors alike, or that agriculture is the most exposed.',
  ),
  card(
    14,
    'c6',
    'Internal causes of business cycles',
    'Endogenous causes arise within the economy: fluctuations in effective demand, fluctuations in investment, variations in government spending, macroeconomic policies, money supply and psychological factors.',
    'A central bank raises interest rates sharply to curb inflation, and demand slows.',
    'Calling policy or government spending external because the government controls them.',
  ),
  card(
    15,
    'c6',
    'Who explained cycles how',
    'Keynes: aggregate effective demand. Hawtrey: a purely monetary phenomenon. Pigou: waves of optimism and pessimism. Schumpeter: innovations. Nicholas Kaldor: the cobweb theory, in which present prices shape later production.',
    'High onion prices this season lead to heavy planting and a glut next season: the cobweb idea.',
    'Mixing up Hawtrey (money) with Keynes (demand), or Pigou (mood) with Schumpeter (innovation).',
  ),
  card(
    16,
    'c7',
    'External causes of business cycles',
    'Exogenous causes come from outside the working of the economy: war, post-war reconstruction, technology shocks, natural factors and population growth.',
    'A failed monsoon cuts farm incomes in an agrarian economy, and factories sell less.',
    'Thinking war can only raise activity; diverting resources to arms cuts other output.',
  ),
  card(
    17,
    'c8',
    'Three well-known episodes',
    'The Great Depression of the 1930s began in the USA and spread worldwide. The IT bubble collapsed around 2000 after over-optimism about internet companies. The crisis of 2008-09 grew from sub-prime lending and a US housing bubble.',
    'Cheap credit fed a housing boom; when house prices fell, borrowers defaulted and banks made huge losses.',
    'Giving the depression one agreed cause; Keynes, the monetarists and others explain it differently.',
  ),
  card(
    18,
    'c9',
    'Cyclical businesses',
    'Firms whose fortunes are closely linked to the rate of economic growth: fashion retailers, electrical goods, house-builders, restaurants, advertising, overseas tours, construction and infrastructure. Demand is strong in a boom and falls sharply in a slump.',
    'A tour operator’s bookings fall quickly in a slump, while a budget store may gain customers.',
    'Thinking every firm suffers in a slump; some gain by offering good value.',
  ),
  card(
    19,
    'c9',
    'Why the cycle matters to a firm',
    'The cycle affects demand and profits, so its phase bears on expansion or downsizing, the use of labour, market entry, product launches and forward planning. Forecasts are not perfectly reliable, but careful use helps a firm to prepare.',
    'A company delays a costly new appliance because its indicators point to a recession.',
    'Ignoring forecasts because they are imperfect, or treating them as certain.',
  ),
  card(
    20,
    'c4',
    'Reading the three kinds of indicator together',
    'Economists use leading, coincident and lagging indicators together to judge a turning point of the business cycle: leading indicators warn, coincident indicators describe the present, and lagging indicators confirm.',
    'Machine orders fall first, retail sales then turn, and unemployment rises last, so the turn is confirmed.',
    'Thinking only leading indicators matter; a warning still has to be tested against the other two kinds.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

const IDS: readonly OptionId[] = ['a', 'b', 'c', 'd'];

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  text: string;
  hints: string[];
  working: [string, string][];
  explanation: string;
  options: [string, string, string, string];
  answer: OptionId;
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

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
    text: 'Which set of measures would an economist look at to trace a business cycle?',
    hints: ['A business cycle is a movement of the whole economy.'],
    working: [['Reason', 'The cycle shows in aggregate activity, so the measures must cover the whole economy.']],
    explanation: 'National output, employment and income measure aggregate activity, which is what a business cycle moves.',
    options: ['One company’s sales, costs and profit', 'National output, employment and income', 'The price of one crop in one season', 'The population of a country'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took one firm’s figures for the whole economy.', why: 'A business cycle is an economy-wide movement.', key: true },
      c: { mistake: 'Took one price for aggregate activity.', why: 'One crop’s price says little about activity in the whole economy.' },
      d: { mistake: 'Took population for a measure of activity.', why: 'Population counts people; it does not measure output, jobs or income.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'At which two points of the business cycle does economic activity change direction?',
    hints: ['A wave changes direction only at its top and its bottom.'],
    working: [['Reason', 'Activity stops rising at the peak and stops falling at the trough.']],
    explanation: 'The peak and the trough are the turning points of the cycle.',
    options: ['Expansion and contraction', 'Expansion and peak', 'Contraction and trough', 'Peak and trough'],
    answer: 'd',
    errors: {
      a: { mistake: 'Named the rising and falling stretches.', why: 'Expansion and contraction are stretches in which the direction stays the same.', key: true },
      b: { mistake: 'Paired a stretch with a point.', why: 'Expansion is a stretch of rising activity, not a change of direction.' },
      c: { mistake: 'Paired a stretch with a point.', why: 'Contraction is a stretch of falling activity, not a change of direction.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'What is the main use of a lagging indicator?',
    hints: ['It moves after real output.'],
    working: [['Reason', 'A series that moves after the event cannot warn of it, but it can confirm it.']],
    explanation: 'Lagging indicators confirm a trend that has already occurred.',
    options: ['To confirm a trend that has already occurred', 'To warn of a downturn months ahead', 'To show how the economy stands this very month', 'To fix the date of the next peak'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the use of a leading indicator.', why: 'Early warning comes from series that change before real output.', key: true },
      c: { mistake: 'Gave the use of a coincident indicator.', why: 'Series that move with the cycle describe its current state.' },
      d: { mistake: 'Thought an indicator can date a turning point.', why: 'Turning points are very hard to predict, and no series can fix their date.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'Which industries are disproportionately hit by business cycles?',
    hints: ['Think of the purchases that people and firms can put off.'],
    working: [['Reason', 'Machines and durable goods can be bought later, so their sales swing the most.']],
    explanation: 'Capital goods and durable consumer goods industries are disproportionately affected.',
    options: ['Basic foodgrains and daily necessities', 'Handicrafts and small repair services', 'Capital goods and durable consumer goods', 'Agriculture and allied activities'],
    answer: 'c',
    errors: {
      d: { mistake: 'Thought agriculture is the most exposed sector.', why: 'Compared with agriculture, industry is more prone to the adverse effects of cycles.', key: true },
      a: { mistake: 'Picked necessities.', why: 'People keep buying necessities, even in a slump.' },
      b: { mistake: 'Picked small services.', why: 'The sectors singled out are capital goods and durable consumer goods.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Which of these would you NOT expect to see during an expansion?',
    hints: ['Almost everything rises in an expansion.'],
    working: [['Test', 'Output, investment and consumer spending rise; bank credit does not shrink.']],
    explanation: 'Bank credit rises in an expansion; it shrinks in a contraction.',
    options: ['Rising business confidence', 'Shrinking bank credit', 'Good amounts of net investment', 'Rising demand for all types of goods'],
    answer: 'b',
    errors: {
      a: { mistake: 'Thought confidence falls during an expansion.', why: 'High business confidence is a mark of expansion.', key: true },
      c: { mistake: 'Thought investment falls during an expansion.', why: 'Good amounts of net investment occur in an expansion.' },
      d: { mistake: 'Thought demand falls during an expansion.', why: 'Demand for all types of goods and services rises in an expansion.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'In the explanation of cycles, what does effective demand refer to?',
    hints: ['Wanting a thing is not enough to count.'],
    working: [['Meaning', 'Demand is effective when buyers are willing to buy and able to pay.']],
    explanation: 'Effective demand is the willingness and ability of consumers to purchase goods at different prices.',
    options: ['Only the desire of consumers for goods', 'The total output that firms can produce', 'The amount of money printed by the central bank', 'The willingness and ability of consumers to purchase goods at different prices'],
    answer: 'd',
    errors: {
      a: { mistake: 'Left out the ability to pay.', why: 'Desire without the ability to pay does not count as effective demand.', key: true },
      b: { mistake: 'Took supply for demand.', why: 'What firms can produce is the supply side.' },
      c: { mistake: 'Took money for demand.', why: 'Money supply is a separate cause; effective demand is about buyers.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'Which pair contains only external causes of business cycles?',
    hints: ['Test each member of the pair; both must come from outside the working of the economy.'],
    working: [['Test', 'War and population growth are both external. Each other pair includes an internal cause.']],
    explanation: 'War and population growth are external; money supply, investment and government spending are internal.',
    options: ['Money supply and war', 'War and population growth', 'Investment and technology shocks', 'Government spending and money supply'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took money supply for an external cause.', why: 'Money supply is an internal cause.', key: true },
      c: { mistake: 'Took investment for an external cause.', why: 'Investment is an internal cause.' },
      d: { mistake: 'Took internal causes for external ones.', why: 'Both of these are internal causes.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'Why does the phase of the business cycle matter to a person starting a new business?',
    hints: ['Think of what a boom and a recession do to opportunities.'],
    working: [['Reason', 'A new business needs customers, and their numbers depend on the phase of the economy.']],
    explanation: 'The phase of the cycle is important for a new business in deciding on market entry, because it shapes demand and opportunities.',
    options: ['Because new businesses are not allowed in a recession', 'Because the phase decides the firm’s legal form', 'Because it affects demand and opportunities, and so the decision to enter the market', 'Because it does not matter; only the idea counts'],
    answer: 'c',
    errors: {
      d: { mistake: 'Thought the state of the economy has no bearing on a new business.', why: 'Demand and profit opportunities change with the phase of the cycle.', key: true },
      a: { mistake: 'Invented a legal bar.', why: 'No such rule exists; the point is an economic one.' },
      b: { mistake: 'Confused an economic question with a legal one.', why: 'The legal form of a firm is not set by the cycle.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'The depression of the 1930s began in the USA and went on to affect almost every country. Which feature of business cycles does this show best?',
    hints: ['Look at what happened across borders.'],
    working: [['Reason', 'A cycle that begins in one country and reaches others through trade is contagious and international.']],
    explanation: 'Business cycles are contagious and international in character, and they spread mostly through trade relations.',
    options: ['They are contagious and international in character.', 'They originate in planned economies.', 'They affect all sectors uniformly.', 'They have exact and regular lengths.'],
    answer: 'a',
    errors: {
      c: { mistake: 'Read spreading across countries as equal effects across sectors.', why: 'The episode is about countries; effects across sectors are uneven.', key: true },
      b: { mistake: 'Linked cycles with planned economies.', why: 'Cycles generally originate in free market economies.' },
      d: { mistake: 'Picked a false feature.', why: 'Cycles differ in length, and the episode says nothing about regularity.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c4',
    difficulty: 'complex',
    text: 'New orders for machines have fallen for three months. Retail sales and unemployment have not changed yet. What is the fairest reading?',
    hints: ['Sort the three series by timing: which one moves first?'],
    working: [['Reasoning', 'New orders lead, retail sales coincide and unemployment lags. Only the leading series has moved, so a turn is possible but has not arrived.']],
    explanation: 'A leading indicator has signalled a possible downturn, which the coincident and lagging series do not yet show. The signal may still prove false.',
    options: [
      'A recession has certainly begun, and it has already reached its lowest point.',
      'The economy is at the trough, because unemployment is steady.',
      'Nothing can be read, because indicators do not change at the same time.',
      'A downturn may lie ahead, though current activity has not yet turned.',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Treated a leading signal as proof of a recession.', why: 'Leading indicators are not always accurate, and current activity has not fallen.', key: true },
      b: { mistake: 'Read a steady lagging series as a trough.', why: 'Unemployment moves late, so a steady figure says little about the phase now.' },
      c: { mistake: 'Thought a difference in timing makes indicators useless.', why: 'The difference in timing is exactly what makes them useful.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one long wave'),
  cardsLevel(T, 2, 'Cards: phases, indicators and causes'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E12.meaning-term', 'E12.phase-term', 'E12.phase-order', 'E12.indicator-kind', 'E12.economist-theory', 'E12.internal-or-external', 'E12.tf-meaning'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First practice', 10, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy'], handwrittenIds: hwIds(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Phases and signals', 10, 0.7, {
    templateIds: ['E12.phase-scene', 'E12.phase-statements', 'E12.indicator-timing', 'E12.feature-statements', 'E12.tf-features'],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Causes, history and firms', 10, 0.7, {
    templateIds: ['E12.cause-scene', 'E12.cyclical-business', 'E12.tf-history'],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder questions', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Business cycle', definition: 'Repeated rises and falls in the total economic activity of a country; also called a trade cycle.' },
  { term: 'Trend', definition: 'The steady path of growth an economy would show if there were no cycles.' },
  { term: 'Expansion', definition: 'The phase in which output, employment, spending, profits and credit rise; also called the upswing.' },
  { term: 'Peak', definition: 'The highest point of the cycle, where demand stops growing.' },
  { term: 'Contraction', definition: 'The phase in which investment, output and employment fall; also called the downswing or recession.' },
  { term: 'Trough', definition: 'The lowest point of the cycle, where activity touches bottom.' },
  { term: 'Depression', definition: 'The severe form of recession, with extremely sluggish activity and negative growth.' },
  { term: 'Recovery', definition: 'The revival of activity after the trough, as confidence and investment return.' },
  { term: 'Turning points', definition: 'The peak and the trough, where activity changes direction.' },
  { term: 'Leading indicator', definition: 'A variable that changes before real output does.' },
  { term: 'Lagging indicator', definition: 'A variable that changes after real output does.' },
  { term: 'Coincident indicator', definition: 'A variable that changes at about the same time as the cycle; also called a concurrent indicator.' },
  { term: 'Effective demand', definition: 'The willingness and ability of consumers to purchase goods at different prices.' },
  { term: 'Endogenous cause', definition: 'An internal cause, arising within the working of the economy.' },
  { term: 'Exogenous cause', definition: 'An external cause, coming from outside the working of the economy.' },
  { term: 'Cobweb theory', definition: 'The idea that present prices influence production at a later date, so price swings bring later swings in output.' },
  { term: 'Cyclical business', definition: 'A business whose fortunes are closely linked to the rate of economic growth.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U5',
    unitTitle: 'Business Cycles',
    title: 'Business cycles',
    summary:
      'What business cycles are, the four phases of expansion, peak, contraction and trough, how an economy behaves in each, leading, lagging and coincident indicators, the features of cycles, their internal and external causes, three well-known episodes, and why the cycle matters for business decisions.',
    order: 12,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
