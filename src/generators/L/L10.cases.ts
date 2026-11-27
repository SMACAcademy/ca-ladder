/**
 * L10 case templates: sets over one fact situation (how far the principal answers to a third person;
 * events that may end an agency), 7-mark law cases in the house pattern, and two 6-mark explanations.
 */
import type { LongQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { ACT, err, fill, lawCaseTemplate, meta, pickVars, readBack, TF_ASK, type Body, type LawCase } from './L10.shared';

const LETTERS = ['a', 'b', 'c'] as const;

export interface EventEntry {
  id: string;
  text: string;
  holds: boolean;
  reason: string;
  mistake: string;
  why: string;
}

/**
 * A 6-mark set: three events, each judged true or false against `claim`. `trueIds` lists apart from the
 * bank the events for which the claim holds; verify reads each event back and checks the verdict.
 */
function eventSet(p: { id: string; conceptId: string; bank: EventEntry[]; trueIds: string[]; intro: string; claim: (letter: string) => string; hints: string[]; explanation: string; version?: number }): Template<SetQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'set', 'complex', 6, p.version ?? 1),
    generate(rng, ctx): Body<SetQuestion> | null {
      const v = pickVars(rng);
      const picked = rng.shuffle(p.bank).slice(0, 3);
      if (picked.every((e) => e.holds) || picked.every((e) => !e.holds)) return null;
      const items: TfQuestion[] = picked.map((e, n) => {
        const reason = fill(e.reason, v);
        return {
          id: `gen:${p.id}:${p.version ?? 1}:${ctx.seed}#${n + 1}`,
          templateId: p.id,
          topicId: 'L10',
          conceptId: p.conceptId,
          kind: 'tf',
          difficulty: 'complex',
          marks: 2,
          prompt: { text: `${TF_ASK}\n\n${fill(p.claim(LETTERS[n] ?? 'a'), v)}` },
          conventions: [ACT],
          hints: [],
          working: [],
          explanation: `${e.holds ? 'True' : 'False'}. ${reason}`,
          answer: e.holds,
          reason,
          errors: [err(!e.holds, fill(e.mistake, v), fill(e.why, v), true)],
        };
      });
      const list = picked.map((e, n) => `(${LETTERS[n]}) ${fill(e.text, v)}`).join('\n');
      return {
        prompt: rich(`${fill(p.intro, v)} Consider each event below separately, as if it were the only thing that happened.\n\n${list}`),
        conventions: [ACT],
        hints: p.hints,
        working: picked.map((e, n) => ({ title: `Event (${LETTERS[n]})`, text: fill(e.reason, v) })),
        explanation: p.explanation,
        items,
      };
    },
    verify(q) {
      const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
      if (lines.length !== 3 || q.items.length !== 3) return false;
      return (
        lines.every((line, n) => {
          const text = line.replace(/^\([abc]\) /, '');
          const hits = p.bank.filter((e) => readBack(e.text, text) !== null);
          const hit = hits[0];
          const item = q.items[n];
          return hits.length === 1 && hit !== undefined && item?.kind === 'tf' && item.answer === p.trueIds.includes(hit.id);
        }) && q.items.reduce((s, i) => s + i.marks, 0) === q.marks
      );
    },
  };
}

// ---------------------------------------------------------------- c7: set on the principal's liability

export const LIABILITY_EVENTS: EventEntry[] = [
  { id: 'within', text: '{a} sold the wheat to {t} at the price {p} had fixed, and {p} later refused to deliver it.', holds: true, reason: 'Under Section 226 a contract made through an agent within authority binds the principal as if made in person.', mistake: 'Thought the third person’s claim lies against the agent.', why: 'The contract is the principal’s.' },
  { id: 'fraud-in', text: 'To close a sale of the wheat, {a} told {t} a falsehood about its quality, and {t} bought it and lost money.', holds: true, reason: 'Under Section 238 a fraud by an agent in the course of business for the principal has the same effect on the agreement as if the principal had committed it.', mistake: 'Thought the agent alone answers for the fraud.', why: 'The fraud was committed while selling, which is the business of the agency.' },
  { id: 'fraud-out', text: 'Though {a} had no authority over {p}’s land, {a} told {t} that the land was for sale and took a deposit, keeping it for {a}. {p} had done nothing to suggest any such authority.', holds: false, reason: 'Under Section 238 a fraud by an agent in a matter outside the agent’s authority does not affect the principal.', mistake: 'Thought every act of an agent binds the principal.', why: 'Land was outside the authority, and {p} did nothing to suggest otherwise.' },
  { id: 'estoppel', text: '{p} told {t} that {a} could also sell {p}’s barley, which was untrue. Relying on this, {t} paid {a} for barley, and {a} vanished.', holds: true, reason: 'Under Section 237 a principal whose words or conduct induce a third person to believe an act is within the agent’s authority is bound by it.', mistake: 'Looked only for real authority.', why: 'The words of {p} created the belief.' },
  { id: 'lump', text: '{a} sold {t} the wheat together with {p}’s barley, which {a} had no authority to sell, for one lump sum. {p} refuses to recognise the sale.', holds: false, reason: 'Under Section 228 the principal need not recognise a transaction where the excess cannot be separated from what is within authority.', mistake: 'Split a lump-sum deal.', why: 'One lump sum leaves nothing to separate.' },
  { id: 'ratified', text: 'Though {a} had no authority over {p}’s barley, {a} sold it to {t} in the name of {p}. {p}, knowing all the facts, wrote to {t} adopting the sale, and later failed to deliver.', holds: true, reason: 'Under Section 196 a ratified act has the same effects as if it had been authorised.', mistake: 'Thought an act without authority can never bind.', why: 'Ratification supplies the authority.' },
  { id: 'false-letter', text: 'Using a forged letter of appointment, {a} sold {t} {p}’s barley. {p} knew nothing of the letter and refused to ratify the sale.', holds: false, reason: 'With no authority, no conduct by the principal and no ratification the principal is not liable; Section 235 makes the pretender liable to the third person.', mistake: 'Thought a convincing letter binds the principal.', why: 'The letter came from {a}, not from {p}.' },
];

