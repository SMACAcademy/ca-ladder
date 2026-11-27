/**
 * L04 free consent templates: coercion and undue influence (c3), fraud and misrepresentation (c4),
 * mistake (c5) and the void-or-voidable effect of each flaw (c8).
 */
import type { McqQuestion, SetQuestion } from '@/content/types';
import type { Template } from '../api';
import {
  FACTOR_ASK,
  FACTOR_LABEL,
  SCENARIOS,
  STATUS_ASK,
  factorCase,
  statusCase,
  statusText,
  type Scenario,
} from './L04.scenarios';
import {
  ACT,
  MINOR_AGE,
  caseMcqTemplate,
  err,
  fill,
  findOne,
  longTemplate,
  mcqBody,
  mcqOk,
  meta,
  optionText,
  pickPeople,
  pickVars,
  tfTemplate,
  wrong,
  type Body,
  type McqCase,
  type Vars,
} from './L04.shared';

const withKeys = (prefix: string) => SCENARIOS.filter((s) => s.key.startsWith(prefix));

// ---------------------------------------------------------------- c3: coercion or undue influence

export const mcqCoercionUndueTemplate = caseMcqTemplate({
  id: 'L04.mcq-coercion-or-undue-influence',
  conceptId: 'c3',
  difficulty: 'easy',
  ask: FACTOR_ASK,
  cases: [...withKeys('co-'), ...withKeys('ui-')].map(factorCase),
  hints: ['Was a crime threatened, or property held back? That points to coercion.', 'Did one party use a position of trust or authority, or the weakness of the other, for an unfair bargain? That points to undue influence.'],
});

interface Relation {
  text: string;
  presumed: boolean;
  mistake: string;
  why: string;
}

const RELATIONS: Relation[] = [
  { text: '{B} is the spiritual guide of {A}.', presumed: true, mistake: '', why: '' },
  { text: '{B} is the doctor treating {A} for a serious illness.', presumed: true, mistake: '', why: '' },
  { text: '{B} is the lawyer acting for {A} in a property dispute.', presumed: true, mistake: '', why: '' },
  { text: '{B} is the trustee of a trust under which {A} is a beneficiary.', presumed: true, mistake: '', why: '' },
  { text: '{B} is the guardian of {A}.', presumed: true, mistake: '', why: '' },
  {
    text: '{B} is the spouse of {A}.',
    presumed: false,
    mistake: 'Presumed domination between spouses.',
    why: 'The law raises no presumption that one spouse dominates the will of the other; domination must be proved on the facts.',
  },
  {
    text: '{B} is the landlord of {A}.',
    presumed: false,
    mistake: 'Presumed domination between landlord and tenant.',
    why: 'A landlord holds no authority or trust over a tenant that the law presumes; domination must be proved.',
  },
  {
    text: '{B} is a creditor to whom {A} owes money.',
    presumed: false,
    mistake: 'Presumed domination between creditor and debtor.',
    why: 'Owing money does not by itself put the creditor in a position to dominate the will of the debtor.',
  },
  {
    text: '{B} is the shopkeeper from whom {A} buys groceries.',
    presumed: false,
    mistake: 'Presumed domination in an ordinary sale.',
    why: 'Buyer and seller deal at arm’s length; no relation of trust or authority arises.',
  },
];

const PRESUMED_ASK = 'In which of these cases is {B} presumed by law to be in a position to dominate the will of {A}?';

export const mcqPresumedTemplate: Template<McqQuestion> = {
  ...meta('L04.mcq-presumed-domination', 'c3', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const right = rng.pick(RELATIONS.filter((r) => r.presumed));
    const spouse = RELATIONS.find((r) => r.text.includes('spouse'));
    const others = rng.shuffle(RELATIONS.filter((r) => !r.presumed && r !== spouse)).slice(0, 2);
    if (spouse === undefined) return null;
    return mcqBody(rng, {
      prompt: { text: fill(PRESUMED_ASK, v) },
      conventions: [ACT],
      hints: ['Section 16(2) deems a person able to dominate another who holds real or apparent authority over the other, stands in a fiduciary relation, or deals with someone weakened by age, illness or distress.', 'A fiduciary relation is one of trust and confidence, such as doctor and patient.'],
      working: [{ title: 'Apply Section 16(2)', text: `${fill(right.text, v)} That is a relation of authority or trust, so domination is presumed.` }],
      explanation: `${fill(right.text, v)} This is a relation of trust or authority covered by Section 16(2); in the other cases domination must be proved on the facts.`,
      correct: fill(right.text, v),
      errors: [spouse, ...others].map((r, i) => err(fill(r.text, v), r.mistake, r.why, i === 0 ? true : undefined)),
    });
  },
  verify(q) {
    const names = /^In which of these cases is (.+?) presumed by law to be in a position to dominate the will of (.+?)\?$/.exec(q.prompt.text);
    if (names === null) return false;
    const read = q.options.map((o) => findOne(RELATIONS, (r) => r.text, o.text));
    if (read.some((h) => h === null || h.vars.A !== names[2] || h.vars.B !== names[1])) return false;
    const presumed = q.options.filter((_, i) => read[i]?.item.presumed === true);
    const key = q.errors.find((e) => e.key === true);
    return presumed.length === 1 && presumed[0]?.id === q.answer && mcqOk(q, optionText(q, q.answer)) && key !== undefined && optionText(q, key.value).includes('spouse');
  },
};

