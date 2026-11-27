/**
 * E07 long-run cost: the long-run average cost curve as the envelope of the plant curves (c7), and
 * economies and diseconomies of scale, internal (c8) and external (c9). The plant curves are printed
 * as tables of average cost by output. The key confusions are taking the lowest cost in the whole
 * table for the cost of the output asked about, and crediting an industry's growth to one firm.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { envelope, noTies, plantTable, type PlantTable } from './E07.math';
import {
  THREE_PLANTS,
  answerText,
  categoryTemplate,
  count,
  err,
  firm,
  gridTemplate,
  mcqMeta,
  person,
  pickTemplate,
  readNumber,
  statementTemplate,
  termTemplate,
  textMcq,
  tfStatementTemplate,
  withRetries,
  type Axis,
  type Category,
  type GridItem,
  type McqBody,
  type Sided,
  type Statement,
  type Term,
} from './E07.shared';

const rs = (n: number) => `₹ ${count(n)}`;
const units = (n: number) => `${count(n)} units`;
const PLANTS = ['A', 'B', 'C'] as const;

const plantPrint = (t: PlantTable) =>
  table(
    ['Output (units)', 'Plant A', 'Plant B', 'Plant C'],
    t.outputs.map((o, i) => [count(o), ...(t.rows[i] ?? []).map(rs)]),
  );

/** Reads a printed plant table: the outputs, and each row's three costs. */
function readPlants(q: McqQuestion): { outputs: number[]; rows: number[][] } {
  const rows = q.prompt.tables?.[0]?.rows ?? [];
  return { outputs: rows.map((r) => readNumber(r[0])), rows: rows.map((r) => r.slice(1).map(readNumber)) };
}

// ---------------------------------------------------------------- c7 easy: terms

export const LONG_RUN_TERMS: Term[] = [
  { term: 'Long-run average cost curve', definition: 'The curve showing the least possible cost per unit of each output when all inputs can be varied; it helps the firm choose the size of plant.', confused: 'Short-run average cost curve' },
  { term: 'Short-run average cost curve', definition: 'The curve showing cost per unit at each output for one given size of plant; it is also called a plant curve.', confused: 'Long-run average cost curve' },
  { term: 'Optimum output', definition: 'The output produced at the lowest point of the long-run average cost curve, which is also the lowest point of the plant curve in use there.', confused: 'Long-run average cost curve' },
  { term: 'L-shaped long-run cost curve', definition: 'A long-run curve in which unit cost falls quickly and then does not rise, even at a large output, because economies of scale continue.', confused: 'Long-run average cost curve' },
  { term: 'Long run', definition: 'The period in which the quantities of all factors can be varied.', confused: 'Short run' },
  { term: 'Short run', definition: 'The period in which at least one factor stays fixed, so output changes only through the variable factors.', confused: 'Long run' },
];

export const longRunTermTemplate = termTemplate({
  name: 'long-run-term',
  conceptId: 'c7',
  difficulty: 'easy',
  terms: LONG_RUN_TERMS,
  noun: 'idea',
  hint: 'Ask whether the plant is given or is being chosen. A firm operates in the short run and plans for the long run.',
});

// ---------------------------------------------------------------- c7 medium: choosing a plant

const plantAt = (p: string, c: number) => `Plant ${p}, at ${rs(c)} a unit`;

