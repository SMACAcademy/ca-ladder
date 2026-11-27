/**
 * L10 true/false templates over statement banks, one bank per concept. The ids of the true statements
 * are listed apart from each bank, so verify does not simply echo it.
 */
import type { Template } from '../api';
import { bankTf, no, yes, type TfEntry } from './L10.shared';

// ---------------------------------------------------------------- c1: agent, principal and capacity

export const BASICS_BANK: TfEntry[] = [
  yes('b1', 'An agent is a person employed to do any act for another, or to represent another in dealings with third persons.', 'Section 182 defines an agent in these words, and calls the person represented the principal.', 'Thought an agent must be an employee on a salary.', 'Section 182 looks at the task of acting for or representing another, not at how the person is paid.'),
  yes('b2', 'No consideration is necessary to create an agency.', 'Section 185 says no consideration is necessary to create an agency.', 'Applied the general rule that an agreement without consideration is void.', 'Section 185 is a special rule for agency.'),
  yes('b3', 'Only a person who has reached the age of majority and is of sound mind may employ an agent.', 'Section 183 lets any person who is of the age of majority under the applicable law and of sound mind employ an agent.', 'Thought anyone may appoint an agent because the agent does the contracting.', 'Section 183 tests the capacity of the person who employs the agent.'),
  yes('b4', 'A minor may act as an agent so as to bind the principal to third persons, though the minor is not responsible to the principal.', 'Under Section 184 any person may become an agent as between the principal and third persons, but a person who is not of full age and sound mind is not responsible to the principal.', 'Thought a minor can never be an agent.', 'Section 184 limits only the minor’s responsibility to the principal.'),
  yes('b5', 'An agent authorised to carry on a business may do every lawful thing necessary for it, or usually done in conducting it.', 'Section 188 gives this authority to an agent authorised to carry on a business.', 'Thought every act of a business agent must be separately authorised.', 'Section 188 reads the usual acts of the business into the authority.'),
  no('b6', 'An agency cannot be created unless the agent is paid or promised payment.', 'Section 185 says no consideration is necessary to create an agency, so an unpaid agent is still an agent.', 'Applied the general rule on consideration to agency.', 'Agency is an exception: an unpaid agent can bind the principal.'),
  no('b7', 'A minor may validly appoint an adult agent, because the adult is the one who makes the contract.', 'Section 183 requires the person who employs the agent to be of the age of majority and of sound mind.', 'Tested the capacity of the agent and not of the principal.', 'A principal needs capacity because the agent’s act counts as the principal’s own.'),
  no('b8', 'A minor agent is answerable to the principal for negligence in the same way as an adult agent.', 'Under Section 184 a person who is not of the age of majority and of sound mind does not become an agent so as to be responsible to the principal.', 'Overlooked the protection Section 184 gives a minor agent.', 'A minor can bind the principal but does not answer to the principal.'),
  no('b9', 'An agent’s authority must always be given in express words.', 'Section 186 says an agent’s authority may be expressed or implied.', 'Forgot that authority may be implied.', 'Authority may also be inferred from the circumstances.'),
  no('b10', 'The person for whom an agent acts is called the third person.', 'Under Section 182 the person for whom the agent acts, or who is so represented, is the principal.', 'Mixed up the names of the parties.', 'The third person is the outsider the agent deals with.'),
];

export const tfBasicsTemplate = bankTf({
  id: 'L10.tf-basics',
  conceptId: 'c1',
  difficulty: 'easy',
  entries: BASICS_BANK,
  trueIds: ['b1', 'b2', 'b3', 'b4', 'b5'],
  hints: ['Sections 182 to 188 hold these rules.', 'A principal needs capacity; an agent need not have it to bind the principal.'],
});

// ---------------------------------------------------------------- c2: creating an agency

