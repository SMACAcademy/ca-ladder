/**
 * E15 templates on externalities (c5), Pigouvian taxes and subsidies (c8) and price controls (c9).
 * The numeric questions are MCQs whose wrong options are the exact results of named slips; the
 * generators build each question from the answer outwards (chosen outputs and gaps), and every
 * verify solves the printed curves afresh with the routines in E15.math.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { atPrice, externalBenefit, externalCost } from './E15.math';
import {
  RUPEES,
  cast,
  classifyTemplate,
  count,
  demandLine,
  err,
  mcqMeta,
  near,
  numericMcq,
  priceDown,
  priceUp,
  readDemand,
  readNumber,
  readPriceDown,
  readPriceUp,
  readSupply,
  rupees,
  rupeesIn,
  statementTemplate,
  supplyLine,
  textMcq,
  units,
  withRetries,
  type McqBody,
  type Situation,
  type Statement,
} from './E15.shared';

// ---------------------------------------------------------------- c5: which kind of externality

const NEG_PROD = 'Negative production externality';
const NEG_CONS = 'Negative consumption externality';
const POS_PROD = 'Positive production externality';
const POS_CONS = 'Positive consumption externality';

const EXT_MEANINGS: Record<string, string> = {
  [NEG_PROD]: 'A firm’s production imposes a cost on third parties who are not compensated.',
  [NEG_CONS]: 'A person’s consumption imposes a cost on third parties who are not compensated.',
  [POS_PROD]: 'A firm’s production gives a benefit to third parties who do not pay for it.',
  [POS_CONS]: 'A person’s consumption gives a benefit to third parties who do not pay for it.',
};

const EXT_SITUATIONS: Situation[] = [
  {
    marker: 'discharges coloured water',
    text: (c) => `A dyeing unit near ${c.town} discharges coloured water into the river, and fishermen downstream catch fewer fish.`,
    answer: NEG_PROD,
    key: NEG_CONS,
    keyWhy: 'The harm comes from the firm’s production process, not from anyone using or consuming the cloth.',
    because: 'The unit’s production harms fishermen who are paid nothing for the loss.',
  },
  {
    marker: 'stone-crushing unit',
    text: (c) => `Dust from a stone-crushing unit near ${c.town} settles on homes nearby, and residents spend more on cleaning and doctors.`,
    answer: NEG_PROD,
    key: NEG_CONS,
    keyWhy: 'It is the crushing, a production activity, that spreads the dust, not the use of the stone by buyers.',
    because: 'Production by the unit imposes costs on residents who are not compensated.',
  },
  {
    marker: 'loudspeakers at a family celebration',
    text: (c) => `${c.who}’s neighbours play loudspeakers at a family celebration until 2 a.m., keeping the street awake.`,
    answer: NEG_CONS,
    key: NEG_PROD,
    keyWhy: 'No firm is producing anything here; the harm comes from a household’s use of the loudspeakers.',
    because: 'A household’s consumption harms neighbours who are not compensated.',
  },
  {
    marker: 'smokes at a crowded bus stand',
    text: (c) => `A traveller smokes at a crowded bus stand in ${c.town}, and people standing nearby breathe the smoke.`,
    answer: NEG_CONS,
    key: NEG_PROD,
    keyWhy: 'The harm comes from the act of smoking, which is consumption, not from the factory that made the cigarettes.',
    because: 'The smoker’s consumption harms bystanders who are not compensated.',
  },
  {
    marker: 'bees pollinate a neighbouring orchard',
    text: (c) => `A beekeeper near ${c.town} sets up hives, and the bees pollinate a neighbouring orchard, raising its yield of fruit.`,
    answer: POS_PROD,
    key: POS_CONS,
    keyWhy: 'The benefit flows from the beekeeper’s production of honey, not from anyone consuming it.',
    because: 'The beekeeper’s production gives the orchard a benefit it does not pay for.',
  },
  {
    marker: 'tree belt planted by a tea estate',
    text: (c) => `A tree belt planted by a tea estate near ${c.town} to shelter its bushes also protects the fields of neighbouring farmers from wind.`,
    answer: POS_PROD,
    key: POS_CONS,
    keyWhy: 'The trees are part of the estate’s production of tea; no consumer’s use creates the benefit.',
    because: 'The estate’s production gives neighbouring farmers a benefit they do not pay for.',
  },
  {
    marker: 'vaccinated against measles',
    text: (c) => `${c.who} has a child vaccinated against measles, which also lowers the chance that other children catch the disease.`,
    answer: POS_CONS,
    key: POS_PROD,
    keyWhy: 'The benefit to other children comes from the family’s use of the vaccine, not from how the vaccine is made.',
    because: 'The family’s consumption gives other children a benefit that no one pays for.',
  },
  {
    marker: 'flower garden in front of the house',
    text: (c) => `${c.who} keeps a flower garden in front of the house, which passers-by enjoy on their morning walk.`,
    answer: POS_CONS,
    key: POS_PROD,
    keyWhy: 'The garden is enjoyed by a household, not run by a firm for production.',
    because: 'A household’s consumption gives passers-by a benefit they do not pay for.',
  },
];

export const externalityTypeTemplate = classifyTemplate({
  name: 'externality-type',
  conceptId: 'c5',
  difficulty: 'easy',
  situations: EXT_SITUATIONS,
  meanings: EXT_MEANINGS,
  ask: ['Which kind of externality is this?', 'How is this externality classified?'],
  hints: ['Two questions: is the side effect harmful or helpful, and does it come from producing or from consuming?'],
  mistake: (label) => `Called it a ${label.charAt(0).toLowerCase()}${label.slice(1)}.`,
});

// ---------------------------------------------------------------- c5: social cost and benefit from private figures

type SocialAsk = 'msc' | 'msb' | 'mec' | 'meb';

const SOCIAL_LABELS: Record<SocialAsk, { given: [string, string]; asked: string }> = {
  msc: { given: ['Marginal private cost', 'Marginal external cost'], asked: 'marginal social cost' },
  msb: { given: ['Marginal private benefit', 'Marginal external benefit'], asked: 'marginal social benefit' },
  mec: { given: ['Marginal social cost', 'Marginal private cost'], asked: 'marginal external cost' },
  meb: { given: ['Marginal social benefit', 'Marginal private benefit'], asked: 'marginal external benefit' },
};

export const socialCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('social-cost', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const ask = rng.pick<SocialAsk>(['msc', 'msb', 'mec', 'meb']);
    const priv = rng.step(200, 900, 10);
    const ext = rng.step(Math.ceil((priv * 0.25) / 10) * 10, Math.floor((priv * 0.6) / 10) * 10, 10);
    const social = priv + ext;
    const harm = ask === 'msc' || ask === 'mec';
    const scene = harm
      ? rng.pick([
          `A tannery near ${c.town} makes leather, and its waste water harms farms downstream.`,
          `A thermal power station near ${c.town} sells electricity, and its smoke harms the health of nearby residents.`,
          `A sugar mill near ${c.town} crushes cane, and its fumes damage crops around it.`,
        ])
      : rng.pick([
          `Families in ${c.town} buy flu vaccines, which also protect people who are not vaccinated.`,
          `Students in ${c.town} pay for evening computer classes, and the firms that later hire them gain from the skills.`,
          `Households in ${c.town} buy rooftop rainwater tanks, which also ease flooding in the street.`,
        ]);
    const [g1, g2] = SOCIAL_LABELS[ask].given;
    const v1 = ask === 'msc' || ask === 'msb' ? priv : social;
    const v2 = ask === 'msc' || ask === 'msb' ? ext : priv;
    const asked = SOCIAL_LABELS[ask].asked;
    const sum = ask === 'msc' || ask === 'msb';
    const answer = sum ? social : ext;
    const errors: CommonError<number>[] = sum
      ? [
          err(priv, `Gave the private ${harm ? 'cost' : 'benefit'} as the social ${harm ? 'cost' : 'benefit'}.`, `The social ${harm ? 'cost' : 'benefit'} counts the effect on third parties as well as the private ${harm ? 'cost' : 'benefit'}.`, true),
          err(priv - ext, `Subtracted the external ${harm ? 'cost' : 'benefit'}.`, `An external ${harm ? 'cost adds to' : 'benefit adds to'} the private figure; nothing is taken away.`),
          err(ext, `Gave the external ${harm ? 'cost' : 'benefit'} alone.`, `The social ${harm ? 'cost' : 'benefit'} is private plus external, not the external part alone.`),
        ]
      : [
          err(social, `Gave the social ${harm ? 'cost' : 'benefit'} as the external part.`, `The external part is what is left after taking the private ${harm ? 'cost' : 'benefit'} off the social figure.`, true),
          err(social + priv, 'Added the two figures instead of subtracting.', `Social = private + external, so external = social − private.`),
          err(priv, `Gave the private ${harm ? 'cost' : 'benefit'}.`, `The private ${harm ? 'cost' : 'benefit'} is the part the ${harm ? 'producer pays' : 'buyer enjoys'}; the question asks for the effect on others.`),
        ];
    return numericMcq(rng, {
      prompt: {
        text: `${scene} At the current output, the figures per unit are as shown. What is the ${asked} per unit?`,
        tables: [{ head: ['Measure', 'Rupees per unit'], rows: [[g1, rupees(v1)], [g2, rupees(v2)]] }],
      },
      conventions: [`Social ${harm ? 'cost' : 'benefit'} = private ${harm ? 'cost' : 'benefit'} + external ${harm ? 'cost' : 'benefit'}.`],
      hints: [`The social ${harm ? 'cost' : 'benefit'} is everything society ${harm ? 'gives up' : 'gains'}: the private part plus the effect on others.`],
      working: [
        sum
          ? { title: asked.charAt(0).toUpperCase() + asked.slice(1), text: `${rupees(priv)} + ${rupees(ext)} = ${rupees(social)}` }
          : { title: asked.charAt(0).toUpperCase() + asked.slice(1), text: `${rupees(social)} − ${rupees(priv)} = ${rupees(ext)}` },
      ],
      explanation: sum
        ? `The ${asked} is the private figure plus the external one: ${rupees(answer)} per unit.`
        : `The ${asked} is the social figure less the private one: ${rupees(answer)} per unit.`,
      answer,
      errors,
      format: RUPEES,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const val = (label: string) => readNumber(rows.find((r) => r[0] === label)?.[1]);
    const t = q.prompt.text;
    let expected = NaN;
    if (t.includes('the marginal social cost per unit')) expected = val('Marginal private cost') + val('Marginal external cost');
    else if (t.includes('the marginal social benefit per unit')) expected = val('Marginal private benefit') + val('Marginal external benefit');
    else if (t.includes('the marginal external cost per unit')) expected = val('Marginal social cost') - val('Marginal private cost');
    else if (t.includes('the marginal external benefit per unit')) expected = val('Marginal social benefit') - val('Marginal private benefit');
    const hits = q.options.filter((o) => near(readNumber(o.text), expected));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c5: market output against the efficient output

const MORE = 'More than the socially efficient output';
const LESS = 'Less than the socially efficient output';
const EQUAL = 'Equal to the socially efficient output';
const NONE = 'None at all: the market will not supply the good';

interface OutputScene {
  marker: string;
  text: (town: string) => string;
  harmful: boolean;
}

const OUTPUT_SCENES: OutputScene[] = [
  { marker: 'pour waste into a lake', text: (t) => `Paper mills near ${t} pour waste into a lake used by fishing villages, and pay nothing for the damage.`, harmful: true },
  { marker: 'diesel generators', text: (t) => `Shops in ${t} run diesel generators whose fumes and noise trouble the whole street.`, harmful: true },
  { marker: 'cheap pesticide', text: (t) => `Farmers near ${t} buy a cheap pesticide that, when sprayed, kills the bees kept by neighbouring beekeepers.`, harmful: true },
  { marker: 'typhoid vaccine', text: (t) => `Families in ${t} pay for a typhoid vaccine that also protects their unvaccinated neighbours.`, harmful: false },
  { marker: 'fire-safety training', text: (t) => `Shopkeepers in ${t} pay for fire-safety training, which also protects the shops next door.`, harmful: false },
  { marker: 'restore old houses', text: (t) => `Owners in the old quarter of ${t} restore old houses, which makes the whole area more attractive to visitors.`, harmful: false },
];

export const externalityOutputTemplate: Template<McqQuestion> = {
  ...mcqMeta('externality-output', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const s = rng.pick(OUTPUT_SCENES);
    const right = s.harmful ? MORE : LESS;
    const wrongWay = s.harmful ? LESS : MORE;
    const errors: CommonError<string>[] = [
      err(
        wrongWay,
        s.harmful ? 'Treated the market output of a good with an external cost as below the efficient level.' : 'Treated the market output of a good with an external benefit as above the efficient level.',
        s.harmful
          ? 'Producers ignore the external cost, so the market supply lies below marginal social cost and the market produces too much, not too little.'
          : 'Buyers ignore the benefit to others, so market demand lies below marginal social benefit and the market produces too little, not too much.',
        true,
      ),
      err(EQUAL, 'Thought the market already counts every cost and benefit.', `The market counts only private ${s.harmful ? 'costs' : 'benefits'}; the effect on third parties is left out of the price.`),
      err(NONE, 'Thought the market will not supply the good at all.', 'The good is traded because buyers value it; the problem is the quantity, not whether it is supplied.'),
    ];
    return textMcq(rng, {
      prompt: { text: `${s.text(c.town)} How does the quantity the market produces compare with the socially efficient output?` },
      conventions: ['The socially efficient output is where marginal social benefit equals marginal social cost.'],
      hints: [s.harmful ? 'Who bears the damage, and does the producer count it as a cost?' : 'Who gains from the benefit to others, and does the buyer count it when deciding how much to buy?'],
      working: s.harmful
        ? [
            { title: 'What the market counts', text: 'Producers supply up to where price equals marginal private cost, ignoring the external cost.' },
            { title: 'Comparison', text: 'Marginal social cost lies above marginal private cost, so the efficient output is lower: the market produces too much.' },
          ]
        : [
            { title: 'What the market counts', text: 'Buyers buy up to where their own marginal benefit equals the price, ignoring the benefit to others.' },
            { title: 'Comparison', text: 'Marginal social benefit lies above marginal private benefit, so the efficient output is higher: the market produces too little.' },
          ],
      explanation: s.harmful
        ? 'With an external cost, the market produces more than the efficient output, because the price leaves out the damage done to others.'
        : 'With an external benefit, the market produces less than the efficient output, because buyers do not count the benefit to others.',
      correct: right,
      errors,
    });
  }),
  verify(q) {
    const hits = OUTPUT_SCENES.filter((s) => q.prompt.text.includes(s.marker));
    if (hits.length !== 1) return false;
    const want = hits[0]?.harmful ? MORE : LESS;
    const shown = q.options.filter((o) => o.text === want);
    return shown.length === 1 && shown[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c5: statements about externalities

const EXT_STATEMENTS: Statement[] = [
  {
    text: 'Marginal social cost equals marginal private cost plus marginal external cost.',
    truth: true,
    reason: 'Society bears the producer’s own cost and the cost pushed onto third parties, so the two are added.',
    mistake: 'Did not see that social cost includes the external cost.',
    why: 'Social cost counts everyone’s cost, inside and outside the deal.',
  },
  {
    text: 'With a negative production externality, at the market output marginal social cost exceeds marginal social benefit.',
    truth: true,
    reason: 'The market stops where marginal private cost equals the price, but the true cost of the last units, including the damage, is higher than their value.',
    mistake: 'Did not see that the last units cost society more than they are worth.',
    why: 'Overproduction means units are made whose social cost exceeds their benefit.',
  },
  {
    text: 'With a positive consumption externality, marginal social benefit exceeds marginal private benefit, so the market output is below the efficient level.',
    truth: true,
    reason: 'Buyers ignore the benefit to others, so they buy less than the quantity at which marginal social benefit equals marginal cost.',
    mistake: 'Did not link a positive externality to under-production.',
    why: 'Benefits that buyers do not count lead to too little being bought.',
  },
  {
    text: 'An externality is a cost or benefit that falls on a third party who is not part of the market deal and is not paid or charged for it.',
    truth: true,
    reason: 'The defining feature is a side effect on someone outside the deal that the price does not reflect.',
    mistake: 'Did not recognise the definition of an externality.',
    why: 'An externality is a side effect outside the price.',
  },
  {
    text: 'The welfare loss from an externality comes from the units produced beyond, or short of, the output where marginal social benefit equals marginal social cost.',
    truth: true,
    reason: 'Each unit beyond the efficient output costs society more than it is worth, and each unit short of it would have been worth more than it costs.',
    mistake: 'Did not see where the welfare loss comes from.',
    why: 'The loss is the value lost on the wrong units, measured against the efficient output.',
  },
  {
    text: 'With a negative externality, the market output is below the socially efficient level.',
    truth: false,
    reason: 'Producers ignore the external cost, so they produce more than the efficient output, not less.',
    mistake: 'Treated a negative externality’s market output as below the efficient level.',
    why: 'Leaving a cost out of the price makes the good look cheaper to make, so too much is made.',
  },
  {
    text: 'A negative production externality makes the market price higher than the efficient price.',
    truth: false,
    reason: 'The market price leaves out the external cost, so it is lower than the price at the efficient output.',
    mistake: 'Thought an external cost raises the market price.',
    why: 'The producer does not pay the external cost, so it does not reach the price.',
  },
  {
    text: 'The marginal external cost is part of what the producer pays, so it is already in the market supply curve.',
    truth: false,
    reason: 'The external cost falls on third parties; the supply curve reflects only the producer’s own marginal cost.',
    mistake: 'Thought the producer already pays the external cost.',
    why: 'If the producer paid it, it would not be external.',
  },
  {
    text: 'With a positive externality, marginal private benefit is greater than marginal social benefit.',
    truth: false,
    reason: 'A positive externality adds a benefit to others, so marginal social benefit is greater than marginal private benefit.',
    mistake: 'Reversed private and social benefit.',
    why: 'Social benefit is private benefit plus the external benefit.',
  },
  {
    text: 'The socially efficient output of a polluting good is always zero.',
    truth: false,
    reason: 'The efficient output is where marginal social benefit equals marginal social cost, which is usually a positive quantity below the market output.',
    mistake: 'Thought any pollution makes the good worthless to society.',
    why: 'Up to the efficient output, the good is worth more than its full cost, damage included.',
  },
];

export const externalityStatementTemplate = statementTemplate({
  name: 'externality-statement',
  conceptId: 'c5',
  difficulty: 'complex',
  leads: [
    (c) => `${c.who} is checking notes on externalities and social cost.`,
    () => 'Read these statements about externalities and efficiency.',
    (c) => `A pollution board in ${c.state} is explaining why a polluting industry is over-producing.`,
  ],
  statements: EXT_STATEMENTS,
  hints: ['Social = private + external. Compare the market output with the output where marginal social benefit equals marginal social cost.'],
  keyTexts: ['With a negative externality, the market output is below the socially efficient level.', 'With a positive externality, marginal private benefit is greater than marginal social benefit.'],
});

// ---------------------------------------------------------------- c8: which measure corrects the failure

const TAX = 'A tax on each unit equal to the marginal external cost at the efficient output';
const SUBSIDY = 'A subsidy on each unit equal to the marginal external benefit at the efficient output';
const STATE = 'Supply by the government, paid for out of general taxation';
const RULES = 'Rules that require licensing, quality labels or disclosure of information';
const LEAVE = 'Leaving it to the market, since buyers and sellers pay the market price';

const MEASURE_MEANINGS: Record<string, string> = {
  [TAX]: 'A Pigouvian tax makes producers pay the external cost, which corrects over-production caused by a negative externality.',
  [SUBSIDY]: 'A Pigouvian subsidy pays for the external benefit, which corrects under-production caused by a positive externality.',
  [STATE]: 'Public provision corrects the non-supply of a public good, which no one can be charged for.',
  [RULES]: 'Licensing, labels and disclosure correct a lack of information about quality.',
  [LEAVE]: 'The market price leaves out the failure described, so leaving it alone does not correct anything.',
};

const MEASURE_SITUATIONS: Situation[] = [
  {
    marker: 'releases gases that harm residents',
    text: (c) => `A fertiliser plant near ${c.town} releases gases that harm residents. Each extra tonne of output adds to the harm, and the plant pays nothing for it.`,
    answer: TAX,
    key: SUBSIDY,
    keyWhy: 'A subsidy lowers the plant’s cost and raises its output, so the over-production gets worse; the producer must instead be made to pay the external cost.',
    because: 'The plant over-produces because it ignores the external cost; a tax equal to that cost makes it count the damage.',
    exclude: [RULES],
  },
  {
    marker: 'diesel buses that foul the air',
    text: (c) => `Private operators in ${c.town} run old diesel buses that foul the air, and the cost of the fumes falls on everyone in the city.`,
    answer: TAX,
    key: SUBSIDY,
    keyWhy: 'Paying operators more per trip would add trips and fumes; the external cost has to be charged to them.',
    because: 'The operators ignore the cost of the fumes; a per-unit tax equal to that cost corrects the over-supply.',
    exclude: [RULES],
  },
  {
    marker: 'hepatitis vaccine',
    text: (c) => `Families in ${c.town} buy too few doses of a hepatitis vaccine, although every dose also protects other people.`,
    answer: SUBSIDY,
    key: TAX,
    keyWhy: 'A tax would raise the price and cut vaccination further; an external benefit calls for a payment that encourages more doses.',
    because: 'Buyers ignore the benefit to others and buy too few doses; a subsidy equal to that benefit raises output to the efficient level.',
    exclude: [STATE],
  },
  {
    marker: 'train too few apprentices',
    text: (c) => `Workshops in ${c.town} train too few apprentices, because other firms later hire the trained workers without paying for the training.`,
    answer: SUBSIDY,
    key: TAX,
    keyWhy: 'Taxing training would reduce it further; the external benefit needs to be paid for to raise training.',
    because: 'The workshops cannot capture the benefit to other firms; a subsidy equal to that benefit raises training to the efficient level.',
    exclude: [STATE],
  },
  {
    marker: 'flood embankment',
    text: (c) => `A flood embankment would protect every house in ${c.town}, but no one can be kept from the protection, so no private firm will build it.`,
    answer: STATE,
    key: LEAVE,
    keyWhy: 'Left to the market, everyone waits for others to pay and the embankment is never built; free riding cannot be priced away.',
    because: 'The embankment is a public good, so the government supplies it and pays from taxes.',
    exclude: [SUBSIDY],
  },
  {
    marker: 'adulterated cooking oil',
    text: (c) => `Shoppers in ${c.town} cannot tell pure cooking oil from adulterated cooking oil, and honest sellers are losing out.`,
    answer: RULES,
    key: LEAVE,
    keyWhy: 'Left alone, buyers still cannot judge quality, so adulterated oil keeps driving out pure oil.',
    because: 'The failure is a lack of information; licensing and quality labels let buyers tell good oil from bad.',
    exclude: [STATE],
  },
];

export const policyTemplate = classifyTemplate({
  name: 'policy-for-failure',
  conceptId: 'c8',
  difficulty: 'complex',
  version: 2,
  situations: MEASURE_SITUATIONS,
  meanings: MEASURE_MEANINGS,
  ask: ['Which measure most directly corrects this market failure?', 'Which policy best targets the source of this failure?'],
  hints: ['Name the failure first: an external cost, an external benefit, a public good, or missing information.', 'A tax discourages and a subsidy encourages: which way must output move?'],
  mistake: (label) =>
    ({
      [TAX]: 'Chose a Pigouvian tax.',
      [SUBSIDY]: 'Chose a Pigouvian subsidy.',
      [STATE]: 'Chose supply by the government.',
      [RULES]: 'Chose rules on licensing and disclosure.',
      [LEAVE]: 'Chose to leave it to the market.',
    })[label] ?? 'Chose a measure that does not fit.',
});

// ---------------------------------------------------------------- shared set-up for the Pigouvian questions

interface Good {
  name: string;
  unit: string;
  /** Plural unit word used in prices, as in 'rupees per bag'. */
  per: string;
}