export const plantChoiceTemplate: Template<McqQuestion> = {
  ...mcqMeta('plant-choice', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const t = plantTable(rng);
    if (!noTies(t)) return null;
    const row = rng.pick([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== t.lows[t.winner]));
    const costs = t.rows[row] as [number, number, number];
    const best = Math.min(...costs);
    const at = costs.indexOf(best);
    const low = Math.min(...envelope(t));
    const others = [0, 1, 2].filter((i) => i !== at);
    const output = t.outputs[row] ?? 0;
    const [o1 = 0, o2 = 0] = others;
    return textMcq(rng, {
      prompt: rich(`The table gives average cost by output for the three plants ${firm(rng)} could build. It plans to produce ${units(output)}. Which plant should it build, and at what long-run average cost?`, [plantPrint(t)]),
      conventions: [THREE_PLANTS],
      hints: ['Look only along the row for the planned output.', 'The long-run average cost of an output is the lowest cost at which that output can be produced.'],
      working: [
        { title: 'Costs at this output', text: costs.map((c, i) => `Plant ${PLANTS[i]}: ${rs(c)}`).join(', ') },
        { title: 'Lowest', text: `Plant ${PLANTS[at]} gives the lowest cost at this output: ${rs(best)}` },
      ],
      explanation: `For ${units(output)}, plant ${PLANTS[at]} has the lowest unit cost, so that cost is the long-run average cost of this output.`,
      correct: plantAt(PLANTS[at] ?? '', best),
      errors: [
        err(plantAt(PLANTS[t.winner] ?? '', low), 'Took the lowest cost anywhere in the table.', `That cost holds at a different output; the firm plans to produce ${units(output)}.`, true),
        err(plantAt(PLANTS[o1] ?? '', costs[o1] ?? 0), 'Did not pick the cheapest plant in the row.', 'The long-run choice is the plant with the lowest unit cost at the planned output.'),
        err(plantAt(PLANTS[o2] ?? '', costs[o2] ?? 0), 'Did not pick the cheapest plant in the row.', 'The long-run choice is the plant with the lowest unit cost at the planned output.'),
      ],
    });
  }),
  verify(q) {
    const { outputs, rows } = readPlants(q);
    const output = Number((/produce ([\d,]+) units/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    const costs = rows[outputs.indexOf(output)];
    if (costs === undefined) return false;
    const sorted = [...costs].sort((a, b) => a - b);
    return answerText(q) === plantAt(PLANTS[costs.indexOf(sorted[0] ?? NaN)] ?? '', sorted[0] ?? NaN);
  },
};

// ---------------------------------------------------------------- c7 complex: the optimum output

export const optimumOutputTemplate: Template<McqQuestion> = {
  ...mcqMeta('optimum-output', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const t = plantTable(rng);
    if (!noTies(t)) return null;
    const lac = envelope(t);
    const low = Math.min(...lac);
    const at = lac.indexOf(low);
    const output = t.outputs[at] ?? 0;
    const best = PLANTS[t.winner] ?? '';
    const beaten = [0, 1, 2].filter((p) => p !== t.winner);
    return textMcq(rng, {
      prompt: rich(`The table gives average cost by output for the three plants open to ${firm(rng)}. What is the optimum output, the output at the lowest point of the long-run average cost curve?`, [plantPrint(t)]),
      conventions: [THREE_PLANTS],
      hints: ['In each row, keep only the lowest cost: that is the long-run average cost of that output.', 'Then find the lowest of those figures.'],
      working: [
        { title: 'Long-run average cost by output', text: t.outputs.map((o, i) => `${count(o)}: ${rs(lac[i] ?? 0)}`).join(', ') },
        { title: 'Lowest', text: `The lowest is ${rs(low)}, at ${units(output)}.` },
      ],
      explanation: `The long-run curve is the lowest cost at each output, and it reaches its lowest point at ${units(output)}. There the firm runs plant ${best} at that plant’s own lowest cost.`,
      correct: units(output),
      errors: [
        err(units(t.outputs[6] ?? 0), 'Thought the largest output is always the cheapest.', 'Beyond the lowest point of the curve, diseconomies of scale push unit cost up.', true),
        ...beaten.map((p) => err(units(t.outputs[t.lows[p] ?? 0] ?? 0), `Took the lowest point of plant ${PLANTS[p]}.`, `That is the best output for plant ${PLANTS[p]} only; plant ${best} reaches a lower cost.`)),
      ],
    });
  }),
  verify(q) {
    const { outputs, rows } = readPlants(q);
    const lac = rows.map((r) => Math.min(...r));
    return readNumber(answerText(q)) === outputs[lac.indexOf(Math.min(...lac))];
  },
};

// ---------------------------------------------------------------- c7 complex: the shape of the curve