export const tfCoercionUndueTemplate = tfTemplate({
  id: 'L04.tf-coercion-undue-influence',
  conceptId: 'c3',
  difficulty: 'easy',
  hints: ['Coercion: a threat of a crime or unlawful detaining of property (Section 15).', 'Undue influence: a dominant position used for an unfair advantage (Section 16).'],
  items: [
    {
      statement: 'Coercion may be used by a person who is not a party to the contract, and the threat may be directed against a person who is not a party.',
      answer: true,
      reason: 'Section 15 makes it immaterial who uses the coercion and against whom, so a threat by or against an outsider is still coercion.',
      mistake: 'Thought coercion must come from the other party.',
      why: 'Coercion may be employed by any person against any person.',
    },
    {
      statement: 'If {B} refuses to return goods belonging to {A} unless {A} signs a new agreement, the consent of {A} is caused by coercion.',
      answer: true,
      reason: 'Unlawfully detaining, or threatening to detain, any property to make a person enter into an agreement is coercion under Section 15.',
      mistake: 'Thought coercion needs a threat of physical harm.',
      why: 'Unlawful detaining of property is also coercion under Section 15.',
    },
    {
      statement: 'A contract induced by undue influence is voidable, and the court may set it aside absolutely or on terms it thinks just.',
      answer: true,
      reason: 'Under Section 19A such a contract is voidable at the option of the party influenced, and the court may set it aside absolutely or on just terms where that party received a benefit.',
      mistake: 'Thought the court can only cancel the contract outright.',
      why: 'Section 19A lets the court set the contract aside on just terms, for example requiring a benefit received to be returned.',
    },
    {
      statement: 'Where {B}, who is in a position to dominate the will of {A}, makes a contract with {A} that appears unconscionable, {B} must prove that undue influence was not used.',
      answer: true,
      reason: 'Under Section 16(3) the burden of proving that the contract was not induced by undue influence lies on the party in a position to dominate the will of the other.',
      mistake: 'Put the burden of proof on the weaker party.',
      why: 'Section 16(3) shifts the burden to the dominant party when the bargain appears unconscionable.',
    },
    {
      statement: 'Coercion is committed only when the threat comes from the other party to the contract.',
      answer: false,
      reason: 'Section 15 makes it immaterial who uses the coercion, so a threat by a stranger to the contract is also coercion.',
      mistake: 'Thought coercion must come from the other party.',
      why: 'Coercion may be employed by any person, even one who is not a party.',
    },
    {
      statement: 'An agreement that {A} signs because {B} threatened to burn down the shop of {A} is void.',
      answer: false,
      reason: 'Consent caused by coercion makes the agreement voidable at the option of {A} under Section 19, not void.',
      mistake: 'Treated coercion as making the agreement void.',
      why: 'A contract caused by coercion is voidable at the option of the party coerced; it stands until that party avoids it.',
    },
    {
      statement: 'The law presumes that one spouse is in a position to dominate the will of the other.',
      answer: false,
      reason: 'No presumption of undue influence arises between spouses; domination must be proved on the facts.',
      mistake: 'Presumed domination between spouses.',
      why: 'The relations in which domination is presumed are those of authority or trust, such as doctor and patient; marriage is not one of them.',
    },
    {
      statement: 'Undue influence requires a threat to commit an act forbidden by the criminal law.',
      answer: false,
      reason: 'A threat of a crime is coercion; undue influence is the use of a dominant position, such as authority or trust, to gain an unfair advantage (Section 16).',
      mistake: 'Mixed up undue influence with coercion.',
      why: 'Undue influence works through a relationship, not a threat.',
    },
  ],
});

