/**
 * E10 monopoly in words: what marks a monopoly (c1), how monopolies arise (c2), losses and the long
 * run (c5), the conditions and degrees of price discrimination (c6) and the economic effects of
 * monopoly (c8). Every statement here is drawn so that none needs a claim about whether the
 * monopolist's demand is elastic or inelastic at its chosen output.
 */
import {
  categoryTemplate,
  firm,
  pickTemplate,
  statementTemplate,
  termTemplate,
  tfStatementTemplate,
  type Category,
  type Sided,
  type Statement,
  type Term,
} from './E10.shared';

// ---------------------------------------------------------------- c1 easy: terms

export const MONOPOLY_TERMS: Term[] = [
  { term: 'Simple monopoly', definition: 'A single seller that charges one uniform price to all its buyers.', confused: 'Discriminating monopoly' },
  { term: 'Discriminating monopoly', definition: 'A single seller that charges different prices to different buyers of the same good or service.', confused: 'Simple monopoly' },
  { term: 'Natural monopoly', definition: 'A market where economies of scale are so large that one firm can supply the whole output at a lower unit cost than two or more firms could.', confused: 'Barrier to entry' },
  { term: 'Barrier to entry', definition: 'Anything, whether economic, institutional, legal or artificial, that keeps other firms from coming into a market.', confused: 'Market power' },
  { term: 'Market power', definition: 'The ability of a firm to charge a price above marginal cost and earn a positive profit.', confused: 'Barrier to entry' },
];

export const monopolyTermTemplate = termTemplate({
  name: 'monopoly-term',
  conceptId: 'c1',
  difficulty: 'easy',
  terms: MONOPOLY_TERMS,
  noun: 'term',
  hint: 'Ask how many sellers there are, how they price, and what keeps rivals out.',
});

// ---------------------------------------------------------------- c1 easy: feature or not

export const FEATURE = 'A feature of monopoly';
export const NOT_FEATURE = 'Not a feature of monopoly';

export const FEATURE_ITEMS: Sided[] = [
  { text: 'One firm makes up the whole industry', side: FEATURE, why: 'With a single seller, there is no difference between firm and industry.', mistake: 'Thought a monopolist is one firm among several in an industry.', trap: true },
  { text: 'Strong barriers keep other firms out', side: FEATURE, why: 'Barriers to entry are what keep the single seller alone in the market.', mistake: 'Thought entry stays open under monopoly.' },
  { text: 'The product has no close substitute', side: FEATURE, why: 'Cross elasticity with any other product is zero or very small, so buyers have nowhere near to turn.', mistake: 'Thought a single seller can have close substitutes.' },
  { text: 'The firm can set the price it charges', side: FEATURE, why: 'A monopolist is a price maker, because it controls the whole supply.', mistake: 'Took a monopolist for a price taker.', trap: true },
  { text: 'The firm’s demand curve is the market demand curve', side: FEATURE, why: 'As the only producer, the firm faces all of the market demand.', mistake: 'Thought a monopolist has a demand curve of its own, apart from the market’s.' },
  { text: 'A large number of sellers offer an identical product', side: NOT_FEATURE, why: 'That describes perfect competition; a monopoly has a single seller.', mistake: 'Took a mark of perfect competition for a mark of monopoly.', trap: true },
  { text: 'Firms are free to enter and leave the market', side: NOT_FEATURE, why: 'Free entry belongs to competitive markets; monopoly has strong barriers.', mistake: 'Forgot that monopoly rests on barriers to entry.' },
  { text: 'The firm must accept the price set by the market', side: NOT_FEATURE, why: 'That is a price taker; a monopolist decides on its price.', mistake: 'Took a monopolist for a price taker.', trap: true },
  { text: 'The firm’s demand curve is a horizontal line', side: NOT_FEATURE, why: 'A monopolist’s demand curve slopes downward: to sell more it must lower its price.', mistake: 'Used the demand curve of a competitive firm.' },
  { text: 'Marginal revenue equals price at every output', side: NOT_FEATURE, why: 'A monopolist’s marginal revenue is below its price, since selling more lowers the price of all units.', mistake: 'Carried over the competitive firm’s revenue rule.' },
];

