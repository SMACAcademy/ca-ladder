/**
 * E09 Perfect competition: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Paper 4 conventions: curves are described in words or tables, and average total cost
 * includes normal profit, so "profit" above it means supernormal profit.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E09';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Features of perfect competition',
    oneLiner: 'Many buyers and sellers, identical goods and free entry and exit make pure competition; perfect knowledge, very low transaction costs and perfect mobility of factors make it perfect.',
    links: ['c2'],
  },
  {
    id: 'c2',
    title: 'The price taker',
    oneLiner: 'The market’s demand and supply set the price; each firm accepts it, so its demand curve is horizontal and AR = MR = price.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'The firm’s short-run equilibrium',
    oneLiner: 'Two conditions: MR = MC, and MC cuts MR from below. For a price taker the rule becomes price = MC, with MC rising.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Profit, normal profit and loss',
    oneLiner: 'At equilibrium the firm compares AR with ATC: above is supernormal profit, equal is normal profit, below is a loss. ATC already includes normal profit.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'The shut-down point',
    oneLiner: 'Fixed cost is already spent, so the firm keeps producing while price covers AVC. Below the lowest AVC it shuts down and loses only its fixed cost.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'The firm’s supply curve',
    oneLiner: 'The short-run supply curve is the part of the MC curve above the lowest AVC; below that price the firm supplies nothing.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c7',
    title: 'Long-run equilibrium',
    oneLiner: 'Entry and exit bring the price to the lowest LAC, so SMC = LMC = SAC = LAC = P = MR: normal profit, full capacity and the lowest possible price.',
    links: ['c4', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: Harpreet’s wheat farm. Output in quintals, marginal cost per quintal by step of 10 quintals, fixed cost ₹ 6,000. */
export const STORY = {
  fc: 6000,
  step: 10,
  mc: [3000, 2000, 1500, 1800, 2500, 3500, 5000],
  price: 2500,
  lowPrice: 2100,
  closePrice: 2000,
  lowestLac: 2200,
};

