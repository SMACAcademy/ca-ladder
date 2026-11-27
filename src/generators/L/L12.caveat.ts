/**
 * L12 templates on caveat emptor and its exceptions (c7: Section 16 with Sections 15 and 17). The
 * judges re-classify each printed situation by its marker phrases: which exception it shows, or that
 * the rule of caveat emptor applies.
 */
import type { CommonError, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { BRANDS } from './L12.implied';
import {
  ACT,
  answerText,
  byRules,
  caseMcqTemplate,
  caseSteps,
  err,
  foodLot,
  longTemplate,
  mcqFromErrorsSafe,
  mcqItem,
  mcqOk,
  pickCast,
  pickFood,
  pickGoods,
  priceOf,
  rupees,
  setMeta,
  tf,
  tfItem,
  tfTemplate,
  type Body,
  type Cast,
  type Goods,
  type McqCase,
  type TfItem,
} from './L12.shared';

const brandOf = (rng: Rng) => `${rng.pick(BRANDS)} ${rng.pick(['X', 'Z', 'M'])}-${rng.pick([100, 200, 300, 450])}`;

// ---------------------------------------------------------------- exception labels

const E_FIT = 'Fitness for a particular purpose made known to the seller';
const E_MERCH = 'Merchantable quality in a sale by description from a dealer';
const E_SAMPLE = 'Sale by sample';
const E_DESC = 'Correspondence with description';
const E_FRAUD = 'Fraud or active concealment of a defect by the seller';
const NONE = 'None: caveat emptor applies, and the buyer bears the loss';

const ASK_EXCEPTION = 'Which exception to the rule of caveat emptor, if any, protects the buyer?';

const exceptionCases = [
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.b} tells ${c.firm}, a dealer in ${goods.trade}, that ${goods.a} is needed ${goods.purpose}, and leaves the choice to the firm. The ${goods.the} supplied for ${rupees(priceOf(rng, goods))} works well for ordinary use but ${goods.failsPurpose}. ${ASK_EXCEPTION}`,
      correct: E_FIT,
      errors: [
        err(E_MERCH, 'Took unfitness for a stated purpose as a defect in quality.', 'The goods work well for ordinary use, so they are merchantable; they fail only the particular purpose made known.', true),
        err(NONE, 'Applied caveat emptor where the buyer relied on the seller.', 'The buyer made the purpose known and left the choice to the dealer, which brings in Section 16(1).'),
        err(E_SAMPLE, 'Picked an exception the facts do not raise.', 'No sample was shown.'),
      ],
      working: 'Section 16(1): purpose made known, reliance on the seller’s skill or judgment, and a seller who supplies such goods in the course of business. All three are present.',
      explanation: 'The implied condition of fitness for the purpose made known protects the buyer.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.b} orders ${goods.a} from ${c.firm}, a dealer in ${goods.trade}, by its catalogue description, naming no purpose and seeing no sample, for ${rupees(priceOf(rng, goods))}. In normal use, ${goods.latent}. ${ASK_EXCEPTION}`,
      correct: E_MERCH,
      errors: [
        err(E_FIT, 'Picked fitness for purpose though no purpose was named.', 'The buyer made no particular purpose known; the goods fail in ordinary use, which is a matter of merchantable quality.', true),
        err(NONE, 'Applied caveat emptor to a hidden defect in goods from a dealer.', 'Section 16(2) implies merchantable quality in a purchase by description from a dealer.'),
        err(E_SAMPLE, 'Picked an exception the facts do not raise.', 'No sample was shown.'),
      ],
      working: 'Section 16(2): goods bought by description from a seller who deals in such goods must be of merchantable quality. There was no examination to bring in the proviso.',
      explanation: 'The implied condition of merchantable quality protects the buyer.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const food = pickFood(rng);
    const lot = foodLot(rng, food);
    return {
      text: `${c.b} buys ${lot.qty} ${food.unit} of ${food.name} from ${c.firm} for ${rupees(lot.price)} after seeing a sample, naming no purpose. The bulk delivered is of a clearly lower grade than the sample. ${ASK_EXCEPTION}`,
      correct: E_SAMPLE,
      errors: [
        err(NONE, 'Thought seeing the sample put the risk on the buyer.', 'In a sale by sample the bulk must correspond with the sample in quality (Section 17).', true),
        err(E_FIT, 'Picked fitness for purpose though no purpose was named.', 'The complaint is that the bulk is below the sample.'),
        err(E_FRAUD, 'Assumed fraud without facts to show it.', 'Nothing shows that the seller hid anything; the bulk is simply below the sample.'),
      ],
      working: 'Section 17(2)(a): in a sale by sample, the bulk must correspond with the sample in quality.',
      explanation: 'The conditions implied in a sale by sample protect the buyer.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const food = pickFood(rng);
    const lot = foodLot(rng, food);
    return {
      text: `${c.b} orders ${lot.qty} ${food.unit} of ${food.name} from ${c.firm} for ${rupees(lot.price)}, naming no purpose and seeing no sample. ${c.firm} delivers ${food.other}, which is of good quality. ${ASK_EXCEPTION}`,
      correct: E_DESC,
      errors: [
        err(E_MERCH, 'Took a wrong variety as a defect in quality.', `The ${food.other} is of good quality; it is simply not what was described.`, true),
        err(NONE, 'Applied caveat emptor to a wrong description.', 'Section 15 implies that goods sold by description correspond with it.'),
        err(E_SAMPLE, 'Picked an exception the facts do not raise.', 'No sample was shown.'),
      ],
      working: 'Section 15: in a sale by description, the goods must correspond with the description.',
      explanation: 'The implied condition of correspondence with description protects the buyer.',
    };
  },
  (c: Cast, rng: Rng): McqCase => {
    const goods = pickGoods(rng);
    return {
      text: `${c.s}, who does not deal in such goods, sells a used ${goods.the} to ${c.b} for ${rupees(priceOf(rng, goods))}. Before the sale, ${c.s} filled a crack in its body with paste and painted over it so that ${c.b} would not see it. The crack soon makes the ${goods.the} useless. ${ASK_EXCEPTION}`,
      correct: E_FRAUD,
      errors: [
        err(NONE, 'Thought a private seller can always rely on caveat emptor.', 'Caveat emptor does not protect a seller who actively conceals a defect.', true),
        err(E_MERCH, 'Picked merchantable quality though the seller is not a dealer.', 'Section 16(2) needs a seller who deals in such goods.'),
        err(E_FIT, 'Picked fitness for purpose though no purpose was named.', 'The buyer made no particular purpose known.'),
      ],
      working: 'Caveat emptor does not apply where the seller actively conceals a defect or is guilty of fraud. Painting over the crack so that the buyer would not see it is active concealment.',
      explanation: 'The seller’s active concealment takes the case out of caveat emptor.',
    };
  },
];

