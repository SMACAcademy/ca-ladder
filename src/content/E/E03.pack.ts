/**
 * E03 Demand and elasticity: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Paper 4 conventions: price elasticity is reported as a positive number (the sign is
 * ignored), the method (percentage, arc, point or geometric) is stated, income and cross
 * elasticities keep their sign, and curves are described in words or tables.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E03';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Determinants and the demand function',
    oneLiner: 'Demand depends on the good’s price, prices of related goods, income, tastes, expectations, population and credit; the demand function writes this as Dx = f(Px, Pr, Y, T, E, N).',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'The law of demand and its exceptions',
    oneLiner: 'Other things equal, quantity demanded moves opposite to price; the main exceptions are Giffen goods, Veblen goods, conspicuous necessities and expected price rises.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Movement along versus shift',
    oneLiner: 'A change in the good’s own price moves buyers along the curve (extension or contraction); any other determinant shifts the curve (increase or decrease).',
    links: ['c1', 'c2'],
  },
  {
    id: 'c4',
    title: 'Price elasticity and its degrees',
    oneLiner: 'Price elasticity = % change in quantity ÷ % change in price, measured from the original values; it runs from 0 (perfectly inelastic) to infinity (perfectly elastic).',
    links: ['c5', 'c6'],
  },
  {
    id: 'c5',
    title: 'Point and arc elasticity',
    oneLiner: 'Point elasticity is (ΔQ ÷ ΔP) × P ÷ Q at one price; arc elasticity uses the sums (or averages) of the old and new price and quantity.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Total outlay and geometric methods',
    oneLiner: 'If spending rises when price falls, demand is elastic; unchanged, unitary; falls, inelastic. On a straight line, elasticity = lower segment ÷ upper segment.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c7',
    title: 'Income elasticity',
    oneLiner: '% change in quantity ÷ % change in income: above 1 for a luxury, between 0 and 1 for a necessity, below 0 for an inferior good.',
    links: ['c4', 'c8'],
  },
  {
    id: 'c8',
    title: 'Cross elasticity',
    oneLiner: '% change in quantity of X ÷ % change in price of Y: positive for substitutes, negative for complements, zero for unrelated goods.',
    links: ['c4', 'c7'],
  },
  {
    id: 'c9',
    title: 'Advertisement elasticity',
    oneLiner: '% change in sales ÷ % change in advertising spending: it tells a firm how far extra advertising lifts sales.',
    links: ['c4', 'c7'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: tea at ₹ 10 a cup, raised to ₹ 12; daily sales fall from 500 to 450 cups. */
