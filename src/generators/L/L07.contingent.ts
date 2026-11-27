/**
 * L07 contingent contracts (Sections 31 to 36, with Section 30 for wagers): what makes a contract
 * contingent (c1), when it can be enforced (c2) and how it differs from a wager (c3).
 */
import type { LongQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, bankMcq, bankTf, caseTemplate, err, eventSet, fill, meta, pickVars, readBack, type Body, type LawCase, type McqScenario, type SetEvent, type TfEntry } from './L07.shared';

// ---------------------------------------------------------------- c1: true/false on the essentials

export const ESSENTIALS: TfEntry[] = [
  { id: 'definition', text: 'A contingent contract is a contract to do or not to do something if some event, collateral to the contract, does or does not happen.', answer: true, reason: 'Section 31 gives this meaning to a contingent contract.', mistake: 'Thought a contingent contract is something other than this.', why: 'This is what Section 31 says.' },
  { id: 'insurance', text: 'A contract of insurance against fire is a contingent contract.', answer: true, reason: 'The insurer’s promise to pay depends on an uncertain event collateral to the contract, the fire, so it falls within Section 31.', mistake: 'Took a premium paid in advance to make the contract unconditional.', why: 'The premium is paid either way, but the insurer pays only if the fire happens.' },
  { id: 'certain-date', text: 'A promise to pay a fixed sum on a stated calendar date is not a contingent contract.', answer: true, reason: 'The date is bound to arrive, so performance does not depend on an uncertain event and Section 31 does not apply.', mistake: 'Treated any future date as a contingency.', why: 'Section 31 needs an event that may or may not happen.' },
  { id: 'collateral', text: 'A buyer’s promise to pay for goods when the seller delivers them is not a contingent contract.', answer: true, reason: 'Delivery is the seller’s own promise under the contract, not an event collateral to it, so Section 31 is not met.', mistake: 'Treated the other party’s performance as a collateral event.', why: 'A collateral event stands apart from the promises the parties exchange.' },
  { id: 'indemnity', text: 'Contracts of insurance, indemnity and guarantee are all contingent contracts.', answer: true, reason: 'In each of them the promise to pay depends on an uncertain event collateral to the contract, so each falls within Section 31.', mistake: 'Limited contingent contracts to insurance.', why: 'Indemnity and guarantee depend on a collateral event too.' },
  { id: 'partly-will', text: 'An event that lies partly within the will of the promisor can still support a contingent contract, so long as it does not rest on that will alone.', answer: true, reason: 'Only an event at the mere will of the promisor is ruled out; an event that also depends on something outside that will remains contingent.', mistake: 'Ruled out every event the promisor can influence.', why: 'The bar is on the mere will of the promisor.' },
  { id: 'precedent', text: 'The condition in a contingent contract may be a condition precedent or a condition subsequent.', answer: true, reason: 'Performance may depend on an event happening or not happening, and the condition may be either precedent or subsequent.', mistake: 'Allowed only one kind of condition.', why: 'Either kind can make a contract contingent.' },
  { id: 'void-until', text: 'A contingent contract is void until the event happens.', answer: false, reason: 'A contingent contract is a valid contract from the start; under Section 32 only its enforcement waits for the event.', mistake: 'Confused waiting for enforcement with being void.', why: 'The contract exists from the day it is made.' },
  { id: 'mere-will', text: 'A promise to pay if the promisor feels like paying is a contingent contract.', answer: false, reason: 'An event that lies at the mere will of the promisor is no real contingency, because the promisor has bound itself to nothing.', mistake: 'Treated the promisor’s own wish as a collateral event.', why: 'The event must be outside the mere will of the promisor.' },
  { id: 'writing', text: 'A contingent contract is valid only if it is in writing.', answer: false, reason: 'Sections 31 to 36 lay down no requirement of form, so a contingent contract may be oral or written.', mistake: 'Added a requirement of writing.', why: 'The Act asks for no writing here.' },
  { id: 'routine', text: 'A sale that depends on an official permission granted as a matter of course once the formalities are met is a contingent contract.', answer: false, reason: 'A permission that is almost a certainty is not an uncertain event, so the contract is not contingent.', mistake: 'Treated every permission as uncertain.', why: 'The event must be truly uncertain.' },
  { id: 'reciprocal', text: 'A contingent contract must contain reciprocal promises.', answer: false, reason: 'A contingent contract may or may not contain reciprocal promises; it is the wager that consists of them.', mistake: 'Carried a feature of a wager across.', why: 'An insurer’s single promise to pay on a fire is enough.' },
  { id: 'own-act', text: 'A promise to pay a mechanic if the mechanic repairs the promisor’s car is a contingent contract.', answer: false, reason: 'The repair is the performance promised and the consideration for the payment, not a collateral event.', mistake: 'Treated the other party’s own performance as a collateral event.', why: 'A collateral event is neither a promised performance nor the consideration.' },
  { id: 'certain-event', text: 'The event on which a contingent contract depends must be one that is sure to happen.', answer: false, reason: 'Under Sections 31 and 32 the event must be uncertain; an event sure to happen leaves nothing contingent.', mistake: 'Reversed the need for uncertainty.', why: 'Uncertainty is what makes the contract contingent.' },
];