const judgeException = byRules<RegExp>([
  [/painted over it so that/, new RegExp(`^${E_FRAUD}$`)],
  [/clearly lower grade than the sample/, new RegExp(`^${E_SAMPLE}$`)],
  [/delivers .+, which is of good quality/, new RegExp(`^${E_DESC}$`)],
  [/and leaves the choice to the firm/, new RegExp(`^${E_FIT}$`)],
  [/by its catalogue description, naming no purpose and seeing no sample/, new RegExp(`^${E_MERCH}$`)],
]);

export const mcqCaveatExceptionTemplate = caseMcqTemplate({
  id: 'L12.mcq-caveat-emptor-exception',
  conceptId: 'c7',
  difficulty: 'medium',
  version: 2,
  cases: exceptionCases,
  hints: ['Look for a purpose made known, a dealer selling by description, a sample, a wrong description, or concealment.', 'If none is present, the buyer bears the loss.'],
  judge: judgeException,
});

// ---------------------------------------------------------------- mcq: which situation leaves the buyer without a remedy (c7)

interface Situation {
  text: string;
  applies: boolean;
  mistake: string;
  why: string;
}

/** Situations in which caveat emptor applies; each names its marker. */
const APPLIES: ((c: Cast, g: Goods, rng: Rng) => Situation)[] = [
  (c, g) => ({ text: `${c.b} examined the ${g.the} before buying from a dealer, and the dent now complained of was plain to see at the time.`, applies: true, mistake: '', why: '' }),
  (c, g, rng) => ({ text: `${c.b} asked a dealer for "the ${brandOf(rng)}" ${g.the} by its trade name, and it proved unsuited to the use ${c.b} had in mind.`, applies: true, mistake: '', why: '' }),
  (c, g) => ({ text: `${c.b} bought a used ${g.the} from a neighbour who does not deal in such goods and knew of no defect; a hidden defect appeared a month later.`, applies: true, mistake: '', why: '' }),
  (c, g) => ({ text: `${c.b} chose ${g.a} from a dealer on ${c.b}’s own judgment, without saying what it was for, and it proved unsuitable for that use, though sound for ordinary use.`, applies: true, mistake: '', why: '' }),
];

