/**
 * E11 Monopolistic competition and oligopoly: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). The lesson follows one street of bakeries, then a few cement firms,
 * and describes each curve in words and tables. Questions are one-mark MCQs; no dated figure is taught.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E11';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Monopolistic competition and differentiation',
    oneLiner: 'Many firms sell close but differentiated substitutes with free entry, so each has a downward-sloping, relatively elastic demand curve.',
    links: ['c2', 'c3', 'c4'],
  },
  {
    id: 'c2',
    title: 'Selling costs',
    oneLiner: 'Outlay on advertising and promotion is how firms compete without cutting the price; it is worth paying only if the extra margin exceeds it.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c3',
    title: 'Short-run equilibrium of the firm',
    oneLiner: 'The firm picks output where MC = MR with MC cutting MR from below; price less average cost then shows profit or loss.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c4',
    title: 'Group equilibrium and excess capacity',
    oneLiner: 'Entry and exit leave only normal profit: AR touches AC on its falling part, so each firm has excess capacity.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c5',
    title: 'Oligopoly: features, types and models',
    oneLiner: 'A few large firms depend on one another, so each must allow for rivals’ reactions, and different assumptions give different models.',
    links: ['c6', 'c7', 'c8', 'c9'],
  },
  {
    id: 'c6',
    title: 'The kinked demand curve',
    oneLiner: 'Rivals are expected to match a cut but not a rise, so demand is elastic above the prevailing price, inelastic below, and prices stay sticky.',
    links: ['c5', 'c9'],
  },
  {
    id: 'c7',
    title: 'Collusion and cartels',
    oneLiner: 'Firms that explicitly agree act like one monopoly to maximise joint profit, and share it as agreed.',
    links: ['c5', 'c8', 'c9'],
  },
  {
    id: 'c8',
    title: 'Price leadership',
    oneLiner: 'One firm sets the price and others follow: a dominant firm, a low-cost firm, or a barometric leader.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c9',
    title: 'Game theory basics',
    oneLiner: 'A dominant strategy is best whatever the rival does; at a Nash equilibrium neither firm gains by changing alone; the prisoners’ dilemma leaves both worse off.',
    links: ['c5', 'c7'],
  },
];

// ---------------------------------------------------------------- the kink diagram

/** One demand curve that is flat above the prevailing price and steep below it. */
function kinkDiagram(): string {
  const parts = [
    '<line x1="40" y1="20" x2="40" y2="190" stroke="currentColor" stroke-width="1.5"/>',
    '<line x1="40" y1="190" x2="320" y2="190" stroke="currentColor" stroke-width="1.5"/>',
    '<line x1="70" y1="50" x2="190" y2="90" stroke="currentColor" stroke-width="2.5"/>',
    '<line x1="190" y1="90" x2="225" y2="180" stroke="currentColor" stroke-width="2.5"/>',
    '<line x1="40" y1="90" x2="190" y2="90" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4"/>',
    '<line x1="190" y1="90" x2="190" y2="190" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4"/>',
    '<text x="28" y="94" text-anchor="middle">P</text>',
    '<text x="190" y="207" text-anchor="middle">Q</text>',
    '<text x="12" y="30">Price</text>',
    '<text x="255" y="207">Sales</text>',
    '<text x="110" y="42">Elastic</text>',
    '<text x="215" y="130">Inelastic</text>',
    '<text x="200" y="82">Kink</text>',
  ];
  return ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 215">', '<g fill="currentColor" font-size="13">', ...parts, '</g>', '</svg>'].join('');
}

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E11:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Bakeries on a street are earning supernormal profit, and anyone may open a new one. What happens in the long run?' },
    conventions: [],
    hints: ['Ask what profit does when entry is free.'],
    working: [{ title: 'Follow the entry', text: 'Profit attracts new bakeries, each existing bakery’s demand falls, and this goes on until price just covers average cost.' }],
    explanation: 'New bakeries enter until only normal profit is left.',
    options: [
      { id: 'a', text: 'Supernormal profit lasts, because each bakery’s bread is a little different.' },
      { id: 'b', text: 'New bakeries enter until each earns only normal profit.' },
      { id: 'c', text: 'One bakery takes over the street and becomes a monopoly.' },
      { id: 'd', text: 'Every bakery ends up producing at its lowest average cost.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Thought differentiation protects profit in the long run.', why: 'New close substitutes can still enter, so the profit is competed away.', key: true },
      { value: 'c', mistake: 'Thought competition ends in monopoly.', why: 'Free entry keeps many sellers in the market.' },
      { value: 'd', mistake: 'Used the long-run result of perfect competition.', why: 'With a downward-sloping demand curve, the firm stops short of its lowest-cost output.' },
    ],
  },
  {
    id: 'lesson:E11:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'An oligopolist on a kinked demand curve thinks of raising its price. What does it expect?' },
    conventions: [],
    hints: ['Ask whether rivals gain by following a rise.'],
    working: [{ title: 'Rivals’ reaction', text: 'Rivals hold their prices and welcome the firm’s customers, so its sales fall sharply.' }],
    explanation: 'A rise that nobody follows loses many sales, because demand is elastic above the prevailing price.',
    options: [
      { id: 'a', text: 'Rivals raise their prices too, so its sales hold.' },
      { id: 'b', text: 'Its sales hardly change, because demand above the kink is inelastic.' },
      { id: 'c', text: 'Rivals cut their prices, so all firms lose.' },
      { id: 'd', text: 'Rivals hold their prices, so it loses many customers.' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Assumed rivals follow a rise.', why: 'Rivals gain customers by holding their prices.', key: true },
      { value: 'b', mistake: 'Took the upper segment for the inelastic one.', why: 'Demand above the kink is elastic.' },
      { value: 'c', mistake: 'Gave rivals a reason to cut after a rise.', why: 'After a rise, rivals already have the lower price.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A street of bakeries, and a few cement firms**',
      'Nandini runs one of forty bakeries in Udupi. The cakes are not quite like anyone else’s, and regular customers will pay a little more for them. Raise the price too far, though, and they walk to the next shop. Anyone with an oven can open a new bakery.',
      '',
      'Across the state, four cement firms supply nearly everything. When one of them thinks of changing its price, its first question is what the other three will do.',
      '',
      'The bakeries are in **monopolistic competition**, and the cement firms are in an **oligopoly**. Most real markets look like one or the other. Both are forms of imperfect competition, and the firms in both set prices, but the results differ.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Three market forms side by side',
      head: ['Feature', 'Perfect competition', 'Monopolistic competition', 'Monopoly'],
      rows: [
        ['Sellers', 'Very many', 'Many, each small', 'One'],
        ['Product', 'Homogeneous', 'Differentiated close substitutes', 'No close substitute'],
        ['Entry', 'Free', 'Free', 'Strong barriers'],
        ['Control over price', 'None', 'Some', 'High'],
        ['Demand for the firm', 'Perfectly elastic', 'Downward-sloping, relatively elastic', 'Downward-sloping, less elastic'],
        ['Price and MC', 'Equal', 'Price above MC', 'Price above MC'],
        ['Long-run profit', 'Normal', 'Normal', 'Can be supernormal'],
        ['Selling costs', 'None', 'Vital', 'Generally low'],
        ['Long-run output', 'At lowest average cost', 'Short of it: excess capacity', 'On the falling part of average cost'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Worked example: one bakery, short run and long run',
    steps: [
      { title: 'Equilibrium', md: 'The firm needs two conditions: MC = MR, and MC cutting MR from below. Suppose Nandini’s bakery meets both at 500 cakes a week, sold at ₹ 90, with average cost ₹ 80.' },
      { title: 'Short-run profit', md: 'Profit per cake is ₹ 90 − ₹ 80 = ₹ 10, so supernormal profit is ₹ 10 × 500 = ₹ 5,000. Marginal cost fixes the output; profit is always measured against average cost.' },
      { title: 'A short-run loss', md: 'Had the price been ₹ 75 at that output, the loss would be ₹ 5 a cake, or ₹ 2,500. Persistent losses push firms out, and those remaining earn normal profit.' },
      { title: 'Entry', md: 'Supernormal profit draws in new bakeries. Total demand is shared among more firms, so demand for each falls, until price just equals average cost.' },
      { title: 'Long-run (group) equilibrium', md: 'Say the bakery settles at 400 cakes, at price ₹ 85 and average cost ₹ 85, while its average cost would be lowest at 550 cakes. It earns normal profit, and its excess capacity is 550 − 400 = 150 cakes. All the firms in the group are in the same position: none has a reason to enter or leave.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the bakery does not fill its oven**',
      'Making 550 cakes would lower average cost. But the bakery can sell more only by cutting its price, and that cut is bigger than the saving in cost. Past 400 cakes, average revenue is below average cost, so moving to the cheapest output would turn normal profit into a loss.',
      'A downward-sloping demand curve can touch a U-shaped average cost curve only on its falling part. That single fact explains excess capacity.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**Oligopoly: competition among the few**',
      'A few large firms, roughly two to ten sellers of a homogeneous or differentiated product, hold most of the market, usually behind strong barriers to entry. Its features are **strategic interdependence** (each firm must allow for its rivals’ reactions), the **importance of advertising and selling costs**, and **group behaviour**. Because rivals keep reacting, the firm has no single definite demand curve.',
      '',
      '**Types, in pairs.** Pure or differentiated (the product); open or closed (entry); collusive or competitive (agreement); partial or full (a price leader or none); syndicated or organised (a central selling body or a central association).',
      '',
      '**Models.** Some assume firms ignore interdependence and use MC = MR. In the Cournot model firms choose output, without colluding; in the Stackelberg model a leader commits to output first; in the Bertrand model firms choose price. Others assume firms agree to act together.',
      '',
      '**Cartels.** Firms that explicitly agree act like one monopoly to maximise joint profit, and share it as agreed. Collusion is generally illegal. Cartels often form among a few firms of similar size.',
      '',
      '**Price leadership.** A **dominant firm** accepts the small firms around it and sets the price best for itself, allowing for their supply; a **low-cost firm** sets a price that leaves followers some profit; a **barometric** leader, old and respected, reads the market for the whole industry.',
      '',
      '**Other forms.** Duopoly is two sellers. Monopsony is a single buyer, oligopsony a few large buyers, and bilateral monopoly a single buyer facing a single seller.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: kinkDiagram(),
    alt: 'A demand curve with price on the vertical axis and sales on the horizontal axis. It is fairly flat, or elastic, down to a kink at the prevailing price P and output Q, and then falls steeply, or inelastically, below it.',
  },
  {
    type: 'why',
    md: [
      '**Why oligopoly prices stay put, and why rivals are stuck**',
      'The kinked demand curve hypothesis says each firm expects rivals to match a cut, so it gains few sales, but not to match a rise, so it loses many. Demand is elastic above the prevailing price and inelastic below it. Neither move pays, so the price sticks even when costs change.',
      'Game theory, which studies rational choice in conflict, shows the same trap. Expect the exam to ask what game theory is and why it suits oligopoly; the terms that follow are extra tools that make the idea concrete. A **dominant strategy** is best whatever the rival does. A **Nash equilibrium** is an outcome where neither firm gains by changing alone. In the **prisoners’ dilemma**, cutting price is dominant for both, so both cut and both earn less than if both had held. That is also why a cartel’s members are tempted to break their agreement.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E11.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Monopolistic competition', 'Many independent firms sell close but differentiated substitutes, entry and exit are free, and firms compete through non-price means. It blends monopoly and perfect competition.', 'The many tailors of a city: each has its own style and regulars, and new shops open freely.', 'Taking close substitutes to mean identical products.'),
  card(2, 'c1', 'Product differentiation', 'Making a product differ from rivals’ through brand, design, packaging, features or service. The difference may be real or only imagined. It gives the firm an element of monopoly and some control over price.', 'Two hair oils with the same ingredients sell at different prices because buyers trust one brand more.', 'Thinking only a physical difference in the product counts.'),
  card(3, 'c1', 'Demand under monopolistic competition', 'Downward-sloping and relatively elastic (often called highly elastic), but never perfectly elastic. The less differentiated the product, the more elastic its demand. A price rise loses some customers, not all.', 'A shop raises its price by a little: its regulars stay, but others go next door.', 'Giving the firm the perfectly elastic demand of a price taker.'),
  card(4, 'c2', 'Selling costs', 'Money spent to persuade buyers, such as advertising and sales promotion. They are vital under monopolistic competition and important under oligopoly, generally low under monopoly and absent under perfect competition.', 'Newspaper advertisements and free samples are selling costs; factory wages are not.', 'Counting the extra sales from a campaign without taking off its cost.'),
  card(5, 'c2', 'Non-price competition', 'Competing through advertising, product development, distribution and after-sales service instead of cutting the price, because price cuts can start a price war that shrinks margins.', 'Rival paint brands offer free home visits instead of lowering their prices.', 'Thinking firms with close rivals compete only on price.'),
  card(6, 'c3', 'Conditions for the firm’s equilibrium', 'Two conditions must both hold: MC = MR, and MC cuts MR from below. Where MC cuts MR from above, each further unit still adds to profit, so that point is not the equilibrium.', 'MC equals MR at 200 and 600 units; only at 600 does MC go from below MR to above it.', 'Stopping at the first output where MC equals MR.'),
  card(7, 'c3', 'Short-run profit or loss', 'Output comes from MC = MR; the result comes from comparing price with average cost. Total profit or loss = (price − average cost) × output. The firm may earn supernormal profit, or make a loss.', 'Price ₹ 60, average cost ₹ 52, output 300: supernormal profit is ₹ 2,400.', 'Measuring the profit per unit from marginal cost.'),
  card(8, 'c4', 'Long-run (group) equilibrium under monopolistic competition', 'In the long run, entry removes supernormal profit and exit removes losses. Every firm in the group earns only normal profit: average revenue touches average cost at the equilibrium output.', 'New cafes open until each cafe’s price just covers its average cost.', 'Thinking differentiation protects profit in the long run.'),
  card(9, 'c4', 'Excess capacity', 'The output at which average cost is lowest, less the long-run equilibrium output. Since demand slopes down, it touches average cost on its falling part. Expanding is irrational: price would fall by more than cost.', 'Lowest average cost is at 700 units, equilibrium at 500: excess capacity is 200 units.', 'Giving the lowest-cost output itself as the excess capacity.'),
  card(10, 'c5', 'Features of oligopoly', 'A few large firms, roughly two to ten sellers, hold most of the market behind strong barriers to entry. Strategic interdependence is the main feature; advertising and selling costs matter; the theory is one of group behaviour; the product may be homogeneous or differentiated.', 'Four cement firms each study the others’ likely response before changing a price.', 'Saying the product of an oligopoly must be homogeneous.'),
  card(11, 'c5', 'Types of oligopoly', 'Pure or differentiated (product); open or closed (entry); collusive or competitive (agreement); partial or full (price leader or none); syndicated or organised (central selling body or central association).', 'Steel is pure oligopoly; a few cosmetics firms with their own brands are differentiated oligopoly.', 'Mixing up partial oligopoly, which has a leader, with full oligopoly, which has none.'),
  card(12, 'c5', 'Oligopoly models', 'Ignoring interdependence, MC = MR gives output. Cournot: firms choose output and do not collude. Stackelberg: a leader commits to output first. Bertrand: firms choose price. Collusion: firms act as one monopoly.', 'Two water bottlers each decide how much to bottle, given the rival’s amount: that is the Cournot view.', 'Swapping Cournot (output) and Bertrand (price).'),
  card(13, 'c5', 'Other market forms', 'Duopoly: two sellers, a subset of oligopoly. Monopsony: a single buyer. Oligopsony: a few large buyers. Bilateral monopoly: a single buyer facing a single seller.', 'One mill that is the only buyer of a town’s labour is a monopsony.', 'Reading monopsony as a single seller.'),
  card(14, 'c6', 'Kinked demand curve', 'Sweezy’s model of oligopoly: the firm expects rivals to match a cut but not a rise. Demand is elastic above the prevailing price and inelastic below it, with a kink at that price, so prices stay sticky.', 'A rise of 5% loses a quarter of sales; a cut of 5% adds very little.', 'Taking the lower segment to be the elastic one.'),
  card(15, 'c7', 'Cartel', 'A group of firms that explicitly agree to coordinate their activities. They act like one monopoly to maximise joint profit, and share it as agreed. Cartels usually include only some producers, and are generally illegal.', 'The Organisation of Petroleum Exporting Countries is a well-known example: its members agree on output limits.', 'Thinking a cartel raises profit by expanding output.'),
  card(16, 'c8', 'Price leadership', 'One firm sets the price and others follow. Dominant firm: one large firm accepts small rivals and sets its best price, allowing for their supply. Low-cost firm: sets a price leaving followers some profit. Barometric: an experienced, respected firm reads the market.', 'At ₹ 50 the market buys 900 units and small firms supply 300, so the dominant firm sells 600.', 'Counting all of market demand as the leader’s sales.'),
  card(17, 'c9', 'Dominant strategy and Nash equilibrium', 'A dominant strategy is the choice that is best whatever the rival does. A Nash equilibrium is an outcome where neither firm can gain by changing its own choice alone. Game theory, developed by von Neumann and Morgenstern in 1944, studies rational choice in conflict.', 'If advertising pays a firm more whether or not its rival advertises, advertising is its dominant strategy.', 'Thinking the Nash equilibrium is the outcome with the highest joint profit.'),
  card(18, 'c9', 'Prisoners’ dilemma', 'Each firm has a dominant strategy, yet when both play it, both are worse off than if both had chosen the other way. It shows why rivals cut prices and why cartel members are tempted to cheat.', 'Both keep price: 10 each. One cuts: 14 and 3. Both cut: 6 each. Both cut, and earn less than 10.', 'Picking both keeping their prices, which falls apart without a binding agreement.'),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
  hints: string[];
  working: [string, string][];
  explanation: string;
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
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'What gives a firm under monopolistic competition some control over its price?',
    hints: ['Think of what makes buyers stay when the price rises a little.'],
    working: [['Reasoning', 'Differentiation means rival brands are not perfect substitutes, so some buyers stay when the price rises.']],
    explanation: 'Product differentiation gives the firm an element of monopoly over its own brand.',
    options: ['Its large share of the market', 'Product differentiation', 'Barriers to entry', 'An agreement with its rivals'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took a feature of oligopoly.', why: 'Each firm here has only a small share.' },
      c: { mistake: 'Took the source of monopoly power.', why: 'Entry is free here.', key: true },
      d: { mistake: 'Took collusion for differentiation.', why: 'Firms here decide independently.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'Which feature is the most important in oligopoly?',
    hints: ['With only a few sellers, what must each firm think about?'],
    working: [['Reasoning', 'A move by one firm affects the others directly, so each must allow for their reactions.']],
    explanation: 'Strategic interdependence in decision making is the central feature of oligopoly.',
    options: ['A homogeneous product', 'Free entry and exit', 'Strategic interdependence among the firms', 'A perfectly elastic demand curve'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought every oligopoly sells a homogeneous product.', why: 'The product may also be differentiated.', key: true },
      b: { mistake: 'Took a feature of monopolistic competition.', why: 'Oligopolies generally have strong barriers to entry.' },
      d: { mistake: 'Took the demand curve of a price taker.', why: 'An oligopolist is a large firm with no single definite demand curve.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'A single sugar mill is the only buyer of sugarcane in a district. What is this market form on the buying side?',
    hints: ['Count the buyers.'],
    working: [['Reasoning', 'One buyer is a monopsony; one seller would be a monopoly.']],
    explanation: 'A market with a single buyer is a monopsony.',
    options: ['Monopoly', 'Duopoly', 'Oligopsony', 'Monopsony'],
    answer: 'd',
    errors: {
      a: { mistake: 'Mixed up the buyer’s and the seller’s side.', why: 'Monopoly means a single seller.', key: true },
      b: { mistake: 'Took a market with two sellers.', why: 'Duopoly counts sellers, and the question is about one buyer.' },
      c: { mistake: 'Took a market with a few buyers.', why: 'Oligopsony means a small number of large buyers, not one.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'A firm under monopolistic competition is in equilibrium at 400 units. Price is ₹ 70, average cost ₹ 64 and marginal cost ₹ 45. What is its total supernormal profit?',
    hints: ['Use price less average cost.'],
    working: [['Profit', '(₹ 70 − ₹ 64) × 400 = ₹ 2,400']],
    explanation: 'Profit per unit is ₹ 6 on 400 units, or ₹ 2,400.',
    options: ['₹ 2,400', '₹ 10,000', '₹ 28,000', '₹ 7,600'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took price less marginal cost as the profit per unit.', why: '(₹ 70 − ₹ 45) × 400 uses marginal cost; profit per unit is measured from average cost.', key: true },
      c: { mistake: 'Gave the total revenue.', why: '₹ 70 × 400 still has total cost to come off.' },
      d: { mistake: 'Took the gap between average and marginal cost.', why: '(₹ 64 − ₹ 45) × 400 leaves out the price.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'According to the kinked demand curve hypothesis, why does an oligopolist not cut its price?',
    hints: ['What do rivals do after a cut?'],
    working: [['Reasoning', 'Rivals match the cut to keep their customers, so the firm gains few sales and its margin is lower on every unit.']],
    explanation: 'Rivals follow a cut, so demand below the kink is inelastic and the cut gains very little.',
    options: ['Rivals do not follow, so it would be swamped with orders', 'Rivals match the cut, so it gains very few extra sales', 'A cut is illegal under competition law', 'Demand below the kink is perfectly elastic'],
    answer: 'b',
    errors: {
      a: { mistake: 'Reversed the assumed reaction to a cut.', why: 'Rivals are expected to match a cut.', key: true },
      c: { mistake: 'Brought the law into a point about rivals’ reactions.', why: 'The model rests on how rivals respond.' },
      d: { mistake: 'Took the lower segment for the elastic one.', why: 'Demand below the kink is inelastic.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'At a price of ₹ 40, market demand is 12,000 units and small firms supply 3,500 units. The dominant firm sets this price and supplies the rest. How many units does it sell?',
    hints: ['The leader sells what the small firms do not supply.'],
    working: [['Leader’s sales', '12,000 − 3,500 = 8,500 units']],
    explanation: 'The dominant firm takes market demand less the small firms’ supply: 8,500 units.',
    options: ['12,000 units', '15,500 units', '3,500 units', '8,500 units'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave the whole market demand.', why: 'The small firms supply part of it.', key: true },
      b: { mistake: 'Added the small firms’ supply to demand.', why: 'Their supply is part of what the market buys.' },
      c: { mistake: 'Gave the small firms’ supply.', why: 'That is what the leader does not sell.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'A firm’s campaign costs ₹ 30,000. It adds 2,000 units of sales, each with a margin of ₹ 20 over average production cost, which stays the same. What does the campaign do to profit?',
    hints: ['Find the extra margin, then take off the campaign’s cost.'],
    working: [
      ['Extra margin', '2,000 × ₹ 20 = ₹ 40,000'],
      ['Net', '₹ 40,000 − ₹ 30,000 = ₹ 10,000'],
    ],
    explanation: 'Extra margin of ₹ 40,000 less the selling cost of ₹ 30,000 raises profit by ₹ 10,000.',
    options: ['Raises it by ₹ 10,000', 'Raises it by ₹ 40,000', 'Lowers it by ₹ 30,000', 'Raises it by ₹ 70,000'],
    answer: 'a',
    errors: {
      b: { mistake: 'Left out the cost of the campaign.', why: 'The selling cost has to be paid out of the extra margin.', key: true },
      c: { mistake: 'Left out the extra margin.', why: 'The campaign also brings in extra sales.' },
      d: { mistake: 'Added the campaign’s cost to the extra margin.', why: 'A cost is deducted, not added.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'When is a cartel’s market power likely to be greatest?',
    hints: ['Think about how a cartel raises profit, and what could undo it.'],
    working: [['Reasoning', 'Members must hold to their restricted output, and buyers must keep buying at the higher price.']],
    explanation: 'Market power is greatest when members stick to the agreement and demand for the product is inelastic.',
    options: ['When demand is highly elastic and members set their own prices', 'When there are very many firms of very different sizes', 'When members stick to the agreement and demand is inelastic', 'When entry into the market is free'],
    answer: 'c',
    errors: {
      a: { mistake: 'Reversed the effect of elasticity.', why: 'With elastic demand, buyers would leave when the price rises.', key: true },
      b: { mistake: 'Thought many unequal firms agree easily.', why: 'Cartels often form among a few firms of similar size.' },
      d: { mistake: 'Thought free entry helps a cartel.', why: 'New firms would undercut the agreed price.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c4',
    difficulty: 'complex',
    text: 'A firm in long-run equilibrium under monopolistic competition produces 600 units, and its average cost is lowest at 850 units. Which statement is correct?',
    hints: ['Excess capacity is a gap between two outputs.', 'Think about what happens to price if the firm sells more.'],
    working: [['Reasoning', 'Excess capacity is 850 − 600 = 250 units, and the firm stays there because moving would reduce price by more than cost.']],
    explanation: 'The firm has excess capacity of 250 units but does not expand, since average revenue would fall below average cost.',
    options: ['It earns supernormal profit, and should expand to 850 units', 'It has excess capacity of 850 units', 'It has excess capacity of 250 units, and expanding would make it worse off', 'It has no excess capacity, since it is in equilibrium'],
    answer: 'c',
    errors: {
      a: { mistake: 'Gave the firm supernormal profit in the long run.', why: 'Free entry leaves only normal profit, and expanding would cause a loss.', key: true },
      b: { mistake: 'Gave the least-cost output as the excess capacity.', why: 'The gap between the two outputs is the excess capacity.' },
      d: { mistake: 'Thought equilibrium means full use of capacity.', why: 'The firm is in equilibrium short of its least-cost output.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c9',
    difficulty: 'complex',
    text: 'Two firms each choose to keep or cut price. Both keep: each earns ₹ 12 lakh. One cuts: it earns ₹ 16 lakh and the other ₹ 4 lakh. Both cut: each earns ₹ 7 lakh. They cannot make a binding agreement. What happens?',
    hints: ['For each firm, compare cutting with keeping, whatever the rival does.'],
    working: [
      ['If the rival keeps', 'Cutting pays ₹ 16 lakh against ₹ 12 lakh.'],
      ['If the rival cuts', 'Cutting pays ₹ 7 lakh against ₹ 4 lakh.'],
      ['Result', 'Cutting is dominant for both, so both cut and earn ₹ 7 lakh each.'],
    ],
    explanation: 'Cutting is a dominant strategy for each firm, so both cut. This is the Nash equilibrium, even though both would earn more by keeping their prices.',
    options: ['Both keep their price, earning ₹ 12 lakh each', 'One cuts and the other keeps, as each hopes', 'Each picks at random, since no firm has a dominant strategy', 'Both cut their price, earning ₹ 7 lakh each'],
    answer: 'd',
    errors: {
      a: { mistake: 'Picked the outcome with the highest joint profit.', why: 'Each firm can gain by cutting alone, so it does not hold without an agreement.', key: true },
      b: { mistake: 'Took an outcome one firm would leave.', why: 'The firm earning ₹ 4 lakh gains by cutting too.' },
      c: { mistake: 'Missed the dominant strategy.', why: 'Cutting pays more whatever the rival does.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: many bakeries, few cement firms'),
  cardsLevel(T, 2, 'Cards: two imperfect markets'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E11.feature-term', 'E11.market-scene', 'E11.selling-or-production-cost', 'E11.oligopoly-type', 'E11.other-market-form', 'E11.leader-kind', 'E11.tf-features'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First practice', 10, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy'], handwrittenIds: hwIds(4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Monopolistic competition', 10, 0.7, {
    templateIds: ['E11.short-run-loss', 'E11.equilibrium-conditions', 'E11.long-run-statements', 'E11.supernormal-profit'],
    handwrittenIds: hwIds(7),
  }),
  questionLevel(T, 7, 'medium', 'Oligopoly', 10, 0.7, {
    templateIds: [
      'E11.oligopoly-statements',
      'E11.oligopoly-model',
      'E11.kinked-statements',
      'E11.kinked-elasticities',
      'E11.cartel-statements',
      'E11.fringe-sales',
      'E11.nash-in-table',
      'E11.tf-oligopoly',
    ],
    handwrittenIds: hwIds(6, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder questions', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Monopolistic competition', definition: 'A market of many firms selling close but differentiated substitutes, with free entry and exit.' },
  { term: 'Oligopoly', definition: 'A market of a few large sellers, of a homogeneous or differentiated product, each of which must allow for how its rivals will respond.' },
  { term: 'Product differentiation', definition: 'Making a product different from rivals’ through brand, design, packaging or service; the difference may be real or imagined.' },
  { term: 'Selling costs', definition: 'Outlay on advertising and sales promotion, made to persuade buyers.' },
  { term: 'Non-price competition', definition: 'Competing through advertising, product development, distribution and service rather than price.' },
  { term: 'Normal profit', definition: 'The profit that just keeps a firm in its business: average revenue equals average cost.' },
  { term: 'Group equilibrium', definition: 'The long-run position of all the firms in a monopolistically competitive market, where each earns only normal profit and no firm wants to enter or leave.' },
  { term: 'Excess capacity', definition: 'The output at which average cost is lowest, less the long-run equilibrium output.' },
  { term: 'Strategic interdependence', definition: 'Each oligopolist’s results depend on its rivals’ moves, so each must allow for their reactions.' },
  { term: 'Kinked demand curve', definition: 'An oligopolist’s demand curve that bends at the prevailing price: elastic above it, inelastic below it.' },
  { term: 'Cartel', definition: 'A group of firms that explicitly agree to coordinate their activities.' },
  { term: 'Price leadership', definition: 'A market practice in which one firm sets the price and the others follow.' },
  { term: 'Dominant strategy', definition: 'A choice that is best for a firm whatever its rival does.' },
  { term: 'Nash equilibrium', definition: 'An outcome where no firm can gain by changing its own choice alone.' },
  { term: 'Prisoners’ dilemma', definition: 'A situation in which each side’s dominant strategy leaves both worse off than if both had chosen the other way.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U4',
    unitTitle: 'Price Determination in Different Markets',
    title: 'Monopolistic competition and oligopoly',
    summary:
      'Features of monopolistic competition, product differentiation and selling costs; short-run equilibrium, long-run group equilibrium and excess capacity; features, types and models of oligopoly; the kinked demand curve; cartels and price leadership; and the basics of game theory.',
    order: 11,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
