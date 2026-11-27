/**
 * E04 Consumer behaviour: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Paper 4 conventions: indifference curves are described in words or tables, never
 * as a picture, and the lesson's story uses one set of figures from utility through to equilibrium.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E04';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Wants and utility',
    oneLiner: 'Wants are unlimited though each one is satiable; they are necessaries, comforts or luxuries. Utility is a good’s want-satisfying power: subjective, relative and free of moral judgement.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Total and marginal utility',
    oneLiner: 'TU is the sum of marginal utilities; MU is the change in TU from one more unit. MU positive means TU rises, MU zero means TU is at its maximum, MU negative means TU falls.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Law of diminishing marginal utility',
    oneLiner: 'Each extra unit adds less satisfaction than the one before, given identical standard units, continuous consumption and unchanged tastes. Gold and cash may be exceptions.',
    links: ['c2', 'c4', 'c5'],
  },
  {
    id: 'c4',
    title: 'Dividing income among goods',
    oneLiner: 'Satisfaction is greatest when the last rupee on each good adds the same utility: MUx ÷ Px = MUy ÷ Py, with the income fully spent.',
    links: ['c3', 'c9'],
  },
  {
    id: 'c5',
    title: 'Consumer surplus',
    oneLiner: 'What a consumer is ready to pay less what is actually paid: the area below the demand curve and above the price. A fall in price raises it. It has real uses and real limits.',
    links: ['c3'],
  },
  {
    id: 'c6',
    title: 'Indifference curves and MRS',
    oneLiner: 'An indifference curve joins combinations of equal satisfaction. Preferences are ranked, not measured. MRS of X for Y is Y given up per unit of X gained, equal to MUx ÷ MUy, and it diminishes.',
    links: ['c7', 'c9'],
  },
  {
    id: 'c7',
    title: 'Properties of indifference curves',
    oneLiner: 'They slope down to the right, are convex to the origin, never cross, stay off the axes, and a higher curve is better. Perfect substitutes give straight lines; perfect complements give L shapes.',
    links: ['c6'],
  },
  {
    id: 'c8',
    title: 'The budget line',
    oneLiner: 'All the bundles that exactly use the income at given prices: PxQx + PyQy = B. Its slope is Px ÷ Py. Income moves it parallel; one price swings it.',
    links: ['c9'],
  },
  {
    id: 'c9',
    title: 'Consumer’s equilibrium',
    oneLiner: 'The best affordable bundle is where the budget line is tangent to the highest reachable indifference curve: MRS = MUx ÷ MUy = Px ÷ Py.',
    links: ['c4', 'c6', 'c8'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: Kavya at a college food fair with ₹ 240 for pani puri and lassi. */
export const STORY = {
  income: 240,
  priceP: 20,
  priceL: 40,
  /** Marginal utility in utils of plates of pani puri, units 1 to 7. */
  muP: [100, 80, 60, 40, 20, 0, -20],
  /** Marginal utility in utils of glasses of lassi, units 1 to 5. */
  muL: [200, 160, 120, 80, 40],
  /** Rupee worth of one util. */
  rupeesPerUtil: 0.5,
  /** Combinations of equal satisfaction: plates, glasses. */
  curve: [
    [1, 10],
    [2, 7],
    [3, 5],
    [4, 4],
  ] as [number, number][],
  best: [4, 4] as [number, number],
};