export const monopolyFeatureTemplate = pickTemplate({
  name: 'monopoly-feature',
  conceptId: 'c1',
  difficulty: 'easy',
  asks: { [FEATURE]: 'Which of these is a feature of monopoly?', [NOT_FEATURE]: 'Which of these is not a feature of monopoly?' },
  leads: [(rng) => `${firm(rng)} is the only supplier in its region.`, () => 'An economics class is listing the marks of a monopoly market.', () => 'A market has one seller and no near alternative for buyers.'],
  items: FEATURE_ITEMS,
  hints: ['Think of one seller, no close substitute, barriers to entry and power over price.'],
});

// ---------------------------------------------------------------- c2 medium: how the monopoly arose

export const SOURCES: Category[] = [
  {
    name: 'Patent or copyright',
    meaning: 'the government protects an invention or a work for a period, so that others may not copy it.',
    confused: 'Control of a scarce resource',
    alsoFits: ['Exclusive right granted by the government'],
    scenes: [
      'A drug maker invents a new heart medicine, and the law bars every other firm from making it for a period of years.',
      'A small engineering firm registers its design for a new water filter, and no rival may legally make the same filter.',
    ],
  },
  {
    name: 'Exclusive right granted by the government',
    meaning: 'the government itself allows only one supplier to produce and sell a good or service.',
    confused: 'Patent or copyright',
    alsoFits: ['Natural monopoly'],
    scenes: [
      'A state government lets only one company run the buses in a hill district, and no other operator may apply.',
      'A city licenses a single firm to collect its waste, and bars all others from the work.',
    ],
  },
  {
    name: 'Control of a scarce resource',
    meaning: 'one firm holds an input that the others need and cannot get.',
    confused: 'Very high start-up cost',
    scenes: [
      'One company owns the only mine of a rare clay in the country, and every potential rival needs that clay.',
      'A firm has bought up all the land around the only spring that gives this mineral water.',
    ],
  },
  {
    name: 'Natural monopoly',
    meaning: 'economies of scale are so large that one firm can serve the whole market at a lower unit cost than two or more firms could.',
    confused: 'Control of a scarce resource',
    alsoFits: ['Very high start-up cost'],
    scenes: [
      'Laying a second set of water pipes along every street of a town would be a waste, as one network can serve every house more cheaply.',
      'One set of power lines can carry electricity to all the homes in a district at a lower unit cost than two rival sets could.',
    ],
  },
  {
    name: 'Very high start-up cost',
    meaning: 'the money and the costly know-how needed even to start in a modest way discourage new firms.',
    confused: 'Control of a scarce resource',
    alsoFits: ['Natural monopoly'],
    scenes: ['A new maker of aircraft engines would need thousands of crores and rare technical knowledge before selling a single unit, so nobody tries.'],
  },
  {
    name: 'Long-standing goodwill',
    meaning: 'buyers have trusted one firm for so long that newcomers cannot win them over.',
    confused: 'Very high start-up cost',
    scenes: ['A family brand of hair oil has had the trust of buyers for eighty years, and each new brand fails to win them over.'],
  },
  {
    name: 'Business combination or cartel',
    meaning: 'former rivals join together and cooperate on price or market share.',
    confused: 'Predatory pricing',
    scenes: [
      'The only three cement makers in a region secretly agree to act as one on price and to share the market.',
      'Rival sugar mills in a district merge into one company so that they no longer compete.',
    ],
  },
  {
    name: 'Predatory pricing',
    meaning: 'a firm uses anti-competitive tactics, such as a very low price for a time, to drive out existing or potential rivals.',
    confused: 'Business combination or cartel',
    scenes: [
      'A large bus operator cuts its fare below cost on one route until the small rival goes out of business, then raises it again.',
      'As soon as a new dairy opens, the old one sells milk at a loss until the newcomer gives up.',
    ],
  },
];

