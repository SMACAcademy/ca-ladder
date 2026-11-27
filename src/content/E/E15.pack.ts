/**
 * E15 Fiscal functions and market failure: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Paper 4 is all one-mark MCQ, so every hand-written question is a
 * four-option MCQ whose wrong options are named confusions or exact slips. Curves are given as
 * equations or tables, never as a diagram to read. No dated or constitutional figure is taught as a
 * number: tax sharing between the centre and the states is taught as a mechanism.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E15';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'The three fiscal functions',
    oneLiner: 'Through its budget the government allocates resources to goods the market gets wrong, redistributes income, and stabilises employment and prices.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Centre and state finance',
    oneLiner: 'The centre holds the more buoyant taxes and the states the larger spending duties, so central taxes are shared and grants flow to the states.',
    links: ['c1'],
  },
  {
    id: 'c3',
    title: 'Market failure and its causes',
    oneLiner: 'A market fails when it produces too much, too little or none of a good: market power, externalities, public goods and poor information are the causes.',
    links: ['c4', 'c5', 'c7'],
  },
  {
    id: 'c4',
    title: 'Public goods and free riders',
    oneLiner: 'A pure public good is non-rival and non-excludable, so people ride free and the market supplies too little or none.',
    links: ['c3', 'c6'],
  },
  {
    id: 'c5',
    title: 'Externalities and social cost',
    oneLiner: 'Social cost is private cost plus external cost: a good with an external cost is over-produced, one with an external benefit under-produced.',
    links: ['c3', 'c8'],
  },
  {
    id: 'c6',
    title: 'Merit and demerit goods',
    oneLiner: 'Merit goods are undervalued and under-consumed, demerit goods overrated and over-consumed; neither is defined by rivalry or exclusion.',
    links: ['c4', 'c7'],
  },
  {
    id: 'c7',
    title: 'Information failure',
    oneLiner: 'When one side knows more, hidden facts before a deal cause adverse selection and hidden actions after it cause moral hazard.',
    links: ['c3', 'c6'],
  },
  {
    id: 'c8',
    title: 'Pigouvian taxes and subsidies',
    oneLiner: 'A per-unit tax equal to the marginal external cost, or a subsidy equal to the marginal external benefit, moves output to the efficient level.',
    links: ['c5'],
  },
  {
    id: 'c9',
    title: 'Price ceilings and price floors',
    oneLiner: 'A maximum price below equilibrium causes a shortage; a minimum price above equilibrium causes a surplus; a control on the other side does nothing.',
    links: ['c3'],
  },
];

// ---------------------------------------------------------------- hand-written questions (shared by checks)

interface HwSpec {
  id: string;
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

function mcq(s: HwSpec, templateId: string): McqQuestion {
  return {
    id: s.id,
    templateId,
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
      if (!e) throw new Error(`${s.id}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const hw = (n: number, s: Omit<HwSpec, 'id'>) => mcq({ ...s, id: `hw:${T}:${String(n).padStart(2, '0')}` }, HW);
const check = (n: number, s: Omit<HwSpec, 'id'>) => mcq({ ...s, id: `lesson:${T}:${String(n).padStart(2, '0')}` }, 'lesson');

const TAX_CONVENTIONS = ['The marginal external cost is constant at every output.', 'The tax is levied on producers per unit sold.'];

const lessonChecks: McqQuestion[] = [
  check(1, {
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'A dye works sells cloth where demand is P = 300 − Q and its marginal private cost is P = 60 + Q (P in rupees per metre, Q in thousand metres). Each metre causes ₹ 20 of damage downstream. A Pigouvian tax of ₹ 20 a metre is levied. What output will the market now produce?',
    conventions: TAX_CONVENTIONS,
    hints: ['Add the tax to marginal private cost and set it equal to demand.'],
    working: [
      ['Cost with the tax', 'P = 80 + Q'],
      ['Output', '300 − Q = 80 + Q, so 2Q = 220 and Q = 110 thousand metres'],
    ],
    explanation: 'The tax makes the dye works count the damage, so output falls from 120 to the efficient 110 thousand metres.',
    options: ['120 thousand metres', '130 thousand metres', '110 thousand metres', '100 thousand metres'],
    answer: 'c',
    errors: {
      a: { mistake: 'Ignored the external cost and gave the market output without the tax.', why: 'Demand meets marginal private cost alone at 120; the tax raises cost and cuts output.', key: true },
      b: { mistake: 'Added the external cost to demand instead of to cost.', why: 'The damage is a cost of production, so it raises the cost curve and lowers output.' },
      d: { mistake: 'Counted the external cost twice.', why: 'The tax shifts only the cost curve up by ₹ 20.' },
    },
  }),
  check(2, {
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'A cricket match is shown on free-to-air television. One more family switching it on does not reduce the picture anyone else gets. Which feature of a public good does this describe?',
    conventions: [],
    hints: ['Is the sentence about keeping people out, or about whether use leaves less for others?'],
    working: [['Feature', 'Use by one more viewer leaves as much for everyone else: non-rivalry.']],
    explanation: 'One more viewer takes nothing away from others, which is non-rivalry. Whether non-payers can be kept out is a separate feature, excludability.',
    options: ['Non-excludability', 'Non-rivalry', 'Free-rider problem', 'Merit good'],
    answer: 'b',
    errors: {
      a: { mistake: 'Mixed up non-rivalry with non-excludability.', why: 'Non-excludability is about keeping non-payers out; the sentence is about use leaving as much for others.', key: true },
      c: { mistake: 'Named the free-rider problem.', why: 'Free riding is the behaviour non-excludability leads to; the sentence describes a feature of the good.' },
      d: { mistake: 'Called it a merit good.', why: 'A merit good is one people undervalue; nothing here is about people undervaluing the match.' },
    },
  }),
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One river, many problems**',
      'Sangli’s river runs past a dye works, a row of farms and a fishing village. The dye works sells cloth at a good price, but its waste water kills fish downstream, and the villagers are paid nothing. The cloth is cheap because part of its cost lands on someone else.',
      '',
      'The town also wants a flood wall. Every house behind it would be safe, whether its owner paid or not, so no private builder can collect enough to build it. Meanwhile parents skip a vaccine that would also protect their neighbours’ children, a used-scooter market is full of bad scooters because buyers cannot tell good from bad, and when a drought pushes up the price of rice the state fixes a maximum price, and queues appear at the ration shops.',
      '',
      'In each case the market, left alone, gets the quantity wrong. This topic is about why that happens and what a government can do about it with its taxes, its spending and its rules.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**What the government’s budget is for**',
      '• **Allocation**: supplying goods the market will not (public goods such as a flood wall) and correcting what it supplies too much or too little of.',
      '• **Redistribution**: moving income towards what society thinks fair, with progressive taxes, transfers and subsidies on essentials.',
      '• **Stabilisation**: more spending or lower taxes in a slump to lift demand and jobs; less spending or higher taxes in a boom to check inflation.',
      '• **Centre and states**: both levels tax and spend. The centre holds the more buoyant taxes (tax on non-agricultural income, corporation tax, customs); the states levy land revenue, tax on agricultural income, excise on liquor and tax on vehicles; a sale within a state bears central and state GST. The states’ spending duties exceed their own revenue (**vertical imbalance**) and states differ in what they can raise (**horizontal imbalance**), so the Finance Commission recommends how central taxes are shared, and grants flow to the states.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Why markets fail, and the remedies**',
      '• **Causes**: market power, externalities, public goods, and incomplete or asymmetric information.',
      '• **Externality**: a cost or benefit to someone outside the deal. Marginal social cost = marginal private cost + marginal external cost; marginal social benefit = marginal private benefit + marginal external benefit. An external cost means the market produces **more** than the efficient output; an external benefit means it produces **less**.',
      '• **Merit goods** (schooling, vaccination) are undervalued and under-consumed; **demerit goods** (cigarettes, liquor) are over-consumed. They can be priced and withheld, so they are not public goods.',
      '• **Information**: hidden facts before a deal cause **adverse selection**; hidden actions after it cause **moral hazard**. Remedies include disclosure rules, licensing, warranties, and sharing part of each loss.',
      '• **Pigouvian tax**: a tax per unit equal to the marginal external cost at the efficient output. **Pigouvian subsidy**: a payment per unit equal to the marginal external benefit.',
      '• **Price controls**: a **ceiling** is a maximum price and binds below equilibrium, causing a **shortage**; a **floor** is a minimum price and binds above equilibrium, causing a **surplus**.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Four kinds of goods, sorted by two questions',
      head: ['Rivalry', 'Excludable: non-payers can be kept out', 'Non-excludable: no one can be kept out'],
      rows: [
        ['Rival: use leaves less for others', 'Private good: a shirt, a packet of biscuits', 'Common access resource: fish in the open sea, groundwater'],
        ['Non-rival: use leaves as much for others', 'Club good: a cable TV channel, an uncrowded toll road', 'Pure public good: national defence, street lighting, a flood wall'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why a polluting good is over-produced**',
      'A producer expands output while the price covers its own marginal cost. The damage done to others is not in that cost, so the producer keeps going past the point where the full cost of one more unit, damage included, exceeds what buyers will pay. Every unit beyond the efficient output costs society more than it is worth.',
      'A tax equal to the marginal external cost puts the damage into the producer’s own cost, so the producer stops at the efficient output without anyone having to order it.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: a Pigouvian tax',
    steps: [
      { title: 'The facts', md: 'Demand for the dye works’ cloth is P = 600 − 2Q, its marginal private cost is P = 120 + 2Q (P in rupees per metre, Q in thousand metres), and each metre does ₹ 40 of damage downstream at every output.' },
      { title: 'Market output', md: '600 − 2Q = 120 + 2Q, so Q = 120 thousand metres at P = ₹ 360.' },
      { title: 'Marginal social cost', md: 'Add the damage: P = 160 + 2Q.' },
      { title: 'Efficient output', md: '600 − 2Q = 160 + 2Q, so Q = 110 thousand metres.' },
      { title: 'The tax and who pays it', md: 'A tax of ₹ 40 a metre brings output to 110. Buyers now pay 600 − 220 = ₹ 380 and the dye works keeps ₹ 380 − ₹ 40 = ₹ 340: the tax is shared, not passed on in full.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'Worked example: a price ceiling',
    md: 'Rice in a town market: demand Qd = 1,000 − 20P and supply Qs = 200 + 20P, with P in rupees per kg and Q in kg a day. The equilibrium is ₹ 20 and 600 kg. At a maximum price of ₹ 16 buyers want 680 kg but sellers offer 520 kg: a shortage of 160 kg. Only 520 kg is sold, so the rest of the demand is met by queues, ration cards or the black market. A maximum price of ₹ 22 would change nothing.',
    table: {
      head: ['Price per kg', 'Quantity demanded (kg)', 'Quantity supplied (kg)', 'Result'],
      rows: [
        [r(14), '720', '480', 'Shortage of 240 kg'],
        [r(16), '680', '520', 'Shortage of 160 kg'],
        [r(18), '640', '560', 'Shortage of 80 kg'],
        [r(20), '600', '600', 'Equilibrium'],
        [r(22), '560', '640', 'Surplus of 80 kg'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why a public good is not the same as a merit good**',
      'A public good is defined by two features of the good itself: no one can be kept from it, and one person’s use leaves as much for others. That is why no one can be charged and the market fails to supply it.',
      'A merit good, such as schooling, can be sold seat by seat and withheld from those who do not pay. The state supplies or subsidises it for a different reason: people value it less than it is worth to them.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E15.card-${String(n).padStart(2, '0')}`,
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
    'The allocation function',
    'The government decides how resources are divided between private and public goods: it supplies goods the market will not, and corrects goods the market supplies too much or too little of.',
    'A town builds storm-water drains no private firm would build, and the state subsidises a vaccine people under-buy.',
    'Calling any measure that helps poor people an allocation measure; sharing income is redistribution.',
  ),
  card(
    2,
    'c1',
    'The redistribution function',
    'The government changes the distribution of income and wealth towards what society considers fair, through progressive taxes, transfers and subsidies on essentials.',
    `Higher tax rates on large incomes pay for a pension of ${r(1500)} a month to elderly people with no income.`,
    'Thinking the market’s own distribution of income is fair, so redistribution is never needed.',
  ),
  card(
    3,
    'c1',
    'The stabilisation function',
    'The government uses its budget to keep employment high and prices stable: more spending or lower taxes in a slump, less spending or higher taxes in a boom.',
    'In a recession the government cuts income tax and spends more on roads; when prices race ahead it cuts spending and raises taxes.',
    'Prescribing a budget surplus for a recession, which takes demand out just when it is needed.',
  ),
  card(
    4,
    'c2',
    'Which level of government levies which tax',
    'Centre: tax on non-agricultural income, corporation tax, customs. States: land revenue, tax on agricultural income, excise on liquor for drinking, tax on vehicles. A sale within one state bears central GST and state GST.',
    'A farmer’s tax on income from paddy goes to the state; an engineer’s income tax on salary goes to the centre.',
    'Treating every income tax as central, forgetting that agricultural income is left to the states.',
  ),
  card(
    5,
    'c2',
    'Vertical and horizontal fiscal imbalance',
    'Vertical: the states’ own revenue falls short of their spending duties, while the centre holds the buoyant taxes. Horizontal: states differ in their ability to raise revenue. The Finance Commission recommends how central taxes are shared between the centre and the states, and among the states.',
    'A poorer state with large health and police costs relies on its share of central taxes and on grants from the centre.',
    'Swapping the two: horizontal imbalance is among states, vertical is between the two levels.',
  ),
  card(
    6,
    'c3',
    'The four causes of market failure',
    'Market power, externalities, public goods, and incomplete or asymmetric information. Each makes the market produce too much, too little or none of a good.',
    'A sole cement maker restricts output; a brick kiln’s smoke harms farms; nobody builds a storm siren; scooter buyers cannot judge quality.',
    'Thinking market failure means the market has stopped trading; a failing market usually goes on trading the wrong quantity.',
  ),
  card(
    7,
    'c4',
    'Non-rivalry and non-excludability',
    'Non-rival: one person’s use does not reduce what is left for others. Non-excludable: non-payers cannot be kept out. A pure public good has both.',
    'A lighthouse’s light: one more ship seeing it takes nothing away (non-rival), and no ship can be stopped from seeing it (non-excludable).',
    'Mixing the two features up: keeping non-payers out is about excludability, not rivalry.',
  ),
  card(
    8,
    'c4',
    'The free-rider problem',
    'Because no one can be kept from a public good, people enjoy it without paying and hide how much they value it, so a private seller cannot cover the cost. The government supplies it and pays from taxes.',
    'Every house behind a flood wall is protected, so each owner waits for the others to pay, and no private builder can collect enough.',
    'Thinking the market produces too much of a public good because it benefits everyone.',
  ),
  card(
    9,
    'c4',
    'Common access resources',
    'Rival but non-excludable: anyone may use them, but each use leaves less for others, so they tend to be overused (the tragedy of the commons).',
    'Fish in the open sea and groundwater under common land run down as more boats fish and more wells are sunk.',
    'Calling open-sea fish a pure public good, although a fish caught by one boat cannot be caught by another.',
  ),
  card(
    10,
    'c5',
    'External cost and over-production',
    'Marginal social cost = marginal private cost + marginal external cost. Producers ignore the external cost, so the market output is above the efficient output and the market price is too low.',
    `Marginal private cost ${r(420)} plus damage of ${r(120)} per unit gives a marginal social cost of ${r(540)} per unit.`,
    'Saying a negative externality makes the market produce too little.',
  ),
  card(
    11,
    'c5',
    'External benefit and under-production',
    'Marginal social benefit = marginal private benefit + marginal external benefit. Buyers ignore the benefit to others, so the market output is below the efficient output.',
    `A vaccine dose worth ${r(300)} to the family and ${r(100)} to the neighbours has a marginal social benefit of ${r(400)}.`,
    'Placing private benefit above social benefit when the externality is positive.',
  ),
  card(
    12,
    'c6',
    'Merit and demerit goods',
    'Merit goods are undervalued and under-consumed, so the state encourages them (subsidy, free supply, compulsion). Demerit goods are over-consumed, so the state discourages them (tax, ban, warnings). Both rest on a value judgement.',
    'Free primary schooling is a merit good; a heavy tax and health warnings on cigarettes treat them as a demerit good.',
    'Calling schooling a pure public good because the state supplies it free; a school seat can be withheld.',
  ),
  card(
    13,
    'c7',
    'Adverse selection and moral hazard',
    'Adverse selection: hidden information before a deal, so the worst risks or the poorest quality crowd in. Moral hazard: hidden action after a deal, so a protected party takes less care.',
    'Mostly sick people buy a one-price health policy (adverse selection); an insured shopkeeper stops locking the back door (moral hazard).',
    'Swapping the two: ask whether the problem arises before the deal or after it.',
  ),
  card(
    14,
    'c8',
    'Pigouvian tax and subsidy',
    'A per-unit tax equal to the marginal external cost at the efficient output makes producers count the damage; a per-unit subsidy equal to the marginal external benefit makes the market count the benefit to others.',
    `Damage of ${r(40)} per metre of cloth calls for a tax of ${r(40)} a metre; output falls to where demand meets marginal private cost plus ${r(40)}.`,
    'Assuming the whole tax is passed on to buyers; buyers cut back, so producers bear part of it.',
  ),
  card(
    15,
    'c9',
    'Price ceiling and price floor',
    'A ceiling is a maximum price: below equilibrium it causes a shortage, queues and black markets. A floor is a minimum price: above equilibrium it causes a surplus. A control on the other side of equilibrium has no effect. Buffer stocks steady prices another way: the government buys grain after a good harvest and releases it when output is low.',
    `With rice at an equilibrium of ${r(20)} a kg, a ceiling of ${r(16)} causes a shortage; a minimum support price for wheat above the market price causes a surplus the government buys.`,
    'Calling a minimum support price a price ceiling.',
  ),
  card(
    16,
    'c9',
    'Measuring a shortage or a surplus',
    'Put the controlled price into both demand and supply. Shortage = quantity demanded − quantity supplied; surplus = quantity supplied − quantity demanded. The quantity traded is the smaller of the two.',
    `Qd = 1,000 − 20P and Qs = 200 + 20P at ${r(16)}: 680 − 520 = 160 kg short, and 520 kg is sold.`,
    'Measuring the gap from the equilibrium quantity on one curve only.',
  ),
  card(
    17,
    'c1',
    'Who does what in a federation',
    'One view assigns stabilisation and redistribution to the central government and allocation to state and local governments. In India, the Constitution divides law-making into the Union, State and Concurrent Lists (the centre’s law prevails in a conflict on a concurrent item). The centre handles defence, foreign affairs, money and banking; the states agriculture, health, education and police; local bodies water, sanitation and local roads.',
    'A state runs its hospitals and police; the centre runs defence and the currency; a municipality supplies drinking water.',
    'Thinking the states can run their own monetary policy.',
  ),
  card(
    18,
    'c2',
    'Finance Commission and GST in centre-state finance',
    'The Finance Commission, a body set up under the Constitution, recommends the states’ share of the divisible pool of central taxes (vertical devolution), how it is divided among the states (horizontal distribution, by criteria such as income distance, population, area, demographic performance and forest cover) and grants-in-aid. Under GST the centre levies central GST and the states state GST on a sale within a state; integrated GST on inter-state supplies and imports is collected by the centre and shared. GST compensation, paid from a cess on luxury and demerit goods, made good the states’ loss of revenue.',
    'Taxes collected by the centre are pooled; a share recommended by the Finance Commission goes to the states, and each state gets its part by the criteria.',
    'Thinking the Finance Commission fixes GST rates, or that integrated GST is collected by the states.',
  ),
  card(
    19,
    'c1',
    'Equity, efficiency and stability',
    'Redistribution can cost efficiency: high taxes on the rich may discourage work, saving and risk-taking, so policy trades equity against efficiency. Stability is harder when inflation and unemployment come together (stagflation) and when shocks spread across countries (contagion). Expansionary policy (more spending, lower taxes) fights recession; contractionary policy fights inflation.',
    'A very high top tax rate raises revenue at first but leads some earners to work less and invest abroad.',
    'Thinking redistribution is always free of cost to output.',
  ),
  card(
    20,
    'c3',
    'Complete and partial market failure',
    'Complete market failure is a missing market: nothing is supplied although people want it, as with a pure public good. Partial market failure: the market works but produces the wrong quantity or charges the wrong price. Market power lets a firm restrict output and price above marginal cost; remedies include competition law, merger control, price or profit regulation and opening markets, while patents and regulated natural monopolies are deliberate exceptions.',
    'No private firm supplies street lighting (complete); a sole cement maker supplies too little at too high a price (partial).',
    'Thinking market failure means a market has stopped trading altogether in every case.',
  ),
  card(
    21,
    'c8',
    'Tradable permits and direct controls',
    'Direct controls set legal limits (emission standards, licences, bans) on what each firm may do. Tradable permits (cap and trade) fix the total pollution allowed and let firms buy and sell permits, so pollution is cut where it is cheapest. A Pigouvian tax sets the price of pollution directly; permits set it indirectly through their market price. India uses implicit carbon prices such as the perform, achieve and trade scheme and renewable energy certificates.',
    'A power plant that can cut emissions cheaply sells its spare permits to a plant for which cutting is costly.',
    'Thinking permits let total pollution rise as long as firms pay; the cap fixes the total.',
  ),
  card(
    22,
    'c7',
    'The lemons problem and government failure',
    'When sellers of used cars know their quality and buyers do not, buyers pay only for average quality, owners of good cars withdraw, and the market fills with poor cars (lemons). Governments respond with labelling, disclosure rules and advertising standards. Government failure: an intervention that wastes resources or creates new and worse problems.',
    'A ban on a demerit good drives its trade underground instead of ending it.',
    'Assuming any government intervention must improve on the market.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  hw(1, {
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'The government of Bihar raises the tax rate on incomes above a high limit and uses the money to pay a monthly cash transfer to landless labourers. Which function of government does this mainly serve?',
    conventions: [],
    hints: ['Who pays, and who receives?'],
    working: [['What is happening', 'Income is taken from high earners and paid to the poor.']],
    explanation: 'Taxing high incomes to pay transfers to the poor changes the distribution of income: the redistribution function.',
    options: ['Allocation function', 'Redistribution function', 'Stabilisation function', 'Not fiscal: a monetary policy measure'],
    answer: 'b',
    errors: {
      a: { mistake: 'Chose the allocation function.', why: 'No good is being supplied in place of the market; income is moved from one group to another.', key: true },
      c: { mistake: 'Chose the stabilisation function.', why: 'The measure is not aimed at total demand, employment or prices in the whole economy.' },
      d: { mistake: 'Took a budget measure for monetary policy.', why: 'Taxes and transfers are the government’s own budget tools, so the measure is fiscal.' },
    },
  }),
  hw(2, {
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Which of these describes vertical fiscal imbalance in India?',
    conventions: [],
    hints: ['Vertical compares the two levels of government; horizontal compares states with one another.'],
    working: [['Meaning', 'Vertical imbalance is the gap between the states’ own revenue and their spending duties, with the buoyant taxes held by the centre.']],
    explanation: 'Vertical imbalance is between the levels of government: the states spend more than they can raise, and the centre holds the more buoyant taxes.',
    options: [
      'Some states can raise far more revenue per person than others',
      'The centre spends more than it collects in a year of recession',
      'Prices rise faster in some states than in others',
      'The states’ own revenue falls short of their spending duties, while the centre holds the more buoyant taxes',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Mixed up vertical and horizontal imbalance.', why: 'Differences among states are horizontal imbalance; vertical imbalance is between the centre and the states.', key: true },
      b: { mistake: 'Described a budget deficit of the centre.', why: 'A deficit is one government spending more than its revenue; fiscal imbalance compares powers and duties across levels.' },
      c: { mistake: 'Described a difference in inflation.', why: 'Fiscal imbalance is about revenue and spending, not about prices.' },
    },
  }),
  hw(3, {
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'A lighthouse on the Konkan coast guides every passing boat. A fishing boat whose owner pays nothing cannot be stopped from seeing the light. Which feature of a public good does this show?',
    conventions: [],
    hints: ['Is the sentence about keeping non-payers out, or about whether use leaves less for others?'],
    working: [['Feature', 'Non-payers cannot be kept from the light: non-excludability.']],
    explanation: 'A boat that does not pay cannot be shut out, which is non-excludability. That the light is not used up by one more boat is a separate feature, non-rivalry.',
    options: ['Non-excludability', 'Non-rivalry', 'Merit good', 'Negative externality'],
    answer: 'a',
    errors: {
      b: { mistake: 'Mixed up non-excludability with non-rivalry.', why: 'Non-rivalry means use by one leaves as much for others; the sentence is about being unable to keep non-payers out.', key: true },
      c: { mistake: 'Called it a merit good.', why: 'A merit good is one people undervalue; it can be priced and withheld.' },
      d: { mistake: 'Called it a negative externality.', why: 'Nothing harmful falls on a third party; the boat gains from the light.' },
    },
  }),
  hw(4, {
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'A tannery near Kanpur sells leather and pays nothing for the chemicals it releases into the river, which harm farmers downstream. How does the market output of leather compare with the socially efficient output?',
    conventions: ['The socially efficient output is where marginal social benefit equals marginal social cost.'],
    hints: ['Does the tannery count the farmers’ losses as part of its cost?'],
    working: [
      ['What the market counts', 'The tannery supplies up to where price equals its own marginal cost, ignoring the damage.'],
      ['Comparison', 'Marginal social cost is above marginal private cost, so the efficient output is lower.'],
    ],
    explanation: 'The damage is left out of the tannery’s cost, so the market produces more leather than is efficient.',
    options: ['Less than the socially efficient output', 'Equal to the socially efficient output', 'More than the socially efficient output', 'None at all: the market will not supply leather'],
    answer: 'c',
    errors: {
      a: { mistake: 'Treated the market output of a good with an external cost as below the efficient level.', why: 'Ignoring a cost makes the good look cheaper to produce, so too much is produced, not too little.', key: true },
      b: { mistake: 'Thought the market already counts every cost.', why: 'The farmers’ losses are not in the price.' },
      d: { mistake: 'Thought the market will not supply the good.', why: 'Leather is bought and sold; the problem is the quantity.' },
    },
  }),
  hw(5, {
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'For a pesticide, demand is P = 400 − Q and producers’ marginal private cost is P = 100 + Q, with P in rupees per litre and Q in thousand litres. Each litre causes ₹ 30 of damage to beekeepers at every output. A Pigouvian tax of ₹ 30 a litre is levied. What output will the market now produce?',
    conventions: TAX_CONVENTIONS,
    hints: ['Set demand equal to marginal private cost plus the tax.'],
    working: [
      ['Cost with the tax', 'P = 130 + Q'],
      ['Output', '400 − Q = 130 + Q, so 2Q = 270 and Q = 135 thousand litres'],
    ],
    explanation: 'Without the tax the market would produce 150 thousand litres; the tax brings it down to the efficient 135.',
    options: ['150 thousand litres', '135 thousand litres', '165 thousand litres', '120 thousand litres'],
    answer: 'b',
    errors: {
      a: { mistake: 'Ignored the external cost and gave the market output without the tax.', why: '400 − Q = 100 + Q gives 150, the output before the tax.', key: true },
      c: { mistake: 'Added the external cost to demand instead of to cost.', why: 'The damage is a cost of production; adding it to demand raises output instead of cutting it.' },
      d: { mistake: 'Counted the external cost twice.', why: 'The tax shifts only the cost curve up by ₹ 30.' },
    },
  }),
  hw(6, {
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'In the sugar market of Jalna, demand is Qd = 800 − 10P and supply is Qs = 200 + 20P, with P in rupees per kg and quantities in kg a day. The government fixes a maximum price of ₹ 15 per kg. What is the shortage at this price?',
    conventions: ['The shortage is quantity demanded less quantity supplied at the controlled price.'],
    hints: ['Put ₹ 15 into both equations.'],
    working: [
      ['Quantity demanded', '800 − 10 × 15 = 650 kg'],
      ['Quantity supplied', '200 + 20 × 15 = 500 kg'],
      ['Shortage', '650 − 500 = 150 kg (the equilibrium is ₹ 20 and 600 kg)'],
    ],
    explanation: 'At ₹ 15 buyers want 650 kg but sellers offer only 500 kg, a shortage of 150 kg.',
    options: ['150 kg', '50 kg', '100 kg', '500 kg'],
    answer: 'a',
    errors: {
      b: { mistake: 'Measured only how far quantity demanded rises above the equilibrium quantity.', why: '650 − 600 leaves out the fall in quantity supplied from 600 to 500.', key: true },
      c: { mistake: 'Measured only how far quantity supplied falls below the equilibrium quantity.', why: '600 − 500 leaves out the rise in quantity demanded.' },
      d: { mistake: 'Gave the quantity supplied at the ceiling.', why: 'That is the quantity actually sold; the shortage is the unmet demand.' },
    },
  }),
  hw(7, {
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'After buying crop insurance, Gurpreet stops spraying the wheat against pests, since the insurer will pay for any loss. What is this an example of?',
    conventions: [],
    hints: ['Did the problem arise before the deal or after it?'],
    working: [['Timing', 'The change in care comes after the insurance is bought, and the insurer cannot see it: hidden action.']],
    explanation: 'Taking less care because someone else now bears the loss is moral hazard.',
    options: ['Adverse selection', 'Free-rider problem', 'Negative externality', 'Moral hazard'],
    answer: 'd',
    errors: {
      a: { mistake: 'Called it adverse selection.', why: 'Adverse selection is about who chooses to buy, using facts hidden before the deal; here behaviour changes after it.', key: true },
      b: { mistake: 'Called it the free-rider problem.', why: 'Gurpreet pays the premium; free riding is enjoying a good without paying.' },
      c: { mistake: 'Called it a negative externality.', why: 'The cost falls on the insurer, a party to the deal, not on an outsider.' },
    },
  }),
  hw(8, {
    conceptId: 'c9',
    difficulty: 'complex',
    text: 'In a mandi in Punjab, demand for wheat is Qd = 12,000 − 2P and supply is Qs = 2,000 + 3P, with P in rupees per quintal and quantities in quintals a week. The government announces a minimum support price of ₹ 2,200 per quintal and buys whatever is left unsold. How much does it spend each week?',
    conventions: ['The government buys the whole surplus at the support price.'],
    hints: ['Find the surplus at ₹ 2,200, then pay ₹ 2,200 on each quintal of it.'],
    working: [
      ['Quantity supplied', '2,000 + 3 × 2,200 = 8,600 quintals'],
      ['Quantity demanded', '12,000 − 2 × 2,200 = 7,600 quintals'],
      ['Surplus', '8,600 − 7,600 = 1,000 quintals'],
      ['Spending', `1,000 × ${r(2200)} = ${r(2200000)}`],
    ],
    explanation: `The support price is above the equilibrium of ${r(2000)}, so 1,000 quintals are left over and cost ${r(2200000)} to buy.`,
    options: [r(2000000), r(18920000), r(2200000), r(880000)],
    answer: 'c',
    errors: {
      a: { mistake: 'Valued the surplus at the equilibrium price.', why: `The government pays the support price of ${r(2200)}, not the market price of ${r(2000)}.`, key: true },
      b: { mistake: 'Bought the whole quantity supplied.', why: 'Private buyers still take 7,600 quintals; only the surplus is bought.' },
      d: { mistake: 'Counted only the fall in quantity demanded below the equilibrium quantity.', why: 'The surplus also includes the 600 extra quintals supplied at the higher price.' },
    },
  }),
  hw(9, {
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'The state government runs free primary schools in Tezpur and urges every family to enrol their children. How is primary schooling best classified?',
    conventions: [],
    hints: ['Can a school seat be withheld from someone who does not pay? Why does the state step in?'],
    working: [['Classify', 'A seat is rival and excludable; the state supplies schooling because families may undervalue it: a merit good.']],
    explanation: 'Primary schooling is a merit good: it could be sold seat by seat, but families tend to undervalue it, so the state encourages it.',
    options: ['Merit good', 'Pure public good', 'Demerit good', 'Common access resource'],
    answer: 'a',
    errors: {
      b: { mistake: 'Confused a merit good with a public good.', why: 'A school seat is rival and can be withheld; free supply by the state does not make it a public good.', key: true },
      c: { mistake: 'Called it a demerit good.', why: 'The state wants more schooling, not less.' },
      d: { mistake: 'Called it a common access resource.', why: 'Non-payers can be kept out of a school, so it is excludable.' },
    },
  }),
  hw(10, {
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'For plastic granules, demand is P = 500 − 3Q and producers’ marginal private cost is P = 100 + 2Q, with P in rupees per kg and Q in thousand kg. Each kg causes ₹ 50 of damage at every output. A Pigouvian tax of ₹ 50 a kg is levied on producers. What price per kg will buyers pay after the tax?',
    conventions: TAX_CONVENTIONS,
    hints: ['First find the new output; then read the price off the demand curve.'],
    working: [
      ['Output with the tax', '500 − 3Q = 150 + 2Q, so Q = 70 thousand kg'],
      ['Price buyers pay', `500 − 3 × 70 = ${r(290)}`],
      ['Before the tax', `500 − 3Q = 100 + 2Q gives Q = 80 at ${r(260)}; producers now keep ${r(240)}`],
    ],
    explanation: `Buyers pay ${r(30)} more than before and producers keep ${r(20)} less: the ${r(50)} tax is shared.`,
    options: [r(310), r(290), r(260), r(240)],
    answer: 'b',
    errors: {
      a: { mistake: 'Assumed the whole tax is passed on to buyers.', why: 'As the price rises buyers cut purchases, so producers can pass on only part of the tax.', key: true },
      c: { mistake: 'Gave the price before the tax.', why: 'The tax raises the cost curve, so the price buyers pay rises.' },
      d: { mistake: 'Gave the price producers keep after paying the tax.', why: 'Buyers pay the demand price at the new output; producers keep that less the tax.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one river, many problems'),
  cardsLevel(T, 2, 'Cards: functions, failures and fixes'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: [
      'E15.fiscal-function-identify',
      'E15.which-tier-levies',
      'E15.market-failure-cause',
      'E15.public-good-term',
      'E15.externality-type',
      'E15.classify-good',
      'E15.price-control-effect',
    ],
    handwrittenIds: hwIds(1, 3, 9),
  }),
  questionLevel(T, 4, 'practice', 'First practice', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(4) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The ideas in depth', 10, 0.7, {
    templateIds: [
      'E15.fiscal-function-statement',
      'E15.centre-state-statement',
      'E15.tf-market-failure',
      'E15.public-good-statement',
      'E15.externality-output',
      'E15.merit-demerit-statement',
      'E15.information-failure-type',
    ],
    handwrittenIds: hwIds(7),
  }),
  questionLevel(T, 7, 'medium', 'Taxes and price controls in numbers', 8, 0.7, {
    templateIds: ['E15.social-cost', 'E15.pigouvian-efficient-output', 'E15.ceiling-shortage', 'E15.pollution-instrument'],
    handwrittenIds: hwIds(5, 6),
  }),
  questionLevel(T, 8, 'complex', 'Harder questions', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(8, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(2, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 60 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Allocation function', definition: 'The government’s role in deciding how resources are divided between private and public goods and in correcting what the market supplies too much or too little of.' },
  { term: 'Redistribution function', definition: 'The government’s role in moving the distribution of income and wealth towards what society considers fair, through taxes, transfers and subsidies.' },
  { term: 'Stabilisation function', definition: 'The government’s use of its budget to keep employment high and prices stable through booms and slumps.' },
  { term: 'Vertical fiscal imbalance', definition: 'The gap between the revenue powers and the spending duties of the two levels of government, the states raising less than they must spend.' },
  { term: 'Horizontal fiscal imbalance', definition: 'Differences among states in their ability to raise revenue and provide services.' },
  { term: 'Market failure', definition: 'A situation in which a free market, left to itself, does not allocate resources efficiently.' },
  { term: 'Pure public good', definition: 'A good that is non-rival and non-excludable.' },
  { term: 'Free-rider problem', definition: 'People enjoy a good without paying for it, so a private seller cannot collect enough revenue to supply it.' },
  { term: 'Common access resource', definition: 'A resource that is rival but non-excludable, and so tends to be overused.' },
  { term: 'Externality', definition: 'A cost or benefit of a market deal that falls on a third party and is not reflected in the price.' },
  { term: 'Marginal social cost', definition: 'Marginal private cost plus marginal external cost: the full cost to society of one more unit.' },
  { term: 'Merit good', definition: 'A good that people undervalue and would consume too little of if left to themselves.' },
  { term: 'Demerit good', definition: 'A good that people would consume too much of if left to themselves, because they underrate its harm.' },
  { term: 'Adverse selection', definition: 'A problem of hidden information before a deal, in which the worst risks or the poorest quality crowd into a market.' },
  { term: 'Moral hazard', definition: 'A problem of hidden action after a deal, in which a protected party takes less care because someone else bears the cost.' },
  { term: 'Pigouvian tax', definition: 'A tax per unit equal to the marginal external cost at the efficient output.' },
  { term: 'Price ceiling', definition: 'A maximum price set by the government; below the equilibrium price it causes a shortage.' },
  { term: 'Price floor', definition: 'A minimum price set by the government; above the equilibrium price it causes a surplus.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U7',
    unitTitle: 'Public Finance',
    title: 'Fiscal functions and market failure',
    summary:
      'What the government’s budget is for (allocation, redistribution and stabilisation), how the centre and the states share taxes and spending, why markets fail (market power, externalities, public goods, information), merit and demerit goods, Pigouvian taxes and subsidies, and price ceilings and floors.',
    order: 15,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