export const longCoercionUndueTemplate = longTemplate({
  id: 'L04.long-coercion-undue-influence',
  version: 2,
  conceptId: 'c3',
  difficulty: 'medium',
  hints: ['Name the factor from its definition before saying what follows from it.', 'Coercion and undue influence both make the contract voidable at the option of the party whose consent was so caused.'],
  cases: [
    {
      facts: '{B} wanted to buy the shop of {A} in {T}. When {A} refused, {B} threatened to set fire to the godown of {A}. {A} then signed an agreement to sell the shop to {B} for {X}.',
      ask: 'Is {A} bound by the agreement? Answer with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if the threat had been made by {C}, a friend of {B}, without the knowledge of {B}?',
      provision: [
        'Under Section 15, coercion is committing or threatening to commit an act forbidden by the criminal law, or unlawfully detaining property, with the intention of causing a person to enter into an agreement.',
        'Under Sections 14 and 19, consent caused by coercion is not free, and the agreement is voidable at the option of the party whose consent was so caused.',
      ],
      application: [
        'Setting fire to the godown of {A} is a crime, so the threat by {B} is a threat to commit an act forbidden by the criminal law.',
        '{A} had refused and signed only because of the threat, so the consent of {A} was caused by coercion.',
      ],
      conclusion: '{A} is not bound: the agreement is voidable at the option of {A}, who may avoid it.',
      variation: 'Under Section 15 it is immaterial who employs coercion, so a threat by {C}, a stranger to the agreement acting without the knowledge of {B}, still means the consent of {A} was caused by coercion.',
      variationConclusion: 'The agreement would still be voidable at the option of {A}, who would not be bound.',
    },
    {
      facts: '{A}, aged 84 and weak after a long illness, depends on {B}, a relative, for daily care. {B} persuaded {A} to sign an agreement selling a farm near {T} to {B} for {X}, about half its market value. {A} now wants to undo the sale.',
      ask: 'Advise {A} with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if {A} had been in good health, lived independently and had taken advice from an independent lawyer before agreeing to sell at that price?',
      provision: [
        'Under Section 16, a contract is induced by undue influence where one party is in a position to dominate the will of the other and uses that position to obtain an unfair advantage; a person whose mental capacity is affected by age or illness is open to such domination.',
        'Under Section 16(3), where the dominant party makes an unconscionable bargain, that party must prove there was no undue influence, and under Section 19A the contract is voidable and may be set aside absolutely or on just terms.',
      ],
      application: [
        '{A} is old, weak from illness and dependent on {B} for daily care, so {B} is in a position to dominate the will of {A}.',
        'A sale to {B} at about half the market value appears unconscionable, so {B} must prove that no undue influence was used.',
      ],
      conclusion: 'Unless {B} proves otherwise, the sale is voidable at the option of {A}, and the court may set it aside, if just on terms such as repaying the price received.',
      variation: 'Without a position to dominate the will of {A}, Section 16 does not apply, and a low price alone does not show that consent was not free; independent advice also points to free consent.',
      variationConclusion: 'The sale would be valid and binding on {A}.',
    },
  ],
});

// ---------------------------------------------------------------- c4: fraud or misrepresentation

export const mcqFraudMisrepTemplate = caseMcqTemplate({
  id: 'L04.mcq-fraud-or-misrepresentation',
  conceptId: 'c4',
  difficulty: 'medium',
  ask: FACTOR_ASK,
  cases: [...withKeys('fr-'), ...withKeys('mr-'), ...withKeys('no-')].map(factorCase),
  hints: ['Did the person know the statement was false, or actively hide something? That is fraud.', 'A false statement believed to be true is misrepresentation; mere silence or an honest opinion is neither.'],
});

