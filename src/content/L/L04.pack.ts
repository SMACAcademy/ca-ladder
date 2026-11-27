/**
 * L04 Capacity, free consent, legality and void agreements: the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Who may contract (minors, persons of unsound mind,
 * persons disqualified by law), when consent is free (coercion, undue influence, fraud,
 * misrepresentation, mistake), lawful consideration and object, the agreements the Indian Contract
 * Act, 1872 declares void, and whether each flaw makes an agreement void or voidable.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L04';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const ACT = 'The Indian Contract Act, 1872 applies as currently in force.';
const MINOR_AGE = 'A minor is a person who has not completed 18 years of age.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Minors’ agreements',
    oneLiner: 'An agreement with a minor is void from the start and cannot be ratified, but a minor may be a promisee, and necessaries are paid for out of the minor’s property.',
    links: ['c2', 'c8'],
  },
  {
    id: 'c2',
    title: 'Unsound mind and disqualified persons',
    oneLiner: 'A person must be able to understand a contract and judge its effect when making it, and some adults are disqualified by law from contracting.',
    links: ['c1', 'c8'],
  },
  {
    id: 'c3',
    title: 'Coercion and undue influence',
    oneLiner: 'Consent obtained by a threat of a crime or unlawful detaining of property, or by the abuse of a dominant position, is not free and makes the contract voidable.',
    links: ['c4', 'c8'],
  },
  {
    id: 'c4',
    title: 'Fraud and misrepresentation',
    oneLiner: 'A false statement or concealment meant to deceive is fraud; an honest false statement is misrepresentation; both make the contract voidable, but only fraud gives damages.',
    links: ['c3', 'c5', 'c8'],
  },
  {
    id: 'c5',
    title: 'Mistake',
    oneLiner: 'A mistake of both parties about an essential fact makes the agreement void; a one-sided mistake, a mistake of Indian law or a wrong opinion of value does not.',
    links: ['c4', 'c8'],
  },
  {
    id: 'c6',
    title: 'Lawful consideration and object',
    oneLiner: 'An agreement is void if its object or consideration is forbidden by law, defeats a law, is fraudulent, injures a person or property, is immoral or opposes public policy.',
    links: ['c7', 'c8'],
  },
  {
    id: 'c7',
    title: 'Agreements expressly declared void',
    oneLiner: 'Restraints of marriage, trade and legal proceedings, uncertain agreements and wagers are void, subject to the exceptions in each section.',
    links: ['c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'Void or voidable: the effect of each flaw',
    oneLiner: 'Lack of capacity, a shared mistake of fact, an unlawful object or an expressly void term makes an agreement void; a defect of free consent makes it voidable by the party affected.',
    links: ['c1', 'c3', 'c4', 'c5', 'c6', 'c7'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L04:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nIn the story, Ishaan Mehta is personally liable for the hostel bill of ₹ 38,000, so the hostel can recover it out of Ishaan’s future earnings.` },
    conventions: [ACT, MINOR_AGE],
    hints: ['Ishaan is 17. Look at Section 68.'],
    working: [{ title: 'Check the statement', text: 'Food and lodging are necessaries, so the hostel is reimbursed out of the property of Ishaan, not by making Ishaan personally liable.' }],
    explanation: 'False. Section 68 lets the supplier of necessaries be reimbursed out of the property of the minor; the minor is not personally liable, so future earnings cannot be reached.',
    answer: false,
    reason: 'Under Section 68 the supplier of necessaries to a minor is reimbursed only out of the minor’s property; the minor is not personally liable.',
    errors: [{ value: true, mistake: 'Made the minor personally liable for necessaries.', why: 'Section 68 gives a claim against the minor’s property only.', key: true }],
  },
  {
    id: 'lesson:L04:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'In the story, Naveen Pillai signed the sale of the shop only because Ajay Thakur threatened to damage it. What is the status of that sale?' },
    conventions: [ACT],
    hints: ['A threat to commit a crime is coercion.', 'What does coercion do to a contract: make it void or voidable?'],
    working: [{ title: 'Apply Sections 15 and 19', text: 'The threat is coercion, so the consent of Naveen was not free and the contract is voidable at the option of Naveen.' }],
    explanation: 'Coercion makes a contract voidable at the option of the party whose consent was caused by it, here Naveen Pillai.',
    options: [
      { id: 'a', text: 'Void' },
      { id: 'b', text: 'Voidable at the option of Naveen Pillai' },
      { id: 'c', text: 'Voidable at the option of Ajay Thakur' },
      { id: 'd', text: 'Valid' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Treated coercion as making the contract void.', why: 'A defect of consent makes the contract voidable, not void.', key: true },
      { value: 'c', mistake: 'Gave the choice to the wrongdoer.', why: 'Only the party whose consent was not free may avoid the contract.' },
      { value: 'd', mistake: 'Ignored the threat.', why: 'Consent caused by coercion is not free consent.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Three deals and a bet**',
      'Ishaan Mehta is 17 and studying away from home. A hostel has given Ishaan food and lodging for a year on credit, and the bill of ₹ 38,000 is unpaid. Ishaan also owns a small plot inherited from a grandparent.',
      '',
      'Across town, Naveen Pillai has just signed away a shop to Ajay Thakur. Naveen had refused to sell, until Ajay threatened to wreck the place. And Ajay, pleased with the bargain, bet a friend ₹ 5,000 that a particular cricket team would win on Sunday.',
      '',
      'Which of these agreements can be enforced in a court? The Indian Contract Act gives a different answer for each, and the reason lies in **Section 10**: an agreement is a contract only if it is made by the free consent of parties competent to contract, for a lawful consideration and with a lawful object, and is not expressly declared void.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the law sorts flaws into void and voidable**',
      'Some flaws go to the root: a party who cannot contract at all, a thing that never existed, an object the law forbids. Such an agreement is **void**; it has no legal effect for anyone.',
      'Other flaws only spoil one party’s consent: a threat, an abuse of trust, a lie. Here the law lets the wronged party choose: the contract is **voidable** at that party’s option, and binds until avoided.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The rules in brief**',
      '• **Capacity (Sections 11 and 12).** A minor (under 18) cannot contract: the agreement is void from the start, cannot be ratified at majority, and a lie about age changes nothing. A minor may still be a promisee. A person must be of sound mind, able to understand the contract and judge its effect, at the time of contracting. Alien enemies, convicts under sentence, insolvents (as to property vested in the receiver) and companies acting beyond their objects are disqualified, and foreign ambassadors cannot be sued without the consent of the Central Government.',
      '• **Necessaries (Section 68).** Whoever supplies necessaries to a person who cannot contract is reimbursed a reasonable price out of that person’s property; there is no personal liability.',
      '• **Free consent (Sections 14 to 22).** Coercion (Section 15: an act forbidden by the penal law, now the Bharatiya Nyaya Sanhita, 2023, or unlawful detaining of property), undue influence (Section 16), fraud (Section 17) and misrepresentation (Section 18) make the contract voidable (Sections 19 and 19A). Mere silence is not fraud unless there is a duty to speak or silence equals speech. A shared mistake of essential fact makes the agreement void (Section 20); a one-sided mistake or a mistake of Indian law does not (Sections 21 and 22).',
      '• **Legality (Sections 23 to 30).** An unlawful object or consideration makes the agreement void (Sections 23 and 24). Restraints of marriage (26), trade (27) and legal proceedings (28), uncertain agreements (29) and wagers (30) are void, each with its own exceptions.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Each flaw and its effect',
      head: ['Flaw', 'Section', 'Effect', 'Who can act on it'],
      rows: [
        ['Minor or person of unsound mind', '11, 12', 'Void from the start', 'No one can enforce it against the incapable party'],
        ['Coercion', '15, 19', 'Voidable', 'The party coerced'],
        ['Undue influence', '16, 19A', 'Voidable; may be set aside on just terms', 'The party influenced'],
        ['Fraud', '17, 19', 'Voidable, with damages', 'The party deceived'],
        ['Misrepresentation', '18, 19', 'Voidable, no damages for fraud', 'The party misled'],
        ['Mistake of essential fact by both parties', '20', 'Void', '—'],
        ['Unlawful object or consideration', '23, 24', 'Void', '—'],
        ['Restraint of marriage, trade or legal proceedings; uncertainty; wager', '26 to 30', 'Void, unless an exception applies', '—'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Answering a case question on validity',
    steps: [
      { title: 'Provision', md: 'State the section that decides the point, with its key words: for example, Section 15 for coercion or Section 27 for a restraint of trade.' },
      { title: 'Exception', md: 'If the section has an exception (goodwill, arbitration, a minor’s marriage, a horse-race prize, ordinary diligence), state it too.' },
      { title: 'Facts applied', md: 'Take each fact that matters and match it to the words of the section: who threatened whom, who knew what, what was restrained and how far.' },
      { title: 'Conclusion', md: 'Say in one line whether the agreement is valid, void or voidable, at whose option, and what the party asking can recover.' },
    ],
  },
  {
    type: 'example',
    title: 'Worked example: necessaries supplied to a minor',
    md: [
      'Ishaan Mehta, aged 17, owns a plot worth ₹ 4,00,000 and has no one else to provide for daily needs. The table lists what was supplied on credit.',
      '',
      '**Provision.** Section 68: a supplier of necessaries suited to the condition in life of a person incapable of contracting is reimbursed out of that person’s property. Only a reasonable price is reimbursed and there is no personal liability.',
      '**Facts applied.** Food and lodging and the prescribed textbooks meet actual needs; the gaming console does not. The reasonable value of the necessaries is ₹ 36,000 + ₹ 4,500 = ₹ 40,500.',
      '**Conclusion.** The suppliers can recover ₹ 40,500 out of the plot, not the ₹ 43,000 charged, and nothing for the console; Ishaan is not personally liable.',
    ].join('\n'),
    table: {
      head: ['Item', 'Price charged', 'Reasonable value', 'Necessary?'],
      rows: [
        ['Food and lodging for a year', '₹ 38,000', '₹ 36,000', 'Yes'],
        ['Textbooks prescribed for the course', '₹ 5,000', '₹ 4,500', 'Yes'],
        ['A gaming console', '₹ 32,000', '₹ 30,000', 'No'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `${T}-card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'What is the effect of an agreement made by a minor?', 'It is void from the start (Section 11). It cannot be ratified on attaining majority, and the minor cannot be held to it even after lying about age.', 'Pooja Bhatt borrows ₹ 50,000 at 16 and confirms the debt in writing at 18; the lender still cannot sue on the loan.', 'Calling a minor’s agreement voidable, or thinking it can be ratified at 18.'),
  card(2, 'c1', 'What can a supplier of necessaries to a minor recover, and from what?', 'A reasonable price, out of the property of the minor (Section 68). The minor is not personally liable, and the parents are not liable merely as parents.', 'Food and lodging worth ₹ 36,000 supplied to a minor who owns a plot: ₹ 36,000 is recovered out of the plot.', 'Allowing the price charged, or suing the minor personally.'),
  card(3, 'c2', 'What is the test of a sound mind for contracting?', 'Whether the person, at the time of contracting, can understand the contract and form a rational judgement as to its effect on that person’s interests (Section 12).', 'Arun Shah, usually of sound mind, signs a promise to pay ₹ 75,000 for old furniture while delirious with fever; the agreement is void.', 'Judging by intelligence, or by the person’s usual state rather than the state at the time.'),
  card(4, 'c2', 'Name four kinds of persons disqualified from contracting, or restricted, by law.', 'An alien enemy during a war (without Government permission), a convict while under sentence, an insolvent as to property vested in the receiver, and a company acting beyond its objects. A foreign ambassador can contract but cannot be sued without the consent of the Central Government.', 'A convict who agrees from prison to sell a flat worth ₹ 30,00,000 cannot do so until the sentence ends.', 'Thinking an ambassador cannot contract, or that a convict’s incapacity is for life.'),
  card(5, 'c3', 'What is coercion?', 'Committing or threatening to commit an act forbidden by the criminal law, or unlawfully detaining or threatening to detain property, to make a person enter into an agreement (Section 15). It may be used by anyone, against anyone.', 'A warehouse keeper who holds back goods until the owner agrees to pay ₹ 20,000 extra uses coercion.', 'Thinking coercion must come from the other party to the contract.'),
  card(6, 'c3', 'When is undue influence presumed, and who must disprove it?', 'Where one party holds real or apparent authority over the other, stands in a fiduciary relation, or deals with someone weakened by age, illness or distress (Section 16(2)). If such a party makes an unconscionable bargain, that party must prove there was no undue influence (Section 16(3)).', 'A doctor buys a patient’s plot worth ₹ 20,00,000 for ₹ 8,00,000 during treatment; the doctor must prove the bargain was fair.', 'Presuming undue influence between spouses, or between landlord and tenant.'),
  card(7, 'c4', 'What does fraud include?', 'Stating as a fact what one knows to be untrue, active concealment, a promise made with no intention of keeping it, and any other act fitted to deceive, all done to deceive or to induce the contract (Section 17).', 'A seller who paints over cracks before selling a house for ₹ 45,00,000 commits fraud without saying a word.', 'Thinking fraud needs a spoken lie.'),
  card(8, 'c4', 'How does misrepresentation differ from fraud?', 'In misrepresentation the maker believes the false statement to be true (Section 18). Both make the contract voidable, but damages for deceit are available only for fraud.', 'A seller who honestly repeats a wrong output figure from an old brochure when selling a ₹ 3,00,000 machine misrepresents.', 'Giving damages for an innocent misrepresentation.'),
  card(9, 'c4', 'Is silence fraud?', 'Mere silence is not fraud, unless the person keeping silent has a duty to speak or the silence is itself equivalent to speech (Explanation to Section 17).', 'A buyer of a ₹ 6,00,000 tractor says, "If you say nothing I shall take it to be sound"; staying silent about a known defect is then fraud.', 'Treating every silence about a defect as fraud.'),
  card(10, 'c5', 'When does a mistake make an agreement void?', 'When both parties are mistaken about a matter of fact essential to the agreement (Section 20), such as the existence of the subject matter.', 'Tea worth ₹ 2,40,000 that both parties think is in a warehouse had burnt the day before: the agreement is void.', 'Calling a shared mistake of fact voidable.'),
  card(11, 'c5', 'Which mistakes do not affect a contract?', 'A mistake by one party alone (Section 22), a mistake as to Indian law (Section 21) and an erroneous opinion of value (Explanation to Section 20). A mistake as to foreign law counts as a mistake of fact.', 'A buyer who pays ₹ 25,000 for a ring believing, unknown to the seller, that it is solid gold is bound.', 'Letting a party avoid a contract for a mistake only that party made.'),
  card(12, 'c6', 'When is the object or consideration of an agreement unlawful?', 'When it is forbidden by law, would defeat a law, is fraudulent, involves injury to a person or property, is immoral, or is opposed to public policy (Section 23). Such an agreement is void.', 'Paying ₹ 1,00,000 to someone to use influence with officials for a government post is opposed to public policy.', 'Thinking only crimes make an object unlawful.'),
  card(13, 'c6', 'What if part of a single consideration is unlawful?', 'If any part of a single consideration for one or more objects, or any one of several considerations for a single object, is unlawful, the whole agreement is void (Section 24).', 'One salary of ₹ 40,000 a month for running a licensed shop and selling smuggled goods: the whole agreement is void.', 'Trying to enforce the lawful part.'),
  card(14, 'c7', 'Which restraints are void, and what are the exceptions?', 'Restraint of an adult’s marriage (Section 26; a minor’s marriage is excepted), restraint of trade (Section 27; the seller of goodwill within reasonable local limits is excepted) and restraint of legal proceedings (Section 28; arbitration is excepted).', 'A seller of goodwill for ₹ 8,00,000 may agree not to open a similar shop in the same city for three years.', 'Treating every restraint of trade as void, or a restraint after employment as valid.'),
  card(15, 'c7', 'What are uncertain agreements and wagers?', 'An agreement whose meaning is not certain or capable of being made certain is void (Section 29). An agreement by way of wager is void (Section 30), but a subscription of ₹ 500 or more towards a horse-race prize is not unlawful, and insurance and skill competitions are not wagers.', 'A bet of ₹ 5,000 on a cricket match is void; a crossword prize of ₹ 10,000 won by skill is not a wager.', 'Treating insurance as a wager, or a wager as voidable.'),
  card(16, 'c8', 'Void or voidable: how do you tell?', 'Lack of capacity, a shared mistake of essential fact, an unlawful object and the agreements of Sections 26 to 30 make an agreement void. Coercion, undue influence, fraud and misrepresentation make it voidable at the option of the party whose consent was not free.', 'A sale of a shop for ₹ 12,00,000 signed under a threat binds until the seller avoids it; a loan to a 16-year-old binds no one.', 'Giving the option to avoid to the wrongdoer.'),
];

// ---------------------------------------------------------------- hand-written questions

const hwId = (n: number) => `hw:${T}:${String(n).padStart(2, '0')}`;
const hw = (n: number) => ({ id: hwId(n), templateId: 'handwritten', topicId: T });

const handwritten: Question[] = [
  {
    ...hw(1),
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nOn turning 18, Rohit Sinha can ratify a loan agreement made at the age of 16, so that the lender can then sue on it.` },
    conventions: [ACT, MINOR_AGE],
    hints: ['What is the status of a minor’s agreement from the start?'],
    working: [{ title: 'Check the statement', text: 'A minor’s agreement is void from the start; what is void cannot be ratified.' }],
    explanation: 'False. An agreement with a minor is void from the start, and a void agreement cannot be ratified on attaining majority.',
    answer: false,
    reason: 'A minor’s agreement is void from the start, so there is nothing that can be ratified on attaining majority.',
    errors: [{ value: true, mistake: 'Treated a minor’s agreement as one that can be ratified.', why: 'Only a voidable contract can be affirmed; a void agreement has no effect to confirm.', key: true }],
  },
  {
    ...hw(2),
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Harish Menon tells Anil Joshi that unless Anil Joshi sells a scooter to Harish Menon for ₹ 20,000, Harish Menon will burn the standing crop of Anil Joshi. Anil Joshi sells. Which factor affects the consent of Anil Joshi?' },
    conventions: [ACT],
    hints: ['Burning a crop is a crime.'],
    working: [{ title: 'Apply Section 15', text: 'A threat to commit a crime to obtain the sale is coercion.' }],
    explanation: 'Threatening to commit an act forbidden by the criminal law to make a person enter into an agreement is coercion under Section 15.',
    options: [
      { id: 'a', text: 'Undue influence' },
      { id: 'b', text: 'Coercion' },
      { id: 'c', text: 'Fraud' },
      { id: 'd', text: 'None: the consent is free' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Called a threat undue influence.', why: 'There is no relation of dominance between the two; the consent came from a threat of a crime.', key: true },
      { value: 'c', mistake: 'Called a threat fraud.', why: 'Nothing false was stated or hidden; the consent was obtained by a threat.' },
      { value: 'd', mistake: 'Held the consent free.', why: 'Anil Joshi sold only because of the threat.' },
    ],
  },
  {
    ...hw(3),
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Leela Fernandes sells a second-hand laptop to Kunal Arora for ₹ 32,000, saying that the battery was replaced last month. Leela Fernandes honestly believes this after misreading an old repair bill without checking it, but the battery was never replaced. Which statement is correct?' },
    conventions: [ACT],
    hints: ['Did Leela Fernandes believe the statement?'],
    working: [{ title: 'Apply Section 18', text: 'An honest but false statement of fact that induced the sale is misrepresentation.' }],
    explanation: 'Leela Fernandes believed the statement, so there was no intention to deceive: this is misrepresentation, and the contract is voidable at the option of Kunal Arora, without damages for fraud.',
    options: [
      { id: 'a', text: 'It is fraud, so Kunal Arora may rescind and claim damages for fraud.' },
      { id: 'b', text: 'It is misrepresentation, so the contract is voidable at the option of Kunal Arora.' },
      { id: 'c', text: 'It is a mistake of fact by both parties, so the contract is void.' },
      { id: 'd', text: 'Kunal Arora has no remedy, because the seller acted honestly.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Called an honest false statement fraud.', why: 'Fraud needs an intention to deceive; Leela Fernandes believed the statement.', key: true },
      { value: 'c', mistake: 'Called it a shared mistake.', why: 'The buyer was misled by a statement of the seller; this is misrepresentation, not a mistake under Section 20.' },
      { value: 'd', mistake: 'Thought honesty removes every remedy.', why: 'An innocent false statement that induces a contract is misrepresentation, which makes the contract voidable.' },
    ],
  },
  {
    ...hw(4),
    conceptId: 'c5',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nSeema Kohli agrees to buy a car from Rajiv Bose for ₹ 4,50,000. Unknown to both, the car had been stolen from the garage of Rajiv Bose the night before and has not been found. The agreement is void.` },
    conventions: [ACT],
    hints: ['Were both parties mistaken? Was the mistake about a fact essential to the agreement?'],
    working: [{ title: 'Check the statement', text: 'Both believed the car was available for sale; that fact was essential, so Section 20 applies.' }],
    explanation: 'True. Both parties were mistaken about a matter of fact essential to the agreement, so it is void under Section 20.',
    answer: true,
    reason: 'Both parties were mistaken about a matter of fact essential to the agreement, the availability of the car, so the agreement is void under Section 20.',
    errors: [{ value: false, mistake: 'Treated the shared mistake as the risk of one party.', why: 'A mistake of both parties about an essential fact makes the agreement void.', key: true }],
  },
  {
    ...hw(5),
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'For a single salary of ₹ 40,000 a month, Ravi Kumar agrees to manage the licensed medicine shop of Sanjay Bhatt and, from the same shop, to sell goods that Sanjay Bhatt brings in without paying the duty the law requires. What is the status of the agreement?' },
    conventions: [ACT],
    hints: ['Is there one consideration for two objects, one of them unlawful?'],
    working: [{ title: 'Apply Section 24', text: 'One salary is paid for a lawful object and an unlawful object together, so the whole agreement is void.' }],
    explanation: 'Under Section 24, if any part of a single consideration for one or more objects is unlawful, the whole agreement is void.',
    options: [
      { id: 'a', text: 'Void as a whole, because part of a single consideration is for an unlawful object' },
      { id: 'b', text: 'Valid for managing the shop, and void only for selling the goods' },
      { id: 'c', text: 'Valid, because Ravi Kumar did not bring in the goods' },
      { id: 'd', text: 'Voidable at the option of Ravi Kumar' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Split a single consideration.', why: 'One salary covers both objects, so the lawful part cannot be separated; Section 24 voids the whole agreement.', key: true },
      { value: 'c', mistake: 'Thought only the person who brought in the goods is affected.', why: 'Selling the goods is itself part of the object of the agreement.' },
      { value: 'd', mistake: 'Treated an unlawful object as a defect of consent.', why: 'An unlawful object makes the agreement void, not voidable.' },
    ],
  },
  {
    ...hw(6),
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nAn agreement by which Tanvi Joshi, aged 25, promises never to marry in return for ₹ 2,00,000 is void.` },
    conventions: [ACT],
    hints: ['Read Section 26.'],
    working: [{ title: 'Check the statement', text: 'Section 26 voids an agreement in restraint of the marriage of any person other than a minor; Tanvi Joshi is an adult.' }],
    explanation: 'True. Section 26 makes void every agreement in restraint of the marriage of any person other than a minor.',
    answer: true,
    reason: 'Section 26 makes void every agreement in restraint of the marriage of any person other than a minor, and Tanvi Joshi is an adult.',
    errors: [{ value: false, mistake: 'Thought a freely made promise not to marry binds.', why: 'Section 26 voids such a restraint however freely agreed.', key: true }],
  },
  {
    ...hw(7),
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'complex',
    marks: 1,
    prompt: { text: 'Which of these persons can make a valid contract to sell a car at the time stated?' },
    conventions: [ACT],
    hints: ['Test each person at the moment of contracting.', 'A disqualification may be temporary, or limited to certain property.'],
    working: [{ title: 'Test each person', text: 'A person usually of unsound mind may contract in a lucid interval; a convict under sentence, an alien enemy in wartime without permission and a sane person while delirious cannot.' }],
    explanation: 'Section 12 allows a person usually of unsound mind to contract when of sound mind, so a patient in a lucid interval can contract.',
    options: [
      { id: 'a', text: 'Arjun Nair, a patient in a mental hospital, during a lucid interval confirmed by the doctors' },
      { id: 'b', text: 'Bina Das, a sane person, while delirious from a high fever' },
      { id: 'c', text: 'Charan Gill, while serving a sentence of imprisonment' },
      { id: 'd', text: 'Dmitri Volkov, a national of a country at war with India, during the war and without Government permission' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Looked only at the usual state of mind.', why: 'A person usually of sound mind cannot contract while of unsound mind (Section 12).', key: true },
      { value: 'c', mistake: 'Gave a convict capacity during the sentence.', why: 'A convict is disqualified from contracting while undergoing the sentence.' },
      { value: 'd', mistake: 'Ignored the war.', why: 'An alien enemy cannot contract with a person in India during a war without the permission of the Government.' },
    ],
  },
  {
    ...hw(8),
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA contract that Gopal Rathi was induced to make by the fraud of Mehul Shah is void, so Gopal Rathi cannot choose to keep it.` },
    conventions: [ACT],
    hints: ['Fraud is a defect of consent.'],
    working: [{ title: 'Check the statement', text: 'Section 19 makes a contract caused by fraud voidable at the option of the party deceived.' }],
    explanation: 'False. Fraud makes the contract voidable at the option of Gopal Rathi, who may avoid it or keep it and insist on performance.',
    answer: false,
    reason: 'Under Section 19 a contract caused by fraud is voidable at the option of the party deceived, who may avoid it or affirm it.',
    errors: [{ value: true, mistake: 'Treated fraud as making the contract void.', why: 'A defect of consent makes a contract voidable; the deceived party chooses.', key: true }],
  },
  {
    ...hw(9),
    conceptId: 'c2',
    kind: 'long',
    difficulty: 'medium',
    marks: 7,
    prompt: { text: 'Ramesh Iyer has a mental illness and is usually unable to understand business matters, but has lucid intervals. During one such interval, confirmed by the doctors, Ramesh Iyer agreed to sell a house to Sunita Rao for ₹ 60,00,000. Ramesh Iyer’s family says the agreement is void because of the illness. Advise Sunita Rao, with reference to the Indian Contract Act, 1872. What would be your answer if the agreement had been signed while Ramesh Iyer was not in a lucid interval?' },
    conventions: ['Answer under the Indian Contract Act, 1872.', 'Answer the main question in three parts (the provision, the facts applied to it and the conclusion), then answer the variation.'],
    hints: ['Read Section 12 with its two rules for persons usually of unsound mind and usually of sound mind.'],
    working: [{ title: 'Plan the answer', text: 'State Sections 11 and 12, apply them to the state of mind of Ramesh Iyer at the time of contracting, and conclude; then apply the same rule to the changed facts.' }],
    explanation: 'Under Section 12 a person usually of unsound mind may contract when of sound mind, so the agreement made in a lucid interval is valid. On the changed facts: the agreement would be void, and Sunita Rao could not enforce it.',
    steps: [
      { text: 'Provision: under Section 11 only a person of sound mind is competent to contract, and under Section 12 a person is of sound mind if able to understand the contract and form a rational judgement as to its effect on that person’s interests.', marks: 1 },
      { text: 'Provision: under Section 12 a person who is usually of unsound mind, but occasionally of sound mind, may make a contract when of sound mind.', marks: 1 },
      { text: 'Facts applied: Ramesh Iyer is usually of unsound mind but has lucid intervals.', marks: 1 },
      { text: 'Facts applied: the agreement was made during a lucid interval confirmed by the doctors, when Ramesh Iyer could understand the sale and judge its effect.', marks: 1 },
      { text: 'Conclusion: the agreement is valid, and the family’s objection fails; Sunita Rao can enforce it.', marks: 1 },
      { text: 'Variation: outside a lucid interval Ramesh Iyer could not understand the contract or judge its effect, so Ramesh Iyer would not be of sound mind and not competent to contract (Sections 11 and 12).', marks: 1 },
      { text: 'Variation conclusion: the agreement would be void, and Sunita Rao could not enforce it.', marks: 1 },
    ],
  },
  {
    ...hw(10),
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Prem Chand, aged 80 and frail, lives with and depends on a grandchild, Asha Chand, for everything. Asha Chand persuades Prem Chand to sell a house worth ₹ 90,00,000 to Asha Chand for ₹ 30,00,000. What is the status of the sale?' },
    conventions: [ACT],
    hints: ['Is Asha Chand in a position to dominate the will of Prem Chand?', 'What does undue influence do to a contract?'],
    working: [{ title: 'Apply Sections 16 and 19A', text: 'Asha Chand can dominate the will of a frail, dependent grandparent and made an unconscionable bargain, so the sale is voidable at the option of Prem Chand.' }],
    explanation: 'Undue influence makes the contract voidable at the option of the party whose consent was so caused (Section 19A), here Prem Chand.',
    options: [
      { id: 'a', text: 'Void' },
      { id: 'b', text: 'Voidable at the option of Asha Chand' },
      { id: 'c', text: 'Voidable at the option of Prem Chand' },
      { id: 'd', text: 'Valid' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Treated undue influence as making the contract void.', why: 'Undue influence is a defect of consent, which makes the contract voidable.', key: true },
      { value: 'b', mistake: 'Gave the choice to the dominant party.', why: 'Only the party whose consent was not free may avoid the contract.' },
      { value: 'd', mistake: 'Ignored the dominant position.', why: 'A frail, dependent person selling at a third of the value to the person in control points to undue influence.' },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hws = (...ns: number[]) => ns.map(hwId);

const ladder = [
  lessonLevel(T, 1, 'Lesson: who can contract, and when consent counts'),
  cardsLevel(T, 2, 'Cards: capacity, consent and void agreements'),
  questionLevel(T, 3, 'recognition', 'Spot the flaw', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hws(1, 2, 6),
  }),
  questionLevel(T, 4, 'practice', 'Capacity to contract', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2'],
    handwrittenIds: hws(1),
  }),
  questionLevel(T, 5, 'guided', 'Free consent', 6, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c3', 'c4', 'c5'],
    handwrittenIds: hws(2, 3, 4),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Legality and void agreements', 6, 0.7, {
    templateIds: ['L04.mcq-unlawful-object', 'L04.tf-lawful-object', 'L04.mcq-expressly-void', 'L04.tf-void-agreements'],
    handwrittenIds: hws(5, 6),
  }),
  questionLevel(T, 7, 'medium', 'Void or voidable?', 6, 0.7, {
    templateIds: ['L04.mcq-void-or-voidable', 'L04.tf-void-or-voidable', 'L04.mcq-mistake-effect', 'L04.tf-mistake', 'L04.mcq-fraud-or-misrepresentation', 'L04.mcq-necessaries-amount'],
    handwrittenIds: hws(8, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder cases', 6, 0.7, {
    kinds: ['mcq', 'set'],
    difficulty: ['complex'],
    handwrittenIds: hws(7),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hws(9),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length cases', 2, 0.6, {
    templateIds: ['L04.set-necessaries-case', 'L04.set-consent-case', 'L04.set-sale-clauses-case', 'L04.long-minor-agreement', 'L04.long-coercion-undue-influence', 'L04.long-fraud-misrepresentation', 'L04.long-void-agreements'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Competent to contract', definition: 'Of the age of majority, of sound mind and not disqualified by any law (Section 11).' },
  { term: 'Minor', definition: 'A person who has not completed 18 years of age; an agreement with a minor is void from the start.' },
  { term: 'Necessaries', definition: 'Goods and services suited to the condition in life of a person and to that person’s actual needs, such as food, clothing, lodging, education and medical care.' },
  { term: 'Sound mind', definition: 'The ability, at the time of contracting, to understand the contract and form a rational judgement as to its effect on one’s interests (Section 12).' },
  { term: 'Free consent', definition: 'Consent not caused by coercion, undue influence, fraud, misrepresentation or mistake (Section 14).' },
  { term: 'Coercion', definition: 'Committing or threatening an act forbidden by the criminal law, or unlawfully detaining property, to make a person enter into an agreement (Section 15).' },
  { term: 'Undue influence', definition: 'Use by a party in a position to dominate the will of the other of that position to obtain an unfair advantage (Section 16).' },
  { term: 'Fraud', definition: 'A false statement known to be false, active concealment, a promise without intention to perform, or another act meant to deceive, done to induce a contract (Section 17).' },
  { term: 'Misrepresentation', definition: 'A false statement of fact made innocently, believing it true, that induces a contract (Section 18).' },
  { term: 'Void agreement', definition: 'An agreement not enforceable by law (Section 2(g)); it has no legal effect for either party.' },
  { term: 'Voidable contract', definition: 'An agreement enforceable at the option of one party but not of the other (Section 2(i)); it binds until that party avoids it.' },
  { term: 'Wagering agreement', definition: 'A promise to pay on an uncertain event in which neither party has any interest except winning or losing; void under Section 30.' },
  { term: 'Restraint of trade', definition: 'An agreement that stops a person from carrying on a lawful profession, trade or business; void under Section 27 except for the seller of goodwill within reasonable local limits.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    title: 'Capacity, free consent, legality and void agreements',
    summary:
      'Who is competent to contract (minors, persons of unsound mind, persons disqualified by law) and the claim for necessaries; when consent is free, and the effect of coercion, undue influence, fraud, misrepresentation and mistake; lawful consideration and object; the agreements declared void (restraints of marriage, trade and legal proceedings, uncertainty and wagers) with their exceptions; and whether each flaw makes an agreement void or voidable.',
    order: 4,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