const POLLUTING: Good[] = [
  { name: 'cement', unit: 'thousand bags', per: 'bag' },
  { name: 'a pesticide', unit: 'thousand litres', per: 'litre' },
  { name: 'dyed yarn', unit: 'thousand kg', per: 'kg' },
  { name: 'plastic granules', unit: 'thousand kg', per: 'kg' },
];

const HELPFUL: Good[] = [
  { name: 'a flu vaccine', unit: 'thousand doses', per: 'dose' },
  { name: 'health check-ups', unit: 'thousand check-ups', per: 'check-up' },
  { name: 'apprentice training', unit: 'thousand hours', per: 'hour' },
];

/** Parameters with whole-number outputs: efficient output, the gap k to the market output, and both curves. */
function linearSetup(rng: Rng, low: number, high: number) {
  const b = rng.int(1, 4);
  const d = rng.int(1, 4);
  const s = b + d;
  const k = rng.int(5, 15);
  const ext = s * k;
  const q = rng.step(40, 150, 5);
  const c = rng.step(low, high, 10);
  return { b, d, s, k, ext, q, c };
}

// ---------------------------------------------------------------- c8: efficient output under a Pigouvian tax

export const pigouOutputTemplate: Template<McqQuestion> = {
  ...mcqMeta('pigouvian-efficient-output', 'c8', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(POLLUTING);
    const { b, d, s, k, ext, q, c } = linearSetup(rng, 100, 250);
    const a = c + ext + s * q;
    const market = q + k;
    const fmt = units(g.unit);
    return numericMcq(rng, {
      prompt: {
        text: [
          `The market for ${g.name} in a district is described by these curves, with P in rupees per ${g.per} and Q in ${g.unit} a month:`,
          `Demand: ${priceDown(a, b)}`,
          `Marginal private cost of producers: ${priceUp(c, d)}`,
          `Production also causes damage to others of ${rupees(ext)} per ${g.per} at every output (the marginal external cost).`,
          `The government levies a Pigouvian tax equal to the marginal external cost. What output will the market now produce?`,
        ].join('\n'),
      },
      conventions: ['The marginal external cost is constant at every output.', 'The tax is levied on producers per unit sold.'],
      hints: ['The tax adds the external cost to the producers’ marginal cost: set demand equal to marginal private cost plus the tax.'],
      working: [
        { title: 'Marginal social cost', text: `${priceUp(c, d)} plus ${rupees(ext)} gives P = ${count(c + ext)} + ${d === 1 ? '' : d}Q` },
        { title: 'Set demand equal to it', text: `${count(a)} − ${b === 1 ? '' : b}Q = ${count(c + ext)} + ${d === 1 ? '' : d}Q, so ${s}Q = ${count(a - c - ext)} and Q = ${count(q)} ${g.unit}` },
        { title: 'Compare', text: `Without the tax the market would produce ${count(market)} ${g.unit}; the tax cuts output by ${count(k)} ${g.unit}.` },
      ],
      explanation: `With the tax, producers face the full social cost, so output falls to the efficient level of ${count(q)} ${g.unit}.`,
      answer: q,
      errors: [
        err(market, 'Ignored the external cost and gave the market output without the tax.', 'The tax is added to marginal private cost, so output must be lower than where demand meets marginal private cost alone.', true),
        err(q + 2 * k, 'Added the external cost to demand instead of to cost.', 'The damage is a cost of production, so it raises the cost curve; adding it to demand raises output instead of cutting it.'),
        err(q - k, 'Counted the external cost twice, adding it to cost and taking it off demand as well.', 'The tax shifts only the cost curve up by the external cost; counting it twice cuts output too far.'),
      ],
      format: fmt,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const dem = readPriceDown(t);
    const cost = readPriceUp(t.slice(t.indexOf('Marginal private cost')));
    const ext = rupeesIn(t)[0];
    if (!dem || !cost || ext === undefined) return false;
    const want = externalCost(dem[0], dem[1], cost[0], cost[1], ext).efficient;
    const hits = q.options.filter((o) => near(readNumber(o.text), want));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c8: prices after a Pigouvian tax

export const pigouPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('pigouvian-price-after-tax', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(POLLUTING);
    const { b, d, s, k, ext, q, c } = linearSetup(rng, 100, 250);
    const a = c + ext + s * q;
    const marketQ = q + k;
    const marketP = a - b * marketQ;
    const buyers = a - b * q;
    const sellers = buyers - ext;
    const askBuyers = rng.bool();
    const per = `per ${g.per}`;
    const errors: CommonError<number>[] = askBuyers
      ? [
          err(marketP + ext, 'Assumed the whole tax is passed on to buyers.', 'As the price rises buyers cut purchases, so producers can pass on only part of the tax; the rest comes out of the price they keep.', true),
          err(marketP, 'Gave the price before the tax.', 'The tax shifts the cost curve up, so the price buyers pay rises.'),
          err(sellers, 'Gave the price producers keep after paying the tax.', 'Buyers pay the price on the demand curve at the new output; producers keep that price less the tax.'),
        ]
      : [
          err(buyers, 'Gave the price buyers pay.', 'Producers hand the tax to the government, so they keep the buyers’ price less the tax.', true),
          err(marketP, 'Thought producers keep the price they had before the tax.', 'Part of the tax falls on producers, so the price they keep falls.'),
          err(marketP - ext, 'Assumed producers bear the whole tax.', 'Buyers also pay part of the tax through a higher price, so producers keep more than the old price less the full tax.'),
        ];
    return numericMcq(rng, {
      prompt: {
        text: [
          `The market for ${g.name} is described by these curves, with P in rupees ${per} and Q in ${g.unit} a month:`,
          `Demand: ${priceDown(a, b)}`,
          `Marginal private cost of producers: ${priceUp(c, d)}`,
          `Each ${g.per} also causes ${rupees(ext)} of damage to others (the marginal external cost, the same at every output).`,
          `A Pigouvian tax equal to the marginal external cost is levied on producers. ${askBuyers ? `What price ${per} will buyers pay after the tax?` : `What price ${per} will producers keep after paying the tax?`}`,
        ].join('\n'),
      },
      conventions: ['The marginal external cost is constant at every output.', 'The tax is levied on producers per unit sold.'],
      hints: ['First find the new output, where demand meets marginal private cost plus the tax.', 'Buyers pay the demand price at that output; producers keep that price less the tax.'],
      working: [
        { title: 'Output with the tax', text: `${count(a)} − ${b === 1 ? '' : b}Q = ${count(c + ext)} + ${d === 1 ? '' : d}Q, so Q = ${count(q)} ${g.unit}` },
        { title: 'Price buyers pay', text: `P = ${count(a)} − ${b === 1 ? '' : `${b} × `}${count(q)} = ${rupees(buyers)}` },
        { title: 'Price producers keep', text: `${rupees(buyers)} − ${rupees(ext)} = ${rupees(sellers)}` },
        { title: 'Before the tax', text: `Output ${count(marketQ)} ${g.unit} at ${rupees(marketP)} ${per}` },
      ],
      explanation: `The tax of ${rupees(ext)} is shared: buyers pay ${rupees(buyers - marketP)} more than before and producers keep ${rupees(marketP - sellers)} less. ${askBuyers ? `Buyers pay ${rupees(buyers)}.` : `Producers keep ${rupees(sellers)}.`}`,
      answer: askBuyers ? buyers : sellers,
      errors,
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const dem = readPriceDown(t);
    const cost = readPriceUp(t.slice(t.indexOf('Marginal private cost')));
    const ext = rupeesIn(t)[0];
    if (!dem || !cost || ext === undefined) return false;
    const r = externalCost(dem[0], dem[1], cost[0], cost[1], ext);
    const want = t.includes('will buyers pay') ? r.buyersPay : t.includes('will producers keep') ? r.sellersKeep : NaN;
    const hits = q.options.filter((o) => near(readNumber(o.text), want));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c8: efficient output under a Pigouvian subsidy

export const subsidyOutputTemplate: Template<McqQuestion> = {
  ...mcqMeta('subsidy-efficient-output', 'c8', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(HELPFUL);
    const { b, d, s, k, ext, q, c } = linearSetup(rng, 150, 300);
    const a = c - ext + s * q;
    if (a <= c + s * 10) return null;
    const market = q - k;
    if (market - k <= 0) return null;
    return numericMcq(rng, {
      prompt: {
        text: [
          `The market for ${g.name} in a city is described by these curves, with P in rupees per ${g.per} and Q in ${g.unit} a year:`,
          `Demand (marginal private benefit): ${priceDown(a, b)}`,
          `Marginal cost of suppliers: ${priceUp(c, d)}`,
          `Each ${g.per} also gives others a benefit of ${rupees(ext)} (the marginal external benefit, the same at every output).`,
          `The government pays suppliers a Pigouvian subsidy equal to the marginal external benefit. What output will the market now produce?`,
        ].join('\n'),
      },
      conventions: ['The marginal external benefit is constant at every output.', 'The subsidy is paid to suppliers per unit sold.'],
      hints: ['The subsidy lowers the suppliers’ marginal cost by the external benefit: set demand equal to marginal cost less the subsidy.'],
      working: [
        { title: 'Marginal cost after the subsidy', text: `${priceUp(c, d)} less ${rupees(ext)} gives P = ${count(c - ext)} + ${d === 1 ? '' : d}Q` },
        { title: 'Set demand equal to it', text: `${count(a)} − ${b === 1 ? '' : b}Q = ${count(c - ext)} + ${d === 1 ? '' : d}Q, so ${s}Q = ${count(a - c + ext)} and Q = ${count(q)} ${g.unit}` },
        { title: 'Compare', text: `Without the subsidy the market would produce ${count(market)} ${g.unit}; the subsidy raises output by ${count(k)} ${g.unit}.` },
      ],
      explanation: `The subsidy makes the market count the benefit to others, so output rises to the efficient level of ${count(q)} ${g.unit}, where marginal social benefit equals marginal cost.`,
      answer: q,
      errors: [
        err(market, 'Ignored the external benefit and gave the market output without the subsidy.', 'The subsidy lowers suppliers’ marginal cost, so output must be higher than where demand meets marginal cost alone.', true),
        err(market - k, 'Treated the external benefit as a cost, which cuts output.', 'A benefit to others calls for more output; adding it to cost moves output the wrong way.'),
        err(q + k, 'Counted the external benefit twice, lowering cost and raising demand as well.', 'The subsidy shifts only the cost curve down by the external benefit; counting it twice overshoots.'),
      ],
      format: units(g.unit),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const dem = readPriceDown(t);
    const cost = readPriceUp(t.slice(t.indexOf('Marginal cost of suppliers')));
    const ext = rupeesIn(t)[0];
    if (!dem || !cost || ext === undefined) return false;
    const want = externalBenefit(dem[0], dem[1], cost[0], cost[1], ext).efficient;
    const hits = q.options.filter((o) => near(readNumber(o.text), want));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c9: what a price control does

const SHORT = 'A shortage: quantity demanded exceeds quantity supplied';
const GLUT = 'A surplus: quantity supplied exceeds quantity demanded';
const TRADE_MORE = 'More of the good is bought and sold than before';

const CONTROLLED = [
  { good: 'sugar', per: 'kg', low: 30, high: 50 },
  { good: 'kerosene', per: 'litre', low: 40, high: 70 },
  { good: 'rice', per: 'kg', low: 30, high: 60 },
  { good: 'milk', per: 'litre', low: 40, high: 64 },
] as const;

export const controlEffectTemplate: Template<McqQuestion> = {
  ...mcqMeta('price-control-effect', 'c9', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const g = rng.pick(CONTROLLED);
    const eq = rng.step(g.low, g.high, 2);
    const ceiling = rng.bool();
    const binding = rng.bool();
    const gap = rng.step(4, 10, 2);
    const set = ceiling === binding ? eq - gap : eq + gap;
    const none = `No effect: the price stays at the equilibrium of ${rupees(eq)}`;
    const kind = ceiling ? `a maximum price (price ceiling) of ${rupees(set)}` : `a minimum price (price floor) of ${rupees(set)}`;
    let right: string;
    let key: CommonError<string>;
    if (binding && ceiling) {
      right = SHORT;
      key = err(GLUT, 'Mixed up a price ceiling with a price floor.', 'A ceiling below equilibrium holds the price down, so buyers want more and sellers offer less: a shortage, not a surplus.', true);
    } else if (binding) {
      right = GLUT;
      key = err(SHORT, 'Mixed up a price floor with a price ceiling.', 'A floor above equilibrium holds the price up, so sellers offer more and buyers want less: a surplus, not a shortage.', true);
    } else if (ceiling) {
      right = none;
      key = err(SHORT, 'Thought every price ceiling causes a shortage.', `A ceiling above the equilibrium price does not bind: the market price of ${rupees(eq)} is already below it.`, true);
    } else {
      right = none;
      key = err(GLUT, 'Thought every price floor causes a surplus.', `A floor below the equilibrium price does not bind: the market price of ${rupees(eq)} is already above it.`, true);
    }
    const errors: CommonError<string>[] = [
      key,
      err(TRADE_MORE, 'Thought a controlled price raises the quantity traded.', 'At a binding control the quantity traded is the smaller of the quantities demanded and supplied, so it falls; a control that does not bind changes nothing.'),
      ...[SHORT, GLUT, none]
        .filter((x) => x !== right && x !== key.value)
        .map((x) =>
          err(
            x,
            x === none ? 'Thought the control does not bind.' : x === SHORT ? 'Expected a shortage.' : 'Expected a surplus.',
            x === none
              ? `The control is set on the binding side of the equilibrium price of ${rupees(eq)}, so it changes the market.`
              : x === SHORT
                ? 'A shortage comes from a maximum price set below equilibrium; this is a minimum price below the market price, so it does not bind.'
                : 'A surplus comes from a minimum price set above equilibrium; this is a maximum price above the market price, so it does not bind.',
          ),
        ),
    ];
    return textMcq(rng, {
      prompt: { text: `The equilibrium price of ${g.good} in ${c.town} is ${rupees(eq)} per ${g.per}. The government sets ${kind} per ${g.per}. What happens in the market?` },
      conventions: ['Demand slopes downwards and supply slopes upwards; nothing else changes.'],
      hints: ['A ceiling binds only below the equilibrium price; a floor binds only above it.'],
      working: [
        { title: 'Does it bind?', text: binding ? `Yes: ${rupees(set)} is ${ceiling ? 'below' : 'above'} the equilibrium price of ${rupees(eq)}.` : `No: ${rupees(set)} is ${ceiling ? 'above' : 'below'} the equilibrium price of ${rupees(eq)}.` },
        { title: 'Result', text: right },
      ],
      explanation: binding
        ? ceiling
          ? 'A ceiling below the equilibrium price raises the quantity demanded and lowers the quantity supplied, leaving a shortage.'
          : 'A floor above the equilibrium price raises the quantity supplied and lowers the quantity demanded, leaving a surplus.'
        : `The control is set where the market price of ${rupees(eq)} already satisfies it, so the market is unaffected.`,
      correct: right,
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const eq = readNumber(/equilibrium price of [a-z]+ in [A-Za-z]+ is (₹ [\d,]+)/.exec(t)?.[1]);
    const max = /maximum price \(price ceiling\) of (₹ [\d,]+)/.exec(t);
    const min = /minimum price \(price floor\) of (₹ [\d,]+)/.exec(t);
    let want = '';
    if (max) want = readNumber(max[1]) < eq ? SHORT : 'No effect';
    else if (min) want = readNumber(min[1]) > eq ? GLUT : 'No effect';
    const hits = q.options.filter((o) => o.text.startsWith(want) && want !== '');
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c9: shortage under a price ceiling

const RATIONED = [
  { good: 'sugar', unit: 'kg', per: 'kg' },
  { good: 'kerosene', unit: 'litres', per: 'litre' },
  { good: 'rice', unit: 'kg', per: 'kg' },
  { good: 'wheat flour', unit: 'kg', per: 'kg' },
] as const;

const SLOPES = [10, 20, 25, 30, 40, 50];

export const ceilingShortageTemplate: Template<McqQuestion> = {
  ...mcqMeta('ceiling-shortage', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const g = rng.pick(RATIONED);
    const b = rng.pick(SLOPES);
    const d = rng.pick(SLOPES.filter((x) => x !== b));
    const pe = rng.step(20, 60, 2);
    const m = rng.int(2, 8);
    const qe = rng.step(1500, 6000, 100);
    const a = qe + b * pe;
    const cc = qe - d * pe;
    const pc = pe - m;
    const qd = a - b * pc;
    const qs = cc + d * pc;
    const shortage = qd - qs;
    if (qs <= 0) return null;
    return numericMcq(rng, {
      prompt: {
        text: [
          `In the market for ${g.good} in ${c.town}, with P in rupees per ${g.per} and quantities in ${g.unit} a day:`,
          `Demand: ${demandLine(a, b)}`,
          `Supply: ${supplyLine(cc, d)}`,
          `The government fixes a maximum price of ${rupees(pc)} per ${g.per}. What is the shortage at this price?`,
        ].join('\n'),
      },
      conventions: ['The shortage is quantity demanded less quantity supplied at the controlled price.'],
      hints: ['Put the controlled price into both equations.', 'The shortage is the gap between the two quantities at that price.'],
      working: [
        { title: 'Quantity demanded', text: `${count(a)} − ${b} × ${pc} = ${count(qd)} ${g.unit}` },
        { title: 'Quantity supplied', text: `${supplyLine(cc, d).replace('Qs = ', '').replace('P', ` × ${pc}`)} = ${count(qs)} ${g.unit}` },
        { title: 'Shortage', text: `${count(qd)} − ${count(qs)} = ${count(shortage)} ${g.unit}` },
        { title: 'Check against equilibrium', text: `The equilibrium is ${rupees(pe)} and ${count(qe)} ${g.unit}; the ceiling is ${rupees(m)} below it.` },
      ],
      explanation: `At ${rupees(pc)} buyers want ${count(qd)} ${g.unit} but sellers offer only ${count(qs)}, a shortage of ${count(shortage)} ${g.unit}.`,
      answer: shortage,
      errors: [
        err(b * m, 'Measured only how far quantity demanded rises above the equilibrium quantity.', 'The shortage also includes the fall in quantity supplied below the equilibrium quantity; compare the two quantities at the ceiling.', true),
        err(d * m, 'Measured only how far quantity supplied falls below the equilibrium quantity.', 'Quantity demanded also rises at the lower price; the shortage is the whole gap at the ceiling.'),
        err(qs, 'Gave the quantity supplied at the ceiling.', 'That is the quantity actually traded; the shortage is the demand left unmet.'),
        err(qd, 'Gave the quantity demanded at the ceiling.', 'The shortage is quantity demanded less quantity supplied, not quantity demanded alone.'),
      ],
      format: units(g.unit),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const dem = readDemand(t);
    const sup = readSupply(t);
    const pc = readNumber(/maximum price of (₹ [\d,]+)/.exec(t)?.[1]);
    if (!dem || !sup) return false;
    const want = atPrice(dem[0], dem[1], sup[0], sup[1], pc).gap;
    const hits = q.options.filter((o) => near(readNumber(o.text), want));
    return want > 0 && hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c9: cost of buying the surplus at a support price

export const floorCostTemplate: Template<McqQuestion> = {
  ...mcqMeta('floor-surplus-cost', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const crop = rng.pick(['wheat', 'paddy', 'gram', 'maize']);
    const b = rng.int(2, 6);
    const d = rng.pick([2, 3, 4, 5, 6].filter((x) => x !== b));
    const pe = rng.step(1800, 2400, 50);
    const m = rng.step(100, 300, 50);
    const qe = rng.step(6000, 15000, 500);
    const a = qe + b * pe;
    const cc = qe - d * pe;
    const pf = pe + m;
    const qd = a - b * pf;
    const qs = cc + d * pf;
    const surplus = qs - qd;
    return numericMcq(rng, {
      prompt: {
        text: [
          `In a mandi in ${c.state}, the market for ${crop} is described by these equations, with P in rupees per quintal and quantities in quintals a week:`,
          `Demand: ${demandLine(a, b)}`,
          `Supply: ${supplyLine(cc, d)}`,
          `The government announces a minimum support price of ${rupees(pf)} per quintal and buys whatever is left unsold at that price. How much does the government spend each week?`,
        ].join('\n'),
      },
      conventions: ['The government buys the whole surplus at the support price.', 'Quantities are whole quintals and amounts are whole rupees.'],
      hints: ['Put the support price into both equations to find the surplus.', 'The government pays the support price on every quintal of the surplus.'],
      working: [
        { title: 'Quantity supplied', text: `${supplyLine(cc, d).replace('Qs = ', '').replace('P', ` × ${count(pf)}`)} = ${count(qs)} quintals` },
        { title: 'Quantity demanded', text: `${count(a)} − ${b} × ${count(pf)} = ${count(qd)} quintals` },
        { title: 'Surplus', text: `${count(qs)} − ${count(qd)} = ${count(surplus)} quintals` },
        { title: 'Spending', text: `${count(surplus)} × ${rupees(pf)} = ${rupees(surplus * pf)}` },
      ],
      explanation: `The support price of ${rupees(pf)} is ${rupees(m)} above the equilibrium of ${rupees(pe)}, leaving a surplus of ${count(surplus)} quintals that costs ${rupees(surplus * pf)} to buy.`,
      answer: surplus * pf,
      errors: [
        err(surplus * pe, 'Valued the surplus at the equilibrium price.', 'The government buys at the support price it has announced, not at the market price that would have ruled without it.', true),
        err(qs * pf, 'Bought the whole quantity supplied.', 'Private buyers still take the quantity demanded at the support price; the government buys only what is left over.'),
        err(d * m * pf, 'Counted only the rise in quantity supplied above the equilibrium quantity.', 'The surplus also includes the fall in quantity demanded at the higher price.'),
        err(b * m * pf, 'Counted only the fall in quantity demanded below the equilibrium quantity.', 'The surplus also includes the extra quantity supplied at the higher price.'),
        err(surplus * m, 'Multiplied the surplus by the gap between the support price and the equilibrium price.', 'The government pays the full support price on each quintal it buys.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const dem = readDemand(t);
    const sup = readSupply(t);
    const pf = readNumber(/support price of (₹ [\d,]+)/.exec(t)?.[1]);
    if (!dem || !sup) return false;
    const gap = atPrice(dem[0], dem[1], sup[0], sup[1], pf).gap;
    const want = -gap * pf;
    const hits = q.options.filter((o) => near(readNumber(o.text), want));
    return gap < 0 && hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c9: statements about price controls

const CONTROL_STATEMENTS: Statement[] = [
  {
    text: 'A price ceiling set below the equilibrium price causes a shortage, which may lead to queues, rationing and black markets.',
    truth: true,
    reason: 'At the lower price buyers want more than sellers offer, and the unmet demand is shared out by queues, ration cards or illegal sales at higher prices.',
    mistake: 'Missed the consequences of a binding price ceiling.',
    why: 'A binding ceiling leaves demand unmet, and rationing or black markets follow.',
  },
  {
    text: 'A price floor set above the equilibrium price causes a surplus, which the government may have to buy and store.',
    truth: true,
    reason: 'At the higher price sellers offer more than buyers want, so the government buys the excess to keep the floor in place.',
    mistake: 'Missed the consequences of a binding price floor.',
    why: 'A binding floor leaves goods unsold, which the government must absorb.',
  },
  {
    text: 'A price ceiling set above the equilibrium price has no effect on the market.',
    truth: true,
    reason: 'The market price is already below the ceiling, so the ceiling does not bind.',
    mistake: 'Thought every price ceiling changes the market.',
    why: 'A ceiling bites only if it is below the price the market would set.',
  },
  {
    text: 'Under a binding price ceiling, the quantity actually bought and sold equals the quantity supplied at the ceiling.',
    truth: true,
    reason: 'Buyers want more than is offered, so trade is limited to what sellers supply at the ceiling.',
    mistake: 'Thought the quantity traded follows demand at a binding ceiling.',
    why: 'No one can buy what sellers do not offer.',
  },
  {
    text: 'Under a binding price floor, the quantity actually bought by private buyers equals the quantity demanded at the floor.',
    truth: true,
    reason: 'Sellers offer more than buyers want, so private purchases are limited to the quantity demanded at the floor.',
    mistake: 'Thought private buyers take the whole quantity supplied at a binding floor.',
    why: 'Buyers cannot be made to buy more than they want at the floor price.',
  },
  {
    text: 'A minimum wage set above the equilibrium wage can reduce the number of workers employed.',
    truth: true,
    reason: 'A minimum wage is a price floor in the labour market; above equilibrium it raises the supply of labour and cuts the quantity employers hire.',
    mistake: 'Did not see a minimum wage as a price floor.',
    why: 'Above the equilibrium wage, employers want fewer workers than offer themselves.',
  },
  {
    text: 'A price ceiling is a minimum price set above the equilibrium price.',
    truth: false,
    reason: 'A price ceiling is a maximum price, which binds when it is set below the equilibrium price; a minimum price is a price floor.',
    mistake: 'Mixed up a price ceiling with a price floor.',
    why: 'Ceiling means a maximum, floor means a minimum.',
  },
  {
    text: 'A price floor set above the equilibrium price causes a shortage.',
    truth: false,
    reason: 'A floor above equilibrium causes a surplus: sellers offer more and buyers want less.',
    mistake: 'Mixed up the effect of a price floor with that of a price ceiling.',
    why: 'A higher price raises quantity supplied and cuts quantity demanded.',
  },
  {
    text: 'A binding price ceiling increases the quantity of the good supplied.',
    truth: false,
    reason: 'A ceiling below equilibrium lowers the price sellers receive, so they supply less.',
    mistake: 'Thought a lower controlled price raises supply.',
    why: 'Supply slopes upwards, so a lower price means a smaller quantity supplied.',
  },
  {
    text: 'Minimum support prices for crops are an example of a price ceiling.',
    truth: false,
    reason: 'A minimum support price is a price floor: it sets the lowest price farmers will get.',
    mistake: 'Mixed up a support price with a price ceiling.',
    why: 'Minimum means a floor, not a ceiling.',
  },
  {
    text: 'Rent control that holds rents below the market level increases the number of flats offered for rent.',
    truth: false,
    reason: 'Rent control is a binding ceiling, so landlords offer fewer flats and a shortage of rented housing follows.',
    mistake: 'Thought a rent ceiling raises the supply of flats.',
    why: 'A lower controlled rent makes letting less rewarding, so fewer flats are offered.',
  },
];

export const controlStatementTemplate = statementTemplate({
  name: 'price-control-statement',
  conceptId: 'c9',
  difficulty: 'complex',
  leads: [
    (c) => `${c.who} is comparing price ceilings and price floors before an economics test.`,
    () => 'Read these statements about government price controls.',
    (c) => `A civil supplies officer in ${c.state} is explaining what happens when the government fixes prices.`,
  ],
  statements: CONTROL_STATEMENTS,
  hints: ['A ceiling is a maximum price and binds below equilibrium; a floor is a minimum price and binds above it.'],
  keyTexts: ['A price ceiling is a minimum price set above the equilibrium price.', 'A price floor set above the equilibrium price causes a shortage.', 'Minimum support prices for crops are an example of a price ceiling.'],
});