export const tfFraudMisrepTemplate = tfTemplate({
  id: 'L04.tf-fraud-misrepresentation',
  conceptId: 'c4',
  difficulty: 'medium',
  hints: ['Fraud needs an intention to deceive; misrepresentation is innocent.', 'Mere silence is not fraud unless there is a duty to speak or the silence is equivalent to speech.'],
  items: [
    {
      statement: 'Mere silence about facts likely to affect the decision of the other party is not fraud, unless there is a duty to speak or the silence is itself equivalent to speech.',
      answer: true,
      reason: 'This is the Explanation to Section 17: silence is fraud only where there is a duty to speak or the silence is, in the circumstances, equivalent to speech.',
      mistake: 'Treated every silence about a defect as fraud.',
      why: 'The Explanation to Section 17 makes mere silence not fraud.',
    },
    {
      statement: 'If {B} buys goods from {A} on credit, never intending to pay, {B} commits fraud.',
      answer: true,
      reason: 'A promise made without any intention of performing it is fraud under Section 17.',
      mistake: 'Thought fraud needs a false statement about an existing fact.',
      why: 'Section 17 expressly includes a promise made without any intention of performing it.',
    },
    {
      statement: 'Misrepresentation differs from fraud because the person making the false statement believes it to be true.',
      answer: true,
      reason: 'Under Section 18 misrepresentation is innocent, made in the belief that it is true, while fraud under Section 17 is made with intent to deceive.',
      mistake: 'Treated fraud and misrepresentation as the same.',
      why: 'The difference is the intention to deceive, which only fraud has.',
    },
    {
      statement: 'A party whose consent was caused by fraud may rescind the contract and may also claim damages.',
      answer: true,
      reason: 'A contract caused by fraud is voidable under Section 19, and the deceived party may also claim damages for the fraud.',
      mistake: 'Gave the deceived party rescission only.',
      why: 'Damages are available for fraud in addition to rescission.',
    },
    {
      statement: 'Every statement of opinion that later proves wrong is a misrepresentation.',
      answer: false,
      reason: 'An honest statement of opinion is not a statement of fact, so it is not a misrepresentation even if it proves wrong.',
      mistake: 'Treated an opinion as a statement of fact.',
      why: 'Misrepresentation under Section 18 needs a false assertion of fact.',
    },
    {
      statement: 'A contract caused by misrepresentation is void from the start.',
      answer: false,
      reason: 'Under Section 19 a contract caused by misrepresentation is voidable at the option of the party misled, not void.',
      mistake: 'Treated misrepresentation as making the contract void.',
      why: 'A defect of consent makes a contract voidable; it stands until the misled party avoids it.',
    },
    {
      statement: '{B} commits fraud only by saying something false in words; hiding a defect in goods sold to {A} is not fraud.',
      answer: false,
      reason: 'Active concealment of a fact by one who knows it is fraud under Section 17, even without any false words.',
      mistake: 'Thought fraud needs a spoken or written lie.',
      why: 'Section 17 includes active concealment of a fact.',
    },
    {
      statement: 'A seller who knows of a defect in the goods and says nothing about it always commits fraud.',
      answer: false,
      reason: 'Mere silence is not fraud unless there is a duty to speak or the silence is equivalent to speech (Explanation to Section 17).',
      mistake: 'Treated mere silence as fraud.',
      why: 'Silence becomes fraud only where there is a duty to speak or it amounts to speech.',
    },
  ],
});

const REMEDY_CASES: McqCase[] = [
  {
    facts: '{B} sells a used car to {A} for {X}, stating that the car has never been in an accident, though {B} knows it was badly damaged in one last year.',
    correct: 'Rescind the contract and claim damages, or affirm it and insist on being put in the position {A} would have been in had the statement been true.',
    wrongs: [
      wrong('Rescind the contract, but claim no damages.', 'Gave only the remedy for an innocent misrepresentation.', 'Because {B} knew the statement was false, {A} may claim damages for fraud as well as rescind.', true),
      wrong('Nothing: the contract is void, so there is nothing to rescind.', 'Treated fraud as making the contract void.', 'Fraud makes the contract voidable at the option of {A}; it stands until {A} avoids it.'),
      wrong('Claim damages only; a contract once performed cannot be rescinded.', 'Denied rescission after the sale.', 'Section 19 lets {A} rescind a contract whose consent was caused by fraud.'),
    ],
    explain: '{B} knowingly made a false statement of fact, which is fraud: under Section 19 {A} may rescind, or affirm and be put in the position as if the statement were true, and may also claim damages for the fraud.',
  },
  {
    facts: '{B} tells {A} that a packing machine turns out 500 packets an hour, honestly relying on an old brochure. It actually turns out 350. {A} buys the machine for {X}.',
    correct: 'Rescind the contract, or affirm it and insist on being put in the position {A} would have been in had the statement been true, but not claim damages for fraud.',
    wrongs: [
      wrong('Rescind the contract and claim damages for fraud.', 'Treated an honest false statement as fraud.', '{B} believed the statement, so there was no fraud and no damages for deceit.', true),
      wrong('Nothing: an honest statement gives no remedy.', 'Thought an honest mistake by the seller gives the buyer nothing.', 'A false statement made innocently is misrepresentation, and the contract is voidable at the option of {A}.'),
      wrong('Treat the contract as void from the start.', 'Treated misrepresentation as making the contract void.', 'Misrepresentation makes the contract voidable, not void.'),
    ],
    explain: '{B} made a false statement believing it true, which is misrepresentation: under Section 19 {A} may rescind, or affirm and be put in the position as if the statement were true; damages for fraud are not available because there was no intention to deceive.',
  },
  {
    facts: '{B}, selling a flat to {A} for {X}, honestly says that its carpet area is 900 square feet. The sale agreement, which {A} read before signing, gives the carpet area as 750 square feet.',
    correct: '{A} cannot avoid the contract, because {A} could have discovered the truth with ordinary diligence.',
    wrongs: [
      wrong('Rescind the contract for misrepresentation.', 'Missed the exception to Section 19.', 'A contract is not voidable for misrepresentation if the party misled had the means of discovering the truth with ordinary diligence; the agreement {A} read gave the true area.', true),
      wrong('Rescind the contract and claim damages for fraud.', 'Treated an honest statement as fraud.', '{B} believed the statement, and in any case {A} could have found the truth by reading the agreement.'),
      wrong('Treat the contract as void for mistake of fact.', 'Called it a shared mistake.', 'The true area was written in the agreement; there was no shared mistake about an essential fact.'),
    ],
    explain: 'Under the Exception to Section 19, a contract caused by misrepresentation is not voidable if the party misled had the means of discovering the truth with ordinary diligence; {A} read an agreement that stated the true area.',
  },
  {
    facts: '{A}, aged 84 and weak after a long illness, depends on {B}, a relative, for daily care. {B} gets {A} to sign an agreement selling a farm to {B} for {X}, about half its value.',
    correct: 'Ask the court to set the agreement aside; the court may do so absolutely or on such terms as it thinks just.',
    wrongs: [
      wrong('Treat the agreement as void from the start, without needing to avoid it.', 'Treated undue influence as making the agreement void.', 'Undue influence makes the agreement voidable at the option of {A} under Section 19A, not void.', true),
      wrong('Nothing: {A} signed the agreement and is bound by it.', 'Took a signature as proof of free consent.', 'A signature obtained by undue influence does not show free consent; the agreement is voidable.'),
      wrong('Only claim damages for fraud from {B}.', 'Treated undue influence as fraud.', '{B} made no false statement; the remedy for undue influence is to have the agreement set aside under Section 19A.'),
    ],
    explain: 'The consent of {A} was caused by undue influence, so under Section 19A the agreement is voidable at the option of {A}, and the court may set it aside absolutely or, if {A} received a benefit, on such terms as it thinks just.',
  },
];

