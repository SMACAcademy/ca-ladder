/**
 * E12 templates on economic indicators (c4) and the common features of cycles (c5). A few names are
 * listed under more than one kind of indicator (share prices, interest rates, profits, prices), so
 * the classification banks leave them out and the lesson warns about them.
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import {
  cast,
  correctText,
  err,
  fixedMcqTemplate,
  mcqMeta,
  pickTemplate,
  statementTemplate,
  textMcq,
  tfStatementTemplate,
  withRetries,
  type FixedMcq,
  type McqBody,
  type Sided,
  type Statement,
} from './E12.shared';

// ---------------------------------------------------------------- c4 easy: which kind of indicator?

export const LEADING = 'leading';
export const LAGGING = 'lagging';
export const COINCIDENT = 'coincident';

export const INDICATORS: Sided[] = [
  {
    text: 'New orders for plant and equipment',
    side: LEADING,
    why: 'Orders are placed before the goods are made, so they change before real output does.',
    mistake: 'Did not see that orders are placed before production starts.',
    trap: true,
  },
  {
    text: 'Building permits for private houses',
    side: LEADING,
    why: 'A permit comes before construction, so it changes before real output does.',
    mistake: 'Did not see that a permit comes before the building work.',
  },
  {
    text: 'An index of consumer confidence',
    side: LEADING,
    why: 'People’s mood about the future shifts before their spending and output do.',
    mistake: 'Did not see that confidence shifts ahead of spending.',
  },
  {
    text: 'The growth rate of money',
    side: LEADING,
    why: 'Money growth is followed for its signal about coming changes in activity, so it is a leading indicator.',
    mistake: 'Did not know that money growth is followed as an early signal.',
  },
  {
    text: 'New orders for consumer goods',
    side: LEADING,
    why: 'Orders are placed before the goods are made, so they change before real output does.',
    mistake: 'Did not see that orders are placed before production starts.',
  },
  {
    text: 'The unemployment rate',
    side: LAGGING,
    why: 'Firms change their workforce only after output has changed, so unemployment moves late.',
    mistake: 'Did not see that jobs change only after output has changed.',
    trap: true,
  },
  {
    text: 'Labour cost per unit of output',
    side: LAGGING,
    why: 'It responds only after the economy has already moved, so it is a lagging indicator.',
    mistake: 'Did not see that unit labour cost responds after output has moved.',
  },
  {
    text: 'Commercial lending activity',
    side: LAGGING,
    why: 'It changes after the trend in the economy has shown itself, so it is a lagging indicator.',
    mistake: 'Did not see that commercial lending follows the trend in the economy.',
  },
  {
    text: 'Gross Domestic Product',
    side: COINCIDENT,
    why: 'It is the measure of current output itself, so it moves with the cycle.',
    mistake: 'Did not see that GDP measures the cycle as it happens.',
    trap: true,
  },
  {
    text: 'Industrial production',
    side: COINCIDENT,
    why: 'It moves together with the cycle and shows its current state.',
    mistake: 'Did not see that production moves together with the cycle.',
  },
  {
    text: 'Retail sales',
    side: COINCIDENT,
    why: 'They rise and fall at the same time as the cycle and show its current state.',
    mistake: 'Did not see that retail sales move together with the cycle.',
  },
  {
    text: 'Personal income',
    side: COINCIDENT,
    why: 'It moves along with the cycle and shows its current state.',
    mistake: 'Did not see that personal income moves together with the cycle.',
  },
];

export const indicatorPickTemplate = pickTemplate({
  name: 'indicator-kind',
  conceptId: 'c4',
  difficulty: 'easy',
  asks: {
    [LEADING]: 'Which of these is a leading indicator?',
    [LAGGING]: 'Which of these is a lagging indicator?',
    [COINCIDENT]: 'Which of these is a coincident indicator?',
  },
  leads: [(c) => `${c.who} tracks economic indicators for a firm in ${c.town}.`, () => 'Economists follow many series to judge the state of the cycle.'],
  items: INDICATORS,
  hints: ['Leading series change before real output, coincident series with it, and lagging series after it.'],
});

// ---------------------------------------------------------------- c4 medium: read the timing

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
const SERIES = ['Series K', 'Series M', 'Series R', 'Series T'] as const;

export const IS_LEADING = 'A leading indicator, because it changed before real output';
export const IS_LAGGING = 'A lagging indicator, because it changed after real output';
export const IS_COINCIDENT = 'A coincident indicator, because it changed at the same time as real output';
export const NOT_AHEAD = 'Not an indicator of the cycle, because only series that move ahead of output count';
export const NOT_IN_STEP = 'Not an indicator of the cycle, because only series that move in step with output count';

/** Compares two turning months in a table; the answer is the kind of indicator the gap shows. */
export const indicatorTimingTemplate: Template<McqQuestion> = {
  ...mcqMeta('indicator-timing', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const { who, town } = cast(rng);
    const series = rng.pick(SERIES);
    const down = rng.bool();
    const output = rng.int(4, 7);
    const gap = rng.pick([-4, -3, -2, 0, 0, 0, 2, 3, 4]);
    const seriesMonth = MONTHS[output + gap] as string;
    const outputMonth = MONTHS[output] as string;
    const turn = down ? 'Turned downward in' : 'Turned upward in';
    const months = Math.abs(gap);
    const prompt = {
      text: `${who}, an analyst in ${town}, compares the turning points of two monthly series in the same year.\n\nHow should ${series} be classified?`,
      tables: [{ head: ['Series', turn], rows: [['Real output', outputMonth], [series, seriesMonth]] }],
    };
    const conventions = ['Both series changed direction once in the same calendar year. Classify the series by its timing alone.'];
    const hints = ['Find the month real output turned, then ask whether the other series turned before it, with it or after it.'];
    const working = [{ title: 'Compare the months', text: `Real output turned in ${outputMonth} and ${series} in ${seriesMonth}.` }];
    const before = `${series} turned in ${seriesMonth}, ${months} months before real output.`;
    const after = `${series} turned in ${seriesMonth}, ${months} months after real output.`;
    const same = `${series} and real output both turned in ${outputMonth}.`;
    if (gap < 0) {
      return textMcq(rng, {
        prompt, conventions, hints, working,
        explanation: `${before} A variable that changes before real output is a leading indicator.`,
        correct: IS_LEADING,
        errors: [
          err(IS_LAGGING, 'Read the timing backwards.', `${before} A lagging indicator would turn after output.`, true),
          err(IS_COINCIDENT, 'Ignored the gap between the two months.', `${before} The two did not turn together.`),
          err(NOT_IN_STEP, 'Thought a series must move in step with output to count as an indicator.', 'Leading indicators are useful because they move ahead of output.'),
        ],
      });
    }
    if (gap > 0) {
      return textMcq(rng, {
        prompt, conventions, hints, working,
        explanation: `${after} A variable that changes after real output is a lagging indicator.`,
        correct: IS_LAGGING,
        errors: [
          err(IS_LEADING, 'Read the timing backwards.', `${after} A leading indicator would turn before output.`, true),
          err(IS_COINCIDENT, 'Ignored the gap between the two months.', `${after} The two did not turn together.`),
          err(NOT_AHEAD, 'Thought only a series that forecasts can be an indicator.', 'Lagging indicators count too: they confirm a trend that has already occurred.'),
        ],
      });
    }
    return textMcq(rng, {
      prompt, conventions, hints, working,
      explanation: `${same} A variable that moves at the same time as the cycle is a coincident indicator.`,
      correct: IS_COINCIDENT,
      errors: [
        err(IS_LEADING, 'Thought every series worth watching must move first.', `${same} Neither came first.`, true),
        err(IS_LAGGING, 'Assumed the series must follow output.', `${same} Neither came later.`),
        err(NOT_AHEAD, 'Thought only a series that forecasts can be an indicator.', 'Coincident indicators count too: they describe the current state of the cycle.'),
      ],
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows;
    const output = MONTHS.indexOf(rows?.[0]?.[1] as (typeof MONTHS)[number]);
    const series = MONTHS.indexOf(rows?.[1]?.[1] as (typeof MONTHS)[number]);
    if (output < 0 || series < 0) return false;
    const want = series < output ? IS_LEADING : series > output ? IS_LAGGING : IS_COINCIDENT;
    return correctText(q) === want;
  },
};

// ---------------------------------------------------------------- c4 complex: using the indicators

export const INDICATOR_CASES: FixedMcq[] = [
  {
    prompt: 'The planning head of a truck maker in Hosapete wants the earliest possible warning that demand in the economy may turn. Which series should get the most attention, and why?',
    correct: 'New orders for plant and equipment, because orders change before real output does.',
    wrong: [
      err('The unemployment rate, because it shows the first sign of a turn in output.', 'Took a lagging indicator for an early warning.', 'Unemployment changes after output has changed, so it confirms a turn rather than warning of one.', true),
      err('Labour cost per unit of output, because it changes before orders do.', 'Took unit labour cost for an early warning.', 'Labour cost per unit of output is a lagging indicator.'),
      err('Gross Domestic Product, because it forecasts what output will be next year.', 'Took a coincident indicator for a forecast.', 'GDP shows the current state of the cycle; it does not lead it.'),
    ],
    working: 'An early warning has to move before real output. Of the four, only new orders do.',
    explanation: 'Leading indicators are the series that change before real output, so they serve as early warnings.',
  },
  {
    prompt: 'Output in an economy turned down in March. In July, unemployment began to climb sharply. What can an analyst fairly conclude from the rise in unemployment?',
    correct: 'It confirms that a downturn has already taken place.',
    wrong: [
      err('It warns that a downturn will begin some months from now.', 'Read a lagging indicator as a leading one.', 'Output had already turned in March, so unemployment here is following the downturn, not forecasting it.', true),
      err('It shows that the economy is at its peak.', 'Linked rising unemployment with the top of the cycle.', 'Unemployment rises when activity falls, as it does after the peak.'),
      err('It proves that an expansion is under way.', 'Reversed the meaning of rising unemployment.', 'Rising unemployment goes with a decline in activity, not an expansion.'),
    ],
    working: 'The change came after output had turned, so it is a lagging signal: it confirms a trend.',
    explanation: 'If leading indicators signal the onset of a trend, lagging indicators confirm it.',
  },
  {
    prompt: 'Share prices fall steeply, and many commentators forecast a downturn. A year later no downturn has come. What does this episode illustrate?',
    correct: 'Leading indicators are widely used but are not always accurate.',
    wrong: [
      err('Share prices have nothing to do with the state of the economy.', 'Thought one wrong signal makes a series useless.', 'A leading indicator can give a false signal and still be useful in general.', true),
      err('The downturn must have happened without anyone noticing it.', 'Assumed that every signal must come true.', 'A signal may not be followed by a downturn at all.'),
      err('The economy must have been at a trough all along.', 'Linked a false signal with a phase.', 'A signal that fails says nothing about the economy being at its lowest point.'),
    ],
    working: 'A leading indicator gives a signal, not a guarantee. Even experts disagree on the timing, and the expected turn may never happen.',
    explanation: 'Leading indicators help in forecasting, but they can mislead, so they are read with care.',
  },
  {
    prompt: 'A manager asks: ‘How is the economy doing right now, this quarter?’ Which group of series answers that question most directly?',
    correct: 'Coincident indicators such as GDP, industrial production and retail sales',
    wrong: [
      err('Lagging indicators such as unemployment and labour cost per unit of output', 'Took lagging series for a reading of the present.', 'Lagging series report what has already happened in the economy, after the event.', true),
      err('Leading indicators such as building permits and new orders', 'Took leading series for a reading of the present.', 'Leading series are used to judge what lies ahead.'),
      err('None, because no series can describe the current state of an economy', 'Thought that the present cannot be measured.', 'Coincident series exist for this purpose: they describe the current state of the cycle.'),
    ],
    working: 'Coincident indicators move together with the cycle, so they describe its current state.',
    explanation: 'Coincident, or concurrent, indicators show what is happening at about the time it happens.',
  },
  {
    prompt: 'Why do economists follow a variety of indicators instead of relying on a single series?',
    correct: 'Because turning points are very hard to predict, and no one series gives a certain answer.',
    wrong: [
      err('Because a single series always predicts the exact date of a turning point, and the others only check the arithmetic.', 'Thought a single series can fix the date of a turn.', 'No series gives the exact date of a turning point.', true),
      err('Because the law requires several series to be published.', 'Thought the use of indicators is a legal matter.', 'Economists use several series for what they reveal, not because of a legal rule.'),
      err('Because all the series always move at the same time, so they can be averaged.', 'Thought all indicators move together.', 'Indicators differ in timing: some lead, some coincide and some lag.'),
    ],
    working: 'Cycles differ in length and cause, and even leading indicators can mislead, so several series are read together.',
    explanation: 'It is difficult to predict the turning points of the cycle, so economists look at changes in a variety of activities.',
  },
  {
    prompt: 'An analyst wants to follow a possible turning point of the cycle from the first warning to its final confirmation. Which indicators does the analyst need?',
    correct: 'Leading, coincident and lagging indicators, read together',
    wrong: [
      err('Leading indicators alone, because the other kinds say nothing about the cycle', 'Thought only leading indicators matter.', 'Leading indicators give the warning, but coincident and lagging indicators describe and confirm what follows.', true),
      err('Lagging indicators alone, because they change before real output', 'Took lagging indicators for early ones.', 'Lagging indicators change after real output, so they cannot give the first warning.'),
      err('Coincident indicators alone, because they change after real output', 'Got the timing of coincident indicators wrong.', 'Coincident indicators change at about the same time as the cycle, and they neither warn nor confirm.'),
    ],
    working: 'The first warning comes from leading series, the present state from coincident series, and the confirmation from lagging series.',
    explanation: 'Each kind has its own part in following a turning point, so economists read all three together.',
  },
];

export const indicatorCaseTemplate = fixedMcqTemplate({
  name: 'indicator-reasoning',
  conceptId: 'c4',
  difficulty: 'complex',
  items: INDICATOR_CASES,
  hint: 'Leading series warn, coincident series describe the present, and lagging series confirm.',
});

// ---------------------------------------------------------------- c5 medium: features

export const FEATURE_STATEMENTS: Statement[] = [
  {
    text: 'Business cycles recur, but not with the same regularity.',
    truth: true,
    reason: 'They occur periodically, yet both their duration and the intensity of their swings vary.',
    mistake: 'Thought cycles repeat exactly.',
    why: 'Recurrence is common to cycles; regularity is not.',
  },
  {
    text: 'Business cycles generally originate in free market economies.',
    truth: true,
    reason: 'They are a mark of economies where decisions rest with private buyers and firms.',
    mistake: 'Did not connect cycles with free market economies.',
    why: 'Cycles generally start in economies run on free markets.',
  },
  {
    text: 'Capital goods and durable consumer goods industries are hit harder than most other sectors.',
    truth: true,
    reason: 'All sectors feel a cycle, but these two are disproportionately affected.',
    mistake: 'Thought a cycle hits all sectors equally.',
    why: 'Purchases of machines and durables can be put off, so these industries suffer most.',
  },
  {
    text: 'Industry is more prone than agriculture to the adverse effects of business cycles.',
    truth: true,
    reason: 'Compared with the agricultural sector, the industrial sector suffers more from cycles.',
    mistake: 'Thought agriculture is more exposed to cycles than industry.',
    why: 'It is industry that is more prone to these adverse effects.',
  },
  {
    text: 'A disturbance in one sector is easily passed on to other sectors.',
    truth: true,
    reason: 'Cycles are pervasive, because sectors buy from and sell to one another.',
    mistake: 'Thought sectors are insulated from one another.',
    why: 'Being pervasive means that trouble in one sector spreads to the rest.',
  },
  {
    text: 'Business cycles spread between countries, mostly through trade relations.',
    truth: true,
    reason: 'Cycles are contagious and international: they begin in one country and pass to others through trade.',
    mistake: 'Thought a cycle stays within one country.',
    why: 'Trade carries a slump in one country to its partners.',
  },
  {
    text: 'Every business cycle lasts the same number of years.',
    truth: false,
    reason: 'The duration of cycles varies, and some are long while others end in two to three years.',
    mistake: 'Thought cycles have a fixed length.',
    why: 'The length of a cycle, and of each of its phases, is not definite.',
  },
  {
    text: 'All business cycles have the same cause, so they can be forecast accurately in advance.',
    truth: false,
    reason: 'Cycles are complex and have no uniform characteristics or causes, so it is difficult to predict them accurately.',
    mistake: 'Thought cycles have one cause and can be forecast with accuracy.',
    why: 'Many varying factors cause cycles, which is why accurate prediction is difficult.',
  },
  {
    text: 'Business cycles affect all sectors of an economy to the same extent.',
    truth: false,
    reason: 'Although all sectors are affected, capital goods and durable consumer goods industries suffer disproportionately.',
    mistake: 'Thought the impact of a cycle is uniform.',
    why: 'Cycles do not affect all sectors uniformly.',
  },
  {
    text: 'A business cycle remains within the country where it begins.',
    truth: false,
    reason: 'Cycles are contagious and international in character, and they spread mainly through trade.',
    mistake: 'Did not know that cycles spread across borders.',
    why: 'Trade links carry fluctuations from one country to another.',
  },
  {
    text: 'A business cycle affects output but leaves prices, interest and trade untouched.',
    truth: false,
    reason: 'Its repercussions are felt at the same time on nearly all economic variables, including output, employment, investment, consumption, interest, trade and prices.',
    mistake: 'Thought a cycle touches output alone.',
    why: 'Nearly all economic variables move with the cycle.',
  },
  {
    text: 'Business cycles have little effect on the well-being of society.',
    truth: false,
    reason: 'Cycles have serious consequences for society’s well-being, as the distress of a depression shows.',
    mistake: 'Took a cycle for a harmless statistical pattern.',
    why: 'Lost jobs and incomes make a downturn a serious social matter.',
  },
];

export const featureStatementTemplate = statementTemplate({
  name: 'feature-statements',
  conceptId: 'c5',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is listing the features common to business cycles.`,
    (c) => `An economics club in ${c.town} is comparing several past cycles.`,
    () => 'Read these statements about the features of business cycles.',
  ],
  statements: FEATURE_STATEMENTS,
  hints: ['Cycles share a pattern of phases, but they differ in length, depth and cause, and they spread between sectors and countries.'],
  keyTexts: ['Every business cycle lasts the same number of years.', 'Business cycles affect all sectors of an economy to the same extent.'],
});

// ---------------------------------------------------------------- c5 medium: true or false

export const FEATURE_TF: Statement[] = [
  {
    text: 'Each of the phases of a business cycle has a definite length.',
    truth: false,
    reason: 'The phases seldom run smoothly or regularly, and the length of each one is not definite.',
    mistake: 'Thought each phase takes a fixed time.',
    why: 'Some cycles have longer booms, others longer depressions.',
  },
  {
    text: 'Agriculture is more prone to the adverse effects of trade cycles than industry.',
    truth: false,
    reason: 'Compared with agriculture, the industrial sector is the more prone to these adverse effects.',
    mistake: 'Reversed agriculture and industry.',
    why: 'Industry is the sector more exposed to trade cycles.',
  },
  {
    text: 'A rise in activity in one sector does not spread to the other sectors of the economy.',
    truth: false,
    reason: 'Cycles are pervasive: a disturbance in one or more sectors is easily transmitted to all the others.',
    mistake: 'Thought sectors move separately.',
    why: 'Sectors are linked, so fluctuations pass between them.',
  },
  {
    text: 'A depression in one major economy leaves the economies of its trading partners unaffected.',
    truth: false,
    reason: 'Cycles are contagious and pass to other countries through trade relations.',
    mistake: 'Thought a depression stays at home.',
    why: 'Falling imports in one country mean falling exports in another.',
  },
  {
    text: 'Although business cycles differ in length and intensity, they share certain common features.',
    truth: true,
    reason: 'Each is different, yet all of them show distinct phases, recurrence and a tendency to spread.',
    mistake: 'Thought differences between cycles rule out any common features.',
    why: 'Cycles can differ in detail and still share a pattern.',
  },
  {
    text: 'The effects of a business cycle reach nearly all economic variables, such as output, investment, consumption and prices.',
    truth: true,
    reason: 'The repercussions of a cycle are felt simultaneously on nearly all economic variables.',
    mistake: 'Thought a cycle moves one variable at a time.',
    why: 'Nearly all the main economic variables move with the cycle.',
  },
  {
    text: 'Accurate prediction of a business cycle before it occurs is difficult.',
    truth: true,
    reason: 'Cycles are complex, and their characteristics and causes are not uniform.',
    mistake: 'Thought a cycle can be predicted with accuracy.',
    why: 'Varying causes make each cycle hard to foresee.',
  },
  {
    text: 'All sectors are affected by business cycles, though not to the same degree.',
    truth: true,
    reason: 'Every sector feels the cycle, but some, such as capital goods and durable consumer goods, are hit disproportionately.',
    mistake: 'Thought some sectors escape altogether or all suffer alike.',
    why: 'The effect is general but uneven.',
  },
];

export const tfFeatureTemplate = tfStatementTemplate({
  name: 'tf-features',
  conceptId: 'c5',
  difficulty: 'medium',
  leads: [(c) => `${c.who} is checking a statement on the features of business cycles.`, () => 'Consider this statement.'],
  statements: FEATURE_TF,
  hints: ['Cycles are recurrent but irregular, pervasive and contagious, complex to predict, and uneven across sectors.'],
});