const totals = STORY.muP.reduce<number[]>((a, m, i) => [...a, (i === 0 ? 0 : (a[i - 1] as number)) + m], []);

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E04:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Kavya’s total utility from pani puri is 180 utils after 2 plates and 240 utils after 3 plates. What is the marginal utility of the third plate?' },
    conventions: ['The plates are identical and are eaten one after another.'],
    hints: ['Marginal utility is the addition to the total.'],
    working: [{ title: 'Marginal utility', text: '240 − 180 = 60 utils' }],
    explanation: 'The third plate raises the total by 60 utils.',
    options: [
      { id: 'a', text: '80 utils' },
      { id: 'b', text: '60 utils' },
      { id: 'c', text: '240 utils' },
      { id: 'd', text: '420 utils' },
    ],
    answer: 'b',
    errors: [
      { value: 'c', mistake: 'Gave total utility.', why: 'Marginal utility is the extra from the last plate, not the total so far.', key: true },
      { value: 'a', mistake: 'Took the average of the 3 plates.', why: '240 ÷ 3 is an average, not the addition from the third plate.' },
      { value: 'd', mistake: 'Added the two totals.', why: 'The two totals are subtracted.' },
    ],
  },
  {
    id: 'lesson:E04:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c9',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `Kavya has ${r(240)}. Plates cost ${r(20)} and glasses cost ${r(40)}. All these combinations lie on one indifference curve. Which does Kavya choose?`,
      tables: [
        {
          head: ['Combination', 'Plates', 'Glasses'],
          rows: [
            ['A', '1', '10'],
            ['B', '2', '7'],
            ['C', '3', '5'],
            ['D', '4', '4'],
          ],
        },
      ],
    },
    conventions: ['Kavya spends the whole income on the two goods.'],
    hints: ['Cost each combination.'],
    working: [{ title: 'Cost of D', text: `4 × ${r(20)} + 4 × ${r(40)} = ${r(240)}` }],
    explanation: `Only D is within ${r(240)}. The curve just touches the budget line there.`,
    options: [
      { id: 'a', text: 'Combination A' },
      { id: 'b', text: 'Combination B' },
      { id: 'c', text: 'Combination C' },
      { id: 'd', text: 'Combination D' },
    ],
    answer: 'd',
    errors: [
      { value: 'c', mistake: 'Stopped one step short of the budget line.', why: `Combination C costs ${r(260)}, more than the income.`, key: true },
      { value: 'a', mistake: 'Chose the most glasses.', why: `Combination A costs ${r(420)}, more than the income.` },
      { value: 'b', mistake: 'Did not cost the combination.', why: `Combination B costs ${r(320)}, more than the income.` },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Two stalls and ₹ 240**',
      `Kavya has ${r(STORY.income)} at the college food fair. Pani puri is ${r(STORY.priceP)} a plate and lassi is ${r(STORY.priceL)} a glass.`,
      '',
      'The first plate is wonderful. The second is very good. By the sixth Kavya wants no more, and a seventh would feel like a punishment.',
      '',
      'So how much of each should Kavya buy? Two approaches answer this. One pretends that satisfaction can be counted; the other only asks Kavya to rank bundles. Both reach the same point.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why each extra unit adds less**',
      'Wants as a whole are unlimited, but any single want can be met. As the want for pani puri is met, it weakens, so the next plate does less for Kavya than the last.',
      'It is the marginal utility that falls. Total utility goes on rising until marginal utility reaches zero.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Wants**: unlimited in number, each satiable, different in intensity, competitive, complementary, recurring, and able to become habits. They vary with time, place and person.',
      '• **Classes**: necessaries (for life, for efficiency, and conventional), comforts and luxuries. The classes are not rigid.',
      '• **Utility**: the want-satisfying power of a good. It is subjective and relative, differs from usefulness and has no concern with morals.',
      '• **TU and MU**: TU = sum of MU; MU = TUn − TUn−1. At the first unit, TU = MU.',
      '• **The law** holds for identical, standard-sized units consumed without a gap, with tastes, habits and income unchanged. It may not apply to gold or cash, and substitutes or complements can alter the utility curve.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Kavya’s pani puri, in utils',
      head: ['Plates', 'Total utility', 'Marginal utility', 'What is happening'],
      rows: STORY.muP.map((m, i) => [
        String(i + 1),
        String(totals[i]),
        m < 0 ? `−${-m}` : String(m),
        i === 0 ? 'TU = MU' : m > 0 ? 'TU rises at a falling rate' : m === 0 ? 'TU at its maximum' : 'TU falls',
      ]),
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: spending ₹ 240 with utils, then measuring the surplus',
    steps: [
      { title: 'Utility per rupee', md: `Divide each MU by the price. Plates (${r(20)}): 5, 4, 3, 2, 1. Glasses (${r(40)}): 5, 4, 3, 2, 1.` },
      { title: 'Equal ratios within the income', md: `The ratios are equal at 2 utils per rupee with 4 plates and 4 glasses, which cost ${r(80)} + ${r(160)} = ${r(240)}. That is the best division: MUx ÷ Px = MUy ÷ Py.` },
      { title: 'A tempting slip', md: `Equal MUs of 80 utils come at 2 plates and 4 glasses, which leaves ${r(40)} unspent. Equalising MU ignores prices.` },
      { title: 'Worth in rupees', md: `Suppose one util is worth 50 paise to Kavya. The plates are worth ${r(50)}, ${r(40)}, ${r(30)}, ${r(20)} and ${r(10)}. At ${r(20)} Kavya buys 4, because the fourth is worth exactly the price.` },
      { title: 'Consumer surplus', md: `Worth of 4 plates ${r(140)} − paid ${r(80)} = ${r(60)}. That is the extra satisfaction on every unit before the last. In a market it is the area below the demand curve and above the price. If the price falls, buyers already in the market gain and new buyers come in, so the surplus rises.` },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why rank rather than measure**',
      'Satisfaction is a psychological fact. Kavya can say that one bundle is better than another without saying by how many utils, so the ordinal approach asks only for that ranking.',
      'It also studies two goods at a time, does not need the marginal utility of money to stay constant, and can separate the income effect from the substitution effect.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Indifference curves and the budget line**',
      '• **Assumptions**: the consumer knows all tastes and prices, is rational, can rank combinations, is consistent (transitive), and prefers more to less.',
      '• **Indifference curve**: all combinations of equal satisfaction. A set of them is an indifference map, and a curve farther out is better.',
      '• **MRS of X for Y**: Y given up for each extra unit of X with satisfaction unchanged. MRS = MUx ÷ MUy, the slope of the curve, and it falls along the curve.',
      '• **Properties**: slope down to the right, convex to the origin, never cross, do not touch the axes.',
      '• **Two extremes**: perfect substitutes have a constant MRS and straight parallel lines. Perfect complements are used in fixed proportions, give an L shape, and have no defined MRS.',
      '• **Budget line**: PxQx + PyQy = B. Its slope is Px ÷ Py. A bundle inside it leaves money over; one outside is out of reach. A change in income moves it parallel; a change in one price swings it.',
      '• **Equilibrium**: the line is tangent to the highest reachable curve, so MRS = MUx ÷ MUy = Px ÷ Py.',
    ].join('\n'),
  },
  {
    type: 'example',
    title: 'Where Kavya stops',
    md: `Kavya’s budget line runs from 12 plates and no lassi to 6 glasses and no pani puri, with a slope of ${r(20)} ÷ ${r(40)} = ½. The combinations below give Kavya equal satisfaction. Only 4 plates and 4 glasses is within ${r(240)}, so the curve just touches the line there. The step before gives up 1 glass for a plate, more than ½. A fifth plate adds only 20 utils while a glass is worth 80, so Kavya would give up only ¼ of a glass for it, less than ½. The market’s rate of ½ falls between them: the same bundle that the utility approach found.`,
    table: {
      caption: 'One indifference curve, costed',
      head: ['Plates', 'Glasses', 'Cost', 'MRS from the row above'],
      rows: STORY.curve.map(([p, g], i) => {
        const prev = STORY.curve[i - 1];
        return [String(p), String(g), r(p * STORY.priceP + g * STORY.priceL), prev === undefined ? '—' : ['3', '2', '1'][i - 1] as string];
      }),
    },
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E04.card-${String(n).padStart(2, '0')}`,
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
    'Features of human wants',
    'Unlimited in number, each satiable, different in intensity, competitive, complementary, met in alternative ways, recurring, able to become habits, and varying with time, place and person.',
    'Hunger can be met today, yet it returns tomorrow, and it can be met by rice or by rotis.',
    'Thinking wants as a whole can be satisfied because a single want can.',
  ),
  card(
    2,
    'c1',
    'Classes of wants',
    'Necessaries (for life, for efficiency, and conventional), comforts and luxuries. The classes are not rigid: a luxury of one time or person can be a necessary of another.',
    'A community feast that custom demands is a conventional necessary, though neither life nor efficiency needs it.',
    'Treating the classes as fixed for all people and all times.',
  ),
  card(
    3,
    'c1',
    'Utility',
    'The want-satisfying power of a good or service. It is subjective and relative, is a psychological idea, differs from usefulness, and has no concern with moral or ethical values.',
    'A cigarette has utility for a smoker although it harms health.',
    'Reading utility as usefulness or as the good’s price.',
  ),
  card(
    4,
    'c2',
    'Total and marginal utility',
    'Total utility (TU) is the sum of the marginal utilities of all units consumed. Marginal utility (MU) is the addition to TU from one more unit: MU = TUn − TUn−1, or the change in TU ÷ the change in units.',
    'TU of 180 at 2 plates and 240 at 3 plates gives an MU of 60 for the third plate.',
    'Giving TU ÷ units, which is the average, as the marginal utility.',
  ),
  card(
    5,
    'c2',
    'How TU moves with MU',
    'At the first unit TU = MU. While MU is positive and falling, TU rises at a falling rate. When MU is zero, TU is at its maximum. When MU is negative, TU falls.',
    'With MU of 20, 0 and −20 utils in turn, TU goes from 280 to 300, stays at 300, then falls back to 280.',
    'Reading a falling MU as a falling TU.',
  ),
  card(
    6,
    'c3',
    'Law of diminishing marginal utility',
    'As a consumer takes more units of a good, the extra satisfaction from each further unit goes on falling. It rests on the fact that each single want is satiable.',
    'The first plate of pani puri adds 100 utils, the second 80, the third 60.',
    'Saying total utility falls: it is the marginal utility that declines.',
  ),
  card(
    7,
    'c3',
    'Assumptions of the law of diminishing marginal utility',
    'Units are identical and of a standard size, consumption is continuous, and habit, taste and income stay unchanged. The law may not apply to gold or cash, and substitutes or complements can affect the utility curve.',
    'Water by the few drops breaks the standard-unit condition, so a later sip can satisfy more.',
    'Calling a case an exception when an assumption has simply been broken.',
  ),
  card(
    8,
    'c4',
    'Equal marginal utility per rupee',
    'A consumer dividing income among goods gets the most satisfaction when MUx ÷ Px = MUy ÷ Py (and so on for a third good), with all the income spent. If the ratios differ, shift spending to the good with the higher ratio.',
    `At MU 40 and price ${r(20)}, and MU 80 and price ${r(40)}, both ratios are 2 utils per rupee.`,
    'Equating marginal utilities and forgetting to divide by price.',
  ),
  card(
    9,
    'c5',
    'Consumer surplus',
    'What a consumer is ready to pay less what the consumer actually pays: a measure of the welfare gained from a purchase. The idea comes from Alfred Marshall and rests on the law of diminishing marginal utility.',
    `Ready to pay ${r(900)} and paying ${r(650)} gives a surplus of ${r(250)}.`,
    'Giving the amount the consumer was ready to pay as the surplus.',
  ),
  card(
    10,
    'c5',
    'Measuring consumer surplus',
    'From a schedule, add (worth − price) over the units bought; the last unit bought, worth exactly the price, adds nothing. On a market demand curve it is the triangle below the curve and above the price.',
    `A straight-line demand with no sales at ${r(300)}, and 4,000 units at ${r(100)}, gives ½ × 4,000 × ${r(200)} = ${r(400000)}.`,
    'Leaving out the half, or measuring the height from zero instead of from the price.',
  ),
  card(
    11,
    'c5',
    'Consumer surplus when price changes',
    'A rise in price reduces consumer surplus and a fall raises it. A fall gives two gains: existing buyers pay less, and new buyers come in with a surplus of their own.',
    `If the price falls by ${r(5)} on 100 units already bought, those buyers alone gain ${r(500)}, and new buyers add to that.`,
    'Counting only the gain to those already buying.',
  ),
  card(
    12,
    'c5',
    'Uses and limits of consumer surplus',
    'Uses: judging repeat purchases, pricing decisions, price discrimination, cost-benefit study of large projects, and choosing what to tax. Limits: it cannot be measured precisely, is unbounded for necessaries, depends on substitutes, is unclear for prestige goods, and assumes constant marginal utility of money.',
    'A firm with a group of buyers willing to pay more can charge that group a higher price.',
    'Mixing a use with a limitation in a question that asks for one of them.',
  ),
  card(
    13,
    'c6',
    'Indifference curve and map',
    'An indifference curve (also an iso-utility curve) joins all combinations of two goods that give the same satisfaction. An indifference map is a set of such curves, each for a different level of satisfaction. The analysis, here as given by Hicks and Allen, is ordinal: bundles are ranked, not measured.',
    'If 3 plates and 5 glasses satisfy Kavya as much as 4 plates and 4 glasses, both lie on one curve.',
    'Confusing it with the budget line, which joins bundles of equal cost.',
  ),
  card(
    14,
    'c6',
    'Assumptions of indifference curve analysis',
    'The consumer knows all tastes and the economic setting, is rational, can rank all combinations, makes transitive choices, and prefers more to less.',
    'If A is preferred to B and B to C, then A is preferred to C.',
    'Thinking the consumer must say by how much one bundle is better.',
  ),
  card(
    15,
    'c6',
    'Marginal rate of substitution',
    'MRS of X for Y is the amount of Y the consumer will give up for one more unit of X with satisfaction unchanged. It equals MUx ÷ MUy and the slope of the curve (as an absolute value). It diminishes as X rises, because each want is satiable and most goods are imperfect substitutes.',
    'Giving up 6 units of Y for 2 more of X is an MRS of 3.',
    'Forgetting to divide by the gain in X, or inverting the ratio.',
  ),
  card(
    16,
    'c7',
    'Properties of indifference curves',
    'They slope downwards to the right, are convex to the origin, never touch or cross, do not touch either axis, and a higher curve gives more satisfaction.',
    'If two curves crossed, a bundle with more of both goods would be equal to one with less.',
    'Saying curves must be parallel: they need not be, they only must not meet.',
  ),
  card(
    17,
    'c7',
    'Perfect substitutes and perfect complements',
    'Perfect substitutes: straight, parallel lines with a constant MRS. Perfect complements: used in fixed proportions, an L-shaped curve with a right-angle bend, and no defined MRS.',
    'Tyres and rims wanted only in matched pairs are complements: a spare tyre alone adds nothing.',
    'Taking every pair of goods used together as perfect complements.',
  ),
  card(
    18,
    'c8',
    'Budget line',
    'All bundles of two goods that a consumer can buy with the whole income at given prices: PxQx + PyQy = B. Its slope is Px ÷ Py. It meets each axis at income ÷ that good’s price.',
    `With ${r(200)}, X at ${r(20)} and Y at ${r(40)}, the ends are 10 of X and 5 of Y, and the slope is ½.`,
    'Inverting the slope, or dividing the income by the other good’s price.',
  ),
  card(
    19,
    'c8',
    'Shifts of the budget line',
    'A change in income alone moves it parallel. A change in one price alone swings it about its end on the other axis. Doubling income and both prices leaves it where it is.',
    'If X alone gets cheaper, the most Y that can be bought stays the same, while the most X rises.',
    'Thinking a change in the price of X changes how much Y can be bought with the whole income.',
  ),
  card(
    20,
    'c9',
    'Consumer’s equilibrium',
    'The consumer is in equilibrium, with no reason to rearrange purchases, where the budget line is tangent to the highest reachable indifference curve: MRS = MUx ÷ MUy = Px ÷ Py, so MUx ÷ Px = MUy ÷ Py. It assumes a given indifference map, a fixed income wholly spent on the two goods, given prices, homogeneous and divisible goods, and a rational consumer.',
    'With Px ÷ Py = ½, the consumer settles where ½ of Y is just worth one more X.',
    'Choosing a bundle on a higher curve that the income cannot reach.',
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
    text: 'In which order, from most urgent to least urgent, are the three classes of wants usually placed?',
    conventions: [],
    hints: ['Which class is essential for living?'],
    working: [['Order', 'Necessaries make life possible, comforts make it easier, and luxuries are superfluous.']],
    explanation: 'Comforts are less urgent than necessaries, and luxuries are not essential at all.',
    options: ['Comforts, necessaries, luxuries', 'Luxuries, comforts, necessaries', 'Necessaries, comforts, luxuries', 'Necessaries, luxuries, comforts'],
    answer: 'c',
    errors: {
      a: { mistake: 'Placed comforts above necessaries.', why: 'Comforts are less urgent than necessaries.', key: true },
      b: { mistake: 'Reversed the order.', why: 'Luxuries are the least urgent class.' },
      d: { mistake: 'Placed luxuries above comforts.', why: 'Luxuries are superfluous, so they come last.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Asha’s total utility from cups of coffee is 46 utils at 3 cups and 54 utils at 4 cups. What is the marginal utility of the fourth cup?',
    conventions: ['The cups are identical and are taken one after another.'],
    hints: ['Take the total at 3 cups from the total at 4 cups.'],
    working: [['Marginal utility', '54 − 46 = 8 utils']],
    explanation: 'The fourth cup adds 8 utils to the total.',
    options: ['13.5 utils', '100 utils', '54 utils', '8 utils'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the average per cup.', why: '54 ÷ 4 is an average, not the addition from the fourth cup.' },
      b: { mistake: 'Added the two totals.', why: 'The two totals are subtracted.' },
      c: { mistake: 'Gave total utility.', why: 'Marginal utility is the extra from the last cup only.', key: true },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'Which expression gives consumer surplus?',
    conventions: [],
    hints: ['A surplus is what is left over for the buyer.'],
    working: [['Definition', 'The excess of what the consumer is ready to pay over what the consumer pays.']],
    explanation: 'Consumer surplus is the buyer’s net gain from the purchase.',
    options: [
      'What the consumer is ready to pay − what the consumer actually pays',
      'What the consumer actually pays − what the consumer is ready to pay',
      'What the seller receives − what the seller’s cost is',
      'What the consumer is ready to pay + what the consumer actually pays',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Reversed the subtraction.', why: 'A buyer gains when ready to pay more than the price.', key: true },
      c: { mistake: 'Gave the seller’s gain.', why: 'Consumer surplus is the buyer’s gain.' },
      d: { mistake: 'Added the two amounts.', why: 'The surplus is their difference.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c8',
    difficulty: 'easy',
    text: `The price of X is ${r(30)} and the price of Y is ${r(10)}. What is the slope of the budget line, with X on the X-axis, as an absolute value?`,
    conventions: ['The slope is reported as a positive number.'],
    hints: ['The slope is the ratio of the two prices, with the price of X on top.'],
    working: [['Slope', `${r(30)} ÷ ${r(10)} = 3`]],
    explanation: 'One unit of X trades for 3 units of Y at these prices.',
    options: ['1/3', '3', '40', '20'],
    answer: 'b',
    errors: {
      a: { mistake: 'Inverted the price ratio.', why: 'The slope is Px ÷ Py.', key: true },
      c: { mistake: 'Added the two prices.', why: 'The slope is a ratio of prices.' },
      d: { mistake: 'Subtracted the two prices.', why: 'The slope is a ratio of prices.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Rohan’s total utility is 40 utils at 2 units, 50 utils at 3 units and 55 utils at 4 units. Do these figures fit the law of diminishing marginal utility?',
    conventions: ['The units are identical and are consumed one after another.'],
    hints: ['Look at the additions, not the totals.'],
    working: [['Additions', 'Unit 3 adds 10 utils and unit 4 adds 5 utils.']],
    explanation: 'The law is about the additions. Total utility can go on rising while they shrink.',
    options: [
      'No: total utility is still rising',
      'No: total utility should fall at every unit',
      'No: marginal utility should be constant',
      'Yes: each unit adds less than the one before',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Read the law as a statement about total utility.', why: 'A rising total is what falling but positive marginal utility gives.', key: true },
      b: { mistake: 'Took the law to mean a falling total.', why: 'Total utility falls only when marginal utility is negative.' },
      c: { mistake: 'Took the law to mean equal additions.', why: 'The law says the additions shrink.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c4',
    difficulty: 'medium',
    text: `In equilibrium a consumer has a marginal utility of 60 utils from X at a price of ${r(15)}. The price of Y is ${r(25)}. What is the marginal utility of Y?`,
    conventions: ['The consumer spends the whole income on the two goods.'],
    hints: ['MU of X ÷ price of X = MU of Y ÷ price of Y.'],
    working: [
      ['Utility per rupee', `60 ÷ ${r(15)} = 4 utils`],
      ['MU of Y', `4 × ${r(25)} = 100 utils`],
    ],
    explanation: 'The last rupee adds 4 utils on each good.',
    options: ['60 utils', '36 utils', '100 utils', '4 utils'],
    answer: 'c',
    errors: {
      a: { mistake: 'Equated marginal utilities and ignored prices.', why: 'Each marginal utility is divided by its own price first.', key: true },
      b: { mistake: 'Inverted the price ratio.', why: '60 × 15 ÷ 25 scales the wrong way: the dearer good needs the larger marginal utility.' },
      d: { mistake: 'Stopped at the utility per rupee.', why: 'The question asks for the marginal utility of Y.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'A consumer wants tyres and rims only in matched pairs: a spare tyre alone adds nothing. What is the marginal rate of substitution between them?',
    conventions: [],
    hints: ['Does the consumer allow any substitution at all?'],
    working: [['Reasoning', 'Preferences allow no trade of one for the other, so no rate of substitution exists.']],
    explanation: 'For perfect complements the curve is L-shaped and the MRS is not defined.',
    options: [
      'It is constant at 1',
      'It is not defined, as no substitution is possible',
      'It falls steadily along a smooth curve',
      'It rises steadily along a smooth curve',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Took complements for perfect substitutes.', why: 'A constant MRS belongs to perfect substitutes.', key: true },
      c: { mistake: 'Used the ordinary curve.', why: 'A smooth convex curve needs some willingness to substitute.' },
      d: { mistake: 'Used a rising MRS.', why: 'No exchange at all is acceptable here, at any rate.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c9',
    difficulty: 'medium',
    text: `A consumer’s MRS of X for Y is 3. The price of X is ${r(60)} and the price of Y is ${r(20)}. Is the consumer in equilibrium, with the whole income spent?`,
    conventions: ['The MRS of X for Y is reported as a positive number.'],
    hints: ['Compare the MRS with Px ÷ Py.'],
    working: [['Ratio of prices', `${r(60)} ÷ ${r(20)} = 3, which equals the MRS.`]],
    explanation: 'The rate at which the consumer will trade equals the rate at which the market allows trade.',
    options: [
      'No: the MRS must equal 1/3',
      'No: the MRS must equal 1',
      'No: the two prices must be equal',
      'Yes: the MRS equals the ratio of prices',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Inverted the price ratio.', why: 'The condition is MRS = Px ÷ Py.', key: true },
      b: { mistake: 'Thought the goods must trade one for one.', why: 'The condition depends on the ratio of prices.' },
      c: { mistake: 'Equated the prices.', why: 'Prices are given by the market and need not be equal.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c5',
    difficulty: 'complex',
    text: `Market demand for a good is a straight line with no sales at ${r(300)}. At ${r(100)}, 4,000 units are sold. At ${r(200)}, 2,000 units are sold. If the price rises from ${r(100)} to ${r(200)}, by how much does total consumer surplus fall?`,
    conventions: ['Consumer surplus is the triangle below the demand line and above the price.'],
    hints: ['Find the triangle at each price.'],
    working: [
      [`At ${r(100)}`, `½ × 4,000 × ${r(200)} = ${r(400000)}`],
      [`At ${r(200)}`, `½ × 2,000 × ${r(100)} = ${r(100000)}`],
      ['Fall', `${r(400000)} − ${r(100000)} = ${r(300000)}`],
    ],
    explanation: `Those who stay pay ${r(200000)} more, and those who leave lose a further ${r(100000)}.`,
    options: [r(200000), r(300000), r(100000), r(400000)],
    answer: 'b',
    errors: {
      a: { mistake: 'Counted only the buyers who stay.', why: 'The buyers who leave lose their surplus too.', key: true },
      c: { mistake: 'Gave the surplus left at the new price.', why: 'The fall is the old surplus less the new.' },
      d: { mistake: 'Gave the surplus at the old price.', why: 'The fall is the old surplus less the new.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'complex',
    text: `Income is ${r(240)}. The price of X is ${r(30)} and the price of Y is ${r(20)}. The price of X then doubles, with income and the price of Y unchanged. What is now the most Y that can be bought?`,
    conventions: ['Prices do not change with the quantity bought.'],
    hints: ['For the most Y, how much of X is bought?'],
    working: [['All income on Y', `${r(240)} ÷ ${r(20)} = 12 units, as before`]],
    explanation: 'A change in the price of X swings the budget line about its end on the Y-axis, which stays put.',
    options: ['6 units', '4 units', '12 units', '8 units'],
    answer: 'c',
    errors: {
      a: { mistake: 'Halved the old maximum of Y.', why: 'The price of Y has not changed, and the most Y uses no X.', key: true },
      b: { mistake: 'Gave the new maximum of X.', why: `${r(240)} ÷ ${r(60)} = 4 is the most X, not the most Y.` },
      d: { mistake: 'Gave the old maximum of X.', why: `${r(240)} ÷ ${r(30)} = 8 is the old most X, not the most Y.` },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'A consumer moves from 2 units of X and 10 units of Y to 3 units of X and 7 units of Y, with satisfaction unchanged. The marginal utility of Y is 6 utils. What is the marginal utility of X over this move?',
    conventions: ['MRS of X for Y = MU of X ÷ MU of Y, taken over the move.'],
    hints: ['Find the MRS from the two combinations first.'],
    working: [
      ['MRS', '3 units of Y for 1 unit of X, so the MRS is 3.'],
      ['MU of X', '3 × 6 = 18 utils'],
    ],
    explanation: 'The utility gained on the extra X just makes up for the utility lost on 3 units of Y.',
    options: ['18 utils', '3 utils', '2 utils', '6 utils'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the MRS.', why: 'The MRS is the ratio, and the question asks for the marginal utility of X.', key: true },
      c: { mistake: 'Divided by the MRS.', why: 'MU of X = MRS × MU of Y.' },
      d: { mistake: 'Gave the marginal utility of Y.', why: 'The extra X must make up for 3 units of Y, not 1.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: two stalls and ₹ 240'),
  cardsLevel(T, 2, 'Cards: utility, surplus and curves'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E04.feature-of-wants', 'E04.classify-want', 'E04.law-of-diminishing-marginal-utility', 'E04.meaning-of-indifference-curve', 'E04.property-of-indifference-curves', 'E04.condition-for-equilibrium'],
    handwrittenIds: hwIds(1, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2, 4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Utility, spending and surplus', 10, 0.7, {
    templateIds: ['E04.meaning-of-utility', 'E04.total-and-marginal-relation', 'E04.assumption-of-the-law', 'E04.rearrange-spending', 'E04.surplus-from-a-worth-schedule', 'E04.surplus-as-a-triangle', 'E04.uses-and-limits-of-surplus'],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Curves, budgets and choice', 10, 0.7, {
    templateIds: ['E04.mrs-from-a-schedule', 'E04.mrs-from-marginal-utilities', 'E04.shape-from-a-schedule', 'E04.bundle-on-the-budget-line', 'E04.shift-of-the-budget-line', 'E04.moving-towards-equilibrium'],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10, 11) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(6, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Want', definition: 'A wish, desire or motive to own or use goods and services that give satisfaction.' },
  { term: 'Utility', definition: 'The want-satisfying power of a good or service.' },
  { term: 'Conventional necessary', definition: 'A want that arises from habit or social custom, not from survival or efficiency.' },
  { term: 'Total utility (TU)', definition: 'The sum of the marginal utilities of all the units consumed.' },
  { term: 'Marginal utility (MU)', definition: 'The addition to total utility from one more unit.' },
  { term: 'Util', definition: 'An imagined unit in which utility is counted in a schedule.' },
  { term: 'Consumer surplus', definition: 'What a consumer is ready to pay less what the consumer actually pays.' },
  { term: 'Cardinal utility', definition: 'The view that satisfaction can be measured, as in marginal utility analysis.' },
  { term: 'Ordinal utility', definition: 'The view that combinations can be ranked but satisfaction cannot be measured.' },
  { term: 'Transitivity', definition: 'If A is preferred to B and B to C, then A is preferred to C.' },
  { term: 'Indifference curve', definition: 'All combinations of two goods that give the consumer the same satisfaction.' },
  { term: 'Indifference map', definition: 'A set of indifference curves, each for a different level of satisfaction.' },
  { term: 'Marginal rate of substitution (MRS)', definition: 'The amount of Y a consumer will give up for one more unit of X with satisfaction unchanged.' },
  { term: 'Perfect substitutes', definition: 'Goods the consumer will exchange at a constant rate; their indifference curves are straight lines.' },
  { term: 'Perfect complements', definition: 'Goods wanted only in fixed proportions; their indifference curves are L-shaped.' },
  { term: 'Budget line', definition: 'All the bundles of two goods a consumer can buy with the whole income at given prices. Also called the price line.' },
  { term: 'Consumer’s equilibrium', definition: 'The position of maximum satisfaction, with no reason to rearrange purchases.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U2',
    unitTitle: 'Theory of Demand and Supply',
    title: 'Consumer behaviour',
    summary:
      'What wants and utility are, how total and marginal utility move together, why marginal utility diminishes, how a consumer divides income among goods, what consumer surplus measures, and how indifference curves and the budget line find the consumer’s best bundle.',
    order: 4,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