export const LIABILITY_EVENT_TRUE = ['within', 'fraud-in', 'estoppel', 'ratified'];

export const setPrincipalTemplate = eventSet({
  id: 'L10.set-principal-liability',
  conceptId: 'c7',
  bank: LIABILITY_EVENTS,
  trueIds: LIABILITY_EVENT_TRUE,
  intro: '{p} appointed {a} as agent to sell wheat from {p}’s godown, and gave no other authority.',
  claim: (l) => `On event (${l}) alone, {p} must answer to {t} for what happened.`,
  hints: ['Is the act within authority, or adopted later?', 'If not, did the principal’s own words or conduct create the belief?'],
  version: 2,
  explanation: 'Sections 196, 226, 228, 235, 237 and 238 settle each event: the principal answers for acts within authority, for acts adopted, for a belief the principal induced and for fraud in the course of the business, and not otherwise.',
});

// ---------------------------------------------------------------- c9: set on ending the agency

export const ENDING_EVENTS: EventEntry[] = [
  { id: 'death', text: '{p}, the principal, died.', holds: true, reason: 'Section 201 lists the death of the principal or the agent among the ways an agency ends.', mistake: 'Thought the agency passes to the principal’s heirs.', why: 'Section 201 ends it, and Section 209 only leaves a duty to protect the interests entrusted.' },
  { id: 'unsound', text: '{a}, the agent, became of unsound mind.', holds: true, reason: 'Section 201 lists a principal or agent becoming of unsound mind among the ways an agency ends.', mistake: 'Thought only the principal’s capacity matters.', why: 'Section 201 speaks of either of them.' },
  { id: 'principal-insolvent', text: '{p}, the principal, was adjudicated an insolvent.', holds: true, reason: 'Section 201 lists the principal being adjudicated an insolvent.', mistake: 'Thought insolvency does not touch an agency.', why: 'Section 201 names it.' },
  { id: 'done', text: 'The godown was sold, which was the whole of the business of the agency.', holds: true, reason: 'Section 201 ends an agency when the business of the agency is completed.', mistake: 'Thought a notice is still needed.', why: 'Nothing remains to be done under the agency.' },
  { id: 'agent-insolvent', text: '{a}, the agent, was adjudicated an insolvent.', holds: false, reason: 'Section 201 speaks only of the principal being adjudicated an insolvent, so this event does not by itself end the agency.', mistake: 'Read the insolvency limb as covering both parties.', why: 'That limb names the principal alone.' },
  { id: 'interest', text: 'Though {p} owed {a} a debt to be repaid from the sale price, as agreed when the authority was given, {p} wrote to {a} revoking the authority before the sale. There was no express term about revocation.', holds: false, reason: 'Under Section 202 an agency in which the agent has an interest in the subject-matter cannot, without an express contract, be ended to the prejudice of that interest.', mistake: 'Applied the general power to revoke.', why: 'Section 203 is subject to Section 202.' },
  { id: 'ill', text: '{p}, the principal, was in hospital for a month and fully recovered.', holds: false, reason: 'Illness is not in Section 201, which speaks of death and unsoundness of mind.', mistake: 'Treated illness as incapacity.', why: 'Physical illness is not unsoundness of mind.' },
];

export const ENDING_EVENT_TRUE = ['death', 'unsound', 'principal-insolvent', 'done'];

