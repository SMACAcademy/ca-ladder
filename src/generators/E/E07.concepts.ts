/**
 * E07 cost concepts: explicit, implicit and economic costs with normal profit (c1), the pairs of cost
 * concepts with opportunity and sunk costs (c2), and fixed, variable, semi-variable and stair-step
 * costs with the short and long run (c3). The key confusions are stopping at the accounting figure,
 * adding up every rejected alternative, and counting a sunk cost in a decision.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  NORMAL_RETURN,
  RUPEES,
  answerText,
  categoryTemplate,
  count,
  err,
  firm,
  mcqMeta,
  numericMcq,
  person,
  pickTemplate,
  readNumber,
  rupeesIn,
  shows,
  termTemplate,
  textMcq,
  tfStatementTemplate,
  withRetries,
  type Category,
  type McqBody,
  type Sided,
  type Statement,
  type Term,
} from './E07.shared';

const rs = (n: number) => `₹ ${count(n)}`;

// ---------------------------------------------------------------- c1 easy: explicit or implicit

export const EXPLICIT = 'Explicit cost';
export const IMPLICIT = 'Implicit cost';

export const EXPLICIT_ITEMS: Sided[] = [
  { text: 'Wages paid to the workers on the shop floor', side: EXPLICIT, why: 'Cash goes to people outside the firm, so it is an explicit cost.', mistake: 'Took a cash payment for an implicit cost.' },
  { text: 'Rent paid to the landlord of a hired godown', side: EXPLICIT, why: 'The rent is paid to an outsider and recorded in the accounts, so it is an explicit cost.', mistake: 'Took rent paid to an outsider for an implicit cost.', trap: true },
  { text: 'Interest paid to a bank on a business loan', side: EXPLICIT, why: 'Interest on borrowed money is a cash payment to a lender, so it is an explicit cost.', mistake: 'Took interest paid to a bank for the interest forgone on the owner’s own money.', trap: true },
  { text: 'The bill for raw materials bought this month', side: EXPLICIT, why: 'A payment to a supplier is an explicit cost.', mistake: 'Took a supplier’s bill for an implicit cost.' },
  { text: 'Charges paid for fuel and power', side: EXPLICIT, why: 'A payment to a supplier of fuel and power is an explicit cost.', mistake: 'Took a cash payment for an implicit cost.' },
  { text: 'The salary the owner could earn by working for another firm', side: IMPLICIT, why: 'Nothing is paid out, but the owner gives up that salary, so it is an implicit cost.', mistake: 'Thought a cost needs a cash payment.', trap: true },
  { text: 'The interest the owner’s own capital would earn in its next best use', side: IMPLICIT, why: 'The owner’s money earns nothing separately in the business, so the interest forgone is an implicit cost.', mistake: 'Took interest forgone for interest paid.', trap: true },
  { text: 'The rent the owner’s own building could fetch if let out', side: IMPLICIT, why: 'The firm pays no rent for it, but the rent given up is an implicit cost.', mistake: 'Thought the use of an owned building costs nothing.' },
  { text: 'The normal profit the owner needs to stay in this line of business', side: IMPLICIT, why: 'Normal profit is part of implicit cost: it is what the owner’s resources could earn elsewhere.', mistake: 'Thought normal profit lies outside cost.' },
];

export const explicitOrImplicitTemplate = pickTemplate({
  name: 'explicit-or-implicit',
  conceptId: 'c1',
  difficulty: 'easy',
  asks: { [EXPLICIT]: 'Which of these is an explicit cost?', [IMPLICIT]: 'Which of these is an implicit cost?' },
  leads: [
    (rng) => `${person(rng)} is listing the costs of a small business.`,
    (rng) => `${firm(rng)} is owned and run by one person.`,
    () => 'A proprietor sorts the costs of the business into two lists.',
  ],
  items: EXPLICIT_ITEMS,
  hints: ['Explicit costs are payments to outsiders. Implicit costs are what the owner’s own resources could have earned elsewhere.'],
});

// ---------------------------------------------------------------- c2 easy: terms

export const COST_TERMS: Term[] = [
  { term: 'Outlay cost', definition: 'An actual spending of funds, such as wages, materials or rent, recorded in the accounts.', confused: 'Opportunity cost' },
  { term: 'Opportunity cost', definition: 'The value of the next best alternative given up by choosing an action; in general it is not recorded in the accounts.', confused: 'Outlay cost' },
  { term: 'Direct cost', definition: 'A cost that can be readily traced to a particular product, process or plant.', confused: 'Indirect cost' },
  { term: 'Indirect cost', definition: 'A cost that cannot be easily traced to one product or process, such as a common cost that benefits all products.', confused: 'Direct cost' },
  { term: 'Incremental cost', definition: 'The additional cost a firm takes on as a result of a business decision.', confused: 'Sunk cost' },
  { term: 'Sunk cost', definition: 'A cost already incurred once and for all, which cannot be recovered or reversed.', confused: 'Incremental cost' },
  { term: 'Historical cost', definition: 'The cost actually incurred in the past to acquire an asset.', confused: 'Replacement cost' },
  { term: 'Replacement cost', definition: 'The money that has to be spent now to replace an old asset.', confused: 'Historical cost' },
  { term: 'Private cost', definition: 'The cost actually incurred or provided for by a firm, whether explicit or implicit.', confused: 'Social cost' },
  { term: 'Social cost', definition: 'The total cost that society bears for a business activity: private cost plus external cost.', confused: 'Private cost' },
];

export const costTermTemplate = termTemplate({
  name: 'cost-term',
  conceptId: 'c2',
  difficulty: 'easy',
  terms: COST_TERMS,
  noun: 'cost concept',
  hint: 'Each pair turns on one question: was money spent, can it be traced, is it still to come, is it old or new, and who bears it?',
});

// ---------------------------------------------------------------- c2 medium: which cost is in the scene?

export const COST_SCENES: Category[] = [
  {
    name: 'Sunk cost',
    meaning: 'already incurred once and for all, and it cannot be recovered whatever the firm decides now.',
    confused: 'Incremental cost',
    alsoFits: ['Historical cost'],
    scenes: [
      'A soap maker spent ₹ 6,00,000 on a television campaign last year. The money cannot be got back, whatever the firm does next.',
      'A drug company paid for three years of research on a formula that it has now dropped. None of that spending can be recovered.',
      'A shipping firm built a jetty that has no other use and no buyer. The money that went into it is gone.',
    ],
  },
  {
    name: 'Incremental cost',
    meaning: 'the additional cost that comes from a business decision.',
    confused: 'Sunk cost',
    alsoFits: ['Replacement cost'],
    scenes: [
      'A garment unit is deciding whether to add a night shift. It adds up the extra wages, power and supervision that the shift alone would bring.',
      'A bakery is thinking of launching a range of cakes. It works out the additional spending the new line would cause.',
      'A courier firm wants to know what its costs would go up by if it took on a large new client.',
    ],
  },
  {
    name: 'Opportunity cost',
    meaning: 'the value of the next best alternative that was given up.',
    confused: 'Incremental cost',
    scenes: [
      'A restaurant owner houses the kitchen staff in a spare flat, and gives up the ₹ 25,000 a month it could have been let for.',
      'A farmer grows turmeric on a plot that could otherwise have earned ₹ 90,000 under sugarcane, the best other crop.',
      'A consultant spends a day on a free workshop and turns down the best paying assignment on offer for that day.',
    ],
  },
  {
    name: 'Historical cost',
    meaning: 'what was actually paid in the past to acquire the asset.',
    confused: 'Replacement cost',
    alsoFits: ['Sunk cost'],
    scenes: [
      'The accounts of a printing press carry its machine at ₹ 12,00,000, the price paid for it in 2017.',
      'A hospital values its scanner at what it paid the supplier nine years ago.',
    ],
  },
  {
    name: 'Replacement cost',
    meaning: 'what has to be spent now to replace the old asset.',
    confused: 'Historical cost',
    alsoFits: ['Incremental cost'],
    scenes: [
      'A taxi operator checks what the same model of car would cost if bought today in place of the worn-out one.',
      'A press owner finds that a new machine to take the place of the old one would now cost ₹ 19,00,000.',
    ],
  },
  {
    name: 'Social cost',
    meaning: 'the total cost borne by society: the firm’s private cost plus the external cost.',
    confused: 'Indirect cost',
    scenes: [
      'A tannery’s own costs are ₹ 40 lakh a year, and its waste adds a further ₹ 15 lakh of damage to the river and to the farms downstream. All of it taken together is the cost that matters here.',
      'A cement plant’s spending is added to the harm its dust does to nearby villages, to measure what its output really costs the community.',
    ],
  },
  {
    name: 'Direct cost',
    meaning: 'readily traced to a particular product, process or plant.',
    confused: 'Indirect cost',
    scenes: [
      'A tailoring unit can say exactly how many metres of cloth went into each batch of shirts.',
      'A furniture maker records the teak used for each order of tables against that order.',
    ],
  },
  {
    name: 'Indirect cost',
    meaning: 'not easily traced to one product, because it serves several together.',
    confused: 'Direct cost',
    scenes: [
      'A factory making three products pays one security contract for the whole site, and cannot say how much of it belongs to each product.',
      'A food company’s head office serves all its brands, and its cost has to be shared out among them.',
    ],
  },
];

export const costSceneTemplate = categoryTemplate({
  name: 'cost-concept-in-a-scene',
  conceptId: 'c2',
  difficulty: 'medium',
  categories: COST_SCENES,
  ask: 'Which cost concept does this show best?',
  hint: 'Ask whether the money is gone, still to come, given up, old, new, traceable, or borne by others.',
});

// ---------------------------------------------------------------- c3 easy: fixed or variable

export const FIXED = 'Fixed cost';
export const VARIABLE = 'Variable cost';

export const FIXED_VARIABLE_ITEMS: Sided[] = [
  { text: 'Rent of the factory building under a yearly contract', side: FIXED, why: 'The contract rent is the same whatever the output, so it is a fixed cost.', mistake: 'Thought the factory’s rent changes with output.' },
  { text: 'Insurance premium on the plant', side: FIXED, why: 'The premium does not change with output in the short run.', mistake: 'Took a charge for the plant for a charge on output.' },
  { text: 'Salary of the works manager', side: FIXED, why: 'The manager is paid the same at any level of output in the short run.', mistake: 'Took every wage or salary to be variable.', trap: true },
  { text: 'Wages of the watchman', side: FIXED, why: 'The watchman is paid the same whatever the output, so this is a fixed cost even though it is a wage.', mistake: 'Took every wage or salary to be variable.', trap: true },
  { text: 'Interest on a loan taken in earlier years', side: FIXED, why: 'The interest has to be paid at any output, so it is a fixed cost.', mistake: 'Thought interest moves with output.' },
  { text: 'Wages of casual labourers hired by the day', side: VARIABLE, why: 'More output needs more casual labour, so this cost rises with output.', mistake: 'Thought all labour costs are fixed.', trap: true },
  { text: 'Cost of the raw materials used', side: VARIABLE, why: 'Material used rises with output, so this is a variable cost.', mistake: 'Took raw material for a fixed cost.' },
  { text: 'Fuel used in the furnaces', side: VARIABLE, why: 'Fuel used rises with output, so this is a variable cost.', mistake: 'Took fuel for a fixed cost.' },
  { text: 'Freight on the goods dispatched', side: VARIABLE, why: 'More goods sent means more freight, so this is a variable cost.', mistake: 'Took freight for a fixed cost.' },
];

export const fixedOrVariableTemplate = pickTemplate({
  name: 'fixed-or-variable',
  conceptId: 'c3',
  difficulty: 'easy',
  asks: { [FIXED]: 'Which of these is a fixed cost in the short run?', [VARIABLE]: 'Which of these is a variable cost in the short run?' },
  leads: [(rng) => `${firm(rng)} is sorting its monthly costs.`, (rng) => `${person(rng)} is reading the cost statement of a factory.`, () => 'A factory’s monthly costs include the four items below.'],
  items: FIXED_VARIABLE_ITEMS,
  hints: ['Ask what happens to the cost if output doubles next month. A fixed cost stays where it is; a variable cost goes up.'],
});

// ---------------------------------------------------------------- c3 medium: how does the cost behave?

export const BEHAVIOURS: Category[] = [
  {
    name: 'Fixed cost',
    meaning: 'the same amount at every output, within the capacity of the plant.',
    confused: 'Stair-step cost',
    scenes: [
      'A dairy pays ₹ 75,000 a month for its premises, whether it packs 2,000 litres a day or 9,000.',
      'A mill pays the same yearly premium on its building at every level of output.',
    ],
  },
  {
    name: 'Variable cost',
    meaning: 'zero at no output, and rising as output rises.',
    confused: 'Semi-variable cost',
    scenes: [
      'A box maker pays for cardboard by the sheet. It buys none in a month with no orders, and more in every busier month.',
      'A printer pays only for the paper and ink used, and that bill grows with every extra job.',
    ],
  },
  {
    name: 'Semi-variable cost',
    meaning: 'partly fixed and partly variable: a set charge plus an amount that moves with use.',
    confused: 'Stair-step cost',
    scenes: [
      'A transport firm hires a forklift for a set ₹ 8,000 a month, plus a charge for each hour it runs.',
      'A courier firm pays a set monthly rent for each van, plus a charge for every kilometre driven.',
      'A factory’s water bill has a set connection charge, plus a rate for each kilolitre used.',
    ],
  },
  {
    name: 'Stair-step cost',
    meaning: 'constant over a range of output, then a sudden jump to a higher level once output crosses a limit.',
    confused: 'Semi-variable cost',
    scenes: [
      'A coaching centre has one instructor for up to 40 students. The 41st student means a second instructor, and the salary bill jumps.',
      'A call centre adds one team leader for every 30 operators, so its supervision cost stays flat and then leaps.',
      'A warehouse rents one more storage bay each time its stock crosses a set level, and the rent stays the same until the next bay is needed.',
    ],
  },
];

export const behaviourTemplate = categoryTemplate({
  name: 'cost-behaviour-scene',
  conceptId: 'c3',
  difficulty: 'medium',
  categories: BEHAVIOURS,
  ask: 'How does this cost behave as output changes?',
  hint: 'Picture the cost as output grows: flat, a steady rise from zero, a fixed part plus a rise, or flat stretches with sudden jumps.',
});

// ---------------------------------------------------------------- c3 medium: true or false

export const SHORT_LONG_TF: Statement[] = [
  { text: 'In the long run, every cost of the firm is a variable cost.', truth: true, reason: 'All factors can be changed in the long run, so no cost stays fixed.', mistake: 'Thought some factors stay fixed even in the long run.', why: 'The long run is defined as the period in which all factors can be varied.' },
  { text: 'A cost function gives the relation between cost and its determinants, and it is obtained from the production function and the market supply of inputs.', truth: true, reason: 'Output needs inputs, as the production function shows, and input prices turn those inputs into money.', mistake: 'Thought a cost function has no link to production.', why: 'Costs are the money value of the inputs that the production function calls for.' },
  { text: 'A fixed cost has to be borne even if the firm stops production for a short time but stays in business.', truth: true, reason: 'A fixed cost can be avoided only when operations are closed down completely.', mistake: 'Thought stopping work for a while ends fixed costs.', why: 'Contracts for rent, insurance and salaries continue while the firm stays in business.' },
  { text: 'Fixed costs stay the same only within a capacity level; they change with the size of the plant.', truth: true, reason: 'A fixed cost does not vary with output within a capacity, but a larger plant brings larger fixed costs.', mistake: 'Thought a fixed cost can never change.', why: 'Fixed costs are a function of capacity, not of output.' },
  { text: 'The short run is any period of less than one year.', truth: false, reason: 'The short run is defined by at least one fixed factor, not by a length of time on the calendar.', mistake: 'Thought the short run is a set number of months.', why: 'What separates the short run from the long run is whether all factors can be varied.' },
  { text: 'In the short run, a firm can change the size of its plant to suit any output.', truth: false, reason: 'Plant is a fixed factor in the short run, so output changes only through the variable factors.', mistake: 'Mixed up the short run with the long run.', why: 'A plant takes time to build or install, so it can be changed only in the long run.' },
  { text: 'A firm that shuts down for a short period keeps paying its variable costs.', truth: false, reason: 'With no output the firm uses no variable factors, so it has no variable cost; fixed costs continue.', mistake: 'Swapped fixed and variable costs in a shutdown.', why: 'Variable costs are zero at zero output.' },
  { text: 'A cost function shows how inputs turn into physical output.', truth: false, reason: 'That is the production function; a cost function relates cost to output and its other determinants.', mistake: 'Mixed up the cost function with the production function.', why: 'The production function is in physical terms; the cost function is in money terms.' },
];

export const tfShortLongTemplate = tfStatementTemplate({
  name: 'tf-short-and-long-run',
  conceptId: 'c3',
  difficulty: 'medium',
  leads: [(rng) => `${person(rng)} writes this in revision notes on cost.`, () => 'Read this statement about costs.'],
  statements: SHORT_LONG_TF,
  hints: ['Ask which factors can change in the period being talked about, and whether the statement is about money cost or physical output.'],
});

// ---------------------------------------------------------------- c1 medium: economic profit

/** The statement behind both profit templates: revenue, four paid items, and the owner's resources. */
function businessFacts(rng: Parameters<Template['generate']>[0]) {
  const wages = rng.step(240000, 900000, 20000);
  const materials = rng.step(300000, 1200000, 20000);
  const rent = rng.step(60000, 300000, 10000);
  const salary = rng.step(240000, 720000, 20000);
  const capital = rng.step(1000000, 4000000, 200000);
  const rate = rng.pick([6, 7, 8, 9, 10]);
  return { wages, materials, rent, salary, capital, rate, interest: (capital * rate) / 100, explicit: wages + materials + rent };
}