export const mcqRemedyTemplate = caseMcqTemplate({
  id: 'L04.mcq-consent-remedy',
  conceptId: 'c4',
  difficulty: 'complex',
  ask: 'What remedy does {A} have?',
  cases: REMEDY_CASES,
  hints: ['First name the factor that affected the consent, if any.', 'Fraud and misrepresentation both let the party misled rescind, or affirm and be put in the position as if the statement were true; only fraud adds damages, and the means of discovering the truth with ordinary diligence bars avoidance for misrepresentation.'],
  version: 2,
});

export const longFraudMisrepTemplate = longTemplate({
  id: 'L04.long-fraud-misrepresentation',
  version: 2,
  conceptId: 'c4',
  difficulty: 'complex',
  hints: ['Decide first whether the person knew the truth: knowledge with intent to deceive is fraud, honest belief is misrepresentation.', 'Silence is fraud only where there is a duty to speak or it is equivalent to speech.'],
  cases: [
    {
      facts: '{B} sold a used car to {A} for {X}, assuring {A} that it had never been in an accident. {B} knew that the car had been badly damaged in an accident the year before. {A} bought the car relying on that assurance and has now discovered the truth.',
      ask: 'What are the rights of {A}? Answer with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if {B} had honestly but wrongly believed that the car had never been in an accident, without checking its service records?',
      provision: [
        'Under Section 17, fraud includes the suggestion as a fact of what is not true by one who does not believe it to be true, made with intent to deceive the other party or to induce that party to enter into the contract.',
        'Under Section 19, a contract whose consent was caused by fraud is voidable at the option of the party deceived, who may instead insist on performance and on being put in the position as if the statement were true; damages may also be claimed for fraud.',
      ],
      application: [
        '{B} stated that the car had never been in an accident while knowing it had, in order to sell the car to {A}.',
        '{A} bought the car relying on that statement, so the consent of {A} was caused by fraud.',
      ],
      conclusion: 'The contract is voidable at the option of {A}, who may rescind it and claim damages, or affirm it and claim to be put in the position as if the car had never been in an accident.',
      variation: 'An untrue assertion that {B} believed, but that was not warranted by the information of {B}, is misrepresentation under Section 18; it makes the contract voidable under Section 19, but without an intention to deceive there is no fraud.',
      variationConclusion: '{A} could rescind the contract, or affirm it and claim to be put in the position as if the statement were true, but could not claim damages for fraud.',
    },
    {
      facts: '{B} sold a used tractor to {A} for {X}. {B} knew that its gearbox was weak but said nothing about it. {A} asked no question about the gearbox, and {B} is neither a relative nor an adviser of {A}. The gearbox has now failed, and {A} says {B} committed fraud.',
      ask: 'Is {A} right? Answer with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if {A} had asked {B} whether the gearbox was sound, and {B} had replied that it was?',
      provision: [
        'Under the Explanation to Section 17, mere silence as to facts likely to affect the willingness of a person to enter into a contract is not fraud.',
        'Silence is fraud only where the person keeping silence has a duty to speak, or where the silence is, in itself, equivalent to speech.',
      ],
      application: [
        '{B} only kept silent; {B} made no false statement and did nothing to hide the defect.',
        '{B} owed {A} no duty to speak, being neither a relative nor an adviser, and {A} asked nothing that would make the silence equivalent to speech.',
      ],
      conclusion: '{A} is not right: there was no fraud, and the contract is not voidable on that ground.',
      variation: '{B} would then have stated as a fact what {B} knew to be untrue, to induce {A} to buy, which is fraud under Section 17.',
      variationConclusion: '{A} would be right: the contract would be voidable at the option of {A}, who could also claim damages for the fraud.',
    },
    {
      facts: '{B} told {A} that a packing machine turns out 500 packets an hour, honestly relying on an old brochure from the maker. Relying on this, {A} bought the machine for {X}. It turns out only 350 packets an hour, and {A} wants to cancel the purchase and claim damages for fraud.',
      ask: 'Advise {A} with reference to the Indian Contract Act, 1872.',
      vary: 'What would be your answer if {B} had known that the machine turns out only 350 packets an hour?',
      provision: [
        'Under Section 18, misrepresentation includes a positive assertion, in a manner not warranted by the information of the person making it, of that which is not true, though that person believes it to be true.',
        'Under Section 19, a contract caused by misrepresentation is voidable at the option of the party misled; damages for fraud need an intention to deceive.',
      ],
      application: [
        'The output figure was false; {B} relied on an old brochure without checking it, so the assertion was not warranted by the information of {B}, but {B} honestly believed it, so there was no intention to deceive.',
        '{A} bought the machine relying on the figure, so the consent of {A} was caused by misrepresentation.',
      ],
      conclusion: '{A} may rescind the contract as voidable for misrepresentation, but cannot claim damages for fraud.',
      variation: 'A statement of fact that {B} knows to be untrue, made to induce {A} to buy, is fraud under Section 17, and a contract caused by fraud is voidable under Section 19.',
      variationConclusion: '{A} could rescind the contract and also claim damages for fraud.',
    },
  ],
});