/** Situations covered by an exception; the first is the key slip. */
const EXCEPTIONS: ((c: Cast, g: Goods) => Situation)[] = [
  (c, g) => ({
    text: `${c.b} told a dealer in ${g.trade} that the ${g.the} was needed ${g.purpose}, relied on the dealer’s advice, and it proved unfit for that purpose.`,
    applies: false,
    mistake: 'Missed the exception for a purpose made known to a dealer.',
    why: 'A purpose made known, with reliance on a seller who deals in such goods, brings in the implied condition of fitness (Section 16(1)).',
  }),
  (c, g) => ({
    text: `${c.b} bought a consignment of ${g.the}s by sample, and the bulk delivered was of a lower grade than the sample.`,
    applies: false,
    mistake: 'Missed the exception for a sale by sample.',
    why: 'In a sale by sample the bulk must correspond with the sample in quality (Section 17).',
  }),
  (c, g) => ({
    text: `${c.b} bought a used ${g.the} from a private seller who had painted over a crack so that ${c.b} would not see it.`,
    applies: false,
    mistake: 'Missed the exception for active concealment.',
    why: 'Caveat emptor does not protect a seller who actively conceals a defect.',
  }),
  (c, g) => ({
    text: `${c.b} ordered ${g.a} by catalogue description from a dealer, without examining it, and a hidden defect made it fail in normal use.`,
    applies: false,
    mistake: 'Missed the exception for merchantable quality.',
    why: 'Goods bought by description from a dealer must be of merchantable quality (Section 16(2)).',
  }),
];

const APPLIES_RE = /plain to see at the time|by its trade name, and it proved unsuited|from a neighbour who does not deal in such goods|on \S+ own judgment, without saying what it was for/;
const EXCEPTION_RE = /relied on the dealer’s advice|by sample, and the bulk|had painted over a crack|by catalogue description from a dealer, without examining it/;

/** True when the situation shows caveat emptor applying; undefined when it matches neither bank. */
export function caveatApplies(text: string): boolean | undefined {
  const a = APPLIES_RE.test(text);
  const e = EXCEPTION_RE.test(text);
  return a === e ? undefined : a;
}

export const mcqCaveatAppliesTemplate: Template<McqQuestion> = {
  id: 'L12.mcq-caveat-emptor-applies',
  topicId: 'L12',
  conceptId: 'c7',
  kind: 'mcq',
  difficulty: 'complex',
  version: 2,
  marks: 1,
  generate(rng): Body<McqQuestion> | null {
    const c = pickCast(rng);
    const g = pickGoods(rng);
    const right = rng.pick(APPLIES)(c, g, rng);
    const [key, ...rest] = EXCEPTIONS.map((f) => f(c, g));
    if (key === undefined) return null;
    const others = rng.shuffle(rest).slice(0, 2);
    const errors: CommonError<string>[] = [err(key.text, key.mistake, key.why, true), ...others.map((s) => err(s.text, s.mistake, s.why))];
    const built = mcqFromErrorsSafe(rng, right.text, errors);
    if (built === null) return null;
    return {
      prompt: { text: `In which of these purchases by ${c.b} does the rule of caveat emptor apply, so that the seller is not liable for the complaint?` },
      conventions: [ACT],
      hints: ['For each purchase, look for a purpose made known, a sample, concealment, or a dealer selling by description.', 'The one with none of these, or with a proviso that removes the condition, is the answer.'],
      working: [{ title: 'The answer', text: right.text }],
      explanation: 'In the purchase chosen, no implied condition protects the buyer: either the facts raise none, or the trade-name or examination proviso, or the absence of a dealer, takes it away.',
      ...built,
    };
  },
  verify(q) {
    const verdicts = q.options.map((o) => caveatApplies(o.text));
    const fits = q.options.filter((o) => caveatApplies(o.text) === true);
    return verdicts.every((v) => v !== undefined) && fits.length === 1 && fits[0]?.id === q.answer && mcqOk(q, new RegExp(`^${escapeRe(answerText(q))}$`));
  },
};

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------------------------------------------------------------- tf: caveat emptor (c7)

const tfC7Truths = [
  (c: Cast): TfItem => tf(`${c.s} actively conceals a defect in goods sold to ${c.b}. ${c.s} cannot rely on the rule of caveat emptor.`, true, 'Caveat emptor does not protect a seller who actively conceals a defect or is guilty of fraud.', 'Thought caveat emptor protects every seller.', 'Concealment is an exception to the rule.'),
  (c: Cast): TfItem => tf(`${c.b} selects goods at ${c.firm} on ${c.b}’s own judgment, without making known any particular purpose. ${c.b} cannot later complain that the goods do not suit that purpose.`, true, 'Under Section 16, apart from its exceptions, there is no implied condition as to fitness for a particular purpose; a buyer who relies on the buyer’s own judgment bears that risk.', 'Thought fitness for purpose is always implied.', 'Fitness is implied only when the purpose is made known and the seller is relied on.'),
  (c: Cast): TfItem => tf(`For goods ${c.b} buys from ${c.firm}, the rule of caveat emptor means that, apart from the exceptions in the Act, there is no implied condition or warranty as to their quality or fitness for any particular purpose.`, true, 'This is the general rule in the opening words of Section 16.', 'Thought the seller always answers for quality.', 'Quality and fitness are implied only in the cases the Act lists.'),
];