const ESSENTIALS_KEY: Record<string, boolean> = { definition: true, insurance: true, 'certain-date': true, collateral: true, indemnity: true, 'partly-will': true, precedent: true, 'void-until': false, 'mere-will': false, writing: false, routine: false, reciprocal: false, 'own-act': false, 'certain-event': false };

export const tfEssentialsTemplate = bankTf({
  id: 'L07.tf-essentials',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: ESSENTIALS,
  key: ESSENTIALS_KEY,
  version: 2,
  hints: ['Is performance tied to an uncertain event?', 'Does that event stand apart from the promises exchanged?'],
});

// ---------------------------------------------------------------- c1: is this a contingent contract?

const YES_LATER = 'Yes: the payment lies in the future';
const YES_WRITTEN = 'Yes: it is a clear promise made in writing';
const YES_MONEY = 'Yes: every promise to pay money later is contingent';
const noFuture = (key?: true) => err('No: a contract cannot depend on a future event', 'Thought a future event prevents a contract.', 'Section 31 exists for exactly such contracts.', key);
const noExpectation = (key?: true) => err('No: it is a mere expectation until the event happens', 'Treated the contract as not yet made.', 'The contract binds from the start; only enforcement waits.', key);
const noOutside = (key?: true) => err('No: the event is outside the control of both parties', 'Treated an outside event as fatal.', 'An event outside the parties’ control is the usual collateral event.', key);

const YES_C = 'Yes: performance depends on an uncertain event collateral to the contract';
const NO_DELIVERY = 'No: delivery is the seller’s own promise, not a collateral event';
const NO_WILL = 'No: the event lies at the mere will of the promisor';
const NO_DATE = 'No: the date is certain to arrive, so nothing is uncertain';
const NO_OWN = 'No: the event is the promised performance itself, not a collateral event';
const NO_ROUTINE = 'No: the event is almost a certainty, so nothing is truly uncertain';

export const IS_CONTINGENT: McqScenario[] = [
  {
    id: 'plan',
    text: '{a}, a developer, agrees to pay {b}, a consultant, {x} if the municipal corporation approves the layout plan of {a}’s housing project.',
    answer: YES_C,
    wrong: [noFuture(true), noExpectation(), noOutside()],
    rule: 'The corporation’s approval is uncertain and stands apart from what the parties promise each other, so Section 31 is met.',
  },
  {
    id: 'crop',
    text: '{co} Agro Insurance agrees with {a}, a farmer, to pay {x} if hail destroys {a}’s wheat crop during the season, in return for a premium paid now.',
    answer: YES_C,
    wrong: [noOutside(true), noFuture(), noExpectation()],
    rule: 'The hail may or may not come, and it is no part of the promises exchanged, so Section 31 is met.',
  },
  {
    id: 'licence',
    text: '{a} agrees to buy {b}’s printing press for {x} if the State issues {a} a licence to run a press.',
    answer: YES_C,
    wrong: [noExpectation(true), noFuture(), noOutside()],
    rule: 'The grant of the licence is uncertain and is the act of a third party, so Section 31 is met.',
  },
  {
    id: 'delivery',
    text: '{a} agrees to sell a machine to {b}, and {b} agrees to pay {x} when {a} delivers the machine.',
    answer: NO_DELIVERY,
    wrong: [err(YES_MONEY, 'Treated a later payment as contingent.', 'Payment after delivery is an ordinary exchange of promises.', true), err(YES_LATER, 'Treated a future act as a contingency.', 'The act is promised, so it is not collateral.'), err(YES_WRITTEN, 'Looked at the form of the promise.', 'Form does not make a contract contingent, and these facts do not even mention writing.')],
    rule: 'Delivery is part of what the parties promised each other, not an event collateral to the contract, so this is a conditional contract and Section 31 is not met.',
  },
  {
    id: 'will',
    text: '{a} writes to {b}, “I will pay you {x} for your scooter if I feel inclined to do so.”',
    answer: NO_WILL,
    wrong: [err(YES_WRITTEN, 'Looked at the form of the promise.', 'Writing does not supply a real contingency.', true), err(YES_LATER, 'Treated a future payment as contingent.', 'The only “event” is the promisor’s own wish.'), err(YES_MONEY, 'Treated any promise to pay later as contingent.', 'The promisor has bound itself to nothing.')],
    rule: 'A promise that depends only on the promisor’s wish binds the promisor to nothing, so there is no real contingency under Section 31.',
  },
  {
    id: 'date',
    text: '{a} borrows {x} from {b} and agrees to repay it on 31 March next.',
    answer: NO_DATE,
    wrong: [err(YES_LATER, 'Treated a future date as a contingency.', 'A date that must arrive is not an uncertain event.', true), err(YES_MONEY, 'Treated any later payment as contingent.', 'Only an uncertain event makes it contingent.'), err(YES_WRITTEN, 'Looked at the form of the promise.', 'Form has nothing to do with it, and these facts do not even mention writing.')],
    rule: 'The repayment date is bound to arrive, so performance does not depend on an uncertain event and Section 31 is not met.',
  },
  {
    id: 'own-act',
    text: '{a} agrees to pay {b}, a painter, {x} if {b} paints {a}’s office.',
    answer: NO_OWN,
    wrong: [err(YES_MONEY, 'Treated a payment for work as contingent.', 'The painting is the very work being paid for.', true), err(YES_LATER, 'Treated a future act as a contingency.', 'The act is the consideration, so it is not collateral.'), err(YES_WRITTEN, 'Looked at the form of the promise.', 'Form does not make a contract contingent, and these facts do not even mention writing.')],
    rule: 'The painting is the performance promised and the consideration for the payment, so it is not a collateral event and Section 31 is not met.',
  },
  {
    id: 'routine',
    text: '{a} agrees to sell a plot of land to {b} for {x} after getting a certificate from the district office, which is granted as a matter of course once the forms are filed.',
    answer: NO_ROUTINE,
    wrong: [err(YES_LATER, 'Treated a formality as a contingency.', 'A certificate granted as a matter of course is almost a certainty.', true), err(YES_MONEY, 'Treated any later payment as contingent.', 'Only an uncertain event makes it contingent.'), err(YES_WRITTEN, 'Looked at the form of the promise.', 'Form has nothing to do with it, and these facts do not even mention writing.')],
    rule: 'The certificate is almost a certainty, so performance does not depend on an uncertain event and Section 31 is not met.',
  },
];

