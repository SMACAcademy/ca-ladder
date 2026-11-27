/**
 * E11 monopolistic competition: its features and product differentiation (c1), selling costs (c2), the
 * firm's short-run equilibrium (c3), and long-run group equilibrium with excess capacity (c4). The
 * schedules are built so that no two outputs give the same top profit, and every verify reads the
 * printed table back and works the answer from it.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { bestAt, equilibriumRows, lowestAt } from './E11.math';
import {
  AT_EQUILIBRIUM,
  LONG_RUN,
  RUPEES,
  SAME_PERIOD,
  SHORT_RUN,
  TABLE_OUTPUTS,
  UNITS,
  brand,
  categoryTemplate,
  count,
  err,
  mcqMeta,
  numericMcq,
  pickTemplate,
  readNumber,
  rowNumbers,
  rupees,
  rupeesIn,
  shows,
  statementTemplate,
  termTemplate,
  tfStatementTemplate,
  withRetries,
  type Category,
  type McqBody,
  type Sided,
  type Statement,
  type Term,
} from './E11.shared';

const column = (q: McqQuestion, c: number) => (q.prompt.tables?.[0]?.rows ?? []).map((_, r) => rowNumbers(q, r)[c] as number);

// ---------------------------------------------------------------- c1 easy: the words of the market

export const FEATURE_TERMS: Term[] = [
  {
    term: 'Product differentiation',
    definition: 'Making one seller’s product different from its rivals’ through brand, design, packaging or service, so that buyers do not treat the products as perfect substitutes.',
    confused: 'Non-price competition',
  },
  {
    term: 'Brand loyalty',
    definition: 'The habit of buyers who keep choosing one brand and do not all switch when its price rises a little.',
    confused: 'Product differentiation',
  },
  {
    term: 'Non-price competition',
    definition: 'Trying to win buyers through advertising, product development, distribution and after-sales service instead of cutting the price.',
    confused: 'Selling costs',
  },
  {
    term: 'Selling costs',
    definition: 'Money spent to persuade buyers to purchase a product, such as outlay on advertising and sales promotion.',
    confused: 'Non-price competition',
  },
  {
    term: 'Free entry and exit',
    definition: 'New firms can join a market when profit prospects look good, and existing firms can leave it.',
    confused: 'Excess capacity',
  },
  {
    term: 'Excess capacity',
    definition: 'The amount by which a firm’s long-run equilibrium output falls short of the output at which its average cost is lowest.',
    confused: 'Free entry and exit',
  },
];

export const featureTermTemplate = termTemplate({
  name: 'feature-term',
  conceptId: 'c1',
  difficulty: 'easy',
  terms: FEATURE_TERMS,
  noun: 'term',
  hint: 'Ask whether the words describe the product, the way firms compete, the money spent, or the output produced.',
});

// ---------------------------------------------------------------- c1 easy: which market is this?

export const MARKET_FORMS: Category[] = [
  {
    name: 'Monopolistic competition',
    meaning: 'many firms sell close but differentiated substitutes, and entry is free',
    confused: 'Perfect competition',
    scenes: [
      'A large city has hundreds of tailoring shops. Each has its own style and its regular customers, and a new shop can open at any time.',
      'Dozens of small brands of hair oil are sold in a state. Each promotes its own scent and packaging, and a brand that raises its price loses some of its buyers but not all.',
      'Many independent restaurants serve a college town. Each has its own menu and atmosphere, and owners open and close easily.',
    ],
  },
  {
    name: 'Oligopoly',
    meaning: 'a few large firms supply most of the market and each must watch the others’ moves',
    confused: 'Monopolistic competition',
    scenes: [
      'Four companies make nearly all the cement sold in a region. Before changing its price, each one considers how the other three will react.',
      'Five large companies supply almost all the tyres sold in a country, and new firms find it very hard to enter.',
      'Three firms provide almost all the satellite television connections in a country, and a discount by one is answered at once by the others.',
    ],
  },
  {
    name: 'Monopoly',
    meaning: 'a single seller supplies a product with no close substitute, behind strong barriers to entry',
    confused: 'Oligopoly',
    scenes: [
      'One company is the only supplier of piped water in a town. There is no close substitute, and no other firm is allowed to enter.',
      'A firm alone holds the patent for a life-saving medicine and is its only producer; no other medicine does the same job.',
    ],
  },
  {
    name: 'Perfect competition',
    meaning: 'a very large number of firms sell a homogeneous product and each takes the market price as given',
    confused: 'Monopolistic competition',
    scenes: [
      'Thousands of farmers sell the same grade of wheat in a large market. Each sells all it brings at the going price, and none can charge more.',
      'A huge number of small growers sell identical potatoes to well-informed buyers, and anyone can start or stop growing them.',
    ],
  },
];

export const marketSceneTemplate = categoryTemplate({
  name: 'market-scene',
  conceptId: 'c1',
  difficulty: 'easy',
  categories: MARKET_FORMS,
  ask: 'Which market form does this describe?',
  hint: 'Count the sellers, then ask whether their products are the same, close substitutes, or without any substitute.',
});

// ---------------------------------------------------------------- c1 easy: true or false

export const FEATURE_TF: Statement[] = [
  {
    text: 'Under monopolistic competition, a firm that raises its price loses some customers but not all of them.',
    truth: true,
    reason: 'Differentiation holds some buyers to the brand, but close substitutes draw others away, so the demand curve slopes down and is relatively elastic.',
    mistake: 'Thought any rise in price loses all the customers, as under perfect competition.',
    why: 'That happens only with a homogeneous product; a differentiated product keeps some loyal buyers.',
  },
  {
    text: 'Monopolistic competition is a blend of monopoly and perfect competition.',
    truth: true,
    reason: 'Each firm is the only seller of its own brand, which is the element of monopoly, while many close substitutes and free entry bring the element of competition.',
    mistake: 'Treated monopolistic competition as a form of monopoly only.',
    why: 'It has many sellers and free entry as well as an element of monopoly.',
  },
  {
    text: 'Product differentiation under monopolistic competition may be real or only imagined by buyers.',
    truth: true,
    reason: 'What matters is that buyers see the brands as different, whether the difference lies in the product or only in its image.',
    mistake: 'Thought only a physical difference in the product counts.',
    why: 'A difference that buyers merely believe in still gives the seller some hold over them.',
  },
  {
    text: 'The less differentiated a firm’s product is from its rivals’, the more elastic its demand curve is.',
    truth: true,
    reason: 'When buyers see little difference between brands, a small rise in price sends more of them to a rival.',
    mistake: 'Reversed the link between differentiation and elasticity.',
    why: 'Closer substitutes make buyers quicker to switch, so demand is more elastic.',
  },
  {
    text: 'A firm under monopolistic competition faces a perfectly elastic demand curve.',
    truth: false,
    reason: 'Its product is differentiated, so it faces a downward-sloping demand curve and has some control over its price.',
    mistake: 'Gave the monopolistically competitive firm the demand curve of a price taker.',
    why: 'A perfectly elastic demand curve goes with a homogeneous product.',
  },
  {
    text: 'Barriers to entry are high under monopolistic competition.',
    truth: false,
    reason: 'Barriers are comparatively low, so new firms enter when they see profit and existing firms are free to leave.',
    mistake: 'Took the strong barriers of monopoly for a feature of monopolistic competition.',
    why: 'Entry and exit are free here, which is why profit does not last.',
  },
  {
    text: 'Each firm under monopolistic competition holds a large share of the market.',
    truth: false,
    reason: 'There are many independent firms and each has only a small share of the market.',
    mistake: 'Took a feature of oligopoly for one of monopolistic competition.',
    why: 'A few large firms with big shares is oligopoly.',
  },
  {
    text: 'Firms under monopolistic competition sell a homogeneous product.',
    truth: false,
    reason: 'Their products are close substitutes but differentiated; a homogeneous product belongs to perfect competition.',
    mistake: 'Took close substitutes to mean identical products.',
    why: 'Close substitutes are similar, not the same.',
  },
];

export const tfFeaturesTemplate = tfStatementTemplate({
  name: 'tf-features',
  conceptId: 'c1',
  difficulty: 'easy',
  version: 2,
  leads: [(c) => `${c.who} notes this point about the many shops of ${c.town}.`, () => 'Consider this statement about monopolistic competition.'],
  statements: FEATURE_TF,
  hints: ['Think of many firms selling close, but not identical, products with free entry.'],
});

// ---------------------------------------------------------------- c1 complex: comparing the market forms

export const COMPARE_STATEMENTS: Statement[] = [
  {
    text: 'Price is above marginal cost under both monopoly and monopolistic competition, but equals marginal cost under perfect competition.',
    truth: true,
    reason: 'A firm with a downward-sloping demand curve has marginal revenue below price, so at MC = MR the price exceeds marginal cost; a price taker’s marginal revenue is the price itself.',
    mistake: 'Did not connect a downward-sloping demand curve with a price above marginal cost.',
    why: 'Where MR lies below price, the output at MC = MR has a price above MC.',
  },
  {
    text: 'In the long run, a firm under monopolistic competition produces on the falling part of its average cost curve, while a perfectly competitive firm produces at the lowest point.',
    truth: true,
    reason: 'A downward-sloping demand curve can touch the U-shaped average cost curve only on its falling part; a horizontal one touches it at the bottom.',
    mistake: 'Thought both firms end up at the lowest point of average cost.',
    why: 'The slope of the demand curve decides where it can touch average cost.',
  },
  {
    text: 'A firm under monopolistic competition earns only normal profit in the long run, while a monopolist can keep supernormal profit.',
    truth: true,
    reason: 'Free entry removes the first firm’s supernormal profit, while strong barriers to entry protect the monopolist’s.',
    mistake: 'Did not see that the difference lies in the freedom of entry.',
    why: 'Entry is what wipes supernormal profit away.',
  },
  {
    text: 'Selling costs are vital under monopolistic competition, are generally low under monopoly and are absent under perfect competition.',
    truth: true,
    reason: 'Rival brands must persuade buyers, a monopolist need only inform them, and a price taker can sell all it wants at the market price without advertising.',
    mistake: 'Did not rank the three markets by their need to persuade buyers.',
    why: 'Selling costs matter most where close rivals compete for the same buyers.',
  },
  {
    text: 'A firm under monopolistic competition is a price taker and decides only its quantity.',
    truth: false,
    reason: 'It has some control over its price and decides both price and output; only a perfectly competitive firm is a price taker.',
    mistake: 'Gave the firm the position of a price taker.',
    why: 'A differentiated product gives the firm some control over price.',
  },
  {
    text: 'Output is lower under perfect competition than under monopolistic competition, because there are no selling costs.',
    truth: false,
    reason: 'Perfect competition has the highest equilibrium quantity at the least cost; monopolistic competition leaves output short of the optimum, with excess capacity.',
    mistake: 'Reversed the output ranking of the two markets.',
    why: 'The price-taking firm produces at lowest average cost, so it has no excess capacity.',
  },
  {
    text: 'Marginal revenue equals average revenue under monopolistic competition, as it does under perfect competition.',
    truth: false,
    reason: 'With a downward-sloping demand curve, marginal revenue lies below average revenue; the two are one line only under perfect competition.',
    mistake: 'Carried the price taker’s revenue lines over to a price maker.',
    why: 'A firm that must cut its price to sell more has MR below AR.',
  },
  {
    text: 'A firm under monopolistic competition has a less elastic demand curve than a monopolist, because it has more rivals.',
    truth: false,
    reason: 'More close substitutes make demand more elastic, so the firm’s demand curve is more elastic than a monopolist’s.',
    mistake: 'Reversed the effect of close substitutes on elasticity.',
    why: 'Rivals give buyers somewhere else to go, which raises elasticity.',
  },
];

export const marketCompareTemplate = statementTemplate({
  name: 'market-compare',
  conceptId: 'c1',
  difficulty: 'complex',
  leads: [() => 'Compare perfect competition, monopoly and monopolistic competition.', (c) => `${c.who} is comparing three market forms.`],
  statements: COMPARE_STATEMENTS,
  hints: ['Go through price and MC, the slope of demand, entry, selling costs and the point on the average cost curve.'],
  keyTexts: ['A firm under monopolistic competition is a price taker and decides only its quantity.'],
});

// ---------------------------------------------------------------- c2 easy: selling cost or production cost?

const SELLING = 'selling';
const PRODUCTION = 'production';

export const COST_ITEMS: Sided[] = [
  { text: 'Newspaper advertisements for the brand', side: SELLING, why: 'This spending persuades buyers and does not make the product.', mistake: 'Took advertising for a cost of making the product.' },
  { text: 'Free samples handed out to shoppers', side: SELLING, why: 'Samples are a sales promotion meant to win buyers.', mistake: 'Took sales promotion for a cost of making the product.' },
  { text: 'Sponsoring a local cricket tournament with the brand’s name', side: SELLING, why: 'Sponsorship promotes the brand and adds nothing to the product.', mistake: 'Took sponsorship for a cost of making the product.' },
  { text: 'Commission paid to salespeople for winning new shops', side: SELLING, why: 'The commission is paid for selling the product, not for making it.', mistake: 'Took a sales commission for a cost of making the product.', trap: true },
  { text: 'Wages of the workers on the factory floor', side: PRODUCTION, why: 'These wages pay for making the product.', mistake: 'Took a factory wage for a selling cost.', trap: true },
  { text: 'Raw materials used in the product', side: PRODUCTION, why: 'Materials are needed to make the product whether or not it is promoted.', mistake: 'Took raw materials for a selling cost.' },
  { text: 'Electricity used to run the machines', side: PRODUCTION, why: 'Power for the machines is a cost of making the product.', mistake: 'Took factory power for a selling cost.' },
  { text: 'Repairs to the factory’s machines', side: PRODUCTION, why: 'Repairs keep production going and do not persuade any buyer.', mistake: 'Took machine repairs for a selling cost.' },
];

export const sellingOrProductionTemplate = pickTemplate({
  name: 'selling-or-production-cost',
  conceptId: 'c2',
  difficulty: 'easy',
  asks: { [SELLING]: 'Which of these is a selling cost?', [PRODUCTION]: 'Which of these is a cost of making the product, not a selling cost?' },
  leads: [(c) => `${c.who} is sorting the costs of a soap brand in ${c.town}.`, (c) => `A small biscuit brand in ${c.town} lists its costs for the year.`],
  items: COST_ITEMS,
  hints: ['Ask whether the money helps to make the product or to persuade people to buy it.'],
});

// ---------------------------------------------------------------- c2 complex: is the campaign worth its cost?

export const sellingCostGainTemplate: Template<McqQuestion> = {
  ...mcqMeta('selling-cost-net-gain', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const name = brand(rng);
    const price = rng.step(60, 200, 10);
    const q1 = rng.step(2000, 8000, 500);
    const q2 = q1 + rng.step(500, 3000, 500);
    const ac1 = price - rng.step(10, 30, 2);
    const ac2 = ac1 - rng.pick([1, 2, 3]);
    const campaign = rng.step(10000, 90000, 5000);
    const before = (price - ac1) * q1;
    const after = (price - ac2) * q2;
    const gain = after - campaign - before;
    if (gain <= 0) return null;
    const extraRevenue = price * (q2 - q1);
    return numericMcq(rng, {
      prompt: rich(`${name} is thinking of an advertising campaign that costs a fixed ${rupees(campaign)}. It would keep its price at ${rupees(price)}. The table shows its position without and with the campaign, before counting the campaign’s cost. By how much would the campaign raise the firm’s profit?`, [
        table(
          ['Position', 'Units sold', 'Average production cost'],
          [
            ['Without campaign', count(q1), rupees(ac1)],
            ['With campaign', count(q2), rupees(ac2)],
          ],
        ),
      ]),
      conventions: [SAME_PERIOD, 'The campaign’s cost is a selling cost and is not part of the average production cost.'],
      hints: ['Work out the total profit in each position.', 'Take the campaign’s cost off the profit with the campaign, once.'],
      working: [
        { title: 'Profit without', text: `(${rupees(price)} − ${rupees(ac1)}) × ${count(q1)} = ${rupees(before)}` },
        { title: 'Profit with', text: `(${rupees(price)} − ${rupees(ac2)}) × ${count(q2)} − ${rupees(campaign)} = ${rupees(after - campaign)}` },
        { title: 'Rise in profit', text: `${rupees(after - campaign)} − ${rupees(before)} = ${rupees(gain)}` },
      ],
      explanation: `The campaign is worth ${rupees(gain)} more profit: the extra margin earned, less the ${rupees(campaign)} it costs.`,
      answer: gain,
      format: RUPEES,
      errors: [
        err(after - before, 'Left out the cost of the campaign.', 'A selling cost has to be paid out of the extra margin before any gain is counted.', true),
        err(extraRevenue, 'Took the extra revenue for the extra profit.', 'Extra units cost money to make, so extra revenue is not extra profit.'),
        err(extraRevenue - campaign, 'Took the campaign’s cost off the extra revenue.', 'The extra units have production costs as well.'),
        err((price - ac1) * q2 - campaign - before, 'Kept the old average production cost at the higher output.', 'The table gives a lower average production cost at the larger output.'),
      ],
    });
  }),
  verify(q) {
    const [campaign, price] = rupeesIn(q.prompt.text) as [number, number];
    const [, q1, ac1] = rowNumbers(q, 0) as [number, number, number];
    const [, q2, ac2] = rowNumbers(q, 1) as [number, number, number];
    return shows(q, q2 * price - q2 * ac2 - campaign - (q1 * price - q1 * ac1));
  },
};

// ---------------------------------------------------------------- c3 easy and medium: profit or loss at equilibrium

export const supernormalProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('supernormal-profit', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const name = brand(rng);
    const margin = rng.pick([10, 12, 15, 20, 25, 30]);
    const price = rng.step(60, 180, 10);
    const ac = price - margin;
    const d = rng.pick([-8, -6, -4, 4, 6, 8]);
    const mc = ac + d;
    if (d >= margin || price > 9 * margin) return null;
    const q = rng.step(200, 2000, 100);
    const profit = margin * q;
    return numericMcq(rng, {
      prompt: {
        text: `${name} sells its own brand in a market of many similar brands. At its equilibrium output of ${count(q)} units, the price is ${rupees(price)}, average cost is ${rupees(ac)} and marginal cost is ${rupees(mc)}. What is its total supernormal profit?`,
      },
      conventions: [SHORT_RUN, AT_EQUILIBRIUM],
      hints: ['Supernormal profit per unit is price less average cost.', 'Multiply the profit per unit by the output.'],
      working: [
        { title: 'Profit per unit', text: `${rupees(price)} − ${rupees(ac)} = ${rupees(margin)}` },
        { title: 'Total', text: `${rupees(margin)} × ${count(q)} = ${rupees(profit)}` },
      ],
      explanation: `Price exceeds average cost by ${rupees(margin)} on each of ${count(q)} units, so supernormal profit is ${rupees(profit)}.`,
      answer: profit,
      format: RUPEES,
      errors: [
        err((price - mc) * q, 'Took price less marginal cost as the profit per unit.', 'Marginal cost fixes the output; profit per unit is measured against average cost.', true),
        err(price * q, 'Gave the total revenue.', 'Total revenue still has total cost to come off it.'),
        err(ac * q, 'Gave the total cost.', 'Total cost is what is deducted from revenue, not the profit.'),
        err(Math.abs(ac - mc) * q, 'Took the gap between average and marginal cost as the profit per unit.', 'Price has to come into the profit per unit.'),
      ],
    });
  }),
  verify(q) {
    const units = readNumber(/output of ([\d,]+) units/.exec(q.prompt.text)?.[1]);
    const [price, ac] = rupeesIn(q.prompt.text) as [number, number];
    return shows(q, price * units - ac * units);
  },
};

export const shortRunLossTemplate: Template<McqQuestion> = {
  ...mcqMeta('short-run-loss', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const name = brand(rng);
    const loss = rng.pick([6, 8, 10, 12, 15, 20]);
    const price = rng.step(50, 150, 10);
    const ac = price + loss;
    const mc = price - rng.step(6, 24, 2);
    if (price > 9 * loss) return null;
    const q = rng.step(300, 2400, 100);
    const total = loss * q;
    return numericMcq(rng, {
      prompt: {
        text: `Weak demand has hit ${name}, one of many brands in its market. At its equilibrium output of ${count(q)} units, the price is ${rupees(price)}, average cost is ${rupees(ac)} and marginal cost is ${rupees(mc)}. What is the firm’s total loss?`,
      },
      conventions: [SHORT_RUN, AT_EQUILIBRIUM],
      hints: ['Compare price with average cost, not with marginal cost.', 'Multiply the loss per unit by the output.'],
      working: [
        { title: 'Loss per unit', text: `${rupees(ac)} − ${rupees(price)} = ${rupees(loss)}` },
        { title: 'Total', text: `${rupees(loss)} × ${count(q)} = ${rupees(total)}` },
      ],
      explanation: `Average cost is above price by ${rupees(loss)} on each of ${count(q)} units, so the loss is ${rupees(total)}. If such losses persist, firms leave until those remaining earn normal profit.`,
      answer: total,
      format: RUPEES,
      errors: [
        err((ac - mc) * q, 'Measured the loss per unit from marginal cost instead of price.', 'Loss per unit is average cost less price; the firm receives the price, not its marginal cost.', true),
        err((price - mc) * q, 'Took price less marginal cost.', 'That margin says nothing about whether average cost is covered.'),
        err(ac * q, 'Gave the total cost.', 'The firm also receives revenue, so its loss is less than its total cost.'),
      ],
    });
  }),
  verify(q) {
    const units = readNumber(/output of ([\d,]+) units/.exec(q.prompt.text)?.[1]);
    const [price, ac] = rupeesIn(q.prompt.text) as [number, number];
    return ac > price && shows(q, ac * units - price * units);
  },
};

// ---------------------------------------------------------------- c3 medium: the two conditions of equilibrium

export const equilibriumConditionsTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-conditions', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const name = brand(rng);
    const step = rng.pick([50, 100, 200]);
    const d = rng.pick([2, 3, 4, 5]);
    const k = rng.pick([2, 3]);
    const n1 = 2;
    const n2 = rng.pick([5, 6]);
    const m0 = rng.step(50, 100, 5);
    const ns = [1, 2, 3, 4, 5, 6, 7, 8];
    const mr = ns.map((n) => m0 - d * n);
    const mc = ns.map((n) => m0 - d * n + k * (n - n1) * (n - n2));
    if (Math.min(...mr, ...mc) <= 5) return null;
    // Marginal cost is falling at the first crossing and rising at the second.
    if (!((mc[n1 - 1] as number) < (mc[n1 - 2] as number) && (mc[n2 - 1] as number) > (mc[n2 - 2] as number) && (mc[n2] as number) > (mc[n2 - 1] as number))) return null;
    const answer = n2 * step;
    const lowestMc = lowestAt(mc);
    const errors = [
      err(n1 * step, 'Took the first output where MC equals MR.', 'There MC cuts MR from above, so each further unit adds more to revenue than to cost and output should grow.', true),
      err(8 * step, 'Took the largest output in the table.', 'Beyond the equilibrium, MC is above MR and each further unit reduces profit.'),
      err((n2 + 1) * step, 'Went one output past the point where MC equals MR.', 'At that output MC is already above MR.'),
      err(step, 'Took the output with the highest marginal revenue.', 'Equilibrium needs MC equal to MR, not the highest MR.'),
    ];
    if (lowestMc !== null && lowestMc + 1 !== n2 - 1 && lowestMc + 1 !== n2) {
      errors.push(err((lowestMc + 1) * step, 'Took the output with the lowest marginal cost.', 'Equilibrium needs MC equal to MR, not the lowest MC.'));
    }
    return numericMcq(rng, {
      prompt: rich(`The table shows the marginal revenue and marginal cost of ${name} at each output. Which output meets both conditions for the firm’s equilibrium?`, [
        table(
          ['Output (units)', 'Marginal revenue', 'Marginal cost'],
          ns.map((n, i) => [count(n * step), rupees(mr[i] as number), rupees(mc[i] as number)]),
        ),
      ]),
      conventions: [TABLE_OUTPUTS],
      hints: ['The first condition is MC = MR. Find every output where it holds.', 'The second condition is that MC cuts MR from below: MC is below MR just before, and above it just after.'],
      working: [
        { title: 'MC = MR', text: `The two are equal at ${count(n1 * step)} and at ${count(n2 * step)} units.` },
        { title: 'From below', text: `At ${count(n1 * step)} units, MC goes from above MR to below it. At ${count(n2 * step)} units, it goes from below MR to above it.` },
      ],
      explanation: `${count(answer)} units meets both conditions: MC equals MR there, and MC cuts MR from below.`,
      answer,
      format: UNITS,
      errors,
    });
  }),
  verify(q) {
    const rows = equilibriumRows(column(q, 1), column(q, 2));
    return rows.length === 1 && shows(q, column(q, 0)[rows[0] as number] as number);
  },
};

// ---------------------------------------------------------------- c3 complex: the best output from a schedule

export const profitScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-schedule', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const name = brand(rng);
    const step = rng.pick([10, 20, 50]);
    const p0 = rng.step(70, 130, 5);
    const d = rng.pick([6, 7, 8, 9, 10]);
    const c = rng.step(20, 45, 5);
    const e = rng.pick([1, 2, 3]);
    const fixed = step * rng.step(20, 60, 5);
    const ns = [1, 2, 3, 4, 5, 6];
    const qs = ns.map((n) => n * step);
    const ps = ns.map((n) => p0 - d * n);
    const tcs = ns.map((n) => fixed + step * (c * n + e * n * n));
    const trs = qs.map((q, i) => q * (ps[i] as number));
    const profits = trs.map((t, i) => t - (tcs[i] as number));
    const best = bestAt(profits);
    const trBest = bestAt(trs);
    const acBest = lowestAt(tcs.map((t, i) => t / (qs[i] as number)));
    if (best === null || trBest === null || acBest === null || trBest === best || acBest === best) return null;
    if ((ps[5] as number) <= 0 || (profits[best] as number) <= 0) return null;
    return numericMcq(rng, {
      prompt: rich(`${name} has a downward-sloping demand curve for its brand. The table shows the price at which each output sells and the total cost of making it. What is the highest profit the firm can earn?`, [
        table(
          ['Output (units)', 'Price', 'Total cost'],
          ns.map((_, i) => [count(qs[i] as number), rupees(ps[i] as number), rupees(tcs[i] as number)]),
        ),
      ]),
      conventions: [SHORT_RUN, TABLE_OUTPUTS],
      hints: ['Total revenue is price × output at each row.', 'Profit is total revenue less total cost; find the largest.'],
      working: [
        { title: 'Profit at each output', text: qs.map((q, i) => `${count(q)} units: ${rupees(trs[i] as number)} − ${rupees(tcs[i] as number)} = ${(profits[i] as number) < 0 ? `−${rupees(-(profits[i] as number))}` : rupees(profits[i] as number)}`).join('; ') },
        { title: 'Best output', text: `Profit is highest at ${count(qs[best] as number)} units.` },
      ],
      explanation: `Profit peaks at ${rupees(profits[best] as number)} at ${count(qs[best] as number)} units, sold at ${rupees(ps[best] as number)} each.`,
      answer: profits[best] as number,
      format: RUPEES,
      errors: [
        err(profits[trBest] as number, 'Chose the output with the highest total revenue.', 'The firm wants the widest gap between revenue and cost, not the largest revenue.', true),
        err(profits[acBest] as number, 'Chose the output with the lowest average cost.', 'The lowest-cost output is not the best one when each extra unit must be sold at a lower price.'),
        err(trs[best] as number, 'Gave the total revenue at the best output.', 'Total cost has to come off before it is profit.'),
        err((qs[best] as number) * (ps[0] as number) - (tcs[best] as number), 'Sold the output at the highest price in the table.', 'The demand curve slopes down, so a larger output sells only at the lower price shown on its own row.'),
        err(profits[5] as number, 'Took the largest output in the table.', 'Selling more means cutting the price, and past the best output profit falls.'),
      ],
    });
  }),
  verify(q) {
    const profits = column(q, 0).map((o, i) => o * (column(q, 1)[i] as number) - (column(q, 2)[i] as number));
    const best = bestAt(profits);
    return best !== null && shows(q, profits[best] as number);
  },
};

// ---------------------------------------------------------------- c4 medium: entry and the long run

export const LONG_RUN_STATEMENTS: Statement[] = [
  {
    text: 'Supernormal profit in the short run attracts new firms, which share the demand among more sellers.',
    truth: true,
    reason: 'With free entry, profit draws in new brands, and each firm’s demand falls as total demand is shared among more firms.',
    mistake: 'Did not connect supernormal profit with the entry of new firms.',
    why: 'Free entry means profit is a signal for new firms to come in.',
  },
  {
    text: 'In long-run equilibrium each firm’s average revenue equals its average cost.',
    truth: true,
    reason: 'Entry and exit go on until the demand curve just touches the average cost curve, leaving only normal profit.',
    mistake: 'Thought a firm keeps a margin over average cost in the long run.',
    why: 'Any margin would bring in more firms until it was gone.',
  },
  {
    text: 'If firms keep making losses, some leave the market until those remaining earn normal profit.',
    truth: true,
    reason: 'Exit is free, and as loss-making firms leave, the demand of those remaining rises until price again covers average cost.',
    mistake: 'Thought firms must stay and bear their losses in the long run.',
    why: 'Exit is as free as entry.',
  },
  {
    text: 'A firm in long-run equilibrium does not expand to its lowest-cost output, because the fall in price would exceed the fall in average cost.',
    truth: true,
    reason: 'To sell more the firm must cut its price, and that cut is larger than the saving in cost, so average revenue would drop below average cost.',
    mistake: 'Thought the firm could gain by moving to its lowest-cost output.',
    why: 'Past the equilibrium, average revenue lies below average cost.',
  },
  {
    text: 'In the long run, firms under monopolistic competition keep earning supernormal profit because each product is different.',
    truth: false,
    reason: 'Differentiation does not stop new close substitutes from entering, so supernormal profit is competed away and only normal profit is left.',
    mistake: 'Thought differentiation protects profit in the long run.',
    why: 'Only barriers to entry can protect profit, and here entry is free.',
  },
  {
    text: 'In long-run equilibrium, the demand curve touches the average cost curve at its lowest point.',
    truth: false,
    reason: 'The demand curve slopes down, so it touches the average cost curve on its falling part, to the left of the lowest point.',
    mistake: 'Used the long-run result of perfect competition.',
    why: 'Only a horizontal demand curve touches average cost at its lowest point.',
  },
  {
    text: 'New firms entering the market raise the demand for each existing firm’s brand.',
    truth: false,
    reason: 'Entry divides the total demand among more firms, so the demand for each existing brand falls.',
    mistake: 'Reversed the effect of entry on each firm’s demand.',
    why: 'More sellers means a smaller share for each.',
  },
  {
    text: 'A firm with excess capacity is producing more than the output at which its average cost is lowest.',
    truth: false,
    reason: 'Excess capacity means the firm produces less than that output, so its plant is not fully used.',
    mistake: 'Reversed the meaning of excess capacity.',
    why: 'The capacity left unused lies between actual output and the least-cost output.',
  },
];

export const longRunStatementsTemplate = statementTemplate({
  name: 'long-run-statements',
  conceptId: 'c4',
  difficulty: 'medium',
  leads: [() => 'Think about a group of firms under monopolistic competition in the long run.', (c) => `${c.who} is studying how the many bakeries of ${c.town} settle in the long run.`],
  statements: LONG_RUN_STATEMENTS,
  hints: ['Free entry and exit drive the result: follow what happens to each firm’s demand.'],
  keyTexts: ['In long-run equilibrium, the demand curve touches the average cost curve at its lowest point.'],
});

// ---------------------------------------------------------------- c4 complex: excess capacity from a table

export const excessCapacityTemplate: Template<McqQuestion> = {
  ...mcqMeta('excess-capacity', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const name = brand(rng);
    const step = rng.pick([20, 50, 100]);
    const k = rng.pick([1, 2, 3]);
    const m = rng.pick([2, 3]);
    const r = rng.pick([2, 3]);
    const d = 2 * k * m;
    const p0 = rng.step(60, 200, 10);
    const ns = [1, 2, 3, 4, 5, 6, 7];
    const prices = ns.map((n) => p0 - d * n);
    const acs = ns.map((n) => p0 - d * n + k * (n - r) * (n - r));
    const least = r + m;
    const excess = m * step;
    if (Math.min(...prices) <= 10 || lowestAt(acs) !== least - 1) return null;
    return numericMcq(rng, {
      prompt: rich(`${name} is in long-run equilibrium, earning only normal profit. The table shows the price at which each output sells and the firm’s average cost. How much excess capacity does it have?`, [
        table(
          ['Output (units)', 'Price', 'Average cost'],
          ns.map((n, i) => [count(n * step), rupees(prices[i] as number), rupees(acs[i] as number)]),
        ),
      ]),
      conventions: [LONG_RUN, 'Excess capacity is the output at which average cost is lowest, less the long-run equilibrium output.'],
      hints: ['Long-run equilibrium is where price equals average cost.', 'Then find the output with the lowest average cost and compare the two.'],
      working: [
        { title: 'Equilibrium output', text: `Price equals average cost at ${count(r * step)} units.` },
        { title: 'Least-cost output', text: `Average cost is lowest at ${count(least * step)} units.` },
        { title: 'Excess capacity', text: `${count(least * step)} − ${count(r * step)} = ${count(excess)} units` },
      ],
      explanation: `The firm stops at ${count(r * step)} units though average cost goes on falling up to ${count(least * step)}, so its excess capacity is ${count(excess)} units.`,
      answer: excess,
      format: UNITS,
      errors: [
        err(least * step, 'Gave the least-cost output itself.', 'Excess capacity is the gap between that output and the equilibrium output.', true),
        err((7 - r) * step, 'Measured up to the last output in the table.', 'The gap runs only to the output with the lowest average cost.'),
        err((m + 1) * step, 'Counted both end outputs, so the gap came out one step too long.', 'The gap is the difference between the two outputs.'),
        err(r * step, 'Gave the equilibrium output.', 'That is what the firm produces; excess capacity is what it leaves unused.'),
      ],
    });
  }),
  verify(q) {
    const output = column(q, 0);
    const prices = column(q, 1);
    const acs = column(q, 2);
    const eq = prices.flatMap((p, i) => (p === acs[i] ? [i] : []));
    const least = lowestAt(acs);
    if (eq.length !== 1 || least === null) return false;
    return prices.every((p, i) => p <= (acs[i] as number)) && shows(q, (output[least] as number) - (output[eq[0] as number] as number));
  },
};
