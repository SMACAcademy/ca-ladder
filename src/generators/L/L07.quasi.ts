/**
 * L07 quasi-contracts (Sections 68 to 72, with Sections 168 and 169 for the finder's rights): their
 * nature and the five heads (c4), payment by an interested person and non-gratuitous acts (c5), the
 * finder of goods (c6) and money paid by mistake or under coercion (c7).
 */
import type { CommonError, McqQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { ACT, WHOLE, bankMcq, bankTf, caseTemplate, err, eventSet, fill, mcqBody, mcqOk, meta, pickVars, readBack, rupees, rupeesIn, type Body, type LawCase, type McqScenario, type SetEvent, type TfEntry } from './L07.shared';

// ---------------------------------------------------------------- c4: true/false on the nature

export const NATURE: TfEntry[] = [
  { id: 'imposed', text: 'A quasi-contract has no offer or acceptance; the obligation is imposed by law.', answer: true, reason: 'Sections 68 to 72 create obligations resembling those of a contract without any agreement between the parties.', mistake: 'Looked for an agreement.', why: 'A quasi-contract arises without one.' },
  { id: 'unjust', text: 'Quasi-contracts rest on the idea that no one should be unjustly enriched at the expense of another.', answer: true, reason: 'The obligations in Sections 68 to 72 make a person give back or pay for a benefit it would be unjust to keep for nothing.', mistake: 'Looked for a promise as the basis.', why: 'Fairness, not consent, is the basis.' },
  { id: 'property', text: 'A supplier of necessaries to a person of unsound mind is reimbursed from that person’s property.', answer: true, reason: 'Section 68 entitles the supplier to reimbursement from the property of the person incapable of contracting.', mistake: 'Thought nothing can be claimed.', why: 'Section 68 gives a claim against the property.' },
  { id: 'dependant', text: 'Section 68 also covers necessaries supplied to someone whom the incapable person is legally bound to support.', answer: true, reason: 'Section 68 extends to necessaries supplied to anyone whom the incapable person is legally bound to support.', mistake: 'Limited the section to the incapable person alone.', why: 'The section expressly reaches dependants.' },
  { id: 'money', text: 'A right under a quasi-contract is a right to money, and generally, though not always, to a fixed sum.', answer: true, reason: 'This is one of the salient features of a quasi-contract, along with being imposed by law and available against particular persons.', mistake: 'Did not know what kind of right arises.', why: 'The right is to money.' },
  { id: 'against-whom', text: 'A right under a quasi-contract is available against particular persons, not against the whole world.', answer: true, reason: 'Like a contractual right, it lies only against the person bound, such as the one who received the money.', mistake: 'Treated the right as good against everyone.', why: 'It binds only particular persons.' },
  { id: 'loan', text: 'Money lent to a minor to pay for necessaries can be recovered from the minor’s property under Section 68.', answer: true, reason: 'A loan taken for necessaries suited to the minor’s condition in life is treated as a supply of necessaries, so the lender is reimbursed from the minor’s property.', mistake: 'Limited the section to goods.', why: 'What matters is that the money met a necessary.' },
  { id: 'prove', text: 'A claimant under Section 68 must prove that the goods suited the actual requirements of the person supplied at the time of sale and delivery.', answer: true, reason: 'The supplier must show both the supply and that the goods were suited to the person’s actual requirements at that time.', mistake: 'Thought the supply alone is enough.', why: 'Goods the person already had enough of are not necessaries.' },
  { id: 'consent', text: 'A quasi-contract needs the free consent of the parties.', answer: false, reason: 'The essentials of a valid contract are absent in a quasi-contract; the obligation is imposed by law, not created by consent.', mistake: 'Applied the essentials of a contract.', why: 'Duty, not promise, is the basis.' },
  { id: 'conduct', text: 'A quasi-contract is an agreement shown by the conduct of the parties.', answer: false, reason: 'An agreement shown by conduct is an implied contract; a quasi-contract has no agreement at all.', mistake: 'Mixed up a quasi-contract with an implied contract.', why: 'An implied contract has consent; a quasi-contract does not.' },
  { id: 'personal', text: 'A minor who is supplied with necessaries is personally liable to pay for them.', answer: false, reason: 'Under Section 68 only the minor’s property is liable; the minor incurs no personal liability.', mistake: 'Made the minor personally liable.', why: 'Section 68 looks to the property alone.' },
  { id: 'agreed-price', text: 'A supplier of necessaries to a minor can always recover the price the minor agreed to pay.', answer: false, reason: 'The agreement with a minor is void, so under Section 68 the supplier gets only a reasonable price for necessaries.', mistake: 'Enforced the agreed price.', why: 'The claim rests on Section 68, not on the void agreement.' },
  { id: 'luxury', text: 'Section 68 lets a supplier recover for any goods supplied to a minor.', answer: false, reason: 'Section 68 covers only necessaries suited to the condition in life of the person supplied.', mistake: 'Ignored the word necessaries.', why: 'Luxuries are outside the section.' },
];

export const tfNatureTemplate = bankTf({
  id: 'L07.tf-quasi-nature',
  conceptId: 'c4',
  difficulty: 'easy',
  entries: NATURE,
  key: { imposed: true, unjust: true, property: true, dependant: true, money: true, 'against-whom': true, loan: true, prove: true, consent: false, conduct: false, personal: false, 'agreed-price': false, luxury: false },
  hints: ['Is there any agreement between the parties?', 'Whose property answers for necessaries?'],
  version: 2,
});

// ---------------------------------------------------------------- c4: which head?

export const S68 = 'Section 68: necessaries supplied to a person incapable of contracting';
export const S69 = 'Section 69: payment by a person interested in the payment';
export const S70 = 'Section 70: benefit of a non-gratuitous act';
export const S71 = 'Section 71: finder of goods';
export const S72 = 'Section 72: money paid or thing delivered by mistake or under coercion';

const WHY: Record<string, string> = {
  [S68]: 'Section 68 needs necessaries and a person who cannot contract.',
  [S69]: 'Section 69 needs money someone else is bound by law to pay.',
  [S70]: 'Section 70 needs a lawful act or delivery, not meant as a gift, whose benefit is enjoyed.',
  [S71]: 'Section 71 needs a person who has found and taken custody of another’s goods.',
  [S72]: 'Section 72 needs a payment or delivery made by mistake or under coercion.',
};

const head = (text: string, mistake: string, key?: true) => err(text, mistake, WHY[text] ?? '', key);

export const CLASSIFY: McqScenario[] = [
  {
    id: 'necessaries',
    text: '{a} supplied winter clothing and a term’s food to {b}, a 16-year-old student living away from home, and asks to be paid from the money {b} has inherited.',
    answer: S68,
    wrong: [head(S70, 'Saw only a benefit enjoyed.', true), head(S72, 'Treated the supply as a mistake.'), head(S69, 'Treated the supply as a payment of another’s debt.')],
    rule: 'Necessaries were supplied to a minor, who cannot contract, so the claim lies against the minor’s property under Section 68.',
  },
  {
    id: 'interested',
    text: '{a} rents a shop from {b}. {b} has not paid municipal property tax, and the municipality has advertised the building for sale. To save the tenancy, {a} pays the {x} due and claims it from {b}.',
    answer: S69,
    wrong: [head(S70, 'Treated the payment as an act done for another.', true), head(S72, 'Treated the payment as made under coercion.'), head(S68, 'Saw a need being met.')],
    rule: 'The tenant had an interest in the payment of money the owner was bound by law to pay, so Section 69 gives reimbursement.',
  },
  {
    id: 'benefit',
    text: '{co} Traders left twenty bags of cement at {a}’s house by mistake instead of at the neighbour’s. {a} used them to build a boundary wall.',
    answer: S70,
    wrong: [head(S71, 'Treated the bags as found goods.', true), head(S69, 'Treated the delivery as a payment.'), head(S68, 'Saw a need being met.')],
    rule: 'The goods were lawfully delivered, not as a gift, and {a} enjoyed the benefit by using them, so Section 70 makes {a} pay for them or restore them.',
  },
  {
    id: 'finder',
    text: '{a} picked up a laptop left on a train seat and took it home to look for the owner. The owner, {b}, now wants to know what duties {a} owes.',
    answer: S71,
    wrong: [head(S70, 'Treated finding as an act done for the owner.', true), head(S72, 'Treated the loss as a mistake.'), head(S68, 'Saw a need being met.')],
    rule: 'A person who finds goods and takes them into custody has the responsibility of a bailee under Section 71.',
  },
  {
    id: 'twice',
    text: '{a} paid {b} a bill of {x} by cheque. A month later, forgetting this, {a} paid the same bill of {x} again in cash.',
    answer: S72,
    wrong: [head(S70, 'Treated the second payment as a benefit conferred.', true), head(S69, 'Treated the payment as made for someone else.'), head(S68, 'Saw a need being met.')],
    rule: 'The second payment was made by mistake, so Section 72 requires {b} to repay it.',
  },
  {
    id: 'coercion',
    text: 'A carrier refused to hand over {a}’s goods unless {a} paid a charge that was {x} more than the lawful rate. {a} paid in order to get the goods.',
    answer: S72,
    wrong: [head(S69, 'Treated the charge as another’s debt.', true), head(S70, 'Treated the carrier’s work as the point.'), head(S71, 'Treated the goods as found.')],
    rule: 'The excess was paid under coercion, so Section 72 requires the carrier to repay it.',
  },
];

export const mcqClassifyTemplate = bankMcq({
  id: 'L07.mcq-classify-quasi',
  conceptId: 'c4',
  difficulty: 'medium',
  ask: 'Which provision on quasi-contracts governs this situation?',
  scenarios: CLASSIFY,
  key: { necessaries: S68, interested: S69, benefit: S70, finder: S71, twice: S72, coercion: S72 },
  hints: ['What did the claimant actually do: supply, pay, act, find, or pay by error?', 'Match that to the five heads in Sections 68 to 72.'],
});

// ---------------------------------------------------------------- c5: true/false

export const BENEFIT: TfEntry[] = [
  { id: 's69-basic', text: 'A person interested in the payment of money that another is bound by law to pay, and who pays it, is entitled to be reimbursed by the other.', answer: true, reason: 'Section 69 gives exactly this right of reimbursement.', mistake: 'Treated the payer as a volunteer.', why: 'The payer’s interest in the payment is what gives the right.' },
  { id: 's69-own-duty', text: 'A person claiming under Section 69 need not personally owe the money that was paid.', answer: true, reason: 'Section 69 needs an interest in the payment; the legal duty to pay lies on the other person.', mistake: 'Thought the payer must also be liable.', why: 'The section speaks of money another is bound by law to pay.' },
  { id: 's70-three', text: 'Section 70 requires a lawful act, no intention to act gratuitously, and enjoyment of the benefit by the other person.', answer: true, reason: 'All three conditions appear in Section 70, and all must be met.', mistake: 'Dropped one of the conditions.', why: 'Each is needed before compensation is due.' },
  { id: 's70-gift', text: 'A person who saves a neighbour’s property meaning to do so as a free kindness cannot claim compensation.', answer: true, reason: 'Section 70 applies only where the person did not intend to act gratuitously.', mistake: 'Thought any benefit must be paid for.', why: 'An act meant to be free gives no claim.' },
  { id: 's70-choice', text: 'Under Section 70 a person who enjoys the benefit must either pay compensation or restore the thing done or delivered.', answer: true, reason: 'Section 70 binds that person to make compensation in respect of, or to restore, the thing so done or delivered.', mistake: 'Allowed no way to restore.', why: 'The section gives both.' },
  { id: 's69-promise', text: 'A tenant who pays the owner’s tax arrears to save the tenancy can be reimbursed only if the owner promised to repay.', answer: false, reason: 'Section 69 imposes the duty to reimburse by law, so no promise is needed.', mistake: 'Looked for a promise.', why: 'A quasi-contract needs no agreement.' },
  { id: 's69-moral', text: 'Section 69 covers a payment of money that the other person is only morally bound to pay.', answer: false, reason: 'Section 69 applies only where the other person is bound by law to pay.', mistake: 'Stretched the section to moral duties.', why: 'The words are “bound by law”.' },
  { id: 's70-request', text: 'Section 70 applies only if the person benefited asked for the act to be done.', answer: false, reason: 'Section 70 needs a lawful, non-gratuitous act and enjoyment of its benefit, not a request.', mistake: 'Added a request.', why: 'With a request there would usually be a contract.' },
  { id: 's70-unlawful', text: 'A person who does something unlawful for another can claim compensation under Section 70.', answer: false, reason: 'Section 70 protects only a person who lawfully does the act.', mistake: 'Ignored the word lawfully.', why: 'An unlawful act gives no claim.' },
];

export const tfBenefitTemplate = bankTf({
  id: 'L07.tf-benefit',
  conceptId: 'c5',
  difficulty: 'medium',
  entries: BENEFIT,
  key: { 's69-basic': true, 's69-own-duty': true, 's70-three': true, 's70-gift': true, 's70-choice': true, 's69-promise': false, 's69-moral': false, 's70-request': false, 's70-unlawful': false },
  hints: ['Section 69: who was bound by law to pay, and who had an interest?', 'Section 70: lawful, not a gift, and benefit enjoyed?'],
});

// ---------------------------------------------------------------- c5: can the claim succeed?

const YES_69 = 'Yes: Section 69 gives reimbursement of the amount paid';
const YES_70 = 'Yes: Section 70 requires compensation for the benefit enjoyed';
const NO_GIFT = 'No: the act was meant to be gratuitous';
const NO_LAW = 'No: the other person was not bound by law to pay';
const NO_ENJOY = 'No: the benefit was not enjoyed, so the goods need only be given back';
const NO_UNLAWFUL = 'No: the act was not lawfully done';
const NO_PROMISE = 'No: there was no promise to pay';

export const BENEFIT_CASES: McqScenario[] = [
  {
    id: 'tenant-tax',
    text: '{a} holds a shop on lease from {b}. {b} fell behind on property tax of {x}, and the municipality advertised the building for sale, which would have ended the lease. {a} paid the {x} to stop the sale and asks {b} to repay it. {b} never promised to do so.',
    answer: YES_69,
    wrong: [err(NO_PROMISE, 'Looked for a promise.', 'Section 69 imposes the duty without one.', true), err(NO_GIFT, 'Treated the tenant as a volunteer.', 'The tenant paid to protect its own interest.'), err(NO_LAW, 'Missed the owner’s legal duty.', 'The owner was bound by law to pay the tax.')],
    rule: '{a} had an interest in the payment of tax that {b} was bound by law to pay, and paid for that reason, so Section 69 applies though no promise was made.',
  },
  {
    id: 'seized',
    text: '{a} stored a generator in a godown rented by {b}. {b}’s landlord lawfully seized the generator against rent of {x} that {b} owed. To get the generator back, {a} paid the {x} to the landlord and claims it from {b}.',
    answer: YES_69,
    wrong: [err(NO_PROMISE, 'Looked for a promise.', 'Section 69 imposes the duty without one.', true), err(NO_GIFT, 'Treated the payer as a volunteer.', 'The payer acted to get back its own goods.'), err(NO_LAW, 'Missed the tenant’s legal duty.', 'The rent was money the tenant was bound by law to pay.')],
    rule: '{b} was bound by law to pay the rent, and {a}, whose generator had been seized, had an interest in its payment and paid for that reason, so Section 69 applies.',
  },
  {
    id: 'moral',
    text: '{b} had told {c} that {b} would like to give {x} to {c}’s school some day, but made no binding promise. {a}, who rents a shop from {b}, pays the {x} to the school to please {b} and now asks {b} to repay it.',
    answer: NO_LAW,
    wrong: [err(YES_69, 'Stretched Section 69 to a moral wish.', '{b} was under no legal duty to pay.', true), err(YES_70, 'Saw a benefit to the school as a benefit to {b}.', 'The payment was not the discharge of any obligation of {b}.'), err(NO_PROMISE, 'Gave the wrong reason.', 'A promise is not what is missing; the legal duty is.')],
    rule: 'Section 69 needs money the other person is bound by law to pay, and {b} owed the school nothing in law.',
  },
  {
    id: 'used',
    text: '{co} Paints sent forty tins of paint to {a}’s office by mistake. {a} knew they had not been ordered, but had the office painted with them. {co} Paints asks for {x}, the reasonable price.',
    answer: YES_70,
    wrong: [err(NO_PROMISE, 'Looked for a contract.', 'Section 70 needs no contract or promise.', true), err(NO_GIFT, 'Treated the delivery as a gift.', 'A seller’s delivery by mistake is not meant as a gift.'), err(NO_ENJOY, 'Ignored that the paint was used.', 'Using the paint is enjoying the benefit.')],
    rule: 'The delivery was lawful, it was not meant as a gift, and {a} enjoyed the benefit by using the paint, so Section 70 requires compensation.',
  },
  {
    id: 'unused',
    text: '{co} Paints sent forty tins of paint to {a}’s office by mistake. {a} left them unopened in the store, told {co} Paints at once and asked it to collect them. {co} Paints demands {x} as the price.',
    answer: NO_ENJOY,
    wrong: [err(YES_70, 'Dropped the condition of enjoyment.', 'Section 70 applies only when the benefit is enjoyed.', true), err(NO_GIFT, 'Treated the delivery as a gift.', 'A seller’s delivery by mistake is not meant as a gift.'), err(NO_UNLAWFUL, 'Treated a mistake as unlawful.', 'A mistaken delivery is not unlawful.')],
    rule: '{a} did not enjoy the benefit of the paint, so no compensation is due under Section 70; the tins must simply be made available for return.',
  },
  {
    id: 'kindness',
    text: '{a} saw smoke from {b}’s godown and helped put out the fire, saying that neighbours do not charge one another for such things. A year later, after a quarrel, {a} claims {x} for the help.',
    answer: NO_GIFT,
    wrong: [err(YES_70, 'Saw only the benefit.', 'Section 70 also needs no intention to act gratuitously.', true), err(NO_PROMISE, 'Gave the wrong reason.', 'A promise is not needed under Section 70.'), err(NO_ENJOY, 'Denied the benefit.', '{b} plainly enjoyed the benefit of the saved godown.')],
    rule: 'The words of {a} show an intention to act gratuitously, so Section 70 gives no claim.',
  },
  {
    id: 'unlawful',
    text: '{a} built an extra floor on {b}’s house after the municipality had issued an order forbidding the work. {b} has moved in, and {a} claims {x} for the work.',
    answer: NO_UNLAWFUL,
    wrong: [err(YES_70, 'Dropped the condition of lawfulness.', 'Section 70 protects only a person who lawfully does the act.', true), err(NO_GIFT, 'Treated the work as a gift.', 'Nothing suggests the work was meant to be free.'), err(NO_ENJOY, 'Denied the benefit.', '{b} has moved in and enjoys the floor.')],
    rule: 'Section 70 applies only where the act is lawfully done, and this work was done against a prohibitory order.',
  },
];

export const mcqBenefitTemplate = bankMcq({
  id: 'L07.mcq-benefit-claim',
  conceptId: 'c5',
  difficulty: 'complex',
  ask: 'Will the claim succeed?',
  scenarios: BENEFIT_CASES,
  key: { 'tenant-tax': YES_69, seized: YES_69, moral: NO_LAW, used: YES_70, unused: NO_ENJOY, kindness: NO_GIFT, unlawful: NO_UNLAWFUL },
  hints: ['Is the claim about a payment (Section 69) or an act or delivery (Section 70)?', 'Test every condition of the section; one missing condition defeats the claim.'],
  version: 2,
});

// ---------------------------------------------------------------- c6: true/false

export const FINDER: TfEntry[] = [
  { id: 'bailee', text: 'A person who finds goods belonging to another and takes them into custody has the same responsibility as a bailee.', answer: true, reason: 'Section 71 subjects the finder to the same responsibility as a bailee.', mistake: 'Thought a finder owes nothing.', why: 'Taking custody brings the duty.' },
  { id: 'no-suit', text: 'A finder cannot sue the owner for trouble and expense voluntarily incurred in keeping the goods and tracing the owner.', answer: true, reason: 'Section 168 says the finder has no right to sue the owner for such compensation.', mistake: 'Gave the finder a suit for expenses.', why: 'The trouble was taken voluntarily.' },
  { id: 'retain', text: 'A finder may keep the goods against the owner until compensated for expenses voluntarily incurred.', answer: true, reason: 'Section 168 lets the finder retain the goods against the owner until the compensation is received.', mistake: 'Thought no suit means no remedy.', why: 'Keeping the goods is a separate right from suing.' },
  { id: 'reward', text: 'A finder may sue for a specific reward the owner has offered for the return of lost goods.', answer: true, reason: 'Section 168 allows a suit for the reward and retention of the goods until it is received.', mistake: 'Applied the rule for expenses to a reward.', why: 'A reward is a promised sum, not a voluntary expense.' },
  { id: 'better-right', text: 'A finder may keep found goods against everyone except the true owner.', answer: true, reason: 'A finder has a better right to the goods than anyone but the true owner, so a person who is merely holding them for the finder must give them back.', mistake: 'Thought a finder has no right because the finder is not the owner.', why: 'Only the true owner has a better right.' },
  { id: 'appropriate', text: 'A finder may use found goods as the finder’s own while the owner is untraced.', answer: false, reason: 'A finder has no right to appropriate the goods; the finder must take care of them and restore them once the owner is found.', mistake: 'Treated finding as giving a right to use.', why: 'The finder holds as a bailee would.' },
  { id: 'owner', text: 'A finder who keeps goods long enough becomes their owner.', answer: false, reason: 'A finder holds with the responsibility of a bailee under Section 71, and keeping the goods gives no ownership against the true owner.', mistake: 'Thought finding gives title.', why: 'The owner’s title is not lost by losing the goods.' },
  { id: 'sell-any', text: 'A finder may sell lost goods as soon as they are found.', answer: false, reason: 'Section 169 allows a sale only if the owner cannot be found or refuses to pay lawful charges, and the thing is in danger of perishing or the charges amount to two-thirds of its value.', mistake: 'Ignored the conditions for sale.', why: 'Sale is an exception with stated conditions.' },
  { id: 'no-care', text: 'A finder owes no duty of care, because no one asked the finder to take the goods.', answer: false, reason: 'Section 71 gives the finder a bailee’s responsibility once the goods are taken into custody.', mistake: 'Treated the finder as a stranger to the goods.', why: 'The duty arises from taking custody.' },
  { id: 'sue-expense', text: 'A finder can recover the cost of tracing the owner by a suit, even if no reward was offered.', answer: false, reason: 'Section 168 gives the finder no right to sue for such expense, only a right to retain the goods until compensated.', mistake: 'Gave the finder a suit for expenses.', why: 'The right is to retain, not to sue.' },
];

export const tfFinderTemplate = bankTf({
  id: 'L07.tf-finder',
  conceptId: 'c6',
  difficulty: 'easy',
  entries: FINDER,
  key: { bailee: true, 'no-suit': true, retain: true, reward: true, 'better-right': true, appropriate: false, owner: false, 'sell-any': false, 'no-care': false, 'sue-expense': false },
  hints: ['Section 71 sets the finder’s responsibility.', 'Sections 168 and 169 set the finder’s rights.'],
  version: 2,
});

// ---------------------------------------------------------------- c6: finder's rights

const SUE_KEEP = 'The finder may sue for the sum and keep the goods until it is paid';
const KEEP_ONLY = 'The finder cannot sue for the sum, but may keep the goods until it is paid';
const SUE_ONLY = 'The finder may sue for the sum, but must give up the goods at once';
const NEITHER = 'The finder must give up the goods at once and can claim nothing';
const SELL = 'The finder may sell the goods';
const NO_SELL = 'The finder may not sell the goods';
const SELL_ANY = 'The finder may sell the goods, because any finder may sell';
const OWN = 'The finder may keep the goods as owner';
const LIABLE = 'The finder is liable, having failed in a bailee’s care';
const NOT_LIABLE = 'The finder is not liable, having taken the goods only as a favour';
const LIABLE_ALWAYS = 'The finder is liable for any loss, however careful';
const NOT_LIABLE_OWNER = 'The finder is not liable, because the owner lost the goods first';
const BETTER = 'The finder can recover the goods, having a better right than anyone except the true owner';
const HOLDER = 'The person holding the goods may keep them, because the finder is not the owner';

/** Value in thirds so that two-thirds is exact, with an amount for charges below it. */
export function finderVars(rng: Rng): Record<string, string> {
  const third = rng.step(4000, 30000, 1000);
  return { ...pickVars(rng), v: rupees(3 * third), t: rupees(2 * third), h: rupees(third) };
}

export const FINDER_CASES: McqScenario[] = [
  {
    id: 'reward',
    text: '{b} lost a camera and advertised a reward of {y} for its return. {a} found the camera, saw the advertisement and brought it to {b}, but {b} now refuses to pay.',
    answer: SUE_KEEP,
    wrong: [err(KEEP_ONLY, 'Applied the rule for expenses to a reward.', 'A specific reward can be sued for.', true), err(SUE_ONLY, 'Missed the right to retain.', 'Section 168 lets the finder keep the goods until the reward is received.'), err(NEITHER, 'Treated the finder as having no rights.', 'A specific reward gives the finder both rights.')],
    rule: 'Under Section 168 a finder may sue for a specific reward offered by the owner and retain the goods until it is received.',
  },
  {
    id: 'expenses',
    text: '{a} found {b}’s suitcase at a railway station and spent {y} on notices and storage to trace {b}. {b} offered no reward and refuses to pay the {y}.',
    answer: KEEP_ONLY,
    wrong: [err(SUE_KEEP, 'Gave the finder a suit for voluntary expenses.', 'Section 168 denies the suit where no reward was offered.', true), err(NEITHER, 'Missed the right to retain.', 'The finder may hold the goods until compensated.'), err(SUE_ONLY, 'Reversed the two rights.', 'The finder may retain, but may not sue.')],
    rule: 'Under Section 168 a finder cannot sue for trouble and expense voluntarily incurred, but may retain the goods against the owner until compensated.',
  },
  {
    id: 'perishing',
    text: '{a} found a crate of ripe mangoes fallen from a truck. After making reasonable inquiries {a} could not find the owner, and the fruit would be rotten in two days. Mangoes are commonly bought and sold.',
    answer: SELL,
    wrong: [err(NO_SELL, 'Thought a finder can never sell.', 'Section 169 allows a sale of a thing in danger of perishing.', true), err(OWN, 'Thought finding gives ownership.', 'The finder holds as a bailee would.'), err(SELL_ANY, 'Stated the right to sell too widely.', 'A sale is allowed only on the conditions of Section 169.')],
    rule: 'Under Section 169 a thing commonly on sale may be sold if the owner cannot with reasonable diligence be found and it is in danger of perishing.',
  },
  {
    id: 'two-thirds',
    text: '{a} found a mountain bicycle worth {v}. Bicycles are commonly bought and sold. The owner, {b}, was traced but refuses on demand to pay {a}’s lawful charges for the bicycle of {t}.',
    answer: SELL,
    wrong: [err(NO_SELL, 'Missed the two-thirds test.', 'The charges are exactly two-thirds of the value.', true), err(OWN, 'Thought unpaid charges give ownership.', 'The finder may sell, but does not become owner.'), err(SELL_ANY, 'Stated the right to sell too widely.', 'A sale is allowed only on the conditions of Section 169.')],
    rule: 'Under Section 169 the finder may sell when the owner refuses on demand to pay lawful charges and those charges amount to two-thirds of the value; {t} is two-thirds of {v}.',
  },
  {
    id: 'below',
    text: '{a} found a mountain bicycle worth {v}. Bicycles are commonly bought and sold, and the bicycle is not in danger of losing its value. The owner, {b}, was traced but refuses on demand to pay {a}’s lawful charges for the bicycle of {h}.',
    answer: NO_SELL,
    wrong: [err(SELL, 'Thought any refusal to pay allows a sale.', 'The charges are only one-third of the value, below two-thirds.', true), err(OWN, 'Thought unpaid charges give ownership.', 'The finder holds with a bailee’s responsibility.'), err(SELL_ANY, 'Thought every finder may sell.', 'A sale is allowed only on the conditions of Section 169.')],
    rule: 'Under Section 169 the charges must amount to two-thirds of the value, and {h} is only one-third of {v}, so the finder may keep the bicycle until paid but may not sell it.',
  },
  {
    id: 'careless',
    text: '{a} found {b}’s gold watch and left it on an open windowsill facing the street for a week while looking for the owner. It was stolen from there.',
    answer: LIABLE,
    wrong: [err(NOT_LIABLE, 'Thought a finder owes no care.', 'Section 71 gives the finder a bailee’s responsibility.', true), err(LIABLE_ALWAYS, 'Made the finder an insurer.', 'A bailee answers for want of reasonable care, not for every loss.'), err(NOT_LIABLE_OWNER, 'Blamed the owner for losing the watch.', 'The later loss came from the finder’s own want of care.')],
    rule: 'Under Section 71 the finder has a bailee’s responsibility and must take the care a person of ordinary prudence would take of such goods, which leaving the watch in the open was not.',
  },
  {
    id: 'held',
    text: '{a} found a gold chain in a taxi and left it with {b}, the supervisor at the taxi stand, to hold until the owner came. No owner came in three months. {a} offered to pay {b} {y} for keeping it and asked for the chain back, but {b} refuses, saying it does not belong to {a}.',
    answer: BETTER,
    wrong: [err(HOLDER, 'Thought only the owner can ask for the goods.', 'A finder has a better right than everyone except the true owner.', true), err(OWN, 'Thought three months give ownership.', 'The true owner can still claim the chain.'), err(SELL_ANY, 'Stated the right to sell too widely.', 'A sale is allowed only on the conditions of Section 169.')],
    rule: 'A finder is entitled to keep found goods against everyone except the true owner, so {b}, who only held the chain for {a}, must return it.',
  },
];

export const mcqFinderTemplate = bankMcq({
  id: 'L07.mcq-finder-rights',
  conceptId: 'c6',
  difficulty: 'medium',
  ask: 'What is the legal position?',
  scenarios: FINDER_CASES,
  key: { reward: SUE_KEEP, expenses: KEEP_ONLY, perishing: SELL, 'two-thirds': SELL, below: NO_SELL, careless: LIABLE, held: BETTER },
  hints: ['Section 71 sets the responsibility; Section 168 the right to keep or sue; Section 169 the right to sell.', 'Where a sale is in question, test the owner, then the thing, then the charges.'],
  vars: finderVars,
  version: 2,
});

export const FINDER_LONG: LawCase[] = [
  {
    text: '{a} found {b}’s gold bracelet at a bus stand and spent {y} on newspaper notices to find the owner. {b} came forward and demanded the bracelet, refusing to pay anything. {a} refuses to hand it over and threatens to sue {b} for the {y}. {b} had offered no reward.',
    ask: 'Advise {a}. What would be your answer if {b} had advertised a reward of {y} for the return of the bracelet?',
    provision: 'Under Section 71, a finder who takes goods into custody has the responsibility of a bailee. Under Section 168, the finder has no right to sue the owner for trouble and expense voluntarily incurred, but may retain the goods until compensated; where the owner has offered a specific reward, the finder may sue for it and retain the goods until it is received.',
    applied: 'The {y} was spent voluntarily to find the owner, and no reward was offered, so {a} has no right of suit but holds the bracelet with a right to retain it.',
    conclusion: '{a} cannot sue {b} for the {y}, but may keep the bracelet until {b} pays it.',
    variation: 'A reward of {y} is a specific reward offered by the owner, which Section 168 treats differently from voluntary expense.',
    variationConclusion: '{a} could sue {b} for the reward and keep the bracelet until it is received.',
    hints: ['Section 168 separates voluntary expense from a specific reward.', 'A right to retain is not a right to sue.'],
  },
  {
    text: '{a} found an unlabelled crate of ripe mangoes fallen on the highway. {a} made reasonable inquiries but could not find the owner, and the fruit would have rotted within days. Mangoes are commonly bought and sold. {a} sold the crate for {y} and kept the money safely. {b}, the owner, turns up later and says {a} had no right to sell.',
    ask: 'Was the sale lawful? What would be your answer if the crate had held brass vessels worth {x}, with no danger to their value and {a}’s charges being only {y}?',
    provision: 'Under Section 169, where a thing commonly the subject of sale is lost and the owner cannot with reasonable diligence be found, or refuses on demand to pay the finder’s lawful charges, the finder may sell it (1) when it is in danger of perishing or of losing the greater part of its value, or (2) when the finder’s lawful charges amount to two-thirds of its value.',
    applied: 'Mangoes are commonly on sale, the owner could not be found after reasonable inquiries, and the fruit was in danger of perishing.',
    conclusion: 'The sale was lawful, and {a} must account to {b} for the {y} received, less any lawful charges.',
    variation: 'The vessels were in no danger, and charges of {y} on goods worth {x} do not reach two-thirds of the value, so neither condition of Section 169 is met.',
    variationConclusion: 'The sale would not be lawful, and {a} would be liable to {b}.',
    hints: ['Test the thing, the owner and the danger in turn.', 'Section 169 has two alternative conditions.'],
  },
];

export const longFinderTemplate = caseTemplate({ id: 'L07.long-finder-case', conceptId: 'c6', difficulty: 'complex', cases: FINDER_LONG });

// ---------------------------------------------------------------- c7: true/false

export const MISTAKE: TfEntry[] = [
  { id: 'basic', text: 'A person to whom money has been paid by mistake must repay it.', answer: true, reason: 'Section 72 requires a person to whom money has been paid, or anything delivered, by mistake or under coercion to repay or return it.', mistake: 'Let the receiver keep the windfall.', why: 'Section 72 orders repayment.' },
  { id: 'coercion', text: 'Money paid under coercion can be recovered even though the payer knew it was not due.', answer: true, reason: 'Section 72 covers payment under coercion as well as by mistake, so the payer’s knowledge does not defeat the claim.', mistake: 'Treated a knowing payment as voluntary.', why: 'A payment forced from a person is not voluntary.' },
  { id: 'law', text: 'Money paid under a mistake of law can be recovered under Section 72.', answer: true, reason: 'The word “mistake” in Section 72 has been held to cover a mistake of law as well as a mistake of fact.', mistake: 'Limited the section to mistakes of fact.', why: 'The section does not draw that line.' },
  { id: 'thing', text: 'Section 72 applies to goods delivered by mistake as well as to money.', answer: true, reason: 'Section 72 speaks of money paid or anything delivered, and requires it to be repaid or returned.', mistake: 'Limited the section to money.', why: 'The words are “anything delivered”.' },
  { id: 'coercion-wide', text: 'Coercion under Section 72 is not limited to the meaning given in Section 15.', answer: true, reason: 'In Section 72 the word covers oppression, extortion and similar means as well.', mistake: 'Read Section 15 into Section 72.', why: 'The word has a wider reach here.' },
  { id: 'fact-only', text: 'Section 72 applies only to a mistake of fact.', answer: false, reason: 'The word “mistake” in Section 72 has been held to cover a mistake of law as well as a mistake of fact.', mistake: 'Limited the section to mistakes of fact.', why: 'The section does not draw that line.' },
  { id: 'gift', text: 'A person who knowingly pays more than is due as a gift can recover the excess under Section 72.', answer: false, reason: 'Section 72 needs a mistake or coercion, and a knowing gift involves neither.', mistake: 'Treated every overpayment as a mistake.', why: 'A deliberate gift is neither.' },
  { id: 'all-excess', text: 'A person forced to pay an excessive charge to get goods released can recover the whole of the charge.', answer: false, reason: 'Section 72 returns only what was illegally excessive; the lawful part of the charge was due.', mistake: 'Claimed the lawful part as well.', why: 'The lawful part was owed in any case.' },
  { id: 'agreement', text: 'Money paid by mistake can be recovered only if the receiver agrees to repay it.', answer: false, reason: 'Section 72 imposes the duty to repay by law, whatever the receiver agrees.', mistake: 'Looked for a promise.', why: 'A quasi-contract needs no agreement.' },
];

export const tfMistakeTemplate = bankTf({
  id: 'L07.tf-mistake',
  conceptId: 'c7',
  difficulty: 'easy',
  entries: MISTAKE,
  key: { basic: true, coercion: true, law: true, thing: true, 'coercion-wide': true, 'fact-only': false, gift: false, 'all-excess': false, agreement: false },
  hints: ['Section 72 needs a mistake or coercion.', 'Ask what exactly was not due.'],
  version: 2,
});

// ---------------------------------------------------------------- c7: how much can be recovered?

interface AmountCase {
  id: string;
  /** Facts, with tokens p (paid) and l (lawful part, unused in `twice`). */
  text: string;
  rule: string;
  slips: (paid: number, lawful: number) => CommonError<string>[];
}

const R = rupees;
const NIL = 'Nil';

const excessSlips = (keyOf: 'whole' | 'nil') => (paid: number, lawful: number) => [
  err(R(paid), 'Claimed the whole sum paid.', 'The lawful part was due and is not recoverable.', keyOf === 'whole' ? true : undefined),
  err(NIL, 'Thought the payer can get nothing back.', 'Section 72 returns what was not due.', keyOf === 'nil' ? true : undefined),
  err(R(lawful), 'Took the lawful part as the amount to recover.', 'The lawful part is what stays with the receiver.'),
];

export const AMOUNT_CASES: AmountCase[] = [
  {
    id: 'twice',
    text: '{co} Traders owed {b} a freight bill of {p} and paid it by bank transfer on Monday. On Thursday the accounts clerk, not seeing the first entry, paid the same bill of {p} again.',
    rule: 'The second payment was made by mistake, so Section 72 requires it to be repaid in full.',
    slips: (paid) => [
      err(NIL, 'Treated the second payment as a gift.', 'It was made by mistake, so Section 72 orders repayment.', true),
      err(R(2 * paid), 'Claimed both payments.', 'The first payment settled a real debt.'),
      err(R(paid / 2), 'Split the loss between the parties.', 'Section 72 orders the whole mistaken payment back.'),
    ],
  },
  {
    id: 'carrier',
    text: '{co} Roadways refused to release {a}’s goods unless {a} paid a charge of {p}, though the lawful charge for the carriage was only {l}. {a} paid under protest to get the goods.',
    rule: 'The part of the charge above the lawful rate was paid under coercion, so Section 72 requires that excess to be repaid.',
    slips: excessSlips('whole'),
  },
  {
    id: 'fee',
    text: 'The {co} Housing Society paid {p} as a fee to the local authority, both sides wrongly believing that the rules required the whole of it. In fact only {l} was payable under the rules.',
    rule: 'Section 72 covers a mistake of law as well as of fact, so the amount paid above what the rules required must be repaid.',
    slips: excessSlips('nil'),
  },
  {
    id: 'threat',
    text: '{b}, a landlord, refused to hand back {a}’s furniture until {a} paid {p}, though only {l} of rent was due. {a} paid in order to get the furniture back.',
    rule: 'The amount above the rent actually due was paid under coercion, so Section 72 requires it to be repaid.',
    slips: excessSlips('whole'),
  },
];

/** The amount recoverable, worked from the printed figures alone. */
export function recoverable(id: string, amounts: number[]): number {
  const [paid = NaN, second] = amounts;
  return id === 'twice' ? paid : paid - (second ?? NaN);
}

const AMOUNT_ASK = 'How much can be recovered under Section 72?';

export const mcqMistakeAmountTemplate: Template<McqQuestion> = {
  ...meta('L07.mcq-mistake-amount', 'c7', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(AMOUNT_CASES);
    const v = pickVars(rng);
    const lawful = rng.step(10000, 60000, 2000);
    const excess = rng.step(6000, 40000, 2000);
    if (excess === lawful) return null;
    const paid = lawful + excess;
    const correct = R(recoverable(c.id, c.id === 'twice' ? [paid] : [paid, lawful]));
    const text = fill(c.text, { ...v, p: R(paid), l: R(lawful) });
    return mcqBody(rng, {
      prompt: { text: `${text}\n\n${AMOUNT_ASK}` },
      conventions: [ACT, WHOLE],
      hints: ['What was truly due?', 'Section 72 returns what was paid by mistake or under coercion, and nothing more.'],
      working: [{ title: 'Apply the provision', text: c.id === 'twice' ? `${c.rule} Recoverable: ${correct}.` : `${c.rule} ${R(paid)} - ${R(lawful)} = ${correct}.` }],
      explanation: `${correct}. ${c.rule}`,
      correct,
      errors: c.slips(paid, lawful),
    });
  },
  verify(q) {
    const suffix = `\n\n${AMOUNT_ASK}`;
    if (!q.prompt.text.endsWith(suffix) || !q.conventions.includes(ACT)) return false;
    const facts = q.prompt.text.slice(0, -suffix.length);
    const hits = AMOUNT_CASES.filter((c) => readBack(c.text, facts) !== null);
    const hit = hits[0];
    if (hits.length !== 1 || hit === undefined) return false;
    const amounts = rupeesIn(facts);
    return mcqOk(q, R(recoverable(hit.id, amounts)));
  },
};

// ---------------------------------------------------------------- c7: case set

export const CLAIMS: SetEvent[] = [
  { id: 'double', text: '{a} paid {b} a repair bill of {y} in cash and, having forgotten, paid it again by cheque the next week. {a} claims back the {y}.', answer: true, reason: 'The second payment was made by mistake, so Section 72 requires it to be repaid.', mistake: 'Treated the second payment as voluntary.', why: 'It was made by mistake.' },
  { id: 'excess', text: 'A warehouse keeper refused to release {a}’s goods unless {a} paid {y} above the lawful charge. {a} paid and claims back the {y}.', answer: true, reason: 'The excess was paid under coercion, so Section 72 requires it to be repaid.', mistake: 'Treated a forced payment as voluntary.', why: 'The goods were held back to force the payment.' },
  { id: 'law', text: '{a} paid {y} to a local body, both sides wrongly reading a rule as making the sum payable. {a} claims back the {y}.', answer: true, reason: 'Section 72 has been held to cover a mistake of law as well as of fact, so the sum is repayable.', mistake: 'Limited the section to mistakes of fact.', why: 'A mistake of law is covered as well.' },
  { id: 'extra-goods', text: '{co} Mills delivered 120 bales to {a} when 100 were ordered, and {a} still holds the extra 20 unused. {co} Mills asks for them back.', answer: true, reason: 'Section 72 requires anything delivered by mistake to be returned.', mistake: 'Limited the section to money.', why: 'The section covers anything delivered.' },
  { id: 'lawful', text: '{a} paid {b} the full {y} of rent that was due, later regretted it and claims it back.', answer: false, reason: 'The rent was due, so there was neither mistake nor coercion and Section 72 does not apply.', mistake: 'Treated regret as a mistake.', why: 'A regretted payment of a real debt is not a mistake.' },
  { id: 'gift', text: 'Knowing the fee was only {y}, {a} paid {b} double as a thank-you, and after a quarrel claims back the extra {y}.', answer: false, reason: 'A knowing gift involves neither mistake nor coercion, so Section 72 does not apply.', mistake: 'Treated every overpayment as a mistake.', why: 'The extra was paid on purpose.' },
  { id: 'free-choice', text: '{a} chose to pay a premium of {y} above the listed price to get an early delivery slot from {b}, as {a} was free to wait. {a} now claims back the {y}.', answer: false, reason: 'The premium was paid by free choice, so there was neither mistake nor coercion under Section 72.', mistake: 'Treated a hard bargain as coercion.', why: 'Nothing was held back, and the payer was free to wait.' },
];

export const setClaimsTemplate = eventSet({
  id: 'L07.set-mistake-claims',
  conceptId: 'c7',
  intro: 'Each of the claims below is separate from the others.',
  claim: (l) => `The claim in (${l}) will succeed under Section 72.`,
  events: CLAIMS,
  key: { double: true, excess: true, law: true, 'extra-goods': true, lawful: false, gift: false, 'free-choice': false },
  hints: ['Was the payment or delivery made by mistake?', 'If not, was it forced? A regret or a gift is neither.'],
  summary: 'Section 72 needs a mistake (of fact or of law) or coercion; a payment freely made of a sum truly due, or a knowing gift, stays with the receiver.',
});

export const quasiTemplates: Template[] = [
  tfNatureTemplate,
  mcqClassifyTemplate,
  tfBenefitTemplate,
  mcqBenefitTemplate,
  tfFinderTemplate,
  mcqFinderTemplate,
  longFinderTemplate,
  tfMistakeTemplate,
  mcqMistakeAmountTemplate,
  setClaimsTemplate,
];