export const mcqIsContingentTemplate = bankMcq({
  id: 'L07.mcq-is-contingent',
  conceptId: 'c1',
  difficulty: 'medium',
  ask: 'Is this a contingent contract?',
  scenarios: IS_CONTINGENT,
  key: { plan: YES_C, crop: YES_C, licence: YES_C, delivery: NO_DELIVERY, will: NO_WILL, date: NO_DATE, 'own-act': NO_OWN, routine: NO_ROUTINE },
  hints: ['Ask whether the event is uncertain.', 'Ask whether the event stands apart from the promises exchanged and from the promisor’s mere wish.'],
  version: 2,
});

// ---------------------------------------------------------------- c2: true/false on the rules

export const ENFORCEMENT: TfEntry[] = [
  { id: 's32-wait', text: 'A contract contingent on an uncertain future event happening cannot be enforced until that event has happened.', answer: true, reason: 'Section 32 says such a contract cannot be enforced by law unless and until the event has happened.', mistake: 'Thought the promise can be claimed early.', why: 'Section 32 makes the event a condition of enforcement.' },
  { id: 's32-void', text: 'A contract contingent on an event happening becomes void if the event becomes impossible.', answer: true, reason: 'Section 32 provides that if the event becomes impossible, the contract becomes void.', mistake: 'Thought the contract stays alive in hope.', why: 'Once the event cannot happen, nothing is left to wait for.' },
  { id: 's33', text: 'A contract contingent on an event not happening can be enforced once the happening of that event becomes impossible.', answer: true, reason: 'Section 33 allows enforcement when the happening of the event becomes impossible, and not before.', mistake: 'Treated the case like Section 32 and called it void.', why: 'Here the impossibility is the very thing that satisfies the condition.' },
  { id: 's36', text: 'An agreement contingent on an impossible event is void even if neither party knew of the impossibility when making it.', answer: true, reason: 'Section 36 makes such an agreement void whether or not the impossibility was known to the parties.', mistake: 'Made the rule depend on knowledge.', why: 'Section 36 expressly leaves knowledge out of account.' },
  { id: 's35-void', text: 'A contract contingent on a specified event happening within a fixed time becomes void if the time expires and the event has not happened.', answer: true, reason: 'Section 35 makes the contract void at the expiry of the fixed time if the event has not happened.', mistake: 'Allowed the event to happen later.', why: 'The fixed time is part of the contingency.' },
  { id: 's33-void', text: 'A contract contingent on an event not happening becomes void if the event happens.', answer: true, reason: 'Such a contract can be enforced only if the happening of the event becomes impossible, so once the event has happened the contract becomes void.', mistake: 'Thought the contract survives the event.', why: 'The condition can no longer be met.' },
  { id: 's35-early-void', text: 'A contract contingent on an event happening within a fixed time becomes void if the event becomes impossible before the time expires.', answer: true, reason: 'Section 35 makes the contract void if, before the time fixed, the event becomes impossible.', mistake: 'Waited for the time to run out.', why: 'Nothing is left to wait for.' },
  { id: 's33-now', text: 'A contract contingent on an event not happening can be enforced at once, because the event has not happened so far.', answer: false, reason: 'Under Section 33 it can be enforced only when the happening of the event becomes impossible, and not before.', mistake: 'Took “not yet happened” for “will not happen”.', why: 'The event might still happen, so the condition is not yet met.' },
  { id: 's36-known', text: 'An agreement contingent on an impossible event is void only if the parties knew it was impossible.', answer: false, reason: 'Section 36 makes it void whether the impossibility is known to the parties or not.', mistake: 'Added a condition of knowledge.', why: 'Section 36 expressly leaves knowledge out of account.' },
  { id: 's35-before', text: 'A contract contingent on an event not happening within a fixed time can never be enforced before that time expires.', answer: false, reason: 'Section 35 allows enforcement before the fixed time expires if it becomes certain that the event will not happen.', mistake: 'Missed the second limb of the rule.', why: 'Certainty that the event will not happen is enough.' },
  { id: 's36-later', text: 'An agreement is void from the start under Section 36 if the event becomes impossible after the agreement is made.', answer: false, reason: 'Section 36 deals with an event already impossible; an event that becomes impossible later makes the contract void at that point under Section 32.', mistake: 'Treated later impossibility as impossibility from the start.', why: 'The contract was good until the event became impossible.' },
  { id: 's34-death', text: 'Where a contract depends on how a living person will act at an unspecified time, the event becomes impossible only on that person’s death.', answer: false, reason: 'Under Section 34 the event is deemed impossible as soon as the person does anything that makes it impossible to act so within any definite time, or otherwise than under further contingencies.', mistake: 'Waited for death alone.', why: 'Section 34 looks at the person’s conduct, and a later turn of events is ignored.' },
];

