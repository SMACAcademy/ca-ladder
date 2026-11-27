/**
 * E06 Theory of production: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Conventions: marginal product of a worker is the rise in total product from the row
 * before; average product is total product ÷ workers; stage 1 ends where marginal product equals
 * average product, stage 2 where marginal product is zero; MRTS of X for Y is the Y given up per
 * extra unit of X, reported as a positive number. Curves are given in words or tables.
 */
import { formatRupees } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E06';
const HW = 'hw';
const rs = formatRupees;

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'What production means',
    oneLiner: 'Production creates utility of form, place, time or personal service, and is meant for exchange; it is not the creation of matter.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c2',
    title: 'Land, labour and their rewards',
    oneLiner: 'Land is nature’s fixed and passive gift and earns rent; labour is perishable human effort and earns wages.',
    links: ['c1', 'c3', 'c4'],
  },
  {
    id: 'c3',
    title: 'Capital and capital formation',
    oneLiner: 'Capital is a produced means of production, a stock; capital formation runs from saving through mobilisation to investment.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'The entrepreneur and the enterprise',
    oneLiner: 'The entrepreneur initiates, bears uncertainty and innovates, and earns the uncertain surplus called profit.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c5',
    title: 'Production function and the two runs',
    oneLiner: 'Q = f(L, K) gives the most output from given inputs and technology; the short run has a fixed input, the long run has none.',
    links: ['c1', 'c6', 'c8'],
  },
  {
    id: 'c6',
    title: 'Total, average and marginal product',
    oneLiner: 'AP = TP ÷ L and MP = TPₙ − TPₙ₋₁; marginal product above the average pulls it up, and below the average pulls it down.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Law of variable proportions',
    oneLiner: 'With one input varied, returns rise, then diminish, then turn negative; a rational producer stays in stage 2.',
    links: ['c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'Returns to scale',
    oneLiner: 'With all inputs varied together, output rises more than, as much as, or less than in proportion; a + b gives the answer for Cobb-Douglas.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c9',
    title: 'Isoquants and least-cost production',
    oneLiner: 'An isoquant is equal output, an iso-cost line is equal outlay, and the producer’s equilibrium is where they touch.',
    links: ['c5', 'c8'],
  },
];

// ---------------------------------------------------------------- the story schedule

const MP = [30, 70, 80, 60, 40, 20, 0, -20];
const TP = MP.map((_, i) => MP.slice(0, i + 1).reduce((a, b) => a + b, 0));
const AP = TP.map((t, i) => t / (i + 1));
const show = (x: number) => (x < 0 ? `−${Math.abs(x)}` : Number.isInteger(x) ? String(x) : x.toFixed(2));

