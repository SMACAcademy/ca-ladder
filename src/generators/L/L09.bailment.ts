/**
 * L09 bailment templates: true/false banks and multiple choice on the essentials of bailment, the
 * bailor, the bailee, gratuitous bailment, the finder of goods and liens. Case sets and long answers
 * are in L09.cases.ts; pledge is in L09.pledge.ts.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { ACT, WHOLE, bankMcq, bankTf, err, mcqBody, mcqOk, meta, optionText, pickVars, rupees, rupeesIn, type Body, type McqScenario, type TfEntry } from './L09.shared';

export const tf = (id: string, answer: boolean, text: string, reason: string, mistake: string, why: string): TfEntry => ({ id, text, answer, reason, mistake, why });
export const keyOf = (entries: TfEntry[], yes: string[]) => Object.fromEntries(entries.map((e) => [e.id, yes.includes(e.id)]));

// ---------------------------------------------------------------- c1: essentials

export const ESSENTIALS: TfEntry[] = [
  tf('three-parts', true, 'A bailment needs delivery of goods for some purpose, on a contract that the goods will be returned or otherwise disposed of as directed when the purpose is over.', 'Section 148 defines a bailment by these elements: delivery of goods, for a purpose, on a contract for their return or disposal as directed.', 'Thought handing goods over is enough, whatever the arrangement for their return.', 'Section 148 also needs a purpose and a contract for return or disposal.'),
  tf('deemed-delivery', true, 'Goods can be delivered to a bailee by any act that puts them in the possession of the intended bailee or of a person authorised to hold them for the bailee.', 'Section 149 treats anything having that effect as delivery, so handing over the keys of a locked store can be enough.', 'Thought the goods must pass physically from hand to hand.', 'Section 149 looks to the effect on possession, not to the manner of handing over.'),
  tf('already-held', true, 'A person who already holds another’s goods and then contracts to hold them as bailee becomes a bailee, though no fresh delivery takes place.', 'The Explanation to Section 148 says the holder becomes the bailee and the owner the bailor, though the goods were not delivered by way of bailment.', 'Thought a fresh delivery is always needed.', 'The Explanation to Section 148 covers a person already in possession.'),
  tf('altered-form', true, 'Goods handed to a tailor as cloth and returned as a suit are the subject of a bailment, though they come back in a changed form.', 'Section 148 allows the goods to be disposed of according to the directions of the person delivering them, so the return may be in an altered form.', 'Thought the very same goods must come back unchanged.', 'Section 148 covers return or disposal as directed.'),
  tf('no-payment', true, 'A bailment can exist though the bailee receives nothing for keeping the goods.', 'A bailment may be gratuitous: Section 158 deals with a bailee who is to receive no remuneration, and Section 159 with goods lent free.', 'Thought a bailment always needs payment.', 'The Act expressly deals with bailments without reward.'),
  tf('benefit-kinds', true, 'A bailment may be for the exclusive benefit of the bailor, for the exclusive benefit of the bailee, or for the mutual benefit of both.', 'Keeping a neighbour’s valuables free benefits the bailor, borrowing a bicycle free benefits the bailee, and a paid repair benefits both.', 'Thought a bailment must benefit both parties.', 'A bailment may be gratuitous and benefit one party only.'),
  tf('locker', false, 'Ornaments kept in a bank locker whose key stays with the customer are bailed to the bank.', 'Section 148 needs a delivery of possession, and ornaments in a locker whose key stays with the customer remain in the customer’s possession.', 'Treated the place of keeping as delivery.', 'Possession of the ornaments never passes to the bank.'),
  tf('ownership', false, 'A bailment transfers the ownership of the goods to the bailee.', 'Under Section 148 only possession passes to the bailee; ownership stays with the bailor, who gets the goods back or has them disposed of as directed.', 'Confused a bailment with a sale.', 'A bailee holds the goods for a purpose and must return them.'),
  tf('land', false, 'A flat let out on rent is bailed to the tenant.', 'Section 148 speaks of the delivery of goods, so immovable property such as a flat cannot be the subject of a bailment.', 'Treated land and buildings as goods.', 'A bailment concerns movable goods only.'),
  tf('money', false, 'A customer who pays currency notes into a savings bank account is a bailor of those notes.', 'The bank need not return the same notes; it only owes an equal sum, so the relation is one of debtor and creditor and not a bailment under Section 148.', 'Treated any handing over of money as a bailment.', 'A bailee must return the same goods or dispose of them as directed.'),
  tf('custody', false, 'An employee who uses the employer’s tools at the workplace becomes a bailee of those tools.', 'Section 148 needs a delivery of possession; the employee has mere custody while the employer keeps possession, so there is no bailment.', 'Treated custody as possession.', 'Holding goods for the owner under the owner’s control is not possession.'),
  tf('hand-to-hand', false, 'No bailment arises unless the bailor personally hands the goods to the bailee.', 'Section 149 accepts anything that has the effect of putting the goods in the possession of the intended bailee or of a person authorised to hold them for the bailee.', 'Required a physical handing over by the bailor.', 'Delivery may be through an agent or by any act having that effect.'),
];

export const tfEssentialsTemplate = bankTf({
  id: 'L09.tf-essentials',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: ESSENTIALS,
  key: keyOf(ESSENTIALS, ['three-parts', 'deemed-delivery', 'already-held', 'altered-form', 'no-payment', 'benefit-kinds']),
  version: 2,
  hints: ['Section 148 defines bailment: delivery, purpose, contract for return or disposal.', 'Ask what passes: possession or ownership?'],
});

const BAIL_YES = 'A bailment';
const NOT_BAIL = 'Not a bailment';

export const IS_BAILMENT: McqScenario[] = [
  {
    id: 'repair',
    text: '{p} leaves a wrist watch at {co} Watch Works to be repaired and collected on Friday.',
    answer: `${BAIL_YES}: the watch is delivered for a purpose, to be returned afterwards`,
    wrong: [
      err(`${NOT_BAIL}: the repairer is paid, so this is only a contract for service`, 'Thought payment for work rules out a bailment.', 'A bailment may be for reward, as a repair job is.', true),
      err(`${NOT_BAIL}: ownership of the watch stays with {p}`, 'Thought ownership must pass.', 'Only possession passes in a bailment; ownership staying with the owner is what marks it.'),
      err(`${NOT_BAIL}: the watch will change in condition after repair`, 'Thought goods must come back unchanged.', 'Section 148 allows disposal as directed, so an altered return still fits.'),
    ],
    rule: 'Section 148 is met: goods are delivered for a purpose, on a contract that they will be returned when it is done.',
  },
  {
    id: 'free-loan',
    text: '{p} lends a bicycle to {q} for a week, free of charge, and {q} takes it away.',
    answer: `${BAIL_YES}: the bicycle is delivered for a purpose, to be returned afterwards`,
    wrong: [
      err(`${NOT_BAIL}: nothing is paid for the use of the bicycle`, 'Thought a bailment needs payment.', 'A bailment may be gratuitous (Sections 158 and 159).', true),
      err(`${NOT_BAIL}: friends do not make contracts`, 'Assumed the arrangement cannot be a contract.', 'Here the bicycle is handed over on an agreement to return it.'),
      err(`${NOT_BAIL}: {p} still owns the bicycle`, 'Thought ownership must pass.', 'Only possession passes in a bailment.'),
    ],
    rule: 'Section 148 is met, and a bailment need not be for reward: this is a gratuitous bailment.',
  },
  {
    id: 'sale',
    text: '{p} pays {co} Motors the full price of a scooter, and rides it home as its new owner.',
    answer: `${NOT_BAIL}: ownership has passed and nothing is to be returned`,
    wrong: [
      err(`${BAIL_YES}: the scooter was delivered to {p}`, 'Treated every delivery as a bailment.', 'Section 148 also needs a contract for return or disposal as directed.', true),
      err(`${BAIL_YES}: {co} Motors was paid for the delivery`, 'Took payment as the mark of a bailment.', 'Payment for goods is a price; nothing here is to come back.'),
      err(`${BAIL_YES}: a scooter is movable property`, 'Stopped at the goods being movable.', 'Movable goods are needed, but so are a purpose and a return.'),
    ],
    rule: 'This is a sale: there is no contract for the return of the scooter or its disposal as directed, so Section 148 is not met.',
  },
  {
    id: 'notes',
    text: '{p} pays ₹ 40,000 in notes into a savings account at {co} Bank.',
    answer: `${NOT_BAIL}: the bank need only repay an equal sum, not the same notes`,
    wrong: [
      err(`${BAIL_YES}: the notes are delivered to the bank for safe keeping`, 'Treated a deposit of money as a bailment.', 'The bank is free to use the notes; it owes a debt, not the same notes.', true),
      err(`${BAIL_YES}: {p} can demand the money back`, 'Treated a right to be repaid as a return of goods.', 'Repaying an equal sum is paying a debt.'),
      err(`${BAIL_YES}: the bank pays interest as a reward`, 'Took the interest as a bailee’s reward.', 'Interest is the price of a loan to the bank.'),
    ],
    rule: 'The relation of a bank and its depositor is that of debtor and creditor, because the same notes are not to be returned, so Section 148 is not met.',
  },
  {
    id: 'shop',
    text: '{p} lets a shop room to {q} on a monthly rent for three years.',
    answer: `${NOT_BAIL}: a shop room is immovable property, not goods`,
    wrong: [
      err(`${BAIL_YES}: the room is handed over for a purpose and will be given back`, 'Treated property of any kind as goods.', 'Section 148 applies only to goods.', true),
      err(`${BAIL_YES}: {q} pays rent as a hirer does`, 'Reasoned from the hire of goods.', 'Rent for a room does not turn it into goods.'),
      err(`${BAIL_YES}: {q} takes possession of the room`, 'Stopped at the transfer of possession.', 'The possession must be of goods.'),
    ],
    rule: 'Section 148 speaks only of goods, that is, movable property.',
  },
  {
    id: 'locker',
    text: '{p} keeps ornaments in a locker at {co} Bank. The key stays with {p}, and the bank never takes the ornaments into its hands.',
    answer: `${NOT_BAIL}: {p} keeps possession of the ornaments`,
    wrong: [
      err(`${BAIL_YES}: the ornaments are on the bank’s premises`, 'Treated the place of keeping as delivery.', 'The key stays with the customer, so possession never passes.', true),
      err(`${BAIL_YES}: the bank charges rent for the locker`, 'Took the rent as a bailee’s reward.', 'The rent is for the locker; no goods are delivered to the bank.'),
      err(`${BAIL_YES}: the bank guards the strongroom`, 'Took guarding the room as possession of the goods.', 'Guarding a room is not holding the goods in it.'),
    ],
    rule: 'Section 148 needs a delivery of possession; ornaments in a locker whose key stays with the customer remain in the customer’s possession.',
  },
  {
    id: 'driver',
    text: '{q} is employed as a driver by {p} and drives {p}’s car on {p}’s orders every working day.',
    answer: `${NOT_BAIL}: {q} has mere custody and {p} keeps possession`,
    wrong: [
      err(`${BAIL_YES}: the car is in the hands of {q} every day`, 'Treated custody as possession.', 'An employee who holds goods under the employer’s control does not have possession.', true),
      err(`${BAIL_YES}: {q} is paid a salary for looking after the car`, 'Took the salary as a bailee’s reward.', 'The salary is for service, and possession never passes.'),
      err(`${BAIL_YES}: {q} must return the keys each evening`, 'Treated returning the keys as return under a bailment.', 'There is no delivery of possession to return.'),
    ],
    rule: 'Section 148 needs a delivery of possession; an employee’s custody of the employer’s goods is not possession.',
  },
];

export const mcqIsBailmentTemplate = bankMcq({
  id: 'L09.mcq-is-bailment',
  conceptId: 'c1',
  difficulty: 'medium',
  ask: 'Is this a bailment?',
  scenarios: IS_BAILMENT,
  key: {
    repair: `${BAIL_YES}: the watch is delivered for a purpose, to be returned afterwards`,
    'free-loan': `${BAIL_YES}: the bicycle is delivered for a purpose, to be returned afterwards`,
    sale: `${NOT_BAIL}: ownership has passed and nothing is to be returned`,
    notes: `${NOT_BAIL}: the bank need only repay an equal sum, not the same notes`,
    shop: `${NOT_BAIL}: a shop room is immovable property, not goods`,
    locker: `${NOT_BAIL}: {p} keeps possession of the ornaments`,
    driver: `${NOT_BAIL}: {q} has mere custody and {p} keeps possession`,
  },
  hints: ['Are these goods, and has possession passed?', 'Is there a contract for return or disposal as directed?'],
  version: 2,
});

// ---------------------------------------------------------------- c2: the bailor

export const BAILOR: TfEntry[] = [
  tf('known-faults', true, 'A bailor must disclose to the bailee faults known to the bailor which materially interfere with the use of the goods or expose the bailee to extraordinary risks.', 'Section 150 lays this duty on every bailor, and a bailor who fails is responsible for damage arising directly from the fault.', 'Thought the bailee must find out faults alone.', 'Section 150 puts the duty of disclosure on the bailor.'),
  tf('hire-unknown', true, 'A bailor who lets out goods for hire is responsible for damage caused by a fault in them, whether or not the bailor knew of it.', 'Section 150 makes a bailor for hire responsible for such damage whether or not the bailor was aware of the fault.', 'Applied the rule for free loans to goods let for hire.', 'Knowledge matters only where the goods are not bailed for hire.'),
  tf('increase', true, 'In the absence of a contract to the contrary, any increase or profit from goods bailed belongs to the bailor.', 'Section 163 obliges the bailee to deliver to the bailor any increase or profit which has accrued from the goods bailed.', 'Thought the bailee keeps what the goods produce during the bailment.', 'Section 163 gives the increase to the bailor.'),
  tf('no-right', true, 'A bailor who had no right to make the bailment must make good the loss the bailee suffers as a result.', 'Section 164 makes the bailor responsible for loss the bailee sustains because the bailor was not entitled to make the bailment, to receive back the goods or to give directions about them.', 'Thought the risk of a bad title lies on the bailee.', 'Section 164 places that risk on the bailor.'),
  tf('inconsistent', true, 'A bailor may end a bailment if the bailee does an act with regard to the goods that is inconsistent with the conditions of the bailment.', 'Section 153 makes a contract of bailment voidable at the option of the bailor in that case.', 'Thought a bailment must run its agreed period whatever the bailee does.', 'Section 153 lets the bailor end it.'),
  tf('take-back', true, 'A bailor who refuses to take the goods back at the proper time can be made to pay the bailee the necessary expenses of keeping them safe.', 'A bailor must receive the goods back when they are offered at the proper time, and a bailor who refuses must compensate the bailee for those expenses.', 'Thought the bailor owes no duty once the purpose is over.', 'The bailor is bound to receive the goods back.'),
  tf('extraordinary-hire', true, 'In a bailment for reward the bailor bears extraordinary expenses, while the usual and ordinary expenses fall on the bailee.', 'A major engine repair on a hired car falls on the bailor, while its fuel falls on the bailee.', 'Thought a hirer bears every expense.', 'Only the usual and ordinary expenses fall on the bailee.'),
  tf('inconsistent-void', false, 'A bailee’s act inconsistent with the conditions of the bailment makes the bailment void at once.', 'Section 153 makes the contract voidable at the option of the bailor, so it stands until the bailor ends it.', 'Confused void with voidable.', 'The choice to end it is the bailor’s.'),
  tf('free-unknown', false, 'A person who lends goods free of charge is responsible for damage from a fault of which that person had no knowledge.', 'Under Section 150 a bailor who does not bail for hire answers only for faults known to the bailor and not disclosed.', 'Applied the rule for goods let for hire to a free loan.', 'Only a bailor for hire is liable regardless of knowledge.'),
  tf('hire-knowledge', false, 'A bailor for hire escapes liability for a fault in the goods by showing that the bailor did not know of the fault.', 'Section 150 makes a bailor for hire responsible for such damage whether or not the bailor was aware of the fault.', 'Applied the rule for free loans to goods let for hire.', 'Lack of knowledge is no defence for a bailor for hire.'),
  tf('calf', false, 'A calf born to a cow during a bailment belongs to the bailee who was feeding the cow, unless the parties agreed otherwise.', 'Under Section 163 any increase from the goods bailed goes to the bailor, in the absence of a contract to the contrary.', 'Thought the bailee keeps the natural increase.', 'The increase follows the goods.'),
  tf('joint-owners', false, 'Goods bailed by several joint owners can be returned only to all of them together, even if they have made no agreement about it.', 'Under Section 165, in the absence of an agreement to the contrary, the bailee may deliver them back to, or as directed by, one joint owner without the consent of all.', 'Thought every joint owner must consent.', 'Section 165 protects a bailee who returns the goods to one joint owner.'),
  tf('free-known', false, 'A person who lends goods free of charge need not mention a dangerous fault the lender knows about, because the borrower pays nothing.', 'Section 150 requires every bailor to disclose known faults that materially interfere with use or expose the bailee to extraordinary risks.', 'Thought a free loan carries no duty.', 'The duty to disclose known faults has no exception for free loans.'),
];

export const tfBailorTemplate = bankTf({
  id: 'L09.tf-bailor',
  conceptId: 'c2',
  difficulty: 'easy',
  entries: BAILOR,
  key: keyOf(BAILOR, ['known-faults', 'hire-unknown', 'increase', 'no-right', 'inconsistent', 'take-back', 'extraordinary-hire']),
  version: 2,
  hints: ['Section 150 separates goods bailed for hire from other bailments.', 'Think about who keeps the increase and who bears the risk of title.'],
});

const LIABLE = 'Liable';
const NOT_LIABLE = 'Not liable';

export const BAILOR_FAULTS: McqScenario[] = [
  {
    id: 'free-known',
    text: '{p} lent a ladder to {q} free of charge. {p} knew that one rung was cracked but said nothing. The rung broke under {q}, who was hurt and spent money on treatment.',
    answer: `${LIABLE}: a bailor must disclose known faults that expose the bailee to extraordinary risks`,
    wrong: [
      err(`${NOT_LIABLE}: a person who lends goods free owes the borrower nothing`, 'Thought a free loan carries no duty.', 'Section 150 requires every bailor to disclose known faults.', true),
      err(`${NOT_LIABLE}: {q} should have inspected the ladder`, 'Put the duty on the bailee.', 'The duty to disclose a known fault lies on the bailor.'),
      err(`${NOT_LIABLE}: only a bailor for hire answers for faults`, 'Reversed the rule.', 'A bailor for hire is liable even without knowledge; any bailor is liable for a known fault not disclosed.'),
    ],
    rule: 'Under Section 150 a bailor who does not disclose a known fault of this kind is responsible for damage arising directly from it.',
  },
  {
    id: 'free-unknown',
    text: '{p} lent a ladder to {q} free of charge. Neither of them knew that one rung had a hidden crack. The rung broke under {q}, who was hurt and spent money on treatment.',
    answer: `${NOT_LIABLE}: a bailor who does not bail for hire answers only for known faults`,
    wrong: [
      err(`${LIABLE}: every bailor answers for faults, known or unknown`, 'Applied the rule for goods let for hire to a free loan.', 'Section 150 drops the need for knowledge only where goods are bailed for hire.', true),
      err(`${LIABLE}: {p} should have tested the ladder before lending it`, 'Read in a duty to inspect a free loan.', 'Section 150 speaks of faults of which the bailor is aware.'),
      err(`${LIABLE}: {p} still owns the ladder`, 'Treated ownership as the test of liability.', 'Liability under Section 150 turns on hire and on knowledge.'),
    ],
    rule: 'Under Section 150 a bailor who does not bail for hire is responsible only for faults of which the bailor was aware, and this one was hidden.',
  },
  {
    id: 'hire-unknown',
    text: '{co} Hire Service let out a ladder to {q} for a day’s fee. Neither knew that one rung had a hidden crack. The rung broke under {q}, who was hurt and spent money on treatment.',
    answer: `${LIABLE}: a bailor for hire answers for faults whether or not it knew of them`,
    wrong: [
      err(`${NOT_LIABLE}: {co} Hire Service did not know of the crack`, 'Applied the rule for free loans to goods let for hire.', 'Section 150 makes a bailor for hire responsible whether or not aware of the fault.', true),
      err(`${NOT_LIABLE}: a hidden fault is a pure accident`, 'Treated a hidden fault as nobody’s responsibility.', 'The Act places this risk on the bailor for hire.'),
      err(`${NOT_LIABLE}: {q} took the ladder at {q}’s own risk`, 'Assumed the hirer accepts the risk.', 'No such term is stated, and Section 150 applies.'),
    ],
    rule: 'Section 150 says that if goods are bailed for hire, the bailor is responsible for damage from faults whether or not the bailor was aware of them.',
  },
  {
    id: 'disclosed',
    text: '{p} lent a ladder to {q} free of charge and warned {q} that one rung was cracked and must not be stood on. {q} stood on it anyway, and was hurt when it broke.',
    answer: `${NOT_LIABLE}: {p} disclosed the fault to {q}`,
    wrong: [
      err(`${LIABLE}: the fault existed when the ladder was lent`, 'Stopped at the fault existing.', 'The duty under Section 150 is to disclose, and {p} did.', true),
      err(`${LIABLE}: {p} is the owner of the ladder`, 'Treated ownership as the test of liability.', 'Liability under Section 150 turns on non-disclosure.'),
      err(`${LIABLE}: a warning has no effect in a bailment`, 'Ignored the disclosure.', 'Disclosure is exactly what Section 150 asks for.'),
    ],
    rule: 'Section 150 requires disclosure; a free lender who has disclosed the fault is not responsible for the damage.',
  },
  {
    id: 'no-title',
    text: '{p} bailed a generator to {q} for a fee, saying it was {p}’s own. It really belonged to {r}, who took it back from {q} in the middle of the agreed period. {q} lost money through the sudden loss of the generator.',
    answer: `${LIABLE}: a bailor answers for loss caused by having no right to make the bailment`,
    wrong: [
      err(`${NOT_LIABLE}: {q} should have checked who owned the generator`, 'Put the risk of title on the bailee.', 'Section 164 puts it on the bailor.', true),
      err(`${NOT_LIABLE}: the generator had no fault in it`, 'Looked only at Section 150.', 'Section 164 is a separate duty.'),
      err(`${NOT_LIABLE}: {r} alone must make good the loss`, 'Blamed the true owner.', '{r} was entitled to the generator; the bailor is the one who answers to the bailee.'),
    ],
    rule: 'Under Section 164 the bailor is responsible to the bailee for any loss sustained because the bailor was not entitled to make the bailment.',
  },
];

export const mcqBailorLiableTemplate = bankMcq({
  id: 'L09.mcq-bailor-liable',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'Is the bailor liable to the bailee for the loss?',
  scenarios: BAILOR_FAULTS,
  key: {
    'free-known': `${LIABLE}: a bailor must disclose known faults that expose the bailee to extraordinary risks`,
    'free-unknown': `${NOT_LIABLE}: a bailor who does not bail for hire answers only for known faults`,
    'hire-unknown': `${LIABLE}: a bailor for hire answers for faults whether or not it knew of them`,
    disclosed: `${NOT_LIABLE}: {p} disclosed the fault to {q}`,
    'no-title': `${LIABLE}: a bailor answers for loss caused by having no right to make the bailment`,
  },
  hints: ['Was the bailment for hire or free?', 'Did the bailor know of the fault, and was it disclosed?'],
});

// ---------------------------------------------------------------- c3: the bailee

export const BAILEE: TfEntry[] = [
  tf('prudent', true, 'A bailee must take as much care of the goods bailed as a person of ordinary prudence would, in similar circumstances, take of that person’s own goods of the same bulk, quality and value.', 'Section 151 sets this standard for all cases of bailment.', 'Thought the test is how the particular bailee treats the bailee’s own goods.', 'Section 151 sets an objective test: the person of ordinary prudence.'),
  tf('care-taken', true, 'In the absence of a special contract, a bailee who has taken the care required by law is not responsible for the loss of the goods.', 'Section 152 relieves such a bailee of responsibility for loss, destruction or deterioration.', 'Treated the bailee as an insurer.', 'A bailee who took due care does not answer for the loss without a special contract.'),
  tf('unauthorised', true, 'A bailee who uses the goods in a way not allowed by the conditions of the bailment must compensate the bailor for damage during that use, even without negligence.', 'Section 154 makes the bailee liable for any damage arising to the goods from or during the unauthorised use.', 'Thought negligence must be shown.', 'Section 154 attaches to the unauthorised use itself.'),
  tf('late-return', true, 'A bailee who, by the bailee’s own default, does not return the goods at the proper time holds them at the bailee’s own risk from that time.', 'Section 161 makes the bailee responsible to the bailor from that time for any loss, destruction or deterioration of the goods.', 'Thought a late return matters only if the bailee was careless.', 'Section 161 applies from the time of the default, whatever the cause of the loss.'),
  tf('no-title', true, 'A bailee who in good faith returns goods to a bailor who had no title is not responsible to the true owner.', 'Section 166 protects a bailee who in good faith delivers the goods back to, or as directed by, the bailor.', 'Thought the bailee always answers to the true owner.', 'Section 166 protects the good-faith bailee.'),
  tf('mix-separable', true, 'If a bailee without the bailor’s consent mixes the goods with the bailee’s own and they can be separated, the bailee bears the expense of separation.', 'Section 156 keeps the property in each party’s share and makes the bailee bear the expense of separation and any damage from the mixture.', 'Thought the expense falls on both parties.', 'The bailee who mixed without consent must bear it.'),
  tf('share-relief', true, 'Compensation obtained from a wrong-doer in a suit about the goods bailed is dealt with between the bailor and the bailee according to their respective interests.', 'Section 181 says so.', 'Thought whoever sues keeps all of it.', 'Section 181 divides it by their interests.'),
  tf('adverse-title', false, 'A bailee may keep the goods by claiming that the bailor is not their true owner.', 'A bailee holds the goods for the bailor and must not set up a title adverse to the bailor; a rival claim to the goods goes to the court under Section 167.', 'Thought a bailee may dispute the bailor’s title.', 'The bailee holds for the bailor.'),
  tf('insurer', false, 'A bailee is liable for every loss of the goods bailed, however careful the bailee has been, even without a special contract.', 'Under Section 152, in the absence of a special contract, a bailee who has taken the care required by Section 151 is not responsible for the loss.', 'Treated the bailee as an insurer.', 'The bailee’s liability rests on a failure of care.'),
  tf('own-standard', false, 'A bailee who is careless with the bailee’s own goods need take no more care of the goods bailed.', 'Section 151 applies the standard of a person of ordinary prudence, whatever the bailee’s own habits.', 'Took the bailee’s own habits as the test.', 'The test is objective.'),
  tf('demand', false, 'A bailee need return the goods only after the bailor has demanded them, even if the agreed period has ended.', 'Section 160 requires return, without demand, as soon as the time has expired or the purpose has been accomplished.', 'Thought the bailor must ask first.', 'Section 160 says "without demand".'),
  tf('mix-consent', false, 'If a bailee mixes the goods with the bailee’s own with the bailor’s consent, the bailee becomes sole owner of the mixture.', 'Under Section 155 the bailor and the bailee have an interest in the mixture in proportion to their shares.', 'Thought mixing passes ownership to the bailee.', 'Section 155 gives each party a proportionate share.'),
  tf('mix-inseparable', false, 'If a bailee without consent mixes the goods with the bailee’s own so that they cannot be separated, the bailor must bear the loss.', 'Under Section 157 the bailor is entitled to be compensated by the bailee for the loss of the goods.', 'Thought the loss lies where it falls.', 'Section 157 throws the loss on the bailee who mixed the goods.'),
  tf('wrongdoer', false, 'A bailee cannot sue a third person who wrongfully damages the goods bailed, because the bailee is not the owner.', 'Section 180 gives the bailee the remedies an owner would have, and lets either the bailor or the bailee sue the wrong-doer.', 'Thought only the owner can sue.', 'Section 180 lets the bailee sue too.'),
];

export const tfBaileeTemplate = bankTf({
  id: 'L09.tf-bailee',
  conceptId: 'c3',
  difficulty: 'medium',
  entries: BAILEE,
  key: keyOf(BAILEE, ['prudent', 'care-taken', 'unauthorised', 'late-return', 'no-title', 'mix-separable', 'share-relief']),
  version: 2,
  hints: ['Sections 151 and 152 set the care required and its effect.', 'Sections 154 to 157, 160 and 161 deal with use, mixture and return.'],
});

const bailee = (name: string, rest: string) => `${name} (the bailee): ${rest}`;
const bailor = (name: string, rest: string) => `${name} (the bailor): ${rest}`;

export const WHO_BEARS: McqScenario[] = [
  {
    id: 'care-taken',
    text: '{p} paid {q} to store a sofa in {q}’s locked godown, which had the fire precautions a careful trader would keep. Lightning set the godown on fire and the sofa was destroyed, though {q} did everything possible to save it.',
    answer: bailor('{p}', 'the bailee took the care required by law'),
    wrong: [
      err(bailee('{q}', 'a bailee must always return the goods'), 'Treated the bailee as an insurer.', 'Section 152 relieves a bailee who has taken the care required by Section 151.', true),
      err(bailee('{q}', 'the fire happened in the godown of {q}'), 'Looked only at where the loss happened.', 'What matters is the care taken, not the place.'),
      err(bailee('{q}', 'a bailee who is paid is liable without fault'), 'Thought a paid bailee is an insurer.', 'Section 151 sets the same standard of care for all bailments.'),
    ],
    rule: 'Under Sections 151 and 152, in the absence of a special contract, a bailee who has taken the care of a person of ordinary prudence is not responsible for the loss.',
  },
  {
    id: 'careless',
    text: '{p} paid {q} to store a sofa in {q}’s godown. {q} left it in the open yard during the monsoon though the godown had room, and rain ruined it.',
    answer: bailee('{q}', 'the bailee did not take the care of a person of ordinary prudence'),
    wrong: [
      err(bailor('{p}', 'heavy rain is nobody’s fault'), 'Blamed the rain and ignored the lack of care.', 'A prudent person would not leave a sofa in the open during the monsoon.', true),
      err(bailor('{p}', 'an owner always bears the risk of the goods'), 'Thought the owner always bears the risk.', 'Section 151 makes a careless bailee answerable.'),
      err(bailor('{p}', 'the bailee was never told about the risk of rain'), 'Looked for a warning from the bailor.', 'Section 150 is about faults in the goods; the risk of rain is plain to any prudent person.'),
    ],
    rule: 'Section 151 requires the care a person of ordinary prudence would take of that person’s own goods; leaving the sofa out in the rain falls short of it.',
  },
  {
    id: 'unauthorised',
    text: '{p} lent a car to {q} for a drive to the next town. {q} drove it on to a hill station instead, not having asked {p}. There, without any carelessness by {q}, a lorry hit the parked car and damaged it. The lorry cannot be traced.',
    answer: bailee('{q}', 'the damage happened during an unauthorised use'),
    wrong: [
      err(bailor('{p}', 'the bailee was not negligent'), 'Thought negligence must be shown.', 'Section 154 attaches to the unauthorised use itself.', true),
      err(bailor('{p}', 'the car was lent free of charge'), 'Thought a free borrower bears no risk.', 'Section 154 applies to any bailee.'),
      err(bailor('{p}', 'the lorry driver caused the damage'), 'Looked only at who caused the damage.', 'As between bailor and bailee the loss falls on the bailee under Section 154.'),
    ],
    rule: 'Under Section 154 a bailee who makes a use of the goods not allowed by the bailment must compensate the bailor for any damage arising from or during that use.',
  },
  {
    id: 'late',
    text: '{q} hired a pump from {p} until 31 May, and agreed to bring it back on that date. {q} simply kept it. On 12 June a flood swept it away, though {q} had stored it as carefully as anyone could.',
    answer: bailee('{q}', 'goods not returned at the proper time are at the bailee’s risk'),
    wrong: [
      err(bailor('{p}', 'the bailee took all possible care of the pump'), 'Applied Section 152 after the time for return had passed.', 'Section 161 throws the risk on a bailee in default, whatever the care taken.', true),
      err(bailor('{p}', 'a flood is an act of nature'), 'Blamed nature and ignored the default.', 'From the default the risk is the bailee’s.'),
      err(bailor('{p}', 'the bailor never demanded the pump back'), 'Thought return is due only on demand.', 'Section 160 requires return without demand.'),
    ],
    rule: 'Sections 160 and 161: goods must be returned at the proper time without demand, and a bailee in default is responsible for any loss from that time.',
  },
  {
    id: 'hire-fault',
    text: '{co} Hire Service let out a mixer machine to {q} for a fee. A fault nobody knew of made it burn out {q}’s electric supply board. {q} spent money replacing the board.',
    answer: bailor('{co} Hire Service', 'a bailor for hire answers for faults whether or not it knew of them'),
    wrong: [
      err(bailee('{q}', 'the bailor did not know of the fault'), 'Applied the rule for free loans to goods let for hire.', 'Section 150 makes a bailor for hire responsible even without knowledge.', true),
      err(bailee('{q}', 'the machine was in the possession of the bailee'), 'Took possession as the test.', 'The damage came from a fault in the goods, not from the bailee’s care.'),
      err(bailee('{q}', 'a hirer takes goods as they are'), 'Assumed the hirer accepts the risk.', 'No such term is stated, and Section 150 applies.'),
    ],
    rule: 'Under Section 150, if goods are bailed for hire, the bailor is responsible for damage arising from faults in them whether or not the bailor was aware of the faults.',
  },
  {
    id: 'special-contract',
    text: '{p} paid {q} to store a sofa. {q} agreed in writing to answer for any loss whatever while the sofa was in store. Lightning set the godown on fire and the sofa was destroyed, though {q} took every care.',
    answer: bailee('{q}', 'the special contract took the case out of the ordinary rule'),
    wrong: [
      err(bailor('{p}', 'the bailee took all the care the law requires'), 'Overlooked the special contract.', 'Section 152 protects the careful bailee only in the absence of a special contract.', true),
      err(bailor('{p}', 'lightning is an act of nature'), 'Blamed nature and ignored the contract.', 'The bailee agreed to answer for any loss whatever.'),
      err(bailor('{p}', 'a bailee cannot accept more than the legal duty'), 'Thought the legal duty cannot be increased.', 'Section 152 itself allows for a special contract.'),
    ],
    rule: 'Section 152 protects a careful bailee only in the absence of a special contract, and here {q} agreed to answer for any loss.',
  },
];

export const mcqWhoBearsTemplate = bankMcq({
  id: 'L09.mcq-who-bears-loss',
  conceptId: 'c3',
  difficulty: 'medium',
  ask: 'As between the bailor and the bailee, who bears the loss?',
  scenarios: WHO_BEARS,
  key: {
    'care-taken': '{p} (the bailor): the bailee took the care required by law',
    careless: '{q} (the bailee): the bailee did not take the care of a person of ordinary prudence',
    unauthorised: '{q} (the bailee): the damage happened during an unauthorised use',
    late: '{q} (the bailee): goods not returned at the proper time are at the bailee’s risk',
    'hire-fault': '{co} Hire Service (the bailor): a bailor for hire answers for faults whether or not it knew of them',
    'special-contract': '{q} (the bailee): the special contract took the case out of the ordinary rule',
  },
  hints: ['Start from the care required by Sections 151 and 152.', 'Then ask whether anything took the case outside them: a special contract, an unauthorised use, a late return or a fault in hired goods.'],
});

// ---------------------------------------------------------------- c4: gratuitous bailment

export const GRATUITOUS: TfEntry[] = [
  tf('expenses', true, 'A bailee who is to receive no remuneration for keeping goods can recover from the bailor the necessary expenses incurred for the bailment.', 'Section 158 requires the bailor to repay such a bailee the necessary expenses incurred for the purpose of the bailment.', 'Thought a free bailee bears the expenses.', 'Section 158 makes the bailor repay them.'),
  tf('recall', true, 'A lender of goods for use without reward may ask for them back at any time, even if they were lent for a fixed period.', 'Section 159 lets the lender require their return at any time, even though they were lent for a specified time or purpose.', 'Thought a free loan for a fixed period binds the lender.', 'Section 159 lets the lender recall the goods.'),
  tf('indemnify', true, 'A lender who forces an early return of goods lent free for a fixed time may have to pay the borrower the amount by which the loss caused exceeds the benefit the borrower has derived.', 'Section 159 requires this where the borrower has acted on the faith of the loan so that early return would cause loss exceeding the benefit actually derived.', 'Thought a free lender can never owe the borrower anything.', 'Section 159 has this limit on the right to recall.'),
  tf('death', true, 'A gratuitous bailment ends on the death of either the bailor or the bailee.', 'Section 162 terminates a gratuitous bailment by the death of either party.', 'Thought only the death of the bailor counts.', 'Section 162 names both parties.'),
  tf('same-care', true, 'A person who keeps a friend’s goods free of charge must still take the care of a person of ordinary prudence.', 'Section 151 sets the standard of care for all cases of bailment, gratuitous or not.', 'Thought a free bailee owes less care.', 'Section 151 applies in all cases of bailment.'),
  tf('destroyed', true, 'A bailment ends when the goods are destroyed, or so changed that they cannot be used for the purpose of the bailment.', 'The purpose can no longer be carried out, so the bailment is at an end, whether or not it was gratuitous.', 'Thought a bailment ends only by notice or death.', 'It also ends with the goods.'),
  tf('no-recall', false, 'Goods lent free of charge for three months cannot be asked for before the three months end.', 'Section 159 lets the lender require their return at any time, even though they were lent for a specified time or purpose.', 'Treated a free loan as binding for its period.', 'Section 159 gives the lender this right.'),
  tf('survives', false, 'A gratuitous bailment continues with the legal heirs after the death of the bailee.', 'Section 162 terminates a gratuitous bailment by the death of either the bailor or the bailee.', 'Thought the bailment passes to the heirs.', 'Death of either party ends it.'),
  tf('no-care', false, 'A bailee who is paid nothing for keeping goods is not answerable for losing them through plain carelessness.', 'Section 151 sets the standard of care for all cases of bailment, gratuitous or not.', 'Thought a free bailee owes no care.', 'Lack of reward does not lower the standard.'),
  tf('whole-loss', false, 'A lender who forces an early return of goods lent free must always make good the whole loss the borrower suffers.', 'Section 159 limits the payment to the amount by which the loss exceeds the benefit actually derived, and only where the borrower acted on the faith of the loan.', 'Forgot to take off the benefit.', 'The borrower’s benefit is set against the loss.'),
  tf('no-expenses', false, 'A gratuitous bailee can never recover from the bailor money spent on keeping the goods.', 'Section 158 requires the bailor to repay the necessary expenses incurred for the purpose of the bailment.', 'Thought a free bailee bears the expenses.', 'Section 158 says the opposite for necessary expenses.'),
];

export const tfGratuitousTemplate = bankTf({
  id: 'L09.tf-gratuitous',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: GRATUITOUS,
  key: keyOf(GRATUITOUS, ['expenses', 'recall', 'indemnify', 'death', 'same-care', 'destroyed']),
  version: 2,
  hints: ['Sections 158, 159 and 162 are special to bailments without reward.', 'Section 151 applies to every bailment.'],
});

export const RECALL_MARK = 'lent a thresher to';
const CROPS = ['wheat', 'paddy', 'mustard', 'soyabean'] as const;
const amt = (n: number) => (n === 0 ? 'Nil' : rupees(n));

export const mcqRecallTemplate: Template<McqQuestion> = {
  ...meta('L09.mcq-recall-amount', 'c4', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const crop = rng.pick(CROPS);
    const excess = rng.int(1, 4) <= 3;
    const loss = rng.step(40000, 160000, 5000);
    const gap = rng.step(5000, 30000, 5000);
    const benefit = excess ? loss - gap : loss + gap;
    const answer = excess ? gap : 0;
    const errors: CommonError<string>[] = excess
      ? [
          err(amt(loss), 'Forgot to take off the benefit already derived.', 'Section 159 limits the payment to the excess of the loss over the benefit.', true),
          err(amt(0), 'Thought a free lender can recall the goods without paying anything.', 'Section 159 requires the lender to make up the excess where the borrower acted on the faith of the loan.'),
          err(amt(loss + benefit), 'Added the benefit to the loss.', 'The benefit is set off against the loss, not added to it.'),
        ]
      : [
          err(amt(loss), 'Paid the whole loss without looking at the benefit.', 'Section 159 requires payment only where the loss exceeds the benefit, and here it does not.', true),
          err(amt(gap), 'Took the difference, though it runs in favour of the borrower.', 'The benefit exceeds the loss, so there is no excess of loss to pay.'),
          err(amt(loss + benefit), 'Added the benefit to the loss.', 'The benefit is set off against the loss, not added to it.'),
        ];
    return mcqBody(rng, {
      prompt: rich(
        `${v.p} ${RECALL_MARK} ${v.q}, free of charge, for the whole ${crop} harvest. On the faith of this loan ${v.q} cancelled a booking for another machine. Halfway through the harvest ${v.p} compelled ${v.q} to return the thresher.\n\nHow much must ${v.p} pay ${v.q}? Choose the amount.`,
        [table(['Loss caused to the borrower by the early return', 'Benefit actually derived from the loan'], [[rupees(loss), rupees(benefit)]])],
      ),
      conventions: [ACT, WHOLE],
      hints: ['A free lender may recall the goods at any time, but Section 159 adds a condition.', 'Compare the loss with the benefit actually derived.'],
      working: [{ title: 'Excess of loss over benefit', text: excess ? `${rupees(loss)} - ${rupees(benefit)} = ${rupees(answer)}` : `The loss of ${rupees(loss)} does not exceed the benefit of ${rupees(benefit)}, so nothing is payable.` }],
      explanation: `Under Section 159 the lender must indemnify the borrower only for the amount by which the loss exceeds the benefit actually derived: ${amt(answer)}.`,
      correct: amt(answer),
      errors,
    });
  },
  verify(q) {
    const [loss, benefit] = (q.prompt.tables?.[0]?.rows[0] ?? []).map((c) => rupeesIn(c)[0] ?? NaN);
    if (loss === undefined || benefit === undefined || !q.prompt.text.includes(RECALL_MARK)) return false;
    return q.conventions.includes(ACT) && mcqOk(q, amt(Math.max(loss - benefit, 0)));
  },
};

// ---------------------------------------------------------------- c5: finder of goods

export const FINDER: TfEntry[] = [
  tf('as-bailee', true, 'A person who finds goods belonging to another and takes them into custody has the same responsibility as a bailee.', 'Section 71 subjects the finder of goods to the same responsibility as a bailee.', 'Thought a finder owes the owner nothing.', 'Section 71 makes the finder answerable as a bailee.'),
  tf('retain', true, 'A finder cannot sue the owner for trouble and expense voluntarily incurred, but may keep the goods until compensated for them.', 'Section 168 denies the suit but allows the finder to retain the goods against the owner until compensation is received.', 'Thought the finder has either a suit or nothing.', 'Section 168 gives retention in place of a suit.'),
  tf('reward', true, 'A finder may sue for a specific reward the owner has offered for the return of the goods.', 'Section 168 lets the finder sue for the reward and retain the goods until it is received.', 'Thought a finder can never sue the owner.', 'A specific reward can be sued for.'),
  tf('perishing', true, 'A finder may sell a lost thing that is commonly on sale if it is in danger of perishing and the owner cannot with reasonable diligence be found.', 'Section 169 allows sale in that case, and also where the thing is in danger of losing the greater part of its value.', 'Thought a finder can never sell.', 'Section 169 gives a limited power of sale.'),
  tf('two-thirds', true, 'A finder may sell a lost thing that is commonly on sale if the owner refuses on demand to pay the finder’s lawful charges and those charges amount to two-thirds of its value.', 'Section 169 allows sale where the owner cannot be found or refuses on demand to pay, and the lawful charges amount to two-thirds of the value of the thing.', 'Thought a finder can never sell.', 'Section 169 gives a limited power of sale.'),
  tf('sue-expenses', false, 'A finder can sue the owner to recover expenses voluntarily incurred in looking after the goods and tracing the owner.', 'Section 168 says the finder has no right to sue for such compensation, though the finder may retain the goods until it is received.', 'Treated the right to retain as a right to sue.', 'Section 168 allows retention, not a suit, for such expenses.'),
  tf('owner-after-time', false, 'A finder who has kept goods for a year becomes their owner.', 'A finder holds with the responsibility of a bailee under Section 71, and no length of keeping makes the finder owner under the Act.', 'Thought ownership passes with time.', 'The finder’s rights are only those in Sections 168 and 169.'),
  tf('sell-at-once', false, 'A finder may sell any lost thing as soon as it is found.', 'Section 169 allows sale only if the owner cannot be found or refuses to pay, and the thing is in danger of perishing or the charges amount to two-thirds of its value.', 'Ignored the conditions for sale.', 'Both limbs of Section 169 must be met.'),
  tf('must-return', false, 'A finder must hand the goods back as soon as the owner appears, even if the owner has not paid the finder’s lawful charges.', 'Section 168 lets the finder retain the goods against the owner until compensation is received.', 'Overlooked the right to retain.', 'The finder may keep the goods until paid.'),
  tf('reward-no-retain', false, 'A finder who is owed a reward offered by the owner may sue for it but may not keep the goods until it is paid.', 'Section 168 lets the finder both sue for the specific reward and retain the goods until it is received.', 'Thought the two rights exclude each other.', 'Section 168 gives both.'),
];

export const tfFinderTemplate = bankTf({
  id: 'L09.tf-finder',
  conceptId: 'c5',
  difficulty: 'medium',
  entries: FINDER,
  key: keyOf(FINDER, ['as-bailee', 'retain', 'reward', 'perishing', 'two-thirds']),
  version: 2,
  hints: ['Section 71 sets the finder’s responsibility.', 'Section 168 deals with retention and reward; Section 169 with sale.'],
});

export const FINDER_GOODS = ['a bicycle', 'a sewing machine', 'a laptop computer', 'a portable generator', 'a music system'] as const;
export const FINDER_PERISHABLE = 'a consignment of ripe mangoes';
export const SPOILING = 'The goods will spoil within days.';
export const OWNER_LOST = 'After reasonable efforts the owner cannot be found.';
export const OWNER_REFUSED = 'The owner has been found and, on demand, refuses to pay these charges.';
export const OWNER_READY = 'The owner has been found and offers to pay these charges in full.';
const FINDER_ASK = 'May the finder sell the thing?';

export const SALE_YES = 'May sell';
export const SALE_NO = 'May not sell';

export const mcqFinderSellTemplate: Template<McqQuestion> = {
  ...meta('L09.mcq-finder-sell', 'c5', 'mcq', 'complex', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const value = rng.step(6000, 36000, 3000) * 2;
    const shape = rng.pick(['high-lost', 'high-refused', 'low-lost', 'low-perishing', 'high-ready'] as const);
    const perishing = shape === 'low-perishing';
    let charges: number;
    if (shape === 'low-lost') charges = (value * 7) / 12;
    else if (perishing) charges = value / rng.pick([3, 6]);
    else charges = rng.bool() ? (value * 3) / 4 : (value * 5) / 6;
    const owner = shape === 'high-refused' ? OWNER_REFUSED : shape === 'high-ready' ? OWNER_READY : OWNER_LOST;
    const goods = perishing ? FINDER_PERISHABLE : rng.pick(FINDER_GOODS);
    const sentence = `${v.q} found ${goods}, a thing commonly on sale, and has run up lawful charges in keeping it and tracing its owner.${perishing ? ` ${SPOILING}` : ''} ${owner}`;
    const twoThirds = rupees((value * 2) / 3);
    let correct: string;
    let rule: string;
    let errors: CommonError<string>[];
    if (shape === 'high-ready') {
      correct = `${SALE_NO}: the owner has been found and offers to pay the charges`;
      rule = `The charges are above two-thirds of the value (${twoThirds}), but Section 169 first needs an owner who cannot be found or who refuses to pay, and this owner is ready to pay.`;
      errors = [
        err(`${SALE_YES}: the charges exceed two-thirds of the value`, 'Looked only at the charges.', 'Section 169 also needs an owner who cannot be found or who refuses to pay.', true),
        err(`${SALE_YES}: the finder may retain the thing and so may sell it`, 'Treated the right to retain as a right to sell.', 'Section 168 lets the finder keep the thing until paid, not sell it.'),
        err(`${SALE_YES}: any finder may sell once expenses are incurred`, 'Ignored the conditions for sale.', 'Section 169 gives only a limited power of sale.'),
      ];
    } else if (shape === 'low-lost') {
      correct = `${SALE_NO}: the charges are below two-thirds of the value and the thing is not perishing`;
      rule = `The owner cannot be found, but neither ground of sale in Section 169 is met: the thing is not perishing and the charges are below two-thirds of the value (${twoThirds}).`;
      errors = [
        err(`${SALE_YES}: the owner cannot be found`, 'Stopped at the first condition.', 'Section 169 also needs danger of perishing or charges of two-thirds of the value.', true),
        err(`${SALE_YES}: the charges exceed one-half of the value`, 'Used the wrong fraction.', 'The figure in Section 169 is two-thirds.'),
        err(`${SALE_YES}: a finder may sell after keeping a thing for some time`, 'Thought time alone allows sale.', 'Section 169 sets no such ground.'),
      ];
    } else if (perishing) {
      correct = `${SALE_YES}: the thing is in danger of perishing and the owner cannot be found`;
      rule = 'Section 169 allows sale where the owner cannot be found and the thing is in danger of perishing, whatever the charges come to.';
      errors = [
        err(`${SALE_NO}: the charges are below two-thirds of the value`, 'Thought the charges test must be met in every case.', 'Danger of perishing is a separate ground of sale.', true),
        err(`${SALE_NO}: a finder holds as a bailee and can never sell`, 'Overlooked Section 169.', 'Section 169 gives a limited power of sale.'),
        err(`${SALE_NO}: a court order is needed before any sale`, 'Added a condition.', 'Section 169 does not ask for a court order.'),
      ];
    } else {
      correct = shape === 'high-refused' ? `${SALE_YES}: the owner refuses to pay and the charges are above two-thirds of the value` : `${SALE_YES}: the owner cannot be found and the charges are above two-thirds of the value`;
      rule = `Section 169 allows sale where the owner cannot be found or refuses on demand to pay, and the lawful charges amount to two-thirds of the value of the thing. Two-thirds of the value here is ${twoThirds}, and the charges are above it.`;
      errors = [
        err(`${SALE_NO}: a finder holds as a bailee and can never sell`, 'Overlooked Section 169.', 'Section 169 gives a limited power of sale.', true),
        err(`${SALE_NO}: the charges must equal the whole value`, 'Used the wrong measure.', 'The figure in Section 169 is two-thirds of the value.'),
        err(`${SALE_NO}: the finder may only keep the thing until paid`, 'Stopped at Section 168.', 'Section 169 adds a power of sale in these conditions.'),
      ];
    }
    return mcqBody(rng, {
      prompt: rich(`${sentence}\n\n${FINDER_ASK}`, [table(['Value of the thing', 'Finder’s lawful charges'], [[rupees(value), rupees(charges)]])]),
      conventions: [ACT, WHOLE],
      hints: ['Section 169 has two steps: is the owner unavailable or refusing, and is there a ground of sale?', 'The grounds are danger of perishing or of losing the greater part of its value, or charges of two-thirds of the value.'],
      working: [{ title: 'Apply Section 169', text: rule }],
      explanation: rule,
      correct,
      errors,
    });
  },
  verify(q) {
    const [value, charges] = (q.prompt.tables?.[0]?.rows[0] ?? []).map((c) => rupeesIn(c)[0] ?? NaN);
    const text = q.prompt.text;
    if (value === undefined || charges === undefined || !text.endsWith(FINDER_ASK) || !q.conventions.includes(ACT)) return false;
    const gate = text.includes(OWNER_LOST) || text.includes(OWNER_REFUSED);
    const ground = text.includes(SPOILING) || 3 * charges > 2 * value;
    const shown = optionText(q, q.answer);
    return shown.startsWith(gate && ground ? `${SALE_YES}:` : `${SALE_NO}:`) && mcqOk(q, shown);
  },
};

// ---------------------------------------------------------------- c6: lien

export const LIEN: TfEntry[] = [
  tf('particular', true, 'A bailee who has rendered a service involving labour or skill on the goods bailed may, in the absence of a contract to the contrary, retain them until paid for that service.', 'Section 170 gives this particular lien.', 'Thought a bailee must always hand the goods back first.', 'Section 170 lets the bailee hold them until paid.'),
  tf('general', true, 'Bankers, factors, wharfingers, attorneys of a High Court and policy-brokers may retain goods bailed to them as security for a general balance of account.', 'Section 171 gives these persons a general lien, in the absence of a contract to the contrary.', 'Thought a lien only ever covers the goods worked on.', 'Section 171 extends to a general balance of account.'),
  tf('express', true, 'A bailee outside the classes named in Section 171 can have a general lien only by an express contract.', 'Section 171 says no other persons may retain goods for a general balance unless there is an express contract to that effect.', 'Thought every bailee has a general lien.', 'Other bailees need an express contract.'),
  tf('those-goods', true, 'A particular lien attaches only to the goods on which the labour or skill was spent.', 'Section 170 lets the bailee retain "such goods", meaning those on which the service was rendered.', 'Treated a particular lien as covering all the customer’s goods.', 'A general balance needs a general lien.'),
  tf('possession', true, 'A bailee who voluntarily gives up possession of the goods loses the lien on them.', 'A lien is only a right to retain, so it depends on the bailee keeping possession.', 'Thought a lien follows the goods.', 'There is nothing to retain once possession is given up.'),
  tf('old-bill', false, 'A tailor may keep a customer’s newly stitched suit until the customer pays an old unpaid bill for earlier work, there being no agreement to that effect.', 'Section 170 covers only the service on the goods retained, and a tailor has no general lien under Section 171 without an express contract.', 'Treated a particular lien as a general one.', 'A tailor is not one of the persons named in Section 171.'),
  tf('all-bailees', false, 'Every bailee has a general lien on the goods bailed.', 'Section 171 limits the general lien to bankers, factors, wharfingers, attorneys of a High Court and policy-brokers, unless there is an express contract.', 'Thought every bailee has a general lien.', 'Section 171 names the classes.'),
  tf('no-labour', false, 'A bailee who merely keeps goods safe, spending no labour or skill on them, has a particular lien under Section 170.', 'Section 170 needs a service involving the exercise of labour or skill in respect of the goods bailed.', 'Left out the need for labour or skill.', 'Section 170 turns on such a service.'),
  tf('cannot-exclude', false, 'A lien cannot be excluded by the contract between the parties.', 'Sections 170 and 171 give a lien only "in the absence of a contract to the contrary".', 'Treated a lien as beyond agreement.', 'The parties may contract out of it.'),
  tf('sell', false, 'A lien under Section 170 lets the bailee sell the goods if payment is delayed.', 'Section 170 gives only a right to retain the goods until payment, not a right to sell them.', 'Confused a lien with a pawnee’s right of sale.', 'A lien is a right to retain.'),
];

export const tfLienTemplate = bankTf({
  id: 'L09.tf-lien',
  conceptId: 'c6',
  difficulty: 'easy',
  entries: LIEN,
  key: keyOf(LIEN, ['particular', 'general', 'express', 'those-goods', 'possession']),
  hints: ['Section 170 is the particular lien; Section 171 is the general lien.', 'Who may hold goods for a general balance?'],
});

export const PARTICULAR = 'A particular lien, for the charge on these goods only';
export const GENERAL = 'A general lien, for the whole balance of account';
export const NO_LIEN = 'No lien at all';
export const RETAINER = 'A pawnee’s right of retainer';

const pOf = (mistake: string, why: string, key?: true) => err(PARTICULAR, mistake, why, key);
const gOf = (mistake: string, why: string, key?: true) => err(GENERAL, mistake, why, key);
const nOf = (mistake: string, why: string) => err(NO_LIEN, mistake, why);
const rOf = (why: string) => err(RETAINER, 'Took the goods to be held under a pledge.', why);

export const LIEN_TYPE: McqScenario[] = [
  {
    id: 'tailor',
    text: '{p} gave {q}, a tailor, cloth to stitch into a suit. The suit is ready and the stitching charge is unpaid.',
    answer: PARTICULAR,
    wrong: [gOf('Treated every lien as general.', 'A tailor is not named in Section 171.', true), nOf('Thought a tailor must hand the suit over first.', 'Section 170 lets the tailor keep it until paid.'), rOf('The cloth was given for stitching, not as security for a debt.')],
    rule: 'Section 170: the tailor has spent labour and skill on the goods bailed and may retain them until paid.',
  },
  {
    id: 'jeweller',
    text: '{p} left a necklace with {q}, a jeweller, to have its stones reset. The work is done and the charge is unpaid.',
    answer: PARTICULAR,
    wrong: [gOf('Treated every lien as general.', 'A jeweller is not named in Section 171.', true), nOf('Thought a jeweller has no right to hold the work.', 'Section 170 covers any bailee who has spent labour or skill.'), rOf('The necklace was left for work, not as security for a debt.')],
    rule: 'Section 170: skill was spent on the necklace, so the jeweller may retain it until paid.',
  },
  {
    id: 'mechanic',
    text: '{p} left a motorcycle at {co} Garage for an engine overhaul. The overhaul is done and the bill is unpaid.',
    answer: PARTICULAR,
    wrong: [gOf('Treated every lien as general.', 'A garage is not named in Section 171.', true), nOf('Thought a garage must release the vehicle first.', 'Section 170 lets it hold the vehicle until paid.'), rOf('The motorcycle was left for repair, not as security for a debt.')],
    rule: 'Section 170: labour and skill were spent on the motorcycle, so the garage may retain it until paid.',
  },
  {
    id: 'factor',
    text: '{co} Commission Agents, a factor, holds cotton bales sent by {p} for sale. {p} owes the firm commission on earlier, unconnected sales.',
    answer: GENERAL,
    wrong: [pOf('Limited the factor to charges on these bales.', 'Section 171 names factors, so the lien covers the general balance.', true), nOf('Thought the bales must go back.', 'A factor may hold them for the balance.'), rOf('The bales were sent for sale, not as security for a debt.')],
    rule: 'Section 171 gives a factor a general lien, so the goods may be retained for the general balance of account.',
  },
  {
    id: 'wharfinger',
    text: '{co} Wharves, a wharfinger, holds sacks of sugar landed by {p}. {p} still owes wharf charges on three earlier consignments.',
    answer: GENERAL,
    wrong: [pOf('Limited the wharfinger to charges on these sacks.', 'Section 171 names wharfingers.', true), nOf('Thought the sacks must be released.', 'A wharfinger may hold them for the balance.'), rOf('The sacks were landed for storage, not as security for a debt.')],
    rule: 'Section 171 gives a wharfinger a general lien, so the goods may be retained for the general balance of account.',
  },
  {
    id: 'broker',
    text: '{q}, a policy-broker, holds a marine insurance policy of {p}. {p} owes {q} premium advanced on other policies.',
    answer: GENERAL,
    wrong: [pOf('Limited the broker to the amount on this policy.', 'Section 171 names policy-brokers.', true), nOf('Thought a broker has no lien.', 'Section 171 names policy-brokers.'), rOf('The policy is held for broking, not as security for a debt.')],
    rule: 'Section 171 gives a policy-broker a general lien, so the policy may be retained for the general balance of account.',
  },
  {
    id: 'banker',
    text: '{p} owes {co} Bank on an unsecured loan. {p} later pledged jewellery to the bank for a second loan, and has repaid that second loan in full.',
    answer: GENERAL,
    wrong: [pOf('Limited the bank to the loan the jewellery secured.', 'Section 171 names bankers, so the lien covers the general balance.', true), nOf('Thought the jewellery must go back once the second loan is repaid.', 'A banker may hold it for the balance.'), err(RETAINER, 'Stopped at the rights of a pawnee.', 'That right covers the debt the goods were pledged for, which is repaid; the bank relies on Section 171.')],
    rule: 'Section 171 gives a banker a general lien, so the jewellery may be retained for the general balance of account.',
  },
  {
    id: 'neighbour',
    text: '{p} left a sofa with {q}, a neighbour, for a month for an agreed monthly charge. {q} spent no labour or skill on it, and the charge is unpaid.',
    answer: NO_LIEN,
    wrong: [pOf('Left out the need for labour or skill.', 'Section 170 needs a service of labour or skill on the goods.', true), gOf('Treated every bailee as having a general lien.', 'A neighbour is not named in Section 171.'), rOf('The sofa was left for keeping, not as security for a debt.')],
    rule: 'Section 170 needs a service of labour or skill and Section 171 names particular classes, so {q} has no lien and only a claim for the charge.',
  },
];

export const mcqLienTypeTemplate = bankMcq({
  id: 'L09.mcq-lien-type',
  conceptId: 'c6',
  difficulty: 'easy',
  ask: 'What right to retain the goods does the person holding them have, there being no special contract?',
  scenarios: LIEN_TYPE,
  key: { tailor: PARTICULAR, jeweller: PARTICULAR, mechanic: PARTICULAR, factor: GENERAL, wharfinger: GENERAL, broker: GENERAL, banker: GENERAL, neighbour: NO_LIEN },
  hints: ['Is the holder a banker, factor, wharfinger, attorney of a High Court or policy-broker?', 'If not, was labour or skill spent on these goods?'],
  version: 2,
});

export const bailmentTemplates: Template[] = [
  tfEssentialsTemplate,
  mcqIsBailmentTemplate,
  tfBailorTemplate,
  mcqBailorLiableTemplate,
  tfBaileeTemplate,
  mcqWhoBearsTemplate,
  tfGratuitousTemplate,
  mcqRecallTemplate,
  tfFinderTemplate,
  mcqFinderSellTemplate,
  tfLienTemplate,
  mcqLienTypeTemplate,
];