const ENFORCEMENT_KEY: Record<string, boolean> = { 's32-wait': true, 's32-void': true, s33: true, s36: true, 's35-void': true, 's33-void': true, 's35-early-void': true, 's33-now': false, 's36-known': false, 's35-before': false, 's36-later': false, 's34-death': false };

export const tfEnforcementTemplate = bankTf({
  id: 'L07.tf-enforcement',
  conceptId: 'c2',
  difficulty: 'medium',
  entries: ENFORCEMENT,
  key: ENFORCEMENT_KEY,
  hints: ['Does the contract depend on the event happening or on its not happening?', 'Is a time fixed?'],
  version: 2,
});

// ---------------------------------------------------------------- c2: position of the contract now

export const NOW = 'It can be enforced now';
export const WAIT = 'It cannot be enforced yet, but it stands';
export const VOID = 'It has become void';
export const VOID0 = 'It was void from the start';

export const POSITION: McqScenario[] = [
  {
    id: 's32-happened',
    text: '{a} agreed to buy {b}’s tractor for {x} if {b} is transferred out of Nashik. The transfer order has now been issued.',
    answer: NOW,
    wrong: [err(WAIT, 'Thought something more must happen.', 'The event has happened, so Section 32 no longer holds the contract back.', true), err(VOID, 'Treated the transfer as ending the contract.', 'The transfer is what the contract was waiting for.'), err(VOID0, 'Thought a future event spoils a contract.', 'A contingent contract is valid from the start.')],
    rule: 'Under Section 32 the contract can be enforced once the uncertain event has happened, and it has.',
  },
  {
    id: 's32-waiting',
    text: '{a} agreed to pay {b} {x} if {b}’s design wins the State award. The judges have not yet announced the result.',
    answer: WAIT,
    wrong: [err(NOW, 'Claimed the money before the event.', 'Section 32 bars enforcement until the event has happened.', true), err(VOID, 'Treated waiting as failure.', 'The event can still happen.'), err(VOID0, 'Thought a future event spoils a contract.', 'A contingent contract is valid from the start.')],
    rule: 'Under Section 32 the contract cannot be enforced unless and until the event has happened, and the result is still awaited.',
  },
  {
    id: 's32-impossible',
    text: '{a} agreed to pay {b} {x} if the {co} Museum buys the painting owned by {c}. The painting has since been destroyed in a fire.',
    answer: VOID,
    wrong: [err(VOID0, 'Treated later impossibility as impossibility from the start.', 'The event was possible when the contract was made, so Section 36 does not apply.', true), err(WAIT, 'Kept the contract alive in hope.', 'The event can never happen now.'), err(NOW, 'Applied the rule for an event not happening.', 'This contract depends on the event happening.')],
    rule: 'Under Section 32 a contract contingent on an event happening becomes void when the event becomes impossible, and the museum can no longer buy the painting.',
  },
  {
    id: 's33-impossible',
    text: '{a} agreed to pay {b} {x} if the annual fair is not held again on the Rampur ground. The ground has now been taken over for a highway, so no fair can ever be held there.',
    answer: NOW,
    wrong: [err(VOID, 'Applied Section 32 to an event not happening.', 'Section 33 makes the impossibility the trigger for enforcement.', true), err(WAIT, 'Waited for a further event.', 'It is now impossible for the fair to be held there.'), err(VOID0, 'Treated the event as impossible from the start.', 'The fair could have been held when the contract was made.')],
    rule: 'Under Section 33 a contract contingent on an event not happening can be enforced when the happening of the event becomes impossible, and it now has.',
  },
  {
    id: 's33-early',
    text: '{a} agreed to pay {b} {x} if the Rampur fair is not held again. This year the organisers have postponed the fair and made no further decision.',
    answer: WAIT,
    wrong: [err(NOW, 'Took “not yet held” for “will not be held”.', 'Section 33 allows enforcement only when holding the fair becomes impossible.', true), err(VOID, 'Treated the postponement as impossibility.', 'The fair can still be held.'), err(VOID0, 'Thought a future event spoils a contract.', 'A contingent contract is valid from the start.')],
    rule: 'Under Section 33 the contract can be enforced when the happening of the event becomes impossible, and not before; a postponement does not make the fair impossible.',
  },
  {
    id: 's33-happened',
    text: '{a} agreed to pay {b} {x} if the Rampur fair is not held again. The fair was held again this winter.',
    answer: VOID,
    wrong: [err(WAIT, 'Kept the contract alive after the event.', 'The event has happened, so its happening can never become impossible.', true), err(NOW, 'Treated the event as meeting the condition.', 'The promise was for the fair not being held.'), err(VOID0, 'Dated the failure back to the start.', 'The contract was good until the fair was held.')],
    rule: 'A contract contingent on an event not happening can be enforced under Section 33 only if the happening of the event becomes impossible, so it becomes void once the event has happened.',
  },
  {
    id: 's35-expired',
    text: '{a} agreed to pay {b} {x} if the new bridge opens by 31 March. That date has passed and the bridge is still unfinished, though it is expected to open in May.',
    answer: VOID,
    wrong: [err(WAIT, 'Allowed the event to happen after the time fixed.', 'Section 35 ends the contract when the time expires.', true), err(NOW, 'Treated the failure as satisfying the contract.', 'The contract needs the bridge to open in time.'), err(VOID0, 'Dated the failure back to the start.', 'The contract was good until the time expired.')],
    rule: 'Under Section 35 a contract contingent on an event happening within a fixed time becomes void if the event has not happened when the time expires.',
  },
  {
    id: 's35-not-happening',
    text: '{a} agreed to pay {b} {x} if no strike takes place at the {co} Mills before 31 March. That date has passed with no strike.',
    answer: NOW,
    wrong: [err(VOID, 'Applied the first limb of Section 35 to the second.', 'Here the event not happening within the time is the condition itself.', true), err(WAIT, 'Kept waiting after the time had expired.', 'The time fixed has run out and the condition is met.'), err(VOID0, 'Thought a future event spoils a contract.', 'A contingent contract is valid from the start.')],
    rule: 'Under Section 35 a contract contingent on an event not happening within a fixed time may be enforced when the time has expired and the event has not happened.',
  },
  {
    id: 's35-impossible-early',
    text: '{a} agreed to pay {b} {x} if the old {co} ferry returns to service by 31 March. In January the ferry sank beyond repair.',
    answer: VOID,
    wrong: [err(WAIT, 'Waited for the date.', 'The event has already become impossible.', true), err(NOW, 'Treated the loss of the ferry as meeting the condition.', 'The contract needs the ferry to return.'), err(VOID0, 'Dated the failure back to the start.', 'The ferry could have returned when the contract was made.')],
    rule: 'Under Section 35 a contract contingent on an event happening within a fixed time becomes void if, before the time fixed, the event becomes impossible.',
  },
  {
    id: 's35-certain-early',
    text: '{a} agreed to pay {b} {x} if the old {co} ferry does not return to service by 31 March. In January the ferry sank beyond repair.',
    answer: NOW,
    wrong: [err(WAIT, 'Waited for the date.', 'It is already certain that the ferry will not return.', true), err(VOID, 'Applied the first limb of Section 35 to the second.', 'Here the event not happening is the condition itself.'), err(VOID0, 'Dated the failure back to the start.', 'The ferry could have returned when the contract was made.')],
    rule: 'Under Section 35 a contract contingent on an event not happening within a fixed time may be enforced before the time expires if it becomes certain that the event will not happen.',
  },
  {
    id: 's34',
    text: '{a} promised to lend {b} {x} if {c} sells the Nashik orchard to {b}. No date was fixed. {c} has now sold the orchard to {d} by a registered deed, though {d} may some day resell it.',
    answer: VOID,
    wrong: [err(WAIT, 'Relied on the chance of a resale.', 'Section 34 ignores further contingencies such as a resale by the new owner.', true), err(NOW, 'Treated the sale to someone else as the event.', 'The event was a sale to the borrower.'), err(VOID0, 'Treated the event as impossible from the start.', 'The sale was possible when the contract was made.')],
    rule: 'Under Section 34 the sale is deemed impossible once it could happen only under further contingencies, and under Section 32 the contract then becomes void.',
  },
  {
    id: 's36',
    text: '{a} agreed to pay {b} {x} if {c} signs the partnership deed. Unknown to both of them, {c} had died the day before they agreed.',
    answer: VOID0,
    wrong: [err(VOID, 'Treated it as later impossibility.', 'The event was already impossible when the agreement was made, so Section 36 applies.', true), err(WAIT, 'Relied on the parties not knowing.', 'Section 36 makes knowledge irrelevant.'), err(NOW, 'Treated the promise as unconditional.', 'The event has not happened and cannot happen.')],
    rule: 'Under Section 36 an agreement contingent on an impossible event is void, whether or not the parties knew of the impossibility.',
  },
  {
    id: 's36-nature',
    text: '{a} agreed to pay {b} {x} if {b} draws a triangle with four sides.',
    answer: VOID0,
    wrong: [err(VOID, 'Treated it as later impossibility.', 'The event was impossible from the day of the agreement, so Section 36 applies.', true), err(WAIT, 'Kept the agreement alive in hope.', 'The event can never happen.'), err(NOW, 'Treated the promise as unconditional.', 'The event has not happened and cannot happen.')],
    rule: 'Under Section 36 an agreement contingent on an event that is impossible in itself is void from the start.',
  },
];