export const LONG_RUN_STATEMENTS: Statement[] = [
  { text: 'The long-run average cost curve envelopes a family of short-run average cost curves from below.', truth: true, reason: 'At each output it gives the lowest unit cost of any plant, so it lies under or touches every plant curve.', mistake: 'Thought the long-run curve lies above the plant curves.', why: 'With all inputs variable, the firm can never do worse than its best plant.' },
  { text: 'Where the long-run average cost curve is falling, it touches the falling part of a short-run curve.', truth: true, reason: 'For such an output the best plant is run below its full capacity, on the falling part of its curve.', mistake: 'Thought the curve always touches the lowest points of the plant curves.', why: 'Only at the optimum output does the long-run curve touch a plant curve at that plant’s lowest point.' },
  { text: 'The U shape of the long-run average cost curve comes from returns to scale, not from variable factor proportions.', truth: true, reason: 'All factors vary in the long run, so the shape reflects increasing and then decreasing returns to scale.', mistake: 'Gave the long-run curve the short-run reason.', why: 'Variable proportions need a fixed factor, and the long run has none.' },
  { text: 'A firm actually operates in the short run and plans for the long run.', truth: true, reason: 'Once a plant is built the firm works with it as given; the long run is its planning horizon.', mistake: 'Thought the long run is a period the firm produces in.', why: 'The long-run curve is used to choose a plant, and production then takes place on that plant’s curve.' },
  { text: 'An L-shaped long-run cost curve means unit cost does not rise even after a sufficiently large output.', truth: true, reason: 'Modern firms have been found to go on enjoying economies of scale over a considerable range of output.', mistake: 'Thought every long-run curve must turn up.', why: 'The flattened U holds when technology stays constant; the L shape is what is observed in many modern firms.' },
  { text: 'The long-run average cost curve is tangent to every short-run curve at that curve’s lowest point.', truth: false, reason: 'It touches the plant curves on their falling or rising parts; only at the optimum output does it touch a plant curve at its lowest point.', mistake: 'Thought the envelope is drawn through the lowest points of the plant curves.', why: 'The envelope is tangent to each plant curve, and that tangent point is usually not the lowest point.' },
  { text: 'For an output below the optimum, the firm builds a plant and runs it beyond its lowest-cost capacity.', truth: false, reason: 'Below the optimum the firm runs its plant at less than full capacity; it is above the optimum that a plant is run beyond its best output.', mistake: 'Swapped the two sides of the optimum.', why: 'The falling part of the long-run curve touches the falling parts of the plant curves.' },
  { text: 'The long-run average cost curve is U-shaped because of the law of variable proportions.', truth: false, reason: 'That law explains the short-run curves; the long-run shape comes from returns to scale, through economies and diseconomies of scale.', mistake: 'Gave the long-run curve the short-run reason.', why: 'In the long run no factor is fixed, so proportions are not being forced to change against a fixed factor.' },
  { text: 'A larger output is always produced at the lowest cost with the smallest plant.', truth: false, reason: 'Larger outputs are produced most cheaply with larger plants, and smaller outputs with smaller plants.', mistake: 'Thought a small plant is always the cheapest.', why: 'A small plant has limited capacity, so pushing a large output through it raises cost per unit.' },
];

export const longRunStatementsTemplate = statementTemplate({
  name: 'long-run-curve-statements',
  conceptId: 'c7',
  difficulty: 'complex',
  leads: [() => 'Four students describe the long-run average cost curve.', (rng) => `${person(rng)} has these notes on long-run cost.`],
  statements: LONG_RUN_STATEMENTS,
  hints: ['Tangent does not mean touching at the lowest point. Short-run shapes come from a fixed factor, and long-run shapes from scale.'],
  keyTexts: ['The long-run average cost curve is tangent to every short-run curve at that curve’s lowest point.', 'The long-run average cost curve is U-shaped because of the law of variable proportions.'],
});

// ---------------------------------------------------------------- c9 easy: internal or external

export const INTERNAL = 'Internal economy';
export const EXTERNAL = 'External economy';