export const CREATION_BANK: TfEntry[] = [
  yes('k1', 'An authority is express when it is given by words spoken or written.', 'Section 187 calls an authority express when it is given by words spoken or written.', 'Thought only a written authority is express.', 'Section 187 counts spoken words too.'),
  yes('k2', 'An authority is implied when it is to be inferred from the circumstances of the case.', 'Section 187 says an authority is implied when it is to be inferred from the circumstances of the case, and things spoken or written may count among them.', 'Thought conduct can never give authority.', 'The circumstances of the case can show the authority.'),
  yes('k3', 'A principal is bound by an agent’s unauthorised act if the principal’s words or conduct led the third person to believe the act was within the agent’s authority.', 'Section 237 binds the principal in such a case: this is agency by estoppel.', 'Thought a principal can always point to the lack of real authority.', 'Having induced the belief, the principal cannot deny it.'),
  yes('k4', 'In an emergency an agent may do all acts to protect the principal from loss that a person of ordinary prudence would do in that person’s own case in similar circumstances.', 'Section 189 gives an agent this authority: it is the basis of agency by necessity.', 'Thought an agent can never go beyond instructions.', 'Section 189 widens the authority in an emergency, measured by ordinary prudence.'),
  yes('k5', 'An agency may arise after the act is done, when the person on whose behalf it was done ratifies it.', 'Under Section 196 a person may ratify acts done on that person’s behalf without knowledge or authority, with the same effects as if they had been authorised.', 'Thought an agency must exist before the act is done.', 'Ratification supplies the authority afterwards.'),
  yes('k10', 'A partner is an agent of the firm for the purposes of the firm’s business, because the law itself treats a partner so.', 'This is agency by operation of law: the law, and not any appointment, treats one person as the agent of another.', 'Thought an agency always needs an act of the principal.', 'Agency by operation of law arises from the law itself.'),
  yes('k11', 'A wife living with the husband in a home of their own has implied authority to pledge the husband’s credit for necessaries.', 'This is a special case of implied authority, which the husband can answer only in limited cases, such as having expressly forbidden it or the goods not being necessaries.', 'Thought a spouse can never bind the other without an appointment.', 'The authority is implied from the domestic relationship, within limits.'),
  no('k6', 'An agency must always be created in writing.', 'Under Section 187 an express authority may be given by spoken words, and an authority may also be implied, so no writing is needed.', 'Assumed an agency needs a written document.', 'Spoken words and even circumstances can create the authority.'),
  no('k7', 'An agent may act beyond instructions whenever doing so looks more profitable for the principal.', 'Section 189 widens an agent’s authority only in an emergency and only to protect the principal from loss.', 'Treated a chance of profit as an emergency.', 'Agency by necessity protects from loss; it is not a licence to chase a better deal.'),
  no('k8', 'A principal can always escape a contract by showing that the agent was never given the authority the third person believed in.', 'Under Section 237 the principal is bound if the principal’s words or conduct induced the third person’s belief.', 'Overlooked agency by estoppel.', 'Section 237 stops the principal denying what the principal led the third person to believe.'),
  no('k9', 'Authority can never be inferred from the way a person has been allowed to carry on the principal’s business.', 'Section 187 allows an authority to be inferred from the circumstances of the case, and the ordinary course of dealing is among them.', 'Thought only words can give authority.', 'Section 187 recognises implied authority.'),
  no('k12', 'An agent may claim authority in an emergency even though the principal could easily have been reached in the time available.', 'Authority in an emergency under Section 189 needs, among other things, that the agent could not communicate with the principal in the time available.', 'Forgot that the agent must be unable to reach the principal.', 'Where the principal can be asked, the agent must ask.'),
];

export const tfCreationTemplate = bankTf({
  id: 'L10.tf-creation',
  conceptId: 'c2',
  difficulty: 'easy',
  entries: CREATION_BANK,
  trueIds: ['k1', 'k2', 'k3', 'k4', 'k5', 'k10', 'k11'],
  hints: ['Agency may be express, implied (including estoppel and necessity), by operation of law or by ratification.', 'Sections 187, 189, 196 and 237 are the ones to recall.'],
  version: 2,
});

// ---------------------------------------------------------------- c3: ratification

