/**
 * E10 Monopoly: the topic pack (concepts, lesson, cards, hand-written questions, ladder and glossary).
 * The lesson follows the only ferry to an island from its revenue schedule to its choice of price, and
 * then on to discrimination and the case against monopoly. Curves are described in words and tables.
 * No figure here is a dated fact: every number is an example, and every hand-written question is a
 * one-mark MCQ.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E10';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'What makes a monopoly',
    oneLiner: 'A single seller of a product with no close substitute, behind barriers to entry, with power over price; firm and industry are one.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'How monopolies arise',
    oneLiner: 'Barriers to entry are the root: control of inputs, government grants, patents, cartels, heavy start-up cost, scale, goodwill and predatory tactics.',
    links: ['c1'],
  },
  {
    id: 'c3',
    title: 'Revenue curves of a monopolist',
    oneLiner: 'The market demand curve is its AR curve; MR lies below AR, is twice as steep on a straight line, and can be zero or negative.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c4',
    title: 'Equilibrium and profit',
    oneLiner: 'Output is set where MR = MC with MC cutting MR from below, the price is read from the demand curve, and profit is (AR − ATC) × output.',
    links: ['c3', 'c5', 'c8'],
  },
  {
    id: 'c5',
    title: 'Losses and the long run',
    oneLiner: 'A monopolist can make a short-run loss, shuts down if AVC is not covered, leaves if losses last, and can keep supernormal profit behind barriers.',
    links: ['c4'],
  },
  {
    id: 'c6',
    title: 'Price discrimination',
    oneLiner: 'Different prices for the same product, for reasons not linked to cost; it needs price power, separate markets, different elasticities and no resale.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c7',
    title: 'The discriminating monopolist',
    oneLiner: 'Aggregate MR = MC sets total output, equal MRs share it out, and the less elastic market pays the higher price.',
    links: ['c6', 'c4'],
  },
  {
    id: 'c8',
    title: 'Monopoly against competition',
    oneLiner: 'Higher price, lower output, price above MC, a transfer from buyers to the seller, and a dead-weight loss on the units not produced.',
    links: ['c4'],
  },
];

// ---------------------------------------------------------------- lesson checks

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E10:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A monopolist sells 6 units at ₹ 150 each. To sell a seventh unit it must lower its price to ₹ 140 for all units. What is the marginal revenue of the seventh unit?' },
    conventions: [],
    hints: ['Compare total revenue before and after.'],
    working: [
      { title: 'Total revenue', text: '6 × ₹ 150 = ₹ 900; 7 × ₹ 140 = ₹ 980' },
      { title: 'Marginal revenue', text: '₹ 980 − ₹ 900 = ₹ 80' },
    ],
    explanation: 'The seventh unit brings in ₹ 140, but the first six each sell for ₹ 10 less, so marginal revenue is ₹ 140 − ₹ 60 = ₹ 80.',
    options: [
      { id: 'a', text: '₹ 140' },
      { id: 'b', text: '₹ 80' },
      { id: 'c', text: '₹ 70' },
      { id: 'd', text: '₹ 150' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took the price of the new unit as marginal revenue.', why: 'The price cut applies to the earlier units too.', key: true },
      { value: 'c', mistake: 'Counted the ₹ 10 cut on all seven units.', why: 'The new unit is counted at its new price, so the cut is lost on six units.' },
      { value: 'd', mistake: 'Took the old price as marginal revenue.', why: 'The old price is no longer available once the firm sells seven units.' },
    ],
  },
  {
    id: 'lesson:E10:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'A monopolist’s demand is P = 500 − 4Q, and its marginal cost is ₹ 100 at every output. What are its profit-maximising output and price?' },
    conventions: ['P is the price in rupees and Q is the quantity in units.'],
    hints: ['MR has the same intercept as demand and twice the slope.'],
    working: [
      { title: 'MR = MC', text: '500 − 8Q = 100, so Q = 50' },
      { title: 'Price', text: 'P = 500 − 4 × 50 = ₹ 300' },
    ],
    explanation: 'Output comes from MR = MC, and the price comes from the demand line at that output.',
    options: [
      { id: 'a', text: '100 units at ₹ 100' },
      { id: 'b', text: '50 units at ₹ 100' },
      { id: 'c', text: '50 units at ₹ 300' },
      { id: 'd', text: '100 units at ₹ 300' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Set price equal to marginal cost.', why: 'That is the competitive result, not the monopoly one.' },
      { value: 'b', mistake: 'Read the price at the point where MR meets MC.', why: 'The price is read up on the demand line.', key: true },
      { value: 'd', mistake: 'Mixed the competitive output with the monopoly price.', why: 'The monopoly price goes with the monopoly output.' },
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One ferry, one island**',
      'Only one boat service runs to a small island in the backwaters. There is no bridge, the jetty permit went to this one operator, and the island’s people have no other way across. Whatever fare Thomas’s ferry sets is the fare.',
      '',
      'That is a monopoly: a **single seller** of a product with **no close substitute**. The cross elasticity of demand with other goods is zero or very small. Other firms are kept out by **barriers to entry**, which may be economic, institutional, legal or artificial. The firm and the industry are the same thing, and the firm has **market power**: it can charge more than marginal cost. Pure monopoly is hardly ever found in practice, but one firm can come close to it. Many utilities once run as monopolies have been opened to competition; in India, rail transport and the production of nuclear power are still monopolies.',
      '',
      'Monopolies arise from the following, and in each the root cause is a barrier to entry:',
      '- control of a scarce resource, input or technology',
      '- a unique product that is hard or costly to copy',
      '- an exclusive right granted by the government',
      '- patents and copyrights',
      '- business combinations and cartels',
      '- very high start-up cost and costly technical know-how',
      '- natural monopoly: scale so large that one firm supplies the market more cheaply than two could',
      '- long-standing goodwill',
      '- strict legal and regulatory requirements',
      '- predatory tactics such as limit pricing',
    ].join('\n'),
  },
  {
    type: 'example',
    title: 'What a lower fare does to revenue',
    md: 'Thomas’s ferry faces the whole market demand, so its demand curve is the market demand curve and also its average revenue (AR) curve. To carry one more passenger a trip, it must lower the fare for all of them. Each unit here is one more passenger.',
    table: {
      head: ['Passengers', 'Fare (AR)', 'Total revenue', 'Marginal revenue'],
      rows: [
        ['1', '80', '80', '80'],
        ['2', '70', '140', '60'],
        ['3', '60', '180', '40'],
        ['4', '50', '200', '20'],
        ['5', '40', '200', '0'],
        ['6', '30', '180', '−20'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'From the table to the equilibrium',
    steps: [
      { title: 'MR is below price', md: 'After the first unit, marginal revenue is below the fare, because the cut in fare is lost on all earlier passengers. AR and MR both slope downward.' },
      { title: 'A straight-line rule', md: 'If demand is the line P = a − bQ, then MR = a − 2bQ. MR starts at the same point as AR and is twice as steep, so it cuts in half the horizontal distance from the price axis to AR.' },
      { title: 'MR can go negative', md: 'AR cannot be zero while anything is sold, but MR can be zero or negative. Total revenue is largest where MR is zero, here at 4 or 5 passengers, and it rises and falls in an inverted U.' },
      { title: 'The twin conditions', md: 'As with any firm, equilibrium needs MR = MC, with MC cutting MR from below. Say the ferry’s marginal cost is ₹ 40 a passenger: MR is ₹ 40 at 3 passengers. Profit is the same at 2 and at 3 passengers, ₹ 60, because the third adds exactly what it costs; in a table the rule still names the row where MR = MC, so 3 passengers. The second condition is also put as MC having a positive slope. That is the usual picture, but MC that is flat, as here, also cuts a falling MR from below.' },
      { title: 'Price from demand', md: 'The output settles the price, since the demand curve shows what those buyers will pay. At 3 passengers the fare is ₹ 60, above marginal cost. A monopolist decides on price and output together, but it cannot pick each separately: demand ties them.' },
      { title: 'Profit or loss', md: 'Profit per unit is AR − ATC, and total profit is that margin × output. If ATC is above AR at the best output, the same rule gives the smallest loss, not a profit.' },
      { title: 'Short-run shut-down', md: 'The firm stays open while it covers its average variable cost and some of its fixed cost. If it cannot meet even AVC, it shuts down.' },
      { title: 'Long run', md: 'The monopolist can adjust its plant. It will not go on with losses. With entry blocked, its supernormal profit can last. It need not reach the lowest point of LAC, as it stops wherever profit is greatest.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a monopolist does not charge the highest price it can**',
      'Being the only seller gives power over price, not over demand. Set the fare at ₹ 80 and one passenger sails; set it at ₹ 30 and six sail, but the money earned is less than the cost of carrying them.',
      'The best fare is where the next passenger adds as much to revenue as to cost. That is why the profit rule is the same as for a competitive firm, and why a monopolist can even make a loss if demand is weak.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'table',
    table: {
      caption: 'Price discrimination by degree',
      head: ['Degree', 'How the price is set', 'Consumer surplus', 'Example'],
      rows: [
        ['First', 'Each buyer pays the most that buyer is willing and able to pay', 'All taken by the seller', 'Fees settled client by client, auctions, negotiated prices'],
        ['Second', 'The price depends on the quantity bought', 'A part taken by the seller', 'Family packs, a higher rate past a limit of use'],
        ['Third', 'Buyers are split into sub-markets by location or type', 'Differs by sub-market', 'Home and factory tariffs, senior citizen fares, dumping'],
      ],
    },
  },
  {
    type: 'text',
    md: [
      '**Charging different prices for the same thing**',
      'Price discrimination means selling a product to different buyers at different prices, for reasons not linked to differences in cost. Its aims include maximum profit, disposal of surplus stock, economies of scale, capture of foreign markets and equity through pricing. Prices may vary with the buyer’s income or age, the place, the size of the purchase or its time.',
      '',
      'A monopolist that charges all its buyers one price is a **simple monopolist**; one that charges different buyers different prices is a **discriminating monopolist**.',
      '',
      'Discrimination works only if four conditions hold: the seller has **power over price** (necessary, but not enough by itself), the market can be **divided into sub-markets**, **elasticity differs** between them, and **no one can resell** from the cheap market to the dear one. It cannot persist under perfect competition.',
      '',
      '**Which market pays more?** Marginal revenue = price × (1 − 1 ÷ elasticity). At one price of ₹ 60, with elasticities of 2 and 3, MR is ₹ 30 in the first market and ₹ 40 in the second. Moving a unit to the second market gains ₹ 10. So output moves to the more elastic market until the two MRs are equal, and the less elastic market ends up paying more.',
      '',
      '**How much in all?** The firm adds the sub-market MR curves sideways to get aggregate MR, and sets it equal to MC for total output. It shares that output so that each sub-market’s MR equals that MC, and then reads each price from that sub-market’s demand curve.',
      '',
      '**Is it good or bad?** It lowers consumer surplus and price stays above MC. But it can keep a firm or an essential service alive, spread demand to off-peak times, and let poorer buyers buy who could not at a uniform high price.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Monopoly against perfect competition',
      head: ['Point', 'Perfect competition', 'Monopoly'],
      rows: [
        ['Sellers', 'A large number', 'One, so firm and industry are the same'],
        ['Product', 'Homogeneous', 'No close substitute'],
        ['Entry', 'Free', 'Strong barriers'],
        ['Price', 'Taken from the market', 'Set by the firm'],
        ['Demand facing the firm', 'Horizontal', 'Slopes downward: the market demand'],
        ['MR and AR', 'Equal', 'MR below AR'],
        ['Equilibrium', 'MR = MC = P', 'MR = MC, with P above MC'],
        ['Long-run profit', 'Normal only', 'Supernormal profit can last'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why economists object: the dead-weight loss**',
      'Say an industry has demand P = 200 − 2Q and marginal cost of ₹ 40. Competition gives a price of ₹ 40 and output of 80 units. A monopolist sets 200 − 4Q = 40, so it sells 40 units at ₹ 120.',
      'The extra ₹ 80 on those 40 units, ₹ 3,200 in all, moves from buyers to the seller: a transfer. The other 40 units are not produced at all, though buyers value them above their cost. That lost value is a triangle, ½ × ₹ 80 × 40 = ₹ 1,600, the **dead-weight loss**. Nobody gets it. This is the loss of aggregate economic welfare, through lost productive and allocative efficiency, of which monopoly is accused.',
      'Monopoly is also blamed for restricted consumer choice, weak pressure to innovate, X-inefficiency in management, spending on keeping rivals out, lower prices paid to suppliers, and political influence. So governments act to prevent or regulate it.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E10.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Monopoly', 'A market with a single seller of a product that has no close substitute. Firm and industry are the same, entry is barred, and the firm is a price maker with market power. Pure monopoly is hardly ever found in practice.', 'The only ropeway up a hill, with no road to the top, has this position for travellers.', 'Thinking a big firm is a monopoly. What matters is one seller and no close substitute.'),
  card(2, 'c1', 'Simple and discriminating monopoly', 'A simple monopolist charges all its buyers one uniform price. A discriminating monopolist charges different buyers different prices for the same good or service.', 'One fare for every passenger in a coach is simple monopoly. A fare that changes with demand on chosen trains is discriminating.', 'Thinking every monopolist discriminates.'),
  card(3, 'c1', 'Market power', 'The ability of a firm to charge a price above marginal cost and earn a positive profit. A monopoly firm has it because it controls the whole supply.', 'A sole gas supplier whose marginal cost is ₹ 30 a unit can charge ₹ 45 and still find buyers.', 'Thinking market power means selling at any price. Demand still limits what buyers will take.'),
  card(4, 'c2', 'Barriers to entry', 'The fundamental cause of monopoly: anything that stops other firms coming in. They may be economic, institutional, legal or artificial, such as patents, exclusive licences, control of inputs, or very high start-up cost.', 'A patent bars rivals by law; ownership of the only mine bars them by denying the input.', 'Listing the sources of monopoly without seeing that each one is a barrier to entry.'),
  card(5, 'c2', 'Natural monopoly', 'Economies of scale are so large that one firm can produce the industry’s whole output at a lower unit cost than two or more firms. Duplicating the infrastructure would be wasteful.', 'If a town’s pipe network costs ₹ 500 a home a year, a second network makes it ₹ 1,000 a home for the same water.', 'Thinking the government must have created it. It comes from cost conditions.'),
  card(6, 'c2', 'Other sources of monopoly', 'Control of a scarce resource, a unique product hard to copy, exclusive government rights, patents and copyrights, cartels, huge start-up cost, long-standing goodwill, strict regulation, and predatory tactics such as limit pricing.', 'A dairy that sells below cost until a new rival gives up is using a predatory tactic.', 'Treating a cartel as a natural monopoly. A cartel is an agreement among rivals, usually illegal.'),
  card(7, 'c3', 'Monopolist’s AR curve', 'As the only producer, the monopolist faces the market demand curve, and with one price for all units that curve is its average revenue curve. It slopes downward, so to sell more it must lower its price.', 'If 100 units sell at ₹ 40 each and 120 only at ₹ 35 each, the firm has to accept the lower price to sell 120.', 'Drawing a horizontal demand curve, which belongs to a competitive firm.'),
  card(8, 'c3', 'Monopolist’s MR curve', 'MR is below AR, because the lower price applies to all units. On a straight-line demand P = a − bQ, MR = a − 2bQ: same starting point, twice as steep, half-way between AR and the price axis. MR can be zero or negative; AR cannot be zero while anything sells.', 'With P = 90 − 3Q, MR = 90 − 6Q. At Q = 10, price is ₹ 60 and MR is ₹ 30.', 'Using the price as MR.'),
  card(9, 'c3', 'Where total revenue peaks', 'Total revenue rises while MR is positive, is largest where MR is zero, and falls when MR is negative. The total revenue curve has an inverted U shape.', 'With P = 90 − 3Q, MR is zero at Q = 15, so revenue peaks at 15 units, half of the 30 at which price falls to zero.', 'Looking for the peak where price is zero. At that point revenue is zero.'),
  card(10, 'c4', 'Equilibrium of a monopolist', 'Twin conditions: MR = MC, and MC cuts MR from below. The output found there, taken up to the demand curve, gives the price. So price is above MC. In a table, take the row where MR = MC, even if the row above gives the same profit.', 'With P = 90 − 3Q and MC of ₹ 30: 90 − 6Q = 30, so Q = 10 and P = ₹ 60.', 'Reading the price at the point where MR meets MC.'),
  card(11, 'c4', 'Profit of a monopolist', 'Profit per unit = AR − ATC at the equilibrium output. Total profit = (AR − ATC) × output. A fixed cost does not enter MR = MC, so a rise in fixed cost cuts profit and leaves price and output alone.', 'Price ₹ 60, ATC ₹ 45, 10 units: total profit is ₹ 150. A licence of ₹ 50 a year makes it ₹ 100 at the same price.', 'Deducting MC instead of ATC, or passing a fixed cost on in the price.'),
  card(12, 'c5', 'Losses and shut-down', 'A monopolist is not sure of a profit. If ATC is above AR at the best output, it makes a loss. In the short run it stays open while price covers AVC and some fixed cost, and it shuts down if it cannot meet AVC.', 'Price ₹ 90, ATC ₹ 110, AVC ₹ 80: it loses ₹ 20 a unit but stays open, as ₹ 10 a unit goes towards fixed cost.', 'Thinking a monopoly always makes a profit.'),
  card(13, 'c5', 'Long-run equilibrium of a monopolist', 'The monopolist can adjust its plant. It will not continue with losses. Entry is blocked, so supernormal profit can last. It need not produce at the lowest LAC: it stops where profit is greatest.', 'A patent-protected drug maker keeps a plant smaller than the lowest-cost size, and rivals cannot come in to compete the profit away.', 'Carrying over zero economic profit from the competitive long run.'),
  card(14, 'c6', 'Price discrimination', 'Selling a product to different buyers at different prices for reasons not linked to differences in cost. It needs an element of monopoly, so it cannot persist under perfect competition.', 'A journal charges students less than other readers, though both copies cost the same to send.', 'Calling a price that reflects a real difference in cost discrimination.'),
  card(15, 'c6', 'Conditions for price discrimination', 'Four are needed: the seller has control over supply and price, the market can be divided into sub-markets, price elasticity differs between them, and buyers in the cheap market cannot resell to the dear market.', 'A haircut cannot be resold, so a lower price for children holds. A bag of rice can be resold, so a low price for one group is hard to hold.', 'Forgetting that the same elasticity everywhere leaves nothing to gain.'),
  card(16, 'c6', 'Three degrees of price discrimination', 'First degree: each buyer pays the most that buyer will pay, and all consumer surplus goes. Second degree: the price depends on the quantity bought, and part of the surplus goes. Third degree: sub-markets by location or type pay different prices.', 'Auction, first. Lower price per kg on a family pack, second. Lower fare for senior citizens, third.', 'Putting a bulk discount in the third degree. It depends on quantity, not on who the buyer is.'),
  card(17, 'c7', 'Allocating output between sub-markets', 'Aggregate MR is found by adding the sub-market MR curves sideways. Total output is where aggregate MR = MC. It is shared so that the MR of each sub-market equals that MC. Each price is read from that sub-market’s demand curve.', 'If MC is ₹ 20 and a unit earns MR of ₹ 25 in one market and ₹ 15 in the other, moving a unit to the first adds ₹ 10.', 'Setting prices equal across markets, or leaving MC out of the rule.'),
  card(18, 'c7', 'Elasticity and price across markets', 'MR = price × (1 − 1 ÷ elasticity). At one price, MR is higher in the more elastic market, so output moves there until the MRs are equal. The less elastic market ends up paying the higher price.', 'At ₹ 120 with elasticities 2 and 4: MR is ₹ 60 and ₹ 90, so a unit moved to the second market gains ₹ 30.', 'Charging more where demand is more elastic.'),
  card(19, 'c8', 'Monopoly against competition', 'With the same demand and cost, monopoly gives a higher price and lower output. Price is above MC, income moves from buyers to the seller, and consumer choice is restricted. On a straight line with constant MC, monopoly output is half the competitive output.', 'P = 150 − Q and MC ₹ 50: competition gives ₹ 50 and 100 units, and monopoly gives ₹ 100 and 50 units.', 'Thinking the monopolist always produces more because it is large.'),
  card(20, 'c8', 'Dead-weight loss', 'The value of the units not produced under monopoly, less what they would have cost: a triangle = ½ × price rise × output lost. It differs from the transfer, price rise × monopoly output, which moves from buyers to seller.', 'P = 150 − Q and MC ₹ 50: the transfer is ₹ 50 × 50 = ₹ 2,500, and the dead-weight loss is ½ × ₹ 50 × 50 = ₹ 1,250.', 'Counting the monopoly profit as the loss to society.'),
  card(21, 'c8', 'Other effects of monopoly', 'Loss of productive and allocative efficiency, unjustified long-run profit, less consumer sovereignty, spending to keep rivals out, political influence, weak incentive to innovate, lower prices forced on suppliers, and X-inefficiency: loss of management efficiency where competition is absent.', 'A sole supplier with no rival lets costs drift up, as nothing presses it to keep them down.', 'Thinking the only harm is a high price.'),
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
  conventions?: string[];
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
    conventions: s.conventions ?? [],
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
    text: 'In which market form are the firm and the industry one and the same?',
    hints: ['How many sellers make up the industry?'],
    working: [['Recall', 'A single seller is the whole industry.']],
    explanation: 'Under monopoly the single firm is the industry, so there is no difference between the two.',
    options: ['Perfect competition', 'Oligopoly', 'Monopoly', 'Monopolistic competition'],
    answer: 'c',
    errors: {
      a: { mistake: 'Picked the market with the most sellers.', why: 'There an industry has a large number of firms.', key: true },
      b: { mistake: 'Thought a few sellers count as one.', why: 'In oligopoly there are a few firms in the industry, each separate.' },
      d: { mistake: 'Took the word “monopolistic” to mean one seller.', why: 'That market has a large number of firms.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'A natural monopoly arises when',
    hints: ['Think about what happens to unit cost as one firm supplies more.'],
    working: [['Recall', 'Very large economies of scale let one firm supply the market at a lower unit cost than two.']],
    explanation: 'It comes from cost conditions: one firm can supply the whole market more cheaply than two or more firms.',
    options: ['a firm has very large economies of scale', 'a firm owns natural resources such as forests', 'the government bans all other firms', 'a firm has enjoyed goodwill for a long time'],
    answer: 'a',
    errors: {
      b: { mistake: 'Read “natural” as natural resources.', why: 'Control of a resource is a different source of monopoly.', key: true },
      c: { mistake: 'Took an exclusive right for a natural monopoly.', why: 'That is a barrier made by law, not by cost conditions.' },
      d: { mistake: 'Took goodwill for a natural monopoly.', why: 'Goodwill is a separate barrier to entry.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'On a straight-line demand curve, the monopolist’s marginal revenue curve',
    hints: ['Think of P = a − bQ and its MR.'],
    working: [['Rule', 'MR = a − 2bQ, so it has the same intercept and twice the slope.']],
    explanation: 'MR starts from the same point as AR and falls twice as fast.',
    options: ['is the same line as the demand curve', 'is horizontal', 'starts at the same point and is half as steep', 'starts at the same point and is twice as steep'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the competitive firm’s result.', why: 'MR and AR are the same only for a competitive firm.' },
      b: { mistake: 'Took the competitive firm’s curve.', why: 'A monopolist’s MR falls as it sells more.' },
      c: { mistake: 'Halved the slope instead of doubling it.', why: 'MR falls faster than AR, since the cut is lost on earlier units too.', key: true },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'Under which degree of price discrimination does the seller take away the entire consumer surplus?',
    hints: ['Which degree charges each buyer the most that buyer will pay?'],
    working: [['Recall', 'Under the first degree, each buyer pays the most that buyer will pay.']],
    explanation: 'First-degree pricing leaves each buyer nothing above the price paid, so all the consumer surplus goes to the seller.',
    options: ['Third degree', 'First degree', 'Second degree', 'None of the degrees'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took sub-markets for individual buyers.', why: 'Each sub-market pays one price, so some buyers keep some surplus.' },
      c: { mistake: 'Took pricing by quantity for pricing by buyer.', why: 'The second degree takes only a part of the surplus.', key: true },
      d: { mistake: 'Thought no seller can do this.', why: 'In the first degree, the seller does.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'At its equilibrium output a monopolist has a price of ₹ 240, average total cost of ₹ 180 and marginal cost of ₹ 120, and it sells 500 units. What is its total profit?',
    hints: ['Profit per unit compares price with average total cost.'],
    working: [
      ['Profit per unit', '₹ 240 − ₹ 180 = ₹ 60'],
      ['Total profit', '₹ 60 × 500 = ₹ 30,000'],
    ],
    explanation: 'Each unit earns ₹ 60 over its average total cost, so the total profit is ₹ 30,000.',
    options: ['₹ 60,000', '₹ 30,000', '₹ 1,20,000', '₹ 90,000'],
    answer: 'b',
    errors: {
      a: { mistake: 'Deducted marginal cost in place of average total cost.', why: '(₹ 240 − ₹ 120) × 500 leaves out the fixed cost.', key: true },
      c: { mistake: 'Stopped at total revenue.', why: '₹ 240 × 500 is the revenue, before cost.' },
      d: { mistake: 'Gave total cost.', why: '₹ 180 × 500 is what the output costs.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'A monopolist’s price is below its average total cost at the output where MR = MC, but above its average variable cost. In the short run it will',
    hints: ['Fixed cost has to be paid either way.'],
    working: [['Reasoning', 'Price covers variable cost and a part of fixed cost, so the loss is smaller than if it closed.']],
    explanation: 'It makes a loss, but it keeps producing, because closing would leave the whole fixed cost unpaid.',
    options: ['shut down at once', 'earn a normal profit', 'keep producing at a loss', 'raise price until it makes a profit'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought any loss means closing.', why: 'Closing is for a price below average variable cost.', key: true },
      b: { mistake: 'Thought a monopolist cannot lose.', why: 'Price below average total cost is a loss.' },
      d: { mistake: 'Thought a monopolist can always raise its price into profit.', why: 'Demand limits it, and MR = MC is already its best output.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'A cinema charges students ₹ 120 and others ₹ 200 for the same seat in the same show. Which fact matters most for this pricing to hold?',
    hints: ['What would happen if students could pass tickets on?'],
    working: [['Reasoning', 'If students could resell their tickets, others would buy from them and the higher price would fail.']],
    explanation: 'The price difference holds only if buyers in the cheap market cannot resell to those in the dear market, which a check of student identity ensures.',
    options: ['Students cannot pass their tickets on to others', 'Students cost more to serve', 'Students and others have the same elasticity of demand', 'There are many cinemas with the same show'],
    answer: 'a',
    errors: {
      b: { mistake: 'Looked for a cost reason.', why: 'Price discrimination is for reasons not linked to cost, and it is the same seat.' },
      c: { mistake: 'Thought the same elasticity is needed.', why: 'Elasticity has to differ between the groups.', key: true },
      d: { mistake: 'Thought rivals help.', why: 'Rivals would reduce the power over price that it needs.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'A discriminating monopolist is in equilibrium when',
    hints: ['Two equalities are needed: between the markets, and with cost.'],
    working: [['Rule', 'MR is the same in each sub-market, and equals the MC of the whole output.']],
    explanation: 'Equal MRs mean no gain from moving a unit, and equality with MC gives the right total output.',
    options: ['the prices in the two markets are equal', 'the marginal revenues are equal and each equals the marginal cost of the whole output', 'marginal revenue in each market equals its price', 'average revenue in each market equals marginal cost'],
    answer: 'b',
    errors: {
      a: { mistake: 'Equated prices instead of marginal revenues.', why: 'The whole point is to charge different prices.', key: true },
      c: { mistake: 'Used the competitive firm’s result.', why: 'MR is below price in each sub-market.' },
      d: { mistake: 'Set price equal to marginal cost.', why: 'That would give up the monopoly profit.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'A monopolist sells at ₹ 80 in each of two markets. Price elasticity of demand is 2 in market X and 4 in market Y. Where is marginal revenue higher, and by how much?',
    conventions: ['Marginal revenue = price × (1 − 1 ÷ elasticity), with elasticity taken as a positive number.'],
    hints: ['MR = price × (1 − 1 ÷ elasticity).'],
    working: [
      ['Market X', '₹ 80 × (1 − ½) = ₹ 40'],
      ['Market Y', '₹ 80 × (1 − ¼) = ₹ 60'],
    ],
    explanation: 'Marginal revenue is ₹ 60 in Y and ₹ 40 in X, so it is ₹ 20 higher in the more elastic market.',
    options: ['In X, by ₹ 20', 'In Y, by ₹ 60', 'In X, by ₹ 40', 'In Y, by ₹ 20'],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought the less elastic market has the higher marginal revenue.', why: 'High elasticity means the price cut costs little, so MR is nearer to price.', key: true },
      b: { mistake: 'Gave the marginal revenue of Y as the difference.', why: 'The gap is ₹ 60 − ₹ 40.' },
      c: { mistake: 'Gave the marginal revenue of X, and in the wrong market.', why: 'MR in X is ₹ 40 and it is the lower of the two.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'Compared with a competitive firm, which is true of a monopolist in equilibrium?',
    hints: ['In which market is price equal to marginal cost?'],
    working: [['Compare', 'Both set MR = MC, but MR is below price only for the monopolist.']],
    explanation: 'Monopoly price is above marginal cost, whereas the competitive price equals it.',
    options: ['Its price equals marginal cost', 'Its price is above marginal cost', 'It follows a different profit rule', 'Its marginal revenue equals its price'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used the competitive result.', why: 'Only a price taker has price equal to marginal cost.', key: true },
      c: { mistake: 'Thought the rule differs.', why: 'Both firms set MR = MC.' },
      d: { mistake: 'Used the competitive firm’s revenue.', why: 'MR is below price under monopoly.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c4',
    difficulty: 'complex',
    text: 'A monopolist’s demand is P = 360 − 3Q, and its marginal cost is ₹ 60 at every output. What is its total revenue at the profit-maximising output?',
    conventions: ['P is the price in rupees and Q is the quantity in units.', 'The monopolist charges one price for all units sold.'],
    hints: ['Find the output from MR = MC, the price from demand, then multiply.'],
    working: [
      ['MR = MC', '360 − 6Q = 60, so Q = 50'],
      ['Price', '360 − 3 × 50 = ₹ 210'],
      ['Total revenue', '₹ 210 × 50 = ₹ 10,500'],
    ],
    explanation: 'Output is 50 units at ₹ 210 each, so total revenue is ₹ 10,500.',
    options: ['₹ 3,000', '₹ 6,000', '₹ 10,500', '₹ 7,500'],
    answer: 'c',
    errors: {
      a: { mistake: 'Used marginal cost as the price.', why: '₹ 60 × 50 = ₹ 3,000 reads the price at the point where MR meets MC.', key: true },
      b: { mistake: 'Set price equal to marginal cost, and multiplied.', why: '₹ 60 × 100 = ₹ 6,000 is the competitive result.' },
      d: { mistake: 'Gave the monopoly profit.', why: '(₹ 210 − ₹ 60) × 50 = ₹ 7,500 is profit, after cost.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c5',
    difficulty: 'complex',
    text: 'Why can a monopolist keep its supernormal profit in the long run, when a competitive firm cannot?',
    hints: ['What removes such a profit under competition?'],
    working: [['Reasoning', 'Under competition, new firms enter and bring the price down. Under monopoly, entry is barred.']],
    explanation: 'Barriers to entry stop new firms from coming in, so nothing competes the profit away.',
    options: ['Its costs are always lower', 'It always produces at the lowest long-run average cost', 'Other firms are kept from entering the market', 'It has no fixed costs in the long run'],
    answer: 'c',
    errors: {
      a: { mistake: 'Put the profit down to low cost.', why: 'Cost conditions are generally alike; it is the blocked entry that matters.' },
      b: { mistake: 'Thought a monopolist must reach the lowest long-run cost.', why: 'It need not, as nothing forces it there.', key: true },
      d: { mistake: 'Applied a fact true of every firm.', why: 'All costs are variable for any firm in the long run, so this cannot explain the difference.' },
    },
  }),
  hw({
    n: 13,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'A water board charges ₹ 8 a kilolitre up to a set limit and ₹ 15 for each kilolitre above it, for all homes alike. A hotel on the same pipe pays ₹ 25 a kilolitre. Which degrees are at work?',
    hints: ['Sort the two price differences one at a time: by quantity, and by type of buyer.'],
    working: [['Sort', 'A rate that changes with quantity is the second degree. A separate rate for a type of buyer is the third degree.']],
    explanation: 'The two-part rate for homes depends on quantity, which is the second degree. Homes and hotels are separate sub-markets, which is the third degree.',
    options: ['First and second', 'Second and third', 'Second only', 'First and third'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the hotel’s rate for a price settled with one buyer.', why: 'The rate goes by type of buyer, not by the most one buyer will pay.' },
      c: { mistake: 'Missed the separate rate for the hotel.', why: 'Homes and hotels form sub-markets, which is the third degree.', key: true },
      d: { mistake: 'Took the rate above the limit for the first degree.', why: 'A rate that depends on the quantity bought is the second degree.' },
    },
  }),
  hw({
    n: 14,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'An industry has demand P = 300 − 2Q and marginal cost of ₹ 100 at every output. Under a monopoly, how much does the price exceed marginal cost, and how many units are not produced that competition would produce?',
    conventions: ['P is the price in rupees and Q is the quantity in units.', 'The monopolist charges one price for all units sold.', 'Competitive firms produce where price equals marginal cost.'],
    hints: ['Competition: P = MC. Monopoly: MR = MC.'],
    working: [
      ['Competition', '300 − 2Q = 100, so Q = 100 at ₹ 100'],
      ['Monopoly', '300 − 4Q = 100, so Q = 50 and P = ₹ 200'],
    ],
    explanation: 'The monopoly price of ₹ 200 is ₹ 100 above marginal cost, and output is 50 units below the competitive 100.',
    options: ['₹ 100 and 50 units', '₹ 200 and 50 units', '₹ 100 and 100 units', '₹ 50 and 25 units'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the monopoly price as the excess.', why: 'The excess is ₹ 200 − ₹ 100.', key: true },
      c: { mistake: 'Took the competitive output as the output lost.', why: 'The monopolist still sells 50 of those 100 units.' },
      d: { mistake: 'Halved both results again.', why: 'The monopoly output is half the competitive output, and the gaps are not halved again.' },
    },
  }),
  hw({
    n: 15,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'A competitive industry sells 200 units at ₹ 50. A monopolist of the same industry sells 100 units at ₹ 90, with the same constant marginal cost of ₹ 50. Which figures are the transfer from buyers to the seller, and the dead-weight loss?',
    conventions: ['Demand is a straight line.', 'Dead-weight loss is the value buyers place on the units no longer produced, less what those units would have cost: a triangle under the demand line and above marginal cost.'],
    hints: ['The transfer is on units still sold. The dead-weight loss is a triangle over units no longer sold.'],
    working: [
      ['Transfer', '(₹ 90 − ₹ 50) × 100 = ₹ 4,000'],
      ['Dead-weight loss', '½ × ₹ 40 × 100 = ₹ 2,000'],
    ],
    explanation: 'Buyers lose ₹ 4,000 to the seller on the 100 units still sold. The ₹ 2,000 of value on the units no longer sold goes to nobody.',
    options: ['Transfer ₹ 2,000; dead-weight loss ₹ 4,000', 'Transfer ₹ 4,000; dead-weight loss ₹ 4,000', 'Transfer ₹ 9,000; dead-weight loss ₹ 2,000', 'Transfer ₹ 4,000; dead-weight loss ₹ 2,000'],
    answer: 'd',
    errors: {
      a: { mistake: 'Swapped the two.', why: 'The rectangle on units sold is the transfer; the triangle is the loss.', key: true },
      b: { mistake: 'Left out the ½ in the triangle.', why: 'The value of the lost units falls from ₹ 90 to ₹ 50, so the average gap is ₹ 20.' },
      c: { mistake: 'Took the monopolist’s whole revenue as the transfer.', why: 'Only the rise in price over ₹ 50 moves from buyers to the seller.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one ferry, one island'),
  cardsLevel(T, 2, 'Cards: monopoly from sources to welfare'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E10.monopoly-term', 'E10.monopoly-feature', 'E10.degree-in-a-scene'],
    handwrittenIds: hwIds(1, 2, 3, 4),
  }),
  questionLevel(T, 4, 'practice', 'First figures', 10, 0.7, {
    templateIds: ['E10.mr-from-schedule', 'E10.mr-from-demand-line', 'E10.equilibrium-from-mr-and-mc', 'E10.profit-from-averages'],
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Equilibrium at work', 10, 0.7, {
    templateIds: ['E10.source-in-a-scene', 'E10.natural-monopoly-cost', 'E10.revenue-peak-output', 'E10.monopoly-output-from-line', 'E10.monopoly-price-from-line', 'E10.largest-profit-from-schedule', 'E10.short-run-verdict', 'E10.tf-losses-and-long-run'],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Price discrimination', 10, 0.7, {
    templateIds: ['E10.discrimination-condition', 'E10.gain-from-moving-a-unit', 'E10.which-market-pays-more'],
    handwrittenIds: hwIds(7, 8, 9, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['complex'], handwrittenIds: hwIds(11, 12, 13, 14, 15) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq', 'tf'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(9, 11) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Monopoly', definition: 'A market with a single seller of a product that has no close substitute.' },
  { term: 'Barrier to entry', definition: 'Anything that keeps other firms from entering a market.' },
  { term: 'Price maker', definition: 'A firm that sets its own price, in place of taking the price from the market.' },
  { term: 'Market power', definition: 'The ability to charge a price above marginal cost and earn a positive profit.' },
  { term: 'Natural monopoly', definition: 'A market where one firm can supply the whole output at a lower unit cost than two or more firms.' },
  { term: 'Simple monopoly', definition: 'A monopolist that charges all its buyers one uniform price.' },
  { term: 'Discriminating monopoly', definition: 'A monopolist that charges different buyers different prices for the same product.' },
  { term: 'Price discrimination', definition: 'Selling a product at different prices to different buyers for reasons not linked to cost.' },
  { term: 'Sub-market', definition: 'A separate group of buyers that a seller can charge its own price.' },
  { term: 'Market arbitrage', definition: 'Buying in a low-priced market to resell in a high-priced one.' },
  { term: 'Aggregate marginal revenue', definition: 'The sub-market marginal revenue curves added sideways.' },
  { term: 'Consumer surplus', definition: 'What buyers would be willing to pay over and above what they do pay.' },
  { term: 'Dead-weight loss', definition: 'The value lost because units that buyers value above their cost are not produced.' },
  { term: 'X-inefficiency', definition: 'The loss of management efficiency in markets where competition is limited or absent.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U4',
    unitTitle: 'Price Determination in Different Markets',
    title: 'Monopoly',
    summary:
      'The features and sources of monopoly, the monopolist’s revenue curves, short-run and long-run equilibrium, losses and shut-down, price discrimination by degree and the equilibrium of a discriminating monopolist, and how monopoly compares with perfect competition, including the dead-weight loss.',
    order: 10,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
