/**
 * E15 theory templates on market failure: its causes (c3), public goods (c4), merit and demerit goods
 * (c6) and information failure (c7). Every wrong option is a real confusion with its reason; verify
 * looks the printed situation, term or statements up in the template's own pool.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import type { Template } from '../api';
import {
  answerText,
  cast,
  classifyTemplate,
  err,
  mcqMeta,
  statementTemplate,
  textMcq,
  tfStatementTemplate,
  withRetries,
  type McqBody,
  type Situation,
  type Statement,
} from './E15.shared';

// ---------------------------------------------------------------- c3: the cause of a market failure

const POWER = 'Market power';
const EXTERNALITY = 'Externality';
const PUBLIC = 'Public good';
const INFORMATION = 'Incomplete or asymmetric information';

const CAUSE_MEANINGS: Record<string, string> = {
  [POWER]: 'A seller, or a few sellers acting together, can restrict output and keep the price above what a competitive market would charge.',
  [EXTERNALITY]: 'A market deal imposes a cost, or gives a benefit, to a third party who is not paid for the cost or does not pay for the benefit.',
  [PUBLIC]: 'A good that no one can be kept from enjoying and whose use by one person does not reduce what is left for others, so no one can be charged for it.',
  [INFORMATION]: 'Buyers or sellers lack facts needed for a good choice, or one side knows much more than the other.',
};

const CAUSE_SITUATIONS: Situation[] = [
  {
    marker: 'only cement maker in a remote district',
    text: (c) => `The only cement maker in a remote district near ${c.town} keeps its output low so that it can charge far more than its cost.`,
    answer: POWER,
    key: EXTERNALITY,
    keyWhy: 'No outsider bears a side effect of the trade; the problem is that a single seller restricts output to raise the price.',
    because: 'A sole seller restricts output and raises the price above cost, so too little is produced.',
  },
  {
    marker: 'only two airlines flying',
    text: (c) => `The only two airlines flying to ${c.town} agree to charge the same high fare.`,
    answer: POWER,
    key: INFORMATION,
    keyWhy: 'Passengers know the fare perfectly well; the fare is high because the two sellers act together instead of competing.',
    because: 'Two sellers acting together hold the fare above the competitive level.',
  },
  {
    marker: 'brick kiln near',
    text: (c) => `Smoke from a brick kiln near ${c.town} damages crops on nearby farms, and the kiln pays nothing for the damage.`,
    answer: EXTERNALITY,
    key: PUBLIC,
    keyWhy: 'Bricks are an ordinary good that can be priced; the failure is the cost the kiln pushes onto farmers outside the deal.',
    because: 'The kiln’s output imposes a cost on farmers who are not part of the deal and are not compensated.',
  },
  {
    marker: 'trains workers who later join other firms',
    text: (c) => `A software firm in ${c.town} trains workers who later join other firms, which gain from the skills without paying for the training.`,
    answer: EXTERNALITY,
    key: POWER,
    keyWhy: 'No seller is restricting output; other firms enjoy a benefit from the training that they do not pay for.',
    because: 'The training gives a benefit to firms outside the deal, who do not pay for it.',
  },
  {
    marker: 'storm-warning siren',
    text: (c) => `No private firm will set up a storm-warning siren for the coast near ${c.town}, because once it sounds everyone in the area is warned, whether they paid or not.`,
    answer: PUBLIC,
    key: EXTERNALITY,
    keyWhy: 'The warning is not a side effect of some other trade; the service itself cannot be withheld from non-payers and one person hearing it leaves as much for others.',
    because: 'The warning is non-excludable and non-rival, so no one can be charged for it and the market does not supply it.',
  },
  {
    marker: 'second-hand scooters',
    text: (c) => `Buyers of second-hand scooters in ${c.town} cannot tell good scooters from bad ones, so they offer only an average price and owners of good scooters stop selling.`,
    answer: INFORMATION,
    key: POWER,
    keyWhy: 'There are many sellers and no one controls the price; the trouble is that sellers know the quality and buyers do not.',
    because: 'Sellers know more about quality than buyers, so good scooters are driven out of the market.',
  },
  {
    marker: 'cannot judge whether the medicines',
    text: (c) => `Patients at clinics in ${c.town} cannot judge whether the medicines they are sold are genuine.`,
    answer: INFORMATION,
    key: EXTERNALITY,
    keyWhy: 'The harm falls on the buyer, who is a party to the deal; the problem is that the buyer lacks the facts to judge the product.',
    because: 'Buyers lack the information to judge quality, so the market cannot reward good sellers.',
  },
];

export const failureCauseTemplate = classifyTemplate({
  name: 'market-failure-cause',
  conceptId: 'c3',
  difficulty: 'easy',
  situations: CAUSE_SITUATIONS,
  meanings: CAUSE_MEANINGS,
  ask: ['Which cause of market failure does this show?', 'Which source of market failure is at work here?'],
  hints: ['Ask who is harmed or left out: a buyer facing one seller, a third party, everyone at once, or a buyer who lacks facts.'],
  mistake: (label) => `Named ${label.charAt(0).toLowerCase()}${label.slice(1)} as the cause.`,
});

const FAILURE_STATEMENTS: Statement[] = [
  {
    text: 'Market failure means that a free market, left to itself, does not allocate resources efficiently.',
    truth: true,
    reason: 'A market fails when its outcome is not the efficient one, with too much or too little of a good produced, or none at all.',
    mistake: 'Took market failure to mean something narrower than an inefficient outcome.',
    why: 'Market failure is about efficiency: the market produces the wrong quantity of a good.',
  },
  {
    text: 'Market failure gives a reason for government intervention, but the intervention can itself fall short.',
    truth: true,
    reason: 'A market failure makes a case for the government to act, but poor information, cost and delay can make its action fall short too.',
    mistake: 'Thought government action always fixes a market failure.',
    why: 'The government also works with limited information, so its remedy can miss.',
  },
  {
    text: 'A market can fail even when every buyer and seller acts sensibly in their own interest.',
    truth: true,
    reason: 'With externalities or public goods, private choices ignore costs and benefits to others, so sensible individual choices add up to an inefficient result.',
    mistake: 'Thought market failure needs someone to act foolishly.',
    why: 'The failure comes from what the price leaves out, not from careless choices.',
  },
  {
    text: 'Market power, externalities, public goods and incomplete information are all causes of market failure.',
    truth: true,
    reason: 'Each of the four makes the market’s output differ from the efficient output.',
    mistake: 'Left one of the four causes out.',
    why: 'All four lead to too much, too little or none of a good being produced.',
  },
  {
    text: 'Market failure means that a market has collapsed and nothing is traded.',
    truth: false,
    reason: 'A failing market usually goes on trading; it simply produces more or less than the efficient quantity.',
    mistake: 'Took market failure to mean the market has stopped.',
    why: 'A polluting industry, for example, keeps selling, but it produces too much.',
  },
  {
    text: 'Externalities are the only cause of market failure.',
    truth: false,
    reason: 'Market power, public goods and incomplete information also make markets fail.',
    mistake: 'Thought only externalities make markets fail.',
    why: 'A monopoly or a public good causes failure without any externality.',
  },
  {
    text: 'When a market fails, the price is always too high.',
    truth: false,
    reason: 'The direction depends on the cause: a monopoly price is too high, but the price of a polluting good is too low because it leaves out the external cost.',
    mistake: 'Thought every market failure raises the price.',
    why: 'With a negative externality the market price is too low and output too high.',
  },
  {
    text: 'Market failure can arise only in markets run by the government.',
    truth: false,
    reason: 'Market failure is a failure of free markets; it is the reason governments step in, not something only they cause.',
    mistake: 'Confused market failure with a failure of government.',
    why: 'Free markets fail when prices leave out costs or benefits, or when one side has power or information.',
  },
];

export const failureTfTemplate = tfStatementTemplate({
  name: 'tf-market-failure',
  conceptId: 'c3',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} writes this in revision notes on market failure:`,
    (c) => `A student in ${c.town} makes this claim in a class debate:`,
    () => 'Consider this statement about market failure:',
  ],
  statements: FAILURE_STATEMENTS,
  hints: ['Market failure is about efficiency: is the market producing the quantity society would choose?'],
});

// ---------------------------------------------------------------- c4: public good vocabulary

interface Term {
  term: string;
  definition: string;
  /** The term a learner most often mixes this one up with. */
  confused: string;
  why: string;
}