export const mcqPositionTemplate = bankMcq({
  id: 'L07.mcq-enforce-when',
  conceptId: 'c2',
  difficulty: 'medium',
  ask: 'What is the position of this contract now?',
  scenarios: POSITION,
  key: { 's32-happened': NOW, 's32-waiting': WAIT, 's32-impossible': VOID, 's33-impossible': NOW, 's33-early': WAIT, 's33-happened': VOID, 's35-expired': VOID, 's35-not-happening': NOW, 's35-impossible-early': VOID, 's35-certain-early': NOW, s34: VOID, s36: VOID0, 's36-nature': VOID0 },
  hints: ['First ask: does it depend on the event happening or not happening?', 'Then ask: is a time fixed, and has the event become impossible?'],
  version: 2,
});

// ---------------------------------------------------------------- c2: case set

export const EVENTS: SetEvent[] = [
  { id: 'happened', text: '{a} agreed to buy {b}’s van for {x} if {b} is posted abroad. {b} has now been posted abroad.', answer: true, reason: 'Under Section 32 the contract can be enforced once the event has happened.', mistake: 'Thought more must happen.', why: 'The event has happened.' },
  { id: 'pending', text: '{a} agreed to pay {b} {x} if the High Court allows {a}’s appeal. The appeal has been heard and judgment is reserved.', answer: false, reason: 'Under Section 32 the contract cannot be enforced unless and until the event has happened.', mistake: 'Claimed before the event.', why: 'The appeal has not yet been allowed.' },
  { id: 'none-possible', text: '{a} agreed to pay {b} {x} if the Lakeview cinema is not reopened. The cinema has been pulled down and the land sold for a road.', answer: true, reason: 'Under Section 33 the contract can be enforced when the happening of the event becomes impossible.', mistake: 'Called it void under Section 32.', why: 'This contract depends on the event not happening.' },
  { id: 'none-early', text: '{a} agreed to pay {b} {x} if the Lakeview cinema is not reopened. It has been closed for repairs for six months.', answer: false, reason: 'Under Section 33 the contract can be enforced only when reopening becomes impossible, and not before.', mistake: 'Took “not yet” for “never”.', why: 'The cinema can still reopen.' },
  { id: 'time-gone', text: '{a} agreed to pay {b} {x} if the export order arrives by 30 June. It is now July and the order has not arrived.', answer: false, reason: 'Under Section 35 the contract became void when the time expired without the event.', mistake: 'Allowed the event after the time fixed.', why: 'The time is part of the contingency.' },
  { id: 'certain-early', text: '{a} agreed to pay {b} {x} if no permit is granted to the {co} Quarry before 31 December. In August the State abolished such permits for good.', answer: true, reason: 'Under Section 35 the contract may be enforced before the time expires if it becomes certain that the event will not happen.', mistake: 'Waited for the date.', why: 'It is already certain that no permit will be granted.' },
  { id: 'further-contingency', text: '{a} agreed to pay {b} {x} if {c} sells the {co} brand to {b}. No date was fixed. {c} has sold the brand outright to {d}, who may some day sell it on.', answer: false, reason: 'Under Section 34 the event is deemed impossible once it could happen only under further contingencies, so under Section 32 the contract is void.', mistake: 'Relied on the chance of a later sale.', why: 'Section 34 ignores further contingencies.' },
  { id: 'already-dead', text: '{a} agreed to pay {b} {x} if {c} attests the deed. Unknown to both, {c} had died before they agreed.', answer: false, reason: 'Under Section 36 an agreement contingent on an impossible event is void, known or not.', mistake: 'Relied on the parties not knowing.', why: 'Section 36 makes knowledge irrelevant.' },
];

