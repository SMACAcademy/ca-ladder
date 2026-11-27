/**
 * E11 oligopoly: its features, types, models and the other market forms (c5), the kinked demand curve
 * (c6), collusion and cartels (c7) and price leadership (c8). Every schedule is rejected when two
 * prices tie for the top profit, and every verify works the answer again from the printed table.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { bestAt } from './E11.math';
import {
  RIVALS,
  RUPEES,
  SAME_PERIOD,
  UNITS,
  answerText,
  categoryTemplate,
  count,
  err,
  mcqMeta,
  numericMcq,
  rowNumbers,
  rupees,
  rupeesIn,
  shows,
  statementTemplate,
  termTemplate,
  textMcq,
  tfStatementTemplate,
  withRetries,
  type Category,
  type McqBody,
  type Statement,
  type Term,
} from './E11.shared';

const column = (q: McqQuestion, c: number) => (q.prompt.tables?.[0]?.rows ?? []).map((_, r) => rowNumbers(q, r)[c] as number);

const SALES_ESTIMATE = 'The figures show what the firm would sell, allowing for the way rivals respond.';
const PERCENT_METHOD = 'Use the percentage method, measuring each change from the prevailing price and quantity. Elasticity is reported as a positive number: ignore the minus sign.';
const TWO_DP = 'Give each elasticity correct to two decimal places.';
const CONSTANT_COST = 'Cost per unit is the same at every output, and there are no other costs.';

// ---------------------------------------------------------------- c5 easy: the types of oligopoly

export const OLIGOPOLY_TYPES: Term[] = [
  { term: 'Pure oligopoly', definition: 'A few sellers of a homogeneous product, often a raw material or an input for other industries.', confused: 'Differentiated oligopoly' },
  { term: 'Differentiated oligopoly', definition: 'A few sellers whose products differ from one another.', confused: 'Pure oligopoly' },
  { term: 'Open oligopoly', definition: 'New firms are able to enter and compete with the existing few.', confused: 'Closed oligopoly' },
  { term: 'Closed oligopoly', definition: 'The entry of new firms is restricted.', confused: 'Open oligopoly' },
  { term: 'Collusive oligopoly', definition: 'The few firms reach a common understanding on price, output or both.', confused: 'Competitive oligopoly' },
  { term: 'Competitive oligopoly', definition: 'The few firms reach no understanding and compete with one another.', confused: 'Collusive oligopoly' },
  { term: 'Partial oligopoly', definition: 'One large firm dominates the industry and acts as its price leader.', confused: 'Full oligopoly' },
  { term: 'Full oligopoly', definition: 'The industry has few firms and no price leader.', confused: 'Partial oligopoly' },
  { term: 'Syndicated oligopoly', definition: 'The firms sell their products through one centralised selling body.', confused: 'Organised oligopoly' },
  { term: 'Organised oligopoly', definition: 'The firms form a central association that fixes prices, output and quotas.', confused: 'Syndicated oligopoly' },
];

export const oligopolyTypeTemplate = termTemplate({
  name: 'oligopoly-type',
  conceptId: 'c5',
  difficulty: 'easy',
  terms: OLIGOPOLY_TYPES,
  noun: 'type of oligopoly',
  hint: 'The types come in pairs: the product, entry, agreement, leadership, and the way the firms sell or organise.',
});

// ---------------------------------------------------------------- c5 easy: other market forms

export const OTHER_FORMS: Term[] = [
  { term: 'Duopoly', definition: 'A market with only two sellers.', confused: 'Oligopsony' },
  { term: 'Monopsony', definition: 'A market with a single buyer of a product or service, found mostly in factor markets.', confused: 'Monopoly' },
  { term: 'Oligopsony', definition: 'A market with a small number of large buyers, found mostly in factor markets.', confused: 'Monopsony' },
  { term: 'Bilateral monopoly', definition: 'A market in which a single buyer faces a single seller.', confused: 'Monopsony' },
  { term: 'Monopoly', definition: 'A market with a single seller of a product that has no close substitute.', confused: 'Monopsony' },
];

export const otherFormTemplate = termTemplate({
  name: 'other-market-form',
  conceptId: 'c5',
  difficulty: 'easy',
  terms: OTHER_FORMS,
  noun: 'market form',
  hint: 'Words ending in -poly count sellers; words ending in -psony count buyers.',
});

// ---------------------------------------------------------------- c5 medium: the features of oligopoly

export const OLIGOPOLY_STATEMENTS: Statement[] = [
  {
    text: 'Oligopoly is competition among the few: roughly two to ten sellers of a homogeneous or differentiated product.',
    truth: true,
    reason: 'A market with so few sellers, whatever the product, is an oligopoly, and each seller is large enough to affect the others.',
    mistake: 'Did not know how few sellers make an oligopoly.',
    why: 'The few sellers are what set oligopoly apart from monopolistic competition.',
  },
  {
    text: 'Game theory, developed by von Neumann and Morgenstern, analyses rational choice when rivals’ interests conflict, which suits oligopoly.',
    truth: true,
    reason: 'Oligopolists choose their strategies without knowing how rivals will respond, which is the kind of conflict game theory studies.',
    mistake: 'Did not connect game theory with the rivalry of oligopolists.',
    why: 'Few rivals, each uncertain of the others’ moves, are just what game theory deals with.',
  },
  {
    text: 'Strategic interdependence is the most important feature of oligopoly.',
    truth: true,
    reason: 'With only a few sellers, any change by one firm affects its rivals directly, so each must allow for their reactions.',
    mistake: 'Did not see interdependence as the central feature of oligopoly.',
    why: 'What marks out oligopoly is that each firm’s result depends on what its rivals do.',
  },
  {
    text: 'An oligopolist cannot be sure of its demand curve, because rivals’ reactions keep shifting it.',
    truth: true,
    reason: 'When the firm changes its price, rivals respond and that changes the firm’s own sales, so no single definite demand curve holds.',
    mistake: 'Thought an oligopolist always knows its demand curve.',
    why: 'Its demand depends on rivals’ reactions, which it can only guess at.',
  },
  {
    text: 'Advertising and selling costs matter greatly under oligopoly, as firms try to gain or hold market share without a price war.',
    truth: true,
    reason: 'Undercutting one another could start a price war, so firms prefer to compete on a non-price basis.',
    mistake: 'Thought oligopolists compete mainly by cutting prices.',
    why: 'A price cut is quickly matched, so firms turn to advertising and promotion.',
  },
  {
    text: 'Oligopoly theory is a theory of group behaviour, so assuming simple profit maximisation may not be valid.',
    truth: true,
    reason: 'The firms may act together for common ends, with or without a leader, and there is no generally accepted theory of such behaviour.',
    mistake: 'Treated an oligopolist like a firm deciding alone.',
    why: 'Each firm’s conduct depends on how the group behaves.',
  },
  {
    text: 'An oligopoly always sells a homogeneous product.',
    truth: false,
    reason: 'The product may be homogeneous, as in pure oligopoly, or differentiated, as in differentiated oligopoly.',
    mistake: 'Thought every oligopoly sells an identical product.',
    why: 'Only pure oligopoly has a homogeneous product.',
  },
  {
    text: 'Under oligopoly each firm is too small to influence the market.',
    truth: false,
    reason: 'Each of the few firms is large relative to the market, and together they control most of it.',
    mistake: 'Gave the oligopolist the position of a small competitive firm.',
    why: 'Big market shares are why rivals must react to each move.',
  },
  {
    text: 'An oligopolist can ignore its rivals, since each firm sets its own price.',
    truth: false,
    reason: 'A firm that ignores or misjudges its rivals’ responses is likely to see its profit suffer, because they will retaliate.',
    mistake: 'Thought the firms decide independently of one another.',
    why: 'Interdependence means rivals’ reactions must be allowed for.',
  },
  {
    text: 'Entry into an oligopoly is free and easy, as under monopolistic competition.',
    truth: false,
    reason: 'Oligopolies generally have strong barriers to entry, much like those under monopoly, which let the few firms keep competitors out.',
    mistake: 'Took the free entry of monopolistic competition for a feature of oligopoly.',
    why: 'Barriers to entry are what keep the number of firms small.',
  },
];

export const oligopolyStatementsTemplate = statementTemplate({
  name: 'oligopoly-statements',
  conceptId: 'c5',
  difficulty: 'medium',
  version: 2,
  leads: [() => 'Think about a market with only a few large sellers.', (c) => `${c.who} is studying the few big firms that supply a country’s steel.`],
  statements: OLIGOPOLY_STATEMENTS,
  hints: ['Few firms means each one is large, and each must allow for what the others will do.'],
  keyTexts: ['An oligopolist can ignore its rivals, since each firm sets its own price.'],
});

// ---------------------------------------------------------------- c5 medium: the models

export const OLIGOPOLY_MODELS: Term[] = [
  { term: 'Cournot model', definition: 'The firms do not collude, and each treats its output as the variable it controls.', confused: 'Bertrand model' },
  { term: 'Bertrand model', definition: 'Each firm independently sets its price, as the variable it controls, to maximise its profit.', confused: 'Cournot model' },
  { term: 'Stackelberg model', definition: 'One leader commits to an output first, and the followers choose their outputs given the leader’s.', confused: 'Cournot model' },
  { term: 'Kinked demand curve model', definition: 'Rivals are expected to follow a price cut but not a price rise, which explains why prices stay sticky.', confused: 'Bertrand model' },
  { term: 'Cartel model', definition: 'The firms agree to act together like one monopoly to maximise their joint profit, and share it as agreed.', confused: 'Stackelberg model' },
];

export const modelTermTemplate = termTemplate({
  name: 'oligopoly-model',
  conceptId: 'c5',
  difficulty: 'medium',
  terms: OLIGOPOLY_MODELS,
  noun: 'oligopoly model',
  hint: 'Ask what the firms choose, output or price, whether one moves first, and whether they agree with each other.',
});

// ---------------------------------------------------------------- c5 medium: true or false

export const OLIGOPOLY_TF: Statement[] = [
  {
    text: 'Duopoly is a special case of oligopoly.',
    truth: true,
    reason: 'A duopoly has only two firms, so it is the smallest possible group of few sellers.',
    mistake: 'Thought duopoly is a separate market form with nothing in common with oligopoly.',
    why: 'Two sellers are still few sellers, and each still depends on the other.',
  },
  {
    text: 'An oligopoly market may contain many small firms along with a few very large ones.',
    truth: true,
    reason: 'Oligopoly is marked by most of the market share lying with a few large firms, even when smaller firms also exist.',
    mistake: 'Thought oligopoly requires that no small firm exists.',
    why: 'What counts is that the few large firms hold most of the market.',
  },
  {
    text: 'Oligopolies mostly arise from the same kinds of factors that give rise to monopolies.',
    truth: true,
    reason: 'Barriers such as economies of scale and control of inputs keep the number of firms small, whether one or a few.',
    mistake: 'Did not connect oligopoly with barriers to entry.',
    why: 'The same barriers limit the number of sellers.',
  },
  {
    text: 'In a closed oligopoly, the entry of new firms is restricted.',
    truth: true,
    reason: 'That is what closed means here; in an open oligopoly new firms can enter and compete.',
    mistake: 'Mixed up closed and open oligopoly.',
    why: 'Closed refers to entry being restricted.',
  },
  {
    text: 'When oligopolists ignore their interdependence, the firm’s demand curve becomes definite and output is found by MC = MR.',
    truth: true,
    reason: 'If rivals’ reactions are left out, nothing shifts the demand curve, so the ordinary rule for equilibrium can be applied.',
    mistake: 'Thought MC = MR can never be used for an oligopolist.',
    why: 'This is one of the approaches economists take to oligopoly.',
  },
  {
    text: 'In the Bertrand model, firms treat output as the variable they control.',
    truth: false,
    reason: 'In the Bertrand model the variable is price; output is the control variable in the Cournot model.',
    mistake: 'Swapped the Bertrand and Cournot models.',
    why: 'Bertrand firms set prices; Cournot firms set outputs.',
  },
  {
    text: 'A pure oligopoly sells differentiated products.',
    truth: false,
    reason: 'A pure oligopoly sells a homogeneous product; differentiated goods mark a differentiated oligopoly.',
    mistake: 'Mixed up pure and differentiated oligopoly.',
    why: 'Pure refers to a homogeneous product.',
  },
  {
    text: 'Monopsony means a single seller of a factor of production.',
    truth: false,
    reason: 'A monopsony has a single buyer; a single seller is a monopoly.',
    mistake: 'Mixed up the buyer’s side and the seller’s side.',
    why: 'The -psony words are about buyers.',
  },
  {
    text: 'Economic analysis gives one agreed price and output for every oligopoly.',
    truth: false,
    reason: 'Results depend on how rivals are assumed to behave, so there are several models with different outcomes.',
    mistake: 'Thought oligopoly has a single agreed solution.',
    why: 'Different assumptions about rivals give different outcomes.',
  },
];

export const tfOligopolyTemplate = tfStatementTemplate({
  name: 'tf-oligopoly',
  conceptId: 'c5',
  difficulty: 'medium',
  leads: [() => 'Consider this statement about market forms.', (c) => `${c.who} writes this in revision notes on market forms.`],
  statements: OLIGOPOLY_TF,
  hints: ['Check the exact word: few or many, buyers or sellers, price or output.'],
});

// ---------------------------------------------------------------- c6 medium: the kinked demand curve in words

export const KINKED_STATEMENTS: Statement[] = [
  {
    text: 'The firm’s demand curve has a kink at the prevailing price.',
    truth: true,
    reason: 'The curve is elastic above the prevailing price and inelastic below it, so its slope changes at that price.',
    mistake: 'Did not place the kink at the prevailing price.',
    why: 'The difference in rivals’ reactions begins at the prevailing price.',
  },
  {
    text: 'The firm expects rivals to match a price cut but not a price rise.',
    truth: true,
    reason: 'Rivals cut to keep their customers, but gain customers by holding their prices when the firm raises its own.',
    mistake: 'Reversed the assumed reactions of rivals.',
    why: 'Each rival acts to protect or increase its own sales.',
  },
  {
    text: 'The segment of demand above the prevailing price is relatively elastic.',
    truth: true,
    reason: 'If the firm raises its price and rivals do not follow, it loses a large part of its sales to them.',
    mistake: 'Took the upper segment for the inelastic one.',
    why: 'A rise that nobody follows sends buyers to the rivals.',
  },
  {
    text: 'The model explains why oligopoly prices stay sticky even when costs change.',
    truth: true,
    reason: 'The firm expects to gain little from a cut and lose much from a rise, so it keeps to the prevailing price.',
    mistake: 'Did not see that the model is about price rigidity.',
    why: 'Sticky prices are what the hypothesis sets out to explain.',
  },
  {
    text: 'The segment of demand below the prevailing price is highly elastic.',
    truth: false,
    reason: 'Rivals match the cut, so the firm gains very few extra sales; the lower segment is inelastic.',
    mistake: 'Took the lower segment for the elastic one.',
    why: 'A cut that everyone follows leaves market shares almost unchanged.',
  },
  {
    text: 'Rivals are expected to follow a price rise, so that all firms raise prices together.',
    truth: false,
    reason: 'Rivals are expected not to follow a rise, because they welcome the customers it sends to them.',
    mistake: 'Assumed rivals follow a rise.',
    why: 'The rivals gain by holding their prices.',
  },
  {
    text: 'A firm on a kinked demand curve changes its price often to gain market share.',
    truth: false,
    reason: 'The firm sees no gain in moving either way, so it keeps to the prevailing price for long periods.',
    mistake: 'Thought the kink leads to frequent price changes.',
    why: 'The model predicts rigid prices, not frequent changes.',
  },
  {
    text: 'The kinked demand curve shows how the prevailing price is first arrived at.',
    truth: false,
    reason: 'The model takes the prevailing price as given and explains why it stays there, not how it was reached.',
    mistake: 'Thought the model explains the level of the price.',
    why: 'It explains the rigidity of a price already in place.',
  },
];

export const kinkedStatementsTemplate = statementTemplate({
  name: 'kinked-statements',
  conceptId: 'c6',
  difficulty: 'medium',
  leads: [() => 'Think about the kinked demand curve of an oligopolist.', (c) => `${c.who} is explaining why a few big firms in ${c.town} seldom change their prices.`],
  statements: KINKED_STATEMENTS,
  hints: ['Ask what rivals do after a cut and after a rise, and what that does to the firm’s sales.'],
  keyTexts: ['The segment of demand below the prevailing price is highly elastic.'],
});

// ---------------------------------------------------------------- c6 medium: elasticity on each side of the kink

const pair = (upper: number, lower: number) => `Above the kink ${upper.toFixed(2)}; below the kink ${lower.toFixed(2)}`;

export const kinkedElasticitiesTemplate: Template<McqQuestion> = {
  ...mcqMeta('kinked-elasticities', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [firm] = rng.pick(RIVALS);
    const p0 = rng.step(100, 400, 20);
    const rise = rng.pick([5, 10]);
    const cut = rng.pick([5, 10]);
    const eUp = rng.pick([2, 2.5, 3, 4]);
    const eDown = rng.pick([0.2, 0.3, 0.4, 0.5, 0.6]);
    const q0 = rng.step(2000, 20000, 1000);
    const p1 = (p0 * (100 + rise)) / 100;
    const p2 = (p0 * (100 - cut)) / 100;
    const q1 = (q0 * (100 - eUp * rise)) / 100;
    const q2 = (q0 * (100 + eDown * cut)) / 100;
    if (![p1, p2, q1, q2].every((x) => Number.isInteger(x))) return null;
    const newBaseUp = ((q0 - q1) / q1) / ((p1 - p0) / p1);
    const newBaseDown = ((q2 - q0) / q2) / ((p0 - p2) / p2);
    return textMcq(rng, {
      prompt: rich(`${firm} sells ${count(q0)} units a month at the prevailing price of ${rupees(p0)}. It estimates its sales at a higher and a lower price, as in the table. What is the price elasticity of demand on each side of the kink?`, [
        table(
          ['Price', 'Monthly sales (units)'],
          [
            [rupees(p1), count(q1)],
            [rupees(p0), count(q0)],
            [rupees(p2), count(q2)],
          ],
        ),
      ]),
      conventions: [PERCENT_METHOD, TWO_DP, SALES_ESTIMATE],
      hints: ['Measure both moves from the prevailing price and quantity.', 'Elasticity = percentage change in quantity ÷ percentage change in price.'],
      working: [
        { title: 'Above the kink', text: `Quantity falls ${((q0 - q1) / q0 * 100).toFixed(2)}% for a ${rise}% rise in price: ${eUp.toFixed(2)}` },
        { title: 'Below the kink', text: `Quantity rises ${((q2 - q0) / q0 * 100).toFixed(2)}% for a ${cut}% cut in price: ${eDown.toFixed(2)}` },
      ],
      explanation: `Demand is elastic above the prevailing price (${eUp.toFixed(2)}), where rivals do not follow, and inelastic below it (${eDown.toFixed(2)}), where they do.`,
      correct: pair(eUp, eDown),
      errors: [
        err(pair(eDown, eUp), 'Swapped the two segments.', 'Sales fall sharply after a rise, so the upper segment is the elastic one.', true),
        err(pair(roundTo(newBaseUp, 2), roundTo(newBaseDown, 2)), 'Measured the changes from the new price and quantity.', 'The moves start from the prevailing price, so the prevailing figures are the base.'),
        err(pair(roundTo(1 / eUp, 2), roundTo(1 / eDown, 2)), 'Divided the price change by the quantity change.', 'Elasticity puts the change in quantity on top.'),
      ],
    });
  }),
  verify(q) {
    const [p1, q1] = rowNumbers(q, 0) as [number, number];
    const [p0, q0] = rowNumbers(q, 1) as [number, number];
    const [p2, q2] = rowNumbers(q, 2) as [number, number];
    const up = ((q0 - q1) * p0) / ((p1 - p0) * q0);
    const down = ((q2 - q0) * p0) / ((p0 - p2) * q0);
    return answerText(q) === pair(roundTo(up, 2), roundTo(down, 2)) && up > 1 && down < 1;
  },
};

// ---------------------------------------------------------------- c6 complex: a rise in cost leaves the price alone

export const kinkedCostChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('kinked-cost-change', 'c6', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const [firm] = rng.pick(RIVALS);
    const p0 = rng.step(100, 300, 20);
    const gap = rng.pick([10, 20]);
    const q0 = rng.step(2000, 10000, 500);
    const q1 = q0 - rng.step(800, Math.floor(q0 / 2), 100);
    const q2 = q0 + rng.step(100, Math.floor(q0 / 8) + 100, 100);
    const c1 = p0 - rng.step(30, 60, 10);
    const c2 = c1 + rng.pick([5, 8, 10, 12]);
    const prices = [p0 + gap, p0, p0 - gap];
    const sales = [q1, q0, q2];
    const profitAt = (c: number) => prices.map((p, i) => (p - c) * (sales[i] as number));
    if (c1 <= 0 || bestAt(profitAt(c1)) !== 1 || bestAt(profitAt(c2)) !== 1) return null;
    // The schedule must be kinked as taught: elastic above the prevailing price, inelastic below it, and no price below cost.
    const upper = ((q0 - q1) * p0) / (q0 * gap);
    const lower = ((q2 - q0) * p0) / (q0 * gap);
    if (upper <= 1 || lower >= 1 || c2 >= p0 - gap) return null;
    const hi = rupees(p0 + gap);
    const mid = rupees(p0);
    const lo = rupees(p0 - gap);
    const shown = (c: number) => prices.map((p, i) => `${rupees(p)}: ${rupees(profitAt(c)[i] as number)}`).join('; ');
    return textMcq(rng, {
      prompt: rich(`${firm}’s cost per unit rises from ${rupees(c1)} to ${rupees(c2)}. The table shows what the firm expects to sell at each price it could charge. Which price gives it the highest profit, before and after the rise in cost?`, [
        table(
          ['Price', 'Monthly sales (units)'],
          prices.map((p, i) => [rupees(p), count(sales[i] as number)]),
        ),
      ]),
      conventions: [SALES_ESTIMATE, CONSTANT_COST],
      hints: ['Profit at each price is (price − cost per unit) × sales.', 'Work out all three profits twice: once at each cost.'],
      working: [
        { title: `At cost ${rupees(c1)}`, text: shown(c1) },
        { title: `At cost ${rupees(c2)}`, text: shown(c2) },
      ],
      explanation: `${mid} gives the highest profit both before and after, so the firm keeps its price: this is the price rigidity the kinked demand curve explains.`,
      correct: `${mid} both before and after`,
      errors: [
        err(`${mid} before and ${hi} after`, 'Passed the rise in cost on in a higher price.', 'Rivals do not follow a rise, so the sales lost cost more than the higher margin brings in.', true),
        err(`${hi} both before and after`, 'Looked only at the margin per unit.', 'The highest price has the widest margin, but sales are far lower there.'),
        err(`${lo} both before and after`, 'Looked only at the units sold.', 'Rivals match a cut, so sales rise little while the margin on every unit falls.'),
        err(`${mid} before and ${lo} after`, 'Cut the price to win extra sales when the margin narrowed.', 'A cut narrows the margin further and rivals match it.'),
      ],
    });
  }),
  verify(q) {
    const prices = column(q, 0);
    const sales = column(q, 1);
    const [c1, c2] = rupeesIn(q.prompt.text) as [number, number];
    const best = (c: number) => bestAt(prices.map((p, i) => (p - c) * (sales[i] as number)));
    const a = best(c1);
    const b = best(c2);
    return a !== null && a === b && answerText(q) === `${rupees(prices[a] as number)} both before and after`;
  },
};

// ---------------------------------------------------------------- c7 medium: cartels in words

export const CARTEL_STATEMENTS: Statement[] = [
  {
    text: 'A cartel is a group of firms that explicitly agree to coordinate their activities.',
    truth: true,
    reason: 'The members agree explicitly on matters such as price and output, in order to act together.',
    mistake: 'Did not recognise an explicit agreement between firms as a cartel.',
    why: 'Explicit agreement is what defines a cartel.',
  },
  {
    text: 'Colluding firms act like a single monopoly and aim to maximise their joint profit.',
    truth: true,
    reason: 'They fix price and output together and share the profit, market or output as agreed.',
    mistake: 'Thought each member still aims at its own price.',
    why: 'The point of the agreement is the highest profit for the group.',
  },
  {
    text: 'Cartels are often formed in industries with a few firms of similar size.',
    truth: true,
    reason: 'A few similar firms find it easier to agree; a dominant firm among many small ones is more likely to lead on price.',
    mistake: 'Did not connect cartels with a few firms of similar size.',
    why: 'Similar firms have similar interests and can reach an agreement.',
  },
  {
    text: 'A cartel’s market power is greatest when the members stick to the agreement and demand for the product is inelastic.',
    truth: true,
    reason: 'Restricting output then raises the price sharply, and loyal members keep that output restricted.',
    mistake: 'Did not connect a cartel’s power with inelastic demand and loyal members.',
    why: 'Buyers who cannot do without the product pay the higher price.',
  },
  {
    text: 'Collusion and cartels are generally treated as legal, because they make markets more competitive.',
    truth: false,
    reason: 'Collusion is generally considered illegal, because it restricts trade and creates conditions close to monopoly.',
    mistake: 'Thought collusion helps competition.',
    why: 'A cartel reduces competition among its members.',
  },
  {
    text: 'Most cartels include every producer of the product.',
    truth: false,
    reason: 'Most cartels have only a subset of the producers in the market.',
    mistake: 'Thought a cartel must include all the producers.',
    why: 'Producers outside the agreement usually remain.',
  },
  {
    text: 'A cartel raises its members’ joint profit by expanding output as far as possible.',
    truth: false,
    reason: 'A cartel restricts output to keep the price high, as a monopoly does.',
    mistake: 'Thought a cartel gains by producing more.',
    why: 'Higher profit comes from the higher price that lower output brings.',
  },
  {
    text: 'Under a cartel, each member chooses its price without regard to the others.',
    truth: false,
    reason: 'Choosing independently is competitive oligopoly; cartel members fix price or output together.',
    mistake: 'Mixed up collusive and competitive oligopoly.',
    why: 'Independent pricing is the opposite of collusion.',
  },
];

export const cartelStatementsTemplate = statementTemplate({
  name: 'cartel-statements',
  conceptId: 'c7',
  difficulty: 'medium',
  version: 2,
  leads: [() => 'Think about firms that collude.', (c) => `${c.who} reads about producers who agree on prices among themselves.`],
  statements: CARTEL_STATEMENTS,
  hints: ['A cartel behaves like one monopoly: it restricts output to hold the price up.'],
  keyTexts: ['A cartel raises its members’ joint profit by expanding output as far as possible.'],
});

// ---------------------------------------------------------------- c7 complex: a member's share of the joint profit

const SHARES: [number, number[]][] = [
  [3, [50, 30, 20]],
  [3, [40, 35, 25]],
  [4, [40, 30, 20, 10]],
  [4, [35, 30, 25, 10]],
];
const MEMBER_NAMES = ['Alpha Chemicals', 'Bharat Chemicals', 'Chola Chemicals', 'Doab Chemicals'] as const;

export const cartelQuotaTemplate: Template<McqQuestion> = {
  ...mcqMeta('cartel-quota-profit', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [n, shares] = rng.pick(SHARES);
    const who = rng.int(0, n - 1);
    const share = shares[who] as number;
    const member = MEMBER_NAMES[who] as string;
    const c = rng.step(20, 60, 5);
    const g = rng.pick([10, 15, 20]);
    const p0 = c + rng.pick([10, 20, 25, 30]);
    const b = rng.pick([300, 400, 500, 600, 800, 1000]);
    const a = b * rng.pick([7, 8, 9, 10]);
    const prices = [0, 1, 2, 3, 4, 5].map((i) => p0 + i * g);
    const qs = prices.map((_, i) => a - b * i);
    if ((qs[5] as number) <= 0) return null;
    const joint = prices.map((p, i) => (p - c) * (qs[i] as number));
    const revenue = prices.map((p, i) => p * (qs[i] as number));
    const best = bestAt(joint);
    const trBest = bestAt(revenue);
    if (best === null || trBest === null || trBest === best || best === 5) return null;
    const j = joint[best] as number;
    const answer = (j * share) / 100;
    return numericMcq(rng, {
      prompt: rich(`${n === 3 ? 'Three' : 'Four'} chemical makers form a cartel with quotas of ${shares.map((s, i) => `${MEMBER_NAMES[i]} ${s}%`).join(', ')}. The table shows the market’s demand. Each member’s cost is ${rupees(c)} per unit. The cartel sets the price that maximises joint profit, and each member keeps the profit on its quota. What is the profit of ${member}?`, [
        table(
          ['Price', 'Market demand (units)'],
          prices.map((p, i) => [rupees(p), count(qs[i] as number)]),
        ),
      ]),
      conventions: [CONSTANT_COST, SAME_PERIOD],
      hints: ['Joint profit at each price is (price − cost) × market demand.', 'Take the member’s quota share of the largest joint profit.'],
      working: [
        { title: 'Joint profit', text: prices.map((p, i) => `${rupees(p)}: ${rupees(joint[i] as number)}`).join('; ') },
        { title: 'Best price', text: `Joint profit is highest at ${rupees(prices[best] as number)}, at ${rupees(j)}.` },
        { title: 'Member’s share', text: `${share}% of ${rupees(j)} = ${rupees(answer)}` },
      ],
      explanation: `The cartel behaves like one monopoly and charges ${rupees(prices[best] as number)}; ${member} keeps ${share}% of the joint profit, ${rupees(answer)}.`,
      answer,
      format: RUPEES,
      errors: [
        err(j / n, 'Shared the joint profit equally among the members.', 'The profit follows the quotas, which are not equal.', true),
        err(((joint[trBest] as number) * share) / 100, 'Chose the price with the highest total revenue.', 'A cartel maximises joint profit, which depends on cost as well as revenue.'),
        err(((revenue[best] as number) * share) / 100, 'Left out the cost per unit.', 'Profit is revenue less cost.'),
        err(j, 'Gave the whole cartel’s profit.', 'The member keeps only the profit on its quota.'),
        err(((joint[0] as number) * share) / 100, 'Chose the lowest price, to sell the most.', 'The cartel restricts output to raise the price.'),
      ],
    });
  }),
  verify(q) {
    const prices = column(q, 0);
    const demand = column(q, 1);
    const cost = rupeesIn(q.prompt.text)[0] as number;
    const profit = prices.map((p, i) => p * (demand[i] as number) - cost * (demand[i] as number));
    const best = bestAt(profit);
    const member = /What is the profit of (.+)\?$/.exec(q.prompt.text)?.[1] ?? '';
    const share = Number(new RegExp(`${member} (\\d+)%`).exec(q.prompt.text)?.[1]);
    return best !== null && shows(q, ((profit[best] as number) * share) / 100);
  },
};

// ---------------------------------------------------------------- c8 easy: the kinds of leader

export const LEADERS: Category[] = [
  {
    name: 'Price leadership by a dominant firm',
    meaning: 'one large firm accepts the many small firms around it and sets the price that suits it best, allowing for what they will do',
    confused: 'Barometric price leadership',
    scenes: [
      'One very large steel maker holds most of the market, with many small mills around it. It accepts these mills, allows for what they will sell, and sets the price that maximises its own profit.',
      'A giant dairy supplies most of the state, and many small dairies sell around it. It lets them be, allows for their sales and fixes the price itself.',
    ],
  },
  {
    name: 'Price leadership by a low-cost firm',
    meaning: 'the firm with the lowest costs sets the price, at a level that leaves some profit for its followers',
    confused: 'Price leadership by a dominant firm',
    scenes: [
      'Among the tile makers of a region, one firm’s costs are clearly the lowest. It sets a price that still leaves the costlier firms some profit, and they adopt it.',
      'A paper mill with the cheapest process in the industry announces a price that its costlier rivals can live with, and they accept it.',
    ],
  },
  {
    name: 'Barometric price leadership',
    meaning: 'an experienced and respected firm reads market conditions and changes the price in the interest of all the firms',
    confused: 'Price leadership by a low-cost firm',
    scenes: [
      'The oldest firm in an industry is respected for its judgement. It studies demand, costs and competition, announces a change of price that suits the whole industry, and the others go along.',
      'Firms in a trade watch one long-established, experienced company. When it judges that market conditions call for a new price, the rest accept its reading.',
    ],
  },
  {
    name: 'Cartel',
    meaning: 'firms explicitly agree to coordinate their prices or output',
    confused: 'Barometric price leadership',
    scenes: [
      'Five glass makers of similar size sign an agreement that fixes a common price and each firm’s share of output.',
      'The few producers of a mineral meet and formally agree how much each will produce, so that the price stays high.',
    ],
  },
];

export const leaderKindTemplate = categoryTemplate({
  name: 'leader-kind',
  conceptId: 'c8',
  difficulty: 'easy',
  version: 2,
  categories: LEADERS,
  ask: 'Which arrangement does this describe?',
  hint: 'Ask why the others follow: its size, its low costs, its judgement, or a formal agreement.',
});

// ---------------------------------------------------------------- c8 medium and complex: the dominant firm and its fringe

interface Fringe {
  prices: number[];
  market: number[];
  fringe: number[];
}

function fringeSchedule(rng: Parameters<Template['generate']>[0]): Fringe {
  const step = rng.pick([5, 10]);
  const p0 = rng.step(40, 120, 10);
  const prices = [0, 1, 2, 3, 4].map((i) => p0 + i * step);
  const m0 = rng.step(8000, 20000, 1000);
  const mFall = rng.step(500, 1200, 100);
  const f0 = rng.step(500, 2000, 100);
  const fRise = rng.step(300, 900, 100);
  return { prices, market: prices.map((_, i) => m0 - mFall * i), fringe: prices.map((_, i) => f0 + fRise * i) };
}

const fringeTable = (s: Fringe) =>
  table(
    ['Price', 'Market demand (units)', 'Fringe firms’ supply (units)'],
    s.prices.map((p, i) => [rupees(p), count(s.market[i] as number), count(s.fringe[i] as number)]),
  );

const FRINGE_RULE = 'The small firms sell what the table shows at the price the leader sets; the leader supplies the rest of market demand.';

export const fringeSalesTemplate: Template<McqQuestion> = {
  ...mcqMeta('fringe-sales', 'c8', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = fringeSchedule(rng);
    const i = rng.int(1, 3);
    const d = s.market[i] as number;
    const f = s.fringe[i] as number;
    const left = d - f;
    if (s.market.some((m, r) => m <= (s.fringe[r] as number))) return null;
    return numericMcq(rng, {
      prompt: rich(`One large firm leads a market in which many small firms also sell. It sets the price at ${rupees(s.prices[i] as number)}. Using the table, how many units will the leader sell?`, [fringeTable(s)]),
      conventions: [FRINGE_RULE],
      hints: ['Find the row for the leader’s price.', 'The leader sells what the small firms do not supply.'],
      working: [{ title: 'Leader’s sales', text: `${count(d)} − ${count(f)} = ${count(left)} units` }],
      explanation: `At ${rupees(s.prices[i] as number)} the market buys ${count(d)} units and the small firms supply ${count(f)}, leaving ${count(left)} units for the leader.`,
      answer: left,
      format: UNITS,
      errors: [
        err(d, 'Gave the whole market demand as the leader’s sales.', 'The small firms supply part of the market.', true),
        err(f, 'Gave the small firms’ supply.', 'That is what the leader does not sell.'),
        err(d + f, 'Added the small firms’ supply to market demand.', 'Their supply is part of what the market buys, so it comes off.'),
        err((s.market[i + 1] as number) - (s.fringe[i + 1] as number), 'Read the row for the next higher price.', 'Use the row for the price the leader has set.'),
        err((s.market[i - 1] as number) - (s.fringe[i - 1] as number), 'Read the row for the next lower price.', 'Use the row for the price the leader has set.'),
      ],
    });
  }),
  verify(q) {
    const price = rupeesIn(q.prompt.text)[0] as number;
    const row = column(q, 0).indexOf(price);
    return row >= 0 && shows(q, (column(q, 1)[row] as number) - (column(q, 2)[row] as number));
  },
};

export const leaderBestPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('leader-best-price', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = fringeSchedule(rng);
    const c = (s.prices[0] as number) - rng.step(5, 30, 5);
    if (c <= 0) return null;
    const left = s.market.map((d, i) => d - (s.fringe[i] as number));
    if (Math.min(...left) <= 0) return null;
    const profit = left.map((l, i) => l * ((s.prices[i] as number) - c));
    const best = bestAt(profit);
    const byRevenue = bestAt(left.map((l, i) => l * (s.prices[i] as number)));
    if (best === null || byRevenue === null || best === 0 || best === 4) return null;
    const p = s.prices[best] as number;
    const q = left[best] as number;
    const answer = profit[best] as number;
    return numericMcq(rng, {
      prompt: rich(`A dominant firm accepts the many small firms around it and sets the price that maximises its own profit. Its cost is ${rupees(c)} per unit. Using the table, what profit does it earn at its best price?`, [fringeTable(s)]),
      conventions: [FRINGE_RULE, CONSTANT_COST],
      hints: ['At each price, the leader’s sales are market demand less the small firms’ supply.', 'Multiply those sales by (price − cost) and take the largest.'],
      working: [
        { title: 'Profit at each price', text: s.prices.map((x, i) => `${rupees(x)}: ${count(left[i] as number)} × ${rupees(x - c)} = ${rupees(profit[i] as number)}`).join('; ') },
        { title: 'Best price', text: `Profit is highest at ${rupees(p)}.` },
      ],
      explanation: `The firm allows for the small firms: at ${rupees(p)} it sells ${count(q)} units at a margin of ${rupees(p - c)}, for a profit of ${rupees(answer)}.`,
      answer,
      format: RUPEES,
      errors: [
        err((s.market[best] as number) * (p - c), 'Counted the whole market as the leader’s sales.', 'The small firms supply part of the market, so the leader sells only the rest.', true),
        err(q * p, 'Left out the cost per unit.', 'That is the leader’s revenue, not its profit.'),
        err((s.fringe[best] as number) * (p - c), 'Used the small firms’ supply as the leader’s sales.', 'The small firms’ sales are not the leader’s.'),
        err(profit[byRevenue] as number, 'Chose the price with the highest revenue for the leader.', 'The firm maximises profit, which depends on its cost as well.'),
        err(profit[4] as number, 'Chose the highest price in the table.', 'A higher price lets the small firms supply more and leaves the leader fewer sales.'),
        err(profit[0] as number, 'Chose the lowest price in the table.', 'A low price gives a thin margin on each unit.'),
      ],
    });
  }),
  verify(q) {
    const prices = column(q, 0);
    const market = column(q, 1);
    const fringe = column(q, 2);
    const cost = rupeesIn(q.prompt.text)[0] as number;
    const profit = prices.map((p, i) => ((market[i] as number) - (fringe[i] as number)) * (p - cost));
    const best = bestAt(profit);
    return best !== null && shows(q, profit[best] as number);
  },
};