const TERMS: Term[] = [
  {
    term: 'Non-rivalry',
    definition: 'One person’s use of the good does not reduce the amount available to others.',
    confused: 'Non-excludability',
    why: 'Non-excludability is about whether non-payers can be kept out, not about whether use leaves less for others.',
  },
  {
    term: 'Non-excludability',
    definition: 'It is impossible, or far too costly, to stop people who do not pay from enjoying the good.',
    confused: 'Non-rivalry',
    why: 'Non-rivalry is about one person’s use leaving as much for others, not about keeping non-payers out.',
  },
  {
    term: 'Free-rider problem',
    definition: 'People enjoy a good without paying for it, so a private seller cannot collect enough revenue to supply it.',
    confused: 'Non-excludability',
    why: 'Non-excludability is the feature of the good; the free-rider problem is the behaviour it leads to and the loss of revenue.',
  },
  {
    term: 'Pure public good',
    definition: 'A good that is both non-rival and non-excludable.',
    confused: 'Merit good',
    why: 'A merit good can be priced and withheld; it is supplied because people undervalue it, not because it cannot be charged for.',
  },
  {
    term: 'Merit good',
    definition: 'A good whose benefits people underestimate, so they consume too little of it if left to choose for themselves.',
    confused: 'Pure public good',
    why: 'A pure public good is defined by non-rivalry and non-excludability, not by people undervaluing it.',
  },
  {
    term: 'Common access resource',
    definition: 'A resource that is rival but non-excludable, such as fish in the open sea, and so tends to be overused.',
    confused: 'Pure public good',
    why: 'A pure public good is non-rival; a common access resource runs down as more people use it.',
  },
  {
    term: 'Tragedy of the commons',
    definition: 'The overuse and running down of a resource that anyone may use and no one owns.',
    confused: 'Free-rider problem',
    why: 'Free riding is about not paying for a good; the tragedy of the commons is about using up a shared resource.',
  },
];

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const publicTermTemplate: Template<McqQuestion> = {
  ...mcqMeta('public-good-term', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const target = rng.pick(TERMS);
    const askTerm = rng.bool();
    const others = rng.shuffle(TERMS.filter((t) => t.term !== target.term));
    const confused = others.find((t) => t.term === target.confused);
    if (confused === undefined) return null;
    const shown = [confused, ...others.filter((t) => t !== confused).slice(0, 2)];
    const errors: CommonError<string>[] = shown.map((t, i) =>
      err(
        askTerm ? t.term : t.definition,
        i === 0 ? `Mixed up “${target.term}” with “${t.term}”.` : `Picked “${t.term}”, which means something else.`,
        i === 0 ? target.why : `${t.term}: ${lowerFirst(t.definition)}`,
        i === 0 ? true : undefined,
      ),
    );
    const text = askTerm
      ? rng.pick([
          `${c.who} reads this line in revision notes: “${target.definition}” Which term does it describe?`,
          `Which term matches this description?\n\n${target.definition}`,
        ])
      : rng.pick([
          `${c.who} meets the term “${target.term}” in a lesson on public goods. What does it mean?`,
          `In a class in ${c.town}, the teacher writes the term “${target.term}” on the board. Which description fits?`,
        ]);
    return textMcq(rng, {
      prompt: { text },
      conventions: [],
      hints: ['Two questions sort most goods: can non-payers be kept out, and does one person’s use leave less for others?'],
      working: [{ title: 'Meaning', text: `${target.term}: ${lowerFirst(target.definition)}` }],
      explanation: `${target.term} means: ${lowerFirst(target.definition)}`,
      correct: askTerm ? target.term : target.definition,
      errors,
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const named = TERMS.find((t) => t.term === quoted);
    if (named) return answer === named.definition && q.options.filter((o) => o.text === named.definition).length === 1;
    const described = TERMS.filter((t) => q.prompt.text.includes(t.definition));
    return described.length === 1 && answer === described[0]?.term;
  },
};

// ---------------------------------------------------------------- c4: statements about public goods

const PUBLIC_STATEMENTS: Statement[] = [
  {
    text: 'A pure public good is both non-rival and non-excludable.',
    truth: true,
    reason: 'Both features together define a pure public good: one person’s use leaves as much for others, and non-payers cannot be kept out.',
    mistake: 'Thought one of the two features is enough.',
    why: 'A good needs both features to be a pure public good.',
  },
  {
    text: 'Because non-payers cannot be kept out, people have a reason to hide how much they value a public good and ride free.',
    truth: true,
    reason: 'If a person gains whether or not they pay, the sensible private choice is not to pay, so true demand is not revealed.',
    mistake: 'Did not see how non-excludability leads to free riding.',
    why: 'Free riding is the direct result of being unable to exclude non-payers.',
  },
  {
    text: 'The extra cost of letting one more ship use the light of a lighthouse is zero.',
    truth: true,
    reason: 'The light is non-rival: one more ship seeing it uses up nothing, so the marginal cost of an extra user is zero.',
    mistake: 'Thought each extra user of a public good adds to its cost.',
    why: 'Non-rivalry means an extra user takes nothing away and costs nothing more.',
  },
  {
    text: 'Private markets tend to supply too little of a public good, or none at all.',
    truth: true,
    reason: 'Free riding means a private seller cannot collect enough revenue to cover the cost, even though the good is worth more than it costs.',
    mistake: 'Thought the market supplies public goods well.',
    why: 'A seller who cannot charge users cannot cover costs, so supply falls short.',
  },
  {
    text: 'A good supplied by the government is not necessarily a public good in the economic sense.',
    truth: true,
    reason: 'Public good is defined by non-rivalry and non-excludability, not by who supplies it; the state also supplies private goods such as rail tickets.',
    mistake: 'Took “supplied by the government” to define a public good.',
    why: 'The economic definition looks at the features of the good, not at the supplier.',
  },
  {
    text: 'Fish in the open sea are rival but non-excludable, so they are a common access resource rather than a pure public good.',
    truth: true,
    reason: 'A fish caught by one boat cannot be caught by another, so fish are rival, but no one can be kept from fishing.',
    mistake: 'Treated a rival resource as a pure public good.',
    why: 'A pure public good is non-rival; fish stocks run down as more people fish.',
  },
  {
    text: 'Non-rivalry means that people who do not pay cannot be kept from using the good.',
    truth: false,
    reason: 'That describes non-excludability; non-rivalry means one person’s use does not reduce what is available to others.',
    mistake: 'Mixed up non-rivalry with non-excludability.',
    why: 'Keeping non-payers out is about excludability; rivalry is about whether use leaves less for others.',
  },
  {
    text: 'Non-excludability means that one person’s use of a good leaves less of it for others.',
    truth: false,
    reason: 'Use that leaves less for others is rivalry; non-excludability means non-payers cannot be kept out.',
    mistake: 'Mixed up non-excludability with rivalry.',
    why: 'Excludability is about keeping people out, not about using the good up.',
  },
  {
    text: 'A public good is any good produced by the government.',
    truth: false,
    reason: 'A public good is one that is non-rival and non-excludable, whoever produces it.',
    mistake: 'Defined a public good by its supplier.',
    why: 'The features of the good decide, not who makes it.',
  },
  {
    text: 'Because a public good benefits everyone, the market produces too much of it.',
    truth: false,
    reason: 'The market produces too little of a public good, because free riders leave the seller unable to cover costs.',
    mistake: 'Reversed the direction of the failure.',
    why: 'Wide benefits that cannot be charged for lead to under-supply, not over-supply.',
  },
  {
    text: 'Primary education is a pure public good because the government provides it free.',
    truth: false,
    reason: 'A school seat is rival and non-payers can be excluded, so primary education is a merit good, not a pure public good.',
    mistake: 'Confused a merit good with a public good.',
    why: 'Free provision by the state does not make a good non-rival or non-excludable.',
  },
];

export const publicStatementTemplate = statementTemplate({
  name: 'public-good-statement',
  conceptId: 'c4',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is preparing a note on public goods for a study group in ${c.town}.`,
    () => 'Read these statements about public goods and the free-rider problem.',
    (c) => `A municipal officer in ${c.town} is explaining why the town, not a private firm, pays for some services.`,
  ],
  statements: PUBLIC_STATEMENTS,
  hints: ['Non-rival: use leaves as much for others. Non-excludable: non-payers cannot be kept out.'],
  keyTexts: ['Non-rivalry means that people who do not pay cannot be kept from using the good.', 'Primary education is a pure public good because the government provides it free.'],
});

// ---------------------------------------------------------------- c6: what kind of good is it?

const PURE = 'Pure public good';
const PRIVATE = 'Private good';
const MERIT = 'Merit good';
const DEMERIT = 'Demerit good';
const COMMON = 'Common access resource';

const GOOD_MEANINGS: Record<string, string> = {
  [PURE]: 'Non-rival and non-excludable: no one can be kept from it and one person’s use leaves as much for others.',
  [PRIVATE]: 'Rival and excludable, and valued by buyers correctly, so the market supplies it well.',
  [MERIT]: 'A good people undervalue and would consume too little of if left to themselves, so the state encourages it.',
  [DEMERIT]: 'A good people would consume too much of if left to themselves, because they underrate its harm, so the state discourages it.',
  [COMMON]: 'Rival but non-excludable: anyone may use it, and each use leaves less for others, so it tends to be overused.',
};

const GOOD_SITUATIONS: Situation[] = [
  {
    marker: 'national defence',
    text: (c) => `${c.who} reads about the country’s national defence, which protects every resident.`,
    answer: PURE,
    key: MERIT,
    keyWhy: 'A merit good can be sold to one person and withheld from another; defence protects everyone at once and no one can be left out.',
    because: 'Defence protects every resident at once, and one more resident takes no protection away from others.',
  },
  {
    marker: 'lights on a public road',
    text: (c) => `${c.town} puts up lights on a public road used by everyone who passes.`,
    answer: PURE,
    key: MERIT,
    keyWhy: 'Street lights cannot be withheld from passers-by who do not pay; a merit good can be priced and withheld.',
    because: 'No passer-by can be kept from the light, and one more passer-by takes nothing away from the others.',
  },
  {
    marker: 'vaccinate children against measles',
    text: (c) => `The state government of ${c.state} offers to vaccinate children against measles free of charge, because many parents skip it.`,
    answer: MERIT,
    key: PURE,
    keyWhy: 'A vaccine dose is rival and can be withheld; the state supplies it because people undervalue it, not because it cannot be priced.',
    because: 'People undervalue vaccination and buy too little of it, so the state encourages it.',
    exclude: [PRIVATE],
  },
  {
    marker: 'free primary schooling',
    text: (c) => `The government runs free primary schooling in ${c.town} and asks every parent to enrol their children.`,
    answer: MERIT,
    key: PURE,
    keyWhy: 'A school seat is rival and a fee could keep children out; schooling is provided because its value is underrated.',
    because: 'Families may underrate the value of schooling, so the state provides it free and encourages it.',
    exclude: [PRIVATE],
  },
  {
    marker: 'heavy tax and printed health warnings on cigarettes',
    text: () => 'The government puts a heavy tax and printed health warnings on cigarettes.',
    answer: DEMERIT,
    key: MERIT,
    keyWhy: 'A merit good is one the state wants people to consume more of; here it wants people to consume less.',
    because: 'Smokers underrate the harm to themselves and others, so the state discourages cigarettes.',
    exclude: [PRIVATE],
  },
  {
    marker: 'sale of liquor near schools',
    text: (c) => `${c.state} bans the sale of liquor near schools and taxes it heavily.`,
    answer: DEMERIT,
    key: MERIT,
    keyWhy: 'The state is discouraging liquor, the opposite of how it treats a merit good.',
    because: 'Drinkers underrate the harm of liquor, so the state discourages it with bans and taxes.',
    exclude: [PRIVATE],
  },
  {
    marker: 'packet of biscuits',
    text: (c) => `${c.who} buys a packet of biscuits at a shop in ${c.town}.`,
    answer: PRIVATE,
    key: PURE,
    keyWhy: 'Biscuits eaten by one person cannot be eaten by another, and the shop can refuse anyone who does not pay.',
    because: 'Biscuits are rival and excludable, and buyers judge their value well, so the market supplies them well.',
  },
  {
    marker: 'fish in the open sea',
    text: (c) => `Boats from ${c.town} catch fish in the open sea, where anyone may fish.`,
    answer: COMMON,
    key: PURE,
    keyWhy: 'Fish are rival: a fish caught by one boat is not there for another, so they are not a pure public good.',
    because: 'No one can be kept from fishing, but every catch leaves fewer fish for others.',
  },
  {
    marker: 'groundwater under village land',
    text: (c) => `Farmers near ${c.town} pump groundwater under village land, and no one can stop a farmer from sinking a new well.`,
    answer: COMMON,
    key: PURE,
    keyWhy: 'Water pumped by one farmer is not available to another, so the resource is rival and can run out.',
    because: 'The water is open to all but rival, so each well leaves less for the others.',
  },
];

export const classifyGoodTemplate = classifyTemplate({
  name: 'classify-good',
  conceptId: 'c6',
  difficulty: 'easy',
  situations: GOOD_SITUATIONS,
  meanings: GOOD_MEANINGS,
  ask: ['Which kind of good is described?', 'How is this good best classified?'],
  hints: ['First ask whether non-payers can be kept out and whether use leaves less for others; then ask whether people undervalue or overrate the good.'],
  mistake: (label) => `Classified it as a ${label.charAt(0).toLowerCase()}${label.slice(1)}.`,
});

// ---------------------------------------------------------------- c6: true or false, public or merit

const MERIT_TF: Statement[] = [
  {
    text: 'A merit good can be sold in a market, but people tend to consume less of it than is good for them.',
    truth: true,
    reason: 'A merit good is rival and excludable, so it can be sold, but people underrate its benefit and buy too little.',
    mistake: 'Thought a merit good cannot be sold in a market.',
    why: 'Merit goods such as schooling and health check-ups are sold by private suppliers every day.',
  },
  {
    text: 'Cigarettes are treated as a demerit good because people tend to consume more of them than is good for them.',
    truth: true,
    reason: 'Smokers underrate the harm, so consumption is above the level that is good for them and for others.',
    mistake: 'Did not see why cigarettes are a demerit good.',
    why: 'A demerit good is over-consumed because its harm is underrated.',
  },
  {
    text: 'Street lighting is a public good: lighting one more passer-by costs nothing extra and no one can be kept from it.',
    truth: true,
    reason: 'Street lighting is non-rival and non-excludable, the two features of a public good.',
    mistake: 'Did not recognise the two features of a public good.',
    why: 'Non-rival and non-excludable together make a public good.',
  },
  {
    text: 'A health check-up is a merit good even though a clinic can refuse a patient who does not pay.',
    truth: true,
    reason: 'Being excludable does not stop a good from being a merit good; what matters is that people undervalue it.',
    mistake: 'Thought a merit good must be non-excludable.',
    why: 'Non-excludability belongs to public goods, not to merit goods.',
  },
  {
    text: 'Primary education is a pure public good because the government provides it free.',
    truth: false,
    reason: 'A school seat is rival and non-payers can be excluded, so primary education is a merit good, not a pure public good.',
    mistake: 'Confused a merit good with a public good.',
    why: 'Free provision by the state does not make a good non-rival or non-excludable.',
  },
  {
    text: 'A merit good is a good that is non-rival and non-excludable.',
    truth: false,
    reason: 'Non-rival and non-excludable describes a public good; a merit good is one that people undervalue.',
    mistake: 'Gave a merit good the features of a public good.',
    why: 'Merit goods are usually rival and excludable.',
  },
  {
    text: 'Demerit goods are goods that the market fails to supply at all.',
    truth: false,
    reason: 'The market supplies demerit goods readily; the problem is that people consume too much of them.',
    mistake: 'Confused a demerit good with a public good the market does not supply.',
    why: 'Over-consumption, not missing supply, is the problem with demerit goods.',
  },
  {
    text: 'Governments usually encourage demerit goods with subsidies.',
    truth: false,
    reason: 'Governments discourage demerit goods with taxes, bans and warnings; subsidies are used to encourage merit goods.',
    mistake: 'Mixed up the treatment of merit and demerit goods.',
    why: 'Subsidies raise consumption, which is the aim only for merit goods.',
  },
];

export const meritTfTemplate = tfStatementTemplate({
  name: 'tf-public-or-merit',
  conceptId: 'c6',
  difficulty: 'easy',
  leads: [
    (c) => `${c.who} makes this claim in a quiz on kinds of goods:`,
    () => 'Consider this statement about public, merit and demerit goods:',
    (c) => `A student in ${c.town} writes this in an answer:`,
  ],
  statements: MERIT_TF,
  hints: ['A public good is defined by non-rivalry and non-excludability; a merit good by people undervaluing it.'],
});

// ---------------------------------------------------------------- c6: statements about merit and demerit goods

const MERIT_STATEMENTS: Statement[] = [
  {
    text: 'Merit goods are under-consumed in a free market because people underestimate their benefit.',
    truth: true,
    reason: 'People left to choose for themselves underrate the long-run benefit, so they buy less than is good for them.',
    mistake: 'Did not see why merit goods are under-consumed.',
    why: 'Under-valuing the benefit leads to too little consumption.',
  },
  {
    text: 'Calling a good a merit or demerit good involves a value judgement about what is good for people.',
    truth: true,
    reason: 'The label rests on a view that people’s own choices understate or overstate what is good for them.',
    mistake: 'Thought the label is a purely technical fact.',
    why: 'Deciding that people should consume more or less of a good is a judgement about their welfare.',
  },
  {
    text: 'Governments may discourage demerit goods with heavy taxes, bans, age limits or health warnings.',
    truth: true,
    reason: 'Each of these measures reduces consumption of a good that people over-consume.',
    mistake: 'Missed the ways a government discourages demerit goods.',
    why: 'Taxes raise the price, bans and age limits restrict supply, and warnings give information.',
  },
  {
    text: 'Governments may encourage merit goods with subsidies, free provision or by making them compulsory.',
    truth: true,
    reason: 'Each measure raises consumption of a good that people under-consume.',
    mistake: 'Missed the ways a government encourages merit goods.',
    why: 'Subsidies cut the price, free provision removes it, and compulsion sets a minimum.',
  },
  {
    text: 'Merit goods are goods that private firms cannot supply.',
    truth: false,
    reason: 'Private schools and clinics supply merit goods every day; the problem is that people buy too little of them.',
    mistake: 'Thought merit goods cannot be supplied privately.',
    why: 'Merit goods are rival and excludable, so a firm can charge for them.',
  },
  {
    text: 'In a free market demerit goods are consumed less than is good for society.',
    truth: false,
    reason: 'Demerit goods are over-consumed, because people underrate the harm to themselves and to others.',
    mistake: 'Reversed the problem with demerit goods.',
    why: 'Demerit goods are consumed too much, merit goods too little.',
  },
  {
    text: 'A merit good is non-rival and non-excludable, which is why the state supplies it.',
    truth: false,
    reason: 'Non-rival and non-excludable describes a public good; a merit good is usually rival and excludable but undervalued.',
    mistake: 'Confused a merit good with a public good.',
    why: 'The reason for supplying a merit good is that people undervalue it, not that it cannot be priced.',
  },
  {
    text: 'Health warnings on tobacco packs are a way of encouraging the consumption of a merit good.',
    truth: false,
    reason: 'Tobacco is a demerit good, and the warnings are meant to reduce its consumption.',
    mistake: 'Mixed up merit and demerit goods.',
    why: 'Warnings discourage consumption, which is the policy for a demerit good.',
  },
];

export const meritStatementTemplate = statementTemplate({
  name: 'merit-demerit-statement',
  conceptId: 'c6',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is listing how the government treats merit and demerit goods.`,
    () => 'Read these statements about merit and demerit goods.',
    (c) => `A health officer in ${c.state} is explaining why some goods are taxed and others subsidised.`,
  ],
  statements: MERIT_STATEMENTS,
  hints: ['Merit goods: people buy too little, so the state encourages them. Demerit goods: people buy too much, so the state discourages them.'],
  keyTexts: ['A merit good is non-rival and non-excludable, which is why the state supplies it.', 'In a free market demerit goods are consumed less than is good for society.'],
});

// ---------------------------------------------------------------- c7: adverse selection or moral hazard

const ADVERSE = 'Adverse selection';
const MORAL = 'Moral hazard';
const FREE_RIDE = 'Free-rider problem';
const NEG_EXT = 'Negative externality';

const INFO_MEANINGS: Record<string, string> = {
  [ADVERSE]: 'Hidden information before a deal: the side that knows its own quality or risk chooses whether to trade, so the worst cases crowd in.',
  [MORAL]: 'Hidden action after a deal: one side takes less care, or more risk, because another side bears the cost.',
  [FREE_RIDE]: 'People enjoy a good without paying for it because they cannot be kept out.',
  [NEG_EXT]: 'A cost of a deal falls on a third party who is not part of it.',
};

const INFO_SITUATIONS: Situation[] = [
  {
    marker: 'one health policy at one premium',
    text: (c) => `An insurer in ${c.town} offers one health policy at one premium to everyone. Mostly people who know they have health problems buy it.`,
    answer: ADVERSE,
    key: MORAL,
    keyWhy: 'Nothing has changed in how people behave after buying; the problem is who chooses to buy, using facts the insurer cannot see before the deal.',
    because: 'Buyers know their own health risk before the deal and the insurer does not, so high-risk buyers crowd in.',
  },
  {
    marker: 'only an average price for used cars',
    text: (c) => `Buyers of used cars in ${c.town} offer only an average price for used cars because they cannot tell good ones from bad, so owners of good cars keep them off the market.`,
    answer: ADVERSE,
    key: MORAL,
    keyWhy: 'The problem arises before any sale, from hidden facts about quality, not from careless behaviour after a deal.',
    because: 'Sellers know the quality before the sale and buyers do not, so good cars are withdrawn and bad ones remain.',
  },
  {
    marker: 'stops locking the back door',
    text: (c) => `After insuring a shop in ${c.town} against theft, its owner stops locking the back door at night.`,
    answer: MORAL,
    key: ADVERSE,
    keyWhy: 'The owner was not chosen for being careless; the care fell after the deal because the insurer now bears the loss.',
    because: 'Once insured, the owner takes less care because the insurer, not the owner, bears the cost of a theft.',
  },
  {
    marker: 'fixed salary with no check on effort',
    text: () => 'A sales agent paid a fixed salary with no check on effort makes far fewer calls once hired.',
    answer: MORAL,
    key: ADVERSE,
    keyWhy: 'The change in effort comes after the contract is signed and cannot be seen by the employer; it is hidden action, not hidden information at hiring.',
    because: 'After the contract, the agent’s effort cannot be seen and the employer bears the cost of slacking.',
  },
  {
    marker: 'deposits are fully insured',
    text: () => 'A bank whose deposits are fully insured makes riskier loans, knowing its depositors will be repaid anyway.',
    answer: MORAL,
    key: ADVERSE,
    keyWhy: 'The risk-taking follows the insurance and is a change in behaviour, not a choice of who joins the deal.',
    because: 'Protected from loss, the bank takes more risk because someone else bears the cost if loans fail.',
  },
];

export const infoTypeTemplate = classifyTemplate({
  name: 'information-failure-type',
  conceptId: 'c7',
  difficulty: 'medium',
  situations: INFO_SITUATIONS,
  meanings: INFO_MEANINGS,
  ask: ['Which problem of information does this show?', 'What is this an example of?'],
  hints: ['Before the deal, hidden facts about quality or risk: adverse selection. After the deal, hidden changes in behaviour: moral hazard.'],
  mistake: (label) => `Called it ${label.charAt(0).toLowerCase()}${label.slice(1)}.`,
});

// ---------------------------------------------------------------- c7: statements about information failure

const INFO_STATEMENTS: Statement[] = [
  {
    text: 'Asymmetric information exists when one party to a deal knows more about what is traded than the other.',
    truth: true,
    reason: 'Asymmetric information is an imbalance of knowledge between the two sides of a deal.',
    mistake: 'Did not know what asymmetric information means.',
    why: 'Asymmetric means one side knows more than the other.',
  },
  {
    text: 'Adverse selection arises before a contract is made, from hidden information about the quality or risk of one party.',
    truth: true,
    reason: 'The better-informed side decides whether to trade using facts the other side cannot see, so poor quality or high risk crowds in.',
    mistake: 'Placed adverse selection after the contract.',
    why: 'Behaviour after the contract is moral hazard.',
  },
  {
    text: 'Moral hazard arises after a contract is made, when one party changes behaviour because another bears the cost.',
    truth: true,
    reason: 'Once protected, a party may take less care or more risk, and the other side cannot fully observe it.',
    mistake: 'Placed moral hazard before the contract.',
    why: 'Hidden information before the contract is adverse selection.',
  },
  {
    text: 'Adverse selection can shrink a market, as owners of good items withdraw when buyers offer only an average price.',
    truth: true,
    reason: 'An average price undervalues good items, so their owners leave and the quality on sale falls further.',
    mistake: 'Did not see how adverse selection shrinks a market.',
    why: 'Good-quality sellers lose out at an average price and withdraw.',
  },
  {
    text: 'Making the insured person pay part of every claim reduces moral hazard.',
    truth: true,
    reason: 'When the insured bears part of each loss, the reason to take care returns.',
    mistake: 'Did not see how sharing the loss restores care.',
    why: 'Bearing part of the cost gives the insured a reason to avoid losses.',
  },
  {
    text: 'Warranties and guarantees help sellers of good products signal quality to buyers.',
    truth: true,
    reason: 'Only a seller confident of quality can afford to promise repairs, so a warranty tells buyers what they cannot see.',
    mistake: 'Did not see warranties as a remedy for information failure.',
    why: 'A warranty is costly for a seller of poor goods, so it reveals quality.',
  },
  {
    text: 'Making insurance compulsory for everyone in a group reduces adverse selection.',
    truth: true,
    reason: 'When low-risk people cannot opt out, the pool is not left with only high-risk members.',
    mistake: 'Did not see how compulsory cover keeps the pool mixed.',
    why: 'Adverse selection comes from who chooses to buy; compulsion removes the choice.',
  },
  {
    text: 'Moral hazard arises because a buyer cannot judge quality before buying.',
    truth: false,
    reason: 'Not being able to judge quality before buying leads to adverse selection; moral hazard is a change in behaviour after a deal.',
    mistake: 'Mixed up moral hazard with adverse selection.',
    why: 'Moral hazard is hidden action after the deal, not hidden quality before it.',
  },
  {
    text: 'Adverse selection means an insured person takes more risks after buying insurance.',
    truth: false,
    reason: 'Taking more risk after buying insurance is moral hazard; adverse selection is about who chooses to buy.',
    mistake: 'Mixed up adverse selection with moral hazard.',
    why: 'Adverse selection happens before the deal, from hidden information.',
  },
  {
    text: 'Information failure arises only when sellers know more than buyers.',
    truth: false,
    reason: 'Buyers can know more too: a person buying health insurance knows more about their own health than the insurer.',
    mistake: 'Thought only sellers can have the better information.',
    why: 'Either side of a deal can hold the hidden facts.',
  },
  {
    text: 'Rules that require sellers to disclose quality make a market less efficient.',
    truth: false,
    reason: 'Disclosure narrows the gap in information, so buyers can choose well and the market works better.',
    mistake: 'Thought disclosure rules harm a market.',
    why: 'Better information helps buyers reward good sellers.',
  },
];

export const infoStatementTemplate = statementTemplate({
  name: 'information-failure-statement',
  conceptId: 'c7',
  difficulty: 'complex',
  leads: [
    (c) => `${c.who} is comparing adverse selection and moral hazard before a test.`,
    () => 'Read these statements about information failure in markets.',
    (c) => `An insurance trainer in ${c.town} is explaining why insurers ask so many questions.`,
  ],
  statements: INFO_STATEMENTS,
  hints: ['Adverse selection: hidden information before the deal. Moral hazard: hidden action after it.'],
  keyTexts: ['Moral hazard arises because a buyer cannot judge quality before buying.', 'Adverse selection means an insured person takes more risks after buying insurance.'],
});