export const setTerminationTemplate = eventSet({
  id: 'L10.set-termination-events',
  conceptId: 'c9',
  bank: ENDING_EVENTS,
  trueIds: ENDING_EVENT_TRUE,
  intro: '{p} appointed {a} as agent to sell {p}’s godown, with no fixed period.',
  claim: (l) => `Event (${l}) alone ended the agency of {a}.`,
  hints: ['Check each event against the list in Section 201.', 'Does the agent have an interest in the subject-matter?'],
  explanation: 'Section 201 lists revocation, renunciation, completion, the death or unsoundness of mind of either party and the insolvency of the principal; Section 202 protects an agency coupled with an interest.',
});

// ---------------------------------------------------------------- c3: law cases on ratification

export const RATIFICATION_CASES: LawCase[] = [
  {
    id: 'press',
    facts: 'With no authority, {a} agreed in the name of {p} to buy a used printing press from {t}. {a} knew the press had a cracked frame, but told {p} it was in sound working order. Relying on this, {p} wrote to {t} approving the purchase. On finding the crack, {p} refused to take delivery.',
    ask: 'Is {p} bound to {t}? What would be your answer if {p} had inspected the press and seen the crack before approving the purchase?',
    provision: 'Under Section 196, a person may ratify or disown acts done on that person’s behalf without authority; if ratified, the same effects follow as if they had been authorised. Under Section 197, ratification may be expressed or implied. Under Section 198, no valid ratification can be made by a person whose knowledge of the facts of the case is materially defective.',
    applied: '{a} acted on behalf of {p} without authority, and the letter of {p} was an express approval. But the condition of the press was a material fact, and {p} was misled about it.',
    conclusion: 'The ratification is not valid, so {p} is not bound to {t}.',
    variation: 'If {p} saw the crack before approving, the knowledge of {p} was not materially defective, and the letter is a valid ratification under Sections 196 and 197.',
    variationConclusion: '{p} would be bound to take the press and pay {t}.',
    hints: ['Was the approval given with knowledge of the material facts?', 'Sections 196 to 198 answer both limbs.'],
  },
  {
    id: 'van-plan',
    facts: 'With no authority, {a} bought for {p}, from {t} under a single contract, a delivery van and a one-year service plan for it. {p}, knowing all the facts, took the van into use but refused to pay for the service plan.',
    ask: 'Can {p} refuse the service plan? What would be your answer if {p} had rejected the whole contract at once, without using the van?',
    provision: 'Under Section 199, a person ratifying any unauthorised act done on that person’s behalf ratifies the whole of the transaction of which that act formed a part. Under Section 197, ratification may be implied in conduct. Under Section 235, a person who untruly represents being the authorised agent of another is liable to compensate the third person if the alleged employer does not ratify.',
    applied: 'By using the van with knowledge of the facts, {p} ratified by conduct. The van and the service plan are parts of one transaction.',
    conclusion: '{p} has ratified the whole transaction and cannot refuse the service plan.',
    variation: 'If {p} rejected the whole contract at once, there would be no ratification and {p} would not be bound; {a} acted as agent with no authority.',
    variationConclusion: '{p} would owe {t} nothing, and {a} would be liable to compensate {t} for loss under Section 235.',
    hints: ['Is this one transaction?', 'Section 199 prevents ratifying only the useful part.'],
  },
];

export const longRatificationTemplate = lawCaseTemplate({
  id: 'L10.long-ratification-case',
  conceptId: 'c3',
  cases: RATIFICATION_CASES,
  sections: { press: ['Section 198'], 'van-plan': ['Section 199', 'Section 235'] },
});

// ---------------------------------------------------------------- c4: law cases on delegation

