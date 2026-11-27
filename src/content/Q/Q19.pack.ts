/**
 * Q19 Statistical description of data and sampling: the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Conventions: exclusive classes include the lower limit
 * and exclude the upper limit; inclusive classes are turned into boundaries by moving each limit by half
 * the gap; an ogive is read by straight-line interpolation; samples without replacement are counted
 * once whatever the order of drawing, and samples with replacement in the order drawn.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q19';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Primary and secondary data',
    oneLiner: 'Primary data are collected first-hand for the enquiry in hand; secondary data were collected earlier by someone else for another purpose.',
    links: ['c2', 'c7'],
  },
  {
    id: 'c2',
    title: 'Variables and classification',
    oneLiner: 'Attributes are described in words, variables are counted (discrete) or measured (continuous), and data are classified by time, place, attribute or class intervals.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c3',
    title: 'Tables and their parts',
    oneLiner: 'A table sets the figures (the body) under column headings (the caption) against row headings (the stub), with a title, notes and a source.',
    links: ['c4', 'c2'],
  },
  {
    id: 'c4',
    title: 'Diagrams: line, bar and pie',
    oneLiner: 'Line diagrams for time series, bar diagrams for comparisons, and pie charts for the parts of one total, with angle = share × 360°.',
    links: ['c3', 'c6'],
  },
  {
    id: 'c5',
    title: 'Frequency distributions',
    oneLiner: 'Class limits and boundaries, class marks and widths, and relative and cumulative frequencies describe how the data spread over the classes.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c6',
    title: 'Histogram, polygon and ogive',
    oneLiner: 'Histogram areas show frequencies, the polygon joins the mid-values, and the ogive plots cumulative frequencies against class boundaries.',
    links: ['c5', 'c4'],
  },
  {
    id: 'c7',
    title: 'Census, sampling and errors',
    oneLiner: 'A census covers every unit and a sample only a part; sampling error comes from studying a part, while non-sampling errors arise in both.',
    links: ['c8', 'c1'],
  },
  {
    id: 'c8',
    title: 'Methods of sampling and counts',
    oneLiner: 'Simple random, stratified, systematic, cluster, multistage and purposive sampling, and the counts of possible samples and allocations.',
    links: ['c7'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story survey: daily wages of 50 workers at Kaveri Traders. */
const CLASSES = [300, 400, 500, 600, 700];
const FREQ = [6, 11, 16, 10, 7];
const WIDTH = 100;
const lessThan = FREQ.map((_, i) => FREQ.slice(0, i + 1).reduce((a, b) => a + b, 0));
const moreThan = FREQ.map((_, i) => FREQ.slice(i).reduce((a, b) => a + b, 0));