const tfC7Falsehoods = [
  (c: Cast): TfItem => tf(`For goods ${c.b} buys from ${c.firm}, the rule of caveat emptor means that ${c.firm} is never responsible for their quality.`, false, 'Caveat emptor is subject to exceptions: description, sample, fitness for a purpose made known, merchantable quality, usage of trade and fraud.', 'Read caveat emptor as an absolute rule.', 'The exceptions cover most purchases from dealers.'),
  (c: Cast): TfItem => tf(`${c.b} makes a particular purpose known to ${c.firm}, a dealer in such goods, and relies on the firm’s skill and judgment. The rule of caveat emptor still applies to the fitness of the goods for that purpose.`, false, 'Section 16(1) implies a condition that the goods are reasonably fit for a purpose made known, with reliance on a seller who supplies such goods.', 'Ignored the exception in Section 16(1).', 'Reliance on the seller shifts the risk to the seller.'),
  (c: Cast): TfItem => tf(`${c.s} hides a defect in goods sold to ${c.b} by painting over it. ${c.s} can rely on caveat emptor because ${c.b} did not inspect closely.`, false, 'Caveat emptor does not protect a seller who actively conceals a defect or is guilty of fraud.', 'Thought caveat emptor protects every seller.', 'Concealment is an exception to the rule.'),
];

const judgeTfC7 = byRules<boolean>([
  [/actively conceals a defect .+ cannot rely on the rule/, true],
  [/hides a defect .+ can rely on caveat emptor/, false],
  [/cannot later complain that the goods do not suit that purpose\./, true],
  [/apart from the exceptions in the Act, there is no implied condition/, true],
  [/is never responsible for their quality\./, false],
  [/still applies to the fitness of the goods for that purpose\./, false],
]);

export const tfCaveatEmptorTemplate = tfTemplate({
  id: 'L12.tf-caveat-emptor',
  conceptId: 'c7',
  difficulty: 'medium',
  truths: tfC7Truths,
  falsehoods: tfC7Falsehoods,
  hints: ['Caveat emptor is the general rule of Section 16; recall its exceptions.'],
  judge: judgeTfC7,
});

// ---------------------------------------------------------------- facts for the case set and the case answer (c7)

type CaseKind = 'purpose' | 'latent' | 'examined';

interface CaseFacts {
  facts: string;
  goods: Goods;
  brand: string;
}

function caseFacts(k: CaseKind, c: Cast, rng: Rng): CaseFacts {
  const goods = pickGoods(rng);
  const brand = brandOf(rng);
  const price = rupees(priceOf(rng, goods));
  switch (k) {
    case 'purpose':
      return { goods, brand, facts: `${c.b} visits ${c.firm}, a dealer in ${goods.trade}, explains that ${goods.a} is needed ${goods.purpose}, and asks the firm to recommend a suitable one. ${c.b} buys the one recommended for ${price}. It works well for ordinary use but ${goods.failsPurpose}. ${c.firm} says: "Let the buyer beware."` };
    case 'latent':
      return { goods, brand, facts: `${c.b} orders ${goods.a} for ${price} from ${c.firm}, a dealer in ${goods.trade}, by its catalogue description, without examining it or naming any purpose. In normal use, ${goods.latent}. ${c.firm} says: "Let the buyer beware."` };
    case 'examined':
      return { goods, brand, facts: `${c.b} examines ${goods.a} in the showroom of ${c.firm}, a dealer in ${goods.trade}, and buys it by its catalogue description for ${price}. A deep dent in its outer casing, which ${c.b} saw while examining it, later causes trouble, and ${c.b} claims that the ${goods.the} is not of merchantable quality. ${c.firm} says: "Let the buyer beware."` };
  }
}

const classifyCase = byRules<CaseKind>([
  [/asks the firm to recommend a suitable one/, 'purpose'],
  [/without examining it or naming any purpose/, 'latent'],
  [/which \S+ saw while examining it/, 'examined'],
]);

// ---------------------------------------------------------------- set: the caveat emptor case (c7)

const SET_ID = 'L12.set-case-caveat-emptor';
const SET_VERSION = 2;
const SET_CASES: CaseKind[] = ['purpose', 'latent', 'examined'];

const P_FIT = 'The implied condition of fitness for a particular purpose made known to the seller (Section 16(1)).';
const P_MERCH = 'The implied condition of merchantable quality in a purchase by description from a dealer (Section 16(2)).';
const P_PROVISO = 'The proviso that there is no implied condition as to defects the buyer’s examination ought to have revealed (Section 16(2)).';
const P_DESC = 'The implied condition of correspondence with description (Section 15).';