export const SUBAGENT_CASES: LawCase[] = [
  {
    id: 'proper',
    facts: '{p}, of Kochi, appointed {a} to sell a cargo of pepper in distant markets. By the custom of the trade such agents engage local brokers, so {a} engaged {s}, who worked on the instructions of {a}. {s} sold part of the pepper on credit, carelessly, to a buyer who could not pay. {p} wishes to sue {s} directly for the loss.',
    ask: 'Can {p} recover the loss from {s}, or from {a}? What would be your answer if {s} had collected the price, forged a receipt and kept the money?',
    provision: 'Under Section 190, an agent cannot employ another for what the agent undertook to do personally, unless the custom of trade allows a sub-agent or the nature of the agency requires one. Under Section 191, a sub-agent is a person employed by, and acting under the control of, the original agent. Under Section 192, the agent is responsible to the principal for the acts of a properly appointed sub-agent, and the sub-agent is responsible to the agent, but not to the principal except in cases of fraud or wilful wrong.',
    applied: 'The custom of the trade allowed the appointment, and {s} acted under the control of {a}, so {s} is a properly appointed sub-agent. The fault of {s} was negligence, not fraud or wilful wrong.',
    conclusion: '{p} cannot sue {s} directly, but can recover the loss from {a}, who may in turn claim from {s}.',
    variation: 'A forged receipt and keeping the money are fraud or wilful wrong, and Section 192 then makes {s} responsible to the principal as well, while {a} stays responsible for the sub-agent’s acts.',
    variationConclusion: '{p} could recover the loss from either {s} or {a}.',
    hints: ['First decide whether the appointment was proper.', 'Section 192 draws the line at fraud or wilful wrong.'],
  },
  {
    id: 'improper',
    facts: '{p} chose {a}, an experienced buyer, to choose and buy a diamond for {p}, and {a} promised to do this personally. Without telling {p}, {a} passed the task to {s}, who bought a diamond from {t} in the name of {p}. There is no such custom in the trade, and the task did not need anyone else. {p} refuses to accept the diamond or pay {t}.',
    ask: 'Is {p} bound to {t}? What would be your answer if {p} had authorised {a} to name someone to act for {p} in the purchase, and {a} had named {s}?',
    provision: 'Under Section 190, an agent cannot employ another for what the agent undertook to do personally, unless the custom of trade or the nature of the agency allows it. Under Section 193, where an agent appoints a sub-agent without authority, the principal is not represented by, or responsible for the acts of, that person, and the agent is responsible for those acts both to the principal and to third persons. Under Section 194, a person named by an agent under authority from the principal to act for the principal is an agent of the principal, not a sub-agent.',
    applied: '{a} undertook to do the work personally and neither exception in Section 190 applies, so {s} was employed without authority.',
    conclusion: '{p} is not bound to {t}; {a} is responsible to {t} for the acts of {s}.',
    variation: 'If {p} authorised {a} to name a person to act for {p}, {s} is a substituted agent under Section 194, and an agent of {p} for this purchase.',
    variationConclusion: '{p} would be bound to {t}, as the purchase was made by {p}’s own agent.',
    hints: ['Was {a} free to pass the work on?', 'Sections 193 and 194 answer the two limbs.'],
  },
];

export const longSubagentTemplate = lawCaseTemplate({
  id: 'L10.long-subagent-case',
  conceptId: 'c4',
  cases: SUBAGENT_CASES,
  sections: { proper: ['Section 192'], improper: ['Section 193', 'Section 194'] },
});

// ---------------------------------------------------------------- c5: law cases on duties

export const DUTY_CASES: LawCase[] = [
  {
    id: 'own-goods',
    facts: '{p} asked {a}, a commission agent, to buy 100 tonnes of copper wire. Without telling {p}, {a} supplied wire from {a}’s own stock, invoicing it through a company {a} controlled, at a price above the market. {p} has now learned the truth.',
    ask: 'What are the rights of {p}? What would be your answer if {a} had first told {p} all the facts and obtained the consent of {p} to the deal?',
    provision: 'Under Section 215, if an agent deals on the agent’s own account in the business of the agency without first obtaining the principal’s consent and disclosing all material circumstances, the principal may repudiate the transaction if a material fact was dishonestly concealed or the dealing was disadvantageous to the principal. Under Section 216, the principal may claim from the agent any benefit that resulted from such a dealing.',
    applied: '{a} dealt on {a}’s own account without consent, concealed the fact that the wire was {a}’s own, and the price above the market was disadvantageous to {p}.',
    conclusion: '{p} has both remedies: {p} may repudiate the purchase under Section 215, and may claim from {a} any benefit of the dealing under Section 216. If {p} keeps the wire, the claim for the benefit remains.',
    variation: 'If {a} first disclosed all material circumstances and obtained consent, the condition in Section 215 is met and the dealing is not one made without the principal’s knowledge under Section 216.',
    variationConclusion: '{p} could neither repudiate on this ground nor claim the benefit.',
    hints: ['Did the agent deal on the agent’s own account?', 'Sections 215 and 216 give two separate remedies.'],
  },
  {
    id: 'directions',
    facts: '{p} told {a} to sell a consignment of tea only to buyers paying cash on delivery. {a} sold it to {t} on sixty days’ credit at a price above the market, hoping to please {p}. {t} became insolvent and paid nothing.',
    ask: 'Is {a} liable to {p}? What would be your answer if {t} had paid in full and the sale had yielded a larger sum than a cash sale would have done?',
    provision: 'Under Section 211, an agent must conduct the principal’s business according to the principal’s directions; if the agent does otherwise, the agent must make good any loss to the principal and, if any profit accrues, must account for it.',
    applied: 'The direction to sell only for cash was clear. {a} departed from it, and the loss followed from the credit given. The agent’s good intention is no answer.',
    conclusion: '{a} must make good the loss to {p}.',
    variation: 'If {t} paid in full, there would be no loss, but a profit made by departing from directions must be accounted for under Section 211.',
    variationConclusion: '{a} would owe {p} no compensation and would have to account to {p} for the whole sum, including the extra amount.',
    hints: ['Was there a clear direction?', 'Section 211 deals with both loss and profit.'],
  },
];