export const RATIFICATION_BANK: TfEntry[] = [
  yes('r1', 'Ratification may be expressed, or implied in the conduct of the person on whose behalf the acts are done.', 'Section 197 says ratification may be expressed or may be implied in the conduct of that person.', 'Thought ratification must be in words.', 'Conduct, such as keeping the benefit knowingly, can ratify.'),
  yes('r2', 'When an unauthorised act is ratified, the same effects follow as if it had been done with authority.', 'Section 196 gives ratification this effect.', 'Thought ratification works only from its own date, leaving the act unauthorised until then.', 'The act is treated as authorised, subject to the protection of third persons in Section 200.'),
  yes('r3', 'A person whose knowledge of the facts of the case is materially defective cannot validly ratify.', 'Section 198 says no valid ratification can be made by a person whose knowledge of the facts is materially defective.', 'Thought ratification binds whatever the person knew.', 'Ratification is a choice, and it needs the material facts.'),
  yes('r4', 'A person who ratifies an unauthorised act ratifies the whole of the transaction of which that act formed a part.', 'Section 199 says so.', 'Thought a person may keep the good part and reject the rest.', 'A transaction is ratified whole or not at all.'),
  yes('r5', 'An act which, if done with authority, would have injured a third person cannot be given that effect by ratifying it.', 'Under Section 200 an act done for another without authority which, if done with authority, would subject a third person to damages or end a right or interest of that person cannot be given that effect by ratification.', 'Thought ratification overrides everyone’s rights.', 'Section 200 protects third persons from being hurt by a later ratification.'),
  yes('r11', 'Ratification must be made within a reasonable time and must be communicated to the other party.', 'A valid ratification has to be made within a reasonable time and communicated to the other party.', 'Thought a principal may adopt an act whenever it suits, and privately.', 'A late or uncommunicated adoption leaves the other party in doubt.'),
  no('r6', 'Only an express ratification is valid.', 'Section 197 allows ratification to be implied in the conduct of the person on whose behalf the acts are done.', 'Forgot implied ratification.', 'Section 197 expressly covers conduct.'),
  no('r7', 'A person may ratify the favourable part of an unauthorised transaction and disown the rest.', 'Under Section 199 ratifying an act ratifies the whole of the transaction of which it formed a part.', 'Treated a transaction as divisible at the principal’s choice.', 'Section 199 prevents picking and choosing.'),
  no('r8', 'A ratification binds the principal even if the principal did not know the material facts when ratifying.', 'Section 198 says no valid ratification can be made by a person whose knowledge of the facts is materially defective.', 'Ignored the knowledge requirement.', 'Materially defective knowledge makes the ratification invalid.'),
  no('r9', 'A person may ratify an act that the doer did entirely on the doer’s own account and not for that person.', 'Section 196 allows ratification of acts done by one person on behalf of another; an act done on the doer’s own account is not such an act.', 'Overlooked that the act must be done on another’s behalf.', 'There is nothing to ratify unless the doer acted for the person ratifying.'),
  no('r10', 'A principal may use ratification to end a right that a third person already holds.', 'Section 200 says ratification cannot give an unauthorised act the effect of ending a right or interest of a third person.', 'Thought ratification always has full effect.', 'Section 200 is the limit on Section 196.'),
  no('r12', 'A forged signature can be made good by ratifying it.', 'The act to be ratified must be valid: an act that is void or illegal, such as a forgery or other criminal offence, cannot be ratified.', 'Thought ratification can cure any act.', 'Only an act that could lawfully have been authorised can be adopted.'),
];

export const tfRatificationTemplate = bankTf({
  id: 'L10.tf-ratification',
  conceptId: 'c3',
  difficulty: 'medium',
  entries: RATIFICATION_BANK,
  trueIds: ['r1', 'r2', 'r3', 'r4', 'r5', 'r11'],
  hints: ['Sections 196 to 200 cover ratification, with three further essentials: a reasonable time, communication and a valid act.', 'Ask: on whose behalf, with what knowledge, how much of it, and who is hurt?'],
  version: 2,
});

// ---------------------------------------------------------------- c4: sub-agent and substituted agent