function setParts(k: CaseKind, c: Cast): { ask: string; correct: string; errors: CommonError<string>[]; explain: string }[] {
  const ask1 = `Does the rule of caveat emptor protect ${c.firm} against ${c.b}’s complaint?`;
  const ask2 = 'Which provision decides the case?';
  switch (k) {
    case 'purpose':
      return [
        {
          ask: ask1,
          correct: `No: ${c.b} made the purpose known and relied on the dealer, which is an exception to caveat emptor.`,
          errors: [
            err(`Yes: ${c.b} chose to buy, so the risk is the buyer’s.`, 'Applied caveat emptor where the buyer relied on the seller.', 'Section 16(1) takes the case out of caveat emptor.', true),
            err('Yes: the goods work well for ordinary use, so the seller has done enough.', 'Mixed up fitness for purpose with merchantable quality.', 'Goods may be merchantable and still unfit for the purpose made known.'),
            err('Yes: caveat emptor always applies unless the seller gives an express promise.', 'Looked only for an express term.', 'The exception is implied by the Act.'),
          ],
          explain: 'The buyer made the purpose known and relied on the dealer, so caveat emptor does not protect the seller.',
        },
        {
          ask: ask2,
          correct: P_FIT,
          errors: [
            err(P_MERCH, 'Took unfitness for a stated purpose as a defect in quality.', 'The goods are sound for ordinary use; they fail the particular purpose.', true),
            err(P_PROVISO, 'Picked the examination proviso though the buyer examined nothing.', 'No examination is in the facts.'),
            err(P_DESC, 'Picked description though the goods are as described.', 'The goods are what was asked for; they fail the purpose.'),
          ],
          explain: 'Section 16(1) implies that the goods are reasonably fit for the purpose made known.',
        },
      ];
    case 'latent':
      return [
        {
          ask: ask1,
          correct: `No: goods bought by description from a dealer must be of merchantable quality, an exception to caveat emptor.`,
          errors: [
            err(`Yes: ${c.b} named no purpose, so the risk is the buyer’s.`, 'Thought merchantable quality needs a purpose made known.', 'Section 16(2) needs only a purchase by description from a dealer.', true),
            err(`Yes: ${c.firm} did not know of the defect.`, 'Thought the seller must know of the defect.', 'The condition is broken whether or not the seller knew.'),
            err('Yes: the goods matched their catalogue description.', 'Took correspondence with description as proof of quality.', 'Description and quality are separate conditions.'),
          ],
          explain: 'The purchase was by description from a dealer, and the defect was hidden, so caveat emptor does not protect the seller.',
        },
        {
          ask: ask2,
          correct: P_MERCH,
          errors: [
            err(P_FIT, 'Picked fitness for purpose though no purpose was named.', 'The goods fail in ordinary use, which is a matter of merchantable quality.', true),
            err(P_PROVISO, 'Picked the examination proviso though the buyer examined nothing.', 'The buyer did not examine the goods.'),
            err(P_DESC, 'Picked description though the goods are as described.', 'The goods match the catalogue; the defect is in their quality.'),
          ],
          explain: 'Section 16(2) implies that the goods are of merchantable quality.',
        },
      ];
    case 'examined':
      return [
        {
          ask: ask1,
          correct: `Yes: ${c.b} examined the goods, and the examination revealed the very defect complained of.`,
          errors: [
            err('No: goods bought from a dealer must always be of merchantable quality.', 'Overlooked the examination proviso.', 'There is no implied condition as to defects the buyer’s examination ought to have revealed.', true),
            err(`No: ${c.firm} should have pointed out the dent.`, 'Thought the seller must point out visible defects.', 'The seller hid nothing; the buyer saw the dent.'),
            err('No: the dent caused trouble only after the sale.', 'Thought later trouble revives the condition.', 'The defect was seen before the sale; its later effects are the buyer’s risk.'),
          ],
          explain: 'The buyer examined the goods and saw the defect, so caveat emptor applies to it.',
        },
        {
          ask: ask2,
          correct: P_PROVISO,
          errors: [
            err(P_MERCH, 'Applied the condition without its proviso.', 'The proviso removes the condition for defects the examination ought to have revealed.', true),
            err(P_FIT, 'Picked fitness for purpose though no purpose was named.', 'No purpose was made known.'),
            err(P_DESC, 'Picked description though the goods are as described.', 'The goods are what was described.'),
          ],
          explain: 'The proviso to Section 16(2) decides the case against the buyer.',
        },
      ];
  }
}