export const longDutiesTemplate = lawCaseTemplate({
  id: 'L10.long-duties-case',
  conceptId: 'c5',
  cases: DUTY_CASES,
  sections: { 'own-goods': ['Section 215', 'Section 216'], directions: ['Section 211'] },
  version: 2,
});

// ---------------------------------------------------------------- c6: law cases on rights

export const RIGHT_CASES: LawCase[] = [
  {
    id: 'lien',
    facts: '{a} sold part of a consignment of cloth for {p} and is holding the sale proceeds and the rest of the cloth. {p} owes {a} commission on the sales and freight that {a} properly paid on the consignment. {p} demands the whole of the proceeds and the unsold cloth at once, without paying anything.',
    ask: 'Must {a} comply? What would be your answer as to commission if one of the sales had been made at a price below the floor that {p} had set?',
    provision: 'Under Section 217, an agent may retain out of sums received in the business of the agency all advances, expenses properly incurred and remuneration payable. Under Section 218, subject to those deductions, the agent must pay the principal all sums received. Under Section 221, unless the contract says otherwise, an agent may retain the principal’s goods, papers and other property received, until the amounts due in respect of them are paid or accounted for. Under Section 220, an agent guilty of misconduct gets no remuneration for the part of the business misconducted.',
    applied: 'The proceeds are sums received in the agency, from which {a} may deduct the commission and freight. The unsold cloth is the principal’s property received by {a}, on which {a} has a lien for whatever is still due in respect of it.',
    conclusion: '{a} need not comply: {a} may deduct what is due, pay over the balance, and hold the cloth until any remaining amount due in respect of it is paid.',
    variation: 'A sale below the floor is misconduct in that part of the business, so Section 220 removes the commission on that sale, though not on the others.',
    variationConclusion: '{a} could retain commission only on the sales properly made.',
    hints: ['Retainer works on money; lien works on property.', 'Section 220 acts only on the misconducted part.'],
  },
  {
    id: 'indemnity',
    facts: '{p} told {a} to sell a generator, saying that {p} owned it. In good faith {a} sold it to a buyer. In fact it belonged to {t}, who obtained damages from {a}. {a} now claims the damages from {p}.',
    ask: 'Can {a} recover the damages from {p}? What would be your answer if {p} had promised to protect {a} and {a} had known that the act {p} requested was a criminal offence?',
    provision: 'Under Section 223, where a person employs an agent to do an act and the agent does it in good faith, the employer must indemnify the agent against its consequences, though it injures the rights of third persons. Under Section 224, where a person employs another to do an act which is criminal, the employer is not liable to the agent, on an express or an implied promise, to indemnify the agent against its consequences.',
    applied: '{p} employed {a} to sell the generator, and {a} acted in good faith. The sale injured the rights of {t}, but Section 223 covers exactly that.',
    conclusion: '{a} can recover the damages from {p}.',
    variation: 'Section 224 applies to an act that is criminal, whatever was promised, and {a}, knowing the act was criminal, did not act in good faith under Section 223 either.',
    variationConclusion: '{a} could not recover from {p}, even on the express promise.',
    hints: ['Did the agent act in good faith?', 'Section 224 is the limit on Section 223.'],
  },
];

export const longRightsTemplate = lawCaseTemplate({
  id: 'L10.long-rights-case',
  conceptId: 'c6',
  cases: RIGHT_CASES,
  sections: { lien: ['Section 217', 'Section 221', 'Section 220'], indemnity: ['Section 223', 'Section 224'] },
  version: 2,
});

// ---------------------------------------------------------------- c7: law cases on the principal's liability