// ---------------------------------------------------------------- c5: mistake

export const mcqMistakeTemplate = caseMcqTemplate({
  id: 'L04.mcq-mistake-effect',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: STATUS_ASK,
  cases: withKeys('mi-').map(statusCase),
  hints: ['Were both parties mistaken, or only one?', 'Was the mistake about a fact essential to the agreement, about Indian law, about foreign law, or only about value?'],
});

export const tfMistakeTemplate = tfTemplate({
  id: 'L04.tf-mistake',
  conceptId: 'c5',
  difficulty: 'medium',
  hints: ['Section 20: both parties mistaken about an essential fact makes the agreement void.', 'Section 21: a mistake of Indian law does not make a contract voidable; a mistake of foreign law counts as a mistake of fact.'],
  items: [
    {
      statement: 'Where both parties to an agreement are under a mistake as to a matter of fact essential to the agreement, the agreement is void.',
      answer: true,
      reason: 'This is Section 20: a bilateral mistake as to a matter of fact essential to the agreement makes it void.',
      mistake: 'Thought a mistake never affects a contract.',
      why: 'Section 20 makes an agreement void for a shared mistake about an essential fact.',
    },
    {
      statement: 'A contract is not voidable merely because {A} alone was under a mistake as to a matter of fact.',
      answer: true,
      reason: 'Under Section 22 a contract is not voidable merely because one party was under a mistake as to a matter of fact.',
      mistake: 'Thought a mistake by one party lets that party avoid the contract.',
      why: 'Section 22 protects the other party from a mistake that party did not share.',
    },
    {
      statement: 'A mistake as to a law not in force in India has the same effect as a mistake of fact.',
      answer: true,
      reason: 'Section 21 treats a mistake as to a law not in force in India as a mistake of fact.',
      mistake: 'Treated foreign law like Indian law.',
      why: 'Only a mistake of Indian law leaves the contract standing; foreign law is treated as fact.',
    },
    {
      statement: 'An erroneous opinion of both parties about the value of the thing sold is not a mistake as to a matter of fact.',
      answer: true,
      reason: 'The Explanation to Section 20 says that an erroneous opinion as to the value of the subject matter is not to be deemed a mistake as to a matter of fact.',
      mistake: 'Treated a wrong valuation as a mistake of fact.',
      why: 'A wrong opinion about value does not make the agreement void.',
    },
    {
      statement: 'A contract is voidable at the option of {A} where {A} alone was mistaken about a matter of fact.',
      answer: false,
      reason: 'Under Section 22 a contract is not voidable merely because one party was under a mistake as to a matter of fact.',
      mistake: 'Let a party avoid a contract for a mistake only that party made.',
      why: 'Section 22 says a one-sided mistake of fact does not make the contract voidable.',
    },
    {
      statement: 'A mistake of both parties as to a matter of fact essential to the agreement makes the agreement voidable.',
      answer: false,
      reason: 'Under Section 20 such an agreement is void, not voidable, because there was never a real meeting of minds on an essential fact.',
      mistake: 'Called a bilateral mistake voidable.',
      why: 'A shared mistake about an essential fact makes the agreement void.',
    },
    {
      statement: 'A contract made under a mistake as to a law in force in India is void.',
      answer: false,
      reason: 'Under Section 21 a contract is not voidable because it was caused by a mistake as to any law in force in India.',
      mistake: 'Treated a mistake of Indian law like a mistake of fact.',
      why: 'Everyone is taken to know the law of the land, so the contract stands.',
    },
    {
      statement: 'If {A} and {B} both believe a painting is worth {X} and it is later found to be worth far less, the sale is void for mistake.',
      answer: false,
      reason: 'An erroneous opinion as to the value of the subject matter is not a mistake as to a matter of fact (Explanation to Section 20), so the sale stands.',
      mistake: 'Treated a wrong valuation as a mistake of fact.',
      why: 'The Explanation to Section 20 excludes opinions of value.',
    },
  ],
});