const factsTable = (f: ReturnType<typeof businessFacts>, revenue: number) =>
  table(
    ['Item', 'For the year'],
    [
      ['Sales revenue', rs(revenue)],
      ['Wages paid', rs(f.wages)],
      ['Materials bought and used', rs(f.materials)],
      ['Rent paid', rs(f.rent)],
      ['Salary the owner could earn elsewhere', rs(f.salary)],
      ['Owner’s capital in the business', rs(f.capital)],
    ],
  );

/** Reads the facts back from a printed table: revenue, paid costs, salary and capital. */
function readFacts(q: McqQuestion) {
  const col = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readNumber(r[1]));
  const [revenue = NaN, w = NaN, m = NaN, r = NaN, salary = NaN, capital = NaN] = col;
  const rate = Number(/(\d+)% a year/.exec(q.prompt.text)?.[1]);
  return { revenue, paid: w + m + r, salary, capital, rate };
}

export const economicProfitTemplate: Template<McqQuestion> = {
  ...mcqMeta('economic-profit', 'c1', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const f = businessFacts(rng);
    const implicit = f.salary + f.interest;
    const profit = rng.step(100000, 900000, 20000);
    const revenue = f.explicit + implicit + profit;
    const name = firm(rng);
    return numericMcq(rng, {
      prompt: rich(`${name} is run by its owner, whose capital could earn ${f.rate}% a year in its next best use. What is the economic profit for the year?`, [factsTable(f, revenue)]),
      conventions: [NORMAL_RETURN],
      hints: ['Economic cost = explicit cost + implicit cost.', 'The implicit costs here are the salary given up and the interest forgone on the capital.'],
      working: [
        { title: 'Explicit cost', text: `${rs(f.wages)} + ${rs(f.materials)} + ${rs(f.rent)} = ${rs(f.explicit)}` },
        { title: 'Implicit cost', text: `${rs(f.salary)} + ${f.rate}% of ${rs(f.capital)} = ${rs(f.salary)} + ${rs(f.interest)} = ${rs(implicit)}` },
        { title: 'Economic profit', text: `${rs(revenue)} − ${rs(f.explicit)} − ${rs(implicit)} = ${rs(profit)}` },
      ],
      explanation: `Revenue less explicit and implicit costs leaves an economic profit of ${rs(profit)}, over and above normal profit.`,
      answer: profit,
      errors: [
        err(revenue - f.explicit, 'Stopped at the accounting profit.', 'Accounting profit deducts only the explicit costs; economic profit deducts the implicit costs as well.', true),
        err(revenue - f.explicit - f.salary, 'Left out the interest forgone on the owner’s capital.', 'The capital could earn interest elsewhere, so that interest is an implicit cost.'),
        err(revenue - f.explicit - f.interest, 'Left out the salary the owner gave up.', 'The owner’s own work has a next best use, so the salary given up is an implicit cost.'),
        err(revenue - f.explicit - f.salary - (revenue * f.rate) / 100, 'Charged the interest rate on sales revenue instead of on the capital.', 'The interest forgone is what the owner’s capital would earn, so the rate applies to the capital.'),
        err(profit - implicit, 'Deducted normal profit on top of the implicit costs.', 'Normal profit is the salary and interest given up; deducting it again counts the implicit costs twice.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const { revenue, paid, salary, capital, rate } = readFacts(q);
    return shows(q, revenue - (paid + salary + capital * (rate / 100)));
  },
};

// ---------------------------------------------------------------- c1 complex: what kind of profit?

const ZERO = 'Zero economic profit: the owner earns just normal profit';
const positive = (n: number) => `Positive economic profit of ${rs(n)}`;
const loss = (n: number) => `An economic loss of ${rs(n)}`;

export const profitVerdictTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-verdict', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const f = businessFacts(rng);
    const implicit = f.salary + f.interest;
    const way = rng.pick(['zero', 'gain', 'loss'] as const);
    const gap = rng.step(60000, 400000, 20000);
    const econ = way === 'zero' ? 0 : way === 'gain' ? gap : -gap;
    const revenue = f.explicit + implicit + econ;
    const accounting = revenue - f.explicit;
    if (accounting <= 0) return null;
    const correct = way === 'zero' ? ZERO : way === 'gain' ? positive(gap) : loss(gap);
    const errors =
      way === 'zero'
        ? [
            err(positive(accounting), 'Called the accounting profit an economic profit.', 'After the implicit costs nothing is left over: the accounting profit only just pays for the owner’s own resources.', true),
            err(positive(accounting + implicit), 'Added the implicit costs instead of deducting them.', 'Implicit costs are costs, so they reduce profit.'),
            err(loss(implicit), 'Deducted the implicit costs twice.', 'Each implicit cost is deducted once from the accounting profit.'),
          ]
        : way === 'gain'
          ? [
              err(positive(accounting), 'Called the accounting profit an economic profit.', 'Economic profit is what remains after the implicit costs too.', true),
              err(ZERO, 'Thought any surplus over the bills is just normal profit.', `The revenue exceeds all costs, implicit ones included, by ${rs(gap)}.`),
              err(loss(gap), 'Subtracted revenue from costs.', 'Revenue is more than explicit and implicit costs together, so this is a gain.'),
            ]
          : [
              err(positive(accounting), 'Called the accounting profit an economic profit.', 'The accounting profit does not cover the implicit costs, so there is an economic loss.', true),
              err(ZERO, 'Thought covering the paid bills is enough for normal profit.', 'Normal profit needs the implicit costs to be covered as well.'),
              err(positive(gap), 'Subtracted revenue from costs.', 'Costs exceed revenue here, so the difference is a loss.'),
            ];
    return textMcq(rng, {
      prompt: rich(`${firm(rng)} has the figures below. The owner’s capital could earn ${f.rate}% a year in its next best use. Which description of the year’s result is right?`, [factsTable(f, revenue)]),
      conventions: [NORMAL_RETURN],
      hints: ['Add the explicit and the implicit costs, then compare the total with revenue.', 'Normal profit is part of implicit cost.'],
      working: [
        { title: 'Explicit cost', text: `${rs(f.wages)} + ${rs(f.materials)} + ${rs(f.rent)} = ${rs(f.explicit)}` },
        { title: 'Implicit cost', text: `${rs(f.salary)} + ${rs(f.interest)} = ${rs(implicit)}` },
        { title: 'Compare', text: `Revenue ${rs(revenue)} against economic cost ${rs(f.explicit + implicit)}` },
      ],
      explanation: `Economic cost is ${rs(f.explicit + implicit)} and revenue is ${rs(revenue)}. ${correct}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const { revenue, paid, salary, capital, rate } = readFacts(q);
    const econ = revenue - paid - salary - (capital * rate) / 100;
    const want = Math.abs(econ) < 1e-6 ? ZERO : econ > 0 ? positive(econ) : loss(-econ);
    return answerText(q) === want;
  },
};

// ---------------------------------------------------------------- c2 medium: the next best alternative

const USES = ['letting it out as a godown', 'running a coaching class in it', 'leasing it to a clinic', 'opening a tea shop in it', 'using it as a parking lot'];

export const opportunityCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('opportunity-cost-choice', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const picks = rng.shuffle(USES).slice(0, 4);
    const returns = rng.shuffle([rng.step(120000, 200000, 10000), rng.step(210000, 300000, 10000), rng.step(310000, 420000, 10000), rng.step(430000, 560000, 10000)]);
    const chosenAt = rng.int(0, 3);
    const rejected = returns.filter((_, i) => i !== chosenAt);
    const best = Math.max(...rejected);
    const who = person(rng);
    const chosen = picks[chosenAt] ?? '';
    return numericMcq(rng, {
      prompt: rich(`${who} owns a hall. The table gives what each use would earn in a year, and only one use is possible at a time. ${who} chooses ${chosen}. What is the opportunity cost of this choice for the year?`, [
        table(['Use of the hall', 'Earnings for the year'], picks.map((u, i) => [`${u.charAt(0).toUpperCase()}${u.slice(1)}`, rs(returns[i] ?? 0)])),
      ]),
      conventions: ['The uses carry equal risk.'],
      hints: ['Opportunity cost is the next best alternative given up, not all of them.'],
      working: [
        { title: 'Alternatives given up', text: rejected.map(rs).join(', ') },
        { title: 'The best of them', text: `The opportunity cost is the highest of these: ${rs(best)}` },
      ],
      explanation: `Only one other use could have been taken up, so the opportunity cost is the best of those given up: ${rs(best)}.`,
      answer: best,
      errors: [
        err(rejected.reduce((a, b) => a + b, 0), 'Added up all the alternatives given up.', 'Only one other use was possible, so only the best of them is given up.', true),
        err(Math.min(...rejected), 'Took the worst alternative.', 'Opportunity cost is the value of the next best alternative.'),
        err(returns[chosenAt] ?? 0, 'Took the earnings of the use chosen.', 'Those earnings are the gain from the choice, not what was given up.'),
        err(Math.max(...returns) - Math.min(...returns), 'Took the gap between the highest and the lowest earnings.', 'Opportunity cost is the value of one alternative, not a difference between two.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const chosen = /chooses (.+?)\. What/.exec(q.prompt.text)?.[1] ?? '';
    const others = rows.filter((r) => (r[0] ?? '').toLowerCase() !== chosen.toLowerCase());
    if (others.length !== 3) return false;
    return shows(q, others.map((r) => readNumber(r[1])).sort((a, b) => b - a)[0] ?? NaN);
  },
};

// ---------------------------------------------------------------- c2 complex: a sunk cost in a decision

const gain = (n: number) => `A gain of ${rs(n)}`;
const lossOf = (n: number) => `A loss of ${rs(n)}`;
const PROJECTS = ['an export order of printed fabric', 'a new mobile application', 'a half-built cold store', 'a trial batch of herbal soap'];

export const sunkDecisionTemplate: Template<McqQuestion> = {
  ...mcqMeta('sunk-cost-in-a-decision', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const sunk = rng.step(400000, 1500000, 50000);
    const more = rng.step(200000, 800000, 50000);
    const worthwhile = rng.bool();
    const gap = rng.step(100000, 400000, 50000);
    if (!worthwhile && gap >= more) return null;
    const income = worthwhile ? more + gap : more - gap;
    if (income >= sunk + more) return null;
    const name = firm(rng);
    const project = rng.pick(PROJECTS);
    return textMcq(rng, {
      prompt: rich(`${name} has already spent ${rs(sunk)} on ${project}, and none of it can be recovered. Going on would cost a further ${rs(more)} and bring in ${rs(income)}. If the firm stops now, it pays nothing more and receives nothing. What difference does going on make to the firm, compared with stopping now?`),
      conventions: ['There is no other use for the further spending, and the figures are certain.'],
      hints: ['Money already gone is the same whichever way the firm decides.', 'Compare only what changes between going on and stopping.'],
      working: [
        { title: 'Set aside the sunk cost', text: `${rs(sunk)} is gone either way, so it does not enter the decision.` },
        { title: 'Compare what changes', text: worthwhile ? `Further receipts ${rs(income)} − further cost ${rs(more)} = ${rs(gap)}` : `Further cost ${rs(more)} − further receipts ${rs(income)} = ${rs(gap)} more spent than received` },
      ],
      explanation: `The ${rs(sunk)} is sunk. Going on adds ${rs(income)} of receipts for ${rs(more)} of further cost, ${worthwhile ? 'a gain' : 'a loss'} of ${rs(gap)} against stopping now.`,
      correct: worthwhile ? gain(gap) : lossOf(gap),
      errors: [
        err(lossOf(sunk + more - income), 'Counted the sunk cost in the decision.', 'The money already spent cannot be recovered either way, so it should not affect the choice.', true),
        err(gain(income), 'Left out the further cost.', `Going on brings in ${rs(income)} but needs ${rs(more)} more to be spent.`),
        err(lossOf(sunk + more), 'Added up the costs and left out the receipts.', 'Going on also brings in receipts, and the money already spent is common to both choices.'),
      ],
    });
  }),
  verify(q) {
    const [sunk, more, income] = rupeesIn(q.prompt.text);
    if (sunk === undefined || more === undefined || income === undefined) return false;
    return readNumber(answerText(q)) === Math.abs(income - more) && answerText(q).startsWith(income > more ? 'A gain' : 'A loss');
  },
};