const STORY = { p1: 10, p2: 12, q1: 500, q2: 450 };
const outlay = (p: number, q: number) => p * q;

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E03:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `Meera raises the price of a cup of tea from ${r(10)} to ${r(12)}, and daily sales fall from 500 cups to 450 cups. What is the price elasticity of demand by the percentage method?`,
    },
    conventions: [
      'Use the percentage method: the change in quantity as a share of the original quantity, divided by the change in price as a share of the original price.',
      'Price elasticity is reported as a positive number: ignore the minus sign.',
    ],
    hints: ['Quantity falls by 50 out of 500; price rises by 2 out of 10.'],
    working: [
      { title: 'Change in quantity', text: '50 ÷ 500 = 10%' },
      { title: 'Change in price', text: `${r(2)} ÷ ${r(10)} = 20%` },
      { title: 'Elasticity', text: '10% ÷ 20% = 0.50' },
    ],
    explanation: 'A 20% price rise cuts sales by 10%, so the elasticity is 0.50: demand for tea at this stall is inelastic.',
    options: [
      { id: 'a', text: '0.67' },
      { id: 'b', text: '2.00' },
      { id: 'c', text: '0.50' },
      { id: 'd', text: '0.58' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Took the new price and quantity as the base.', why: 'The percentage method measures each change from the original price and quantity.', key: true },
      { value: 'b', mistake: 'Divided the price change by the quantity change.', why: 'Elasticity puts the change in quantity on top.' },
      { value: 'd', mistake: 'Used the arc (mid-point) formula.', why: 'The question asks for the percentage method, which divides by the original values.' },
    ],
  },
  {
    id: 'lesson:E03:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Coffee, a substitute for tea, becomes dearer. The price of tea at Meera’s stall stays the same. What happens to the demand for tea?' },
    conventions: ['All other determinants of demand stay unchanged.'],
    hints: ['Has the price of tea itself changed?'],
    working: [{ title: 'Own price or another determinant?', text: 'The price of a substitute changed, so the whole demand curve for tea shifts.' }],
    explanation: 'Dearer coffee sends buyers to tea at every price: an increase in demand, a shift of the curve to the right.',
    options: [
      { id: 'a', text: 'An increase in demand: the demand curve shifts to the right' },
      { id: 'b', text: 'An extension of demand: a movement down along the same demand curve' },
      { id: 'c', text: 'A decrease in demand: the demand curve shifts to the left' },
      { id: 'd', text: 'A contraction of demand: a movement up along the same demand curve' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated a change in another determinant as a movement along the curve.', why: 'Only a change in tea’s own price moves buyers along its curve.', key: true },
      { value: 'c', mistake: 'Got the direction of the shift wrong.', why: 'A dearer substitute raises demand for tea.' },
      { value: 'd', mistake: 'Took it as a movement caused by a price rise.', why: 'The price of tea has not changed.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A tea stall in winter**',
      `Meera runs a tea stall near a bus stand and sells 500 cups a day at ${r(STORY.p1)} a cup. Milk has become dearer, so Meera raises the price to ${r(STORY.p2)}. Sales fall to 450 cups.`,
      '',
      'Three questions follow. Did the higher price cost Meera customers? By how much, compared with the price rise? And did the day’s takings go up or down?',
      '',
      `Later in the season a coffee kiosk nearby raises its prices, and Meera sells more tea at the same price as before. That is a different kind of change: the price of tea did not move at all.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why buyers take fewer cups at a higher price**',
      'Each extra cup gives a buyer less satisfaction than the last (diminishing marginal utility), so buyers pay a high price only for the first few. A price rise also cuts what their money will buy (the income effect) and makes substitutes such as coffee relatively cheaper (the substitution effect).',
      'Elasticity compares percentages, not rupees and cups, so that a tea stall and a car showroom can be compared on one scale.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Determinants**: the good’s own price, prices of substitutes and complements, disposable income, tastes, expectations, population and its age make-up, national income and its distribution, credit and interest rates, and government taxes, subsidies and bans. Tastes are moved by others too: the **bandwagon (demonstration) effect** raises demand because others buy, the **snob effect** lowers it for the same reason, and the **Veblen effect** raises it because the price is high. **Demand function**: Dx = f(Px, Pr, Y, T, E, N).',
      '• **Law of demand**: other things equal, quantity demanded moves opposite to price. **Main exceptions**: Giffen goods (an inferior staple whose negative income effect outweighs the substitution effect), Veblen goods (bought for status), conspicuous necessities (part of the expected standard of living), and buying ahead of an expected price rise (strictly a change in expectations, which were held constant). Others listed: speculative goods such as shares, necessaries bought in minimum quantities whatever the price, and incomplete information or impulse buying.',
      '• **Movement or shift**: own price changes move buyers along the curve (extension or contraction); other determinants shift it (increase or decrease).',
      '• **Price elasticity** = % change in quantity ÷ % change in price, from the original values, reported as a positive number. **Arc**: [ΔQ ÷ (Q1 + Q2)] ÷ [ΔP ÷ (P1 + P2)]. **Point**: (ΔQ ÷ ΔP) × P ÷ Q. **Geometric**: lower segment ÷ upper segment of a straight-line curve.',
      '• **Degrees**: 0 perfectly inelastic (vertical curve); below 1 inelastic; 1 unitary; above 1 elastic; infinite perfectly elastic (horizontal curve).',
      '• **Income elasticity**: above 1 luxury, 0 to 1 necessity, below 0 inferior. **Cross elasticity**: positive substitutes, negative complements. **Advertisement elasticity**: % change in sales ÷ % change in advertising. These keep their sign.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The total outlay method on Meera’s tea',
      head: ['Price a cup', 'Cups a day', 'Total outlay', 'Reading'],
      rows: [
        [r(STORY.p1), String(STORY.q1), r(outlay(STORY.p1, STORY.q1)), 'Before'],
        [r(STORY.p2), String(STORY.q2), r(outlay(STORY.p2, STORY.q2)), 'Price up, outlay up: inelastic'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: the same change, two methods',
    steps: [
      { title: 'The facts', md: `Meera’s price rises from ${r(10)} to ${r(12)}; sales fall from 500 to 450 cups.` },
      { title: 'Percentage method', md: '(50 ÷ 500) ÷ (2 ÷ 10) = 10% ÷ 20% = 0.50.' },
      { title: 'Arc method', md: '[50 ÷ (500 + 450)] ÷ [2 ÷ (10 + 12)] = 0.0526 ÷ 0.0909 = 0.58 (to two decimals).' },
      {
        title: 'Why they differ',
        md: `The percentage method measures from the starting point, so a price fall from ${r(12)} back to ${r(10)} would give a different answer (0.67). The arc method uses both ends and gives 0.58 whichever way the price moves.`,
      },
      { title: 'Verdict', md: `Both are below 1, and total outlay rose from ${r(5000)} to ${r(5400)}: demand is inelastic.` },
    ],
  },
  {
    type: 'example',
    title: 'Reading a straight-line demand curve',
    md: `A straight-line demand curve meets the price axis at ${r(100)} and the quantity axis at 1,000 cups. At a price of ${r(40)}, 600 cups are demanded. The lower segment (from the point to the quantity axis) and the upper segment (from the point to the price axis) are in the ratio 40 : 60, so elasticity there is 0.67. At ${r(50)}, the mid-point, it is exactly 1; above the mid-point demand is elastic, below it inelastic.`,
  },
  {
    type: 'why',
    md: [
      '**Why total outlay tells you the elasticity**',
      'Outlay is price × quantity. When price falls, the price part pulls outlay down and the quantity part pulls it up. If quantity rises proportionately more than price falls (elastic demand), outlay rises; if less (inelastic), outlay falls; if exactly in proportion (unitary), outlay is unchanged.',
      'The method gives the degree of elasticity, not its exact value.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E03.card-${String(n).padStart(2, '0')}`,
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
    'Determinants of demand',
    'The good’s own price, prices of related goods (substitutes and complements), buyers’ disposable income, tastes and preferences, expectations of future prices, size and age make-up of the population, the level and distribution of national income, availability of credit and interest rates, and government policy (taxes, subsidies, bans).',
    'Demand for school bags rises in June as a new term begins (season and population), even at an unchanged price.',
    'Listing the cost of raw materials or technology, which decide supply, not demand.',
  ),
  card(
    2,
    'c1',
    'The demand function',
    'Dx = f(Px, Pr, Y, T, E, N): quantity demanded of X depends on its own price, prices of related goods, income, tastes, expectations and the number of buyers. A linear form is Qd = a − bP + cI.',
    `With Qd = 600 − 5P + 2I, a price of ${r(40)} and income of ₹ 50 thousand give 600 − 200 + 100 = 500 units.`,
    'Dropping the minus sign on the price term, which is the law of demand itself.',
  ),
  card(
    3,
    'c2',
    'The law of demand',
    'Other things remaining the same, quantity demanded rises when price falls and falls when price rises. It rests on diminishing marginal utility, the income and substitution effects, new buyers at lower prices and more uses for a cheaper good.',
    `Bananas at ${r(60)} a dozen sell 200 dozen a day; at ${r(50)}, 250 dozen.`,
    'Forgetting “other things remaining the same”: if income rises too, more may be bought at a higher price without breaking the law.',
  ),
  card(
    4,
    'c2',
    'Giffen good',
    'An inferior staple of poor households whose negative income effect is stronger than its substitution effect, so a price rise leads them to buy more of it. Every Giffen good is inferior; few inferior goods are Giffen goods.',
    'When coarse millet becomes dearer, a poor family can no longer afford pulses, so it buys more millet to fill the gap.',
    'Calling every inferior good a Giffen good, or confusing it with a Veblen good.',
  ),
  card(
    5,
    'c2',
    'Veblen goods and conspicuous necessities',
    'A Veblen good is bought to display wealth, so a higher price can raise its demand. A conspicuous necessity, such as a refrigerator, has become part of the expected standard of living, so it is bought even after a price rise.',
    `A designer watch sells more after its price is raised to ${r(250000)}; households keep buying smartphones even when prices go up.`,
    'Explaining these by income and substitution effects, which explain the Giffen case.',
  ),
  card(
    6,
    'c3',
    'Movement along versus shift',
    'A change in the good’s own price moves buyers along the same curve: extension (price falls) or contraction (price rises). A change in any other determinant shifts the curve: increase (right) or decrease (left).',
    'Cheaper tea: extension of tea demand. Dearer coffee: increase in tea demand. Dearer sugar: decrease in tea demand.',
    'Saying “demand increased” when only the good’s own price fell; that is an extension of demand.',
  ),
  card(
    7,
    'c4',
    'Price elasticity: percentage method',
    'Ep = (ΔQ ÷ Q) ÷ (ΔP ÷ P), with the original price and quantity as the base. It is reported as a positive number.',
    `Price ${r(50)} to ${r(40)}, quantity 200 to 260: 30% ÷ 20% = 1.50.`,
    'Taking the new price and quantity as the base.',
  ),
  card(
    8,
    'c4',
    'Degrees of price elasticity',
    'Perfectly inelastic (0, vertical curve); relatively inelastic (below 1); unitary (1, rectangular hyperbola); relatively elastic (above 1); perfectly elastic (infinite, horizontal curve).',
    'A 10% price fall raising quantity by 4% is relatively inelastic; by 25%, relatively elastic.',
    'Mixing up “relatively inelastic” (some response) with “perfectly inelastic” (no response at all).',
  ),
  card(
    9,
    'c5',
    'Arc elasticity',
    'Elasticity over a stretch of the curve: [ΔQ ÷ (Q1 + Q2)] ÷ [ΔP ÷ (P1 + P2)]. It gives the same answer whichever way the price moves.',
    `Price ${r(20)} to ${r(30)}, quantity 120 to 80: (40 ÷ 200) ÷ (10 ÷ 50) = 1.00.`,
    'Using the original values only, which is the percentage method, or dividing one change by a sum and the other by an average.',
  ),
  card(
    10,
    'c5',
    'Point elasticity from a demand function',
    'For Q = a − bP, point elasticity at price P is b × P ÷ Q, where Q is the quantity at that price. It changes along a straight line.',
    `Q = 1,000 − 4P at ${r(100)}: Q = 600, so elasticity = 4 × 100 ÷ 600 = 0.67.`,
    'Giving the coefficient b (ΔQ ÷ ΔP) as the elasticity, without scaling it by P ÷ Q.',
  ),
  card(
    11,
    'c6',
    'Total outlay method',
    'Compare total spending before and after a price change. Price falls and outlay rises: elastic. Outlay unchanged: unitary. Outlay falls: inelastic. A price rise reverses the outlay changes.',
    `Price ${r(8)} to ${r(6)}, quantity 300 to 400: outlay stays at ${r(2400)}, so demand is unitary elastic.`,
    'Reading the rule the wrong way round when the price rises instead of falls.',
  ),
  card(
    12,
    'c6',
    'Geometric (point) method',
    'On a straight-line demand curve, elasticity at a point = lower segment ÷ upper segment. It is 1 at the mid-point, above 1 above it and below 1 below it; infinite where the line meets the price axis and 0 where it meets the quantity axis.',
    `Line from ${r(100)} on the price axis: at ${r(40)}, elasticity = 40 ÷ 60 = 0.67; at ${r(75)}, 75 ÷ 25 = 3.`,
    'Dividing the upper segment by the lower segment.',
  ),
  card(
    13,
    'c7',
    'Income elasticity',
    'Ey = % change in quantity ÷ % change in income, sign kept. Above 1: luxury (its share of income rises). Equal to 1: share of income unchanged. Between 0 and 1: necessity. Zero: no response. Below 0: inferior good. It is usually larger in the long run, and a firm whose Ey is above 1 sees sales swing with the business cycle.',
    `Income ${r(40000)} to ${r(50000)} (25%); purchases of broken rice 20 kg to 18 kg (−10%): Ey = −0.40, an inferior good.`,
    'Dropping the minus sign, which hides that the good is inferior.',
  ),
  card(
    14,
    'c8',
    'Cross elasticity',
    'Exy = % change in quantity of X ÷ % change in price of Y, sign kept. Positive: substitutes (infinite for perfect substitutes; the larger, the closer). Negative: complements, though a strong income effect can also give a negative value. Zero: unrelated goods.',
    `Tea leaves ${r(200)} to ${r(250)} (25%); coffee demand 400 to 460 packets (15%): Exy = 0.60, substitutes.`,
    'Reading a positive value as complements, or dropping the sign of a negative one.',
  ),
  card(
    15,
    'c9',
    'Advertisement elasticity',
    'Ea = % change in sales ÷ % change in advertising spending. Above 1: sales respond more than in proportion; between 0 and 1: less than in proportion.',
    `Budget ${r(400000)} to ${r(500000)} (25%) with Ea = 0.5: sales rise 12.5%, from 8,000 to 9,000 units.`,
    'Measuring the budget change from the new budget.',
  ),
  card(
    16,
    'c4',
    'What makes demand more elastic',
    'Close substitutes, a large share of income spent on the good, a luxury rather than a necessity, many uses, and a longer time to adjust all make demand more elastic. Habit-forming goods, goods with a tiny share of income, goods tied to another (printer cartridges), cheap items used with a costly one, and goods at the very top or very bottom of the price range are inelastic; the middle of the price range is elastic.',
    `Salt at ${r(25)} a kg is inelastic (no substitute, tiny share of income); one brand of biscuits among many is elastic.`,
    'Thinking a dear good must be elastic; what matters is substitutes and the share of income.',
  ),
  card(
    17,
    'c1',
    'Bandwagon, demonstration, snob and Veblen effects',
    'External effects on tastes. Bandwagon or demonstration effect: a buyer wants a good because others have it, so demand rises. Snob effect: a buyer drops a good because others have it, so demand falls; it depends on what others consume. Veblen effect: a buyer wants a good because it is dear; it depends on the price.',
    'Friends all buy a new phone and so does Ravi (bandwagon); a rich buyer drops a handbag once it is common (snob); a jeweller raises prices and sells more (Veblen).',
    'Mixing up the snob and Veblen effects: the first reacts to other buyers, the second to the price.',
  ),
  card(
    18,
    'c2',
    'Other exceptions to the law of demand',
    'Besides Giffen goods, Veblen goods and conspicuous necessities: speculative goods such as shares, bought more as prices rise; necessaries, bought in minimum quantities whatever the price; and incomplete information or impulse buying. Buying ahead of an expected price rise is strictly a change in expectations, which the law holds constant.',
    'Investors buy more of a share as its price climbs, expecting it to climb further.',
    'Calling every price rise with more buying a Giffen case.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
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

const ABS = 'Price elasticity is reported as a positive number: ignore the minus sign.';
const PCT = 'Use the percentage method: the change in quantity as a share of the original quantity, divided by the change in price as a share of the original price.';
const ARC = 'Use the arc (mid-point) method: each change is divided by the sum (or average) of the old and new values.';
const SIGN = 'The sign is kept: a negative elasticity is shown with a minus sign.';
const BASE = 'Percentage changes are measured from the original values.';
const FIXED = 'All other determinants of demand stay unchanged.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which of these is a determinant of the demand for a good, but not of its supply?',
    conventions: [],
    hints: ['Demand is about buyers; supply is about sellers and their costs.'],
    working: [['Buyers or sellers?', 'Buyers’ income decides what they can afford; the other three change the cost of producing the good.']],
    explanation: 'The income of buyers works on demand. Raw-material costs, technology and the number of firms work on supply.',
    options: ['The cost of raw materials used to make it', 'The income of its buyers', 'The technology used to produce it', 'The number of firms producing it'],
    answer: 'b',
    errors: {
      a: { mistake: 'Picked a cost of production.', why: 'Raw-material costs change what sellers offer: a supply factor.', key: true },
      c: { mistake: 'Picked a factor that works on supply.', why: 'Technology changes the cost of producing the good.' },
      d: { mistake: 'Picked a factor that works on supply.', why: 'The number of producers changes what is offered for sale.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'In a drought-hit district, the price of jowar rises. Poor families, who spend most of their income on it, can no longer afford vegetables and buy more jowar than before. Jowar is behaving as',
    conventions: [],
    hints: ['Who are the buyers, and is the good a luxury or a cheap staple?'],
    working: [['Reading the case', 'A cheap staple of the poor, bought in larger quantity after a price rise because dearer foods are dropped.']],
    explanation: 'Jowar here is a Giffen good: its negative income effect outweighs the substitution effect.',
    options: ['a Veblen good', 'a conspicuous necessity', 'a normal good obeying the law of demand', 'a Giffen good'],
    answer: 'd',
    errors: {
      a: { mistake: 'Mixed it up with a Veblen good.', why: 'A Veblen good is bought for status by the rich; jowar is a staple of the poor.', key: true },
      b: { mistake: 'Called it a conspicuous necessity.', why: 'A conspicuous necessity is bought because it is part of the expected standard of living, not because dearer foods are dropped.' },
      c: { mistake: 'Said the law holds.', why: 'More is bought at a higher price, so the law fails here.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'Petrol becomes much dearer. What happens to the demand for petrol cars?',
    conventions: [FIXED, 'Petrol and petrol cars are complements.'],
    hints: ['Has the price of the cars changed?', 'Dearer fuel makes owning the car costlier.'],
    working: [['Own price or another determinant?', 'The price of a complement rose, so the demand curve for cars shifts to the left.']],
    explanation: 'A dearer complement lowers demand for cars at every price: a decrease in demand.',
    options: [
      'A decrease in demand: the demand curve shifts to the left',
      'A contraction of demand: a movement up along the same demand curve',
      'An increase in demand: the demand curve shifts to the right',
      'An extension of demand: a movement down along the same demand curve',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Treated a change in another determinant as a movement along the curve.', why: 'Only a change in the cars’ own price moves buyers along their curve.', key: true },
      c: { mistake: 'Got the direction of the shift wrong.', why: 'A dearer complement lowers demand.' },
      d: { mistake: 'Took it as a movement caused by a price fall.', why: 'The price of cars has not changed.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: `The price of a notebook falls from ${r(50)} to ${r(40)}, and weekly sales rise from 200 to 260. What is the price elasticity of demand?`,
    conventions: [PCT, ABS],
    hints: ['Quantity rises by 60 out of 200; price falls by 10 out of 50.'],
    working: [
      ['Change in quantity', '60 ÷ 200 = 30%'],
      ['Change in price', `${r(10)} ÷ ${r(50)} = 20%`],
      ['Elasticity', '30% ÷ 20% = 1.50'],
    ],
    explanation: 'Quantity rises 30% for a 20% price cut, so the elasticity is 1.50: demand is elastic.',
    options: ['0.92', '1.17', '1.50', '0.67'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the new price and quantity as the base.', why: 'The percentage method measures each change from the original values.', key: true },
      b: { mistake: 'Used the arc (mid-point) formula.', why: 'The question asks for the percentage method.' },
      d: { mistake: 'Divided the price change by the quantity change.', why: 'Elasticity puts the change in quantity on top.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: `The price of a juice bottle rises from ${r(20)} to ${r(30)}, and daily sales fall from 120 to 80 bottles. What is the arc elasticity of demand?`,
    conventions: [ARC, ABS],
    hints: ['Arc elasticity = [ΔQ ÷ (Q1 + Q2)] ÷ [ΔP ÷ (P1 + P2)].'],
    working: [
      ['Quantity term', '40 ÷ (120 + 80) = 0.2'],
      ['Price term', '10 ÷ (20 + 30) = 0.2'],
      ['Arc elasticity', '0.2 ÷ 0.2 = 1.00'],
    ],
    explanation: 'Measured against the mid-points, quantity and price change in the same proportion: arc elasticity is 1.00.',
    options: ['1.50', '1.00', '0.67', '2.00'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the new price and quantity as the base.', why: 'The arc method uses the sums of the old and new values.' },
      c: { mistake: 'Used the percentage method, dividing by the original values.', why: 'Arc elasticity divides by the sums (or averages) of the old and new values.', key: true },
      d: { mistake: 'Divided the quantity change by the average but the price change by the sum.', why: 'Use sums for both terms, or averages for both.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: `A stationer cuts the price of a pen from ${r(8)} to ${r(6)}, and monthly sales rise from 300 to 400 pens. By the total outlay method, demand is`,
    conventions: [FIXED, 'Total outlay = price × quantity demanded.'],
    hints: ['Work out total outlay before and after the price cut.'],
    working: [
      ['Outlay before', `${r(8)} × 300 = ${r(2400)}`],
      ['Outlay after', `${r(6)} × 400 = ${r(2400)}`],
    ],
    explanation: 'Outlay is unchanged at the lower price, so demand is unitary elastic.',
    options: ['elastic (greater than 1)', 'inelastic (less than 1)', 'unitary elastic (equal to 1)', 'perfectly inelastic (zero)'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the rise in quantity as elastic demand.', why: 'The test is total outlay, and it is unchanged.', key: true },
      b: { mistake: 'Misread the change in outlay.', why: 'Outlay neither rises nor falls.' },
      d: { mistake: 'Took demand as perfectly inelastic.', why: 'Quantity did change, so elasticity is not zero.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: `A straight-line demand curve meets the price axis at ${r(100)} and the quantity axis at 1,000 units. What is the price elasticity of demand at the point where the price is ${r(40)}?`,
    conventions: ['Use the geometric method: elasticity at a point = lower segment ÷ upper segment of the demand line.', ABS, 'Give the elasticity correct to two decimal places.'],
    hints: ['The segments are in the ratio of the price at the point to the price gap above it.'],
    working: [['Lower ÷ upper segment', `${r(40)} ÷ (${r(100)} − ${r(40)}) = 40 ÷ 60 = 0.67`]],
    explanation: 'Below the mid-point of the line, demand is inelastic: 0.67 at a price of ₹ 40.',
    options: ['1.50', '0.40', '0.60', '0.67'],
    answer: 'd',
    errors: {
      a: { mistake: 'Divided the upper segment by the lower segment.', why: 'Point elasticity is the lower segment ÷ the upper segment.', key: true },
      b: { mistake: 'Divided the lower segment by the whole line.', why: 'The lower segment is compared with the upper segment.' },
      c: { mistake: 'Divided the upper segment by the whole line.', why: 'Elasticity is lower segment ÷ upper segment.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: `A household’s monthly income rises from ${r(40000)} to ${r(50000)}, and its purchases of broken rice fall from 20 kg to 18 kg a month. What is the income elasticity of demand, and what kind of good is broken rice for this household?`,
    conventions: [BASE, SIGN, 'Prices stay unchanged.'],
    hints: ['Income elasticity = % change in quantity ÷ % change in income.'],
    working: [
      ['Change in quantity', '−2 ÷ 20 = −10%'],
      ['Change in income', `${r(10000)} ÷ ${r(40000)} = 25%`],
      ['Income elasticity', '−10% ÷ 25% = −0.40: inferior'],
    ],
    explanation: 'Purchases fall as income rises, so the income elasticity is negative (−0.40) and broken rice is an inferior good here.',
    options: ['0.40: a normal good and a necessity', '−0.40: an inferior good', '−2.50: an inferior good', '−0.40: a normal good and a necessity'],
    answer: 'b',
    errors: {
      a: { mistake: 'Dropped the minus sign.', why: 'Purchases fell as income rose, so the elasticity is negative.', key: true },
      c: { mistake: 'Divided the income change by the quantity change.', why: 'The change in quantity goes on top.' },
      d: { mistake: 'Called a good with negative income elasticity a necessity.', why: 'A negative value marks an inferior good.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c8',
    difficulty: 'complex',
    text: `The price of tea leaves rises from ${r(200)} to ${r(250)} a packet, and the weekly demand for coffee powder in a town rises from 400 to 460 packets. What is the cross elasticity of demand for coffee with respect to the price of tea, and how are the goods related?`,
    conventions: [BASE, SIGN, FIXED],
    hints: ['Cross elasticity = % change in quantity of coffee ÷ % change in price of tea.'],
    working: [
      ['Change in quantity of coffee', '60 ÷ 400 = 15%'],
      ['Change in price of tea', `${r(50)} ÷ ${r(200)} = 25%`],
      ['Cross elasticity', '15% ÷ 25% = 0.60: substitutes'],
    ],
    explanation: 'Coffee demand moves with the price of tea, so the cross elasticity is positive (0.60) and the goods are substitutes.',
    options: ['0.60: complements', '1.67: substitutes', '0.60: substitutes', '0.65: substitutes'],
    answer: 'c',
    errors: {
      a: { mistake: 'Read the sign the wrong way round.', why: 'A positive cross elasticity means substitutes.', key: true },
      b: { mistake: 'Divided the price change by the quantity change.', why: 'The change in quantity of coffee goes on top.' },
      d: { mistake: 'Took the new values as the base.', why: 'Percentage changes are measured from the original values.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c9',
    difficulty: 'complex',
    text: `A firm sells 8,000 units a month with an advertising budget of ${r(400000)}. Its advertisement elasticity of demand is 0.5. If the budget is raised to ${r(500000)}, how many units a month will it sell?`,
    conventions: [BASE, 'The price and all other determinants stay unchanged.'],
    hints: ['% change in sales = advertisement elasticity × % change in advertising.'],
    working: [
      ['Change in advertising', `${r(100000)} ÷ ${r(400000)} = 25%`],
      ['Change in sales', '0.5 × 25% = 12.5%'],
      ['New sales', '8,000 × 1.125 = 9,000'],
    ],
    explanation: 'A 25% rise in advertising with elasticity 0.5 lifts sales by 12.5%, to 9,000 units.',
    options: ['8,800 units', '12,000 units', '10,000 units', '9,000 units'],
    answer: 'd',
    errors: {
      a: { mistake: 'Measured the budget change from the new budget.', why: 'Percentage changes are measured from the original budget.', key: true },
      b: { mistake: 'Divided the budget change by the elasticity.', why: 'The change in sales is elasticity × change in advertising.' },
      c: { mistake: 'Raised sales by the same percentage as the budget.', why: 'That holds only for an elasticity of 1.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a tea stall in winter'),
  cardsLevel(T, 2, 'Cards: rules, exceptions and formulas'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E03.determinant-of-demand', 'E03.law-exception-identify', 'E03.movement-or-shift', 'E03.degree-of-elasticity', 'E03.good-from-income-response'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Methods of measuring elasticity', 10, 0.7, {
    templateIds: [
      'E03.price-for-sales-target',
      'E03.new-quantity-after-price-change',
      'E03.arc-elasticity',
      'E03.point-elasticity-from-function',
      'E03.arc-elasticity-from-function',
      'E03.geometric-point-elasticity',
      'E03.total-outlay-schedule',
    ],
    handwrittenIds: hwIds(6, 7),
  }),
  questionLevel(T, 7, 'medium', 'Exceptions, shifts, income and cross', 10, 0.7, {
    templateIds: ['E03.law-reasons', 'E03.external-effect-on-demand', 'E03.which-change-shifts-demand', 'E03.income-elasticity-and-class', 'E03.cross-elasticity-and-relation', 'E03.advertisement-new-sales'],
    handwrittenIds: hwIds(8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Demand', definition: 'The quantity of a good buyers are willing and able to buy at each price, over a period of time.' },
  { term: 'Demand function', definition: 'A statement of how quantity demanded depends on its determinants: Dx = f(Px, Pr, Y, T, E, N).' },
  { term: 'Law of demand', definition: 'Other things remaining the same, quantity demanded moves in the opposite direction to price.' },
  { term: 'Giffen good', definition: 'An inferior staple whose negative income effect outweighs its substitution effect, so more is bought at a higher price.' },
  { term: 'Veblen good', definition: 'A good bought to display wealth, whose demand can rise as its price rises.' },
  { term: 'Conspicuous necessity', definition: 'A good that has become part of the expected standard of living and is bought even after its price rises.' },
  { term: 'Extension and contraction', definition: 'Movements along the same demand curve caused by a fall or a rise in the good’s own price.' },
  { term: 'Increase and decrease in demand', definition: 'Shifts of the whole demand curve to the right or left, caused by a change in a determinant other than own price.' },
  { term: 'Price elasticity of demand', definition: 'The percentage change in quantity demanded divided by the percentage change in price.' },
  { term: 'Arc elasticity', definition: 'Elasticity over a stretch of the demand curve, measured against the sums or averages of the old and new values.' },
  { term: 'Point elasticity', definition: 'Elasticity at one point on the demand curve: (ΔQ ÷ ΔP) × P ÷ Q.' },
  { term: 'Total outlay', definition: 'Total spending by buyers on a good: price × quantity demanded.' },
  { term: 'Income elasticity of demand', definition: 'The percentage change in quantity demanded divided by the percentage change in income.' },
  { term: 'Cross elasticity of demand', definition: 'The percentage change in quantity demanded of one good divided by the percentage change in the price of another.' },
  { term: 'Advertisement elasticity', definition: 'The percentage change in sales divided by the percentage change in advertising spending.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U2',
    unitTitle: 'Theory of Demand and Supply',
    title: 'Demand and elasticity',
    summary:
      'What decides demand and how the demand function writes it, the law of demand and its exceptions, movements along and shifts of the curve, and elasticity: price elasticity by the percentage, arc, point, total outlay and geometric methods, with income, cross and advertisement elasticity.',
    order: 3,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