export const PRINCIPAL_CASES: LawCase[] = [
  {
    id: 'excess',
    facts: '{p} authorised {a} to buy 300 steel chairs for {p}’s hall. From {t}, {a} bought 300 steel chairs and 40 steel tables under one contract, with a separate price stated for the chairs and for the tables. {p} refuses to accept either the chairs or the tables.',
    ask: 'How far is {p} bound, as between {p} and {a}? What would be your answer if {a} had bought the chairs and tables together for one lump sum?',
    provision: 'Under Section 227, when an agent does more than is authorised, and the part within authority can be separated from the part beyond it, only the part within authority is binding as between agent and principal. Under Section 228, where what is beyond the authority cannot be separated from what is within it, the principal is not bound to recognise the transaction.',
    applied: 'The chairs were within the authority and the tables were not. Each has its own stated price, so the two parts can be separated.',
    conclusion: '{p} is bound for the chairs and not for the tables.',
    variation: 'With one lump sum there is no way of separating the part within authority from the excess, so Section 228 applies.',
    variationConclusion: '{p} would not be bound to recognise the transaction at all.',
    hints: ['Compare what was bought with what was authorised.', 'Can the excess be separated?'],
  },
  {
    id: 'held-out',
    facts: '{p} often told traders in the market, {t} among them, that {a} bought for {p} and that {p} would honour what {a} ordered. In fact {p} had told {a} privately that {a} had no such authority. {a} ordered goods from {t} in the name of {p}. {p} refuses to pay, relying on the private instruction.',
    ask: 'Is {p} liable to {t}? What would be your answer if {t} had been told by {p}, before the order, that {a} no longer had any authority to buy?',
    provision: 'Under Section 237, when an agent has without authority done acts or incurred obligations to third persons on behalf of the principal, the principal is bound by them if the principal has by words or conduct induced such third persons to believe that they were within the scope of the agent’s authority.',
    applied: 'The statements of {p} induced {t} to believe that {a} could buy for {p}, and {t} acted on that belief without knowing of the private instruction.',
    conclusion: '{p} is liable to {t}.',
    variation: 'If {p} told {t} before the order that {a} had no authority, {t} did not act on any belief induced by {p}, so Section 237 does not apply.',
    variationConclusion: '{p} would not be liable to {t}.',
    hints: ['What did the principal lead the third person to believe?', 'Section 237 needs the third person to rely on that belief.'],
  },
  {
    id: 'fraud',
    facts: '{p} appointed {a} to sell {p}’s used cars. To close a sale to {t}, {a} knowingly stated a false mileage for a car. {t} bought it and then found out. {t} wishes to avoid the contract, and {p} says the fraud was that of {a} alone.',
    ask: 'Can {t} avoid the contract as against {p}? What would be your answer if {a} had also, without any authority and with no conduct of {p} to suggest it, sold {t} a share in {p}’s house, by fraud?',
    provision: 'Under Section 238, misrepresentations made or frauds committed by agents acting in the course of their business for their principals have the same effect on agreements made by such agents as if made or committed by the principals; but those in matters which do not fall within their authority do not affect their principals.',
    applied: 'Selling cars was the business of the agency, and {a} made the false statement in the course of it, so it counts as the fraud of {p}.',
    conclusion: '{t} can avoid the contract as against {p}.',
    variation: 'A share in the house lies outside the authority of {a}, so the second limb of Section 238 applies.',
    variationConclusion: '{p} would not be affected; {t} would have to look to {a}.',
    hints: ['Was the fraud in the course of the business of the agency?', 'Section 238 has two limbs.'],
  },
];

export const longPrincipalTemplate = lawCaseTemplate({
  id: 'L10.long-principal-case',
  conceptId: 'c7',
  cases: PRINCIPAL_CASES,
  sections: { excess: ['Section 227', 'Section 228'], 'held-out': ['Section 237'], fraud: ['Section 238'] },
});

// ---------------------------------------------------------------- c8: law cases on the undisclosed principal

export const UNDISCLOSED_CASES: LawCase[] = [
  {
    id: 'unnamed',
    facts: '{a} bought a machine from {t} on credit, saying only that it was for a client whose name could not be given. Nothing was agreed about personal liability. The client was {p}, and {a} acted within authority. The price is unpaid, and {t} has now learned who the client is.',
    ask: 'Whom can {t} sue for the price? What would be your answer if {a} had named {p} at the time and contracted expressly as agent of {p}?',
    provision: 'Under Section 230, in the absence of a contract to that effect, an agent is not personally bound by contracts made for the principal, but such a contract is presumed where the agent does not disclose the name of the principal. Under Section 233, where the agent is personally liable, a person dealing with the agent may hold the agent, or the principal, or both of them liable.',
    applied: '{a} did not disclose the name of the principal, so a contract making {a} personally liable is presumed, and {a} acted for {p} within authority.',
    conclusion: '{t} may sue {a}, or {p}, or both of them.',
    variation: 'If {a} named {p} and contracted expressly as agent, no presumption in Section 230 applies and {a} is not personally bound.',
    variationConclusion: '{t} could sue only {p}.',
    hints: ['Start with the default rule in Section 230.', 'Section 233 gives the choice once the agent is personally liable.'],
  },
  {
    id: 'set-off',
    facts: '{a} bought cotton yarn from {t} in {a}’s own name, and {t} neither knew nor had reason to suspect that {a} was an agent. {a} was in fact acting for {p}. {t} had an old claim against {a} for a sum owed. {p} now requires delivery of the yarn, and {t} wishes to set off the old claim against what {p} offers to pay.',
    ask: 'Can {p} require performance, and can {t} set off the claim? What would be your answer if, before delivery, {p} had revealed the agency, and {t} showed that {t} would not have contracted had {t} known who the principal was?',
    provision: 'Under Section 231, if an agent makes a contract with a person who neither knows nor has reason to suspect that the person is an agent, the principal may require performance, but the other party has against the principal the same rights as against the agent had the agent been principal; and if the principal discloses itself before the contract is completed, the other party may refuse to fulfil the contract on showing it would not have contracted had it known who the principal was or that the agent was not a principal. Under Section 232, the principal can obtain performance only subject to the rights and obligations between the agent and the other party.',
    applied: '{t} did not know or suspect the agency, so {p} may require performance, but subject to the rights {t} had against {a}, including the old claim.',
    conclusion: '{p} may require delivery of the yarn, and {t} may set off the old claim.',
    variation: 'If {p} revealed the agency before the contract was completed and {t} made the required showing, the second limb of Section 231 applies.',
    variationConclusion: '{t} could refuse to fulfil the contract.',
    hints: ['Did the seller know or suspect the agency?', 'Sections 231 and 232 protect the seller.'],
  },
];