export const setEnforcementTemplate = eventSet({
  id: 'L07.set-enforcement',
  conceptId: 'c2',
  intro: 'Each of the agreements below is separate from the others, and nothing else has happened.',
  claim: (l) => `Agreement (${l}) can be enforced today by the person to whom the promise was made.`,
  events: EVENTS,
  key: { happened: true, pending: false, 'none-possible': true, 'none-early': false, 'time-gone': false, 'certain-early': true, 'further-contingency': false, 'already-dead': false },
  hints: ['Sort each agreement: event happening, event not happening, or a fixed time?', 'Then ask where it stands today.'],
  summary: 'Sections 32 to 36 decide each agreement: look at whether it depends on the event happening or not happening, whether a time is fixed, and whether the event has become impossible.',
});

// ---------------------------------------------------------------- c2: law case

export const ENFORCE_CASES: LawCase[] = [
  {
    text: '{a}, a builder, agreed to pay {b}, a land agent, {x} if the town planning authority approved {a}’s layout plan by 31 December. The authority had not approved the plan by that date. It approved the plan the following February, and {b} now claims the {x}.',
    ask: 'Can {b} enforce the agreement? What would be your answer if no date had been fixed for the approval?',
    provision: 'Under Section 35, a contingent contract to do something if a specified uncertain event happens within a fixed time becomes void if the event has not happened when the time expires. Under Section 32, a contract contingent on an uncertain future event can be enforced once that event has happened.',
    applied: 'The promise depended on approval by 31 December. That date passed without approval, and the approval in February came after the time fixed.',
    conclusion: 'The contract became void when 31 December passed, so {b} cannot enforce it.',
    variation: 'With no date fixed, the contract depends simply on the event happening, so Section 32 applies and the approval in February satisfies it.',
    variationConclusion: '{b} could enforce the agreement and recover the {x}.',
    hints: ['Is a time fixed for the event?', 'Section 35 and Section 32 answer the two limbs.'],
  },
  {
    text: '{a} promised to lend {b} {x} if {c} sold the Nashik orchard to {b}. No date was fixed. {c} has now sold the orchard to {d} by a registered deed. {b} says that {d} may resell the orchard one day, and asks {a} to treat the promise as still alive.',
    ask: 'Is the promise still alive? What would be your answer if {c} had only said that a sale to {d} was being considered?',
    provision: 'Under Section 34, where the event is the way a person will act at an unspecified time, the event is deemed impossible when that person does anything that makes it impossible to act so within any definite time, or otherwise than under further contingencies. Under Section 32, a contract becomes void if the event becomes impossible.',
    applied: 'The event was the future conduct of {c}, a living person, with no time fixed. Having sold to {d}, {c} could now sell to {b} only if {d} first resold, which is a further contingency.',
    conclusion: 'The event is deemed impossible and the contract is void, so the promise is not alive.',
    variation: 'A sale that is only being considered does nothing to make the event impossible, so under Section 32 the contract stands but cannot yet be enforced.',
    variationConclusion: 'The promise would still be alive, and {b} could enforce it once {c} sold the orchard to {b}.',
    hints: ['Whose conduct is the event, and is a time fixed?', 'Does a chance of resale keep the event possible?'],
  },
];