export const DELEGATION_BANK: TfEntry[] = [
  yes('d1', 'An agent cannot employ another to do what the agent undertook to do personally, unless the custom of the trade allows it or the nature of the agency requires it.', 'Section 190 lays down this rule and its two exceptions.', 'Thought an agent may always delegate.', 'Section 190 starts from personal performance.'),
  yes('d2', 'A sub-agent is a person employed by, and acting under the control of, the original agent in the business of the agency.', 'Section 191 defines a sub-agent in these words.', 'Thought a sub-agent is employed by the principal.', 'The original agent employs and controls the sub-agent.'),
  yes('d3', 'Where a sub-agent is properly appointed, the principal is bound to third persons by the sub-agent’s acts as if the sub-agent had been appointed by the principal.', 'Section 192 says so.', 'Thought only the original agent can bind the principal.', 'A proper appointment makes the sub-agent represent the principal towards third persons.'),
  yes('d4', 'A properly appointed sub-agent answers to the principal only in cases of fraud or wilful wrong.', 'Under Section 192 the sub-agent is responsible to the agent, and to the principal only in cases of fraud or wilful wrong.', 'Thought a sub-agent answers to the principal for every default.', 'Ordinarily the agent answers to the principal for the sub-agent.'),
  yes('d5', 'A person named by an agent under authority from the principal to act for the principal in the business of the agency is an agent of the principal, and not a sub-agent.', 'Section 194 says such a person is an agent of the principal for the part of the business entrusted to that person.', 'Called every person brought in by an agent a sub-agent.', 'Section 194 separates the substituted agent from the sub-agent.'),
  yes('d6', 'An agent who uses the discretion of a person of ordinary prudence in naming a substituted agent is not responsible to the principal for that person’s negligence.', 'Section 195 relieves the agent in this case.', 'Thought the agent always answers for anyone the agent names.', 'A substituted agent is the principal’s own agent, and the agent’s duty is one of care in choosing.'),
  yes('d12', 'A substituted agent can sue the principal for remuneration due.', 'A substituted agent is the principal’s own agent under Section 194, so there is privity of contract between them.', 'Thought only the original agent can claim from the principal.', 'Section 194 makes that person the principal’s agent.'),
  no('d7', 'An agent may hand over any part of the agency to another person without anyone’s leave.', 'Section 190 forbids it for what the agent undertook to do personally, unless the custom of the trade allows it or the nature of the agency requires it.', 'Ignored the rule against delegation.', 'The principal chose this agent, so delegation is the exception.'),
  no('d8', 'A properly appointed sub-agent is answerable directly to the principal for ordinary negligence.', 'Under Section 192 the sub-agent answers to the agent, and to the principal only in cases of fraud or wilful wrong.', 'Assumed the principal can sue the sub-agent for negligence.', 'Negligence alone does not create direct liability to the principal.'),
  no('d9', 'A sub-agent appointed without authority binds the principal towards third persons.', 'Under Section 193 the principal is not represented by, or responsible for the acts of, a person so employed.', 'Treated an unauthorised appointment like a proper one.', 'The agent alone stands behind a sub-agent appointed without authority.'),
  no('d10', 'A substituted agent works under the control of the original agent.', 'A substituted agent is the principal’s own agent under Section 194; control by the original agent is the mark of a sub-agent under Section 191.', 'Mixed up the substituted agent and the sub-agent.', 'Control by the original agent points to a sub-agent.'),
  no('d11', 'An agent is always liable to the principal for the negligence of a substituted agent, however carefully that person was chosen.', 'Under Section 195 an agent who uses ordinary prudence in choosing is not responsible for the acts or negligence of the person selected.', 'Applied the sub-agent rule in Section 192 to a substituted agent.', 'Section 195 limits the agent’s duty to care in choosing.'),
  no('d13', 'A sub-agent can sue the principal for remuneration due.', 'There is no privity of contract between the principal and a sub-agent, so the claim lies against the agent.', 'Treated a sub-agent as the principal’s own agent.', 'The sub-agent is employed by, and looks to, the original agent.'),
];

export const tfDelegationTemplate = bankTf({
  id: 'L10.tf-delegation',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: DELEGATION_BANK,
  trueIds: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd12'],
  hints: ['Sections 190 to 195 cover delegation.', 'Who controls the person brought in, and was the appointment authorised?'],
  version: 2,
});

// ---------------------------------------------------------------- c5: duties of the agent

