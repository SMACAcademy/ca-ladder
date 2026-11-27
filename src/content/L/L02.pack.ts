/**
 * L02 Nature of contracts: offer and acceptance: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Agreement and contract, the essentials and types of contract, offer
 * and invitation to offer, the kinds of offer, communication and revocation under Sections 3 to 6, and
 * the rules of acceptance under Sections 7 and 8 of the Indian Contract Act, 1872.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L02';

const ACT = 'Answer under the Indian Contract Act, 1872.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const POST = 'Letters are sent by post, and each event happens on the date shown.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Agreement and contract',
    oneLiner: 'An agreement is a promise or set of promises; it becomes a contract only when the law will enforce it, which needs an intention to create legal relations.',
    links: ['c2', 'c7'],
  },
  {
    id: 'c2',
    title: 'Essentials of a valid contract',
    oneLiner: 'Offer and acceptance, intention, competent parties, free consent, lawful consideration and object, certainty, possibility, not declared void, and any form the law requires.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Types of contract',
    oneLiner: 'By validity (valid, void, voidable, illegal, unenforceable), by formation (express, implied, quasi) and by performance (executed, executory).',
    links: ['c2', 'c1'],
  },
  {
    id: 'c4',
    title: 'Offer and invitation to offer',
    oneLiner: 'An offer shows a willingness to be bound on definite terms; displays, catalogues, calls for tenders or bids and quotations of price only invite offers.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c5',
    title: 'Kinds of offer',
    oneLiner: 'General, specific, cross, counter and standing offers differ in who can accept them and whether a contract can follow.',
    links: ['c4', 'c7'],
  },
  {
    id: 'c6',
    title: 'Communication and revocation',
    oneLiner: 'Section 4 fixes when an offer, an acceptance and a revocation are complete; Sections 5 and 6 fix until when and how an offer or an acceptance can be revoked.',
    links: ['c7', 'c5'],
  },
  {
    id: 'c7',
    title: 'Rules of acceptance',
    oneLiner: 'Acceptance must be absolute and unqualified, communicated, made by the offeree while the offer is open, in the prescribed or a usual manner; silence is not acceptance.',
    links: ['c6', 'c5'],
  },
];

// ---------------------------------------------------------------- the worked timeline

/** Narmada Agencies and Joseph, June 2026. The verdicts are checked in the pack test from the rules. */
export const EXAMPLE_TIMELINE = [
  ['2 June 2026', 'Narmada Agencies posts a letter offering to sell a printing machine to Joseph for ₹ 2,40,000.'],
  ['4 June 2026', 'The letter of offer reaches Joseph.'],
  ['6 June 2026', 'Narmada Agencies posts a letter revoking the offer.'],
  ['7 June 2026', 'Joseph posts a letter of acceptance.'],
  ['9 June 2026', 'The letter of revocation reaches Joseph.'],
  ['10 June 2026', 'The letter of acceptance reaches Narmada Agencies.'],
] as const;

