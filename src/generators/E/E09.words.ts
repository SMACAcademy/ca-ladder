/**
 * E09 word templates: the features of perfect competition (c1), the price taker (c2), the two
 * equilibrium conditions (c3), reading a price against costs (c5), the supply curve (c6) and the
 * long run (c7). Wrong options are the confusions a learner really makes, usually the feature of
 * another market form or a condition taken for its neighbour.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  GOODS,
  LONG_RUN,
  PRICE_TAKER,
  amountsIn,
  answerText,
  columnOf,
  err,
  firm,
  mcqMeta,
  rupees,
  textMcq,
  withRetries,
  wordTemplate,
  type McqBody,
  type WordItem,
} from './E09.shared';

// ---------------------------------------------------------------- c1: features

const FEATURE_WRONG = [
  err('Each seller’s product differs a little from its rivals’ by brand or design', 'Took product differentiation for a feature of perfect competition.', 'Perfect competition has identical products; differences mark monopolistic competition.', true),
  err('A few large sellers watch one another’s prices', 'Described oligopoly.', 'Perfect competition has so many sellers that none affects the market.'),
  err('Legal barriers keep new firms out of the market', 'Took a barrier to entry for a feature of perfect competition.', 'Firms are free to enter and leave; barriers mark monopoly.'),
  err('One seller controls the whole supply of the good', 'Described monopoly.', 'Perfect competition has a large number of sellers.'),
];

export const featureTemplate = wordTemplate('feature-of-perfect-competition', 'c1', 'easy', [
  {
    stem: 'Which of these is a feature of a perfectly competitive market?',
    correct: 'A large number of buyers and sellers, none able to affect the price',
    wrong: FEATURE_WRONG,
    hints: ['Think of how much one seller matters to the whole market.'],
    working: 'Each seller’s share of total supply is too small to move the price.',
    explanation: 'With so many buyers and sellers, no one of them can influence the market price.',
  },
  {
    stem: 'A market has identical goods from every seller. Which further feature must it have to be perfectly competitive?',
    correct: 'Firms are free to enter the market and to leave it',
    wrong: FEATURE_WRONG,
    hints: ['Can a new firm come in when it sees a profit?'],
    working: 'Free entry and exit is one of the conditions, alongside many sellers and identical goods.',
    explanation: 'No legal or market barrier stops a firm entering when it sees a profit, or leaving when it cannot make one.',
  },
  {
    stem: 'What must be true of the products sold in a perfectly competitive market?',
    correct: 'They are identical, so buyers treat them as perfect substitutes',
    wrong: FEATURE_WRONG,
    hints: ['Would a buyer care which seller’s unit is bought?'],
    working: 'Identical goods mean no buyer prefers one seller to another.',
    explanation: 'Because the goods are perfect substitutes, all of them sell at one market price.',
  },
]);

const MARKET_WRONG = [
  err('Branded soaps and shampoos', 'Chose a market of differentiated brands.', 'Brands make products differ, which marks monopolistic competition.', true),
  err('Passenger aircraft manufacturing', 'Chose a market of a few large firms.', 'A handful of large producers is an oligopoly.'),
  err('Electricity supply by a single licensed company', 'Chose a market with one seller.', 'A single seller is a monopoly.'),
  err('Mobile telephone services', 'Chose a market of a few large firms.', 'A few large operators make an oligopoly.'),
];

export const closestMarketTemplate = wordTemplate('closest-real-market', 'c1', 'easy', [
  {
    stem: 'Perfect competition is hardly ever found in full. Which of these markets comes closest to it?',
    correct: 'Wheat sold by thousands of farmers',
    wrong: MARKET_WRONG,
    hints: ['Look for many sellers of the same thing.'],
    working: 'Farm goods have many sellers and little difference between one seller’s output and another’s.',
    explanation: 'Agricultural goods come close: many sellers, a nearly identical product.',
  },
  {
    stem: 'Which of these comes closest to the conditions of perfect competition?',
    correct: 'Gold of a given purity traded among many dealers',
    wrong: MARKET_WRONG,
    hints: ['Look for an identical good and a price known to all.'],
    working: 'Gold of a given purity is the same whoever sells it, and its price is widely known.',
    explanation: 'Precious metals come close to perfect competition: identical goods and well-known prices.',
  },
  {
    stem: 'Which of these markets comes closest to perfect competition?',
    correct: 'Shares of a listed company traded by many investors',
    wrong: MARKET_WRONG,
    hints: ['Look for a market where each unit is the same and no one trader matters.'],
    working: 'Each share of a company is the same as any other, and no one small trader moves the price.',
    explanation: 'Financial instruments come close to perfect competition: identical units and many traders.',
  },
]);

const IDENTICAL_GOODS = 'All firms sell an identical good';
const MANY_SELLERS = 'There are a large number of buyers and sellers';
const FREE_ENTRY = 'Firms are free to enter and leave the market';

const PURE_WRONG = [
  err(IDENTICAL_GOODS, 'Took a condition of pure competition for an extra condition.', 'Identical goods are already required for pure competition.', true),
  err(MANY_SELLERS, 'Took a condition of pure competition for an extra condition.', 'A large number of buyers and sellers is already required for pure competition.'),
  err(FREE_ENTRY, 'Took a condition of pure competition for an extra condition.', 'Free entry and exit is already required for pure competition.'),
];

export const pureOrPerfectTemplate = wordTemplate('pure-or-perfect-competition', 'c1', 'medium', [
  {
    stem: 'A market is purely competitive. Which further condition does it need to be perfectly competitive?',
    correct: 'Buyers and sellers have perfect knowledge of the market',
    wrong: PURE_WRONG,
    hints: ['Pure competition rests on three conditions. Which of these is not one of them?'],
    working: 'Pure competition needs many sellers, identical goods and free entry. Perfect knowledge goes beyond these.',
    explanation: 'Perfect competition adds conditions such as perfect knowledge of the market to those of pure competition.',
  },
  {
    stem: 'Which of these is required for perfect competition but not for pure competition?',
    correct: 'Very low costs of finding a trading partner and completing a deal',
    wrong: PURE_WRONG,
    hints: ['Pure competition rests on three conditions. Which of these is not one of them?'],
    working: 'Pure competition needs many sellers, identical goods and free entry. Very low transaction costs go beyond these.',
    explanation: 'Very low transaction costs are one of the extra conditions that turn pure competition into perfect competition.',
  },
  {
    stem: 'Which of these belongs to perfect competition but is not needed for pure competition?',
    correct: 'Factors of production can move freely between firms and industries',
    wrong: PURE_WRONG,
    hints: ['Pure competition rests on three conditions. Which of these is not one of them?'],
    working: 'Perfect mobility of factors goes beyond many sellers, identical goods and free entry.',
    explanation: 'Perfect mobility of factors of production is one of the extra conditions of perfect competition.',
  },
], [], 2);

// ---------------------------------------------------------------- c2: the price taker

const CURVE_WRONG = [
  err('Sloping downwards from left to right', 'Took the market demand curve for the firm’s.', 'The market’s demand curve slopes down, but one firm can sell any quantity at the market price.', true),
  err('Vertical at the firm’s current output', 'Read perfectly elastic as perfectly inelastic.', 'A vertical curve has zero elasticity; a price taker’s curve is infinitely elastic.'),
  err('Sloping upwards from left to right', 'Mixed the firm’s demand curve with its supply curve.', 'A supply curve slopes upwards; the demand facing the firm does not depend on its output.'),
  err('A rectangular hyperbola', 'Took the curve of unit elasticity.', 'That curve has elasticity of one; the firm’s curve is infinitely elastic.'),
];

export const firmDemandCurveTemplate = wordTemplate('firm-demand-curve', 'c2', 'easy', [
  {
    stem: 'One seller among thousands in a perfectly competitive market plots the demand for its own output against price. How does that curve look?',
    correct: 'A horizontal line at the market price',
    wrong: CURVE_WRONG,
    hints: ['How much can the firm sell at the market price?'],
    working: 'The firm can sell any quantity at the market price and nothing above it.',
    explanation: 'The firm’s demand curve is a horizontal line at the market price: perfectly elastic.',
  },
  {
    stem: 'Under perfect competition, which description fits the average revenue curve of a firm?',
    correct: 'A horizontal line that is also its marginal revenue curve',
    wrong: CURVE_WRONG,
    hints: ['Every unit sells at the same price.'],
    working: 'Every unit sells at the market price, so AR = MR = price at every output.',
    explanation: 'Since price stays the same at every output, AR and MR are one horizontal line.',
  },
  {
    stem: 'A firm’s demand curve is perfectly elastic because the firm is a price taker. How would that curve be described?',
    correct: 'A horizontal line: the firm sells all it wishes at one price',
    wrong: CURVE_WRONG,
    hints: ['Perfectly elastic means an unlimited response at one price.'],
    working: 'Perfectly elastic demand is drawn as a horizontal line.',
    explanation: 'Infinite elasticity at the market price gives a horizontal line.',
  },
], [], 2);

const TAKER_WRONG = [
  err('Its sales stay the same, because the market demand curve slopes downwards', 'Applied the market’s demand curve to one firm.', 'Buyers can get an identical good elsewhere, so the firm’s own sales are what change.', true),
  err('Its sales fall only a little, because loyal buyers stay', 'Assumed buyers prefer one seller.', 'The goods are identical, so buyers have no preference between sellers.'),
  err('Other firms raise their price to match it', 'Assumed firms watch and follow one another.', 'One small firm has no effect on the market, so others have no reason to react.'),
  err('The market price rises for all firms', 'Thought one firm can move the market price.', 'Each firm’s share of total supply is too small to change the price.'),
];

export const priceTakerReasonTemplate = wordTemplate('price-taker-reason', 'c2', 'medium', [
  {
    stem: 'Kaveri Farms is one of thousands of wheat sellers in a perfectly competitive market. It raises its price a little above the market price. What happens?',
    correct: 'It loses its buyers to other sellers of identical wheat',
    wrong: TAKER_WRONG,
    hints: ['Can buyers get the same wheat from someone else?'],
    working: 'Buyers know the market price and the wheat is identical, so they buy from others.',
    explanation: 'A price above the market price drives all buyers to rival sellers of an identical good.',
  },
  {
    stem: 'Deccan Growers sells maize in a perfectly competitive market and charges more than the going price for a day. What happens to its sales?',
    correct: 'They fall to nothing, because buyers switch to other sellers',
    wrong: TAKER_WRONG,
    hints: ['Are the goods identical, and do buyers know the prices?'],
    working: 'With identical goods and perfect knowledge, no buyer pays more than the going price.',
    explanation: 'The firm’s demand is perfectly elastic: any price above the market price loses all its sales.',
  },
  {
    stem: 'Ganga Produce is a small seller of raw jute in a perfectly competitive market. It charges more than the market price. What follows?',
    correct: 'Buyers go to other sellers, so it must return to the market price',
    wrong: TAKER_WRONG,
    hints: ['Who decides the market price: one firm or the whole market?'],
    working: 'The market price is set by total demand and total supply, and the firm must accept it.',
    explanation: 'A firm in this market is a price taker, so it cannot hold a price above the market price.',
  },
], [], 2);

// ---------------------------------------------------------------- c3: the equilibrium conditions

const CONDITION_WRONG = [
  err('MR = MC, with MC cutting MR from above', 'Reversed the second condition.', 'If MC cuts MR from above, MC is falling and the firm gains by producing more.', true),
  err('AR = ATC, with ATC at its lowest', 'Gave the condition for normal profit at the lowest cost.', 'That describes the long-run position, not the rule for choosing output.'),
  err('MR above MC by the largest possible amount', 'Maximised the gap on the last unit, not total profit.', 'While MR exceeds MC, more output still adds to profit.'),
  err('The lowest point of the MC curve', 'Chose the lowest marginal cost.', 'Further output still adds more to revenue than to cost.'),
];

export const equilibriumConditionsTemplate = wordTemplate('equilibrium-conditions', 'c3', 'easy', [
  {
    stem: 'Which pair of conditions puts a firm in equilibrium?',
    correct: 'MR = MC, with MC cutting MR from below',
    wrong: CONDITION_WRONG,
    hints: ['There are two conditions: one about equality, one about the slope of MC.'],
    working: 'Profit is highest where MR = MC, provided MC is rising there.',
    explanation: 'The firm stops where MR = MC, and MC must cut MR from below.',
  },
  {
    stem: 'A perfectly competitive firm wants the highest profit. At which point should it set its output?',
    correct: 'Price = MC, with MC rising',
    wrong: CONDITION_WRONG,
    hints: ['For this firm MR is the same as the price.'],
    working: 'Since MR = price for a price taker, MR = MC becomes price = MC on the rising stretch of MC.',
    explanation: 'A price taker’s rule simplifies to price = MC, with MC rising.',
  },
  {
    stem: 'The MC curve of a firm crosses its horizontal MR line twice. At which crossing is the firm in equilibrium?',
    correct: 'The one where MC is rising, cutting MR from below',
    wrong: [
      err('The one where MC is falling, cutting MR from above', 'Stopped at the first crossing.', 'MC is falling there, so more output still adds to profit.', true),
      err('Either one: both give the same profit', 'Thought MR = MC is enough by itself.', 'Each unit between the crossings earns more than it costs, so the second crossing gives more profit.'),
      err('Neither: two crossings mean the firm has no equilibrium', 'Thought a firm needs a single crossing.', 'The second condition picks out one of the two crossings.'),
    ],
    hints: ['At the first crossing, does one more unit add to profit or cut it?'],
    working: 'At the first crossing MC is falling, so more output still adds to profit. The second is the equilibrium.',
    explanation: 'Only the crossing where MC cuts MR from below gives maximum profit.',
  },
]);

// ---------------------------------------------------------------- c5: a price against the costs

const SHUT = 'Shut down: the price does not cover variable cost';
const OPEN_LOSS = 'Keep producing at a loss: the price covers variable cost and part of fixed cost';
const NORMAL = 'Keep producing and earn normal profit: the price just covers total cost';
const SUPER = 'Keep producing and earn supernormal profit: the price is above total cost';

function verdict(price: number, avc: number, atc: number): string {
  if (price < avc) return SHUT;
  if (price < atc) return OPEN_LOSS;
  return price === atc ? NORMAL : SUPER;
}

export const priceAgainstCostsTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-against-costs', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const avc = rng.step(200, 800, 10);
    const atc = avc + rng.pick([60, 80, 100, 120]);
    const d = rng.pick([10, 20, 30, 40]);
    const price = rng.pick([avc - d, avc + d, atc, atc + d]);
    const correct = verdict(price, avc, atc);
    const facts = `The price of ${rupees(price)} compares with a lowest AVC of ${rupees(avc)} and a lowest ATC of ${rupees(atc)}.`;
    const pool = [
      err(SHUT, 'Closed the firm although the price covers average variable cost.', facts, correct === OPEN_LOSS ? true : undefined),
      err(OPEN_LOSS, 'Compared the price with the wrong cost.', facts, correct === SHUT ? true : undefined),
      err(NORMAL, 'Took the price to equal average total cost.', facts, correct === SUPER ? true : undefined),
      err(SUPER, 'Took the price to be above average total cost.', facts, correct === NORMAL ? true : undefined),
    ];
    return textMcq(rng, {
      prompt: rich(`The market price and the lowest costs of ${firm(rng)}, a seller of ${good.name}, are shown below. What should the firm do in the short run, and with what result?`, [
        table(['Item', `Per ${good.unit}`], [['Market price', rupees(price)], ['Lowest average variable cost (AVC)', rupees(avc)], ['Lowest average total cost (ATC)', rupees(atc)]]),
      ]),
      conventions: [PRICE_TAKER, 'Average total cost includes normal profit.'],
      hints: ['First compare the price with the lowest AVC.', 'Then compare it with the lowest ATC.'],
      working: [{ title: 'Compare', text: facts }],
      explanation: `${facts} So: ${correct.charAt(0).toLowerCase()}${correct.slice(1)}.`,
      correct,
      errors: pool.filter((e) => e.value !== correct),
    });
  }),
  verify(q) {
    const [price, avc, atc] = columnOf(q, 1);
    if (price === undefined || avc === undefined || atc === undefined) return false;
    return answerText(q) === verdict(price, avc, atc);
  },
};

// ---------------------------------------------------------------- c6: which curve is supply

const SUPPLY_WRONG = [
  err('The whole of its marginal cost curve', 'Forgot the shut-down point.', 'Below the lowest average variable cost the firm supplies nothing.', true),
  err('Its marginal cost curve above the lowest average total cost', 'Took the lowest ATC as the shut-down point.', 'Between the lowest AVC and the lowest ATC the firm makes a loss but keeps producing.'),
  err('Its average variable cost curve above its lowest point', 'Read output from AVC.', 'The firm’s output at each price comes from price = MC, not from AVC.'),
  err('Its average total cost curve above its lowest point', 'Read output from ATC.', 'The firm’s output at each price comes from price = MC, not from ATC.'),
];

export const supplyCurveTemplate = wordTemplate('which-part-is-supply', 'c6', 'medium', [
  {
    stem: 'Which curve is the short-run supply curve of a perfectly competitive firm?',
    correct: 'Its marginal cost curve above the lowest average variable cost',
    wrong: SUPPLY_WRONG,
    hints: ['At each price the firm sets price = MC, unless it shuts down.'],
    working: 'Price = MC gives output at each price; below the lowest AVC, output is zero.',
    explanation: 'The firm’s short-run supply curve is the part of its MC curve above the lowest AVC.',
  },
  {
    stem: 'For prices at which a perfectly competitive firm produces, the quantity it supplies is read from which curve?',
    correct: 'The part of its marginal cost curve above the lowest average variable cost',
    wrong: SUPPLY_WRONG,
    hints: ['Which cost does the firm equate with the price?'],
    working: 'The firm equates price with MC, so the MC curve shows the quantity at each price, above the lowest AVC.',
    explanation: 'Each price picks out the output where price = MC, as long as AVC is covered.',
  },
  {
    stem: 'A perfectly competitive firm is asked how much it will sell at each price. Which part of its cost curves gives the answer?',
    correct: 'Marginal cost, from the lowest average variable cost upwards',
    wrong: SUPPLY_WRONG,
    hints: ['Below some price the firm sells nothing. Which price?'],
    working: 'The firm supplies where price = MC, starting from the lowest AVC.',
    explanation: 'The MC curve from the lowest AVC upwards shows the quantity supplied at each price.',
  },
]);

// ---------------------------------------------------------------- c7: the long run

const LONG_WRONG = [
  err('Firms earn supernormal profit, protected by their size', 'Thought supernormal profit can last.', 'Free entry brings new firms until only normal profit is left.', true),
  err('Plants run below capacity, so resources stand idle', 'Described a market with product differences.', 'Under perfect competition firms produce at the lowest LAC, so plants run at full capacity.'),
  err('Price stays above marginal cost', 'Described a firm with power over its price.', 'In the long run price equals marginal cost.'),
  err('Firms produce where LAC is rising, at the largest possible output', 'Placed the firm past the lowest point of LAC.', 'A firm there could not cover its cost at a price equal to the lowest LAC.'),
];

const LONG_ITEMS: WordItem[] = [
  {
    stem: 'Which of these is true of a perfectly competitive firm in long-run equilibrium?',
    correct: 'It produces at the lowest point of its long-run average cost curve',
    wrong: LONG_WRONG,
    hints: ['Free entry leaves firms with only normal profit.'],
    working: 'Entry and exit bring price to the lowest LAC, so P = LMC = LAC.',
    explanation: 'In the long run each firm works at the lowest point of LAC, as an optimum firm.',
  },
  {
    stem: 'Under perfect competition, which outcome follows in long-run equilibrium?',
    correct: 'Firms earn only normal profit',
    wrong: LONG_WRONG,
    hints: ['What happens to supernormal profit when firms are free to enter?'],
    working: 'New firms enter until price equals the lowest LAC, so AR = AC.',
    explanation: 'Supernormal profit is competed away and losses are removed by exit, so only normal profit remains.',
  },
  {
    stem: 'Which equality holds for a perfectly competitive firm in the long run?',
    correct: 'SMC = LMC = SAC = LAC = P = MR',
    wrong: [
      err('SMC = LMC = P = MR, with P above LAC', 'Left supernormal profit in place.', 'Price above LAC draws in new firms until the two are equal.', true),
      err('SAC = LAC = P, with P above LMC', 'Left the firm short of its best output.', 'With P above LMC the firm gains by producing more.'),
      err('LMC = P, with P below LAC', 'Left the firm making a loss.', 'Firms making a loss leave until the price rises to LAC.'),
    ],
    hints: ['At the lowest point of LAC, short-run and long-run costs meet the price.'],
    working: 'At the lowest LAC the plant in use has its lowest SAC there too, and both MC curves pass through that point.',
    explanation: 'All these measures are equal at the lowest point of LAC.',
  },
  {
    stem: 'What do consumers get from a perfectly competitive market in the long run?',
    correct: 'The lowest possible price, which just covers marginal cost',
    wrong: LONG_WRONG,
    hints: ['Compare the price with cost at the lowest LAC.'],
    working: 'Price settles at the lowest LAC, where it also equals marginal cost.',
    explanation: 'Consumers pay the lowest possible price, P = MC, one of the marks of optimal allocation.',
  },
];

export const longRunConditionTemplate = wordTemplate('long-run-condition', 'c7', 'easy', LONG_ITEMS);

export const entryExitTemplate: Template<McqQuestion> = {
  ...mcqMeta('entry-exit-adjustment', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(GOODS);
    const low = rng.step(300, 900, 10);
    const d = rng.pick([20, 30, 40, 50, 60]);
    const profit = rng.bool();
    const price = profit ? low + d : low - d;
    const enter = `New firms enter, market supply rises and the price falls to ${rupees(low)}`;
    const leave = `Firms leave, market supply falls and the price rises to ${rupees(low)}`;
    const stay = `The price stays at ${rupees(price)}, since each firm is a price taker`;
    const wrongWay = profit
      ? `New firms enter, market supply rises and the price rises to ${rupees(price + d)}`
      : `Firms leave, market supply falls and the price falls to ${rupees(price - d)}`;
    return textMcq(rng, {
      prompt: rich(`The market price of ${good.name} is ${rupees(price)} per ${good.unit}, and the lowest long-run average cost of every firm is ${rupees(low)} per ${good.unit}. What will happen in the long run?`),
      conventions: ['The market is perfectly competitive.', LONG_RUN],
      hints: ['Are firms earning more or less than normal profit now?', 'Entry raises market supply; exit reduces it.'],
      working: [
        { title: 'Now', text: profit ? `${rupees(price)} is above ${rupees(low)}: supernormal profit.` : `${rupees(price)} is below ${rupees(low)}: losses.` },
        { title: 'Adjustment', text: profit ? 'New firms enter until the price equals the lowest LAC.' : 'Firms leave until the price equals the lowest LAC.' },
      ],
      explanation: profit
        ? `Supernormal profit draws in new firms. Market supply rises until the price falls to ${rupees(low)} and only normal profit remains.`
        : `Losses drive firms out. Market supply falls until the price rises to ${rupees(low)} and those remaining earn normal profit.`,
      correct: profit ? enter : leave,
      errors: [
        err(profit ? leave : enter, profit ? 'Thought firms leave when they earn supernormal profit.' : 'Thought firms enter when firms are making losses.', 'Firms enter when they expect a profit and leave when they expect a loss.', true),
        err(stay, 'Took the price to be fixed because firms are price takers.', 'One firm cannot change the price, but entry or exit of many firms shifts market supply.'),
        err(wrongWay, 'Got the direction of the price change wrong.', 'More supply lowers the price; less supply raises it.'),
      ],
    });
  }),
  verify(q) {
    const [price, low] = amountsIn(q.prompt.text);
    if (price === undefined || low === undefined || price === low) return false;
    const text = answerText(q);
    return (price > low ? text.startsWith('New firms enter') : text.startsWith('Firms leave')) && text.endsWith(`to ${rupees(low)}`);
  },
};
