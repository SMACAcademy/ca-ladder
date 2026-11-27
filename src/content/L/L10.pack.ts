/**
 * L10 Agency (Indian Contract Act, 1872, Sections 182 to 238): teaching pack.
 */
import type { Card, Concept, LessonBlock, Question } from '../types';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';

const T = 'L10';
const ACT = 'Answer under the Indian Contract Act, 1872.';
const WHOLE = 'Amounts are in whole rupees.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Agent, principal and capacity', oneLiner: 'An agent acts for a principal. The principal needs capacity; the agent needs none to bind the principal; no consideration is needed.', links: ['c2', 'c7'] },
  { id: 'c2', title: 'How an agency is created', oneLiner: 'Express, implied (including estoppel and necessity), by operation of law or by ratification.', links: ['c1', 'c3'] },
  { id: 'c3', title: 'Ratification', oneLiner: 'Adopting an act done on one’s behalf without authority: with full knowledge, of the whole transaction, in reasonable time, communicated, of a valid act, and without hurting third persons.', links: ['c2', 'c7'] },
  { id: 'c4', title: 'Sub-agent and substituted agent', oneLiner: 'A sub-agent is the agent’s appointee under the agent’s control; a substituted agent is named under the principal’s authority and becomes the principal’s agent.', links: ['c5', 'c7'] },
  { id: 'c5', title: 'Duties of the agent', oneLiner: 'Follow directions, use skill, account, communicate in a difficulty, do not deal secretly on one’s own account, pay over what is received.', links: ['c4', 'c6'] },
  { id: 'c6', title: 'Rights of the agent', oneLiner: 'Retainer, remuneration on completion, lien, indemnity and compensation for injury caused by the principal’s neglect.', links: ['c5', 'c9'] },
  { id: 'c7', title: 'Principal’s liability to third persons', oneLiner: 'The principal answers for acts within authority, separable or not, for a belief the principal induced, and for fraud in the course of the business.', links: ['c1', 'c8'] },
  { id: 'c8', title: 'Undisclosed principal and the agent’s personal liability', oneLiner: 'An agent is not personally bound, except in the three cases Section 230 presumes; then the third person may hold either or both.', links: ['c7'] },
  { id: 'c9', title: 'Termination of agency', oneLiner: 'Revocation, renunciation, completion, expiry of the term, death, unsoundness of mind or the principal’s insolvency, subject to an agent’s interest and to notice.', links: ['c6', 'c7'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L10:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nTashi Bhutia, the agent of Rekha Agarwal, was moving Rekha’s oranges when rains cut off the road. Rekha could not be reached, so Tashi sold the fruit nearby to save it. Tashi acted beyond all authority, because Rekha had never said Tashi could sell there.` },
    conventions: [ACT],
    hints: ['What does an emergency do to an agent’s authority?'],
    working: [{ title: 'Check the statement', text: 'Section 189 gives an agent authority in an emergency to protect the principal from loss.' }],
    explanation: 'False. In an emergency an agent may do what a person of ordinary prudence would do to protect the principal from loss.',
    answer: false,
    reason: 'Under Section 189 an agent has authority in an emergency to do all acts to protect the principal from loss that a person of ordinary prudence would do in that person’s own case.',
    errors: [{ value: true, mistake: 'Thought an agent’s authority never widens.', why: 'Section 189 widens it in an emergency.', key: true }],
  },
  {
    id: 'lesson:L10:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Tashi buys crates on credit from a sawmill, saying only that they are “for a client”. Tashi’s authority came from Rekha, and Rekha’s name was not given. The price is unpaid. Whom can the sawmill hold liable?' },
    conventions: [ACT],
    hints: ['Was the name of the principal disclosed?'],
    working: [{ title: 'Apply the provisions', text: 'Section 230 presumes personal liability where the name is withheld; Section 233 then gives a choice.' }],
    explanation: 'Either Tashi or Rekha, or both: Section 230 makes Tashi personally liable, and Section 233 keeps Rekha liable too.',
    options: [
      { id: 'a', text: 'Only Rekha' },
      { id: 'b', text: 'Only Tashi' },
      { id: 'c', text: 'Either Tashi or Rekha, or both' },
      { id: 'd', text: 'Neither of them' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Applied the default rule to an exception.', why: 'Withholding the name makes the agent personally liable.', key: true },
      { value: 'b', mistake: 'Thought the principal escapes by staying unnamed.', why: 'Section 233 keeps the principal liable.' },
      { value: 'd', mistake: 'Thought secrecy spoils the contract.', why: 'The contract stands.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Rekha’s oranges**',
      'Rekha Agarwal grows oranges near Nagpur and cannot be in every market. Rekha writes to Tashi Bhutia in Siliguri: “Please sell my oranges for me there.” Tashi is now an **agent** and Rekha a **principal** (Section 182). Anyone Tashi deals with is a **third person**. The letter is an express authority; even a spoken request would do (Section 187). Tashi need not be paid at all for the agency to exist (Section 185).',
      '',
      'The Act defines agent and principal but not agency itself. The test is whether the person can bind the principal to the third person and create privity of contract between them. The rule rests on the maxim “qui facit per alium, facit per se”: whoever acts through an agent is acting personally.',
      '',
      'Whatever Tashi agrees within that authority is Rekha’s own contract (Section 226). Rekha must be an adult of sound mind to appoint anyone (Section 183), but even a minor could act for Rekha and bind Rekha to buyers (Section 184).',
      '',
      'The rest of this topic follows the oranges: how else an agency can arise, who else can be brought in, what Tashi owes Rekha and Rekha owes Tashi, who pays when things go wrong, and how it all ends.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'How an agency arises',
      head: ['Mode', 'What happens', 'Section'],
      rows: [
        ['Express', 'Authority given in words, spoken or written', 'Section 187'],
        ['Implied', 'Authority inferred from the circumstances, the conduct of the parties or the ordinary course of dealing', 'Section 187'],
        ['Implied: estoppel', 'The principal’s words or conduct lead a third person to believe in an authority', 'Section 237'],
        ['Implied: necessity', 'An emergency lets the agent act to protect the principal from loss', 'Section 189'],
        ['Operation of law', 'The law itself treats one person as the agent of another, as a partner is the agent of the firm', '—'],
        ['Ratification', 'The principal adopts an act done on the principal’s behalf without authority', 'Sections 196 and 197'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Is this ratification valid?',
    steps: [
      { title: '1. Was the act done on behalf of this person?', md: 'An act done on the doer’s own account cannot be ratified (Section 196).' },
      { title: '2. Did this person know the material facts?', md: 'Knowledge that is materially defective makes ratification invalid (Section 198).' },
      { title: '3. Is the whole transaction adopted?', md: 'Ratifying a part ratifies the whole (Section 199). It may be expressed or shown by conduct (Section 197).' },
      { title: '4. Would it hurt a third person?', md: 'Ratification cannot subject a third person to damages or end that person’s right or interest (Section 200).' },
      { title: '5. Is it in time, and has the other party been told?', md: 'Ratification must be made within a reasonable time and communicated to the other party.' },
      { title: '6. Is the act itself valid?', md: 'An act that is void or illegal, such as a forgery, cannot be ratified.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'Sub-agent and substituted agent',
      head: ['Point', 'Sub-agent', 'Substituted agent'],
      rows: [
        ['Appointed by', 'The original agent (Section 191)', 'Named by the agent under the principal’s authority (Section 194)'],
        ['Control', 'The original agent', 'The principal'],
        ['Whose agent', 'The agent’s appointee', 'The principal’s own agent'],
        ['Agent answers to the principal?', 'Yes (Section 192)', 'Only if the choice was careless (Section 195)'],
        ['Answers to the principal directly?', 'Only for fraud or wilful wrong (Section 192)', 'Yes, like any agent'],
        ['Can sue the principal for remuneration?', 'No: no privity of contract', 'Yes'],
      ],
    },
  },
  {
    type: 'example',
    title: 'Tashi settles up',
    md: 'Tashi sells oranges for ₹ 6,00,000 at 5% commission, and pays ₹ 18,000 freight properly incurred. Rekha already owes Tashi an advance of ₹ 50,000. Under Section 217 Tashi may retain the commission, the freight and the advance, and under Section 218 must pay over the rest. If Rekha refuses to settle, Tashi may hold on to unsold crates in hand until what is due on them is paid (Section 221).',
    table: {
      head: ['Item', 'Amount'],
      rows: [
        ['Sale proceeds', '₹ 6,00,000'],
        ['Less commission at 5%', '₹ 30,000'],
        ['Less freight', '₹ 18,000'],
        ['Less advance', '₹ 50,000'],
        ['Paid over to Rekha', '₹ 5,02,000'],
      ],
    },
  },
  {
    type: 'table',
    table: {
      caption: 'Ending the agency: what follows',
      head: ['Situation', 'Result', 'Section'],
      rows: [
        ['Revocation before the authority is used', 'Effective', 'Section 203'],
        ['Authority partly used', 'Acts already done still bind', 'Section 204'],
        ['Agent has an interest in the subject-matter', 'Cannot be ended to the prejudice of that interest, without an express contract', 'Section 202'],
        ['Fixed period ended early without sufficient cause', 'Compensation', 'Section 205'],
        ['Fixed term runs out', 'The agency ends, whether or not its purpose was achieved', '—'],
        ['Principal personally does what the agent was to do', 'Implied revocation', 'Section 207'],
        ['No reasonable notice', 'Damage made good', 'Section 206'],
        ['Third person has not heard of the termination', 'Not yet effective for that person', 'Section 208'],
      ],
    },
  },
  { type: 'why', md: 'Why is a principal bound where the agent had no real authority at all, as in Section 237? The third person cannot look inside the private arrangement and can go only on what the principal says and does. A principal who creates the impression should bear its cost, rather than the outsider who relied on it.' },
  { type: 'check', question: lessonChecks[0] as Question },
  { type: 'why', md: 'Why can a third person hold either the agent or the principal when the name is withheld? The third person agreed without knowing who stood behind the agent, so the agent’s own credit was all that could be relied on. That is why the agent is bound (Section 230). The principal still got the contract, so the principal stays liable as well (Section 233).' },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L10.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Agent and principal (Section 182)', 'An agent is a person employed to do any act for another, or to represent another in dealings with third persons. The person so represented is the principal. The rule rests on the maxim “qui facit per alium, facit per se”: whoever acts through an agent is acting personally.', 'A fruit grower appoints a dealer in another city to sell the crop.', 'Thinking an agent must be a salaried employee.'),
  card(2, 'c1', 'Who may be principal and agent (Sections 183 and 184)', 'Only an adult of sound mind may employ an agent. Any person may be an agent as between principal and third persons, but a minor agent is not responsible to the principal.', 'A 17-year-old agent’s sale binds the adult principal; the minor does not answer to the principal for negligence.', 'Saying a minor cannot be an agent.'),
  card(3, 'c1', 'Consideration and scope of authority (Sections 185 and 188)', 'No consideration is needed to create an agency. An agent has authority for every lawful thing necessary to do the act; one running a business, also for what is usually done in it.', 'A store manager may buy the usual stock without a special instruction.', 'Applying the general rule on consideration to agency.'),
  card(4, 'c2', 'Express and implied authority (Sections 186 and 187)', 'Express authority is given by words spoken or written. Implied authority is inferred from the circumstances of the case.', 'Spoken: “Buy me twenty sacks of wheat.” Implied: leaving someone in charge of a shop.', 'Thinking oral authority is implied.'),
  card(5, 'c2', 'Agency by estoppel (Section 237)', 'A principal whose words or conduct induce a third person to believe an unauthorised act is within the agent’s authority is bound by it.', 'An owner tells a seller that all purchases go through a named person, who in truth has no authority.', 'Looking only for real authority.'),
  card(6, 'c2', 'Agency by necessity (Section 189)', 'In an emergency an agent may do all acts to protect the principal from loss that a person of ordinary prudence would do in that person’s own case. The agent must be unable to reach the principal in the time available, the necessity must be real, and the agent must act in good faith and in the most reasonable way, holding the goods concerned.', 'A landslide blocks the road, the fruit is ripening, the owner cannot be reached: the agent sells nearby.', 'Treating a better price as an emergency.'),
  card(7, 'c3', 'Ratification (Sections 196 and 197)', 'A person may ratify or disown an act done on that person’s behalf without authority. If ratified, the same effects follow as if it were authorised. It may be expressed or implied in conduct.', 'Knowingly using a machine bought without authority ratifies the purchase.', 'Thinking ratification must be in words.'),
  card(8, 'c3', 'Limits of ratification (Sections 198 to 200)', 'Materially defective knowledge makes it invalid; ratifying a part ratifies the whole; it cannot subject a third person to damages or end that person’s right or interest. It must also be made within a reasonable time, be communicated to the other party, and concern an act that is not void or illegal.', 'A principal cannot keep the van and refuse the service plan sold with it.', 'Trying to ratify only the useful part.'),
  card(9, 'c4', 'When an agent may delegate (Section 190)', 'An agent cannot employ another for what the agent undertook to do personally, unless the custom of the trade allows a sub-agent or the nature of the agency requires one. An appointment is also proper where the terms of appointment contemplated it or an unforeseen emergency made it necessary.', 'A clearing agent uses a local firm at a distant port, as the trade does.', 'Assuming an agent may always delegate.'),
  card(10, 'c4', 'Sub-agent (Sections 191 to 193)', 'Employed by and under the control of the agent. If properly appointed, the sub-agent binds the principal, the agent answers to the principal, and the sub-agent answers to the principal only for fraud or wilful wrong. If not, the agent alone answers and the principal is not bound. A sub-agent cannot sue the principal for remuneration.', 'A sub-agent’s careless sale: the principal claims from the agent.', 'Suing a sub-agent directly for negligence.'),
  card(11, 'c4', 'Substituted agent (Sections 194 and 195)', 'A person named by the agent under the principal’s authority to act for the principal. That person is the principal’s own agent, and the agent is not responsible if ordinary prudence was used in choosing. A substituted agent can sue the principal for remuneration.', 'A broker named at the owner’s request, who then deals with the owner directly.', 'Calling every person brought in a sub-agent.'),
  card(12, 'c5', 'Directions, skill and communication (Sections 211, 212 and 214)', 'Follow the principal’s directions, or the custom of the business; make good any loss and account for any profit from departing from them; use skill and diligence, compensating the direct consequences of neglect but not remote loss; in a difficulty seek instructions.', 'Told to sell for cash, the agent sells on credit: the agent bears the loss.', 'Thinking a profit from disobedience belongs to the agent.'),
  card(13, 'c5', 'Own-account dealing and money (Sections 213, 215, 216 and 218)', 'Render accounts on demand. Deal on one’s own account only with consent after full disclosure; otherwise the principal may repudiate in the stated cases and may claim any benefit. Pay over sums received, subject to deductions. Make no secret profit, and do not use confidential information against the principal.', 'Agent buys a plot for ₹ 18,00,000 and secretly resells to the principal for ₹ 21,00,000: ₹ 3,00,000 is claimable.', 'Thinking a fair price excuses a secret dealing.'),
  card(14, 'c6', 'Retainer and remuneration (Sections 217, 219 and 220)', 'An agent may deduct advances, expenses properly incurred and remuneration from sums received. Payment falls due on completion of the act, unless agreed otherwise, and none is due for the part misconducted. With no agreed amount, the usual remuneration of the business is payable.', 'Sales ₹ 1,00,000 at 5% with ₹ 3,000 expenses: pay over ₹ 92,000.', 'Taking commission on the misconducted sale.'),
  card(15, 'c6', 'Agent’s lien (Section 221)', 'Unless the contract says otherwise, an agent may retain the principal’s goods, papers and other property received until the commission, disbursements and services due in respect of them are paid or accounted for. The lien is lost if possession is lost or the right is waived.', 'An unpaid agent holds the unsold stock and shipping papers.', 'Extending the lien to property never received.'),
  card(16, 'c6', 'Indemnity and compensation (Sections 222 to 225)', 'The principal indemnifies the agent for lawful acts within authority and for acts done in good faith, though they injure third persons, but not for criminal acts. The principal compensates injury caused by the principal’s neglect or want of skill.', 'An agent told to sell goods that turn out to be someone else’s is indemnified.', 'Claiming indemnity for a crime.'),
  card(17, 'c7', 'Contracts through an agent (Sections 226 and 229)', 'A contract through an agent has the same consequences as if the principal made it in person. Notice to the agent in the course of the business counts as notice to the principal, as between the principal and third parties.', 'A buyer tells the selling agent of a defect: the principal is taken to know.', 'Thinking the agent is the contracting party.'),
  card(18, 'c7', 'Excess of authority (Sections 227 and 228)', 'If the excess can be separated, only the part within authority binds as between agent and principal. If it cannot, the principal need not recognise the transaction.', 'Chairs and tables priced apart: separable. One lump sum: not separable.', 'Working out a share of a lump sum.'),
  card(19, 'c7', 'Fraud and pretended agents (Sections 235, 236 and 238)', 'An agent’s fraud in the course of the business affects the agreement as if the principal’s; outside the authority it does not. A pretended agent must compensate the third person if the alleged principal does not ratify, and cannot require performance when acting on the person’s own account.', 'A car salesman’s false mileage figure counts against the owner of the showroom.', 'Saying the agent’s fraud is never the principal’s concern.'),
  card(20, 'c8', 'Agent’s personal liability (Section 230)', 'An agent cannot personally enforce or be bound by a contract for the principal, unless so agreed. Such a contract is presumed for a merchant resident abroad, for an unnamed principal, and for a disclosed principal who cannot be sued. Besides these, a pretended agent (Section 235) and an agent who exceeds authority and misleads the third person are personally liable.', 'An agent buying “for a client” without naming the client is personally liable.', 'Saying an agent is never personally liable.'),
  card(21, 'c8', 'Choosing whom to hold (Sections 233 and 234)', 'Where the agent is personally liable, the third person may hold the agent, the principal or both, unless the third person induced a belief that only one would be held liable.', 'A seller tells the principal to rely on the agent alone, and the principal pays the agent: the seller cannot claim from the principal.', 'Thinking the agent’s liability frees the principal.'),
  card(22, 'c8', 'Unknown principal (Sections 231 and 232)', 'A principal unknown to the other party may require performance, subject to that party’s rights against the agent. If the principal appears before completion, that party may refuse on showing it would not otherwise have contracted.', 'A seller sets off an old debt owed by the agent against the unknown principal.', 'Saying an unknown principal can never enforce.'),
  card(23, 'c9', 'How an agency ends (Sections 201 and 210)', 'By revocation, renunciation, completion of the business, death or unsoundness of mind of either party, or the principal being adjudicated an insolvent. The expiry of a fixed term also ends it, whether or not its purpose was achieved, and winding up of a company or dissolution of a firm has the same effect as death. A sub-agent’s authority ends with the agent’s.', 'The principal dies: the agency ends, and the agent protects what is entrusted until the representatives act (Section 209).', 'Reading insolvency as covering the agent.'),
  card(24, 'c9', 'Limits on revocation (Sections 202 to 204 and 207)', 'No revocation to the prejudice of an agent’s interest in the subject-matter, without an express contract, and such an agency survives the principal’s death or insanity. Revocation is allowed before the authority is exercised, but not for acts already done. Revocation and renunciation may be implied in conduct.', 'An agent who lent money and may repay it from the sale of the orchard cannot be revoked.', 'Treating a commission as an interest.'),
  card(25, 'c9', 'Compensation, notice and effect (Sections 205, 206 and 208)', 'Fixed-period agency ended early without sufficient cause: whoever ended it compensates the other. No reasonable notice: damage made good, by either side. Termination takes effect for the agent, and for third persons, when each comes to know of it.', 'A mill that has not heard of the revocation may still hold the principal liable.', 'Thinking termination takes effect for everyone at once.'),
  card(26, 'c2', 'Agency by operation of law', 'Where the law itself treats one person as the agent of another, no appointment is needed. A partner is the agent of the firm for the purposes of its business.', 'A partner buys stock for the firm in the ordinary way: the firm is bound, though no one appointed the partner.', 'Looking for words or conduct of appointment.'),
  card(27, 'c2', 'A wife’s implied authority', 'A wife living with the husband in a home of their own has implied authority to pledge the husband’s credit for necessaries, unless the husband forbade it, the goods are not necessaries, enough money was given to the seller’s knowledge, or the seller was told not to give credit. A wife living apart through no fault, and not maintained, has the same authority.', 'A wife buys everyday clothes on credit: the seller may claim from the husband.', 'Thinking a spouse needs an express appointment.'),
];

// ---------------------------------------------------------------- hand-written questions

const base = (n: number, conceptId: string, difficulty: Question['difficulty'], marks: number) => ({
  id: `hw:${T}:${String(n).padStart(2, '0')}`,
  templateId: 'handwritten',
  topicId: T,
  conceptId,
  difficulty,
  marks,
});

const handwritten: Question[] = [
  {
    ...base(1, 'c1', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nArun Pathak agreed to sell Sunita Lal’s scooter for nothing, as a friend. Because Arun gets no payment, Arun is not Sunita’s agent.` },
    conventions: [ACT],
    hints: ['Does an agency need consideration?'],
    working: [{ title: 'Check the statement', text: 'Section 185: no consideration is necessary to create an agency.' }],
    explanation: 'False. An unpaid agent is still an agent.',
    answer: false,
    reason: 'Section 185 says no consideration is necessary to create an agency, so Arun is Sunita’s agent though unpaid.',
    errors: [{ value: true, mistake: 'Applied the general rule on consideration.', why: 'Section 185 is a special rule for agency.', key: true }],
  },
  {
    ...base(2, 'c2', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Pooja Rawat regularly told a timber yard, “Vinod Gill buys for me.” Vinod in truth had no such authority. Relying on this, the yard supplied timber to Vinod for Pooja. How did the agency arise?' },
    conventions: [ACT],
    hints: ['What created the yard’s belief?'],
    working: [{ title: 'Apply the provision', text: 'Section 237: Pooja’s words induced the belief.' }],
    explanation: 'Agency by estoppel: Pooja’s words led the yard to believe in an authority, so Pooja cannot deny it.',
    options: [
      { id: 'a', text: 'Express agency' },
      { id: 'b', text: 'Agency by estoppel' },
      { id: 'c', text: 'Agency by necessity' },
      { id: 'd', text: 'Agency by ratification' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took a statement to the yard as an appointment of Vinod.', why: 'The words gave Vinod no authority; they created a belief in the yard.', key: true },
      { value: 'c', mistake: 'Saw an emergency that is not there.', why: 'Section 189 needs an emergency.' },
      { value: 'd', mistake: 'Looked for an adoption after the event.', why: 'Pooja adopted nothing; the words came first.' },
    ],
  },
  {
    ...base(3, 'c3', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nFarida Mirza’s friend, with no authority, bought a sofa set and a table for Farida in one transaction. Farida, knowing the facts, can keep the sofa set and refuse the table.` },
    conventions: [ACT],
    hints: ['Section 199 deals with part of a transaction.'],
    working: [{ title: 'Check the statement', text: 'Ratifying part ratifies the whole of the transaction.' }],
    explanation: 'False. By keeping the sofa set Farida ratifies the whole transaction.',
    answer: false,
    reason: 'Under Section 199 a person ratifying an unauthorised act ratifies the whole of the transaction of which it formed a part.',
    errors: [{ value: true, mistake: 'Thought a person may ratify only the useful part.', why: 'Section 199 extends ratification to the whole.', key: true }],
  },
  {
    ...base(4, 'c4', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Raghav Saini, an agent with authority to appoint, engaged a sub-agent, Mala Rastogi, who carelessly lost goods of the principal, Omkar Rajan. Mala committed no fraud. From whom can Omkar recover the loss?' },
    conventions: [ACT],
    hints: ['Section 192 sets the line at fraud or wilful wrong.'],
    working: [{ title: 'Apply the provision', text: 'The agent answers to the principal; the sub-agent answers to the agent.' }],
    explanation: 'Only from Raghav: under Section 192 a properly appointed sub-agent answers to the principal only for fraud or wilful wrong.',
    options: [
      { id: 'a', text: 'Only from Mala' },
      { id: 'b', text: 'From either Raghav or Mala' },
      { id: 'c', text: 'Only from Raghav' },
      { id: 'd', text: 'From neither of them' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Sent the principal after the person at fault.', why: 'A sub-agent does not answer to the principal for negligence.', key: true },
      { value: 'b', mistake: 'Applied the fraud rule to negligence.', why: 'Mala committed no fraud or wilful wrong.' },
      { value: 'd', mistake: 'Thought a proper appointment frees the agent.', why: 'Section 192 keeps the agent responsible.' },
    ],
  },
  {
    ...base(5, 'c6', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Mahesh Vyas sold goods for Tara Prasad and received ₹ 4,00,000. The commission is 5% of sales, and Mahesh properly spent ₹ 12,000 on freight. How much must Mahesh pay over to Tara?' },
    conventions: [ACT, WHOLE],
    hints: ['Section 217 lists what may be retained.'],
    working: [{ title: 'Pay over', text: '₹ 4,00,000 - ₹ 20,000 - ₹ 12,000 = ₹ 3,68,000' }],
    explanation: 'Mahesh retains ₹ 20,000 commission and ₹ 12,000 expenses and pays over ₹ 3,68,000 (Sections 217 and 218).',
    options: [
      { id: 'a', text: '₹ 3,68,000' },
      { id: 'b', text: '₹ 4,00,000' },
      { id: 'c', text: '₹ 3,80,000' },
      { id: 'd', text: '₹ 3,88,000' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Allowed no deductions.', why: 'Section 217 allows the retainer.', key: true },
      { value: 'c', mistake: 'Left out the expenses.', why: 'Expenses properly incurred may be retained.' },
      { value: 'd', mistake: 'Left out the commission.', why: 'Remuneration may be retained.' },
    ],
  },
  {
    ...base(6, 'c8', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nAn agent buying goods in Delhi for a merchant resident in Singapore is presumed to be personally bound by the contract.` },
    conventions: [ACT],
    hints: ['Section 230 lists three presumptions.'],
    working: [{ title: 'Check the statement', text: 'Section 230 presumes a contract making the agent personally liable in this case.' }],
    explanation: 'True. This is the first of the three cases in Section 230.',
    answer: true,
    reason: 'Section 230 presumes a contract making the agent personally liable where the contract is for the sale or purchase of goods for a merchant resident abroad.',
    errors: [{ value: false, mistake: 'Applied the default rule.', why: 'A merchant resident abroad is a listed exception.', key: true }],
  },
  {
    ...base(7, 'c9', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Beena Roy appointed Jay Dutta as selling agent for four years. After a year, without sufficient cause and on reasonable notice, Beena ended the agency. What is the result?' },
    conventions: [ACT],
    hints: ['Section 205 covers agencies for a period of time.'],
    working: [{ title: 'Apply the provision', text: 'The agency ends, but there is compensation for a revocation without sufficient cause.' }],
    explanation: 'The agency ends and Beena must compensate Jay (Section 205).',
    options: [
      { id: 'a', text: 'The agency continues for the four years' },
      { id: 'b', text: 'The agency ends and Beena owes nothing' },
      { id: 'c', text: 'The agency ends and Beena must compensate Jay' },
      { id: 'd', text: 'The agency ends and Jay must compensate Beena' },
    ],
    answer: 'c',
    errors: [
      { value: 'b', mistake: 'Forgot the fixed period.', why: 'Section 205 requires compensation.', key: true },
      { value: 'a', mistake: 'Confused the power to end with the right to end.', why: 'The agency ends; the remedy is compensation.' },
      { value: 'd', mistake: 'Reversed the parties.', why: 'Beena ended the agency without cause.' },
    ],
  },
  {
    ...base(8, 'c5', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nNaina Bedi, a commission agent, disobeyed an instruction and made an extra profit on a sale. Naina may keep the extra profit, because the principal lost nothing.` },
    conventions: [ACT],
    hints: ['Section 211 covers both loss and profit.'],
    working: [{ title: 'Check the statement', text: 'Section 211: if any profit accrues, the agent must account for it.' }],
    explanation: 'False. Naina must account for the profit.',
    answer: false,
    reason: 'Under Section 211 an agent who departs from the principal’s directions must make good any loss and must account for any profit.',
    errors: [{ value: true, mistake: 'Thought the duty to account depends on a loss.', why: 'Section 211 covers profit separately.', key: true }],
  },
  {
    ...base(9, 'c7', 'complex', 7),
    kind: 'long',
    prompt: {
      text: 'Kartik Soni runs a dairy. Kartik appointed Leena Dhar as agent to buy milk cans, and told Leena not to buy on credit. Kartik had earlier told Malabar Metal Works, in Leena’s presence, that the dairy would honour Leena’s orders on the usual monthly credit. Leena ordered cans from Malabar Metal Works on monthly credit. The works knew nothing of the private instruction. Kartik refuses to pay.\n\nIs Kartik liable to the works? What would be your answer if Kartik had told the works of the private instruction before Leena placed the order?',
    },
    conventions: [ACT],
    hints: ['Section 237 deals with a belief the principal induces.'],
    working: [{ title: 'Plan the answer', text: 'State the provision, apply it, conclude; then repeat for the changed facts.' }],
    explanation: 'Kartik is liable, because Kartik’s words induced the works to believe in the authority. On the changed facts: Kartik would not be liable for the credit purchase, as the works knew Leena had no authority to buy on credit.',
    steps: [
      { text: 'Provision: Under Section 237, when an agent has without authority incurred obligations to third persons for the principal, the principal is bound if the principal has by words or conduct induced them to believe the obligations were within the agent’s authority.', marks: 2 },
      { text: 'Facts applied: Buying on credit was outside Leena’s authority, but Kartik’s statement induced the works to believe it was within it, and the works did not know of the private instruction.', marks: 2 },
      { text: 'Conclusion: Kartik is liable to the works for the price.', marks: 1 },
      { text: 'Variation: If the works knew of the private instruction, it did not act on any belief induced by Kartik, so Section 237 does not apply.', marks: 1 },
      { text: 'Variation conclusion: Kartik would not be bound by the credit purchase.', marks: 1 },
    ],
  },
  {
    ...base(10, 'c9', 'complex', 7),
    kind: 'long',
    prompt: {
      text: 'Gopal Rege was the agent of Ila Sen to manage and sell a lodge in Shimla, with no fixed period and with no interest in the lodge. Ila died on 3 March while abroad. Gopal did not learn of it until 20 March. On 10 March Gopal sold the furniture to Ranjit Malik, who also knew nothing of the death. Ila’s heirs say the sale is not binding.\n\nDecide the claim. What would be your answer if Gopal and Ranjit had both known of the death on 10 March?',
    },
    conventions: [ACT],
    hints: ['Section 201 says what ends the agency; Section 208 says when it takes effect.'],
    working: [{ title: 'Plan the answer', text: 'State the provision, apply it, conclude; then repeat for the changed facts.' }],
    explanation: 'The sale binds Ila’s estate, because the termination had not become known to Gopal or Ranjit. On the changed facts: the sale would not bind the estate, as the termination had taken effect for both.',
    steps: [
      { text: 'Provision: Under Section 201, an agency is ended by the death of the principal. Under Section 208, the termination of an agent’s authority does not, as regards the agent, take effect before it becomes known to the agent, or, as regards third persons, before it becomes known to them.', marks: 2 },
      { text: 'Facts applied: Ila’s death ended the agency, but neither Gopal nor Ranjit knew of it on 10 March, so as regards them the termination had not taken effect.', marks: 2 },
      { text: 'Conclusion: The sale binds Ila’s estate, and the heirs’ claim fails.', marks: 1 },
      { text: 'Variation: If both knew of the death on 10 March, the termination had taken effect for both, and Gopal had no authority left. Gopal’s remaining duty was to protect the interests entrusted (Section 209).', marks: 1 },
      { text: 'Variation conclusion: The sale would not bind the estate.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: agent and principal'),
  cardsLevel(T, 2, 'Cards: the law of agency'),
  questionLevel(T, 3, 'recognition', 'Who is the agent, and how did it begin?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'Creation and ratification', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2', 'c3'],
    handwrittenIds: hw(3),
  }),
  questionLevel(T, 5, 'guided', 'Sub-agents and who pays', 6, 0.7, {
    templateIds: ['L10.mcq-sub-or-substituted', 'L10.mcq-delegate-liability', 'L10.tf-delegation'],
    handwrittenIds: hw(4),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Duties and rights of the agent', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c5', 'c6'],
    handwrittenIds: hw(5, 8),
  }),
  questionLevel(T, 7, 'medium', 'Principal, agent and third persons', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['medium'],
    conceptIds: ['c7', 'c8'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 8, 'medium', 'Ending the agency', 6, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c9'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 9, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['mcq', 'set'],
    difficulty: ['complex'],
  }),
  questionLevel(T, 10, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'set'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 11, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'set'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 12, 'long', 'Exam-length cases', 3, 0.6, {
    templateIds: ['L10.long-ratification-case', 'L10.long-subagent-case', 'L10.long-duties-case', 'L10.long-rights-case', 'L10.long-principal-case', 'L10.long-undisclosed-case', 'L10.long-termination-case', 'L10.long-modes', 'L10.long-distinguish'],
    handwrittenIds: hw(9, 10),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Agent', definition: 'A person employed to do any act for another, or to represent another in dealings with third persons (Section 182).' },
  { term: 'Principal', definition: 'The person for whom an agent acts, or who is so represented (Section 182).' },
  { term: 'Express authority', definition: 'Authority given by words spoken or written (Section 187).' },
  { term: 'Implied authority', definition: 'Authority inferred from the circumstances of the case (Section 187).' },
  { term: 'Agency by estoppel', definition: 'Agency a principal cannot deny, having led a third person by words or conduct to believe in it (Section 237).' },
  { term: 'Agency by operation of law', definition: 'Agency that arises because the law itself treats one person as the agent of another, as with a partner and the firm.' },
  { term: 'Agency by necessity', definition: 'Authority an agent has in an emergency to protect the principal from loss (Section 189).' },
  { term: 'Ratification', definition: 'Adopting an act done on one’s behalf without authority, with the same effects as if it had been authorised (Section 196).' },
  { term: 'Sub-agent', definition: 'A person employed by, and acting under the control of, the original agent in the business of the agency (Section 191).' },
  { term: 'Substituted agent', definition: 'A person named by an agent, under authority from the principal, to act for the principal, who becomes an agent of the principal (Section 194).' },
  { term: 'Right of retainer', definition: 'An agent’s right to deduct advances, expenses and remuneration from sums received in the agency (Section 217).' },
  { term: 'Agent’s lien', definition: 'An agent’s right to retain the principal’s property received until the amount due in respect of it is paid or accounted for (Section 221).' },
  { term: 'Agency coupled with an interest', definition: 'An agency where the agent has an interest in the subject-matter, which cannot be ended to the prejudice of that interest without an express contract (Section 202).' },
  { term: 'Revocation', definition: 'The principal’s ending of the agent’s authority (Sections 201 and 203).' },
  { term: 'Renunciation', definition: 'The agent’s giving up of the business of the agency (Section 201).' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    title: 'Agency',
    summary:
      'Who may be agent and principal; the ways an agency arises; ratification and its limits; sub-agents and substituted agents; the duties and rights of an agent; how far a principal answers to third persons; the undisclosed principal and the agent’s personal liability; and how an agency ends.',
    order: 10,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
