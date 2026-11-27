/**
 * E05 Supply and market equilibrium: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Paper 4 conventions: the method of measuring elasticity is stated, and curves
 * are described in words or tables.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E05';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'What supply is and what decides it',
    oneLiner: 'Supply is what sellers are willing and able to offer at each price in a period; it depends on own price, related goods, input prices, technology, government policy, competition, expectations and the number of sellers.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'The law of supply and market supply',
    oneLiner: 'Other things equal, quantity supplied moves with price; market supply adds what all sellers offer at each price; very high wages can cut the labour offered.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Movement along versus shift',
    oneLiner: 'A change in own price moves sellers along the curve (expansion or contraction); any other determinant shifts it (increase or decrease in supply).',
    links: ['c1', 'c2'],
  },
  {
    id: 'c4',
    title: 'Elasticity of supply and its degrees',
    oneLiner: 'Es = % change in quantity supplied ÷ % change in price; it runs from 0 (perfectly inelastic, vertical) through 1 to infinity (perfectly elastic, horizontal).',
    links: ['c5', 'c6'],
  },
  {
    id: 'c5',
    title: 'Point and arc measures',
    oneLiner: 'Point: Es = (dQ ÷ dP) × (P ÷ Q). Arc: uses the sums of the old and new values. On a straight line the point formula shows: from the origin unit elastic, from the price axis elastic, from the quantity axis inelastic.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'What decides elasticity of supply',
    oneLiner: 'The more easily sellers can change output, the more elastic supply is: time, spare capacity, cost of extra output, stocks, inputs, mobility of factors and competition all matter.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c7',
    title: 'Equilibrium price and quantity',
    oneLiner: 'The market clears where quantity demanded equals quantity supplied; excess supply pushes the price down and excess demand pushes it up.',
    links: ['c8', 'c9'],
  },
  {
    id: 'c8',
    title: 'Effects of shifts on equilibrium',
    oneLiner: 'More demand raises price and quantity; more supply lowers price and raises quantity; when both curves move, compare the two shifts.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c9',
    title: 'Surplus and social efficiency',
    oneLiner: 'Producer surplus is the price received above the least acceptable price; with consumer surplus it makes up social surplus, which is largest at the market equilibrium.',
    links: ['c7', 'c8'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E05:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `The price of jaggery rises from ${r(50)} to ${r(60)} a kg, and Lakshmi’s weekly output rises from 400 kg to 520 kg. What is the elasticity of supply by the percentage method?`,
    },
    conventions: ['Use the percentage method: the change in quantity supplied as a share of the original quantity, divided by the change in price as a share of the original price.'],
    hints: ['Quantity rises by 120 out of 400; price rises by 10 out of 50.'],
    working: [
      { title: 'Change in quantity', text: '120 ÷ 400 = 30%' },
      { title: 'Change in price', text: `${r(10)} ÷ ${r(50)} = 20%` },
      { title: 'Elasticity', text: '30% ÷ 20% = 1.50' },
    ],
    explanation: 'A 20% price rise brings 30% more output, so Es = 1.50: supply is relatively elastic.',
    options: [
      { id: 'a', text: '0.67' },
      { id: 'b', text: '1.38' },
      { id: 'c', text: '1.50' },
      { id: 'd', text: '1.43' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Divided the price change by the quantity change.', why: 'Elasticity puts the change in quantity on top.', key: true },
      { value: 'b', mistake: 'Took the new price and quantity as the base.', why: 'The percentage method measures each change from the original price and quantity.' },
      { value: 'd', mistake: 'Used the arc formula.', why: 'The question asks for the percentage method, which divides by the original values.' },
    ],
  },
  {
    id: 'lesson:E05:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Sugarcane, the main input for jaggery, becomes dearer. The price of jaggery has not yet changed. What happens to the supply of jaggery?' },
    conventions: ['All other determinants of supply stay unchanged.'],
    hints: ['Has the price of jaggery itself changed?'],
    working: [{ title: 'Own price or another determinant?', text: 'An input price changed, so the whole supply curve shifts.' }],
    explanation: 'A dearer input raises cost, so less is offered at every price: a decrease in supply, a shift of the curve to the left.',
    options: [
      { id: 'a', text: 'Contraction of supply: a downward movement along the same supply curve' },
      { id: 'b', text: 'Decrease in supply: the supply curve shifts to the left' },
      { id: 'c', text: 'Increase in supply: the supply curve shifts to the right' },
      { id: 'd', text: 'Expansion of supply: an upward movement along the same supply curve' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Treated a change in another determinant as a movement along the curve.', why: 'Only a change in the good’s own price moves sellers along the curve.', key: true },
      { value: 'c', mistake: 'Got the direction of the shift wrong.', why: 'A dearer input lowers what is offered at each price.' },
      { value: 'd', mistake: 'Took it as a movement caused by a price rise.', why: 'The price of jaggery has not changed.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A jaggery unit after the harvest**',
      `Lakshmi runs a small jaggery unit in a sugarcane district. When the weekly market pays ${r(50)} a kg, Lakshmi offers 400 kg. When the price climbs to ${r(60)}, the unit runs longer hours and offers 520 kg.`,
      '',
      'Three questions follow. Why does a higher price bring more jaggery? How strongly does output respond? And what sets the price in the first place?',
      '',
      'Later in the season, two new units open nearby. Now more jaggery is offered even at the old price. That is a different kind of change: the price did not cause it.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why sellers offer more at a higher price**',
      'A seller will offer a further unit only if the price at least covers the cost of making it. With costs given, a higher price widens the gap between the two, so profit rises and so does the incentive to produce and sell.',
      'Supply needs both willingness and ability. It is what is offered, which may not all be sold, and it is a flow: so much per week or per year.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Determinants of supply**: own price, prices of related goods (a dearer alternative draws resources away), prices of inputs, technology, government policy (taxes and quotas reduce supply, subsidies raise it), the nature of competition, expectations (a higher expected price cuts supply today) and the number of sellers.',
      '• **Law of supply**: other things remaining the same, quantity supplied rises with price and falls with price. The **supply curve** shows the highest quantity offered at each price and the least price that brings out each quantity. **Market supply** adds what all sellers offer at each price. A known exception: at very high wages, workers may offer less labour.',
      '• **Movement or shift**: own price moves sellers along the curve (expansion or contraction); anything else shifts it (increase or decrease in supply).',
      '• **Elasticity of supply**: Es = % change in quantity supplied ÷ % change in price. **Point**: (dQ ÷ dP) × (P ÷ Q). **Arc**: [(Q2 − Q1) ÷ (Q2 + Q1)] × [(P2 + P1) ÷ (P2 − P1)]. **Straight lines**, from the point formula: from the origin Es = 1, from the price axis Es is above 1, from the quantity axis Es is below 1.',
      '• **Degrees**: 0 perfectly inelastic (vertical curve); below 1 relatively less elastic; 1 unit elastic; above 1 relatively greater elastic; infinite perfectly elastic (horizontal curve).',
      '• **What decides Es**: time, spare capacity, how fast cost rises with output, complexity of production, stocks, ease of getting inputs, mobility of workers and machines, the number of producers, barriers to entry and expected prices.',
      '• **Surplus**: producer surplus is the price received above the least acceptable price; consumer surplus is the most a buyer would pay above the price paid. **Social surplus** is their sum, and it is largest at the market equilibrium.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The weekly jaggery market: Qd = 1,000 − 10P and Qs = −500 + 20P',
      head: ['Price a kg', 'Quantity demanded (kg)', 'Quantity supplied (kg)', 'Pressure on price'],
      rows: [
        [r(40), '600', '300', 'Upward: excess demand'],
        [r(50), '500', '500', 'None: equilibrium'],
        [r(60), '400', '700', 'Downward: excess supply'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: one market, three answers',
    steps: [
      { title: 'The facts', md: 'Qd = 1,000 − 10P and Qs = −500 + 20P, with P in rupees and Q in kg a week.' },
      { title: 'Equilibrium', md: `Set Qd = Qs: 1,000 + 500 = 10P + 20P, so P = ${r(50)}. Then Q = 1,000 − 500 = 500 kg.` },
      { title: 'Elasticity of supply at equilibrium', md: 'Es = 20 × 50 ÷ 500 = 2.00, so supply is relatively elastic here.' },
      { title: 'Prices at zero quantity', md: `Buyers stop at ${r(100)}, where Qd = 0. Sellers start at ${r(25)}, where Qs = 0.` },
      { title: 'Surplus', md: `Consumer surplus = ½ × 500 × (100 − 50) = ${r(12500)}. Producer surplus = ½ × 500 × (50 − 25) = ${r(6250)}. Social surplus = ${r(18750)}.` },
    ],
  },
  {
    type: 'example',
    title: 'When a curve shifts',
    md: `Two new units open, so sellers offer 300 kg more at every price: Qs = −200 + 20P. At the old ${r(50)}, sellers offer 800 kg against 500 kg demanded, so the price falls. Solving again, 1,200 = 30P, so P = ${r(40)} and Q = 600 kg. More supply means a lower price and a larger quantity. The shift of 300 kg is shared: quantity rises by 100 kg, and the rest is taken up by the price fall.`,
  },
  {
    type: 'why',
    md: [
      '**Why the equilibrium is socially efficient**',
      'Every unit up to the equilibrium is worth more to a buyer than it costs a seller, so trading it adds to surplus. On the last unit the two are equal, so the producer’s surplus on that unit disappears, though the total surplus from all the earlier units remains. Any unit beyond would cost more to supply than a buyer would pay.',
      'So stopping short of the equilibrium leaves gains untaken, and going past it destroys them. Only at the equilibrium are consumer and producer surplus together as large as they can be.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E05.card-${String(n).padStart(2, '0')}`,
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
    'Meaning of supply',
    'The amount of a good sellers are willing and able to offer for sale at each price during a given period. It is what is offered, not what is sold, and it is a flow measured per unit of time.',
    `A mill holds 900 kg of flour, offers 600 kg this week at ${r(40)}, and sells 550 kg. Its supply at ${r(40)} is 600 kg.`,
    'Taking stock in the godown, or actual sales, as the supply.',
  ),
  card(
    2,
    'c1',
    'Determinants of supply',
    'Own price, prices of related goods, prices of inputs, technology, government policy, the nature of competition and size of the industry, expectations and the number of sellers; also weather, strikes and infrastructure.',
    'A subsidy on drip irrigation lowers cost, so farmers offer more vegetables at each price.',
    'Listing buyers’ income or tastes, which decide demand, not supply.',
  ),
  card(
    3,
    'c1',
    'Expected prices and supply today',
    'If sellers expect a higher price later, they offer less now; if they expect a lower price later, they offer more now.',
    'Onion traders expecting a price jump next month hold stock back this month.',
    'Thinking an expected rise raises supply today.',
  ),
  card(
    4,
    'c2',
    'The law of supply',
    'Other things remaining the same, the quantity of a good offered for sale rises as its price rises and falls as its price falls, because a higher price means a greater profit and incentive.',
    `Oil mills offer 2,000 litres a week at ${r(150)} and 2,600 litres at ${r(180)}.`,
    'Forgetting “other things remaining the same”: if costs also fall, more is offered for a different reason.',
  ),
  card(
    5,
    'c2',
    'Market supply',
    'The total offered by all sellers at each price, found by adding their quantities at the same price. The market supply curve is the horizontal sum of the firms’ supply curves.',
    `At ${r(30)}, three growers offer 100, 150 and 250 kg, so market supply is 500 kg.`,
    'Averaging the firms, or adding one firm’s quantities across prices.',
  ),
  card(
    6,
    'c2',
    'Exception to the law of supply',
    'At very high wages, the supply of labour may fall: workers who already earn a lot may prefer more leisure to more income.',
    'A consultant paid a very high daily fee chooses to work four days a week instead of six.',
    'Calling a shift of the curve an exception: a change at the same price is not a failure of the law.',
  ),
  card(
    7,
    'c3',
    'Expansion and contraction of supply',
    'Movements along the same supply curve caused by a change in the good’s own price: a rise brings an expansion (upward movement), a fall brings a contraction (downward movement).',
    `Paper rises from ${r(300)} to ${r(330)} a ream, and mills offer more: an expansion.`,
    'Calling this an increase in supply, which means a shift.',
  ),
  card(
    8,
    'c3',
    'Increase and decrease in supply',
    'Shifts of the whole supply curve caused by a change in a determinant other than own price: to the right is an increase (more at each price), to the left a decrease (less at each price).',
    'A new excise duty on cement shifts its supply curve to the left.',
    'Saying the price caused the shift: a price change alone never shifts the curve.',
  ),
  card(
    9,
    'c4',
    'Elasticity of supply',
    'Es = percentage change in quantity supplied ÷ percentage change in price, measured from the original values. It is positive for an upward-sloping curve.',
    `Price up 10%, quantity supplied up 25%: Es = 2.50.`,
    'Dividing by the change in rupees, or putting the price change on top.',
  ),
  card(
    10,
    'c4',
    'Degrees of supply elasticity',
    'Es = 0 perfectly inelastic (vertical curve); 0 to 1 relatively less elastic; Es = 1 unit elastic; above 1 relatively greater elastic; infinite perfectly elastic (horizontal curve).',
    `Sellers supply any amount at ${r(70)} and nothing below it: perfectly elastic.`,
    'Swapping the curves: vertical is zero elasticity, horizontal is infinite elasticity.',
  ),
  card(
    11,
    'c5',
    'Point and arc elasticity of supply',
    'Point, at one price: Es = (dQ ÷ dP) × (P ÷ Q). Arc, between two prices: Es = [(Q2 − Q1) ÷ (Q2 + Q1)] × [(P2 + P1) ÷ (P2 − P1)].',
    'For Qs = −300 + 12P at P = 50: Q = 300 and Es = 12 × 50 ÷ 300 = 2.00.',
    'Using dQ ÷ dP alone, or the ratio Q ÷ P instead of P ÷ Q.',
  ),
  card(
    12,
    'c5',
    'Straight-line supply curves',
    'Es = dP ÷ Q on a line Q = i + dP. A line through the origin has Es = 1 at every point. A line from the price axis (i negative) has Es above 1. A line from the quantity axis (i positive) has Es below 1.',
    'Qs = 200 + 4P at P = 50 gives Q = 400 and Es = 200 ÷ 400 = 0.50, below 1 as the rule says.',
    'Carrying over the demand rule, where elasticity changes from above 1 to below 1 along a falling line.',
  ),
  card(
    13,
    'c6',
    'What makes supply more elastic',
    'A longer period, spare capacity, little rise in cost as output grows, simple and quick production, large stocks, inputs that are easy to get, workers and machines that can switch, many producers and few barriers to entry. A large rise expected in future makes sellers respond less to a rise now.',
    'A garment unit running one shift can add a second shift quickly, so its supply is elastic.',
    'Forgetting time: the same good has a more elastic supply in the long run than in the short run.',
  ),
  card(
    14,
    'c6',
    'Elasticity near full capacity',
    'With idle capacity, firms respond strongly to a small price rise. Near full capacity, more output needs new plant, so even a large price rise brings little extra output: Es falls along the curve.',
    'An industry’s Es is 3.00 at low output and 0.25 close to full capacity.',
    'Assuming one elasticity holds along the whole curve.',
  ),
  card(
    15,
    'c7',
    'Equilibrium price',
    'The price at which quantity demanded equals quantity supplied, also called the market-clearing price. Above it, excess supply pushes the price down; below it, excess demand pushes it up.',
    'Qd = 800 − 4P and Qs = −200 + 6P meet at P = 100, where Q = 400.',
    'Reading the wrong way: thinking excess supply raises the price.',
  ),
  card(
    16,
    'c8',
    'Effects of a single shift',
    'Demand up: price up, quantity up. Demand down: price down, quantity down. Supply up: price down, quantity up. Supply down: price up, quantity down.',
    'A failed crop cuts supply, so the price rises and less is traded.',
    'Treating a shift of supply like a shift of demand: only supply moves price and quantity in opposite directions.',
  ),
  card(
    17,
    'c8',
    'When both curves shift',
    'If both shift the same way, quantity moves that way, and price depends on which shift is larger at the old price. Equal shifts leave the price unchanged.',
    'Buyers want 300 units more and sellers offer 500 more at each price: quantity rises and price falls.',
    'Giving a definite price effect without comparing the two shifts.',
  ),
  card(
    18,
    'c9',
    'Producer surplus',
    'The price a seller receives above the least price the seller would accept. For a market, it is the area below the price and above the supply curve.',
    `A seller who would accept ${r(35)} and receives ${r(50)} gains ${r(15)} a unit.`,
    'Taking total receipts as the surplus: the cost side must come off.',
  ),
  card(
    19,
    'c9',
    'Social efficiency',
    'Social surplus is consumer surplus plus producer surplus, the net gain to society from trade in a market. In a competitive market it is largest at the equilibrium, where the last unit gives no further gain.',
    `With a consumer surplus of ${r(12500)} and a producer surplus of ${r(6250)}, social surplus is ${r(18750)}.`,
    'Thinking the seller’s receipts are a gain to society: what buyers pay is a transfer to sellers.',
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

const PCT = 'Use the percentage method: the change in quantity supplied as a share of the original quantity, divided by the change in price as a share of the original price.';
const ARC = 'Use the arc method: Es = [(Q2 − Q1) ÷ (Q2 + Q1)] × [(P2 + P1) ÷ (P2 − P1)], where P1 and Q1 are the original values.';
const POINT = 'Use the point method: Es = (dQ ÷ dP) × (P ÷ Q), where dQ ÷ dP is the number multiplying P in the supply function.';
const FIXED = 'All determinants of supply other than the good’s own price stay unchanged.';
const MARKET = 'P is the price in rupees and Q is the quantity in units a week. The market is competitive and clears where the quantity demanded equals the quantity supplied.';
const TWO_DP = 'Give the elasticity correct to two decimal places.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which statement about the supply of a good is correct?',
    conventions: [],
    hints: ['Think of what sellers do, and over what time.'],
    working: [['Testing the statements', 'Supply needs both willingness and ability to offer, and it is measured per period.']],
    explanation: 'Supply is a flow that needs both willingness and ability to sell, and it covers what is offered, whether or not all of it is sold.',
    options: [
      'It is the stock of the good held by sellers on a given date',
      'It is the quantity actually sold in a period',
      'It is what sellers are willing and able to offer at a price in a period',
      'It is what sellers would like to sell, whether or not they are able to produce it',
    ],
    answer: 'c',
    errors: {
      a: { mistake: 'Took supply as a stock.', why: 'Supply is a flow: so much per period.' },
      b: { mistake: 'Took supply as the quantity sold.', why: 'What is offered may not all be sold.', key: true },
      d: { mistake: 'Left out ability.', why: 'Supply needs both willingness and ability; cost of production is often the main limit on ability.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: `Asha, Bilal and Chitra are the only sellers of a spice in a town. At ${r(300)} a kg they offer 40 kg, 20 kg and 30 kg a week. What is the market supply at that price?`,
    conventions: ['Market supply is the total offered by all sellers at a price.'],
    hints: ['Add what each seller offers at the same price.'],
    working: [['Market supply', '40 + 20 + 30 = 90 kg']],
    explanation: 'Market supply adds what every seller offers at the one price: 90 kg a week.',
    options: ['30 kg', '40 kg', '90 kg', '60 kg'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the average of the sellers.', why: 'Market supply is the sum over all sellers.', key: true },
      b: { mistake: 'Took the largest seller alone.', why: 'Every seller’s quantity counts.' },
      d: { mistake: 'Left out one seller.', why: 'All three sellers are in the market.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'New weaving machines lower the cost of making cotton cloth, and at each price more cloth is offered. How is this described?',
    conventions: ['The price of cloth has not changed.'],
    hints: ['Did the good’s own price cause this?'],
    working: [['Own price or another determinant?', 'Technology changed, so the whole curve shifts to the right.']],
    explanation: 'Better technology is a determinant other than own price, so this is an increase in supply: a shift to the right.',
    options: [
      'Expansion of supply: an upward movement along the same supply curve',
      'Increase in supply: the supply curve shifts to the right',
      'Decrease in supply: the supply curve shifts to the left',
      'Contraction of supply: a downward movement along the same supply curve',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Treated a change in another determinant as a movement along the curve.', why: 'Only a change in own price moves sellers along the curve.', key: true },
      c: { mistake: 'Got the direction of the shift wrong.', why: 'Lower cost means more is offered at each price.' },
      d: { mistake: 'Treated it as a movement caused by a price fall.', why: 'The price has not changed.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: `The price of a fruit crate rises from ${r(200)} to ${r(230)}, and the weekly quantity supplied rises from 500 to 600 crates. What is the elasticity of supply?`,
    conventions: [PCT, FIXED],
    hints: ['Quantity rises by 100 out of 500; price rises by 30 out of 200.'],
    working: [
      ['Change in quantity', '100 ÷ 500 = 20%'],
      ['Change in price', `${r(30)} ÷ ${r(200)} = 15%`],
      ['Elasticity', '20% ÷ 15% = 1.33'],
    ],
    explanation: 'Quantity rises 20% for a 15% rise in price, so Es = 1.33: supply is relatively elastic.',
    options: ['1.28', '1.33', '0.75', '1.30'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the new price and quantity as the base.', why: 'The percentage method measures each change from the original values.', key: true },
      c: { mistake: 'Divided the price change by the quantity change.', why: 'Elasticity puts the change in quantity on top.' },
      d: { mistake: 'Used the arc formula.', why: 'The question asks for the percentage method.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: `The price of a paint tin rises from ${r(400)} to ${r(600)}, and the monthly quantity supplied rises from 300 to 500 tins. What is the arc elasticity of supply?`,
    conventions: [ARC, FIXED],
    hints: ['Quantity term: 200 ÷ 800. Price term: 1,000 ÷ 200.'],
    working: [
      ['Quantity term', '200 ÷ (500 + 300) = 0.25'],
      ['Price term', '(600 + 400) ÷ 200 = 5'],
      ['Arc elasticity', '0.25 × 5 = 1.25'],
    ],
    explanation: 'Measured against both ends of the stretch, Es = 1.25.',
    options: ['1.33', '1.20', '0.80', '1.25'],
    answer: 'd',
    errors: {
      a: { mistake: 'Used the percentage method, dividing by the original values.', why: 'Arc elasticity divides by the sums of the old and new values.', key: true },
      b: { mistake: 'Took the new price and quantity as the base.', why: 'The arc method uses the sums of the old and new values.' },
      c: { mistake: 'Divided the price term by the quantity term.', why: 'The quantity term goes on top.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: `The supply function of a good is Qs = −600 + 25P. What is the elasticity of supply when the price is ${r(40)}?`,
    conventions: [POINT, TWO_DP],
    hints: ['First find Q at that price.'],
    working: [
      ['Quantity', '−600 + 25 × 40 = 400'],
      ['Elasticity', '25 × 40 ÷ 400 = 2.50'],
    ],
    explanation: 'At that price 400 units are supplied, so Es = 25 × 40 ÷ 400 = 2.50.',
    options: ['2.50', '0.40', '0.10', '0.63'],
    answer: 'a',
    errors: {
      b: { mistake: 'Turned the formula upside down.', why: 'Es = (dQ ÷ dP) × (P ÷ Q).', key: true },
      c: { mistake: 'Left out the slope.', why: 'The ratio P ÷ Q must be multiplied by dQ ÷ dP.' },
      d: { mistake: 'Dropped the minus sign, taking Q as 1,600.', why: 'Q = −600 + 1,000 = 400, not 1,600.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Other things being equal, which good is likely to have the least elastic supply over the next three months?',
    conventions: [],
    hints: ['How easily can output be changed within three months?'],
    working: [['Ease of adjusting', 'An orchard fruit from new trees takes years, so output cannot change in three months.']],
    explanation: 'Supply is least elastic where output is hardest to change in the time given, as with fruit from trees that take years to bear.',
    options: [
      'Plastic buckets, made on machines with idle shifts',
      'Paper bags, made from easily available paper',
      'T-shirts, made by workers who can switch easily from other garments',
      'A fruit grown on trees that take five years to bear',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Ignored the spare capacity.', why: 'Idle shifts make output easy to raise, so supply is elastic.', key: true },
      b: { mistake: 'Ignored the easy inputs.', why: 'Easily available inputs make supply more elastic.' },
      c: { mistake: 'Ignored the mobility of workers.', why: 'Workers who can switch make supply more elastic.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'In a competitive market, Qd = 1,800 − 12P and Qs = −600 + 18P. What are the equilibrium price and quantity?',
    conventions: [MARKET],
    hints: ['Set Qd = Qs and collect terms.'],
    working: [
      ['Price', '1,800 + 600 = 30P, so P = 80'],
      ['Quantity', '1,800 − 12 × 80 = 840'],
    ],
    explanation: `The market clears at ${r(80)}, where both functions give 840 units.`,
    options: [`${r(40)} and 1,320 units`, `${r(80)} and 840 units`, `${r(60)} and 1,080 units`, `${r(80)} and 2,760 units`],
    answer: 'b',
    errors: {
      a: { mistake: 'Dropped the minus sign on the supply intercept.', why: '−600 moved across the equals sign becomes +600.', key: true },
      c: { mistake: 'Left out the supply intercept.', why: 'Every plain number counts: 1,800 + 600 goes on top, not 1,800 alone.' },
      d: { mistake: 'Added the price term in the demand function.', why: 'The price term of demand carries a minus sign.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'A cold wave cuts the supply of vegetables while demand stays the same. What happens in the vegetable market?',
    conventions: ['All other determinants of demand and supply stay unchanged.', 'The demand curve slopes downward and the supply curve slopes upward.'],
    hints: ['Which curve moves, and which way? What does that do at the old price?'],
    working: [
      ['Which curve', 'Supply decreases, so the curve shifts to the left.'],
      ['At the old price', 'Excess demand pushes the price up, and less is traded.'],
    ],
    explanation: 'Less supply leaves excess demand at the old price, so the price rises and the quantity traded falls.',
    options: ['Price rises and quantity rises', 'Price falls and quantity falls', 'Price falls and quantity rises', 'Price rises and quantity falls'],
    answer: 'd',
    errors: {
      a: { mistake: 'Treated a change in supply as a change in demand.', why: 'A shift of supply moves price and quantity in opposite directions.', key: true },
      b: { mistake: 'Treated it as a fall in demand.', why: 'Demand did not change.' },
      c: { mistake: 'Moved the supply curve the wrong way.', why: 'Lower supply means a shift to the left.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c9',
    difficulty: 'medium',
    text: `A potter would accept ${r(60)} for a pot but sells it at ${r(95)}. A buyer who would have paid up to ${r(120)} buys it. What is the social surplus on this one sale?`,
    conventions: ['Producer surplus = price − least acceptable price. Consumer surplus = highest price willing to pay − price.'],
    hints: ['Find each person’s gain, then add.'],
    working: [
      ['Producer surplus', `${r(95)} − ${r(60)} = ${r(35)}`],
      ['Consumer surplus', `${r(120)} − ${r(95)} = ${r(25)}`],
      ['Social surplus', `${r(35)} + ${r(25)} = ${r(60)}`],
    ],
    explanation: `The sale gives ${r(35)} to the potter and ${r(25)} to the buyer, so ${r(60)} in all. The price paid only divides this gain between them.`,
    options: [r(35), r(25), r(60), r(95)],
    answer: 'c',
    errors: {
      a: { mistake: 'Gave producer surplus alone.', why: 'Social surplus adds the buyer’s gain too.', key: true },
      b: { mistake: 'Gave consumer surplus alone.', why: 'Social surplus adds the seller’s gain too.' },
      d: { mistake: 'Gave the price paid.', why: 'The price is a transfer from buyer to seller, not a gain to society.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'In a competitive market, Qd = 1,400 − 10P and Qs = −400 + 20P. Incomes rise, and buyers want 450 units more at every price. What is the new equilibrium quantity?',
    conventions: [MARKET],
    hints: ['The new demand function is Qd = 1,850 − 10P.', 'Solve again with the unchanged supply function.'],
    working: [
      ['New price', '1,850 + 400 = 30P, so P = 75'],
      ['New quantity', '1,850 − 10 × 75 = 1,100'],
    ],
    explanation: `The price rises from ${r(60)} to ${r(75)}, and the quantity rises from 800 to 1,100 units, by less than the 450-unit shift.`,
    options: ['800 units', '1,250 units', '1,100 units', '1,850 units'],
    answer: 'c',
    errors: {
      a: { mistake: 'Gave the old equilibrium quantity.', why: 'Demand has shifted, so the market clears at a new quantity.', key: true },
      b: { mistake: 'Added the whole shift to the old quantity.', why: 'The price rises, so buyers take up less than the full shift.' },
      d: { mistake: 'Took the new first number of the demand function.', why: 'That is the quantity at a zero price.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c9',
    difficulty: 'complex',
    text: 'In a competitive market, Qd = 2,000 − 20P and Qs = −300 + 30P. What is the producer surplus at the equilibrium?',
    conventions: [
      MARKET,
      'Producer surplus is the triangle between the price and the supply line: ½ × equilibrium quantity × (equilibrium price − the price at which Qs = 0).',
    ],
    hints: ['Find P and Q at equilibrium.', 'Sellers start offering at the price where Qs = 0.'],
    working: [
      ['Equilibrium', '2,300 = 50P, so P = 46 and Q = 1,080'],
      ['Price at which Qs = 0', `300 ÷ 30 = ${r(10)}`],
      ['Producer surplus', `½ × 1,080 × (46 − 10) = ${r(19440)}`],
    ],
    explanation: `Sellers start at ${r(10)} and the market pays ${r(46)}, so producer surplus is ½ × 1,080 × 36 = ${r(19440)}.`,
    options: [r(38880), r(19440), r(49680), r(29160)],
    answer: 'b',
    errors: {
      a: { mistake: 'Forgot the half in the area of a triangle.', why: 'Producer surplus here is a triangle: ½ × base × height.', key: true },
      c: { mistake: 'Gave the total spending at equilibrium.', why: 'Spending is a transfer, not a surplus.' },
      d: { mistake: 'Gave consumer surplus instead.', why: 'Consumer surplus is the triangle above the price; the question asks for the sellers’ side.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a jaggery unit after the harvest'),
  cardsLevel(T, 2, 'Cards: rules, degrees and formulas'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: [
      'E05.supply-is-offered-not-sold',
      'E05.determinant-of-supply',
      'E05.movement-or-shift-of-supply',
      'E05.degree-of-supply-elasticity',
      'E05.time-period-and-supply-elasticity',
      'E05.effect-of-a-shift-on-equilibrium',
    ],
    handwrittenIds: hwIds(1, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2, 4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(8) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Measuring elasticity of supply', 10, 0.7, {
    templateIds: ['E05.arc-supply-elasticity', 'E05.point-supply-elasticity-from-function', 'E05.straight-line-supply-reading', 'E05.what-decides-supply-elasticity'],
    handwrittenIds: hwIds(5, 6, 7),
  }),
  questionLevel(T, 7, 'medium', 'Markets, shifts and surplus', 10, 0.7, {
    templateIds: [
      'E05.equilibrium-price-from-functions',
      'E05.equilibrium-quantity-from-functions',
      'E05.excess-demand-or-supply-at-a-price',
      'E05.new-equilibrium-from-schedule',
      'E05.surplus-from-a-list',
    ],
    handwrittenIds: hwIds(9, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(11, 12) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(6, 11) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Supply', definition: 'The quantity of a good sellers are willing and able to offer at each price during a given period.' },
  { term: 'Law of supply', definition: 'Other things remaining the same, quantity supplied moves in the same direction as price.' },
  { term: 'Supply schedule', definition: 'A table of prices and the quantities sellers offer at them, with all else held constant.' },
  { term: 'Supply curve', definition: 'The curve showing the highest quantity offered at each price and the least price that brings out each quantity.' },
  { term: 'Market supply', definition: 'The total offered by all sellers at each price.' },
  { term: 'Expansion and contraction of supply', definition: 'Movements along the same supply curve caused by a rise or a fall in the good’s own price.' },
  { term: 'Increase and decrease in supply', definition: 'Shifts of the whole supply curve to the right or left, caused by a change in a determinant other than own price.' },
  { term: 'Elasticity of supply', definition: 'The percentage change in quantity supplied divided by the percentage change in price.' },
  { term: 'Point elasticity of supply', definition: 'Elasticity at one point on the supply curve: (dQ ÷ dP) × (P ÷ Q).' },
  { term: 'Arc elasticity of supply', definition: 'Elasticity between two prices, using the sums of the old and new values.' },
  { term: 'Equilibrium price', definition: 'The price at which quantity demanded equals quantity supplied; also called the market-clearing price.' },
  { term: 'Price theory', definition: 'Another name for micro-economic theory, because the determination of market price is its central theme.' },
  { term: 'Excess supply', definition: 'The amount by which quantity supplied is above quantity demanded at a price; it pushes the price down.' },
  { term: 'Excess demand', definition: 'The amount by which quantity demanded is above quantity supplied at a price; it pushes the price up.' },
  { term: 'Producer surplus', definition: 'The price sellers receive above the least they would accept.' },
  { term: 'Consumer surplus', definition: 'The most buyers would pay above the price they actually pay.' },
  { term: 'Social surplus', definition: 'Consumer surplus plus producer surplus: the net gain to society from trade in a market.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U2',
    unitTitle: 'Theory of Demand and Supply',
    title: 'Supply and market equilibrium',
    summary:
      'What supply is and what decides it, the law of supply and market supply, movements along and shifts of the curve, elasticity of supply by the percentage, point and arc methods, what decides that elasticity, equilibrium price and quantity from schedules and functions, the effects of shifts, and producer surplus and social efficiency.',
    order: 5,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