export const longUndisclosedTemplate = lawCaseTemplate({
  id: 'L10.long-undisclosed-case',
  conceptId: 'c8',
  cases: UNDISCLOSED_CASES,
  sections: { unnamed: ['Section 230', 'Section 233'], 'set-off': ['Section 231', 'Section 232'] },
});

// ---------------------------------------------------------------- c9: law cases on termination

export const TERMINATION_CASES: LawCase[] = [
  {
    id: 'fixed',
    facts: '{p} appointed {a} as sole selling agent in Punjab for five years. After two years, {p} ended the agency without notice to {a}. {a} had done nothing wrong, and had spent heavily on a showroom in reliance on the agency.',
    ask: 'What are the rights of {a}? What would be your answer if {p} had ended the agency, on reasonable notice, because {a} had been caught taking money from the sales?',
    provision: 'Under Section 201, an agency is ended by the principal revoking the authority. Under Section 205, where there is an express or implied contract that the agency should continue for a period of time, the principal must compensate the agent for a previous revocation without sufficient cause. Under Section 206, reasonable notice must be given, otherwise the resulting damage must be made good.',
    applied: 'The agency was for a fixed period of five years, and {p} ended it after two without sufficient cause and without notice.',
    conclusion: 'The agency has ended, but {a} can claim compensation from {p}, and the damage caused by the lack of notice must be made good.',
    variation: 'Taking money from the sales is a sufficient cause for ending the agency, so Section 205 gives no compensation, and with reasonable notice given Section 206 gives no damages.',
    variationConclusion: '{a} could not claim compensation or damages for the revocation.',
    hints: ['Was there a fixed period?', 'Was there sufficient cause, and was notice given?'],
  },
  {
    id: 'unaware',
    facts: '{a} was the agent of {p} for buying rice from local mills, including the mill of {t}. {p} revoked the authority by a letter to {a}, and told no one else. After receiving the letter, {a} bought rice from {t} in the name of {p}. {t} knew nothing of the revocation. {p} refuses to pay.',
    ask: 'Is {p} liable to {t}? What would be your answer if {t} had been told of the revocation before the purchase?',
    provision: 'Under Section 201, an agency is ended by the principal revoking the authority. Under Section 208, the termination of an agent’s authority does not, so far as regards the agent, take effect before it becomes known to the agent, or, so far as regards third persons, before it becomes known to them.',
    applied: 'The revocation was known to {a} but not to {t}, so as regards {t} it had not taken effect when the rice was bought.',
    conclusion: '{p} is liable to {t} for the price.',
    variation: 'If {t} knew of the revocation before the purchase, the termination had taken effect as regards {t}.',
    variationConclusion: '{p} would not be liable to {t}.',
    hints: ['When does the termination take effect, and for whom?', 'Section 208 treats the agent and third persons separately.'],
  },
  {
    id: 'interest',
    facts: '{a} lent {p} a sum of money. As security, {p} gave {a} authority to sell {p}’s orchard and to repay the loan from the price. Before the sale, and with the loan unpaid, {p} revoked the authority. There was no express term allowing revocation.',
    ask: 'Is the revocation effective? What would be your answer if {a} had been a mere broker, to be paid only a commission on the sale, and no sale had yet been made?',
    provision: 'Under Section 202, where the agent has an interest in the property that forms the subject-matter of the agency, the agency cannot, in the absence of an express contract, be ended to the prejudice of that interest. Under Section 203, subject to that rule, the principal may revoke the agent’s authority at any time before it has been exercised so as to bind the principal.',
    applied: 'The authority to sell was given to secure repayment to {a}, who therefore has an interest in the orchard, and nothing in the contract allows revocation.',
    conclusion: 'The revocation is not effective while the loan remains unpaid.',
    variation: 'A commission to be earned on a sale is not an interest in the property, so Section 202 does not apply, and the authority has not been exercised.',
    variationConclusion: 'The revocation would be effective under Section 203.',
    hints: ['Does the agent have an interest in the subject-matter?', 'Section 203 is subject to Section 202.'],
  },
];

export const longTerminationTemplate = lawCaseTemplate({
  id: 'L10.long-termination-case',
  conceptId: 'c9',
  cases: TERMINATION_CASES,
  sections: { fixed: ['Section 205', 'Section 206'], unaware: ['Section 208'], interest: ['Section 202', 'Section 203'] },
  version: 2,
});