// ---------------------------------------------------------------- c8: void or voidable

export const mcqVoidOrVoidableTemplate = caseMcqTemplate({
  id: 'L04.mcq-void-or-voidable',
  conceptId: 'c8',
  difficulty: 'medium',
  ask: STATUS_ASK,
  cases: SCENARIOS.map(statusCase),
  hints: ['Lack of capacity, a shared mistake of fact, an unlawful object or a wager makes the agreement void.', 'Coercion, undue influence, fraud and misrepresentation make it voidable at the option of the party whose consent was not free.'],
  conventions: [ACT, MINOR_AGE],
});

export const tfVoidOrVoidableTemplate = tfTemplate({
  id: 'L04.tf-void-or-voidable',
  conceptId: 'c8',
  difficulty: 'easy',
  hints: ['A void agreement has no legal effect at all.', 'A voidable contract stands until the party with the option chooses to avoid it.'],
  conventions: [ACT, MINOR_AGE],
  items: [
    {
      statement: 'An agreement made with a minor is void, while a contract caused by coercion is voidable.',
      answer: true,
      reason: 'A minor is not competent to contract (Section 11), so the agreement is void; coercion only takes away free consent, which makes the contract voidable (Section 19).',
      mistake: 'Treated both flaws alike.',
      why: 'Lack of capacity makes an agreement void; lack of free consent makes it voidable.',
    },
    {
      statement: 'A contract that {A} entered into because of fraud by {B} remains valid until {A} chooses to avoid it.',
      answer: true,
      reason: 'A contract caused by fraud is voidable at the option of the party deceived (Section 19), so it binds until that party avoids it.',
      mistake: 'Treated a voidable contract as void.',
      why: 'A voidable contract is enforceable until the party with the option avoids it.',
    },
    {
      statement: 'A contract induced by undue influence is voidable at the option of the party whose consent was so caused.',
      answer: true,
      reason: 'Section 19A makes a contract induced by undue influence voidable at the option of the party whose consent was so caused.',
      mistake: 'Treated undue influence as making the contract void.',
      why: 'Undue influence is a defect of consent, which makes the contract voidable.',
    },
    {
      statement: 'An agreement by way of wager between {A} and {B} is void.',
      answer: true,
      reason: 'Section 30 declares agreements by way of wager void.',
      mistake: 'Thought a freely made bet is binding.',
      why: 'However freely made, a wager is void under Section 30.',
    },
    {
      statement: 'A contract caused by misrepresentation is void from the start.',
      answer: false,
      reason: 'Misrepresentation makes a contract voidable at the option of the party misled (Section 19), not void.',
      mistake: 'Called a voidable contract void.',
      why: 'Misrepresentation affects free consent, which makes the contract voidable.',
    },
    {
      statement: 'An agreement made by a person of unsound mind is voidable at the option of that person.',
      answer: false,
      reason: 'A person of unsound mind is not competent to contract (Sections 11 and 12), so the agreement is void, not voidable.',
      mistake: 'Treated unsoundness of mind as a defect of consent.',
      why: 'Lack of capacity makes the agreement void.',
    },
    {
      statement: 'A contract that {A} signed because {B} threatened {A} can be avoided by {B}.',
      answer: false,
      reason: 'Only the party whose consent was caused by coercion, here {A}, has the option to avoid the contract (Section 19).',
      mistake: 'Gave the option to the wrongdoer.',
      why: 'The choice to avoid belongs to the party whose consent was not free.',
    },
    {
      statement: 'An agreement whose object is unlawful is voidable at the option of either party.',
      answer: false,
      reason: 'Under Section 23 an agreement with an unlawful object is void; neither party can enforce it.',
      mistake: 'Treated an unlawful object as a defect of consent.',
      why: 'An unlawful object makes the agreement void, not voidable.',
    },
  ],
});

// ---------------------------------------------------------------- c8: a case with three agreements