export const INTERNAL_EXTERNAL_ITEMS: Sided[] = [
  { text: 'A company’s own switch to a larger, more efficient machine as it expands', side: INTERNAL, why: 'The gain comes from the firm’s own expansion, so it is internal.', mistake: 'Thought better technology is always an outside gain.', trap: true },
  { text: 'A company’s bulk orders that win it a lower price on its components', side: INTERNAL, why: 'Bulk buying comes from the firm’s own size, so it is internal.', mistake: 'Thought a lower input price must come from outside.', trap: true },
  { text: 'A large company’s ability to raise capital more cheaply than small rivals', side: INTERNAL, why: 'The advantage belongs to the firm because of its size.', mistake: 'Thought finance comes from outside the firm, so the gain is external.' },
  { text: 'A company dividing its management into specialist departments', side: INTERNAL, why: 'This is the firm’s own organisation, so it is internal.', mistake: 'Took a change inside the firm for an outside gain.' },
  { text: 'New suppliers of cheaper machinery that appear as a whole industry grows', side: EXTERNAL, why: 'The gain comes from the growth of the industry and reaches every firm in it.', mistake: 'Credited the industry’s growth to one firm.', trap: true },
  { text: 'A pool of trained workers that forms where an industry has grown', side: EXTERNAL, why: 'It arises from the industry’s growth in the area, not from one firm’s own efforts.', mistake: 'Thought skilled workers are always the firm’s own achievement.', trap: true },
  { text: 'Ancillary units that spring up to repair and supply a growing industry', side: EXTERNAL, why: 'All firms in the industry benefit, whatever their own size.', mistake: 'Credited the industry’s growth to one firm.' },
  { text: 'Better roads and marketing networks that develop as firms crowd into an industry', side: EXTERNAL, why: 'These are services from outside the firm that come with the growth of the industry.', mistake: 'Credited the industry’s growth to one firm.' },
  { text: 'Bulletins from an industry association that give all members cheap market information', side: EXTERNAL, why: 'The information reaches firms from outside, whatever each firm’s own output.', mistake: 'Thought the gain must come from inside the firm.' },
];

export const internalOrExternalTemplate = pickTemplate({
  name: 'internal-or-external',
  conceptId: 'c9',
  difficulty: 'easy',
  asks: { [INTERNAL]: 'Which of these is an internal economy of scale?', [EXTERNAL]: 'Which of these is an external economy of scale?' },
  leads: [() => 'Costs per unit can fall as production grows.', (rng) => `${person(rng)} is making a list of economies of scale.`],
  items: INTERNAL_EXTERNAL_ITEMS,
  hints: ['Internal: comes from the firm’s own expansion. External: comes from the expansion of the whole industry.'],
});

// ---------------------------------------------------------------- c8 medium: which internal economy?

export const INTERNAL_KINDS: Category[] = [
  {
    name: 'Technical economy',
    meaning: 'a saving from superior techniques: specialised machinery, division of labour on the job, and linked processes under one roof.',
    confused: 'Managerial economy',
    scenes: [
      'As a steel maker grows, it installs a bigger furnace that makes each tonne more cheaply.',
      'A larger garment factory can give each worker one small task, and the cost per shirt falls.',
      'A dairy group takes up its own packing and chilling, so it no longer depends on outside firms for those stages.',
    ],
  },
  {
    name: 'Managerial economy',
    meaning: 'a fall in managerial cost, because specialists can take charge of each function as the firm grows.',
    confused: 'Technical economy',
    scenes: [
      'As a retailer grows, it appoints separate heads for buying, sales and finance, and each decision is taken by a specialist.',
      'A growing company splits its sales department into advertising, export and customer service sections under experts.',
    ],
  },
  {
    name: 'Commercial economy',
    meaning: 'a saving in buying and selling: bulk discounts on materials, and lower selling and advertising cost per unit.',
    confused: 'Financial economy',
    scenes: [
      'A big biscuit maker orders flour by the trainload and pays less per kg than small bakers.',
      'A national brand’s advertising cost per packet falls as its sales grow.',
      'A large sugar company sells molasses, its by-product, at a profit, which a small unit could not do.',
    ],
  },
  {
    name: 'Financial economy',
    meaning: 'cheaper and easier finance, because a large firm offers better security and enjoys goodwill among investors.',
    confused: 'Commercial economy',
    scenes: [
      'A large company offers strong security, and its bank lends to it more readily and at a lower rate than to small firms.',
      'Investors trust a well-known company’s shares because they are easy to sell, so it raises capital at a lower cost.',
    ],
  },
  {
    name: 'Risk-bearing economy',
    meaning: 'a better ability to withstand ups and downs, because a large firm has a diverse range of products.',
    confused: 'Financial economy',
    scenes: [
      'A group making fans, heaters and pumps finds that a poor season for one product is made up by the others.',
      'A food company sells in many regions and many lines, so a bad year in one does not shake the firm.',
    ],
  },
];

export const internalKindTemplate = categoryTemplate({
  name: 'internal-economy-kind',
  conceptId: 'c8',
  difficulty: 'medium',
  categories: INTERNAL_KINDS,
  ask: 'Which kind of internal economy of scale is this?',
  hint: 'Ask what the large firm is doing better: producing, managing, buying and selling, raising money, or spreading risk.',
});