// ---------------------------------------------------------------- six-mark explanations

export const MODES = [
  'Express agency: the authority is given by words spoken or written (Section 187).',
  'Implied agency: the authority is inferred from the circumstances of the case, such as the conduct of the parties (Section 187).',
  'Agency by estoppel, a form of implied agency: a principal whose words or conduct induce a third person to believe an act was within the agent’s authority is bound by it (Section 237).',
  'Agency by necessity, also a form of implied agency: in an emergency an agent may do all acts to protect the principal from loss that a person of ordinary prudence would do in that person’s own case (Section 189).',
  'Agency by operation of law: the law itself treats one person as the agent of another, as a partner is the agent of the firm for the purposes of its business.',
  'Agency by ratification: a person may adopt an act done on that person’s behalf without authority, with the same effects as if it had been authorised (Sections 196 and 197).',
] as const;

const MODE_PROMPTS = [
  '{p} says an agency exists only if a formal document appoints the agent. Explain to {p} the ways in which an agency may be created.',
  '{a} is training new staff at a trading firm. Set out for them, with sections, the ways in which an agency may arise.',
  '{t} deals with many people who claim to act for others. Explain to {t} how a person may become the agent of another.',
];

export const longModesTemplate: Template<LongQuestion> = {
  ...meta('L10.long-modes', 'c2', 'long', 'medium', 6, 2),
  generate(rng): Body<LongQuestion> {
    const v = pickVars(rng);
    return {
      prompt: { text: fill(rng.pick(MODE_PROMPTS), v) },
      conventions: [ACT],
      hints: ['Express and implied, the two special forms of implied agency, then operation of law and ratification.'],
      working: [{ title: 'Plan the answer', text: 'One mark for each point, each with its section.' }],
      explanation: 'An agency may be express, implied (including estoppel and necessity), by operation of law or by ratification.',
      steps: MODES.map((text) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return q.steps.length === MODES.length && q.steps.every((s, i) => s.text === MODES[i] && s.marks === 1) && q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks && MODE_PROMPTS.some((pattern) => readBack(pattern, q.prompt.text) !== null);
  },
};

export const DELEGATE_POINTS = [
  'Who appoints: a sub-agent is employed by the original agent (Section 191); a substituted agent is named by the agent under authority from the principal (Section 194).',
  'Control: a sub-agent acts under the control of the original agent; a substituted agent acts for the principal, and is not under the agent’s control.',
  'Relation with the principal: a sub-agent has no direct contract with the principal; a substituted agent is an agent of the principal for the part of the business entrusted.',
  'Responsibility of the original agent: the agent answers to the principal for a sub-agent’s acts (Section 192); the agent answers for a substituted agent only if ordinary prudence was not used in choosing (Section 195).',
  'Responsibility to the principal: a sub-agent answers to the principal only for fraud or wilful wrong (Section 192); a substituted agent answers to the principal as any agent does.',
  'Remuneration: a sub-agent has no right of action against the principal for remuneration; a substituted agent can sue the principal for remuneration due.',
] as const;

const DELEGATE_PROMPTS = [
  '{p} wants to know whether the broker brought in by {a} is a sub-agent or a substituted agent. Distinguish the two on six points.',
  '{a} is about to bring in another person to help with an agency. Explain to {a}, on six points, how a sub-agent differs from a substituted agent.',
  'Set out for {t}, a trainee, six differences between a sub-agent and a substituted agent.',
];

export const longDelegatesTemplate: Template<LongQuestion> = {
  ...meta('L10.long-distinguish', 'c4', 'long', 'medium', 6, 2),
  generate(rng): Body<LongQuestion> {
    const v = pickVars(rng);
    return {
      prompt: { text: fill(rng.pick(DELEGATE_PROMPTS), v) },
      conventions: [ACT],
      hints: ['Think of who appoints, control, the relation with the principal, who answers for whom, and remuneration.'],
      working: [{ title: 'Plan the answer', text: 'One mark for each point, stating the position of both.' }],
      explanation: 'A sub-agent is the agent’s own appointee under the agent’s control; a substituted agent is named under the principal’s authority and becomes the principal’s own agent.',
      steps: DELEGATE_POINTS.map((text) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return q.steps.length === DELEGATE_POINTS.length && q.steps.every((s, i) => s.text === DELEGATE_POINTS[i] && s.marks === 1) && q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks && DELEGATE_PROMPTS.some((pattern) => readBack(pattern, q.prompt.text) !== null);
  },
};

export const caseTemplates: Template[] = [
  setPrincipalTemplate,
  setTerminationTemplate,
  longRatificationTemplate,
  longSubagentTemplate,
  longDutiesTemplate,
  longRightsTemplate,
  longPrincipalTemplate,
  longUndisclosedTemplate,
  longTerminationTemplate,
  longModesTemplate,
  longDelegatesTemplate,
];