export const sourceSceneTemplate = categoryTemplate({
  name: 'source-in-a-scene',
  version: 2,
  conceptId: 'c2',
  difficulty: 'medium',
  categories: SOURCES,
  ask: 'What gives rise to the monopoly here?',
  hint: 'Ask what exactly stops a new firm: the law, an input, cost, an agreement, or a tactic.',
});

// ---------------------------------------------------------------- c5 medium: true or false

export const TF_LOSSES: Statement[] = [
  { text: 'A monopolist can make a loss in the short run.', truth: true, reason: 'If demand is low and average total cost is above average revenue at the best output, the monopolist makes a loss.', mistake: 'Thought a monopolist always makes a profit.', why: 'Profit depends on demand and cost conditions, and a single seller can still face weak demand.' },
  { text: 'A monopolist that covers its average variable cost and part of its fixed cost stays in business in the short run.', truth: true, reason: 'Fixed costs are already incurred, so whatever price earns above average variable cost helps to pay them.', mistake: 'Thought any loss means closing at once.', why: 'Closing would leave the whole of the fixed cost unpaid.' },
  { text: 'A monopolist will not continue if it makes losses in the long run.', truth: true, reason: 'In the long run all costs have to be covered, or the monopolist leaves the market.', mistake: 'Thought a monopolist can bear losses for ever.', why: 'Being alone in the market does not pay the bills; a long-run loss ends the business.' },
  { text: 'In the long run a monopolist can go on earning supernormal profit.', truth: true, reason: 'Entry of outside firms is blocked, so nothing competes the profit away.', mistake: 'Applied the long run of a competitive market.', why: 'New firms remove profit only where they can enter.' },
  { text: 'In the long run a monopolist need not produce at the minimum of its long-run average cost.', truth: true, reason: 'With no competition to force it, the monopolist stops at the output where profit is greatest, wherever that lies on the long-run average cost curve.', mistake: 'Thought every firm ends up at the lowest long-run cost.', why: 'That result comes from competition, which is absent here.' },
  { text: 'A monopolist always earns a supernormal profit, whatever its demand and costs.', truth: false, reason: 'There is no such certainty: if average total cost is above average revenue, the monopolist makes a loss.', mistake: 'Believed that a monopoly is sure to make a profit.', why: 'Being the only seller does not ensure enough demand.' },
  { text: 'A monopolist should shut down in the short run as soon as it makes any loss.', truth: false, reason: 'It shuts down only if it cannot cover even its average variable cost.', mistake: 'Used total cost as the shut-down test.', why: 'The short-run test compares price with average variable cost.' },
  { text: 'In the long run, new firms enter and bring a monopolist’s profit down to normal.', truth: false, reason: 'Entry is blocked under monopoly, so supernormal profit can last in the long run.', mistake: 'Applied free entry to a monopoly.', why: 'Barriers to entry are the very thing that makes it a monopoly.' },
  { text: 'A monopolist that cannot meet even its average variable cost keeps producing in the short run.', truth: false, reason: 'If it cannot meet average variable cost, it shuts down, since production then adds to its loss.', mistake: 'Thought a monopolist must go on supplying.', why: 'Each unit would then lose money over and above the fixed cost.' },
];

export const tfLossesTemplate = tfStatementTemplate({
  name: 'tf-losses-and-long-run',
  conceptId: 'c5',
  difficulty: 'medium',
  leads: [() => 'A student writes this in a revision note.', (rng) => `The owners of ${firm(rng)} are discussing this statement.`],
  statements: TF_LOSSES,
  hints: ['Being the only seller does not settle demand or cost. Barriers to entry matter in the long run.'],
});

