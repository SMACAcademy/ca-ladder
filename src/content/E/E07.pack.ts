/**
 * E07 Theory of cost: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). The lesson follows one small firm from its cost concepts to a cost schedule and then to
 * the choice of a plant. Curves are described in words and tables. No figure here is a dated fact:
 * every number is an example, and every question is a one-mark MCQ.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E07';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Accounting and economic costs',
    oneLiner: 'Accounting cost is what is paid out; economic cost adds the implicit cost of the owner’s own resources, normal profit included.',
    links: ['c2'],
  },
  {
    id: 'c2',
    title: 'Pairs of cost concepts',
    oneLiner: 'Outlay and opportunity, direct and indirect, incremental and sunk, historical and replacement, private and social.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Cost function and cost behaviour',
    oneLiner: 'The cost function links cost to output; costs are fixed, variable, semi-variable or stair-step, and the long run makes all costs variable.',
    links: ['c2', 'c4', 'c7'],
  },
  {
    id: 'c4',
    title: 'Total and average costs',
    oneLiner: 'TC = TFC + TVC, and each average is a total divided by output, so ATC = AFC + AVC.',
    links: ['c3', 'c5', 'c6'],
  },
  {
    id: 'c5',
    title: 'Marginal cost',
    oneLiner: 'The addition to total cost from one more unit; it depends only on variable cost and mirrors marginal product.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Shapes and the MC and AC relation',
    oneLiner: 'AFC falls throughout, while AVC, ATC and MC are U-shaped; MC below AC pulls it down, MC above AC pushes it up.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c7',
    title: 'Long-run average cost',
    oneLiner: 'The envelope of the plant curves: the least cost of each output when every input can change, used to plan the size of plant.',
    links: ['c3', 'c8', 'c9'],
  },
  {
    id: 'c8',
    title: 'Internal economies of scale',
    oneLiner: 'Savings from the firm’s own growth (technical, managerial, commercial, financial, risk-bearing), which turn into diseconomies past a limit.',
    links: ['c7', 'c9'],
  },
  {
    id: 'c9',
    title: 'External economies of scale',
    oneLiner: 'Gains to all firms from the growth of the industry; external diseconomies come from crowding and dearer inputs.',
    links: ['c7', 'c8'],
  },
];

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E07:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A shop’s revenue for the year is ₹ 9,00,000 and its paid-out costs are ₹ 6,50,000. Its owner could earn ₹ 3,00,000 a year in a job, and that is the only implicit cost. What is the economic profit or loss?' },
    conventions: [],
    hints: ['Economic cost is the paid-out cost plus the implicit cost.'],
    working: [
      { title: 'Economic cost', text: '₹ 6,50,000 + ₹ 3,00,000 = ₹ 9,50,000' },
      { title: 'Result', text: '₹ 9,00,000 − ₹ 9,50,000 = a loss of ₹ 50,000' },
    ],
    explanation: 'The accounting profit of ₹ 2,50,000 does not cover the ₹ 3,00,000 the owner gives up, so there is an economic loss of ₹ 50,000.',
    options: [
      { id: 'a', text: 'A profit of ₹ 2,50,000' },
      { id: 'b', text: 'A loss of ₹ 50,000' },
      { id: 'c', text: 'A profit of ₹ 50,000' },
      { id: 'd', text: 'A loss of ₹ 3,00,000' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Stopped at the accounting profit.', why: 'The salary the owner gives up is an implicit cost and has to be deducted too.', key: true },
      { value: 'c', mistake: 'Subtracted revenue from cost and kept the answer as a profit.', why: 'Economic cost is more than revenue, so the ₹ 50,000 is a loss.' },
      { value: 'd', mistake: 'Took the implicit cost alone as the loss.', why: 'The implicit cost is set against the accounting profit, not reported alone.' },
    ],
  },
  {
    id: 'lesson:E07:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'At 30 units a firm’s average total cost is ₹ 200. Unit 31 has a marginal cost of ₹ 170, higher than the ₹ 150 for unit 30. What happens to average total cost at 31 units?' },
    conventions: [],
    hints: ['Compare the next unit with the average so far.'],
    working: [{ title: 'Compare', text: 'Unit 31 costs ₹ 170, which is below the average of ₹ 200, so it pulls the average down.' }],
    explanation: 'Marginal cost is rising, but it is still below average total cost, so the average falls.',
    options: [
      { id: 'a', text: 'It rises, because marginal cost is rising' },
      { id: 'b', text: 'It stays the same, because fixed cost does not change' },
      { id: 'c', text: 'It falls, because marginal cost is below average total cost' },
      { id: 'd', text: 'It rises, because marginal cost is above average total cost' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Thought a rising marginal cost means a rising average.', why: 'What matters is whether marginal cost is above or below the average, not which way it is moving.', key: true },
      { value: 'b', mistake: 'Looked only at fixed cost.', why: 'Average total cost also depends on the cost of the next unit.' },
      { value: 'd', mistake: 'Misread the figures.', why: 'Marginal cost of ₹ 170 is below the average of ₹ 200.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**What does a jar of pickle really cost?**',
      'Kavya makes pickle in Palakkad, in a shed the family owns. The unit pays for mangoes, oil, jars and the wages of two helpers. The accounts show all of this, and they show a healthy profit.',
      '',
      'But Kavya left a job to run the unit, the shed could be let out, and the family’s savings could be earning interest. None of that appears in the accounts, yet all of it is given up.',
      '',
      'So cost means more than money paid. Which cost matters depends on the question being asked: what was paid, what was given up, what can still be avoided, and what one more jar will add.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Cost concepts in pairs',
      head: ['Concept', 'Meaning', 'At the pickle unit'],
      rows: [
        ['Explicit (accounting) cost', 'Payments to outsiders, recorded in the accounts', 'Wages, mangoes, jars'],
        ['Implicit cost', 'What the owner’s own resources could earn elsewhere, including normal profit', 'The salary Kavya gave up'],
        ['Outlay cost', 'An actual spending of funds', 'Cash paid for oil'],
        ['Opportunity cost', 'The value of the next best alternative given up', 'The best rent the shed could fetch'],
        ['Direct cost', 'Readily traced to a product or process', 'Mangoes used for mango pickle'],
        ['Indirect cost', 'Not easily traced to one product', 'Cleaning of the whole shed'],
        ['Incremental cost', 'The additional cost of a decision', 'Extra spending on a new lime pickle'],
        ['Sunk cost', 'Incurred once and for all, and not recoverable', 'A label design that was thrown away'],
        ['Historical cost', 'What was paid in the past for an asset', 'What the mixer cost when it was bought'],
        ['Replacement cost', 'What it costs now to replace an asset', 'Today’s price of a new mixer'],
        ['Private cost', 'Incurred or provided for by the firm', 'All the unit’s own costs'],
        ['Social cost', 'Private cost plus external cost, borne by society', 'Those costs plus the harm from its waste water'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why a profit in the accounts can be a loss in economics**',
      'Revenue that just covers explicit and implicit costs gives zero economic profit, and the owner then earns exactly normal profit, which is part of implicit cost. Only what is left above that is economic (abnormal) profit.',
      'That is why economic cost guides decisions: it asks whether the owner’s resources are doing better here than in their next best use.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'One week’s cost schedule',
    md: 'Costs are in rupees and output is in batches. The shed and its equipment cost ₹ 300 a week whatever the output, so total fixed cost is ₹ 300, and it stays there even at zero output. Marginal cost falls while the helpers get into their stride, then rises as they crowd the small shed.',
    table: {
      head: ['Output', 'TFC', 'TVC', 'TC', 'AFC', 'AVC', 'ATC', 'MC'],
      rows: [
        ['0', '300', '0', '300', '—', '—', '—', '—'],
        ['1', '300', '100', '400', '300', '100', '400', '100'],
        ['2', '300', '180', '480', '150', '90', '240', '80'],
        ['3', '300', '240', '540', '100', '80', '180', '60'],
        ['4', '300', '320', '620', '75', '80', '155', '80'],
        ['5', '300', '440', '740', '60', '88', '148', '120'],
        ['6', '300', '600', '900', '50', '100', '150', '160'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Reading the schedule, curve by curve',
    steps: [
      { title: 'Cost function', md: 'A cost function relates cost to output and to its other determinants, such as factor prices and technology. It comes from the production function and the market supply of inputs. There is a short-run function, with some factors fixed, and a long-run one, with all factors variable.' },
      { title: 'Kinds of cost', md: 'In the short run, a fixed cost stays the same at every output within a capacity, and a variable cost changes with output. A semi-variable cost has a fixed part and a variable part, like a bill with a set charge plus a rate for use. A stair-step cost stays flat over a range of output and then jumps, as when one more helper is needed.' },
      { title: 'Totals', md: 'TC = TFC + TVC. Described as curves, TFC is a horizontal line, TVC starts from the origin and rises, gently at first and then more steeply, and TC has the same slope as TVC at every output, always ₹ 300 above it.' },
      { title: 'Averages', md: 'AFC = TFC ÷ Q falls at every step and can never reach zero. AVC = TVC ÷ Q falls, reaches a minimum and rises. ATC = TC ÷ Q = AFC + AVC, and it is U-shaped too.' },
      { title: 'Marginal cost', md: 'MC = change in TC ÷ change in Q. It is ₹ 60 for batch 3 and ₹ 80 for batch 4. Fixed cost does not change with output, so it plays no part in MC. MC is lowest at the point of inflexion of the TC curve.' },
      { title: 'MC and production', md: 'While marginal product rises, each batch needs fewer extra inputs and MC falls. When marginal product falls, MC rises. Batch 4 is where diminishing returns begin to show.' },
      { title: 'MC and ATC together', md: 'Up to batch 5, MC is below ATC and ATC falls, even though MC has begun to rise. Batch 6 costs ₹ 160, above the ATC of ₹ 148, so ATC turns up. MC meets ATC at the lowest point of ATC, and meets AVC at the lowest point of AVC.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why average cost can fall while marginal cost rises**',
      'An average moves according to how the new figure compares with it, not according to which way the new figure is moving. A batter averaging 50 who scores 30 and then 40 is improving from innings to innings, but both scores still pull the average down.',
      'So MC below AC means AC falling, MC above AC means AC rising, and MC equal to AC means AC is at its lowest.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'text',
    md: [
      '**The long run: choosing a plant**',
      'In the short run the unit is tied to its shed. In the long run every input can change, so Kavya can choose a plant of any size. A firm operates in the short run and plans for the long run.',
      '',
      'Each size of plant has its own short-run average cost curve, or plant curve. The long-run average cost (LAC) of an output is the lowest cost at which it can be made, so LAC is an envelope that supports the plant curves from below. It is also called the planning curve.',
      '',
      'LAC touches each plant curve, but not at that plant’s lowest point, except at the optimum output. Where LAC is falling it touches the falling part of a plant curve, and where LAC is rising it touches the rising part. The traditional LAC is a flattened U because of returns to scale, not because of variable proportions. Many modern firms are found to have an L-shaped curve, where unit cost does not rise even at large outputs.',
      '',
      'Internal economies come from the firm’s own expansion and are available to that firm alone. External economies come from the expansion of the whole industry and reach its firms whatever their own output. Past a limit, each can turn into a diseconomy.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Why unit cost changes with scale',
      head: ['Source', 'Economies', 'Diseconomies'],
      rows: [
        ['Internal: technical', 'Specialised machinery, division of labour, linked processes', 'Bigger plant becomes hard to control and coordinate'],
        ['Internal: managerial', 'Specialist managers, decentralised decisions', 'Red tape, long lines of communication, delays'],
        ['Internal: commercial', 'Bulk buying, cheaper advertising per unit, sale of by-products', 'Marketing overheads rise more than in proportion'],
        ['Internal: financial', 'Better security, investor confidence, cheaper capital', 'Greater dependence on outside finance raises its cost'],
        ['Internal: risk-bearing', 'A diverse range of products withstands ups and downs', 'Diversification can add to disturbances'],
        ['External: from the industry', 'Cheaper inputs, new technical knowledge, skilled labour, ancillary industries, better transport and marketing, cheap information', 'Dearer factors, higher transport, marketing and pollution control costs, limits from location policy'],
      ],
    },
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E07.card-${String(n).padStart(2, '0')}`,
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
    'Accounting (explicit) cost',
    'Payments and charges made to the suppliers of productive factors: wages, materials, fuel, rent on hired premises and interest on borrowed money. They are recorded in the accounts.',
    'A bakery pays ₹ 40,000 in wages and ₹ 15,000 in shop rent in a month; both are explicit costs.',
    'Thinking the interest on the owner’s own money is an accounting cost.',
  ),
  card(
    2,
    'c1',
    'Implicit cost',
    'The cost of factors the owner provides and uses in the business: the return that own capital, own work and own premises could earn in their next best use. Normal profit is part of implicit cost.',
    'An owner who could earn ₹ 6 lakh a year in a job has an implicit cost of ₹ 6 lakh for running the business.',
    'Thinking no payment means no cost.',
  ),
  card(
    3,
    'c1',
    'Economic cost and economic profit',
    'Economic cost = explicit cost + implicit cost. Revenue equal to economic cost gives zero economic profit, which means normal profit. Anything above it is economic (abnormal) profit.',
    'Revenue ₹ 20 lakh, explicit cost ₹ 14 lakh, implicit cost ₹ 4 lakh: accounting profit is ₹ 6 lakh and economic profit is ₹ 2 lakh.',
    'Treating accounting profit as economic profit.',
  ),
  card(
    4,
    'c2',
    'Opportunity cost',
    'The value of the next best alternative given up by a choice. It is the best one forgone, not all of them added up, and in general it is not recorded in the accounts.',
    'A plot could earn ₹ 2 lakh as a car park or ₹ 3 lakh as a market. If it is used for a school, the opportunity cost is ₹ 3 lakh, not ₹ 5 lakh.',
    'Adding up all the alternatives given up.',
  ),
  card(
    5,
    'c2',
    'Sunk cost and incremental cost',
    'A sunk cost has been incurred once and for all and cannot be recovered, so it should not affect a decision. An incremental cost is the additional cost that a decision brings. Sunk costs also act as a barrier to entry.',
    'A firm has spent ₹ 5 lakh on a failed trial, and finishing will cost ₹ 2 lakh and bring ₹ 3 lakh. Finishing adds ₹ 1 lakh, so the ₹ 5 lakh plays no part.',
    'Letting money already spent decide what to do next.',
  ),
  card(
    6,
    'c2',
    'Direct and indirect costs',
    'A direct cost is readily traced to a particular product, process or plant. An indirect cost is not easily traced to one of them, such as a common cost that benefits all products. Whether a cost is direct depends on the purpose of the calculation.',
    'The leather in a pair of shoes is direct to that product. The factory’s security contract is indirect to it.',
    'Thinking an overhead can never be direct; it can be direct to a department.',
  ),
  card(
    7,
    'c2',
    'Historical, replacement, private and social costs',
    'Historical cost is what was paid in the past for an asset, and replacement cost is what it costs to replace it now; rising prices push replacement cost above historical cost. Private cost is what the firm incurs or provides for; social cost is private cost plus external cost.',
    'A chemical plant’s own bills are its private cost. Adding the harm to the river downstream gives the social cost.',
    'Leaving external costs out of social cost, or thinking social cost replaces private cost.',
  ),
  card(
    8,
    'c3',
    'Cost function',
    'The relation between cost and its determinants: output, factor prices, technology, capacity use and the time period. It is obtained from the production function and the market supply of inputs, and it is either short-run or long-run.',
    'If a firm’s workers become more productive at the same wage, its cost function shifts down, since each unit needs less labour.',
    'Mixing it up with the production function, which is in physical terms.',
  ),
  card(
    9,
    'c3',
    'Fixed, variable, semi-variable and stair-step costs',
    'A fixed cost does not change with output within a capacity. A variable cost changes with output and is zero at zero output. A semi-variable cost has a fixed part and a variable part. A stair-step cost stays flat over a range of output, then jumps to a higher level.',
    'Rent is fixed, raw material is variable, a hired forklift with a monthly charge plus an hourly charge is semi-variable, and one more instructor for each 40 students is stair-step.',
    'Thinking every wage is variable; a watchman’s wage is fixed.',
  ),
  card(
    10,
    'c3',
    'Shut-down and programmed fixed costs',
    'Fixed costs can be avoided only when operations are closed completely. Some costs go on even after operations are suspended, such as storing old machines; these are shut-down costs. Costs that depend on management’s discretion, such as advertising, are programmed fixed costs.',
    'A closed mill still pays to store unsold looms, and a company decides each year how much to spend on advertising.',
    'Thinking a short stoppage ends fixed costs.',
  ),
  card(
    11,
    'c4',
    'TC, AFC, AVC and ATC',
    'TC = TFC + TVC. AFC = TFC ÷ Q, AVC = TVC ÷ Q and ATC = TC ÷ Q = AFC + AVC. So AFC = ATC − AVC, and the gap between ATC and AVC narrows as output grows.',
    'With TFC ₹ 600 and TVC ₹ 900 at 50 units: AFC ₹ 12, AVC ₹ 18, ATC ₹ 30.',
    'Using the same AFC at a new output. It is total fixed cost that stays the same.',
  ),
  card(
    12,
    'c5',
    'Marginal cost',
    'The addition to total cost from one more unit: MC = change in TC ÷ change in Q, or MCn = TCn − TCn−1. Fixed cost plays no part in it, because fixed cost does not change with output.',
    'Total cost goes from ₹ 900 at 20 units to ₹ 1,140 at 25 units, so MC is ₹ 240 ÷ 5 = ₹ 48 a unit.',
    'Dividing total cost by output (that is ATC), or forgetting to divide by the change in output.',
  ),
  card(
    13,
    'c5',
    'Marginal cost and marginal product',
    'With input prices constant, MC moves opposite to marginal product. Rising marginal product means falling MC. When marginal product falls, diminishing returns set in and MC rises. So MC is U-shaped, and it is lowest at the point of inflexion of total cost.',
    'If each extra worker adds less output at the same wage, each extra unit of output costs more.',
    'Looking for diminishing returns where ATC turns up. They show first in MC.',
  ),
  card(
    14,
    'c6',
    'Short-run cost curves in words',
    'TFC is a horizontal line. TVC starts from the origin, and rises first at a decreasing and then at an increasing rate. TC has the same slope as TVC, a constant distance above it. AFC falls throughout without touching the axis. AVC, ATC and MC are U-shaped.',
    'At 10 units with TFC ₹ 500, AFC is ₹ 50; at 100 units it is ₹ 5; at a very large output it is tiny but still above zero.',
    'Thinking AFC is U-shaped, or that it can reach zero.',
  ),
  card(
    15,
    'c6',
    'Marginal cost and average cost',
    'When MC is below AC, AC falls. When MC is above AC, AC rises. When MC equals AC, AC is at its lowest. MC cuts AC from below at that lowest point. The direction of MC does not decide the direction of AC.',
    'ATC ₹ 200, and the next unit costs ₹ 170 after one that cost ₹ 150: MC is rising, yet ATC falls.',
    'Thinking AC must rise whenever MC rises.',
  ),
  card(
    16,
    'c7',
    'Long-run average cost (LAC) curve',
    'The least possible cost per unit of each output when all inputs can vary. It is the envelope of the plant curves, supporting them from below, and it is called the planning curve because it guides the choice of plant.',
    'If 500 units cost ₹ 80 each on a small plant, ₹ 66 on a middle one and ₹ 74 on a large one, LAC at 500 units is ₹ 66.',
    'Thinking LAC passes through the lowest point of every plant curve. It does so only at the optimum output.',
  ),
  card(
    17,
    'c7',
    'Shape of the LAC curve',
    'The traditional LAC is a flattened U: it falls with increasing returns to scale and rises with decreasing returns, because of economies and then diseconomies of scale. With technology changing, many modern firms show an L-shaped curve that does not rise over a large range.',
    'A cement maker’s unit cost falls as it grows, and then stays about level even at very large output: an L-shaped curve.',
    'Explaining the U of the long-run curve by the law of variable proportions, which needs a fixed factor.',
  ),
  card(
    18,
    'c8',
    'Internal economies of scale',
    'Savings that come from the firm’s own expansion and are available to it alone. The kinds are technical, managerial, commercial, financial and risk-bearing.',
    'A large textile group gets bank credit at a lower rate than small mills (financial), and places bulk orders for yarn at a discount (commercial).',
    'Calling a bulk discount external because the supplier is outside the firm.',
  ),
  card(
    19,
    'c8',
    'Internal diseconomies of scale',
    'Beyond a certain size, the sources of saving turn into higher cost: control and coordination become hard, communication slows and bureaucracy grows, marketing overheads and the cost of raising finance rise more than in proportion, and risk may increase.',
    'A company with nine layers of approval takes weeks over a routine decision, and its cost per unit creeps up.',
    'Thinking bigger is always cheaper.',
  ),
  card(
    20,
    'c9',
    'External economies and diseconomies',
    'They accrue to firms from the expansion of the whole industry, whatever an individual firm’s own output. Economies: cheaper inputs, technical progress, skilled labour, ancillary industries, better transport and marketing, and cheap information. Diseconomies: dearer factors, crowding costs and location limits.',
    'When a town’s brassware units multiply, a polishing unit opens nearby and every firm’s cost falls. If they crowd further, the wages of skilled workers are bid up.',
    'Crediting an industry-wide gain to one firm’s own growth.',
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
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'Which of these cost curves is never U-shaped?',
    hints: ['One cost spreads a fixed total over more and more units.'],
    working: [['Reasoning', 'Total fixed cost is constant, so its average falls at every output and never turns up.']],
    explanation: 'Average fixed cost falls throughout, so it is not U-shaped. Average variable, average total and marginal cost all fall and then rise.',
    options: ['Marginal cost', 'Average variable cost', 'Average fixed cost', 'Average total cost'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought marginal cost keeps rising.', why: 'Marginal cost falls first, while marginal product rises, so it is U-shaped.' },
      b: { mistake: 'Thought average variable cost keeps falling.', why: 'Average variable cost falls, reaches a minimum and rises.', key: true },
      d: { mistake: 'Thought average total cost keeps falling.', why: 'Rising average variable cost in the end outweighs falling average fixed cost.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Normal profit is',
    hints: ['Think of what an owner must earn to stay in this line of business.'],
    working: [['Recall', 'Normal profit is what the owner’s resources could earn elsewhere, so it is counted in implicit cost.']],
    explanation: 'Normal profit is part of implicit cost, so a firm that just covers its economic cost earns normal profit and zero economic profit.',
    options: ['part of implicit cost', 'the same as accounting profit', 'the profit left after economic costs', 'part of explicit cost'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took accounting profit for normal profit.', why: 'Accounting profit is before implicit costs, and it can be much more or less than normal profit.', key: true },
      c: { mistake: 'Described economic profit instead.', why: 'What is left after economic cost is economic (abnormal) profit, over and above normal profit.' },
      d: { mistake: 'Thought normal profit is paid to outsiders.', why: 'Nothing is paid out; it is a return to the owner’s own resources.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'In the long run,',
    hints: ['Ask which factors can be changed given enough time.'],
    working: [['Recall', 'The long run is the period in which the quantities of all factors can be varied.']],
    explanation: 'All factors can be varied in the long run, so all costs are variable.',
    options: ['all costs are fixed', 'plant size cannot change', 'only labour can be varied', 'all costs are variable'],
    answer: 'd',
    errors: {
      a: { mistake: 'Reversed the idea of the long run.', why: 'It is the period in which everything can change.' },
      b: { mistake: 'Described the short run.', why: 'A fixed plant is the mark of the short run.', key: true },
      c: { mistake: 'Described the short run.', why: 'Only in the short run are some inputs held fixed.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'At an output of 40 units, a firm’s average total cost is ₹ 75 and its average variable cost is ₹ 50. What is its total fixed cost?',
    hints: ['AFC = ATC − AVC.', 'TFC = AFC × output.'],
    working: [
      ['Average fixed cost', '₹ 75 − ₹ 50 = ₹ 25'],
      ['Total fixed cost', '₹ 25 × 40 = ₹ 1,000'],
    ],
    explanation: 'The gap between ATC and AVC is AFC, ₹ 25, so total fixed cost is ₹ 1,000.',
    options: ['₹ 25', '₹ 1,000', '₹ 2,000', '₹ 3,000'],
    answer: 'b',
    errors: {
      a: { mistake: 'Stopped at average fixed cost.', why: 'The ₹ 25 is per unit; the question asks for the total.', key: true },
      c: { mistake: 'Multiplied average variable cost by output.', why: 'That is total variable cost.' },
      d: { mistake: 'Multiplied average total cost by output.', why: 'That is total cost.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Which of these does a change in the firm’s total fixed cost leave unchanged?',
    hints: ['Fixed cost is the same at every output. Which cost compares two outputs?'],
    working: [['Reasoning', 'Marginal cost is the step in total cost between two outputs; the fixed cost is in both totals, so it cancels out.']],
    explanation: 'Marginal cost is independent of fixed cost; total cost, average total cost and average fixed cost all change.',
    options: ['Marginal cost', 'Average total cost', 'Total cost', 'Average fixed cost'],
    answer: 'a',
    errors: {
      b: { mistake: 'Thought fixed cost plays no part in average total cost.', why: 'ATC = AFC + AVC, so a higher fixed cost raises it.', key: true },
      c: { mistake: 'Thought total cost leaves out fixed cost.', why: 'TC = TFC + TVC.' },
      d: { mistake: 'Thought the average of a cost need not change with it.', why: 'AFC is TFC ÷ output, so it moves with TFC.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'A firm’s total cost is ₹ 2,400 at 30 units and ₹ 3,000 at 40 units. What is the marginal cost per unit over this range?',
    hints: ['Marginal cost = change in total cost ÷ change in output.'],
    working: [['Marginal cost', '(₹ 3,000 − ₹ 2,400) ÷ (40 − 30) = ₹ 600 ÷ 10 = ₹ 60']],
    explanation: 'Total cost rises by ₹ 600 for 10 more units, so marginal cost is ₹ 60 a unit.',
    options: ['₹ 15', '₹ 60', '₹ 75', '₹ 600'],
    answer: 'b',
    errors: {
      a: { mistake: 'Divided the change in cost by the whole output.', why: '₹ 600 ÷ 40 = ₹ 15, but the change in cost goes with the change in output.' },
      c: { mistake: 'Worked out average total cost at 40 units.', why: '₹ 3,000 ÷ 40 = ₹ 75 is the average, not the marginal cost.' },
      d: { mistake: 'Did not divide by the change in output.', why: 'The ₹ 600 is for 10 units, not for one.', key: true },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Which statement about marginal cost (MC) and average total cost (ATC) is correct?',
    hints: ['Compare the levels of the two, not the direction of MC.'],
    working: [['Rule', 'MC above ATC pushes ATC up, MC below ATC pulls it down, and MC equals ATC at the lowest point of ATC.']],
    explanation: 'When ATC is rising, MC must be above it. That is a statement about their levels, and it is the only one of the four that always holds.',
    options: ['When ATC is rising, MC is above ATC.', 'When ATC is rising, MC must be falling.', 'When ATC is falling, MC must be falling.', 'ATC cuts MC at the lowest point of MC.'],
    answer: 'a',
    errors: {
      b: { mistake: 'Thought the two always move in opposite directions.', why: 'While ATC is rising, MC lies above it, and on the U-shaped curves it is rising too.' },
      c: { mistake: 'Thought ATC follows the direction of MC.', why: 'ATC can fall while MC rises, as long as MC is still below ATC.', key: true },
      d: { mistake: 'Swapped which curve is cut at its lowest point.', why: 'MC cuts ATC at the lowest point of ATC.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'Why is the long-run average cost curve called the planning curve?',
    hints: ['Think of what the firm decides before it builds anything.'],
    working: [['Reasoning', 'Before building, all inputs can vary, and the curve shows the plant that gives the least cost for each planned output.']],
    explanation: 'The firm uses it to choose the plant for the output it plans to produce, and then operates on that plant’s short-run curve.',
    options: [
      'It shows the output a firm must produce each year.',
      'It helps the firm choose the size of plant for a planned output at the least cost.',
      'It shows how to plan the use of a plant that is already built.',
      'It is drawn through the lowest point of every plant curve.',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Took a cost curve for an output target.', why: 'The curve shows least cost for each output; it does not set the output.' },
      c: { mistake: 'Thought it applies to a plant already built.', why: 'Once the plant is built, the firm works on the short-run curve.', key: true },
      d: { mistake: 'Thought the envelope passes through the lowest points.', why: 'It touches a plant curve at its lowest point only at the optimum output.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'A large group finds that its advertising cost per unit falls as its sales grow. This is',
    hints: ['Advertising is part of selling.'],
    working: [['Match', 'Economies in buying, selling and advertising are commercial economies.']],
    explanation: 'It comes from the firm’s own size and concerns selling, so it is a commercial economy, which is internal.',
    options: ['an external economy', 'a commercial economy', 'a risk-bearing economy', 'a financial economy'],
    answer: 'b',
    errors: {
      a: { mistake: 'Thought any saving on a bought-in service is external.', why: 'The saving comes from the group’s own scale, not from the growth of the industry.', key: true },
      c: { mistake: 'Picked risk-bearing economies.', why: 'Those come from a diverse range of products that spreads risk.' },
      d: { mistake: 'Picked financial economies.', why: 'Those concern raising capital more cheaply.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'Which of these is an external economy of scale?',
    hints: ['Look for a gain that comes from the growth of the whole industry.'],
    working: [['Match', 'A pool of skilled labour develops from the growth of an industry in an area, and all its firms benefit.']],
    explanation: 'Development of skilled labour comes from the industry’s growth and helps all firms there; the other three come from the firm’s own size.',
    options: ['Bulk discounts on the firm’s own orders', 'Cheaper loans to a large firm', 'Development of a pool of skilled labour in the area', 'Specialist managers appointed by the firm'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took a commercial economy for an external one.', why: 'The discount comes from the firm’s own size.', key: true },
      b: { mistake: 'Took a financial economy for an external one.', why: 'The cheaper loan comes from the firm’s own size and security.' },
      d: { mistake: 'Took a managerial economy for an external one.', why: 'Appointing specialists is the firm’s own organisation.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c1',
    difficulty: 'complex',
    text: 'A firm’s accounting profit is ₹ 5,00,000. Its owner’s capital of ₹ 20,00,000 could earn 10% a year elsewhere, and the owner could earn ₹ 3,00,000 a year in a job. What is the economic profit?',
    hints: ['Deduct each implicit cost from the accounting profit.', 'The implicit cost of capital is the interest it could earn, not the capital.'],
    working: [
      ['Implicit cost', '10% of ₹ 20,00,000 + ₹ 3,00,000 = ₹ 2,00,000 + ₹ 3,00,000 = ₹ 5,00,000'],
      ['Economic profit', '₹ 5,00,000 − ₹ 5,00,000 = zero'],
    ],
    explanation: 'The accounting profit exactly covers the implicit costs, so economic profit is zero: the owner earns just normal profit.',
    options: ['₹ 5,00,000', '₹ 2,00,000', '₹ 3,00,000', 'Zero'],
    answer: 'd',
    errors: {
      a: { mistake: 'Stopped at the accounting profit.', why: 'Implicit costs have to be deducted too.', key: true },
      b: { mistake: 'Left out the interest forgone.', why: 'Deducting only the salary gives ₹ 2,00,000; the interest forgone is also an implicit cost.' },
      c: { mistake: 'Left out the salary given up.', why: 'Deducting only the interest gives ₹ 3,00,000; the salary given up is also an implicit cost.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'As output rises, the gap between average total cost and average variable cost',
    hints: ['ATC − AVC is one of the average costs.'],
    working: [['Reasoning', 'ATC − AVC = AFC, and AFC falls as output rises, so the gap narrows without ever closing.']],
    explanation: 'The gap is average fixed cost, which falls throughout but never reaches zero.',
    options: ['stays the same, because fixed cost is constant', 'narrows but never closes', 'widens, because variable cost rises', 'closes at the lowest point of average total cost'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the gap between the averages for the gap between the totals.', why: 'TC − TVC stays constant at TFC; the gap between the averages is AFC, which falls.', key: true },
      c: { mistake: 'Thought rising variable cost widens the gap.', why: 'Variable cost is in both averages, so it does not affect the gap.' },
      d: { mistake: 'Thought the two meet.', why: 'The gap is AFC, which never reaches zero.' },
    },
  }),
  hw({
    n: 13,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'A firm plans an output below the optimum. Which plant will it build, and how will it run it?',
    hints: ['Where the long-run curve is falling, which part of the plant curve does it touch?'],
    working: [['Reasoning', 'Below the optimum, the long-run curve touches the falling part of a plant curve, so that plant is used at less than its lowest-cost output.']],
    explanation: 'It builds the plant whose curve is tangent to the long-run curve at that output, and runs it below its full capacity.',
    options: [
      'The plant with the lowest cost in the whole industry, run at its lowest-cost output',
      'The plant that gives the least cost for this output, run below its lowest-cost output',
      'The plant that gives the least cost for this output, run beyond its lowest-cost output',
      'The largest plant available, because larger plants always cost less',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Thought a firm always runs a plant at that plant’s lowest point.', why: 'That happens only at the optimum output.', key: true },
      c: { mistake: 'Swapped the two sides of the optimum.', why: 'A plant is run beyond its lowest-cost output only above the optimum.' },
      d: { mistake: 'Thought bigger is always cheaper.', why: 'Smaller outputs are produced most cheaply with smaller plants.' },
    },
  }),
  hw({
    n: 14,
    conceptId: 'c9',
    difficulty: 'complex',
    text: 'New steel plants crowd into one region, and the wages of skilled welders there are bid up, raising every plant’s cost. This is',
    hints: ['Ask where the cause lies, and whether cost goes up or down.'],
    working: [['Reasoning', 'The cause is the growth of the industry acting on the labour market, outside any one plant, and it raises cost.']],
    explanation: 'A rise in factor prices from the expansion of an industry is an external diseconomy.',
    options: ['an internal diseconomy', 'an external economy', 'an external diseconomy', 'an internal economy'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought any rise in a firm’s cost is internal.', why: 'The cause is the industry’s growth, not one plant’s own size.', key: true },
      b: { mistake: 'Got the direction of the effect wrong.', why: 'Cost has gone up, so this is a diseconomy.' },
      d: { mistake: 'Got both the source and the direction wrong.', why: 'The cause is outside the plant, and cost has gone up.' },
    },
  }),
  hw({
    n: 15,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'A courier company has a van that it bought for ₹ 9,00,000 four years ago. A van of the same model would cost ₹ 12,00,000 today. It is deciding whether to replace the van. Which figure is the replacement cost, and which cost concept does the ₹ 9,00,000 show?',
    hints: ['One figure looks back to what was paid, and the other looks at what has to be paid now.'],
    working: [['Match', 'The ₹ 12,00,000 is what must be spent now, so it is the replacement cost. The ₹ 9,00,000 is what was paid in the past, so it is the historical cost.']],
    explanation: 'Replacement cost is ₹ 12,00,000 and the ₹ 9,00,000 is historical cost. Rising prices have pushed the first above the second.',
    options: [
      '₹ 9,00,000 is the replacement cost; ₹ 12,00,000 is the historical cost',
      '₹ 12,00,000 is the replacement cost; ₹ 9,00,000 is the incremental cost',
      '₹ 12,00,000 is the replacement cost; ₹ 9,00,000 is the opportunity cost',
      '₹ 12,00,000 is the replacement cost; ₹ 9,00,000 is the historical cost',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Swapped historical and replacement cost.', why: 'Historical cost looks back to what was paid; replacement cost is what must be spent now.', key: true },
      b: { mistake: 'Took a past payment for the cost of the decision.', why: 'An incremental cost comes from the decision being made now; the ₹ 9,00,000 was paid four years ago.' },
      c: { mistake: 'Took a past payment for an alternative given up.', why: 'Opportunity cost is the value of the next best alternative, not what was once paid.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what a jar of pickle really costs'),
  cardsLevel(T, 2, 'Cards: costs, curves and scale'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E07.explicit-or-implicit', 'E07.cost-term', 'E07.fixed-or-variable', 'E07.cost-curve-in-words', 'E07.long-run-term', 'E07.internal-or-external'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First cost schedules', 10, 0.7, {
    templateIds: ['E07.atc-from-schedule', 'E07.afc-at-new-output', 'E07.marginal-cost-from-total'],
    handwrittenIds: hwIds(4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Cost concepts at work', 10, 0.7, {
    templateIds: ['E07.economic-profit', 'E07.opportunity-cost-choice', 'E07.cost-concept-in-a-scene', 'E07.cost-behaviour-scene', 'E07.tf-short-and-long-run'],
    handwrittenIds: hwIds(15),
  }),
  questionLevel(T, 7, 'medium', 'Short-run figures and long-run plants', 10, 0.7, {
    templateIds: [
      'E07.avc-from-total-cost',
      'E07.marginal-cost-over-a-range',
      'E07.marginal-cost-from-averages',
      'E07.average-cost-after-next-unit',
      'E07.plant-choice',
      'E07.internal-economy-kind',
    ],
    handwrittenIds: hwIds(6, 7, 8, 9, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['complex'], handwrittenIds: hwIds(11, 12, 13, 14) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(7, 11) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Accounting (explicit) cost', definition: 'Payments made to the suppliers of factors, recorded in the accounts.' },
  { term: 'Implicit cost', definition: 'What the owner’s own resources could earn in their next best use, including normal profit.' },
  { term: 'Economic cost', definition: 'Explicit cost plus implicit cost.' },
  { term: 'Normal profit', definition: 'The return an owner needs to stay in the business; it is part of implicit cost.' },
  { term: 'Economic (abnormal) profit', definition: 'Revenue over and above explicit and implicit costs together.' },
  { term: 'Opportunity cost', definition: 'The value of the next best alternative given up.' },
  { term: 'Sunk cost', definition: 'A cost already incurred that cannot be recovered.' },
  { term: 'Incremental cost', definition: 'The additional cost that comes from a decision.' },
  { term: 'Social cost', definition: 'Private cost plus external cost: the total cost society bears for an activity.' },
  { term: 'Cost function', definition: 'The relation between cost and its determinants, such as output and factor prices.' },
  { term: 'Semi-variable cost', definition: 'A cost with a fixed part and a part that varies with output.' },
  { term: 'Stair-step cost', definition: 'A cost that stays flat over a range of output, then jumps to a higher level.' },
  { term: 'Marginal cost', definition: 'The addition to total cost from one more unit of output.' },
  { term: 'Plant curve', definition: 'Another name for a short-run average cost curve, drawn for one size of plant.' },
  { term: 'Envelope (planning) curve', definition: 'The long-run average cost curve, which supports the plant curves from below.' },
  { term: 'Optimum output', definition: 'The output at the lowest point of the long-run average cost curve.' },
  { term: 'Internal economies', definition: 'Savings from a firm’s own expansion, available to that firm alone.' },
  { term: 'External economies', definition: 'Gains to firms from the expansion of the whole industry.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U3',
    unitTitle: 'Theory of Production and Cost',
    title: 'Theory of cost',
    summary:
      'Accounting, economic and other cost concepts, the cost function, fixed, variable and other kinds of cost, short-run total, average and marginal costs and how they relate, the long-run average cost curve as the envelope of plant curves, and internal and external economies and diseconomies of scale.',
    order: 7,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