const STAGE = ['Stage 1', 'Stage 1', 'Stage 1', 'Stage 1 ends', 'Stage 2', 'Stage 2', 'Stage 2 ends', 'Stage 3'];

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E06:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'With 5 workers a workshop makes 350 trays a day. With 6 workers it makes 390 trays. What is the marginal product of the 6th worker?' },
    conventions: ['Marginal product of a worker = total product with that worker − total product without that worker.'],
    hints: ['Marginal product is the rise in total product when one more worker joins.'],
    working: [{ title: 'Marginal product', text: '390 − 350 = 40 trays' }],
    explanation: 'The 6th worker raises output from 350 to 390 trays, so adds 40 trays.',
    options: [
      { id: 'a', text: '65 trays' },
      { id: 'b', text: '40 trays' },
      { id: 'c', text: '70 trays' },
      { id: 'd', text: '390 trays' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Gave average product.', why: '390 ÷ 6 is the output per worker, not what the 6th worker adds.', key: true },
      { value: 'c', mistake: 'Gave the average product of the 5 workers.', why: '350 ÷ 5 is the earlier average, not an addition.' },
      { value: 'd', mistake: 'Gave total product.', why: 'Marginal product is the rise in the total, not the total.' },
    ],
  },
  {
    id: 'lesson:E06:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A firm raises all its inputs by 20% and its output rises by 12%. What does this show?' },
    conventions: ['Technology does not change, and all inputs are varied in the same proportion.'],
    hints: ['Compare the percentage rise in output with the percentage rise in inputs.'],
    working: [{ title: 'Compare', text: 'Output rises by 12%, less than the 20% rise in all inputs.' }],
    explanation: 'Output rises less than in proportion to all the inputs, so returns to scale are decreasing.',
    options: [
      { id: 'a', text: 'Increasing returns to scale' },
      { id: 'b', text: 'Constant returns to scale' },
      { id: 'c', text: 'Decreasing returns to scale' },
      { id: 'd', text: 'Negative returns to a variable factor' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Thought any rise in output shows increasing returns.', why: 'Returns to scale compare proportions: output must rise by more than 20%.', key: true },
      { value: 'b', mistake: 'Took an equal rise in inputs to mean an equal rise in output.', why: 'Constant returns need output to rise by the same 20%.' },
      { value: 'd', mistake: 'Used the short-run law.', why: 'That law needs a fixed input, and here output is rising.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One small kitchen in Nashik**',
      'Meera makes pickles for sale in a rented kitchen with one cooker and one long table. The kitchen stays as it is for now, so the only thing Meera can change is the number of workers.',
      '',
      'One worker alone has to chop, cook and pack, and gets 30 jars done in a day. A second worker lets them split the jobs, and the day’s output jumps to 100 jars. A third takes it to 180. The fourth is useful too, but by the sixth the table is crowded, the seventh just stands and waits, and the eighth gets in everyone’s way, so that output falls.',
      '',
      'Meera’s kitchen shows nearly all of this topic: production, a fixed factor, a variable factor, and the three stages of returns. Later Meera will take a bigger kitchen with more of everything, and that raises a different question.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Production and its four factors**',
      '**Production** in economics means creating utility, not matter: changing a thing’s form (clay into a pot), its place (fish from the coast to an inland market), its time (cold storage) or giving a personal service (a doctor’s care). Services count. Work out of love and affection, voluntary service and goods made for one’s own use do not, because **the intention to exchange in the market** is essential.',
      '',
      '• **Land** means all free gifts of nature. It is fixed in total, permanent, passive, immobile, of many uses and varied in quality, and it earns **rent**. Its supply is perfectly inelastic for the economy, though one firm can get more of it.',
      '• **Labour** is human effort of body or mind done for a reward. It is perishable, inseparable from the worker, active, mobile and unequal, with poor bargaining power. Its supply does not adjust quickly to demand, and it can bend backward at high wages as people choose leisure. It earns **wages**.',
      '• **Capital** is the part of wealth used for further production: a produced means of production and a stock. It may be fixed or circulating, real or human, tangible or intangible, individual or social, and it earns **interest**. **Capital formation** (investment) runs through three stages: **savings**, **mobilisation of savings** and **investment**.',
      '• The **entrepreneur** initiates and coordinates the business, **bears uncertainty** (the one task that cannot be delegated or insured; Frank Knight saw profit as its reward) and **innovates** (for Schumpeter, the true function of the entrepreneur). The reward, **profit**, is the uncertain surplus left after the hired factors have been paid their fixed amounts.',
      '',
      'An enterprise has **organic** (survival and growth), **economic** (profit), **social**, **human** and **national** objectives. These may conflict and are limited by lack of information, weak infrastructure and sudden outside changes. Its problems concern objectives, location and size, physical facilities, finance, organisation, marketing, legal formalities and industrial relations.',
      '',
      '**Accounting profit** is revenue less explicit costs. **Economic profit** also takes off implicit costs, the cost of the owner’s own factors, so it is generally lower. **Normal profit** is part of costs, the least an owner needs to stay in the business; **supernormal profit** is anything above it.',
      '',
      'Not every firm is taken to maximise profit. Baumol stressed sales revenue, Marris the balanced growth of the firm, H. A. Simon satisfactory rather than highest profits, and Williamson the utility of managers subject to a minimum profit. Elsewhere in this course, firms are assumed to maximise profit unless stated.',
      '',
      '**The production function**',
      'A **production function**, Q = f(L, K), states the technical relationship between inputs and output: the most output that given inputs can yield in a period, under a given state of technology. A new technique means a new function.',
      '',
      'The **short run** is a period in which at least one input is fixed. The **long run** is one in which all inputs can vary. The difference is not a number of months: it is about what the firm is able to change. Short-run behaviour is the subject of the law of variable proportions, and long-run behaviour is the subject of returns to scale.',
      '',
      'The famous statistical form is the **Cobb-Douglas** production function, Q = K L^a C^(1−a), where Q is output, L labour, C capital and K and a are positive constants. It was first estimated for the whole of American manufacturing, where labour contributed about three-fourths of the rise in output and capital about one-fourth. It was later written with free exponents as Q = K L^a C^b.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Meera’s kitchen: output in jars a day',
      head: ['Workers', 'Total product', 'Marginal product', 'Average product', 'Where it lies'],
      rows: MP.map((m, i) => [String(i + 1), String(TP[i]), show(m), show(AP[i] as number), STAGE[i] as string]),
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'why',
    md: [
      '**Why marginal product pulls the average with it**',
      'Think of a cricket batter’s average. A score above the average lifts it, and a score below the average lowers it, even if that score is better than the last one. So while marginal product is above average product, the average rises; where they are equal, the average is at its highest; once marginal product is below it, the average falls.',
      'That is also why marginal product can start falling while the average still rises: it only has to stay above the average. In Meera’s kitchen the 4th worker adds less than the 3rd, yet the average does not fall, because 60 jars equals the average of 60.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: reading the three stages from a table',
    steps: [
      { title: 'The law and what it assumes', md: 'The law of variable proportions (also the law of diminishing returns, or of returns to a variable input) says that as more of one input joins fixed inputs, its marginal product must eventually fall. It assumes given technology and at least one fixed input, and it deals in physical quantities, not money. It does not apply where factors must be used in fixed proportions: there the marginal product of the extra input is zero, not diminishing.' },
      { title: 'Work out MP and AP', md: 'MP is the gap between neighbouring totals; AP is the total divided by workers. The table above has both.' },
      { title: 'Stage 1 (increasing returns)', md: 'It runs until MP equals AP, at 4 workers. Total product first rises at an increasing rate while MP rises, up to the point of inflexion, and then at a falling rate. AP rises throughout. The fixed kitchen is under-used, and workers can specialise.' },
      { title: 'Stage 2 (diminishing returns)', md: 'It runs from 4 to 7 workers, where MP reaches zero and total product is highest. Both MP and AP fall but stay positive, because the fixed factor is now inadequate and no perfect substitute for it exists.' },
      { title: 'Stage 3 (negative returns)', md: 'Beyond 7 workers MP is negative and total product falls. Workers get in each other’s way.' },
      { title: 'The rational producer', md: 'Stage 1 leaves the fixed factor under-used and stage 3 wastes the variable factor, so both are stages of economic absurdity. A rational producer works in stage 2, and the exact point depends on factor prices.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'Law of variable proportions and returns to scale compared',
      head: ['Point', 'Law of variable proportions', 'Returns to scale'],
      rows: [
        ['Period', 'Short run', 'Long run'],
        ['What varies', 'One input, others fixed', 'All inputs, in the same proportion'],
        ['Factor proportions', 'Change', 'Stay the same'],
        ['Possible results', 'Increasing, diminishing, negative returns', 'Increasing, constant, decreasing returns'],
        ['Main causes', 'Use of the fixed factor; imperfect substitutes', 'Indivisibility, specialisation; difficulties of management'],
      ],
    },
  },
  {
    type: 'text',
    md: [
      '**Returns to scale**',
      'Now all inputs change together. If output rises by a **larger** proportion, returns to scale are **increasing** (lumpy factors get fully used, specialisation grows, a bigger container holds much more for the material used). If it rises in the **same** proportion, they are **constant**, also called a linear homogeneous production function. If it rises by a **smaller** proportion, they are **decreasing**, because management, coordination and control get harder. Returns to scale are settled by technology, not by the firm’s economic decisions or by the market.',
      '',
      'For Q = K L^a C^b, the test is the sum of the exponents: **a + b > 1** increasing, **a + b = 1** constant, **a + b < 1** decreasing. If labour and capital are both multiplied by k, output is multiplied by k^(a + b). Do not confuse increasing returns to scale (long run) with increasing marginal returns (short run).',
      '',
      '**Isoquants and the least-cost point**',
      'An **isoquant** (equal-product curve, iso-product curve or production indifference curve) joins all the input combinations that give the same output. It slopes downward, is convex to the origin because the **marginal rate of technical substitution** (MRTS) diminishes, and never meets another isoquant. A curve farther out means more output, and the output is measured in units.',
      '',
      'An **iso-cost line** (also called a budget line) joins all the combinations a given outlay can buy. Its ends are outlay ÷ price of each factor. The firm making a chosen output wants the lowest iso-cost line that reaches its isoquant: the point where the line just touches the curve. That **tangency** is the **producer’s equilibrium**.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the firm looks for a tangency**',
      `Suppose an extra unit of X can replace 3 units of Y, while X costs ${rs(20)} and Y costs ${rs(10)}. Swapping saves ${rs(30)} of Y for ${rs(20)} of X, so the firm goes on using more X. As it does so, MRTS falls, because each unit of X replaces less Y. The saving stops when MRTS equals the price ratio.`,
      'At that point the slope of the isoquant equals the slope of the iso-cost line, and that is what touching means. If the line cuts the curve instead, a lower iso-cost line can still reach the same output.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E06.card-${String(n).padStart(2, '0')}`,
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
    'Production in economics',
    'The creation of utility in goods and services, by changing form, place or time, or by giving a personal service, with the intention to exchange in the market.',
    'A paid tutor produces; a parent teaching a child at home out of affection does not.',
    'Thinking production means making material goods only, or creating matter.',
  ),
  card(
    2,
    'c1',
    'Form, place, time and personal utility',
    'Form: changing the shape of a resource. Place: moving it to where it is more useful. Time: keeping it until it is wanted. Personal: giving a skill as a service.',
    'Milk made into cheese is form utility; cheese taken to a city is place utility; cheese stored for the festive season is time utility.',
    'Calling storage place utility because the goods sit in a warehouse.',
  ),
  card(
    3,
    'c2',
    'Land as a factor of production',
    'All free gifts of nature: fixed in total supply, passive, immobile, of many uses and of varied quality. Its supply is perfectly inelastic to the economy and relatively elastic to one firm. Its reward is rent.',
    'A town’s total land does not grow when rents rise, yet one shopkeeper can rent a second plot.',
    'Saying land’s supply is perfectly inelastic to a single firm too.',
  ),
  card(
    4,
    'c2',
    'Labour as a factor of production',
    'Mental or physical effort done for a reward. It is perishable, inseparable from the worker, active and unequal, with poor bargaining power. Its supply curve can bend backward at high wages. Its reward is wages.',
    'A driver who misses a day cannot store that day’s work for later; a person singing for fun is not supplying labour.',
    'Counting work done out of love and affection as labour.',
  ),
  card(
    5,
    'c3',
    'Capital',
    'The part of wealth used for further production: a produced means of production. It is a stock that yields a flow of income. Idle wealth is not capital. Its reward is interest.',
    'A family’s gold kept in a locker is wealth; the looms a weaver works with are capital.',
    'Calling capital a primary factor, or treating all wealth as capital.',
  ),
  card(
    6,
    'c3',
    'Kinds of capital',
    'Fixed (durable) or circulating (used up in one use); real (physical) or human (skills); tangible or intangible (patents, goodwill); individual or social (roads, bridges).',
    'A bakery’s oven is fixed capital and its flour is circulating capital.',
    'Calling raw materials fixed capital because a firm always needs them.',
  ),
  card(
    7,
    'c3',
    'Stages of capital formation',
    'Savings (ability and willingness to save), mobilisation of savings (banks and other institutions gather them), and investment (savings become real assets). Capital formation means a sustained rise in the stock of real capital.',
    'A household saves, a bank collects the deposit and lends it, and a firm buys a machine with the loan.',
    'Stopping at bank deposits and calling that capital formation.',
  ),
  card(
    8,
    'c4',
    'Functions of the entrepreneur',
    'Initiating and coordinating the business, bearing risk and uncertainty, and introducing innovations. Risk bearing cannot be delegated. Profit is the uncertain surplus after wages, rent and interest. Uninsurable uncertainty earns it; insurable risk does not.',
    'Fire can be insured against, but a sudden change in tastes cannot, so the entrepreneur bears that.',
    'Thinking profit is fixed in advance like wages or interest.',
  ),
  card(
    9,
    'c4',
    'Objectives and problems of an enterprise',
    'Objectives: organic (survival, growth), economic (profit), social, human and national. Problems: objectives, location and size, physical facilities, finance, organisation, marketing, legal formalities and industrial relations.',
    'Treating waste water is a social objective; training staff is a human objective.',
    'Mixing up survival (organic) with profit (economic).',
  ),
  card(
    10,
    'c5',
    'Production function',
    'The technical relationship between inputs and output: the maximum output from given inputs, in a given period, under a given state of technology. Written Q = f(L, K).',
    'A new machine design gives more shirts from the same inputs, so the whole function changes.',
    'Bringing input prices into it: a production function is about quantities.',
  ),
  card(
    11,
    'c5',
    'Short run and long run',
    'The short run has at least one fixed input. In the long run all inputs can vary. The two are told apart by what can change, not by months or years.',
    'More workers in the same factory is the short run; a new factory with more workers is the long run.',
    'Defining the short run as less than a year.',
  ),
  card(
    12,
    'c6',
    'TP, AP and MP',
    'Total product is all the output. Average product = TP ÷ units of the variable factor. Marginal product = TPₙ − TPₙ₋₁. Adding up all the marginal products gives total product.',
    'If 4 workers make 240 units and 5 make 280, then AP at 5 is 56 units and MP of the 5th is 40 units.',
    'Dividing total product by the workers and calling it marginal product.',
  ),
  card(
    13,
    'c6',
    'How MP and AP are related',
    'When AP rises, MP is above AP. When AP is highest, MP equals AP. When AP falls, MP is below AP. MP can fall while AP is still rising.',
    'With an average of 60 and a new worker’s MP of 80, the average rises; with an MP of 40, it falls.',
    'Thinking AP falls as soon as MP falls.',
  ),
  card(
    14,
    'c7',
    'Law of variable proportions: the stages',
    'Stage 1 runs up to the highest AP, where MP equals AP. Stage 2 runs from there until MP is zero and TP is highest. In stage 3 MP is negative and TP falls. Assumes given technology, a fixed input and variable proportions.',
    'If MP equals AP at 4 workers and MP is zero at 7, then 5 workers are in stage 2 and 8 workers are in stage 3.',
    'Ending stage 1 where MP is highest instead of where AP is highest.',
  ),
  card(
    15,
    'c7',
    'Where a rational producer works',
    'In stage 2 only. Stage 1 leaves the fixed factor under-used and stage 3 has a negative MP, so these are stages of economic absurdity. The exact point in stage 2 depends on factor prices.',
    'Even if extra workers were free, a firm would not go past the point where MP is zero.',
    'Choosing stage 1 because returns are rising there.',
  ),
  card(
    16,
    'c8',
    'Returns to scale',
    'All inputs change in the same proportion. Output up by more: increasing. Output up by the same: constant, or linear homogeneous. Output up by less: decreasing.',
    'All inputs up 10% and output up 15% shows increasing returns to scale.',
    'Mixing this up with the law of variable proportions, where one input is fixed.',
  ),
  card(
    17,
    'c8',
    'Returns to scale in Cobb-Douglas',
    'In Q = K L^a C^b, returns to scale are increasing if a + b > 1, constant if a + b = 1 and decreasing if a + b < 1. The original form had exponents adding to 1, and found labour contributing about three-fourths of the rise in output and capital about one-fourth.',
    'Q = 4 L^0.7 C^0.5 has a + b = 1.2, so returns to scale are increasing.',
    'Testing each exponent separately against 1.',
  ),
  card(
    18,
    'c9',
    'Isoquant',
    'A curve of all input combinations giving the same output. It slopes downward, is convex to the origin because MRTS diminishes, and cannot meet another isoquant. A curve farther out means more output.',
    'If 6 units of X and 25 of Y give the same output as 7 of X and 20 of Y, MRTS over that step is 5.',
    'Thinking all points on an isoquant cost the same.',
  ),
  card(
    19,
    'c9',
    'Iso-cost line and producer’s equilibrium',
    'An iso-cost line shows the combinations a given outlay can buy. The least-cost combination for a chosen output is where the isoquant touches the lowest iso-cost line it can reach.',
    `With ${rs(6000)} to spend and factor prices of ${rs(30)} and ${rs(60)}, the line runs from 200 units of X to 100 units of Y.`,
    'Choosing the combination with the fewest units rather than the fewest rupees.',
  ),
  card(
    20,
    'c4',
    'Accounting, economic, normal and supernormal profit',
    'Accounting profit is revenue less explicit costs. Economic profit also takes off implicit costs, so it is generally lower. Normal profit is part of costs, the least needed to stay in business. Supernormal profit is anything above normal profit.',
    'An owner who uses a self-owned shop charges no rent in the accounts, but economic profit takes off the rent the shop could have earned.',
    'Calling normal profit a surplus: it is counted within total costs.',
  ),
  card(
    21,
    'c4',
    'Economists on the entrepreneur and the firm',
    'Schumpeter: the true function of the entrepreneur is innovation. Frank Knight: profit rewards uninsurable uncertainty. Baumol: sales revenue maximisation. Marris: the balanced growth rate of the firm. H. A. Simon: satisfactory profits. Williamson: managers’ utility, subject to a minimum profit.',
    'A manager who chases sales even at some cost to profit fits the view of Baumol.',
    'Linking growth of the firm with Baumol and sales with Marris.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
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
    text: 'A trader in Srinagar keeps walnuts in a store after the harvest and sells them in the winter months. What kind of utility does this create?',
    conventions: [],
    hints: ['Ask what has changed for the buyer: the good’s form, place or availability in time.'],
    working: [['Match', 'The walnuts are unchanged and in the same place; they are available later.']],
    explanation: 'Keeping a good until it is wanted creates time utility.',
    options: ['Place utility', 'Personal utility', 'Form utility', 'Time utility'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took storage for movement.', why: 'The goods have not moved to a place of greater use.', key: true },
      b: { mistake: 'Took the trader’s effort for a personal service.', why: 'What adds the value here is the later date of sale.' },
      c: { mistake: 'Thought the good was changed.', why: 'The walnuts are the same as before.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Which of these is true of the supply of land?',
    conventions: [],
    hints: ['Think of the whole economy first, then one firm.'],
    working: [['Reasoning', 'Total land cannot change with demand, but one firm can get more of it by outbidding others.']],
    explanation: 'Land is perfectly inelastic in supply to the economy and relatively elastic to a single firm.',
    options: [
      'Perfectly inelastic to the economy, relatively elastic to one firm',
      'Perfectly inelastic to one firm, relatively elastic to the economy',
      'Perfectly elastic to the economy and to one firm',
      'Relatively elastic to the economy whenever rent rises',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Swapped the economy and the firm.', why: 'One firm can get more land; the economy cannot.', key: true },
      c: { mistake: 'Thought land can be had in any amount.', why: 'Land is strictly limited in quantity.' },
      d: { mistake: 'Thought a higher rent brings more land into existence.', why: 'No change in demand affects the amount of land that exists.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'People in a district save more, but their savings stay at home in cash boxes and no firm can borrow them. Which stage of capital formation is missing?',
    conventions: [],
    hints: ['Saved money has to reach those who will invest it.'],
    working: [['Reasoning', 'Saving has happened; collection by institutions has not.']],
    explanation: 'Without banks and financial products to collect them, savings are not mobilised.',
    options: ['Saving', 'Mobilisation of savings', 'Consumption', 'Depreciation'],
    answer: 'b',
    errors: {
      a: { mistake: 'Missed that the people do save.', why: 'The question says that saving has risen.', key: true },
      c: { mistake: 'Named something that is not a stage.', why: 'Consumption is given up to save; it is not a stage of capital formation.' },
      d: { mistake: 'Named something that is not a stage.', why: 'The three stages are savings, mobilisation and investment.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'Which function of an entrepreneur can never be handed to a paid manager?',
    conventions: [],
    hints: ['Ask who stands to lose if the business fails.'],
    working: [['Reasoning', 'Almost all tasks can be delegated, but the final risk of the business stays with the entrepreneur.']],
    explanation: 'Risk and uncertainty bearing cannot be delegated, which makes it the entrepreneur’s most important function.',
    options: ['Supervising the workers', 'Keeping the accounts', 'Bearing uncertainty', 'Buying raw materials'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought supervision cannot be delegated.', why: 'Supervision is the very work of a paid manager.', key: true },
      b: { mistake: 'Thought accounts need the entrepreneur.', why: 'Accountants are hired for this.' },
      d: { mistake: 'Thought purchasing needs the entrepreneur.', why: 'A purchase officer can do this.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'What separates the short run from the long run in production?',
    conventions: [],
    hints: ['Think about what the firm is able to change.'],
    working: [['Test', 'If at least one input cannot be changed, it is the short run.']],
    explanation: 'The short run has at least one fixed input; in the long run all inputs can vary.',
    options: [
      'Whether at least one input is fixed',
      'Whether the period is under one year',
      'Whether the firm makes a profit',
      'Whether technology is given',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Measured the runs by the calendar.', why: 'The distinction is not related to any particular measure of time.', key: true },
      c: { mistake: 'Brought in profit.', why: 'The runs are about inputs, not results.' },
      d: { mistake: 'Took a shared assumption for the difference.', why: 'A production function assumes given technology in both runs.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'The average product of 5 workers is 48 units, and the average product of 6 workers is 45 units. What is the marginal product of the 6th worker?',
    conventions: ['Marginal product of a worker = total product with that worker − total product without that worker.', 'Average product = total product ÷ number of workers.'],
    hints: ['Turn each average back into a total first.'],
    working: [
      ['Totals', '5 × 48 = 240 and 6 × 45 = 270'],
      ['Marginal product', '270 − 240 = 30 units'],
    ],
    explanation: 'The totals are 240 and 270, so the 6th worker adds 30 units. It is below the average, so the average falls.',
    options: ['45 units', '18 units', '30 units', '270 units'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the new average to be the marginal product.', why: 'The two are equal only where average product is highest.', key: true },
      b: { mistake: 'Multiplied the fall in the average by the 6 workers.', why: 'The two totals use different numbers of workers, so this skips a step.' },
      d: { mistake: 'Stopped at total product.', why: 'Marginal product is the rise in total product.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'At a firm’s present employment, marginal product is falling and positive, and is below average product. In which stage of the law of variable proportions is the firm?',
    conventions: ['Stage 1 ends at the employment where marginal product equals average product. Stage 2 ends at the employment where marginal product is zero.'],
    hints: ['Marginal product below average means that the average is already falling.'],
    working: [['Reasoning', 'AP is falling and MP is above zero, so the firm is past stage 1 and has not reached stage 3.']],
    explanation: 'Marginal and average product both falling and positive is stage 2, the stage a rational producer chooses.',
    options: ['Stage 2', 'Stage 3', 'Stage 1, with marginal product rising', 'Stage 1, with marginal product falling'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took falling marginal product for negative marginal product.', why: 'Stage 3 needs a negative marginal product.' },
      c: { mistake: 'Ignored that marginal product is falling.', why: 'The question says it is falling.' },
      d: { mistake: 'Did not compare marginal product with average product.', why: 'In stage 1 marginal product stays above average product.', key: true },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'Which of these describes constant returns to scale?',
    conventions: [],
    hints: ['Returns to scale vary all inputs together.'],
    working: [['Definition', 'All inputs doubled and output doubled.']],
    explanation: 'Under constant returns to scale, output rises in the same proportion as all the inputs.',
    options: [
      'One input doubled and output doubled',
      'All inputs doubled and output more than doubled',
      'All inputs doubled and output exactly doubled',
      'All inputs doubled and output less than doubled',
    ],
    answer: 'c',
    errors: {
      a: { mistake: 'Varied one input only.', why: 'Returns to scale need all inputs to change together.', key: true },
      b: { mistake: 'Described increasing returns to scale.', why: 'Constant returns need output to rise in the same proportion.' },
      d: { mistake: 'Described decreasing returns to scale.', why: 'Constant returns need output to rise in the same proportion.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'A firm’s production function is Q = 6 L^0.9 C^0.3, where Q is output, L labour and C capital. Which statement is correct?',
    conventions: ['All inputs are varied in the same proportion.', 'L^a means L raised to the power a.'],
    hints: ['Add the exponents.'],
    working: [['Sum', 'a + b = 0.9 + 0.3 = 1.20']],
    explanation: 'The exponents add to 1.20, which is above 1, so returns to scale are increasing.',
    options: [
      'Decreasing returns to scale, because each exponent is below 1',
      'Increasing returns to scale, because a + b = 1.20',
      'Constant returns to scale, because both inputs are used',
      'Decreasing returns to scale, because a + b is less than 6',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Tested each exponent alone against 1.', why: 'The test is the sum of the exponents.', key: true },
      c: { mistake: 'Thought using both inputs makes returns constant.', why: 'Constant returns need a + b = 1.' },
      d: { mistake: 'Compared the sum with the constant.', why: 'The sum is compared with 1.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c9',
    difficulty: 'medium',
    text: `Two combinations give a firm the same output: 4 units of X with 18 units of Y, and 6 units of X with 12 units of Y. What is the MRTS of X for Y between them?`,
    conventions: ['MRTS is the units of factor Y given up per extra unit of factor X, output staying the same. It is reported as a positive number.'],
    hints: ['Divide the Y given up by the X gained.'],
    working: [
      ['Changes', 'Y falls by 6 and X rises by 2.'],
      ['MRTS', '6 ÷ 2 = 3'],
    ],
    explanation: 'The firm gives up 6 units of Y for 2 of X, which is 3 units of Y per unit of X.',
    options: ['2', '6', '0.33', '3'],
    answer: 'd',
    errors: {
      a: { mistake: 'Divided the new Y by the new X.', why: 'MRTS uses the changes, not the amounts: 12 ÷ 6 is not a rate of substitution.' },
      b: { mistake: 'Stopped at the change in Y.', why: 'X changes by 2 units, so the change in Y is divided by 2.' },
      c: { mistake: 'Turned the ratio upside down.', why: 'MRTS of X for Y is Y given up per unit of X.', key: true },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c9',
    difficulty: 'complex',
    text: `A firm can make a set output with 2 units of X and 14 of Y, 3 of X and 9 of Y, or 5 of X and 7 of Y. X costs ${rs(30)} a unit and Y costs ${rs(20)} a unit. What is the least cost of this output?`,
    conventions: ['Each combination gives the same output.'],
    hints: ['Cost each combination in rupees, then compare.'],
    working: [
      ['Costs', `2 × ${rs(30)} + 14 × ${rs(20)} = ${rs(340)}; 3 × ${rs(30)} + 9 × ${rs(20)} = ${rs(270)}; 5 × ${rs(30)} + 7 × ${rs(20)} = ${rs(290)}`],
      ['Least', `${rs(270)}, with 3 units of X and 9 of Y`],
    ],
    explanation: `The combination of 3 units of X and 9 of Y costs ${rs(270)}, the lowest of the three.`,
    options: [rs(340), rs(270), rs(290), rs(330)],
    answer: 'b',
    errors: {
      a: { mistake: 'Chose the combination with the least X.', why: 'Its large amount of Y makes it the dearest.' },
      c: { mistake: 'Chose the combination with the least Y.', why: 'Its large amount of X costs more than the Y it saves.' },
      d: { mistake: 'Swapped the two prices on the least-cost combination.', why: `X costs ${rs(30)} and Y costs ${rs(20)}, so 3 × ${rs(20)} + 9 × ${rs(30)} is not what the firm pays.`, key: true },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one small kitchen'),
  cardsLevel(T, 2, 'Cards: factors, stages and scale'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E06.utility-kind', 'E06.factor-reward', 'E06.capital-kind', 'E06.short-or-long-run', 'E06.isoquant-ideas'],
    handwrittenIds: hwIds(1, 2, 5, 8),
  }),
  questionLevel(T, 4, 'practice', 'First schedules', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(1, 2) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(6) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Factors and the enterprise', 10, 0.7, {
    templateIds: [
      'E06.is-it-production',
      'E06.land-or-labour',
      'E06.capital-formation-stage',
      'E06.enterprise-objective',
      'E06.enterprise-problem',
      'E06.economists-on-the-firm',
      'E06.production-function-ideas',
    ],
    handwrittenIds: hwIds(3, 4),
  }),
  questionLevel(T, 7, 'medium', 'Products, stages and scale', 10, 0.7, {
    templateIds: [
      'E06.mp-from-ap',
      'E06.mp-meets-ap',
      'E06.stage-from-behaviour',
      'E06.marginal-falls-from',
      'E06.cobb-douglas-returns',
      'E06.scale-causes',
      'E06.mrts-two-combinations',
      'E06.isocost-other-input',
      'E06.isoquant-missing-row',
    ],
    handwrittenIds: hwIds(6, 7, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 11) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(7, 9, 11),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Production', definition: 'The creation of utility in goods and services with the intention to exchange them in the market.' },
  { term: 'Factors of production', definition: 'The inputs used in production: land, labour, capital and the entrepreneur.' },
  { term: 'Capital formation', definition: 'A sustained increase in the stock of real capital in a country; also called investment.' },
  { term: 'Entrepreneur', definition: 'The person who initiates a business, coordinates the factors, bears uncertainty and innovates.' },
  { term: 'Economic profit', definition: 'Total revenue less both explicit and implicit costs; generally lower than accounting profit.' },
  { term: 'Normal profit', definition: 'The part of costs that is the least an owner needs to stay in the business; zero economic profit.' },
  { term: 'Production function', definition: 'The technical relationship between inputs and the maximum output, for a given period and state of technology.' },
  { term: 'Short run', definition: 'A period in which at least one input is fixed.' },
  { term: 'Long run', definition: 'A period in which all inputs can be varied.' },
  { term: 'Total product', definition: 'All the output obtained from the factors employed.' },
  { term: 'Average product', definition: 'Total product divided by the units of the variable factor.' },
  { term: 'Marginal product', definition: 'The change in total product from one more unit of the variable factor.' },
  { term: 'Law of variable proportions', definition: 'As more of one input is used with others fixed, its marginal product must eventually fall; also called the law of diminishing returns.' },
  { term: 'Returns to scale', definition: 'The behaviour of output when all inputs change in the same proportion.' },
  { term: 'Cobb-Douglas production function', definition: 'A statistical function Q = K L^a C^b relating output to labour and capital; a + b shows the returns to scale.' },
  { term: 'Isoquant', definition: 'A curve of all input combinations that give the same output; also an equal-product curve.' },
  { term: 'Marginal rate of technical substitution', definition: 'The units of one factor given up for one extra unit of another, output staying the same.' },
  { term: 'Iso-cost line', definition: 'A line of all the input combinations that can be bought with a given outlay.' },
  { term: 'Producer’s equilibrium', definition: 'The least-cost combination of factors for a given output, where an isoquant touches an iso-cost line.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U3',
    unitTitle: 'Theory of Production and Cost',
    title: 'Theory of production',
    summary:
      'What production means, the four factors and their rewards, capital formation, the entrepreneur and the enterprise, the production function, the short and long run, total, average and marginal product, the law of variable proportions, returns to scale, and isoquants, iso-cost lines and the least-cost combination.',
    order: 6,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