// ---------------------------------------------------------------- c6 easy: which degree?

export const FIRST = 'First degree';
export const SECOND = 'Second degree';
export const THIRD = 'Third degree';
export const NOT_DISCRIMINATION = 'Not price discrimination';

export const DEGREES: Category[] = [
  {
    name: FIRST,
    meaning: 'each buyer is charged the most that buyer is willing and able to pay, so the seller takes all of the consumer surplus.',
    confused: THIRD,
    scenes: [
      'A consultant settles a separate fee with each client, after sizing up how much that client will pay.',
      'Each buyer of a rare painting is made to bid, and the seller takes the highest sum that buyer will offer.',
      'A surgeon in a small town asks each patient for a different fee for the same operation, according to what that patient can pay.',
    ],
  },
  {
    name: SECOND,
    meaning: 'the price depends on the quantity bought, and the seller takes only a part of the consumer surplus.',
    confused: THIRD,
    scenes: [
      'A soap maker prices its family pack lower per kg than its small pack.',
      'A water board charges a higher rate per kilolitre once a household’s use goes past a set limit.',
      'A biscuit maker gives a lower price per kg on its large tin than on its small packet.',
    ],
  },
  {
    name: THIRD,
    meaning: 'buyers are divided into separate sub-markets by location or type, and each sub-market pays its own price.',
    confused: SECOND,
    scenes: [
      'An electricity board has one tariff for homes and a higher one for factories.',
      'A hill railway gives senior citizens a lower fare than other passengers on the same train.',
      'An exporter sells abroad at a much lower price than it charges at home.',
    ],
  },
  {
    name: NOT_DISCRIMINATION,
    meaning: 'the price differs only because the cost of supply differs, or all buyers pay the same price.',
    confused: THIRD,
    scenes: [
      'A courier firm charges more for a parcel sent 2,000 km than for one sent 20 km, because the longer trip costs more to carry.',
      'A monopoly gas supplier charges every household the same price per unit.',
    ],
  },
];

export const degreeSceneTemplate = categoryTemplate({
  name: 'degree-in-a-scene',
  version: 2,
  conceptId: 'c6',
  difficulty: 'easy',
  categories: DEGREES,
  ask: 'Which of these describes the pricing?',
  hint: 'Does the price depend on the person, on the quantity bought, on the group the buyer belongs to, or only on the cost of supply?',
});

// ---------------------------------------------------------------- c6 medium: conditions

export const HELPS = 'Needed';
export const STOPS = 'Stops it';

export const CONDITION_ITEMS: Sided[] = [
  { text: 'The seller has some control over the supply and price of its product', side: HELPS, why: 'Without price-setting power, a seller cannot charge different prices at all.', mistake: 'Took a needed condition for an obstacle.' },
  { text: 'The seller can divide its market into two or more sub-markets', side: HELPS, why: 'Different prices need separate groups of buyers.', mistake: 'Took a needed condition for an obstacle.' },
  { text: 'Price elasticity of demand differs between the sub-markets', side: HELPS, why: 'If elasticities were the same, marginal revenues would be equal at one price, and nothing would be gained by moving output.', mistake: 'Took a needed condition for an obstacle.', trap: true },
  { text: 'Buyers in the low-priced market cannot resell to those in the high-priced market', side: HELPS, why: 'Resale would bring the two prices together.', mistake: 'Took a needed condition for an obstacle.', trap: true },
  { text: 'Buyers of the low-priced market freely resell to those of the high-priced market', side: STOPS, why: 'Such resale is market arbitrage, and it would wipe out the price difference.', mistake: 'Did not see that arbitrage defeats the price difference.', trap: true },
  { text: 'Price elasticity of demand is the same in every sub-market', side: STOPS, why: 'Marginal revenues are then equal at one price, so there is no gain from charging different prices.', mistake: 'Thought only the existence of sub-markets matters.', trap: true },
  { text: 'The seller is a price taker in a perfectly competitive market', side: STOPS, why: 'A price taker has no influence over the price, so it cannot discriminate.', mistake: 'Forgot that some monopoly power is needed.' },
  { text: 'All buyers deal with the seller in one undivided market', side: STOPS, why: 'The seller then has no separate groups to charge separately.', mistake: 'Forgot that the market has to be divided.' },
];