export const longEnforcementTemplate = caseTemplate({ id: 'L07.long-enforcement-case', conceptId: 'c2', difficulty: 'complex', cases: ENFORCE_CASES });

// ---------------------------------------------------------------- c3: wager or contingent contract?

export const WAGER = 'A wagering agreement, void under Section 30';
export const CONT = 'A contingent contract, enforceable if the event happens';
const PLAIN = 'An ordinary contract, enforceable at once';
const UNCERTAIN = 'An agreement void for uncertainty of its terms';

const notPlain = () => err(PLAIN, 'Ignored the uncertain event.', 'Nothing is payable unless the event turns out a particular way.');
const notUncertain = () => err(UNCERTAIN, 'Confused an uncertain event with uncertain terms.', 'The terms are clear; only the event is uncertain.');

export const WAGERS: McqScenario[] = [
  {
    id: 'match',
    text: '{a} and {b} agree that if the Mumbai team wins Sunday’s cricket final, {b} pays {a} {x}, and if it loses, {a} pays {b} {x}. Neither has any other connection with the match.',
    answer: WAGER,
    wrong: [err(CONT, 'Treated a bet as a contingent contract.', 'Each side simply wins or loses on the result, and has no other interest in it.', true), notPlain(), notUncertain()],
    rule: 'Each party stands to win or lose, and neither has any interest in the match except the stake, so this is a wager, void under Section 30.',
  },
  {
    id: 'rain',
    text: '{a} and {b} stake {x} each on whether it will rain in Chennai on Diwali, the winner taking the whole amount. Neither has any business that depends on the rain.',
    answer: WAGER,
    wrong: [err(CONT, 'Treated a bet as a contingent contract.', 'Neither party has any interest in the rain apart from the stake.', true), notPlain(), notUncertain()],
    rule: 'The only interest either party has in the event is the stake to be won or lost, so this is a wager, void under Section 30.',
  },
  {
    id: 'gold',
    text: '{a} and {b} agree that no gold will change hands, but that on 30 June whoever guessed wrongly about the price of gold will pay the other the difference.',
    answer: WAGER,
    wrong: [err(CONT, 'Treated a bet on prices as a contingent contract.', 'No delivery is ever intended; the parties only bet on the price.', true), notPlain(), notUncertain()],
    rule: 'With no delivery intended and only the price difference to be paid, each party simply wins or loses on the price, so this is a wager, void under Section 30.',
  },
  {
    id: 'fire',
    text: '{co} General Insurance agrees to pay {a} up to {x} if {a}’s warehouse is damaged by fire, in return for a yearly premium.',
    answer: CONT,
    wrong: [err(WAGER, 'Treated insurance as a bet.', 'The insured has a real interest in the warehouse, so this is no bet.', true), notPlain(), notUncertain()],
    rule: 'The insurer’s promise depends on an uncertain collateral event and the insured has a real interest in the warehouse, so this is a contingent contract under Section 31.',
  },
  {
    id: 'lease',
    text: '{a} agrees to take {b}’s shop on lease at a rent of {x} a year if the municipality grants {a} a trade licence for the shop.',
    answer: CONT,
    wrong: [err(WAGER, 'Treated every uncertain event as a bet.', 'A wager needs each side to win or lose on the event; here both want a real lease.', true), notPlain(), notUncertain()],
    rule: 'The lease depends on an uncertain collateral event in which the parties have a real business interest, so this is a contingent contract under Section 31.',
  },
  {
    id: 'bonus',
    text: '{a} agrees to pay {b}, a contractor, a bonus of {x} if the flood barrier {b} is building holds through the coming monsoon.',
    answer: CONT,
    wrong: [err(WAGER, 'Treated every uncertain event as a bet.', 'Only one side pays, and {a} has a real interest in the barrier.', true), notPlain(), notUncertain()],
    rule: 'The bonus depends on an uncertain event in which the promisor has a real interest, and the parties do not stand to win or lose against each other, so this is a contingent contract under Section 31.',
  },
];