const lessonChecks: Question[] = [
  {
    id: 'lesson:L02:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `Deccan Tools displays a drill machine in its showroom with a price tag of ${r(18500)}. What is the display in law?` },
    conventions: [ACT],
    hints: ['Who is showing a willingness to be bound: the shop, or the customer who comes to the counter?'],
    working: [{ title: 'Apply the rule', text: 'A display of goods with a price invites customers to make offers; the shop may accept or refuse.' }],
    explanation: 'The display is an invitation to offer. A customer who asks to buy at the tagged price makes the offer.',
    options: [
      { id: 'a', text: 'An offer to sell at the tagged price' },
      { id: 'b', text: 'An invitation to offer' },
      { id: 'c', text: 'An acceptance' },
      { id: 'd', text: 'A counter-offer' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took the display for an offer.', why: 'A price tag invites offers; the shop is not bound to sell to every customer.', key: true },
      { value: 'c', mistake: 'Saw an acceptance where nothing has been offered.', why: 'No offer has been made yet, so nothing can be accepted.' },
      { value: 'd', mistake: 'Saw a counter-offer where no earlier offer exists.', why: 'A counter-offer answers an offer; here there is none.' },
    ],
  },
  {
    id: 'lesson:L02:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nIn the worked timeline, Narmada Agencies revoked the offer in time, because the revocation was posted on 6 June, before Joseph posted the acceptance on 7 June.` },
    conventions: [ACT, POST],
    hints: ['When is a revocation complete as against the person to whom it is made?'],
    working: [{ title: 'Check the statement', text: 'The revocation reached Joseph only on 9 June, after the acceptance was posted on 7 June.' }],
    explanation: 'False. A revocation counts against the offeree only when it reaches the offeree; by 9 June the acceptance had already been posted, so there is a contract.',
    answer: false,
    reason: 'A revocation is complete as against the offeree only when it comes to the offeree’s knowledge (Section 4), and Joseph’s acceptance was posted before that.',
    errors: [{ value: true, mistake: 'Judged the revocation by its posting date.', why: 'Posting completes a revocation only against the person who makes it, not against the offeree.', key: true }],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Narmada Agencies sells a printing machine**',
      'Narmada Agencies in Surat has a printing machine it no longer needs. Joseph, who runs a print shop, has been looking for one. Letters go back and forth: an offer, a change of mind, an acceptance. A few days later both sides claim to be right.',
      '',
      'To settle it, the law asks a short list of questions. Was there an **offer**, or only an invitation to make one? Did Joseph **accept** it exactly as it stood, while it was still open? When did each letter **count**: when it was posted, or when it arrived? And did both sides mean the deal to be **enforceable by law**?',
      '',
      'This topic gives the answers from the Indian Contract Act, 1872: what makes an agreement a contract, the kinds of contract and of offer, and the timing rules for offers, acceptances and revocations.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why does the law insist on offer, acceptance and intention?**',
      'A contract lets one person rely on another’s promise, with the courts behind it. The law enforces only promises that were clearly made and clearly accepted, and only between people who meant them to be binding.',
      'That is why a promise to come to dinner is an agreement but not a contract, and why a price tag only invites offers: the shop has not yet promised anything to anyone.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Offer, invitation, and the kinds of offer',
      head: ['Situation', 'What it is in law', 'Who can accept'],
      rows: [
        ['A letter to one person stating goods and price', 'Specific offer', 'Only that person'],
        ['A public announcement of a reward for an act', 'General offer', 'Anyone who does the act, knowing of the offer'],
        ['Goods in a window with price tags; a catalogue', 'Invitation to offer', '—'],
        ['A call for tenders or for bids at an auction', 'Invitation to offer (each tender or bid is an offer)', '—'],
        ['A reply stating only the lowest price', 'Statement of price, not an offer', '—'],
        ['"I accept, if the price is lower"', 'Counter-offer: rejects the original offer', 'The original proposer'],
        ['Identical offers that cross in the post', 'Cross offers: no contract yet', 'Either party, by accepting the other’s offer'],
        ['A tender to supply as and when ordered', 'Standing (continuing) offer', 'The buyer, by each order'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'Worked timeline: Narmada Agencies and Joseph, June 2026',
    md: [
      'The letters went as shown in the table. Is there a contract?',
      '1. The offer was communicated on 4 June, when it reached Joseph (Section 4).',
      '2. The acceptance was complete **as against Narmada Agencies** on 7 June, when Joseph posted it, and **as against Joseph** on 10 June, when it arrived.',
      '3. The revocation was complete as against Joseph only on 9 June, when it reached Joseph. By then the acceptance had been posted, and Section 5 allows no revocation after that.',
      '4. So there is a contract, made on 7 June. Joseph could still have revoked the acceptance before 10 June, for example by a telephone call on 8 June.',
    ].join('\n'),
    table: { head: ['Date', 'Event'], rows: EXAMPLE_TIMELINE.map(([d, e]) => [d, e]) },
  },
  {
    type: 'steps',
    title: 'Answering a case question',
    steps: [
      { title: 'Provision', md: 'State the rule and its section: for example Section 7 for an absolute acceptance, or Sections 4 and 5 for timing.' },
      { title: 'Facts applied', md: 'Take the facts one by one and show how the rule decides each: which letter was an offer, which an acceptance, and on which date each was complete.' },
      { title: 'Conclusion', md: 'Say plainly whether there is a contract and who is bound.' },
      { title: 'The changed facts', md: 'Exam questions often add "What would be your answer if...". Apply the rule again to the changed facts and give a second conclusion.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why does posting bind the proposer but not the acceptor?**',
      'The proposer chose to deal by post and so takes the risk of the post: once the acceptance leaves the acceptor’s hands, the proposer is bound.',
      'The acceptor is bound only when the acceptance reaches the proposer. Until then the acceptor may still revoke it, by any means that gets there first.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const cards: Card[] = [
  {
    id: 'L02.card.01',
    conceptId: 'c1',
    front: 'Agreement and contract',
    back: 'Section 2(e): every promise and every set of promises forming the consideration for each other is an agreement. Section 2(h): an agreement enforceable by law is a contract.',
    example: 'A sale of a van for an agreed price is a contract; a promise to meet for a film is only an agreement.',
    usualMistake: 'Saying that every agreement is a contract.',
  },
  {
    id: 'L02.card.02',
    conceptId: 'c1',
    front: 'Intention to create legal relations',
    back: 'Business agreements are presumed to be meant as binding; social and domestic arrangements are presumed not to be.',
    example: 'Two friends sharing the fuel cost of a trip have no contract; a firm ordering goods from a supplier does.',
    usualMistake: 'Thinking that a family promise is always enforceable because the parties trust each other.',
  },
  {
    id: 'L02.card.03',
    conceptId: 'c2',
    front: 'What Section 10 requires',
    back: 'Free consent of parties competent to contract, a lawful consideration, a lawful object, and an agreement not expressly declared void.',
    example: 'An agreement signed by a person of 16 fails the requirement of competent parties.',
    usualMistake: 'Forgetting that intention, certainty and possibility are needed as well.',
  },
  {
    id: 'L02.card.04',
    conceptId: 'c2',
    front: 'Certainty and possibility',
    back: 'An agreement whose meaning is not certain or capable of being made certain is void (Section 29); so is an agreement to do an act impossible in itself (Section 56).',
    example: 'A promise to sell "some cardamom at a fair price" is void for uncertainty.',
    usualMistake: 'Treating an impossible act as an unlawful one.',
  },
  {
    id: 'L02.card.05',
    conceptId: 'c2',
    front: 'Must a contract be in writing?',
    back: 'No. A contract may be oral, written or shown by conduct; writing, registration or stamping is needed only where a particular law requires it.',
    example: 'An oral sale of office chairs for an agreed price is a valid contract.',
    usualMistake: 'Calling every oral agreement unenforceable.',
  },
  {
    id: 'L02.card.06',
    conceptId: 'c3',
    front: 'Void and voidable',
    back: 'Void (Section 2(g)): not enforceable by anyone. Voidable (Section 2(i)): enforceable at the option of one party, usually the one whose consent was not free.',
    example: 'A sale agreed under a threat is voidable at the option of the threatened seller.',
    usualMistake: 'Calling a contract made under a threat void.',
  },
  {
    id: 'L02.card.07',
    conceptId: 'c3',
    front: 'Illegal, void, and contracts that become void',
    back: 'Every illegal agreement is void, but not every void agreement is illegal. A valid contract becomes void when it ceases to be enforceable (Section 2(j)).',
    example: 'An export contract becomes void when a later ban makes the export unlawful.',
    usualMistake: 'Saying that a contract hit by a later ban was void from the start.',
  },
  {
    id: 'L02.card.08',
    conceptId: 'c3',
    front: 'Express, implied, quasi; executed and executory',
    back: 'Express: made in words. Implied: shown by conduct. Quasi: an obligation imposed by law without any agreement. Executed: fully performed; executory: still to be performed.',
    example: 'Boarding a ferry that runs for a posted fare makes an implied contract.',
    usualMistake: 'Mixing up an implied contract (an agreement by conduct) with a quasi-contract (no agreement at all).',
  },
  {
    id: 'L02.card.09',
    conceptId: 'c4',
    front: 'What is an offer?',
    back: 'Section 2(a): signifying to another a willingness to do or not to do something, with a view to obtaining that person’s assent. It must be definite and communicated.',
    example: '"I will sell you my tractor for ₹ 4,20,000; reply by Friday" is an offer.',
    usualMistake: 'Treating a vague "I may sell if a good price comes" as an offer.',
  },
  {
    id: 'L02.card.10',
    conceptId: 'c4',
    front: 'Invitation to offer',
    back: 'Displays with price tags, catalogues, calls for tenders, calls for bids and a quotation of the lowest price only invite offers.',
    example: 'At an auction each bid is an offer, which the auctioneer may accept or refuse.',
    usualMistake: 'Claiming that a shop must sell at the price shown in its window.',
  },
  {
    id: 'L02.card.11',
    conceptId: 'c5',
    front: 'General and specific offers',
    back: 'A general offer is made to the public and is accepted by anyone who performs its conditions knowing of it (Section 8). A specific offer can be accepted only by the person to whom it is made.',
    example: 'A reward for returning a lost bag can be claimed by any finder who knew of it.',
    usualMistake: 'Letting a third person accept a specific offer made to someone else.',
  },
  {
    id: 'L02.card.12',
    conceptId: 'c5',
    front: 'Cross offers and counter-offers',
    back: 'Identical offers that cross in the post make no contract until one is accepted. A counter-offer rejects the original offer, which cannot be accepted later.',
    example: 'An offer at ₹ 2,40,000 met with "I will pay ₹ 2,20,000" is gone; a later "I accept ₹ 2,40,000" is only a fresh offer.',
    usualMistake: 'Thinking the original offer revives after the counter-offer is refused.',
  },
  {
    id: 'L02.card.13',
    conceptId: 'c6',
    front: 'When is communication complete? (Section 4)',
    back: 'Offer: when it reaches the offeree. Acceptance: against the proposer when posted, against the acceptor when it reaches the proposer. Revocation: against the maker when posted, against the other party when it arrives.',
    example: 'An acceptance posted on 7 June and received on 10 June binds the proposer from 7 June.',
    usualMistake: 'Using the date of arrival for the proposer.',
  },
  {
    id: 'L02.card.14',
    conceptId: 'c6',
    front: 'Until when can each be revoked? (Section 5)',
    back: 'An offer: until the acceptance is posted. An acceptance: until it reaches the proposer.',
    example: 'A telephone call revoking an acceptance is effective if it comes before the letter of acceptance arrives.',
    usualMistake: 'Letting the proposer revoke until the acceptance arrives.',
  },
  {
    id: 'L02.card.15',
    conceptId: 'c6',
    front: 'How does an offer end? (Section 6)',
    back: 'By notice of revocation; by lapse of the time fixed, or of a reasonable time; by the acceptor failing a condition precedent; by the proposer’s death or insanity known to the acceptor before acceptance. A rejection or counter-offer also ends it.',
    example: 'An offer open until 10 June cannot be accepted on 14 June.',
    usualMistake: 'Thinking that the proposer’s death ends the offer even when the acceptor does not know of it.',
  },
  {
    id: 'L02.card.16',
    conceptId: 'c7',
    front: 'Absolute and unqualified acceptance',
    back: 'Section 7: acceptance must match the offer exactly. Any new or changed term makes the reply a counter-offer.',
    example: '"I accept, but delivery must be free" is a counter-offer.',
    usualMistake: 'Going by the word "accept" instead of the terms of the reply.',
  },
  {
    id: 'L02.card.17',
    conceptId: 'c7',
    front: 'Silence and uncommunicated acceptance',
    back: 'Silence is not acceptance, and a proposer cannot make it so. A decision to accept that is never communicated is no acceptance either.',
    example: '"If I hear nothing by Friday, the deal is done" binds no one who stays silent.',
    usualMistake: 'Treating silence as acceptance because the proposer said so.',
  },
  {
    id: 'L02.card.18',
    conceptId: 'c7',
    front: 'The prescribed manner of acceptance',
    back: 'Section 7: if the acceptance does not follow the manner prescribed, the proposer may insist on it within a reasonable time; if the proposer does not, the acceptance stands.',
    example: 'A proposer who asked for registered post but keeps quiet for three weeks after a hand-delivered acceptance is bound.',
    usualMistake: 'Saying that an acceptance in another manner is always void.',
  },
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
    prompt: { text: `${TF_ASK}\n\nKavya promises to drive a cousin, Rohit, to a family function, and Rohit agrees. If Kavya does not turn up, Rohit can sue for breach of contract.` },
    conventions: [ACT],
    hints: ['Did the two cousins mean the law to enforce this promise?'],
    working: [{ title: 'Check the statement', text: 'A domestic arrangement is presumed to be made without any intention to create legal relations.' }],
    explanation: 'False. There is an agreement, but no intention to create legal relations, so it is not a contract.',
    answer: false,
    reason: 'A domestic arrangement between relatives is presumed not to be meant as legally binding, so it is an agreement but not a contract.',
    errors: [{ value: true, mistake: 'Treated every agreement as a contract.', why: 'Only an agreement enforceable by law is a contract (Section 2(h)).', key: true }],
  },
  {
    ...base(2, 'c4', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: `Vindhya Tiles advertises in a newspaper inviting tenders for the supply of 10,000 cement bags. Sahyadri Steels sends a tender quoting ${r(395)} a bag. What is the tender sent by Sahyadri Steels?` },
    conventions: [ACT],
    hints: ['What did the advertisement do: offer something, or invite offers?'],
    working: [{ title: 'Apply the rule', text: 'The advertisement invites offers; the tender sets out definite terms and is the offer.' }],
    explanation: 'The tender is an offer, which Vindhya Tiles may accept or reject.',
    options: [
      { id: 'a', text: 'An acceptance of the advertisement' },
      { id: 'b', text: 'An offer' },
      { id: 'c', text: 'An invitation to offer' },
      { id: 'd', text: 'A counter-offer' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took the advertisement for an offer.', why: 'An advertisement inviting tenders is an invitation to offer, so there is nothing in it to accept.', key: true },
      { value: 'c', mistake: 'Put the tender in the same class as the advertisement.', why: 'The tender states definite terms and seeks assent; it is an offer.' },
      { value: 'd', mistake: 'Saw a counter-offer where no earlier offer exists.', why: 'The advertisement was not an offer, so nothing is being countered.' },
    ],
  },
  {
    ...base(3, 'c3', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: `Imran agrees to sell a shop to Tenzin for ${r(3500000)} only because Tenzin threatens to harm Imran’s family. How is the contract classified on the basis of validity?` },
    conventions: [ACT],
    hints: ['Whose consent was not free, and who therefore gets a choice?'],
    working: [{ title: 'Apply the rule', text: 'Consent caused by a threat is not free; Section 2(i) makes such a contract enforceable at the option of the party whose consent was so caused.' }],
    explanation: 'The contract is voidable at Imran’s option.',
    options: [
      { id: 'a', text: 'Void agreement' },
      { id: 'b', text: 'Illegal agreement' },
      { id: 'c', text: 'Voidable contract' },
      { id: 'd', text: 'Valid contract' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Thought a lack of free consent makes the agreement void.', why: 'It is enforceable at the option of the party whose consent was not free, so it is voidable.', key: true },
      { value: 'b', mistake: 'Thought the threat makes the sale illegal.', why: 'The object, a sale of a shop, is lawful; the threat affects consent.' },
      { value: 'd', mistake: 'Ignored the threat.', why: 'Consent obtained by a threat is not free consent.' },
    ],
  },
  {
    ...base(4, 'c5', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Gurpreet offers to sell a tractor to Anjali for ${r(420000)}. Anjali replies, "I will take it at ${r(400000)}." Gurpreet refuses. Anjali then writes, "All right, I accept ${r(420000)}." Is there a contract?` },
    conventions: [ACT],
    hints: ['What happened to the first offer when Anjali named a different price?'],
    working: [{ title: 'Apply the rule', text: 'The reply at a lower price was a counter-offer, which rejected and ended the original offer. The later letter is only a fresh offer.' }],
    explanation: 'No contract: the original offer ended with the counter-offer, and Gurpreet has not accepted Anjali’s fresh offer.',
    options: [
      { id: 'a', text: `Yes: Anjali accepted ${r(420000)} before Gurpreet withdrew it.` },
      { id: 'b', text: 'No: the counter-offer ended the original offer, so the last letter is only a fresh offer.' },
      { id: 'c', text: 'Yes: Gurpreet never sent a notice revoking the original offer.' },
      { id: 'd', text: 'Yes: the refusal applied only to the lower price, so the original offer stayed open.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Thought the original offer revived.', why: 'Once rejected by a counter-offer, an offer cannot be accepted later.', key: true },
      { value: 'c', mistake: 'Thought only a notice of revocation ends an offer.', why: 'A counter-offer ends it too.' },
      { value: 'd', mistake: 'Thought the original offer stays open beside a counter-offer.', why: 'The counter-offer itself ended the original offer, whatever Gurpreet replied to it.' },
    ],
  },
  {
    ...base(5, 'c6', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: {
      text: 'Suresh and Lotus Garments deal by post, as shown in the table. On which date was the communication of the acceptance complete as against Lotus Garments, the proposer?',
      tables: [
        {
          head: ['Date', 'Event'],
          rows: [
            ['3 March 2026', 'Lotus Garments posts a letter offering to sell 50 office chairs to Suresh for ₹ 92,500.'],
            ['5 March 2026', 'The letter of offer reaches Suresh.'],
            ['8 March 2026', 'Suresh posts a letter of acceptance.'],
            ['11 March 2026', 'The letter of acceptance reaches Lotus Garments.'],
          ],
        },
      ],
    },
    conventions: [ACT, POST],
    hints: ['Against the proposer, does the acceptance count when it is sent or when it arrives?'],
    working: [{ title: 'Apply the rule', text: 'Section 4: as against the proposer, acceptance is complete when it is put in the course of transmission, out of the acceptor’s power: 8 March.' }],
    explanation: '8 March 2026, when Suresh posted the acceptance.',
    options: [
      { id: 'a', text: '5 March 2026' },
      { id: 'b', text: '8 March 2026' },
      { id: 'c', text: '11 March 2026' },
      { id: 'd', text: '3 March 2026' },
    ],
    answer: 'b',
    errors: [
      { value: 'c', mistake: 'Thought acceptance binds the proposer only when it arrives.', why: 'Against the proposer, posting the acceptance completes it (Section 4).', key: true },
      { value: 'a', mistake: 'Gave the date the offer reached the acceptor.', why: 'That completes the offer, not the acceptance.' },
      { value: 'd', mistake: 'Gave the date the offer was posted.', why: 'The acceptance did not exist yet.' },
    ],
  },
  {
    ...base(6, 'c7', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nPriya writes to Harish offering a diesel generator for ${r(165000)} and adds, "If you do not reply within ten days, I shall treat the sale as agreed." Harish does not reply. A contract is made on the eleventh day.` },
    conventions: [ACT],
    hints: ['Can a proposer turn the other person’s silence into an acceptance?'],
    working: [{ title: 'Check the statement', text: 'Silence is not acceptance, and a proposer cannot impose a duty to reply.' }],
    explanation: 'False. Harish never accepted, so no contract was made.',
    answer: false,
    reason: 'Acceptance must be expressed; silence does not amount to acceptance, whatever the proposer says.',
    errors: [{ value: true, mistake: 'Treated silence as acceptance because the proposer said so.', why: 'A proposer cannot impose on the offeree a duty to reply.', key: true }],
  },
  {
    ...base(7, 'c2', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Zoya agrees to sell Kabir "a good quantity of tea at a reasonable price", with nothing else agreed and no way of fixing either. What is the position?' },
    conventions: [ACT],
    hints: ['Can anyone tell how much tea, or at what price?'],
    working: [{ title: 'Apply the rule', text: 'Section 29: an agreement whose meaning is not certain, or capable of being made certain, is void.' }],
    explanation: 'The agreement is void for uncertainty.',
    options: [
      { id: 'a', text: 'Void, because its meaning is uncertain (Section 29)' },
      { id: 'b', text: 'Voidable at Kabir’s option' },
      { id: 'c', text: 'Valid, because a court will fix a fair quantity and price' },
      { id: 'd', text: 'Illegal, because the terms are vague' },
    ],
    answer: 'a',
    errors: [
      { value: 'c', mistake: 'Thought a court will fill in the missing terms.', why: 'Where there is no way of making the terms certain, there is nothing to enforce.', key: true },
      { value: 'b', mistake: 'Treated uncertainty as a defect of consent.', why: 'Both agreed freely; the problem is that no one can tell what they agreed.' },
      { value: 'd', mistake: 'Treated a vague agreement as a forbidden one.', why: 'Nothing here is forbidden by law; it is simply too uncertain to enforce.' },
    ],
  },
  {
    ...base(8, 'c4', 'long', 'complex', 7),
    kind: 'long',
    prompt: {
      text: `Konark Furniture displays a teak dining set in its showroom with a price tag of ${r(48000)}, though the correct price is ${r(84000)}. Nandini asks to buy the set at ${r(48000)}, but the cashier refuses. Nandini claims that a contract was made at the tagged price. Decide, with reasons. What would be your answer if the cashier had taken Nandini’s ${r(48000)} and issued a bill for the set?`,
    },
    conventions: [ACT],
    hints: ['Who made the offer: the shop by its display, or Nandini at the counter?', 'For the variation, ask whether the shop accepted that offer.'],
    working: [{ title: 'Plan the answer', text: 'Provision (offer and invitation, acceptance), facts applied, conclusion; then the variation and its conclusion.' }],
    explanation: 'The display was an invitation to offer; Nandini made the offer, which the cashier refused, so there is no contract. Had the cashier taken the money and billed the set, the offer would have been accepted and a contract made at the tagged price.',
    // The variation stops at formation; whether the shop could escape for its own mistake is a later topic.
    steps: [
      { text: 'Provision: Under Section 2(a) an offer shows a willingness to be bound on definite terms; goods displayed with a price are only an invitation to offer. The customer makes the offer, and a contract arises only when the seller accepts it (Section 2(b)).', marks: 2 },
      { text: `Facts applied: the price tag of ${r(48000)} invited offers. Nandini offered to buy at that price, and the cashier, for the shop, refused the offer.`, marks: 2 },
      { text: 'Conclusion: There is no contract; Konark Furniture need not sell the set at the tagged price.', marks: 1 },
      { text: 'Variation: Taking the money and issuing a bill shows, by conduct, that the shop accepted Nandini’s offer.', marks: 1 },
      { text: `Variation conclusion: A contract would be made for the set at ${r(48000)}.`, marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: offers, acceptances and contracts'),
  cardsLevel(T, 2, 'Cards: the rules and their sections'),
  questionLevel(T, 3, 'recognition', 'Agreements, offers and invitations', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'Kinds of offer and of contract', 8, 0.7, {
    kinds: ['mcq', 'tf', 'set'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c3', 'c4', 'c5'],
    handwrittenIds: hw(4),
  }),
  questionLevel(T, 5, 'guided', 'When communication is complete', 6, 0.7, {
    kinds: ['mcq', 'tf', 'set'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c6'],
    handwrittenIds: hw(5),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Rules of acceptance', 6, 0.7, {
    templateIds: ['L02.mcq-acceptance-valid', 'L02.tf-acceptance', 'L02.mcq-kind-of-offer', 'L02.tf-kinds-of-offer'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 7, 'medium', 'Essentials and types of contract', 6, 0.7, {
    templateIds: ['L02.mcq-essential-missing', 'L02.tf-essentials', 'L02.mcq-validity-type', 'L02.tf-contract-types'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 8, 'complex', 'Revocation on a timeline', 6, 0.7, {
    kinds: ['mcq', 'tf', 'set'],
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
    templateIds: ['L02.long-case-revocation', 'L02.long-case-acceptance', 'L02.set-case-acceptance', 'L02.long-essentials', 'L02.long-agreement-vs-contract'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Proposal (offer)', definition: 'Signifying to another a willingness to do or not to do something, with a view to obtaining that person’s assent (Section 2(a)).' },
  { term: 'Acceptance', definition: 'The assent of the person to whom a proposal is made; a proposal, when accepted, becomes a promise (Section 2(b)).' },
  { term: 'Promisor and promisee', definition: 'The person making the proposal is the promisor and the person accepting it the promisee (Section 2(c)).' },
  { term: 'Agreement', definition: 'Every promise and every set of promises forming the consideration for each other (Section 2(e)).' },
  { term: 'Contract', definition: 'An agreement enforceable by law (Section 2(h)).' },
  { term: 'Void agreement', definition: 'An agreement not enforceable by law (Section 2(g)).' },
  { term: 'Voidable contract', definition: 'An agreement enforceable by law at the option of one or more of the parties, but not at the option of the other or others (Section 2(i)).' },
  { term: 'Invitation to offer', definition: 'A statement or display that invites others to make offers, such as a price tag, a catalogue or a call for tenders or bids.' },
  { term: 'General offer', definition: 'An offer made to the public at large, accepted by anyone who performs its conditions knowing of it.' },
  { term: 'Cross offers', definition: 'Identical offers made by two persons to each other, each in ignorance of the other’s offer; they make no contract until one is accepted.' },
  { term: 'Counter-offer', definition: 'A reply that changes the terms of an offer; it rejects the original offer and is itself a new offer.' },
  { term: 'Standing offer', definition: 'An offer that stays open for a period, such as a tender to supply goods as and when ordered; each order is a separate acceptance.' },
  { term: 'Revocation', definition: 'The withdrawal of a proposal or an acceptance before it becomes binding on the person withdrawing it (Section 5).' },
  { term: 'Quasi-contract', definition: 'An obligation imposed by law, without any agreement, on a person who receives a benefit not meant as a gift.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    title: 'Nature of contracts: offer and acceptance',
    summary: 'When an agreement is a contract, the essentials and types of contract, offer and invitation to offer, the kinds of offer, and when offers, acceptances and revocations take effect.',
    order: 2,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