export const conditionTemplate = pickTemplate({
  name: 'discrimination-condition',
  version: 2,
  conceptId: 'c6',
  difficulty: 'medium',
  asks: { [HELPS]: 'Which of these is a condition for it to work?', [STOPS]: 'Which of these would stop it from working?' },
  leads: [(rng) => `${firm(rng)} wants to charge different prices to different buyers of the same service.`, () => 'A sole supplier is thinking of price discrimination.'],
  items: CONDITION_ITEMS,
  hints: ['Four things are needed: power over price, separate sub-markets, different elasticities and no resale.'],
});

// ---------------------------------------------------------------- c8 complex: statements

export const EFFECT_STATEMENTS: Statement[] = [
  { text: 'A monopoly price is above marginal cost.', truth: true, reason: 'The monopolist equates marginal cost with marginal revenue, which is below price.', mistake: 'Thought monopoly price equals marginal cost.', why: 'That is the competitive result.' },
  { text: 'Compared with competitive firms, a monopolist usually charges a higher price and produces less.', truth: true, reason: 'It holds output down, since selling more would lower the price of all its units.', mistake: 'Thought a large seller must sell more.', why: 'The monopolist’s output is restricted to keep its price up.' },
  { text: 'Monopoly transfers income from consumers to the monopolist.', truth: true, reason: 'Consumers pay more than under competition, so a part of their surplus becomes the monopolist’s profit.', mistake: 'Thought the higher price has no effect on the division of income.', why: 'The higher price moves income to the seller.' },
  { text: 'Where competition is limited or absent, a firm is likely to suffer from X-inefficiency.', truth: true, reason: 'X-inefficiency is the loss of management efficiency in markets with little or no competition.', mistake: 'Thought a monopoly must be well run.', why: 'Without rivals, there is less pressure to keep costs down.' },
  { text: 'Price discrimination can keep an essential service running that would otherwise not pay.', truth: true, reason: 'The extra revenue can let a firm stay in business that would otherwise make a loss, as with railways.', mistake: 'Thought price discrimination has no good side.', why: 'It can also help poorer buyers and spread demand to off-peak times.' },
  { text: 'A monopolist can fix both its price and the quantity it will sell, whatever the demand.', truth: false, reason: 'Demand limits it: having set the price, it sells only what buyers will take at that price, and to sell more it must lower the price.', mistake: 'Thought a price maker is free of the demand curve.', why: 'Output and price are tied together by the demand curve.' },
  { text: 'A monopolist has a strong incentive to introduce every efficient innovation.', truth: false, reason: 'Very often a monopolist lacks the incentive, since no rival is pressing it to improve quality or cut cost.', mistake: 'Thought profit alone drives innovation.', why: 'The pressure of competition is missing.' },
  { text: 'Monopoly improves consumer sovereignty, as buyers deal with just one trusted seller.', truth: false, reason: 'Monopoly restricts consumer sovereignty and the chance to choose what buyers want.', mistake: 'Took the lack of choice for an advantage.', why: 'With no substitute, buyers cannot turn elsewhere.' },
  { text: 'Price discrimination leaves consumer surplus unchanged.', truth: false, reason: 'Price discrimination reduces consumer surplus, as buyers pay more for what they buy.', mistake: 'Thought only the seller is affected.', why: 'The seller’s gain comes in part from buyers’ surplus.' },
  { text: 'Monopoly brings no loss of allocative or productive efficiency.', truth: false, reason: 'Monopoly reduces aggregate welfare through loss of both productive and allocative efficiency.', mistake: 'Thought a monopoly’s profit is a pure gain to society.', why: 'Units that buyers value above their cost go unproduced.' },
];