export const mcqWagerTemplate = bankMcq({
  id: 'L07.mcq-wager-or-contingent',
  conceptId: 'c3',
  difficulty: 'easy',
  ask: 'What is this arrangement in law?',
  scenarios: WAGERS,
  key: { match: WAGER, rain: WAGER, gold: WAGER, fire: CONT, lease: CONT, bonus: CONT },
  hints: ['Does each side stand to win or lose on the event?', 'Has either side any real interest in the event besides the stake?'],
});

// ---------------------------------------------------------------- c3: distinguish

export const DISTINCTIONS = [
  'Meaning: a contingent contract is a contract to do or not to do something if a collateral event does or does not happen (Section 31); a wager is a promise to give money or money’s worth on an uncertain event on which each side simply wins or loses.',
  'Reciprocal promises: a contingent contract need not have them; in a wager each party promises to pay if the event goes against that party.',
  'Uncertain event: in a contingent contract the event is collateral to a real bargain; in a wager the uncertain event is the core of the agreement.',
  'Nature: a contingent contract need not be a wager; a wager is always contingent in nature.',
  'Interest: the parties to a contingent contract have a real interest in the subject matter; the parties to a wager have none beyond the stake.',
  'Winning and losing: a contingent contract is not based on mutual winning and losing; in a wager one side must win and the other must lose.',
  'Effect: a contingent contract is valid and can be enforced once its condition is met; a wagering agreement is void (Section 30) and no suit lies to recover what is won.',
] as const;

const DISTINGUISH_PROMPTS = [
  '{a} says that insuring a warehouse is no different from betting on a cricket match, since each depends on chance. Distinguish a contingent contract from a wagering agreement on seven points.',
  '{a} runs a study group on the Contract Act. Set out for the group seven differences between a contingent contract and a wagering agreement.',
  '{a} believes that a contingent contract and a wager are both void because each depends on an uncertain event. Explain to {a}, on seven points, how they differ.',
] as const;

export const longDistinguishTemplate: Template<LongQuestion> = {
  ...meta('L07.long-distinguish', 'c3', 'long', 'medium', 7, 2),
  generate(rng): Body<LongQuestion> {
    return {
      prompt: { text: fill(rng.pick(DISTINGUISH_PROMPTS), pickVars(rng)) },
      conventions: [ACT],
      hints: ['Think of meaning, reciprocal promises, the uncertain event, nature, interest, winning and losing, and effect.'],
      working: [{ title: 'Plan the answer', text: 'One mark for each point, stating the position in both.' }],
      explanation: 'A contingent contract is a valid contract whose enforcement waits on a collateral event; a wager is a void agreement on which each side simply wins or loses.',
      steps: DISTINCTIONS.map((text) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return (
      q.steps.length === DISTINCTIONS.length &&
      q.steps.every((s, i) => s.text === DISTINCTIONS[i] && s.marks === 1) &&
      q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks &&
      DISTINGUISH_PROMPTS.some((pattern) => readBack(pattern, q.prompt.text) !== null) &&
      q.conventions.includes(ACT)
    );
  },
};

export const contingentTemplates: Template[] = [
  tfEssentialsTemplate,
  mcqIsContingentTemplate,
  tfEnforcementTemplate,
  mcqPositionTemplate,
  setEnforcementTemplate,
  longEnforcementTemplate,
  mcqWagerTemplate,
  longDistinguishTemplate,
];