/** Histogram of the story survey with its frequency polygon, drawn in the text colour. */
function histogramDiagram(): string {
  const x = (v: number) => 40 + (v - 250) / 2;
  const y = (f: number) => 190 - f * 9;
  const bars = CLASSES.map((lo, i) => `<rect x="${x(lo)}" y="${y(FREQ[i] as number)}" width="${WIDTH / 2}" height="${(FREQ[i] as number) * 9}" stroke-width="1"/>`).join('');
  const points = [[250, 0], ...CLASSES.map((lo, i) => [lo + WIDTH / 2, FREQ[i] as number]), [850, 0]]
    .map(([v, f]) => `${x(v as number)},${y(f as number)}`)
    .join(' ');
  const ticks = [300, 400, 500, 600, 700, 800].map((v) => `<text x="${x(v)}" y="206" text-anchor="middle">${v}</text>`).join('');
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 230">',
    '<g fill="none" stroke="currentColor">',
    `<line x1="${x(250)}" y1="190" x2="${x(850)}" y2="190" stroke-width="1"/>`,
    `<line x1="${x(250)}" y1="40" x2="${x(250)}" y2="190" stroke-width="1"/>`,
    bars,
    `<polyline points="${points}" stroke-width="2" stroke-dasharray="6 4"/>`,
    '</g>',
    '<g fill="currentColor" font-size="12">',
    ticks,
    `<text x="${x(250) - 4}" y="194" text-anchor="end">0</text>`,
    `<text x="${x(250) - 4}" y="${y(16) + 4}" text-anchor="end">16</text>`,
    `<text x="${x(550)}" y="224" text-anchor="middle">Daily wage (₹)</text>`,
    `<text x="${x(250) + 6}" y="32">Workers</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

interface McqSpec {
  id: string;
  templateId: string;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  /** Options in display order a to d. */
  options: [string, string, string, string];
  answer: OptionId;
  /** Mistakes for the three wrong options, by option id; `key` marks the most important one. */
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

function mcq(s: McqSpec): McqQuestion {
  return {
    id: s.id,
    templateId: s.templateId,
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
      if (!e) throw new Error(`${s.id}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const lessonChecks: McqQuestion[] = [
  mcq({
    id: 'lesson:Q19:01',
    templateId: 'lesson',
    conceptId: 'c6',
    difficulty: 'easy',
    text: `Read the less-than ogive of the Kaveri Traders survey. About how many of the 50 workers earn below ${r(640)} a day?`,
    conventions: ['The ogive is drawn by joining the plotted points with straight lines, so the values within a class are taken as spread evenly over it.'],
    hints: [`${lessThan[2]} workers earn below ${r(600)}; ${r(640)} is 40 of the 100 rupees into the class ${r(600)}–700.`],
    working: [
      ['Below the class', `${lessThan[2]} workers earn below ${r(600)}.`],
      ['Part of the class', '40 ÷ 100 × 10 = 4 of the 10 workers in the class'],
      ['Reading', `${lessThan[2]} + 4 = 37`],
    ],
    explanation: `On the straight segment from (600, ${lessThan[2]}) to (700, ${lessThan[3]}), the value 640 reads ${(lessThan[2] as number) + 4}.`,
    options: ['33', '39', '43', '37'],
    answer: 'd',
    errors: {
      a: { mistake: 'Read only up to the start of the class.', why: `Some of the workers in ${r(600)}–700 also earn below ${r(640)}.` },
      b: { mistake: 'Measured the part of the class from its upper end.', why: `${r(640)} is 40 above ${r(600)}, so 0.4 of the class lies below it, not 0.6.`, key: true },
      c: { mistake: 'Counted the whole class.', why: `Only the part of the class below ${r(640)} counts.` },
    },
  }),
  mcq({
    id: 'lesson:Q19:02',
    templateId: 'lesson',
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'A survey team numbers the 600 households of a ward 1 to 600 and draws a systematic sample of 30. The random start, drawn from the first interval, is number 13. What is the number of the 4th household in the sample?',
    conventions: ['The sampling interval is the population size divided by the sample size.', 'The random start is the first unit of the sample.'],
    hints: ['Interval = 600 ÷ 30.'],
    working: [
      ['Interval', '600 ÷ 30 = 20'],
      ['4th unit', '13 + 3 × 20 = 73'],
    ],
    explanation: 'The sample runs 13, 33, 53, 73 and so on, 20 apart, so the 4th household is number 73.',
    options: ['93', '73', '80', '61'],
    answer: 'b',
    errors: {
      a: { mistake: 'Added the interval one time too many.', why: 'The random start is already the 1st unit, so the 4th is three intervals on.', key: true },
      c: { mistake: 'Left out the random start.', why: 'The sample starts at 13, not at 0.' },
      d: { mistake: 'Started from number 1 instead of the random start.', why: 'The first unit is the random start, 13.' },
    },
  }),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A wage survey at Kaveri Traders**',
      'Kaveri Traders wants to know what its workers earn in a day. Its manager, Meera, has a choice. The firm could ask every one of its workers, which is a census, or it could ask a few chosen at random, which is a sample survey. Because the answers are collected fresh for this very question, they will be primary data; the wage rates printed in a trade magazine last year would be secondary data.',
      '',
      'Meera asks 50 workers. A list of 50 numbers tells very little at a glance, so the wages are sorted into classes of a hundred rupees each and counted: that is a frequency distribution. Set out in a table with a title, row and column headings and a note of the source, it can be read in seconds. Drawn as touching bars, it shows at once where most wages lie. Turned into running totals, it answers questions such as how many workers earn below a given amount.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why a sample can be good enough, or even better**',
      'A well-chosen random sample of fair size tends to show the features of the whole, and the larger it is, the steadier its results. It costs less, it is quicker, and with fewer people collecting and handling the data there are fewer slips in asking and recording.',
      'A sample does carry sampling error, because only a part is studied, but a census has non-sampling errors too. Where testing destroys the item, such as the life of a bulb, a sample is the only choice; where every unit must be listed, such as a salary sheet, only a census will do.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Daily wages of 50 workers at Kaveri Traders (classes include the lower limit and exclude the upper limit)',
      head: ['Daily wage (₹)', 'Workers', 'Class mark', 'Less-than cumulative frequency', 'More-than cumulative frequency'],
      rows: CLASSES.map((lo, i) => [
        `${lo}–${lo + WIDTH}`,
        String(FREQ[i]),
        String(lo + WIDTH / 2),
        `${lessThan[i]} below ${lo + WIDTH}`,
        `${moreThan[i]} at ${lo} or more`,
      ]),
    },
  },
  {
    type: 'diagram',
    svg: histogramDiagram(),
    alt: 'Histogram of the daily wages of 50 workers at Kaveri Traders. Touching bars stand over the classes 300–400, 400–500, 500–600, 600–700 and 700–800 rupees with heights 6, 11, 16, 10 and 7. A dashed frequency polygon joins the mid-points of the bar tops and meets the axis at 250 and 850, the mid-values of the empty classes at each end.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: reading the ogive',
    steps: [
      {
        title: 'The question',
        md: `How many of Meera’s 50 workers earn below ${r(540)} a day?`,
      },
      { title: 'Find the class', md: `${r(540)} lies in the class 500–600. The less-than ogive passes through (500, ${lessThan[1]}) and (600, ${lessThan[2]}).` },
      { title: 'Move along the segment', md: '540 is 40 of the 100 rupees into the class, so 0.4 of its 16 workers lie below it: 0.4 × 16 = 6.4.' },
      { title: 'Read off', md: `${lessThan[1]} + 6.4 = 23.4, so about 23 workers earn below ${r(540)}.` },
      { title: 'Check', md: `The more-than ogive gives 50 − 23.4 = 26.6 at ${r(540)} or more. The two ogives cross where each reads 25, at ${r(550)}: half the workers earn less and half more.` },
    ],
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Collecting data**: primary data are collected first-hand by direct personal interview, indirect oral interview, telephone interview, mailed questionnaire, observation, or questionnaires filled in by enumerators. Secondary data come from published or unpublished records and are checked for reliability, suitability and adequacy before use.',
      '• **Kinds of data**: an attribute is described in words; a discrete variable is counted; a continuous variable is measured. Data are classified by time (chronological), place (geographical), attribute (qualitative) or class intervals (quantitative).',
      '• **Tables**: table number, title, head note (the unit), caption (column headings), stub (row headings), body (the figures), footnote and source note.',
      '• **Diagrams**: a line diagram for a time series; simple, multiple and sub-divided bar diagrams for comparisons; a pie chart for the parts of one total, with angle = item ÷ total × 360°.',
      '• **Frequency distributions**: for inclusive classes such as 10–19, 20–29, move each limit by half the gap to get the boundaries 9.5–19.5. Class mark = (lower + upper limit) ÷ 2; width = upper boundary − lower boundary; relative frequency = class frequency ÷ total.',
      '• **Graphs**: a histogram shows frequencies by area, so with unequal widths the height is the frequency per unit of width. A frequency polygon joins (class mark, frequency) and is closed at the mid-values of the empty classes at each end. A less-than ogive plots running totals against upper boundaries; a more-than ogive plots them against lower boundaries.',
      '• **Sampling**: simple random sampling gives every unit an equal chance; stratified sampling draws from every stratum, in proportion to its size under proportional allocation; systematic sampling takes every k-th unit after a random start, with k = N ÷ n; cluster sampling studies whole clusters chosen at random; multistage sampling chooses in stages; purposive sampling picks by judgement. From N units, N^n samples of n are possible with replacement and NCn without.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why unequal classes need lower bars**',
      'In a histogram the eye judges the area of a bar. If a class twice the usual width were drawn to its full frequency, its area would count its members twice over.',
      'So each bar’s height is its frequency per unit of width (the frequency density), often scaled to the narrowest width. A class 20 wide with 30 members, beside classes 10 wide, is drawn 15 high.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q19.card-${String(n).padStart(2, '0')}`,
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
    'Primary or secondary data',
    'Primary data are collected first-hand for the enquiry in hand. Secondary data were collected earlier by someone else, for another purpose, and are borrowed.',
    'Prices noted by a firm’s own staff in 120 shops are primary data for the firm; rainfall figures taken from a government publication are secondary data.',
    'Calling published or official figures primary because they are original, or calling data gathered through staff or a questionnaire secondary.',
  ),
  card(
    2,
    'c1',
    'Methods of collecting primary data',
    'Direct personal interview; indirect oral interview (third parties who know the facts); telephone interview; mailed questionnaire; observation; questionnaires filled in by enumerators.',
    'Counting the two-wheelers passing a crossing each hour is observation; trained staff asking families questions and filling in the forms is the enumerator method.',
    'Calling the enumerator method a mailed questionnaire: in the enumerator method the respondents do not fill in the forms themselves.',
  ),
  card(
    3,
    'c1',
    'Using secondary data',
    'Before using secondary data, check that they are reliable (who collected them and how), suitable (same definitions and scope) and adequate (enough coverage and detail).',
    'Wage data for one state from five years ago may be reliable but not suitable for a study of all-India wages today.',
    'Using borrowed figures without checking their definitions, area and period.',
  ),
  card(
    4,
    'c2',
    'Attribute, discrete and continuous',
    'An attribute is described in words (blood group). A discrete variable is counted and moves in whole steps (number of rooms). A continuous variable is measured and can take any value in a range (weight of a parcel).',
    'Number of misprints on a page: discrete. Time taken to finish a race: continuous. Mother tongue: attribute.',
    'Calling a measurement discrete because it is usually written in whole units.',
  ),
  card(
    5,
    'c2',
    'Four bases of classification',
    'Chronological (by time, a time series); geographical (by place); qualitative (by an attribute); quantitative (by class intervals of a variable).',
    'Sales for each year from 2019–20 to 2025–26: chronological. Bank branches in each district: geographical. Workers by daily wage in classes of 100 rupees: quantitative.',
    'Calling a time series quantitative because the years are numbers.',
  ),
  card(
    6,
    'c3',
    'Parts of a table',
    'Table number; title; head note (the unit, below the title); caption (column headings); stub (row headings); body (the figures); footnote (explains an item, below the body); source note (where the data came from).',
    'In a table of sales by region and year, the years across the top form the caption and the region names down the side form the stub.',
    'Swapping the caption and the stub, or calling the unit line below the title a footnote.',
  ),
  card(
    7,
    'c4',
    'Choosing a diagram',
    'Time series: line diagram (historigram). Parts of one total: pie chart. Two or more series side by side: multiple bar diagram. Totals split into parts: sub-divided bar diagram. Frequency distribution: histogram.',
    'Exports and imports for five years, side by side: multiple bar diagram. A household’s spending split into food, rent and others: pie chart.',
    'Mixing up the historigram, a graph of a time series, with the histogram of a frequency distribution.',
  ),
  card(
    8,
    'c4',
    'Angle of a pie sector',
    'Angle = item ÷ total × 360°. Working back, item = total × angle ÷ 360.',
    'Commerce has 480 of a college’s 1,200 students: 480 ÷ 1,200 × 360° = 144°. A sector of 72° in a budget of ₹ 5,00,000 stands for ₹ 1,00,000.',
    'Giving the percentage share (40) as the angle, or reading an angle as a percentage.',
  ),
  card(
    9,
    'c5',
    'Limits, boundaries, mark and width',
    'For inclusive classes, move each limit by half the gap between classes to get the boundaries. Class mark = (lower limit + upper limit) ÷ 2. Width = upper boundary − lower boundary.',
    'Classes 25–34, 35–44, 45–54: the class 35–44 has boundaries 34.5 and 44.5, class mark 39.5 and width 10.',
    'Taking the width of an inclusive class as upper limit − lower limit, 9 instead of 10.',
  ),
  card(
    10,
    'c5',
    'Relative and cumulative frequency',
    'Relative frequency = class frequency ÷ total (× 100 for a percentage). Less-than cumulative frequency adds the classes from the bottom up to an upper boundary; more-than adds from a lower boundary to the top.',
    'Frequencies 6, 11, 16, 10, 7 (total 50): the third class holds 32% of the workers; the less-than cumulative frequencies are 6, 17, 33, 43, 50.',
    'Using a cumulative frequency where a class frequency is wanted, or the reverse.',
  ),
  card(
    11,
    'c6',
    'Histogram with unequal classes',
    'A histogram shows frequency by area. With unequal widths the height is the frequency per unit of width, often scaled to the narrowest width: height = frequency × narrowest width ÷ class width.',
    'Classes 10 wide, then a class 20–40 with 30 members: its bar is 30 × 10 ÷ 20 = 15 high.',
    'Drawing every bar to its class frequency, which makes the wide classes look too big.',
  ),
  card(
    12,
    'c6',
    'Polygon and ogive',
    'A frequency polygon joins (class mark, frequency) and is closed at the mid-values of the empty classes at each end. A less-than ogive plots running totals at upper boundaries and rises; a more-than ogive plots them at lower boundaries and falls. They cross where half the values lie on each side.',
    'Classes 300–400 to 700–800: the polygon meets the axis at 250 and 850; the less-than ogive passes through (500, 17) when 17 workers earn below ₹ 500.',
    'Plotting a less-than ogive at the lower boundaries, or closing the polygon at the outer boundaries.',
  ),
  card(
    13,
    'c7',
    'Census or sample survey',
    'A census covers every unit; a sample survey studies a part chosen to stand for the whole. Sampling suits large populations, tight budgets and destructive tests; a census is needed when every unit must be listed or paid.',
    'Testing the life of bulbs needs a sample; preparing an electoral roll needs a census.',
    'Assuming a large population always calls for sampling, even when every unit must be listed.',
  ),
  card(
    14,
    'c7',
    'Errors and principles',
    'Sampling error arises only in sample surveys and falls as the sample grows. Non-sampling errors (asking, recording, processing, non-response) arise in both and are often larger in a census. Principles: statistical regularity, inertia of large numbers, optimisation, validity.',
    'Raising a sample from 300 to 1,200 households steadies the estimates (inertia of large numbers) but does not cure a biased method of selection.',
    'Thinking a census is free of every error.',
  ),
  card(
    15,
    'c8',
    'Methods of sampling',
    'Simple random: equal chance for every unit. Stratified: a sample from every stratum. Systematic: every k-th unit after a random start. Cluster: whole clusters chosen at random. Multistage: selection in stages. Purposive: chosen by judgement.',
    'Picking 10 villages at random and interviewing every household in them is cluster sampling; taking every 20th household after a random start is systematic.',
    'Calling cluster sampling stratified: stratified sampling draws from every group, cluster sampling takes a few groups in full.',
  ),
  card(
    16,
    'c8',
    'Counting samples and allocation',
    'From N units, samples of n: N^n with replacement (in order drawn), NCn without. Proportional allocation: stratum sample = n × stratum size ÷ N. Systematic interval k = N ÷ n; the m-th unit is r + (m − 1)k.',
    'From 9 units, samples of 3: 9^3 = 729 with replacement, 9C3 = 84 without. Strata of 1,200, 1,800 and 3,000 with a sample of 150 give 30, 45 and 75.',
    'Splitting a stratified sample equally among the strata instead of in proportion to their sizes.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

const hw = (n: number, s: Omit<McqSpec, 'id' | 'templateId'>): McqQuestion => mcq({ ...s, id: `hw:${T}:${String(n).padStart(2, '0')}`, templateId: HW });

const handwritten: Question[] = [
  hw(1, {
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Nandini studies the seasonal demand at Kaveri Traders using the monthly sales figures that the firm’s accountant compiled last year for its tax return. For Nandini’s study, these figures are:',
    conventions: [],
    hints: ['Who first collected the figures, and for what purpose?'],
    working: [['Who collected them?', 'The accountant compiled them last year for the tax return, not for Nandini’s study.']],
    explanation: 'Figures collected earlier by someone else for another purpose are secondary data for a later user, even when they come from the firm’s own records.',
    options: [
      'Primary data, because they come from the firm’s own records',
      'Primary data, because Nandini analyses them personally',
      'Secondary data, because they were collected earlier for another purpose',
      'Secondary data, because sales figures are always secondary',
    ],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the firm’s own records as primary data.', why: 'They were compiled for the tax return, so for Nandini’s study they are borrowed figures.', key: true },
      b: { mistake: 'Judged the data by who analyses them.', why: 'What matters is who collected the figures and for what purpose, not who studies them.' },
      d: { mistake: 'Gave the right kind of data for a wrong reason.', why: 'Sales figures noted first-hand for a study would be primary; these are secondary because they were collected earlier for another purpose.' },
    },
  }),
  hw(2, {
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Which of the following is a continuous variable?',
    conventions: [],
    hints: ['Is the characteristic counted, measured or described in words?'],
    working: [['Classify', 'Time is measured and can take any value within a range, so it is continuous.']],
    explanation: 'The time taken to serve a customer is measured and can take any value within a range: a continuous variable.',
    options: ['Number of bank accounts held by a family', 'Time taken to serve a customer at a counter', 'Mother tongue of a customer', 'Number of cheques returned unpaid in a month'],
    answer: 'b',
    errors: {
      a: { mistake: 'Picked a characteristic that is counted.', why: 'Accounts are counted in whole steps, so this is a discrete variable.', key: true },
      c: { mistake: 'Picked a quality that is not expressed in numbers.', why: 'Mother tongue is described in words: an attribute.' },
      d: { mistake: 'Picked a characteristic that is counted.', why: 'Cheques are counted in whole steps, so this is a discrete variable.' },
    },
  }),
  hw(3, {
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'In a table of the monthly sales of Ganga Fabrics by product, the product names are written down the left-hand side. What is this part of the table called?',
    conventions: [],
    hints: ['Row headings and column headings have different names.'],
    working: [['Name the part', 'Row headings down the left-hand side form the stub.']],
    explanation: 'The stub holds the row headings; the column headings across the top form the caption.',
    options: ['Stub', 'Caption', 'Body', 'Footnote'],
    answer: 'a',
    errors: {
      b: { mistake: 'Confused the stub with the caption.', why: 'The caption holds the column headings across the top.', key: true },
      c: { mistake: 'Called the headings the body.', why: 'The body holds the figures themselves.' },
      d: { mistake: 'Called the headings a footnote.', why: 'A footnote sits below the body and explains a particular item.' },
    },
  }),
  hw(4, {
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'A college in Udupi has 1,200 students, of whom 480 study commerce. In a pie chart of the students by stream, what is the angle of the commerce sector?',
    conventions: ['The whole circle, 360°, stands for all the students.'],
    hints: ['Angle = item ÷ total × 360°.'],
    working: [['Angle', '480 ÷ 1,200 × 360° = 0.4 × 360° = 144°']],
    explanation: 'Commerce is 40% of the students, and 40% of 360° is 144°.',
    options: ['40°', '72°', '216°', '144°'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave the percentage share as the angle.', why: 'Commerce is 40% of the students, but a pie chart shares out 360°, not 100.', key: true },
      b: { mistake: 'Shared out 180° instead of 360°.', why: 'A full circle has 360°.' },
      c: { mistake: 'Gave the angle of all the other streams together.', why: 'The question asks for the commerce sector alone.' },
    },
  }),
  hw(5, {
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'A distribution of marks has the inclusive classes 25–34, 35–44 and 45–54. What are the class mark and the width of the class 35–44?',
    conventions: ['The marks are whole numbers, and both limits belong to each class.'],
    hints: ['Class mark = (lower limit + upper limit) ÷ 2.', 'Find the width from the boundaries, 34.5 and 44.5.'],
    working: [
      ['Class mark', '(35 + 44) ÷ 2 = 39.5'],
      ['Width', '44.5 − 34.5 = 10'],
    ],
    explanation: 'The class runs from the boundary 34.5 to 44.5, so its middle is 39.5 and its width 10.',
    options: ['39.5 and 9', '39.5 and 10', '40 and 10', '44.5 and 10'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the width as the difference of the limits.', why: 'The class holds the 10 whole marks from 35 to 44; its boundaries are 10 apart.', key: true },
      c: { mistake: 'Took the middle of this lower limit and the next.', why: 'The class ends at 44, so its middle is (35 + 44) ÷ 2.' },
      d: { mistake: 'Gave the upper boundary as the class mark.', why: 'The class mark is the middle of the class.' },
    },
  }),
  hw(6, {
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'In a test, 8 students scored less than 30, 20 less than 40, 38 less than 50 and all 50 less than 60. Read from the less-than ogive the number who scored less than 45.',
    conventions: ['The ogive is drawn by joining the plotted points with straight lines, so the marks within a class are taken as spread evenly over it.'],
    hints: ['45 lies half-way through the class 40–50, which holds 38 − 20 = 18 students.'],
    working: [
      ['Class 40–50', '38 − 20 = 18 students'],
      ['Reading', '20 + 0.5 × 18 = 29'],
    ],
    explanation: 'On the segment from (40, 20) to (50, 38), the value 45 is half-way along, so the ogive reads 20 + 9 = 29.',
    options: ['20', '38', '29', '9'],
    answer: 'c',
    errors: {
      a: { mistake: 'Read only up to the start of the class.', why: 'Half of the 18 students in 40–50 also scored less than 45.' },
      b: { mistake: 'Counted the whole class.', why: 'Only the half of the class below 45 counts.', key: true },
      d: { mistake: 'Left out the students below 40.', why: 'The 20 students below 40 also scored less than 45.' },
    },
  }),
  hw(7, {
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'A frequency table has the classes 0–10 (12 members), 10–20 (18), 20–40 (30) and 40–70 (21). The histogram shows heights per class width of 10. What is the height of the bar for 20–40?',
    conventions: ['Classes include the lower limit and exclude the upper limit.', 'In the histogram the area of each bar is in proportion to the class frequency.'],
    hints: ['Height = frequency × 10 ÷ class width.'],
    working: [['Height', '30 × 10 ÷ 20 = 15']],
    explanation: 'The class 20–40 is twice the standard width, so its 30 members are drawn to a height of 15.',
    options: ['15', '30', '60', '1.5'],
    answer: 'a',
    errors: {
      b: { mistake: 'Drew the bar to the class frequency.', why: 'With unequal classes the area, not the height, must match the frequency.', key: true },
      c: { mistake: 'Multiplied by the width ratio instead of dividing.', why: 'A wider class spreads its members over more width, so its bar is lower.' },
      d: { mistake: 'Gave the frequency per single unit, not per 10.', why: 'The heights are per class width of 10.' },
    },
  }),
  hw(8, {
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'Which statement about a sample survey, compared with a census of the same population, is correct?',
    conventions: [],
    hints: ['Separate sampling error from errors of asking, recording and processing.'],
    working: [['The correct statement', 'A sample survey has sampling error, but with fewer people handling the data its non-sampling errors are often smaller.']],
    explanation: 'Sampling error comes from studying a part, so only the sample survey has it; non-sampling errors arise in both, and are often larger in a census.',
    options: [
      'It is free of non-sampling errors.',
      'It always gives the exact population values.',
      'It cannot be used when testing destroys the item.',
      'It has sampling error, but its non-sampling errors are often smaller.',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought a sample survey has no errors of collection.', why: 'Mistakes in asking, recording and processing can arise in any enquiry.', key: true },
      b: { mistake: 'Took a sample estimate as exact.', why: 'A sample stands for the whole but carries sampling error.' },
      c: { mistake: 'Reversed the rule on destructive testing.', why: 'Destructive testing is exactly where a sample is the only choice.' },
    },
  }),
  hw(9, {
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'A district’s farms are grouped as small (1,200 farms), medium (1,800) and large (3,000). A stratified sample of 150 farms is drawn with proportional allocation. How many medium farms are in the sample?',
    conventions: ['Under proportional allocation each stratum’s sample is in proportion to the stratum’s size.'],
    hints: ['Sample from a stratum = 150 × stratum size ÷ 6,000.'],
    working: [
      ['Population', '1,200 + 1,800 + 3,000 = 6,000'],
      ['Medium farms', '150 × 1,800 ÷ 6,000 = 45'],
    ],
    explanation: 'The medium farms are 30% of the population, so they get 30% of the sample of 150: 45.',
    options: ['30', '45', '50', '75'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used the size of the small stratum.', why: '1,200 is the number of small farms; the medium stratum has 1,800.' },
      c: { mistake: 'Split the sample equally among the strata.', why: 'Proportional allocation gives larger strata larger samples.', key: true },
      d: { mistake: 'Used the size of the large stratum.', why: '3,000 is the number of large farms; the medium stratum has 1,800.' },
    },
  }),
  hw(10, {
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'How many different simple random samples of 3 units can be drawn without replacement from a population of 9 units?',
    conventions: ['A sample is counted once whatever the order in which its units are drawn.'],
    hints: ['Count the selections of 3 from 9.'],
    working: [['Count', '9C3 = (9 × 8 × 7) ÷ (3 × 2 × 1) = 84']],
    explanation: 'Without replacement a sample is a selection of 3 different units from 9: 9C3 = 84.',
    options: ['729', '504', '84', '27'],
    answer: 'c',
    errors: {
      a: { mistake: 'Allowed a unit to be drawn more than once.', why: '9^3 = 729 counts samples drawn with replacement.', key: true },
      b: { mistake: 'Counted the order of drawing.', why: '9 × 8 × 7 = 504 counts each set of 3 six times.' },
      d: { mistake: 'Multiplied the number of units by the sample size.', why: 'The count is the number of selections of 3 from 9.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a wage survey'),
  cardsLevel(T, 2, 'Cards: data, tables, graphs and samples'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: [
      'Q19.primary-or-secondary',
      'Q19.collection-method',
      'Q19.variable-type',
      'Q19.classification-type',
      'Q19.table-part',
      'Q19.diagram-choice',
      'Q19.census-or-sample',
      'Q19.sampling-terms',
      'Q19.sampling-method',
    ],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First figures', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Frequency tables and graphs', 10, 0.7, {
    templateIds: [
      'Q19.pie-sector-value',
      'Q19.percentage-bar-top',
      'Q19.class-boundaries',
      'Q19.cumulative-frequency',
      'Q19.frequency-from-cumulative',
      'Q19.histogram-unequal-height',
      'Q19.polygon-ends',
      'Q19.ogive-point',
      'Q19.tf-tables',
      'Q19.tf-graphs',
    ],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Sampling at work', 10, 0.7, {
    templateIds: [
      'Q19.collection-method-suits',
      'Q19.variable-match',
      'Q19.errors-statement',
      'Q19.sampling-principle',
      'Q19.stratified-allocation',
      'Q19.systematic-sample',
      'Q19.tf-sampling',
    ],
    handwrittenIds: hwIds(8, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(7, 10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 9),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Primary data', definition: 'Data collected first-hand by the investigator for the enquiry in hand.' },
  { term: 'Secondary data', definition: 'Data collected earlier by someone else for another purpose, and used again.' },
  { term: 'Attribute', definition: 'A characteristic described in words rather than measured or counted, such as blood group.' },
  { term: 'Discrete variable', definition: 'A variable that is counted and moves in whole steps, such as the number of rooms.' },
  { term: 'Continuous variable', definition: 'A variable that is measured and can take any value within a range, such as weight.' },
  { term: 'Stub', definition: 'The row headings of a table, down its left-hand side.' },
  { term: 'Caption', definition: 'The column headings of a table, across the top of the columns.' },
  { term: 'Class boundary', definition: 'The point where two classes meet; for inclusive classes, a limit moved by half the gap between classes.' },
  { term: 'Class mark', definition: 'The mid-value of a class: half the sum of its lower and upper limits.' },
  { term: 'Frequency density', definition: 'Class frequency divided by class width; the height of a histogram bar when widths are unequal.' },
  { term: 'Ogive', definition: 'The graph of cumulative frequencies against class boundaries, less-than or more-than.' },
  { term: 'Census', definition: 'An enquiry that collects information from every unit of the population.' },
  { term: 'Sampling frame', definition: 'A complete list of the units of the population, from which a sample is drawn.' },
  { term: 'Parameter', definition: 'A measure that describes the population, such as the population mean.' },
  { term: 'Statistic', definition: 'A measure worked out from the sample observations, such as the sample mean.' },
  { term: 'Sampling error', definition: 'The difference between a sample result and the population value that comes from studying only a part.' },
  { term: 'Non-sampling error', definition: 'An error in asking, recording, processing or non-response, which can arise in a census or a sample survey.' },
  { term: 'Stratified sampling', definition: 'Splitting the population into groups that are alike within themselves and drawing a sample from every group.' },
  { term: 'Systematic sampling', definition: 'Taking every k-th unit of a list after a random start.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U13',
    unitTitle: 'Statistical Description of Data and Sampling',
    title: 'Statistical description of data and sampling',
    summary:
      'How statistical data are collected, classified and presented: primary and secondary data, attributes and variables, the parts of a table, line, bar and pie diagrams, frequency distributions with their histograms, polygons and ogives, and census against sampling, with the errors, principles and methods of sampling and the counts behind them.',
    order: 19,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