export const DUTIES_BANK: TfEntry[] = [
  yes('u1', 'An agent must conduct the principal’s business according to the principal’s directions or, without directions, according to the custom of that business in that place.', 'Section 211 lays down this duty.', 'Thought an agent is free to use personal judgment over directions.', 'Directions come first, then the local custom.'),
  yes('u2', 'An agent who departs from the principal’s directions must make good any loss, and must account for any profit made by it.', 'Section 211 places both consequences on the agent.', 'Thought an agent may keep a profit made by disobeying.', 'The loss is the agent’s and the profit is the principal’s.'),
  yes('u3', 'An agent must conduct the business with the skill generally possessed by persons engaged in similar business, unless the principal knows the agent lacks it.', 'Section 212 sets this standard, along with reasonable diligence.', 'Thought an agent need only be honest.', 'Section 212 requires skill and diligence too.'),
  yes('u4', 'An agent must render proper accounts to the principal on demand.', 'Section 213 places this duty on the agent.', 'Thought accounts are due only if the contract says so.', 'Section 213 applies without any special term.'),
  yes('u5', 'In cases of difficulty an agent must use all reasonable diligence in communicating with the principal and seeking the principal’s instructions.', 'Section 214 places this duty on the agent.', 'Thought an agent should decide alone in a difficulty.', 'Section 214 requires the agent to try to reach the principal.'),
  no('u6', 'An agent need not give the principal any accounts unless the agency contract requires them.', 'Section 213 makes an agent bound to render proper accounts on demand.', 'Looked for a contract term.', 'The duty comes from the Act.'),
  no('u7', 'An agent may buy the principal’s property for the agent’s own account without telling the principal, if the price is fair.', 'Section 215 requires the principal’s prior consent, given with knowledge of all material circumstances; otherwise the principal may repudiate if a material fact was dishonestly concealed or the dealing was disadvantageous.', 'Thought a fair price excuses a secret dealing.', 'The duty is to get consent first, after full disclosure.'),
  no('u8', 'An agent may keep any benefit gained by secretly dealing on the agent’s own account in the business of the agency.', 'Section 216 entitles the principal to claim from the agent any benefit resulting from such a dealing.', 'Overlooked the principal’s right to the benefit.', 'Section 216 moves the benefit to the principal.'),
  no('u9', 'An agent who disobeys directions and makes a profit may keep that profit, as the principal has suffered no loss.', 'Section 211 requires the agent to account for any profit made by departing from directions.', 'Thought the duty to account depends on a loss.', 'Section 211 deals separately with loss and with profit.'),
  no('u10', 'An agent must pay the principal every rupee received, and may deduct nothing.', 'Section 218 makes the duty to pay subject to the deductions allowed by Section 217: advances, expenses properly incurred and remuneration.', 'Overlooked the agent’s right of retainer.', 'Section 218 opens with the words on deductions.'),
  no('u11', 'An agent must compensate the principal for every loss, however remote, caused by the agent’s neglect.', 'Section 212 requires compensation for the direct consequences of the agent’s neglect, want of skill or misconduct, and not for loss indirectly or remotely caused.', 'Dropped the limit to direct consequences.', 'Section 212 stops at direct consequences.'),
  no('u12', 'An agent may use confidential information gained in the agency against the principal.', 'An agency is a relationship of good faith, and an agent must not use confidential information received in the course of the agency against the principal.', 'Thought what an agent learns is the agent’s to use.', 'It was learned only because of the agency.'),
];

export const tfDutiesTemplate = bankTf({
  id: 'L10.tf-duties',
  conceptId: 'c5',
  difficulty: 'easy',
  entries: DUTIES_BANK,
  trueIds: ['u1', 'u2', 'u3', 'u4', 'u5'],
  hints: ['Sections 211 to 218 list the agent’s duties.', 'Think of directions, skill, accounts, communication and dealing on one’s own account.'],
  version: 2,
});

// ---------------------------------------------------------------- c6: rights of the agent

export const RIGHTS_BANK: TfEntry[] = [
  yes('g1', 'An agent may retain out of sums received in the business of the agency all advances, expenses properly incurred and the remuneration payable.', 'Section 217 gives the agent this right of retainer.', 'Thought the agent must pay everything over and then claim.', 'Section 217 allows the deduction before payment over.'),
  yes('g2', 'In the absence of a special contract, an agent’s payment for an act is not due until the act is completed.', 'Section 219 says so.', 'Thought payment falls due when work begins.', 'Section 219 ties payment to completion.'),
  yes('g3', 'Unless there is a contract to the contrary, an agent may retain the principal’s goods, papers and other property received, until the amount due for commission, disbursements and services in respect of them is paid or accounted for.', 'Section 221 gives the agent this lien.', 'Thought an agent can never hold back the principal’s property.', 'Section 221 gives a lien unless the contract excludes it.'),
  yes('g4', 'A principal must indemnify the agent against the consequences of all lawful acts done in exercise of the authority conferred.', 'Section 222 places this duty on the employer of an agent.', 'Thought the agent bears the risk of what is done for the principal.', 'The act is the principal’s, so its consequences are too.'),
  yes('g5', 'A principal who employs an agent to do an act must indemnify the agent against its consequences if the agent did it in good faith, though it injures the rights of third persons.', 'Section 223 gives this indemnity for an act done in good faith, though it causes an injury to the rights of third persons.', 'Thought indemnity covers only lawful acts.', 'Section 223 protects good faith.'),
  yes('g6', 'A principal must compensate an agent for injury caused to the agent by the principal’s neglect or want of skill.', 'Section 225 gives the agent this right.', 'Thought the agent bears every injury suffered at work.', 'Section 225 applies where the principal’s neglect or want of skill causes the injury.'),
  yes('g11', 'An agent loses the lien if possession of the property is lost or the right is waived.', 'The lien depends on holding the property and can be given up by agreement, express or implied, so it goes with possession or on waiver.', 'Thought a lien survives whatever happens to the goods.', 'A lien is a right to keep what is held.'),
  no('g7', 'An agent is entitled to remuneration even for the part of the business the agent misconducted.', 'Section 220 denies remuneration in respect of the part of the business that was misconducted.', 'Thought misconduct only gives the principal a claim for damages.', 'Section 220 takes away the remuneration for that part.'),
  no('g8', 'A principal must indemnify an agent for the consequences of a criminal act the principal asked the agent to do.', 'Section 224 says the employer is not liable to the agent, on any promise of indemnity, for an act that is criminal.', 'Extended the good-faith indemnity to a criminal act.', 'No one can be indemnified for doing a crime on request.'),
  no('g9', 'An agent’s lien covers property of the principal that never came into the agent’s hands.', 'Section 221 speaks of property of the principal received by the agent.', 'Read the lien as a general claim on all the principal’s assets.', 'A lien is a right to hold on to what is held already.'),
  no('g10', 'Without a special contract, an agent may demand full payment for an act before starting it.', 'Section 219 makes payment for an act due only on completion of the act, unless a special contract says otherwise.', 'Thought payment comes first.', 'Section 219 sets the order: act, then payment.'),
];