const storyQ = STORY.mc.map((_, i) => (i + 1) * STORY.step);
const storyTc = STORY.mc.map((_, i) => STORY.fc + STORY.mc.slice(0, i + 1).reduce((a, m) => a + m * STORY.step, 0));
const profitText = (n: number) => (n < 0 ? `Loss of ${r(-n)}` : `Profit of ${r(n)}`);

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E09:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `The market price of wheat is ${r(2500)} a quintal. Harpreet’s marginal cost is ${r(1500)} a quintal for the step up to 30 quintals, ${r(1800)} for the step up to 40 quintals, ${r(2500)} for the step up to 50 quintals and ${r(3500)} for the step up to 60 quintals. What is the farm’s equilibrium output?` },
    conventions: ['Marginal cost is rising over these steps.', 'Where marginal cost equals the price on a step, that step’s output is the equilibrium output, even if the step before gives the same profit.', 'The price is above minimum average variable cost, so the farm stays open.'],
    hints: ['For a price taker, MR is the price.'],
    working: [
      { title: 'Marginal revenue', text: `MR = price = ${r(2500)}` },
      { title: 'MR = MC', text: `MC reaches ${r(2500)} at 50 quintals.` },
    ],
    explanation: 'Up to 50 quintals each step costs no more than the price earns. The next step costs more than it earns.',
    options: [
      { id: 'a', text: '30 quintals' },
      { id: 'b', text: '60 quintals' },
      { id: 'c', text: '50 quintals' },
      { id: 'd', text: '70 quintals' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Chose the output with the lowest marginal cost.', why: `The step to 40 quintals costs ${r(1800)} a quintal and earns ${r(2500)}, so profit is not yet at its highest.`, key: true },
      { value: 'b', mistake: 'Went one step past MR = MC.', why: `That step costs ${r(3500)} a quintal and earns ${r(2500)}.` },
      { value: 'd', mistake: 'Chose the largest output on the farm.', why: 'Selling more is not the aim; profit is.' },
    ],
  },
  {
    id: 'lesson:E09:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `Harpreet’s lowest average variable cost is ${r(2075)} a quintal. The price falls to ${r(2000)}. What should the farm do this season?` },
    conventions: ['Fixed cost must be paid in the short run whether or not the farm produces.'],
    hints: ['Compare the price with the lowest average variable cost.'],
    working: [{ title: 'Compare', text: `${r(2000)} is below ${r(2075)}, so each quintal does not even cover its variable cost.` }],
    explanation: 'Below the lowest AVC, producing adds to the loss. The farm closes for the season and loses only its fixed cost.',
    options: [
      { id: 'a', text: 'Shut down for now, losing only the fixed cost' },
      { id: 'b', text: 'Keep producing, to recover part of the fixed cost' },
      { id: 'c', text: 'Raise its own price above the market price' },
      { id: 'd', text: 'Keep producing, because normal profit is earned' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated the price as covering variable cost.', why: 'Part of fixed cost is recovered only when the price is above AVC.', key: true },
      { value: 'c', mistake: 'Forgot the farm is a price taker.', why: 'Buyers would go to other sellers of identical wheat.' },
      { value: 'd', mistake: 'Mistook a loss for normal profit.', why: 'Normal profit needs the price to cover average total cost.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A wheat farm at the mandi**',
      `Harpreet grows wheat and sells it at a mandi with thousands of other farmers. This season the price is ${r(STORY.price)} a quintal. One quintal of this wheat is as good as any other, and every buyer knows the price.`,
      '',
      `Harpreet cannot ask for more, because buyers would simply walk to the next heap. There is no reason to take less either, since the whole crop sells at the going price.`,
      '',
      'So the only question left is how much to grow. And if the price falls, should the farm keep going at all?',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the firm cannot set its price**',
      'Each seller is too small to move total supply, and the goods are identical, so buyers have no reason to pay one seller more. The firm can sell any quantity at the market price and nothing above it.',
      'That makes its demand curve a horizontal line. Every extra unit brings in the same price, so AR = MR = price.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Pure competition**: many buyers and sellers, identical goods, free entry and exit. **Perfect competition** adds perfect knowledge of the market, very low transaction costs, perfect mobility of factors, no government interference and no collusion.',
      '• **Close examples**: farm goods, financial instruments and precious metals. No market meets every condition in full.',
      '• **Equilibrium of the industry**: total demand = total supply, which sets the price. **Equilibrium of the firm**: maximum profit, with no reason to change output.',
      '• **Two conditions**: MR = MC, and MC cuts MR from below. For a price taker this is price = MC with MC rising.',
      '• **Short-run results**: AR above ATC gives supernormal profit, AR = ATC gives normal profit (zero economic profit), AR below ATC gives a loss. Normal profit is already inside ATC.',
      '• **Shut-down**: stay open while price covers AVC. Below the lowest AVC, close; closing is temporary.',
      '• **Supply curve**: the MC curve above the lowest AVC.',
      '• **Long run**: profit brings entry and losses bring exit, until P = LMC = LAC at the lowest LAC.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: `Harpreet’s farm at a price of ${r(STORY.price)} a quintal (fixed cost ${r(STORY.fc)})`,
      head: ['Output (quintals)', 'Total cost', 'MC per quintal', 'Result'],
      rows: storyQ.map((q, i) => [String(q), r(storyTc[i] as number), r(STORY.mc[i] as number), profitText(q * STORY.price - (storyTc[i] as number))]),
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: the price falls',
    steps: [
      { title: `At ${r(2500)}`, md: `MC reaches the price at 50 quintals. Total revenue is ${r(125000)} and total cost ${r(114000)}, so the profit is ${r(11000)}. The table shows the same profit at 40 quintals, because the last step adds exactly what it earns. The rule still names the row where MC = price: 50 quintals.` },
      { title: `At ${r(2100)}`, md: `The step to 40 quintals costs ${r(1800)} a quintal and the next costs ${r(2500)}, so Harpreet stops at 40. Revenue is ${r(84000)} and total cost ${r(89000)}: a loss of ${r(5000)}.` },
      { title: 'Why stay open at a loss?', md: `Closing would lose the whole ${r(6000)} of fixed cost. Producing loses only ${r(5000)}, because revenue covers the variable cost of ${r(83000)} and ${r(1000)} of the fixed cost.` },
      { title: `At ${r(2000)}`, md: `The lowest AVC is ${r(83000)} ÷ 40 = ${r(2075)}. A price of ${r(2000)} does not cover it, so producing 40 quintals would lose ${r(9000)}. Closing loses ${r(6000)}, so the farm shuts down.` },
      { title: 'The supply curve', md: `Each price picks out an output on the MC curve, down to the shut-down price of ${r(2075)}. Below that, supply is zero.` },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why profit does not last in the long run**',
      `Other growers see the profit and turn to wheat. Market supply rises and the price falls, here towards the lowest long-run average cost of ${r(STORY.lowestLac)} a quintal. When the price reaches it, only normal profit is left and entry stops.`,
      'Losses work the other way: firms leave, supply falls and the price rises until those who remain cover all their costs.',
    ].join('\n'),
  },
  {
    type: 'example',
    title: 'What the long run delivers',
    md: `At ${r(STORY.lowestLac)} each farm works at the lowest point of its LAC, with SMC = LMC = SAC = LAC = P = MR. Output is produced at the lowest feasible cost, plants run at full capacity, consumers pay the lowest possible price (P = MC), firms earn only normal profit and the industry holds the optimum number of firms.`,
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E09.card-${String(n).padStart(2, '0')}`,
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
    'Conditions of pure competition',
    'Three conditions: a large number of buyers and sellers, identical goods, and freedom to enter and leave the market. No element of monopoly is present.',
    'A town’s wholesale grain market with hundreds of traders and no licence limit comes close.',
    'Thinking pure and perfect competition are the same thing: perfect competition asks for more.',
  ),
  card(
    2,
    'c1',
    'Conditions added by perfect competition',
    'Perfect knowledge of the market on the part of buyers and sellers, very low transaction costs, perfect mobility of factors, no government interference and no collusion. All firms and consumers are price takers.',
    'Traders who all see the same live price and can deal in seconds at almost no cost meet these conditions.',
    'Listing identical goods or free entry here; both are already part of pure competition.',
  ),
  card(
    3,
    'c1',
    'Markets close to perfect competition',
    'Few real markets meet every condition. Farm goods, financial instruments and precious metals come closest.',
    'Wheat at a mandi, shares of a listed company and gold of a given purity all have near-identical units.',
    'Offering branded goods as an example: brands make products differ.',
  ),
  card(
    4,
    'c2',
    'Equilibrium of the industry and of the firm',
    'The industry is in equilibrium when total output equals total demand, which sets the price. A firm is in equilibrium when it maximises profit and has no reason to change output.',
    `Market demand and supply both equal 8,000 quintals at ${r(1500)}: every firm then takes ${r(1500)} as given.`,
    'Thinking each firm reaches its own price: only the market sets the price.',
  ),
  card(
    5,
    'c2',
    'Demand curve of a competitive firm',
    'A horizontal line at the market price, perfectly elastic. The market’s demand curve still slopes downwards; the firm’s does not.',
    `At ${r(300)} a firm sells 10 units or 1,000 units; at ${r(301)} it sells none.`,
    'Drawing the firm’s curve sloping down, as for the market.',
  ),
  card(
    6,
    'c2',
    'AR, MR and price for a price taker',
    'Every unit sells at one price, so AR = MR = price, and each extra unit adds exactly its price to total revenue.',
    `Price ${r(40)}: 100 units earn ${r(4000)}, and 101 units earn ${r(4040)}. MR = ${r(40)}.`,
    'Applying a falling MR curve to a firm whose price does not change.',
  ),
  card(
    7,
    'c3',
    'Two conditions for equilibrium of the firm',
    'First, MR = MC. Second, MC cuts MR from below, so MC is rising at that point. For a price taker: price = MC with MC rising. This rule sets output, not price. In a table, take the row where MC = price, even if the row above gives the same profit.',
    `With MR at ${r(50)}, MC of ${r(40)} says expand and MC of ${r(60)} says cut back.`,
    'Stopping at the first crossing, where MC is still falling.',
  ),
  card(
    8,
    'c4',
    'Supernormal profit',
    'Earned when AR is above ATC at the equilibrium output. Total supernormal profit = (AR − ATC) × output, over and above normal profit.',
    `AR ${r(120)}, ATC ${r(100)}, output 500: (120 − 100) × 500 = ${r(10000)}.`,
    'Measuring the gap from AVC, which leaves out fixed cost.',
  ),
  card(
    9,
    'c4',
    'Normal profit',
    'Earned when AR = ATC, which is zero economic profit. It is the return the owner’s own resources could earn elsewhere, and it is already included in ATC.',
    `Costs paid out ${r(90000)} plus ${r(10000)} that own capital could earn elsewhere, on 1,000 units: ATC is ${r(100)}, so a price of ${r(100)} gives normal profit.`,
    'Counting only costs paid out, and calling a firm profitable when it merely covers those.',
  ),
  card(
    10,
    'c4',
    'Loss at equilibrium',
    'When AR is below ATC at the output where MR = MC, the firm is in equilibrium while making a loss: it is minimising that loss. Loss = (ATC − AR) × output.',
    `AR ${r(90)}, ATC ${r(100)}, output 400: a loss of ${r(4000)}.`,
    'Thinking equilibrium means a profit. It means the best result available.',
  ),
  card(
    11,
    'c5',
    'The shut-down rule',
    'Compare price with AVC. Above the lowest AVC, produce: variable cost is covered and part of fixed cost is recovered. Below it, shut down. Fixed cost is already spent, so it plays no part.',
    `Lowest AVC ${r(60)}: at a price of ${r(70)} the firm stays open even if ATC is ${r(85)}; at ${r(55)} it closes.`,
    'Closing whenever price is below ATC. Below ATC means a loss, not closure.',
  ),
  card(
    12,
    'c5',
    'The loss from shutting down',
    'A firm that shuts down still pays its fixed cost, so its loss equals fixed cost. Shutting down is temporary: production restarts when the price rises.',
    `Fixed cost ${r(50000)}: closed, the loss is ${r(50000)}. Open with a margin over AVC of ${r(30000)}, it is ${r(20000)}.`,
    'Taking a shut-down to mean leaving the industry, which is a long-run decision.',
  ),
  card(
    13,
    'c6',
    'Short-run supply curve of the firm',
    'The part of the MC curve above the lowest AVC. At each price the firm supplies the output where price = MC; below the lowest AVC it supplies nothing.',
    `Lowest AVC ${r(50)}. MC is ${r(70)} at 300 units: at ${r(70)} the firm supplies 300 units; at ${r(45)}, none.`,
    'Using the whole MC curve, or starting it from the lowest ATC.',
  ),
  card(
    14,
    'c7',
    'Long-run equilibrium of the firm',
    'In the long run firms alter plant size, enter or leave. Equilibrium is at the lowest point of LAC, where SMC = LMC = SAC = LAC = P = MR.',
    `If the lowest LAC is ${r(200)}, the long-run price is ${r(200)} and every firm works at the output with that LAC.`,
    'Leaving supernormal profit in place in the long run.',
  ),
  card(
    15,
    'c7',
    'Entry and exit',
    'Supernormal profit brings in new firms: market supply rises and the price falls. Losses drive firms out: supply falls and the price rises. Costs may also rise as the industry expands and fall as it contracts.',
    `Price ${r(260)}, lowest LAC ${r(220)}: firms enter until the price is ${r(220)}.`,
    'Saying a price taker’s price cannot change. One firm cannot move it; many firms entering can.',
  ),
  card(
    16,
    'c7',
    'Long-run equilibrium of the industry',
    'Three conditions: every firm maximises profit, no firm wishes to enter or leave because all earn normal profit, and quantity supplied equals quantity demanded. Resources are then allocated at their best.',
    'Output at the lowest feasible cost, price = MC, full capacity, normal profit and the optimum number of firms all follow.',
    'Calling this a real-world market. The system is a model that real markets only approach.',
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

const TAKER = 'The firm is a price taker in a perfectly competitive market.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which three conditions together make a market purely competitive?',
    conventions: [],
    hints: ['One is about numbers, one about the product and one about getting in and out.'],
    working: [['The three conditions', 'Many buyers and sellers, identical goods, free entry and exit.']],
    explanation: 'Pure competition has no element of monopoly. Perfect knowledge and low transaction costs are extra conditions of perfect competition.',
    options: [
      'Many sellers, branded goods, free entry and exit',
      'Many buyers and sellers, identical goods, free entry and exit',
      'Many buyers and sellers, identical goods, barriers to entry',
      'A few sellers, identical goods, free entry and exit',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Allowed branded goods.', why: 'Brands make goods differ; pure competition needs identical goods.', key: true },
      c: { mistake: 'Included barriers to entry.', why: 'Firms must be free to enter and leave.' },
      d: { mistake: 'Allowed a few sellers.', why: 'A few sellers can affect the price, which marks oligopoly.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: `Thar Agro sells 300 quintals of bajra at the market price of ${r(450)} a quintal. What are its average revenue and marginal revenue per quintal?`,
    conventions: [TAKER],
    hints: ['Every quintal sells at the same price.'],
    working: [
      ['Average revenue', `${r(135000)} ÷ 300 = ${r(450)}`],
      ['Marginal revenue', `One more quintal adds ${r(450)}.`],
    ],
    explanation: 'For a price taker, AR = MR = price.',
    options: [
      `AR ${r(450)}; MR ${r(225)}`,
      `AR ${r(135000)}; MR ${r(450)}`,
      `AR ${r(450)}; MR ${r(135000)}`,
      `AR ${r(450)}; MR ${r(450)}`,
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Halved the price to get MR.', why: 'The price does not fall as the firm sells more, so MR equals the price.', key: true },
      b: { mistake: 'Gave total revenue as AR.', why: 'AR is total revenue per unit.' },
      c: { mistake: 'Gave total revenue as MR.', why: 'MR is what one extra unit adds.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: `A firm’s MR is ${r(500)}. Its MC at the present output is ${r(430)} and rising. What should the firm do to raise its profit?`,
    conventions: [TAKER],
    hints: ['Compare what one more unit earns with what it costs.'],
    working: [['Compare', `One more unit earns ${r(500)} and costs about ${r(430)}.`]],
    explanation: 'While MR exceeds MC, more output adds to profit, so the firm expands until MR = MC.',
    options: ['Increase output', 'Reduce output', 'Keep output unchanged', 'Raise its price'],
    answer: 'a',
    errors: {
      b: { mistake: 'Reversed the rule.', why: 'The firm reduces output when MC is above MR.', key: true },
      c: { mistake: 'Took this as the equilibrium.', why: 'Equilibrium needs MR = MC, and here MR is higher.' },
      d: { mistake: 'Forgot the firm is a price taker.', why: 'The firm adjusts output, because it must accept the market price.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: `At its equilibrium output a firm’s average revenue is ${r(640)} and its average total cost is ${r(640)}. What does the firm earn?`,
    conventions: [TAKER, 'Average total cost includes normal profit.'],
    hints: ['What is already included in ATC?'],
    working: [['Compare', 'AR = ATC, so the firm covers all costs, including normal profit.']],
    explanation: 'AR = ATC means normal profit: zero economic profit.',
    options: ['Supernormal profit', 'A loss equal to its fixed cost', 'Normal profit', 'No return at all to its owner'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took covering ATC as a profit above normal.', why: 'Supernormal profit needs AR above ATC.', key: true },
      b: { mistake: 'Took zero economic profit as a loss.', why: 'All costs are covered, so there is no loss.' },
      d: { mistake: 'Thought zero economic profit means the owner earns nothing.', why: 'ATC includes a normal return to the owner.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: `Sahyadri Growers makes 2,500 quintals of maize. It pays others ${r(1000000)} in all and has ${r(1250000)} of its own capital in the business, which could earn 8% a year elsewhere. At what price per quintal does it earn exactly normal profit?`,
    conventions: [TAKER, 'Economic cost includes the return the firm’s own resources could earn elsewhere.'],
    hints: ['Add the return on own capital to the costs paid out.'],
    working: [
      ['Return on own capital', `8% of ${r(1250000)} = ${r(100000)}`],
      ['Average total cost', `${r(1100000)} ÷ 2,500 = ${r(440)}`],
    ],
    explanation: `At ${r(440)} average revenue equals average total cost, so the firm earns normal profit.`,
    options: [r(400), r(432), r(440), r(900)],
    answer: 'c',
    errors: {
      a: { mistake: 'Counted only the costs paid to others.', why: 'What own capital could earn elsewhere is also a cost.', key: true },
      b: { mistake: 'Applied the 8% to the costs paid out.', why: 'The return is earned on the capital.' },
      d: { mistake: 'Added the whole of the capital.', why: 'Only the yearly return on capital is a cost.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: `A firm’s fixed cost is ${r(50000)}. If it produces, its best output is 1,000 units, at an AVC of ${r(300)}. The market price is ${r(280)}. What loss does it bear if it makes the better choice in the short run?`,
    conventions: [TAKER, 'Fixed cost must be paid in the short run whether or not the firm produces.'],
    hints: ['Compare the price with AVC first.'],
    working: [
      ['Loss if it produces', `${r(50000)} + 1,000 × ${r(20)} = ${r(70000)}`],
      ['Loss if it closes', r(50000)],
    ],
    explanation: `The price is below AVC, so the firm closes and loses only its fixed cost, ${r(50000)}.`,
    options: [r(20000), r(30000), r(70000), r(50000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Counted only the shortfall below AVC.', why: 'Fixed cost has to be paid as well.' },
      b: { mistake: 'Took the shortfall away from fixed cost.', why: 'A price below AVC adds to the loss.' },
      c: { mistake: 'Kept producing although the price is below AVC.', why: 'Each unit adds to the loss, so closing is better.', key: true },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Why does fixed cost play no part in the decision to shut down in the short run?',
    conventions: [],
    hints: ['Does the firm escape fixed cost by closing?'],
    working: [['Fixed cost', 'It must be paid whether the firm produces or not, so it is the same under both choices.']],
    explanation: 'A cost that is the same under both choices cannot affect the choice. Only revenue and variable cost differ.',
    options: [
      'It is already incurred and must be paid either way',
      'It is always smaller than variable cost',
      'It falls to zero when the firm closes',
      'It is included in normal profit',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Reasoned from the size of fixed cost.', why: 'Its size does not matter; it is unavoidable in the short run.' },
      c: { mistake: 'Thought closing removes fixed cost.', why: 'Fixed cost continues during a shut-down, which is why the loss equals fixed cost.', key: true },
      d: { mistake: 'Mixed fixed cost with normal profit.', why: 'Normal profit is one part of total cost; fixed cost is a separate item.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c6',
    difficulty: 'medium',
    text: `A firm’s lowest AVC is ${r(150)}. Its MC, rising, is ${r(120)} at 200 units, ${r(180)} at 300 units and ${r(240)} at 400 units. How much does it supply at prices of ${r(120)} and ${r(240)}?`,
    conventions: [TAKER],
    hints: ['Check each price against the lowest AVC first.'],
    working: [
      [`At ${r(120)}`, `Below the lowest AVC of ${r(150)}: nothing.`],
      [`At ${r(240)}`, 'Price = MC at 400 units.'],
    ],
    explanation: 'The supply curve is the MC curve above the lowest AVC.',
    options: [
      `200 units at ${r(120)}; 400 units at ${r(240)}`,
      `Nothing at ${r(120)}; 400 units at ${r(240)}`,
      `Nothing at ${r(120)}; 300 units at ${r(240)}`,
      `Nothing at either price`,
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Forgot the shut-down point.', why: `At ${r(120)} the price does not cover the lowest AVC.`, key: true },
      c: { mistake: 'Read the wrong row of MC.', why: `MC equals ${r(240)} at 400 units.` },
      d: { mistake: 'Took both prices to be below the shut-down point.', why: `${r(240)} is above the lowest AVC, so the firm produces.` },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'complex',
    text: `Every firm in a market has a lowest LAC of ${r(750)}, at 500 units. The market buys 45,000 units at the present price of ${r(900)}, and would buy 60,000 units at ${r(750)}. How many firms will the market hold in long-run equilibrium?`,
    conventions: ['All firms are identical and the prices of factors stay unchanged as firms enter or leave.'],
    hints: ['The long-run price is the lowest LAC.'],
    working: [
      ['Long-run price', r(750)],
      ['Number of firms', '60,000 ÷ 500 = 120'],
    ],
    explanation: `Entry takes the price to ${r(750)}. The market then buys 60,000 units, which 120 firms of 500 units each supply.`,
    options: ['90', '105', '120', '80'],
    answer: 'c',
    errors: {
      a: { mistake: 'Used the quantity at the present price.', why: 'Entry brings the price down to the lowest LAC, so more is bought.', key: true },
      b: { mistake: 'Averaged the two market quantities.', why: 'Long-run equilibrium is at the lowest LAC alone, where 60,000 units are bought.' },
      d: { mistake: 'Divided the market quantity by the lowest LAC.', why: 'The number of firms is market quantity ÷ the output of one firm, 500 units; LAC is a cost in rupees.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'Which of these is not an outcome of long-run equilibrium under perfect competition?',
    conventions: [],
    hints: ['Think about what free entry does to profit.'],
    working: [['Check', 'Output at the lowest cost, full capacity and P = MC all hold. Supernormal profit does not survive entry.']],
    explanation: 'Firms maximise profit, but the level of profit is only normal: AC = AR.',
    options: [
      'Output is produced at the lowest feasible cost',
      'Plants are used to full capacity',
      'Consumers pay a price that just covers marginal cost',
      'Firms go on earning supernormal profit',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Doubted the lowest-cost result.', why: 'Long-run equilibrium is at the lowest point of LAC.', key: true },
      b: { mistake: 'Took full capacity for an outcome of another market form.', why: 'At the lowest LAC, MC = AC and plants run at full capacity.' },
      c: { mistake: 'Doubted that P = MC.', why: 'In long-run equilibrium P = LMC.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a wheat farm at the mandi'),
  cardsLevel(T, 2, 'Cards: conditions, rules and results'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E09.feature-of-perfect-competition', 'E09.closest-real-market', 'E09.firm-demand-curve', 'E09.equilibrium-conditions', 'E09.long-run-condition'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Reading cost tables', 10, 0.7, {
    templateIds: ['E09.output-from-mc-table', 'E09.maximum-profit-from-tc-table', 'E09.price-for-normal-profit', 'E09.shut-down-price-from-table', 'E09.supply-from-mc-function'],
    handwrittenIds: hwIds(6, 8),
  }),
  questionLevel(T, 7, 'medium', 'Price takers, supply and the long run', 10, 0.7, {
    templateIds: ['E09.pure-or-perfect-competition', 'E09.price-taker-reason', 'E09.price-from-market-schedule', 'E09.which-part-is-supply', 'E09.long-run-price-from-lac', 'E09.entry-exit-adjustment'],
    handwrittenIds: hwIds(7),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Pure competition', definition: 'A market with many buyers and sellers, identical goods and free entry and exit.' },
  { term: 'Perfect competition', definition: 'Pure competition together with perfect knowledge of the market, very low transaction costs and perfect mobility of factors.' },
  { term: 'Price taker', definition: 'A buyer or seller who must accept the market price and cannot influence it.' },
  { term: 'Equilibrium of the firm', definition: 'The output at which the firm maximises profit and has no reason to change.' },
  { term: 'Equilibrium of the industry', definition: 'The position in which the total output of the industry equals total demand.' },
  { term: 'Average revenue (AR)', definition: 'Total revenue per unit sold; for a price taker it equals the price.' },
  { term: 'Marginal revenue (MR)', definition: 'The change in total revenue from selling one more unit; for a price taker it equals the price.' },
  { term: 'Normal profit', definition: 'The return an owner’s resources could earn elsewhere, included in cost; earned when AR = ATC.' },
  { term: 'Supernormal profit', definition: 'Profit above normal profit, earned when AR is above ATC.' },
  { term: 'Shut-down price', definition: 'The lowest average variable cost: below this price the firm stops producing in the short run.' },
  { term: 'Long-run average cost (LAC)', definition: 'Cost per unit when all inputs, including plant size, can be changed.' },
  { term: 'Optimum firm', definition: 'A firm producing at the lowest point of its long-run average cost curve.' },
  { term: 'Transaction costs', definition: 'The time and money spent finding a trading partner and completing a deal.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U4',
    unitTitle: 'Price Determination in Different Markets',
    title: 'Perfect competition',
    summary:
      'What makes a market perfectly competitive, why each firm takes the price as given, how it chooses output in the short run, when it earns profit, makes a loss or shuts down, how its supply curve follows from marginal cost, and where entry and exit lead in the long run.',
    order: 9,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