export const effectStatementsTemplate = statementTemplate({
  name: 'effects-of-monopoly',
  conceptId: 'c8',
  difficulty: 'complex',
  leads: [() => 'A committee is reviewing the economic effects of monopoly.', (rng) => `A consumer forum is studying how ${firm(rng)} behaves as the only supplier.`],
  statements: EFFECT_STATEMENTS,
  hints: ['Compare with what competition would bring, in price, output, choice and efficiency.'],
  keyTexts: ['A monopolist can fix both its price and the quantity it will sell, whatever the demand.', 'Compared with competitive firms, a monopolist usually charges a higher price and produces less.'],
});

// ---------------------------------------------------------------- c8 complex: true or false

export const TF_VERSUS: Statement[] = [
  { text: 'A monopolist and a competitive firm follow the same rule for profit: marginal revenue equal to marginal cost.', truth: true, reason: 'Both take output to the point where marginal revenue equals marginal cost; only their revenue conditions differ.', mistake: 'Thought a monopolist has a profit rule of its own.', why: 'The rule is the same; what differs is that marginal revenue is below price for a monopolist.' },
  { text: 'A monopolist decides on both its price and its output, while a competitive firm decides on output alone.', truth: true, reason: 'A competitive firm takes the price as given, whereas a monopolist’s choice of output also settles its price.', mistake: 'Thought both firms take the price as given.', why: 'Only the competitive firm is a price taker.' },
  { text: 'Price discrimination cannot persist under perfect competition.', truth: true, reason: 'A seller there has no influence over the market price, so it needs an element of monopoly to discriminate.', mistake: 'Thought any firm can discriminate.', why: 'A price taker who asks more loses all its buyers.' },
  { text: 'With the same demand and costs, a monopoly’s output is lower than a competitive industry’s.', truth: true, reason: 'The monopolist stops where marginal revenue equals marginal cost, short of where price equals marginal cost.', mistake: 'Thought output is the same in both.', why: 'Marginal revenue reaches marginal cost before price does.' },
  { text: 'In both monopoly and perfect competition, the firm’s equilibrium price equals its marginal cost.', truth: false, reason: 'Only under perfect competition does price equal marginal cost; a monopoly’s price is above it.', mistake: 'Applied the competitive result to monopoly.', why: 'For a monopolist, marginal revenue, not price, equals marginal cost.' },
  { text: 'Under monopoly, as under perfect competition, marginal revenue and price are the same at every output.', truth: false, reason: 'A monopolist has to lower its price to sell more, so its marginal revenue is below its price.', mistake: 'Carried over the competitive firm’s revenue rule.', why: 'The price cut applies to all the units sold.' },
  { text: 'Supernormal profit disappears in the long run under both monopoly and perfect competition.', truth: false, reason: 'It disappears under perfect competition through free entry, but entry is blocked under monopoly.', mistake: 'Ignored barriers to entry.', why: 'Without entry, nothing removes the profit.' },
  { text: 'Under both market forms, the demand curve facing the firm is the market demand curve.', truth: false, reason: 'That holds for the monopolist alone; a competitive firm faces a horizontal demand curve at the market price.', mistake: 'Treated the competitive firm as if it were the whole market.', why: 'A competitive firm is too small to affect the price.' },
];

export const tfVersusTemplate = tfStatementTemplate({
  name: 'tf-monopoly-and-competition',
  conceptId: 'c8',
  difficulty: 'complex',
  leads: [() => 'A student compares monopoly with perfect competition.', () => 'A tutor writes this comparison on the board.'],
  statements: TF_VERSUS,
  hints: ['The profit rule is shared. Revenue conditions and entry are what differ.'],
});