export const tfRightsTemplate = bankTf({
  id: 'L10.tf-rights',
  conceptId: 'c6',
  difficulty: 'medium',
  entries: RIGHTS_BANK,
  trueIds: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g11'],
  hints: ['Sections 217 to 225 list the agent’s rights.', 'Think of retainer, remuneration, lien, indemnity and compensation.'],
  version: 2,
});

// ---------------------------------------------------------------- c7: principal's liability

export const PRINCIPAL_BANK: TfEntry[] = [
  yes('p1', 'Contracts made through an agent have the same legal consequences as if the principal had made them in person.', 'Section 226 says so.', 'Thought the agent is the contracting party.', 'The agent is the channel; the contract is the principal’s.'),
  yes('p2', 'Where the part of what an agent does within authority can be separated from the part beyond it, only the part within authority binds, as between agent and principal.', 'Section 227 lays down this rule.', 'Thought the whole falls or stands together.', 'Section 227 saves the separable part.'),
  yes('p3', 'Where the excess of an agent’s authority cannot be separated from what is within it, the principal need not recognise the transaction.', 'Section 228 says so.', 'Applied the separable rule to an inseparable deal.', 'With no way to split it, the principal may refuse the whole.'),
  yes('p4', 'Notice given to an agent in the course of the business transacted for the principal has the same legal consequences, as between the principal and third parties, as notice to the principal.', 'Section 229 says so.', 'Thought the principal must actually be told.', 'Section 229 treats the agent’s knowledge in the business as the principal’s.'),
  yes('p5', 'A fraud committed by an agent acting in the course of business for the principal affects the agreement as if the principal had committed it.', 'Section 238 gives the misrepresentation or fraud that effect.', 'Thought only the agent answers for the fraud.', 'In the course of the business, the agent’s fraud counts as the principal’s.'),
  no('p6', 'An agent is personally bound by every contract made on behalf of a principal.', 'Under Section 230, in the absence of a contract to that effect, an agent cannot personally enforce contracts made for the principal and is not personally bound by them.', 'Thought the signer is always bound.', 'The default rule keeps the agent out of the contract.'),
  no('p7', 'If an agent exceeds authority in a separable way, the principal is bound by the whole deal.', 'Section 227 binds the principal only for the part within authority when the parts can be separated.', 'Ignored the separation rule.', 'The excess stays with the agent.'),
  no('p8', 'A fraud by an agent on a matter outside the agent’s authority affects the principal in the same way as a fraud within it.', 'Section 238 says misrepresentations or frauds by agents in matters outside their authority do not affect their principals.', 'Dropped the second half of Section 238.', 'The rule stops at the agent’s authority.'),
  no('p9', 'A person who falsely claims to be another’s agent has no liability if that other person refuses to ratify.', 'Section 235 makes such a person liable to compensate the third person for loss caused by so dealing, if the alleged employer does not ratify.', 'Thought the pretender walks away.', 'Section 235 places the loss on the pretender.'),
  no('p10', 'Information obtained by an agent in the course of the principal’s business never affects the principal until passed on.', 'Section 229 gives such information the same legal consequences, as between the principal and third parties, as if the principal had obtained it.', 'Required actual knowledge.', 'Section 229 needs only knowledge gained in the course of the business.'),
];