function variationItem(k: CaseKind, c: Cast, f: CaseFacts, truth: boolean): TfItem {
  switch (k) {
    case 'purpose':
      return truth
        ? tf(`If ${c.b} had asked for "the ${f.brand}" ${f.goods.the} by its trade name instead of asking for a recommendation, no condition of fitness for the purpose would be implied.`, true, 'The proviso to Section 16(1): a sale of a specified article under its trade name carries no implied condition as to fitness for any particular purpose.', 'Overlooked the trade-name proviso.', 'Buying by trade name means relying on the brand, not the seller.')
        : tf(`Even if ${c.b} had asked for "the ${f.brand}" ${f.goods.the} by its trade name instead of asking for a recommendation, ${c.firm} would answer for its fitness for the purpose.`, false, 'The proviso to Section 16(1): a sale of a specified article under its trade name carries no implied condition as to fitness for any particular purpose.', 'Overlooked the trade-name proviso.', 'Buying by trade name means relying on the brand, not the seller.');
    case 'latent':
      return truth
        ? tf(`If ${c.b} had bought the ${f.goods.the} from a private owner who does not deal in such goods, no condition of merchantable quality would be implied.`, true, 'Section 16(2) implies merchantable quality only where the seller deals in goods of that description.', 'Ignored the dealer requirement.', 'Without a dealer, caveat emptor applies to quality.')
        : tf(`Even if ${c.b} had bought the ${f.goods.the} from a private owner who does not deal in such goods, a condition of merchantable quality would be implied.`, false, 'Section 16(2) implies merchantable quality only where the seller deals in goods of that description.', 'Ignored the dealer requirement.', 'Without a dealer, caveat emptor applies to quality.');
    case 'examined':
      return truth
        ? tf(`If the defect had been hidden inside the casing, where no reasonable examination could find it, ${c.b} could rely on the condition of merchantable quality.`, true, 'The proviso to Section 16(2) covers only defects that the examination ought to have revealed.', 'Read the examination proviso too widely.', 'Hidden defects remain the seller’s risk.')
        : tf(`Even if the defect had been hidden inside the casing, where no reasonable examination could find it, ${c.b}’s examination would leave ${c.b} without the condition of merchantable quality.`, false, 'The proviso to Section 16(2) covers only defects that the examination ought to have revealed.', 'Read the examination proviso too widely.', 'Hidden defects remain the seller’s risk.');
  }
}

const SET_RE: Record<CaseKind, [RegExp, RegExp]> = {
  purpose: [/^No: \S+ made the purpose known/, new RegExp(`^${escapeRe(P_FIT)}$`)],
  latent: [/^No: goods bought by description from a dealer/, new RegExp(`^${escapeRe(P_MERCH)}$`)],
  examined: [/^Yes: \S+ examined the goods/, new RegExp(`^${escapeRe(P_PROVISO)}$`)],
};

const judgeVariation = byRules<boolean>([
  [/^\(c\) If .+ by its trade name/, true],
  [/^\(c\) Even if .+ by its trade name/, false],
  [/^\(c\) If .+ from a private owner/, true],
  [/^\(c\) Even if .+ from a private owner/, false],
  [/^\(c\) If the defect had been hidden/, true],
  [/^\(c\) Even if the defect had been hidden/, false],
]);