// ---------------------------------------------------------------- c8 complex: limits of scale

export const SCALE_STATEMENTS: Statement[] = [
  { text: 'Beyond a certain size, difficulties of management and coordination raise long-run cost per unit.', truth: true, reason: 'When operations grow too large, control and coordination become hard, which is a diseconomy of scale.', mistake: 'Thought growth can only reduce cost.', why: 'Long lines of communication and delays in decisions cost money.' },
  { text: 'Long communication lines and red tape in a very large firm are managerial diseconomies.', truth: true, reason: 'They slow decisions and lower the productivity of management.', mistake: 'Took a managerial problem for a technical one.', why: 'The trouble lies in how the firm is run, not in its machines.' },
  { text: 'Advertising and marketing overheads can rise more than in proportion to output after the optimum scale.', truth: true, reason: 'This is how commercial economies turn into diseconomies.', mistake: 'Thought marketing costs per unit always fall with size.', why: 'Every commercial economy has a limit.' },
  { text: 'Beyond the optimum scale, raising finance can cost more than in proportion, because the firm relies relatively more on outside finance.', truth: true, reason: 'This is a financial diseconomy of scale.', mistake: 'Thought a large firm’s finance can only get cheaper.', why: 'Greater dependence on outside funds can raise the cost of finance.' },
  { text: 'Internal economies are available to the expanding firm alone, not to every firm in the industry.', truth: true, reason: 'They come from the firm’s own efficiency, machinery and management.', mistake: 'Mixed up internal and external economies.', why: 'External economies are the ones that all firms in an industry share.' },
  { text: 'Once a firm has gained an economy of scale, further growth can never turn it into a diseconomy.', truth: false, reason: 'Beyond a certain limit, the same sources of saving turn into diseconomies.', mistake: 'Thought economies of scale have no limit.', why: 'Technical, managerial, commercial and financial economies all have limits.' },
  { text: 'Internal diseconomies arise because of the expansion of other firms in the industry.', truth: false, reason: 'Internal diseconomies arise from the firm’s own excessive size; those from the growth of the industry are external.', mistake: 'Mixed up internal and external diseconomies.', why: 'Internal refers to the firm itself, and external to the industry around it.' },
  { text: 'Diversification always reduces a firm’s risk, however far it goes.', truth: false, reason: 'Risk may increase if diversification adds to disturbances instead of covering against them.', mistake: 'Thought spreading risk can never backfire.', why: 'Risk-bearing economies too can turn into diseconomies.' },
  { text: 'Decentralised decision making makes management less efficient at every size of firm.', truth: false, reason: 'Decentralised decisions and mechanised managerial work add to efficiency, and are part of managerial economies.', mistake: 'Thought decentralising always harms a firm.', why: 'Specialised managers deciding within their fields are a source of managerial economies.' },
];

export const scaleStatementsTemplate = statementTemplate({
  name: 'limits-of-scale',
  conceptId: 'c8',
  difficulty: 'complex',
  leads: [(rng) => `${firm(rng)} is thinking of doubling its size.`, () => 'A manager reviews the effects of growing large.'],
  statements: SCALE_STATEMENTS,
  hints: ['Each internal economy has a limit, and past that limit it turns into a diseconomy.'],
  keyTexts: ['Once a firm has gained an economy of scale, further growth can never turn it into a diseconomy.'],
});