export const tfPrincipalTemplate = bankTf({
  id: 'L10.tf-principal',
  conceptId: 'c7',
  difficulty: 'medium',
  entries: PRINCIPAL_BANK,
  trueIds: ['p1', 'p2', 'p3', 'p4', 'p5'],
  hints: ['Sections 226 to 230 and Sections 235 to 238 are the ones to recall.', 'Was the act within authority, and can the excess be separated?'],
});

// ---------------------------------------------------------------- c8: undisclosed principal

export const UNDISCLOSED_BANK: TfEntry[] = [
  yes('n1', 'A contract making the agent personally liable is presumed where the agent does not disclose the name of the principal.', 'Section 230 presumes such a contract in this case.', 'Thought the agent is never personally liable.', 'Section 230 lists this case as an exception to the default rule.'),
  yes('n2', 'A contract making the agent personally liable is presumed where the agent buys or sells goods for a merchant resident abroad.', 'Section 230 presumes such a contract in this case.', 'Thought a foreign principal changes nothing.', 'Section 230 lists this case as an exception.'),
  yes('n3', 'A contract making the agent personally liable is presumed where the principal, though disclosed, cannot be sued.', 'Section 230 presumes such a contract in this case.', 'Thought disclosure always frees the agent.', 'If the disclosed principal cannot be sued, the third person looks to the agent.'),
  yes('n4', 'Where an agent is personally liable, the person dealing with the agent may hold the agent, or the principal, or both of them liable.', 'Section 233 gives that person this choice.', 'Thought the agent’s liability frees the principal.', 'Section 233 adds the agent’s liability; it does not remove the principal’s.'),
  yes('n5', 'A person who induces a principal to act on the belief that only the agent will be held liable cannot afterwards hold the principal liable.', 'Section 234 says so.', 'Thought the choice in Section 233 is always open.', 'Section 234 stops a person going back on that inducement.'),
  yes('n6', 'A principal who was not known to the other party may require performance of the contract, but only subject to the rights and obligations between the agent and the other party.', 'Sections 231 and 232 say so.', 'Thought an unknown principal takes the contract free of the other party’s rights.', 'The other party keeps the rights it would have had against the agent.'),
  no('n7', 'An agent who does not disclose the name of the principal can never be held personally liable.', 'Section 230 presumes a contract making the agent personally liable in this case.', 'Applied the default rule to an exception.', 'Withholding the name is one of the three listed cases.'),
  no('n8', 'Where an agent is personally liable, the third person can sue only the agent.', 'Section 233 lets the third person hold the agent, or the principal, or both liable.', 'Thought the two liabilities exclude each other.', 'The principal stays liable alongside the agent.'),
  no('n9', 'A principal whose existence was unknown to the other party can never enforce the contract.', 'Section 231 allows the principal to require performance of the contract.', 'Thought only a known principal can enforce.', 'The other party is protected instead by keeping its rights against the agent.'),
  no('n10', 'If the principal reveals itself before the contract is completed, the other party must always go on with the contract.', 'Under Section 231 the other party may refuse to fulfil it on showing that it would not have contracted had it known who the principal was, or that the agent was not a principal.', 'Forgot the other party’s right to refuse.', 'Section 231 gives a way out on that showing.'),
  no('n11', 'A person who induced an agent to act on the belief that only the principal would be held liable may still hold the agent liable.', 'Section 234 says such a person cannot afterwards hold the agent liable.', 'Ignored the inducement.', 'Section 234 binds the person to the belief induced.'),
  no('n12', 'An agent who exceeds authority and misleads the third person into believing the authority exists can never be personally liable.', 'Such an agent can be made personally liable for breach of warranty of authority.', 'Thought the default rule in Section 230 covers every agent.', 'The agent misled the third person about the authority.'),
];

export const tfUndisclosedTemplate = bankTf({
  id: 'L10.tf-undisclosed',
  conceptId: 'c8',
  difficulty: 'medium',
  entries: UNDISCLOSED_BANK,
  trueIds: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'],
  hints: ['Section 230 lists three presumptions.', 'Sections 231 to 234 settle what follows when the principal is unknown or the agent is liable.'],
  version: 2,
});

// ---------------------------------------------------------------- c9: termination

