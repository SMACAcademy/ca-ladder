/**
 * L03 Consideration: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). The meaning of consideration in Section 2(d), its essentials, adequacy, past, present and
 * future consideration, privity of contract and its exceptions, and the exceptions to the rule "no
 * consideration, no contract" in Section 25 and elsewhere, under the Indian Contract Act, 1872.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L03';

const ACT = 'Answer under the Indian Contract Act, 1872.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Meaning of consideration',
    oneLiner: 'Something in return, a benefit to the promisor or a detriment to the promisee. Section 2(d): an act, an abstinence or a promise, at the desire of the promisor, by the promisee or any other person.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c2',
    title: 'Essentials of good consideration',
    oneLiner: 'It must be at the desire of the promisor, real and lawful, and more than the person is already legally bound to do; it may come from the promisee or anyone else.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Adequacy of consideration',
    oneLiner: 'Consideration must exist but need not be equal in value; a court may weigh inadequacy only as evidence on whether consent was free.',
    links: ['c2', 'c7'],
  },
  {
    id: 'c4',
    title: 'Past, present and future consideration',
    oneLiner: 'Section 2(d) covers what the promisee has done, does or promises to do, so all three are good in India if at the desire of the promisor.',
    links: ['c1', 'c7'],
  },
  {
    id: 'c5',
    title: 'Privity and the stranger to consideration',
    oneLiner: 'Only a party to a contract can sue on it, but a party need not have given the consideration.',
    links: ['c6', 'c2'],
  },
  {
    id: 'c6',
    title: 'Exceptions to privity',
    oneLiner: 'Trusts, written family settlements, marriage contracts, assignment, acknowledgement or estoppel, covenants running with land and agency connect an outsider to a contract.',
    links: ['c5'],
  },
  {
    id: 'c7',
    title: 'Exceptions to "no consideration, no contract"',
    oneLiner: 'Section 25(1), (2) and (3), completed gifts, agency, bailment and charitable subscriptions on which the promisee has acted.',
    links: ['c3', 'c4'],
  },
];

// ---------------------------------------------------------------- lesson checks

const lessonChecks: Question[] = [
  {
    id: 'lesson:L03:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `At the desire of Latika Rawat, Sohan Bedi pays Latika ${r(60000)}. In return, Latika promises Meher Bedi to tutor Meher for a year. Meher gives nothing. Is there consideration for the promise to Meher?` },
    conventions: [ACT],
    hints: ['Read Section 2(d) again: by whom may the act be done?'],
    working: [{ title: 'Apply the rule', text: 'Section 2(d) says “the promisee or any other person”, so the payment by Sohan is consideration for the promise to Meher.' }],
    explanation: 'Yes. Consideration may move from a person other than the promisee, as long as it is at the desire of the promisor.',
    options: [
      { id: 'a', text: 'Yes: consideration may move from any other person' },
      { id: 'b', text: 'No: consideration must move from Meher, the promisee' },
      { id: 'c', text: 'No: the payment was too small for a year of tutoring' },
      { id: 'd', text: 'No: Sohan is not the promisee, so the payment counts for nothing' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Applied the English rule that consideration must move from the promisee.', why: 'Section 2(d) says “the promisee or any other person”.', key: true },
      { value: 'c', mistake: 'Weighed the value of the consideration.', why: 'Consideration need not be adequate.' },
      { value: 'd', mistake: 'Mixed up who gives the consideration with who holds the promise.', why: 'Consideration may come from a person who is not the promisee.' },
    ],
  },
  {
    id: 'lesson:L03:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA promise in writing to pay a debt barred by the law of limitation is enforceable only if it promises the whole debt.` },
    conventions: [ACT],
    hints: ['Read the words of Section 25(3) on how much must be promised.'],
    working: [{ title: 'Check the statement', text: 'Section 25(3) speaks of paying “wholly or in part”.' }],
    explanation: 'False. A written and signed promise to pay part of a time-barred debt is enforceable for the part promised.',
    answer: false,
    reason: 'Section 25(3) covers a written and signed promise to pay a time-barred debt wholly or in part.',
    errors: [{ value: true, mistake: 'Thought the whole debt must be promised.', why: 'The section says “wholly or in part”.', key: true }],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Four promises at Rawat Tutorials**',
      'Latika Rawat runs a coaching class. In one week Latika makes four promises: to pay a carpenter who has just fitted the benches, to tutor a student whose uncle has paid the fee, to thank a stranger who returned a lost bag with a cash reward, and to give a former pupil a laptop for nothing.',
      '',
      'Which of these can be enforced in a court? The answer turns on one idea: **consideration**, the price of a promise. Lawyers call it quid pro quo, something in return, and it has a double aspect: some benefit to the promisor or some detriment to the promisee. The law enforces a bargain, not a bare promise, so it asks what was given in return, at whose desire, and by whom.',
      '',
      'This topic takes the definition in **Section 2(d)**, the features good consideration must have, the rule that only a party may sue, and the cases where the law enforces a promise with no consideration at all.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why does the law ask for consideration?**',
      'A court’s time and force are spent on keeping bargains, where each side gave something and relied on the other. A bare promise of a gift has cost the promisee nothing, so breaking it causes no loss the law needs to repair.',
      'That is also why the law does not weigh the value of what is exchanged: adults may make poor bargains. It asks only that there is one.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Section 2(d) in pieces',
      head: ['Words of the section', 'What they mean', 'Everyday example'],
      rows: [
        ['At the desire of the promisor', 'The promisor must have wanted it; an act done at someone else’s desire does not count', 'Work asked for by a municipal officer is no consideration for a trader’s later promise'],
        ['The promisee or any other person', 'Consideration need not come from the promisee', 'An uncle pays the fee; the student holds the promise'],
        ['Has done or abstained', 'Past consideration', 'Work done last year on request, paid for by a promise now'],
        ['Does or abstains', 'Present consideration; an act performed is called executed', 'Cash handed over as the promise is made'],
        ['Promises to do or to abstain', 'Future consideration; a promise still to be performed is called executory', 'Two promises to perform next month'],
        ['Something', 'It must be real, not unlawful, immoral or opposed to public policy, and more than the person is already legally bound to do; it need not be adequate', 'A freely agreed low price is good; a promise of magic is not'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'Worked case: Rawat Tutorials, step by step',
    md: [
      'Each of the four promises in the table is tested in the same order.',
      '1. **Carpenter.** The benches were fitted at Latika’s request before the promise. That is past consideration, good under the words "has done" in Section 2(d).',
      '2. **Student.** The promise was made to the student, and the uncle paid. The student is a stranger to the consideration but a party to the promise, so the student can sue.',
      '3. **Stranger with the bag.** Nobody asked for the act, so Section 2(d) is not met. Section 25(2) still saves the promise, because the act was voluntarily done for the promisor.',
      '4. **Former pupil.** Nothing was done or promised in return, and no exception applies. The agreement is void under Section 25.',
    ].join('\n'),
    table: {
      head: ['Promise', 'What was given', 'Who may sue', 'Enforceable?'],
      rows: [
        ['To the carpenter', 'Past work, on request', 'The carpenter', 'Yes'],
        ['To the student', 'The fee, paid by the uncle', 'The student', 'Yes'],
        ['To the stranger', 'A voluntary past act', 'The stranger', 'Yes, by Section 25(2)'],
        ['To the former pupil', 'Nothing', '—', 'No'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Two tests to keep apart',
    steps: [
      { title: 'Is the promise supported?', md: 'Look for consideration under Section 2(d). If there is none, look for an exception: Section 25(1), (2) or (3), a completed gift, agency, bailment or a charitable subscription acted on.' },
      { title: 'Who may sue on it?', md: 'Only a party. A **stranger to the consideration** may be a party. A **stranger to the contract** is not, unless one of seven exceptions connects that person to it: a trust, a family settlement reduced to writing, a marriage contract, an assignment (of a contract involving no personal skill), an acknowledgement or estoppel, a covenant running with the land, or an agency.' },
      { title: 'Write the answer', md: 'Provision with its section, the facts applied, the conclusion. If the question adds "What would be your answer if...", apply the rule again to the changed facts and conclude again.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'When a promise binds without consideration',
      head: ['Exception', 'Conditions', 'Source'],
      rows: [
        ['Natural love and affection', 'In writing; registered; near relation; made out of natural love and affection', 'Section 25(1)'],
        ['Past voluntary act', 'A promise to compensate, wholly or in part, a person who has already voluntarily done something for the promisor, or something the promisor was legally compellable to do. The promisor must have existed when the act was done, and must mean to compensate', 'Section 25(2)'],
        ['Time-barred debt', 'In writing; signed by the person to be charged or an authorised agent; to pay wholly or in part', 'Section 25(3)'],
        ['Completed gift', 'A gift actually made, as between donor and donee', 'Explanation 1 to Section 25'],
        ['Agency', 'No consideration is needed to create an agency', 'Section 185'],
        ['Bailment', 'Goods delivered for a purpose may be kept without any charge', 'Section 148'],
        ['Charitable subscription', 'The promisee, relying on the promise, has taken on a liability', 'Decided cases'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why does Section 25(1) insist on so many conditions?**',
      'A family promise made with no bargain is easy to claim and hard to disprove. Writing and registration show that the promise was deliberate; the near relation and the natural love and affection show why the law should respect it.',
      'Miss one condition and the promise is only a bare promise again.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L03.card.${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Definition of consideration (Section 2(d))', 'When, at the desire of the promisor, the promisee or any other person has done or abstained, does or abstains, or promises to do or abstain from something, that act, abstinence or promise is consideration.', 'Delivering bricks at a buyer’s request is consideration for the promise to pay.', 'Thinking consideration means only money.'),
  card(2, 'c1', 'The three forms of consideration', 'An act (doing something), an abstinence (holding back from something one is free to do) and a promise.', 'Giving up a genuine claim at the debtor’s request is an abstinence.', 'Thinking that doing nothing can never be consideration.'),
  card(3, 'c1', 'Reciprocal promises (Section 2(f))', 'Promises that form the consideration, or part of the consideration, for each other are reciprocal promises.', 'A promise to deliver a sofa next month and a promise to pay for it then.', 'Thinking a contract needs an act before it exists.'),
  card(4, 'c2', 'At the desire of the promisor', 'The act, abstinence or promise must be at the desire of the promisor. A benefit that the promisor did not ask for is not consideration under Section 2(d).', 'A market built at a municipal officer’s request is no consideration for a trader’s later promise.', 'Looking for a benefit instead of the promisor’s desire.'),
  card(5, 'c2', 'From the promisee or any other person', 'Under Section 2(d) consideration may be given by the promisee or by someone else. English law requires it to move from the promisee.', 'A parent pays the seller, and the seller’s promise is made to the child.', 'Applying the English rule to an Indian problem.'),
  card(6, 'c2', 'Real, not illusory', 'Consideration must be real: a promise that is physically or legally impossible, or too uncertain to be understood, gives the promisor nothing.', 'A promise to double savings by a spell is no consideration.', 'Treating any form of words as a promise of value.'),
  card(7, 'c2', 'Existing legal duty', 'Doing what one is already legally bound to do is not consideration, whether the duty comes from the law or from an engagement already made with the promisor. A promise to do more than that is good consideration, if it is certain and not opposed to public policy.', 'A witness under a summons gives nothing new by attending court; nor does an advocate promised extra for the work already agreed.', 'Treating performance of an existing duty as a fresh act.'),
  card(8, 'c3', 'Adequacy (Explanation 2 to Section 25)', 'An agreement freely consented to is not void merely because the consideration is inadequate.', 'A truck sold freely far below its value is a valid sale.', 'Saying that consideration must equal the value of what is given.'),
  card(9, 'c3', 'What a court may do with inadequacy', 'A court may take inadequacy into account in deciding whether the promisor’s consent was freely given. It does not fix a fair price.', 'A very low price supports, but does not prove, a claim that consent was not free.', 'Thinking a low price by itself proves that consent was not free.'),
  card(10, 'c3', 'Inadequate consideration and no consideration', 'Inadequate consideration leaves a valid contract; no consideration leaves a void agreement, unless an exception applies.', 'A sale for a small sum is valid; a bare promise to give the same thing is void.', 'Using Explanation 2 to save a promise with no consideration at all.'),
  card(11, 'c4', 'Past consideration', 'Given before the promise, at the desire of the promisor. It is good in India, because Section 2(d) says "has done", and the later promise admits that the earlier act was not meant to be free. English law generally does not accept it.', 'Accounts prepared on request last year support a promise to pay this year.', 'Applying the English rule that past consideration is no consideration.'),
  card(12, 'c4', 'Present and future consideration; executed and executory', 'Present: moves at the same moment as the promise. Future: still to be given when the promise is made. Consideration that consists in an act performed is executed; consideration that consists in a promise is executory.', 'A pays cash and B promises to deliver next month: the consideration of A is executed, and that of B is executory.', 'Mixing up executed and executory.'),
  card(13, 'c5', 'Privity of contract', 'Only a party to a contract can sue on it. A stranger to the contract cannot sue, even if the contract was made for that person’s benefit.', 'A person given a painting job as a gift cannot sue the painter hired by the giver.', 'Thinking a benefit gives a right to sue.'),
  card(14, 'c5', 'Stranger to consideration', 'A person who gave no consideration but to whom the promise was made is a party and can sue, because Section 2(d) lets anyone give consideration.', 'A clerk promised a pension by a shop buyer, in return for a low price from the seller, can sue the buyer.', 'Mixing up a stranger to the consideration with a stranger to the contract.'),
  card(15, 'c6', 'Exceptions to privity: trust and family settlements', 'A beneficiary can enforce a trust. Where the terms of a family settlement are reduced to writing, a member of the family for whom it provides can enforce it.', 'A widowed parent provided for in a written family settlement can claim the allowance.', 'Applying the rule of privity without looking for an exception.'),
  card(16, 'c6', 'Exceptions to privity: acknowledgement and assignment', 'A promisor who acknowledges an obligation to a third person by words or conduct, in effect as that person’s agent, cannot deny it. An assignee of a contract can enforce it, unless the contract involves personal skill.', 'A person who writes "I hold this sum for you" can be sued by the addressee.', 'Treating every promise to pay a third person as an acknowledgement.'),
  card(17, 'c6', 'Exceptions to privity: agency and covenants on land', 'A principal can enforce a contract made by an agent within authority and in the name of the principal. A later buyer of land with notice of a covenant affecting it is bound by that covenant, and the successor of the seller may enforce it.', 'A buyer who knew of a promise not to build on a lawn is bound by it.', 'Thinking a covenant ends when the land is sold.'),
  card(18, 'c7', 'Natural love and affection (Section 25(1))', 'A promise without consideration binds if it is in writing, registered, between near relations and made out of natural love and affection. All four are needed.', 'A registered promise by a parent to a child binds; an unregistered one does not.', 'Stopping at writing, or at the relationship.'),
  card(19, 'c7', 'Past voluntary act (Section 25(2))', 'A promise to compensate, wholly or in part, a person who has already voluntarily done something for the promisor, or something the promisor was legally compellable to do, binds. The promisor must have existed when the act was done and must intend to compensate.', 'A promise to reward a person who returned a lost wallet binds.', 'Applying it to an act done for someone other than the promisor, or for a company not yet formed.'),
  card(20, 'c7', 'Time-barred debt (Section 25(3))', 'A promise in writing, signed by the person to be charged or an authorised agent, to pay wholly or in part a debt barred by the law of limitation binds.', 'A signed note to pay part of an old debt binds for that part.', 'Accepting an oral promise, or thinking the whole debt revives.'),
  card(21, 'c7', 'Completed gifts, agency and bailment', 'A gift actually made stands (Explanation 1 to Section 25). No consideration is needed to create an agency (Section 185) or a bailment (Section 148).', 'A donor cannot take back a chain handed over as a gift.', 'Mixing up a gift actually made with a promise of a gift.'),
  card(22, 'c7', 'Charitable subscriptions', 'A promise to contribute to a charity binds once the promisee, relying on it, has taken on a liability to carry out the purpose.', 'A secretary signs with builders, relying on the promised donations.', 'Thinking every promise to a charity binds at once.'),
  card(23, 'c1', 'The double aspect of consideration', 'Consideration is quid pro quo, something in return. It may be seen as some benefit to the promisor or some detriment to the promisee.', 'A seller gains the price, and the buyer gives it up.', 'Looking at one side only, or at a benefit the promisor never asked for.'),
  card(24, 'c2', 'Lawful consideration (Section 10)', 'Consideration must not be unlawful, immoral or opposed to public policy. Having something in return is not enough; it must be lawful.', 'A promise to carry goods past a customs post without paying duty is no good consideration.', 'Thinking any real consideration will do.'),
  card(25, 'c6', 'Exceptions to privity: marriage contracts', 'A person for whom a marriage contract or arrangement makes provision can sue on that provision, though not a party to it.', 'A spouse provided for by a promise to the spouse’s parent can sue on it.', 'Thinking only the parties to a marriage arrangement can enforce it.'),
];

// ---------------------------------------------------------------- hand-written questions

function base(n: number, conceptId: string, kind: Question['kind'], difficulty: Question['difficulty'], marks: number) {
  return {
    id: `hw:${T}:${String(n).padStart(2, '0')}`,
    templateId: 'handwritten',
    topicId: T,
    conceptId,
    kind,
    difficulty,
    marks,
  };
}

const handwritten: Question[] = [
  {
    ...base(1, 'c1', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nA promise can be consideration for another promise.` },
    conventions: [ACT],
    hints: ['Read the last limb of Section 2(d).'],
    working: [{ title: 'Check the statement', text: 'Section 2(d) includes “promises to do or to abstain from doing”.' }],
    explanation: 'True. A promise is one of the three forms of consideration, and Section 2(f) calls such promises reciprocal.',
    answer: true,
    reason: 'Section 2(d) names a promise as consideration, and promises that support each other are reciprocal promises under Section 2(f).',
    errors: [{ value: false, mistake: 'Thought something must be done before there is consideration.', why: 'A return promise is enough.', key: true }],
  },
  {
    ...base(2, 'c1', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nThe word "consideration" in the Indian Contract Act means the money paid under a contract.` },
    conventions: [ACT],
    hints: ['What three things does Section 2(d) name?'],
    working: [{ title: 'Check the statement', text: 'Section 2(d) speaks of an act, an abstinence or a promise, not only of money.' }],
    explanation: 'False. Consideration may be an act, an abstinence or a promise.',
    answer: false,
    reason: 'Section 2(d) defines consideration as an act, abstinence or promise at the desire of the promisor, which need not be money.',
    errors: [{ value: true, mistake: 'Thought only money counts.', why: 'Goods, services and giving up a right can all be consideration.', key: true }],
  },
  {
    ...base(3, 'c3', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nDeepika Sood freely sells a used scooter worth ${r(55000)} to Anuj Vora for ${r(5000)}. The sale is void because the price is too low.` },
    conventions: [ACT],
    hints: ['Was the consent free? Does the law weigh the price?'],
    working: [{ title: 'Check the statement', text: 'Explanation 2 to Section 25: a freely agreed contract is not void merely because the consideration is inadequate.' }],
    explanation: 'False. The sale is valid.',
    answer: false,
    reason: 'Under Explanation 2 to Section 25 an agreement to which consent is freely given is not void merely because the consideration is inadequate.',
    errors: [{ value: true, mistake: 'Thought the price must match the value.', why: 'The law requires consideration, not equal value.', key: true }],
  },
  {
    ...base(4, 'c4', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: `In June 2026, at the request of Rekha Sinha, Vinod Kamat repaired a pump. No charge was fixed. In August 2026 Rekha promises to pay Vinod ${r(7500)} for it. What is the position?` },
    conventions: [ACT],
    hints: ['Was the repair done at the desire of the promisor?'],
    working: [{ title: 'Apply the rule', text: 'Section 2(d) covers what the promisee “has done” at the desire of the promisor, so the repair is past consideration.' }],
    explanation: 'The promise is supported by past consideration, which is good in India.',
    options: [
      { id: 'a', text: 'The promise is void, because past consideration is no consideration' },
      { id: 'b', text: 'The promise is supported by past consideration' },
      { id: 'c', text: 'The promise is supported by future consideration' },
      { id: 'd', text: 'The promise binds only if it is written and registered' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Applied the English rule.', why: 'Section 2(d) says “has done”, so past consideration is good in India.', key: true },
      { value: 'c', mistake: 'Looked at the payment, which is the promise itself.', why: 'The consideration is the repair, already done.' },
      { value: 'd', mistake: 'Brought in Section 25(1).', why: 'That section is needed only where there is no consideration.' },
    ],
  },
  {
    ...base(5, 'c2', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Ajay Goswami, a municipal health inspector, is required by law to inspect food stalls. Ruchi Oberoi, a stall owner, promises Ajay ${r(3000)} for the inspection of the stall that the law already requires. Is there consideration for the promise?` },
    conventions: [ACT],
    hints: ['What was Ajay already bound by law to do?'],
    working: [{ title: 'Apply the rule', text: 'Doing what the law already requires of a person is not consideration.' }],
    explanation: 'No. Ajay offers nothing beyond an existing legal duty.',
    options: [
      { id: 'a', text: 'Yes: Ruchi desired the inspection' },
      { id: 'b', text: 'Yes: an inspection has value for Ruchi' },
      { id: 'c', text: 'No: Ajay is only doing what the law already requires' },
      { id: 'd', text: 'Yes: Ruchi agreed freely, and free consent is enough' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Stopped at the promisor’s desire.', why: 'An existing legal duty adds nothing, whoever desires it.', key: true },
      { value: 'b', mistake: 'Looked only at the value to the promisor.', why: 'The law already entitles Ruchi to the inspection.' },
      { value: 'd', mistake: 'Thought free consent takes the place of consideration.', why: 'Free consent and consideration are separate requirements.' },
    ],
  },
  {
    ...base(6, 'c5', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nIn return for a payment by Harsh Wadhwa, Tara Luthra promises Sagar Wadhwa, by a signed letter, to pay Sagar ${r(4000)} a month. Sagar cannot sue because Sagar gave no consideration.` },
    conventions: [ACT],
    hints: ['To whom was the promise made? From whom may consideration move?'],
    working: [{ title: 'Check the statement', text: 'Sagar is the promisee and so a party. Harsh gave the consideration, as Section 2(d) allows.' }],
    explanation: 'False. Sagar is a stranger to the consideration, not to the contract, and can sue.',
    answer: false,
    reason: 'Under Section 2(d) consideration may move from any other person, so Sagar, a party to the promise, can sue though Sagar gave nothing.',
    errors: [{ value: true, mistake: 'Applied the English rule that consideration must move from the promisee.', why: 'Section 2(d) says “the promisee or any other person”.', key: true }],
  },
  {
    ...base(7, 'c6', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Which of these is NOT an exception to the rule that a stranger to a contract cannot sue on it?' },
    conventions: [ACT],
    hints: ['Each exception gives the outsider some link to the contract beyond a wish to benefit.'],
    working: [{ title: 'Apply the rule', text: 'Trusts, assignment and acknowledgement are recognised exceptions. A mere intention to benefit someone is not.' }],
    explanation: 'That a contract was made for a person’s benefit does not, alone, let that person sue.',
    options: [
      { id: 'a', text: 'A beneficiary under a trust' },
      { id: 'b', text: 'An assignee of a contractual right' },
      { id: 'c', text: 'A person for whose benefit the contract was made, with nothing more' },
      { id: 'd', text: 'A person whose right the promisor has acknowledged' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Forgot that a beneficiary can enforce a trust.', why: 'A trust is a recognised exception.', key: true },
      { value: 'b', mistake: 'Forgot that an assignee takes the benefit of the contract.', why: 'Assignment is a recognised exception.' },
      { value: 'd', mistake: 'Forgot acknowledgement and estoppel.', why: 'A promisor who recognises the right cannot deny it.' },
    ],
  },
  {
    ...base(8, 'c7', 'long', 'complex', 7),
    kind: 'long',
    prompt: {
      text: `Prakriti Saikia’s cattle strayed onto a highway while Prakriti was away. Bipin Doshi, a passer-by, without being asked by anyone, drove them home and fed them for two days. On returning, Prakriti promised orally to pay Bipin ${r(6000)}, but later refused. Can Bipin enforce the promise? What would be your answer if Bipin had driven the cattle home at Prakriti’s request made by telephone, with nothing said about payment, and Prakriti had promised the ${r(6000)} afterwards? Answer under the Indian Contract Act, 1872.`,
    },
    conventions: [ACT],
    hints: ['Was the act at the desire of the promisor? If not, which exception may help?', 'In the variation, the desire of the promisor is present.'],
    working: [{ title: 'Plan the answer', text: 'State the provision with its section, apply it to each fact, conclude, then repeat for the changed facts.' }],
    explanation: 'Bipin can enforce the promise under Section 25(2). On the changed facts: Bipin can enforce the promise, as the act is past consideration under Section 2(d).',
    steps: [
      { text: 'Provision: Under Section 2(d), an act is consideration only if done at the desire of the promisor. Under Section 25(2), a promise to compensate, wholly or in part, a person who has already voluntarily done something for the promisor is not void for want of consideration; it need not be in writing.', marks: 2 },
      { text: 'Facts applied: Nobody asked Bipin to act, so Section 2(d) is not met. But Bipin voluntarily did something for Prakriti, the promisor, and Prakriti then promised to compensate Bipin.', marks: 2 },
      { text: 'Conclusion: Bipin can enforce the promise under Section 25(2), though it was oral.', marks: 1 },
      { text: 'Variation: An act done at the promisor’s request before the promise is past consideration, which Section 2(d) covers by the words "has done".', marks: 1 },
      { text: 'Variation conclusion: Bipin can enforce the promise, as the act is past consideration under Section 2(d).', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: the price of a promise'),
  cardsLevel(T, 2, 'Cards: the rules and their sections'),
  questionLevel(T, 3, 'recognition', 'Forms and times of consideration', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2, 3, 4),
  }),
  questionLevel(T, 4, 'practice', 'Good consideration and adequacy', 8, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2', 'c3', 'c4'],
    handwrittenIds: hw(5),
  }),
  questionLevel(T, 5, 'guided', 'Who may sue', 6, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c5', 'c6'],
    handwrittenIds: hw(6, 7),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Exceptions to the rule', 6, 0.7, {
    templateIds: ['L03.mcq-which-exception', 'L03.tf-exceptions', 'L03.mcq-privity-exception'],
  }),
  questionLevel(T, 7, 'medium', 'Past acts and low prices', 6, 0.7, {
    templateIds: ['L03.mcq-past-present-future', 'L03.tf-past-present-future', 'L03.mcq-adequacy'],
  }),
  questionLevel(T, 8, 'complex', 'Does the exception really apply?', 6, 0.7, {
    kinds: ['mcq', 'set'],
    difficulty: ['complex'],
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(8),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Case answers', 2, 0.6, {
    templateIds: ['L03.long-adequacy-case', 'L03.long-privity-case', 'L03.long-exception-case'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Consideration', definition: 'An act, abstinence or promise, done or made at the desire of the promisor by the promisee or any other person (Section 2(d)).' },
  { term: 'Abstinence', definition: 'Holding back from doing something one is free to do, such as not bringing a suit.' },
  { term: 'Reciprocal promises', definition: 'Promises that form the consideration, or part of the consideration, for each other (Section 2(f)).' },
  { term: 'Past consideration', definition: 'Consideration given before the promise, at the desire of the promisor.' },
  { term: 'Present (executed) consideration', definition: 'Consideration that moves at the same moment as the promise.' },
  { term: 'Future (executory) consideration', definition: 'Consideration that is still to be given when the promise is made.' },
  { term: 'Inadequate consideration', definition: 'Consideration worth less than what is given for it; it does not by itself make an agreement void (Explanation 2 to Section 25).' },
  { term: 'Illusory consideration', definition: 'A promise that is impossible or too uncertain to give the promisor anything real.' },
  { term: 'Privity of contract', definition: 'The relation between the parties to a contract; only they can generally sue on it.' },
  { term: 'Stranger to a contract', definition: 'A person who is not a party to a contract and so generally cannot sue on it.' },
  { term: 'Stranger to consideration', definition: 'A party to a promise who gave no consideration personally; such a person can sue in India.' },
  { term: 'Assignment', definition: 'The transfer of a contractual right to another person, who can then enforce it; a contract involving personal skill cannot be enforced this way.' },
  { term: 'Quid pro quo', definition: 'Something in return: the idea behind consideration.' },
  { term: 'Covenant running with the land', definition: 'A promise about land that binds a later buyer who knew of it and may be enforced by the successor of the seller.' },
  { term: 'Time-barred debt', definition: 'A debt whose recovery by suit is barred by the law of limitation.' },
  { term: 'Completed gift', definition: 'A gift actually made, which stays valid between donor and donee without consideration (Explanation 1 to Section 25).' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    title: 'Consideration',
    summary: 'What consideration is and what makes it good, adequacy, past, present and future consideration, who may sue on a contract, and when a promise binds without consideration.',
    order: 3,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