export const setCaseCaveatTemplate: Template<SetQuestion> = {
  ...setMeta(SET_ID, 'c7', 'complex', 6, SET_VERSION),
  kind: 'set',
  generate(rng, ctx): Body<SetQuestion> {
    const c = pickCast(rng);
    const k = rng.pick(SET_CASES);
    const f = caseFacts(k, c, rng);
    const [one, two] = setParts(k, c) as [ReturnType<typeof setParts>[number], ReturnType<typeof setParts>[number]];
    const s = (n: number) => ({ setId: SET_ID, version: SET_VERSION, seed: ctx.seed, n, conceptId: 'c7', difficulty: 'complex' as const });
    const v = variationItem(k, c, f, rng.bool());
    const items: (McqQuestion | TfQuestion)[] = [
      mcqItem(rng, s(1), 2, `(a) ${one.ask}`, one.correct, one.errors, one.explain),
      mcqItem(rng, s(2), 2, `(b) ${two.ask}`, two.correct, two.errors, two.explain),
      tfItem(s(3), { ...v, statement: `(c) ${v.statement}` }),
    ];
    return {
      prompt: { text: `Read the facts and answer all three parts.\n\n${f.facts}` },
      conventions: [ACT],
      hints: ['Start from the general rule of caveat emptor in Section 16.', 'Then test each exception and its proviso against the facts.'],
      working: [
        { title: 'Part (a)', text: one.explain },
        { title: 'Part (b)', text: two.explain },
        { title: 'Part (c)', text: v.reason },
      ],
      explanation: `${one.explain} ${two.explain}`,
      items,
    };
  },
  verify(q) {
    const k = classifyCase(q.prompt.text);
    if (k === undefined || q.items.length !== 3) return false;
    const [a, b, v] = q.items;
    const [reA, reB] = SET_RE[k];
    return (
      a?.kind === 'mcq' &&
      mcqOk(a, reA) &&
      b?.kind === 'mcq' &&
      mcqOk(b, reB) &&
      v?.kind === 'tf' &&
      judgeVariation(v.prompt.text.split('\n\n').at(-1) ?? '') === v.answer &&
      v.errors.every((e) => e.value !== v.answer) &&
      q.items.reduce((sum, item) => sum + item.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- long: the caveat emptor case with a variation limb (c7)

interface CaseAnswer {
  ask: string;
  provision: string;
  applied: string;
  conclusion: string;
  variation: string;
  variationConclusion: string;
}

function caseAnswer(k: CaseKind, c: Cast, f: CaseFacts): CaseAnswer {
  const opening = 'Under Section 16, the general rule is caveat emptor: apart from the exceptions in the Act, there is no implied condition as to the quality or fitness of goods for any particular purpose.';
  switch (k) {
    case 'purpose':
      return {
        ask: `Is the plea of ${c.firm} valid? What would be your answer if ${c.b} had asked for "the ${f.brand}" ${f.goods.the} by its trade name instead of asking for a recommendation?`,
        provision: `${opening} Section 16(1) is an exception: where the buyer makes known the particular purpose so as to show reliance on the seller’s skill or judgment, and the goods are of a description the seller supplies in the course of business, there is an implied condition that they are reasonably fit for that purpose; but not in a sale of a specified article under its trade name.`,
        applied: `${c.b} made the purpose known to ${c.firm}, a dealer in such goods, and relied on its recommendation. The ${f.goods.the} ${f.goods.failsPurpose}, so it is not reasonably fit for the purpose.`,
        conclusion: `The plea of ${c.firm} fails: it has broken the implied condition of fitness, and ${c.b} may reject the ${f.goods.the} and recover the price.`,
        variation: `Asking for a specified article by its trade name brings in the proviso to Section 16(1): no condition as to fitness for any particular purpose is implied.`,
        variationConclusion: `The plea of ${c.firm} would then succeed, and ${c.b} would bear the loss.`,
      };
    case 'latent':
      return {
        ask: `Is the plea of ${c.firm} valid? What would be your answer if ${c.b} had bought the ${f.goods.the} from a private owner who does not deal in such goods?`,
        provision: `${opening} Section 16(2) is an exception: where goods are bought by description from a seller who deals in goods of that description, there is an implied condition that they are of merchantable quality, except as regards defects that the buyer’s examination ought to have revealed.`,
        applied: `${c.b} bought the ${f.goods.the} by description from ${c.firm}, a dealer in such goods, without examining it. A machine that fails in normal use from a hidden defect is not of merchantable quality.`,
        conclusion: `The plea of ${c.firm} fails: it has broken the implied condition of merchantable quality, and ${c.b} may reject the ${f.goods.the} and recover the price.`,
        variation: `A private owner who does not deal in such goods gives no implied condition of merchantable quality under Section 16(2), and no other exception arises on the facts.`,
        variationConclusion: `Caveat emptor would then apply, and ${c.b} would bear the loss.`,
      };
    case 'examined':
      return {
        ask: `Is the plea of ${c.firm} valid? What would be your answer if the defect had been hidden inside the casing, where no reasonable examination could find it?`,
        provision: `${opening} Section 16(2) implies merchantable quality where goods are bought by description from a dealer in such goods, but, if the buyer has examined the goods, there is no implied condition as regards defects that the examination ought to have revealed.`,
        applied: `${c.b} bought from a dealer by description, but examined the ${f.goods.the} and saw the dent before buying. The examination revealed the very defect complained of.`,
        conclusion: `The plea of ${c.firm} succeeds: there is no implied condition as to the dent, and ${c.b} bears the loss.`,
        variation: `A defect that no reasonable examination could find is not one the examination ought to have revealed, so the proviso would not apply and the condition of merchantable quality would stand.`,
        variationConclusion: `The plea of ${c.firm} would then fail, and ${c.b} could reject the ${f.goods.the} for breach of the condition of merchantable quality.`,
      };
  }
}

const LONG_RE: Record<CaseKind, [RegExp, RegExp, RegExp]> = {
  purpose: [/^Provision: Under Section 16.*Section 16\(1\)/, /^Conclusion: The plea of .+ fails: it has broken the implied condition of fitness/, /^Variation conclusion: The plea of .+ would then succeed/],
  latent: [/^Provision: Under Section 16.*Section 16\(2\)/, /^Conclusion: The plea of .+ fails: it has broken the implied condition of merchantable quality/, /^Variation conclusion: Caveat emptor would then apply/],
  examined: [/^Provision: Under Section 16.*if the buyer has examined the goods/, /^Conclusion: The plea of .+ succeeds/, /^Variation conclusion: The plea of .+ would then fail/],
};

export const longCaseCaveatTemplate = longTemplate({
  id: 'L12.long-case-caveat-emptor',
  conceptId: 'c7',
  difficulty: 'complex',
  marks: 7,
  version: 2,
  build: (c, rng) => {
    const k = rng.pick(SET_CASES);
    const f = caseFacts(k, c, rng);
    const a = caseAnswer(k, c, f);
    return {
      prompt: `${f.facts}\n\n${a.ask}`,
      hints: ['State the rule of caveat emptor and the exception the facts raise, with its section and proviso.', 'Apply it to the facts, conclude, then do the same for the changed facts.'],
      working: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.',
      explanation: `${a.conclusion} On the changed facts: ${a.variationConclusion}`,
      steps: caseSteps({ provision: a.provision, facts: a.applied, conclusion: a.conclusion, variation: a.variation, variationConclusion: a.variationConclusion }),
    };
  },
  check: (prompt) => {
    const k = classifyCase(prompt);
    if (k === undefined) return undefined;
    const [provision, conclusion, variation] = LONG_RE[k];
    return [provision, /^Facts applied: /, conclusion, /^Variation: /, variation];
  },
});

// ---------------------------------------------------------------- long: caveat emptor and its exceptions (c7)

const EXCEPTION_PROMPTS = [
  (c: Cast) => `${c.b} says that a buyer of goods "buys at the buyer’s own risk". Explain the rule of caveat emptor and its exceptions under the Sale of Goods Act, 1930.`,
  (c: Cast) => `${c.firm} refuses every complaint from customers with the words "Let the buyer beware". Explain the rule and the exceptions to it, so that ${c.b}, a customer, knows when the plea fails.`,
  (c: Cast) => `Explain the doctrine of caveat emptor and state the cases in which it does not apply, as ${c.b} would explain it to new staff at ${c.firm}.`,
];

export const longCaveatExceptionsTemplate = longTemplate({
  id: 'L12.long-caveat-emptor-exceptions',
  conceptId: 'c7',
  difficulty: 'medium',
  marks: 5,
  version: 2,
  build: (c, rng) => ({
    prompt: rng.pick(EXCEPTION_PROMPTS)(c),
    hints: ['Start with the general rule in Section 16.', 'Then list the exceptions with their sections and limits.'],
    working: 'The rule, then the exceptions: fitness for purpose, merchantable quality, description and sample, usage of trade and fraud.',
    explanation: 'Caveat emptor is the general rule, but the implied conditions of the Act, usage of trade and the seller’s fraud or concealment take most purchases out of it.',
    steps: [
      { text: 'The rule (Section 16): caveat emptor, let the buyer beware; apart from the exceptions, there is no implied condition or warranty as to the quality or fitness of goods for any particular purpose, so a buyer who relies on the buyer’s own judgment bears the risk.', marks: 1 },
      { text: 'Fitness for purpose (Section 16(1)): an exception where the buyer makes the particular purpose known, relying on the skill or judgment of a seller who supplies such goods; it does not apply to a specified article bought under its trade name.', marks: 1 },
      { text: 'Merchantable quality (Section 16(2)): an exception where goods are bought by description from a seller who deals in such goods, including wholesomeness of eatables; it does not cover defects that the buyer’s examination ought to have revealed.', marks: 1 },
      { text: 'Description and sample (Sections 15 and 17): goods must correspond with their description, and in a sale by sample the bulk must correspond with the sample, with a chance to compare and freedom from hidden defects.', marks: 1 },
      { text: 'Usage of trade (Section 16(3)) and fraud: a condition or warranty as to quality or fitness may be annexed by usage of trade, and caveat emptor never protects a seller who actively conceals a defect or is guilty of fraud.', marks: 1 },
    ],
  }),
  check: () => [/^The rule \(Section 16\): caveat emptor/, /^Fitness for purpose \(Section 16\(1\)\): .*trade name/, /^Merchantable quality \(Section 16\(2\)\): .*examination/, /^Description and sample \(Sections 15 and 17\): /, /^Usage of trade \(Section 16\(3\)\) and fraud: .*fraud/],
});

export const caveatTemplates: Template[] = [
  mcqCaveatExceptionTemplate,
  mcqCaveatAppliesTemplate,
  tfCaveatEmptorTemplate,
  setCaseCaveatTemplate,
  longCaseCaveatTemplate,
  longCaveatExceptionsTemplate,
] as Template[];