export const TERMINATION_BANK: TfEntry[] = [
  yes('t1', 'An agency ends when the principal revokes the authority, or the agent renounces the business of the agency.', 'Section 201 lists both as ways of ending an agency.', 'Thought only a court can end an agency.', 'The parties can end it, subject to Sections 202 to 206.'),
  yes('t2', 'An agency ends on the death or unsoundness of mind of either the principal or the agent.', 'Section 201 lists these events.', 'Thought only the principal’s death matters.', 'Section 201 speaks of either of them.'),
  yes('t3', 'An agency ends when the principal is adjudicated an insolvent.', 'Section 201 lists the adjudication of the principal as an insolvent.', 'Thought insolvency has no effect on an agency.', 'Section 201 names it.'),
  yes('t4', 'Where the agent has an interest in the property that forms the subject-matter of the agency, the agency cannot, without an express contract, be ended to the prejudice of that interest.', 'Section 202 says so.', 'Thought a principal can always revoke.', 'Section 202 protects an agency coupled with an interest.'),
  yes('t5', 'When an agent’s authority ends, the authority of a sub-agent under that agent also ends.', 'Section 210 says so.', 'Thought a sub-agent’s authority survives.', 'A sub-agent’s authority depends on the agent’s.'),
  yes('t6', 'The termination of an agent’s authority takes effect for the agent when it becomes known to the agent, and for third persons when it becomes known to them.', 'Section 208 lays down this rule.', 'Thought the termination takes effect at once for everyone.', 'Section 208 protects those who have not heard of it.'),
  yes('t12', 'An agency for a fixed term ends when the term expires, whether or not its purpose has been accomplished.', 'An agency made for a fixed term comes to an end on the expiry of that term, whether or not the purpose of the agency has been accomplished.', 'Thought the agency runs on until its purpose is achieved.', 'The term agreed is the life of the agency.'),
  yes('t13', 'Revocation and renunciation may be expressed, or implied in the conduct of the principal or the agent.', 'Section 207 says so: a principal who personally does what the agent was to do, for example, impliedly revokes the authority.', 'Thought revocation must be in words.', 'Section 207 covers conduct as well.'),
  no('t7', 'An agency ends when the agent is adjudicated an insolvent, under the words of Section 201.', 'Section 201 speaks only of the principal being adjudicated an insolvent.', 'Read the insolvency limb as covering both parties.', 'Death and unsoundness of mind cover either party; insolvency names the principal alone.'),
  no('t8', 'After the agent’s authority has been partly exercised, the principal can undo the acts already done by revoking it.', 'Under Section 204 the principal cannot revoke so far as regards acts and obligations arising from acts already done in the agency.', 'Treated revocation as working backwards.', 'Revocation can act only on what is still to be done.'),
  no('t9', 'A principal may end an agency agreed for a fixed period without sufficient cause and owe the agent nothing.', 'Section 205 requires the principal to compensate the agent for a previous revocation without sufficient cause.', 'Forgot the compensation.', 'The power to revoke does not excuse the breach of the fixed term.'),
  no('t10', 'An agent may walk away from the agency at once, without notice and without any consequence.', 'Under Section 206 reasonable notice must be given; otherwise the agent must make good the resulting damage to the principal.', 'Thought renunciation needs no notice.', 'Section 206 applies to both principal and agent.'),
  no('t11', 'On the principal’s death the agent may simply abandon the goods in hand.', 'Section 209 requires the agent to take all reasonable steps, for the representatives of the late principal, to protect and preserve the interests entrusted.', 'Thought all duties end with the agency.', 'Section 209 keeps a duty of care alive.'),
  no('t14', 'An agency coupled with an interest ends on the principal’s death.', 'Under Section 202 such an agency cannot be ended to the prejudice of the agent’s interest, and the principal’s death or insanity does not end it.', 'Applied the general rule on death to an agency coupled with an interest.', 'Section 202 protects the agent’s interest against death and insanity too.'),
];

export const tfTerminationTemplate = bankTf({
  id: 'L10.tf-termination',
  conceptId: 'c9',
  difficulty: 'easy',
  entries: TERMINATION_BANK,
  trueIds: ['t1', 't2', 't3', 't4', 't5', 't6', 't12', 't13'],
  hints: ['Section 201 lists how an agency ends.', 'Sections 202 to 210 add the limits and the consequences.'],
  version: 2,
});

export const TF_BANKS = [BASICS_BANK, CREATION_BANK, RATIFICATION_BANK, DELEGATION_BANK, DUTIES_BANK, RIGHTS_BANK, PRINCIPAL_BANK, UNDISCLOSED_BANK, TERMINATION_BANK];

export const statementTemplates: Template[] = [
  tfBasicsTemplate,
  tfCreationTemplate,
  tfRatificationTemplate,
  tfDelegationTemplate,
  tfDutiesTemplate,
  tfRightsTemplate,
  tfPrincipalTemplate,
  tfUndisclosedTemplate,
  tfTerminationTemplate,
];