const SET_ID = 'L04.set-consent-case';
const SET_VERSION = 2;
const PARTS = ['(a)', '(b)', '(c)'] as const;
const SET_LEAD = 'Read the three agreements below and answer the questions on each.';
const FACTOR_SCENARIOS = SCENARIOS.filter((s) => s.factor !== null);

const factorItemAsk = (part: string) => `In agreement ${part}, which factor affects the consent of {A}?`;
const statusItemAsk = (part: string) => `What is the status of agreement ${part}?`;

export const setConsentCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c8', 'set', 'complex', 6, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const picked: Scenario[] = [];
    for (const s of rng.shuffle(FACTOR_SCENARIOS)) {
      if (picked.length < 3 && !picked.some((p) => p.factor === s.factor)) picked.push(s);
    }
    if (picked.length < 3) return null;
    // Six people for the three pairs, and a seventh for the outsider who threatens in a coercion case.
    const people = pickPeople(rng, 7);
    const vars: Vars[] = picked.map((_, i) => ({ ...pickVars(rng), A: people[2 * i] ?? '', B: people[2 * i + 1] ?? '', C: people[6] ?? '' }));
    const items: SetQuestion['items'] = [];
    for (let i = 0; i < 3; i++) {
      const s = picked[i] as Scenario;
      const v = vars[i] as Vars;
      const part = PARTS[i] ?? '';
      const fc = factorCase(s);
      const sc = statusCase(s);
      const make = (n: number, ask: string, c: McqCase): McqQuestion | null => {
        const body = mcqBody(rng, {
          prompt: { text: fill(ask, v) },
          conventions: [],
          hints: [],
          working: [],
          explanation: fill(c.explain, v),
          correct: fill(c.correct, v),
          errors: c.wrongs.map((w) => err(fill(w.text, v), fill(w.mistake, v), fill(w.why, v), w.key)),
        });
        if (body === null) return null;
        return { id: `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`, templateId: SET_ID, topicId: 'L04', conceptId: 'c8', kind: 'mcq', difficulty: 'complex', marks: 1, ...body };
      };
      const f = make(2 * i + 1, factorItemAsk(part), fc);
      const st = make(2 * i + 2, statusItemAsk(part), sc);
      if (f === null || st === null) return null;
      items.push(f, st);
    }
    const facts = picked.map((s, i) => `${PARTS[i]} ${fill(s.facts, vars[i] as Vars)}`).join('\n\n');
    return {
      prompt: { text: `${SET_LEAD}\n\n${facts}` },
      conventions: [ACT],
      hints: ['For each agreement, name the factor from its definition first.', 'Coercion, undue influence, fraud and misrepresentation make a contract voidable; a shared mistake of an essential fact makes it void; free consent leaves it valid.'],
      working: picked.map((s, i) => ({ title: `Agreement ${PARTS[i]}`, text: fill(s.ground, vars[i] as Vars) })),
      explanation: 'Each agreement turns on whether consent was free and, if not, which factor caused it: the factor decides whether the agreement is valid, voidable or void.',
      items,
    };
  },
  verify(q) {
    if (!q.prompt.text.startsWith(`${SET_LEAD}\n\n`)) return false;
    const blocks = q.prompt.text.slice(SET_LEAD.length + 2).split('\n\n');
    if (blocks.length !== 3 || q.items.length !== 6) return false;
    for (let i = 0; i < 3; i++) {
      const part = PARTS[i] ?? '';
      const block = blocks[i] ?? '';
      if (!block.startsWith(`${part} `)) return false;
      const hit = findOne(FACTOR_SCENARIOS, (s) => s.facts, block.slice(part.length + 1));
      if (hit === null || hit.item.factor === null) return false;
      const f = q.items[2 * i];
      const st = q.items[2 * i + 1];
      if (f?.kind !== 'mcq' || st?.kind !== 'mcq') return false;
      if (f.prompt.text !== fill(factorItemAsk(part), hit.vars) || st.prompt.text !== statusItemAsk(part)) return false;
      if (!mcqOk(f, FACTOR_LABEL[hit.item.factor]) || !mcqOk(st, fill(statusText(hit.item.status), hit.vars))) return false;
    }
    return q.items.reduce((a, x) => a + x.marks, 0) === q.marks;
  },
};

export const consentTemplates: Template[] = [
  mcqCoercionUndueTemplate,
  mcqPresumedTemplate,
  tfCoercionUndueTemplate,
  longCoercionUndueTemplate,
  mcqFraudMisrepTemplate,
  tfFraudMisrepTemplate,
  mcqRemedyTemplate,
  longFraudMisrepTemplate,
  mcqMistakeTemplate,
  tfMistakeTemplate,
  mcqVoidOrVoidableTemplate,
  tfVoidOrVoidableTemplate,
  setConsentCaseTemplate,
] as Template[];