export const TF_SCALE: Statement[] = [
  { text: 'Falling long-run average cost is the result of economies of scale.', truth: true, reason: 'Internal and external economies reduce unit cost as the scale of production grows.', mistake: 'Put the fall down to variable proportions.', why: 'Variable proportions explain the short-run curves; in the long run, falling cost comes from economies of scale.' },
  { text: 'A firm that does not change its own output can still gain from external economies.', truth: true, reason: 'External economies depend on the growth of the whole industry, not on the output of one firm.', mistake: 'Thought a firm must expand to gain any economy.', why: 'The gain comes from outside the firm.' },
  { text: 'A rise in factor prices caused by the expansion of a whole industry is an external diseconomy.', truth: true, reason: 'It starts outside the firm, in the input markets, as the industry’s demand for inputs grows.', mistake: 'Took it for an internal diseconomy.', why: 'The cause is the industry’s growth, not the firm’s own size.' },
  { text: 'Too many firms in one place can raise transport, marketing and pollution control costs for each of them.', truth: true, reason: 'These are external diseconomies from the crowding of an industry.', mistake: 'Thought the growth of an industry only helps its firms.', why: 'External economies can be offset by external diseconomies.' },
  { text: 'A bulk discount that a firm wins by its own large orders is an external economy.', truth: false, reason: 'It comes from the firm’s own size, so it is a commercial economy, which is internal.', mistake: 'Thought any lower input price is external.', why: 'Ask whether the gain comes from the firm’s own growth or the industry’s.' },
  { text: 'External economies are enjoyed only by the largest firm in an industry.', truth: false, reason: 'They accrue to the firms of the industry as it expands, and do not depend on the output of an individual firm.', mistake: 'Mixed up external and internal economies.', why: 'External economies are shared.' },
  { text: 'External diseconomies are the same thing as managerial diseconomies.', truth: false, reason: 'External diseconomies start outside the firm, especially in input markets; managerial diseconomies start inside it.', mistake: 'Mixed up the source of the diseconomy.', why: 'Ask whether the trouble is inside the firm or around it.' },
  { text: 'Government rules on where an industry may expand cannot affect its firms’ costs.', truth: false, reason: 'A location policy that restricts an industry’s expansion in a place is one of the external disadvantages firms can face.', mistake: 'Thought only market forces affect costs.', why: 'Policy is part of the firm’s surroundings and can limit the gains of expansion.' },
];

export const tfScaleTemplate = tfStatementTemplate({
  name: 'tf-scale-economies',
  conceptId: 'c8',
  difficulty: 'complex',
  leads: [(rng) => `${person(rng)} writes this in an answer on economies of scale.`, () => 'Read this statement about scale.'],
  statements: TF_SCALE,
  hints: ['Ask where the gain or the harm comes from: the firm’s own size, or the growth of the industry.'],
});

// ---------------------------------------------------------------- c9 complex: internal or external, gain or harm

export const SCALE_AXES: [Axis, Axis] = [
  { labels: ['Internal', 'External'], slip: 'Put the source on the wrong side of the firm.' },
  { labels: ['economy', 'diseconomy'], slip: 'Got the direction of the change in cost wrong.' },
];

export const scalePair = (a: string, b: string) => `${a} ${b}`;

export const SCALE_GRID: GridItem[] = [
  { text: 'As one cement company grows, it buys limestone in such bulk that its price per tonne falls.', a: 'Internal', b: 'economy', trap: 'a', because: 'The lower price comes from the company’s own size, and cost per unit falls.' },
  { text: 'A company becomes so large that a routine approval passes through nine desks, and cost per unit creeps up.', a: 'Internal', b: 'diseconomy', trap: 'b', because: 'The delay comes from the firm’s own size, and it raises cost.' },
  { text: 'A large group has grown so complex that its departments no longer work well together, and its unit cost rises.', a: 'Internal', b: 'diseconomy', trap: 'a', because: 'The coordination problem is inside the firm, and it raises cost.' },
  { text: 'As tile makers cluster around a town, a training college opens there and every unit gets skilled workers at lower cost.', a: 'External', b: 'economy', trap: 'a', because: 'The gain comes from the growth of the industry in the area, and it reaches all units.' },
  { text: 'As the bicycle industry grows, firms making chains and spokes set up nearby, and the input costs of all cycle makers fall.', a: 'External', b: 'economy', trap: 'a', because: 'Ancillary industries come with the growth of the whole industry and cut every member’s cost.' },
  { text: 'As many new spinning mills open, the price of raw cotton is bid up, and every mill’s cost rises.', a: 'External', b: 'diseconomy', trap: 'a', because: 'The rise starts in the input market through the growth of the industry, and it raises cost.' },
  { text: 'So many foundries crowd one estate that the roads clog and each foundry’s freight bill goes up.', a: 'External', b: 'diseconomy', trap: 'b', because: 'Crowding by the industry is an outside cause, and it raises cost.' },
];

export const scaleGridTemplate = gridTemplate({
  name: 'scale-grid',
  conceptId: 'c9',
  difficulty: 'complex',
  axes: SCALE_AXES,
  pair: scalePair,
  items: SCALE_GRID,
  ask: 'How should this be classified?',
  hints: ['First ask: does it come from the firm’s own size or from the industry around it?', 'Then ask: does it lower or raise cost per unit?'],
});
