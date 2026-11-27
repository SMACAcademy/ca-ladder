/**
 * L05 Performance of contract: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Who must perform, the time and place of performance, reciprocal promises,
 * appropriation of payments, the modes of discharge, novation, rescission, alteration and remission,
 * and tender of performance.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L05';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const ICA = 'Answer under the Indian Contract Act, 1872.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Who must perform',
    oneLiner: 'A promise resting on personal skill must be performed by the promisor; any other may be performed through a competent person, and joint promisors can each be held to the whole.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c2',
    title: 'Time and place of performance',
    oneLiner: 'Sections 46 to 50 fill the gaps on when and where a promise is performed, and Section 55 decides what a failure to perform on time does to the contract.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c3',
    title: 'Reciprocal promises',
    oneLiner: 'Promises given for each other are performed in the order the contract fixes or the transaction requires, and a party who fails or prevents the other cannot insist on the other side’s promise.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c4',
    title: 'Appropriation of payments',
    oneLiner: 'A payment against several debts goes where the debtor directs; failing that, where the creditor chooses among lawful debts due; failing that, in order of time, or proportionately for debts of equal standing.',
    links: ['c5'],
  },
  {
    id: 'c5',
    title: 'Modes of discharge',
    oneLiner: 'A contract ends by performance, by agreement, by supervening impossibility under Section 56, by lapse of time, by operation of law, by breach or by merger, and Sections 64 to 66 say what must be restored afterwards.',
    links: ['c4', 'c6', 'c7'],
  },
  {
    id: 'c6',
    title: 'Novation, rescission, alteration and remission',
    oneLiner: 'The parties may replace, cancel or change their contract, and a promisee may remit performance or accept any satisfaction instead.',
    links: ['c5'],
  },
  {
    id: 'c7',
    title: 'Tender of performance',
    oneLiner: 'An unconditional offer of the whole, at a proper time and place and with a chance to inspect, protects the promisor even when it is refused.',
    links: ['c1', 'c2', 'c5'],
  },
];

// ---------------------------------------------------------------- the worked example

/** Malabar Paints and Konkan Chemicals: the figures quoted in the lesson, checked by the pack test. */
export const EXAMPLE = {
  february: 60000,
  march: 100000,
  april: 40000,
  paid: 120000,
  toFebruary: 60000,
  toMarch: 60000,
  marchLeft: 40000,
  totalLeft: 80000,
} as const;

const X = EXAMPLE;

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L05:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `In the worked example, suppose Reena Nair had paid ${r(X.paid)} and had written that the money was for the bill of 1 April 2026 first and the bill of 1 March 2026 next. How much of the bill of 1 March 2026 would then remain unpaid?`,
    },
    conventions: [ICA, 'The bills are as in the worked example.', WHOLE_RUPEES],
    hints: ['Follow the direction of the debtor: the April bill first, and the rest to March.'],
    working: [
      { title: 'April bill first', text: `${r(X.paid)} - ${r(X.april)} = ${r(80000)} left` },
      { title: 'Then March', text: `${r(X.march)} - ${r(80000)} = ${r(20000)}` },
    ],
    explanation: `Under Section 59 the debtor’s direction binds the creditor, so ${r(X.april)} clears the April bill and ${r(80000)} reduces the March bill to ${r(20000)}.`,
    unit: 'rupees',
    answer: 20000,
    tolerance: 0,
    display: r(20000),
    errors: [{ value: X.marchLeft, mistake: 'Applied the payment in order of time despite the direction.', why: 'Order of time applies only where neither party appropriates.', key: true }],
  },
  {
    id: 'lesson:L05:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nIn the story, the drums that Konkan Chemicals brought at 9 p.m. on the due date were a valid tender, because the date was right.`,
    },
    conventions: [ICA],
    hints: ['The date is only part of a proper time.'],
    working: [{ title: 'Check the statement', text: 'The factory had closed for the day, so the offer was not made at a proper time.' }],
    explanation: 'False. An offer of performance must be made at a proper time, and for a day fixed that means within the usual hours of business.',
    answer: false,
    reason: 'Under Section 38, an offer of performance must be made at a proper time, and for a day fixed that means within the usual hours of business.',
    errors: [{ value: true, mistake: 'Looked only at the date.', why: 'A proper time means more than the right date.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Three bills and a late lorry**',
      'Reena Nair runs Malabar Paints at Kozhikode and buys solvents on credit from Konkan Chemicals. By June, three bills are unpaid. Reena sends one lump sum and forgets to say what it is for. The bookkeepers of both firms simply leave the money unallocated.',
      '',
      'A week later, Konkan Chemicals is due to deliver a new lot of drums. Its lorry reaches the factory at 9 p.m., hours after closing, and the driver leaves the drums at the gate. Reena refuses them. Then the two firms talk and agree to change the delivery point to a new depot, and one of Reena’s customers offers to take over part of the debt.',
      '',
      'Which bills did the money clear? Was the late delivery a proper offer? What is the effect of each new arrangement? This topic answers each question.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the Act spells out so much about performing**',
      'Most contracts are not broken; they are simply carried out. Yet parties rarely think of every detail, such as who may do the work, on what day, at what hour, and in what order.',
      'So the Act fills each gap with a sensible default, and leaves the parties free to say otherwise. Read these sections as a list of questions to ask of any contract: who, when, where, and in what order.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Who performs.** The parties must perform or offer to perform (Section 37), and on death the promise binds the representatives unless a contrary intention appears. A promise resting on personal skill must be performed by the promisor; any other may be performed through a competent person (Section 40). On death the representatives answer only up to the value of what they inherit. A promisee who accepts performance from a third person cannot then enforce it against the promisor, to the extent accepted (Section 41). A debtor cannot pass a liability to someone else by assigning it. Any one joint promisor can be compelled to perform the whole, and the others must then contribute equally; a default falls equally on the rest (Sections 42 to 44). Joint promisees hold the right together, and after a death the representative joins the survivor (Section 45).',
      '• **Time and place.** No time fixed: a reasonable time (Section 46). A day fixed: usual hours of business (Sections 47 and 48). No place fixed: ask the promisee to appoint a reasonable place (Section 49). The promisee may prescribe or sanction any manner or time (Section 50). If time is of the essence, a failure on time makes the contract voidable; if not, the promisee gets compensation only (Section 55).',
      '• **Reciprocal promises.** Promises to be performed together: neither need perform unless the other is ready and willing (Section 51). Otherwise the order is the one the contract fixes or the transaction requires (Section 52). Preventing the other party makes the contract voidable at that party’s option (Section 53). A party who fails in the earlier promise cannot claim the later one (Section 54). A promisor is excused for non-performance caused by the promisee’s neglect to give reasonable facilities (Section 67).',
      '• **Discharge.** A contract ends by performance, by agreement (Sections 62 and 63), by impossibility arising later (Section 56), by lapse of time, by operation of law such as death or insolvency, by breach, or by merger of a lesser right in a greater one.',
      '• **Afterwards.** A party who rescinds a voidable contract must restore any benefit received (Section 64), and the rescission must be communicated like a proposal (Section 66). When an agreement is discovered to be void or a contract becomes void, whoever received an advantage must restore it (Section 65).',
      '• **Tender.** An offer of performance is also called attempted performance. A valid offer that is refused leaves the promisor free of blame and with all its rights (Section 38).',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Ways the parties can discharge a contract by agreement',
      head: ['Term', 'What happens', 'Typical case', 'Section'],
      rows: [
        ['Novation', 'A new contract replaces the old one, with or without a new party, and all must agree', 'A customer takes over the debt with the creditor’s assent', '62'],
        ['Rescission', 'The contract is cancelled, and nothing replaces it', 'Both sides call off a supply before any delivery', '62'],
        ['Alteration', 'A term changes between the same parties, and the contract goes on', 'The delivery point moves to a new depot', '62'],
        ['Remission', 'The promisee gives up the promise in whole or in part, or accepts any satisfaction instead', 'A creditor accepts less in full settlement', '63'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Applying a payment against several debts',
    steps: [
      { title: 'Did the debtor direct it?', md: 'If the debtor says which debt, or the circumstances show it, the payment goes there (Section 59).' },
      { title: 'Did the creditor choose?', md: 'If not, the creditor may apply it to any lawful debt actually due and payable, even a time-barred one (Section 60).' },
      { title: 'Neither chose?', md: 'The payment goes to the debts in order of time, oldest first, even a time-barred one (Section 61).' },
      { title: 'Same standing?', md: 'Debts of equal standing are discharged proportionately (Section 61).' },
    ],
  },
  {
    type: 'example',
    title: 'Malabar Paints and Konkan Chemicals',
    md: [
      `Malabar Paints owes three bills, all due, and pays ${r(X.paid)} on 30 June 2026. Neither firm appropriates the money, and nothing else shows which bill is meant.`,
      `• Order of time: the February bill of ${r(X.february)} is cleared first, leaving ${r(X.toMarch)}.`,
      `• That ${r(X.toMarch)} reduces the March bill to ${r(X.marchLeft)}.`,
      `• The April bill of ${r(X.april)} is untouched.`,
      `Malabar Paints still owes ${r(X.totalLeft)}.`,
    ].join('\n'),
    table: {
      head: ['Bill', 'Amount', 'Paid', 'Left'],
      rows: [
        ['1 February 2026', r(X.february), r(X.toFebruary), '—'],
        ['1 March 2026', r(X.march), r(X.toMarch), r(X.marchLeft)],
        ['1 April 2026', r(X.april), '—', r(X.april)],
        ['Total', r(X.february + X.march + X.april), r(X.paid), r(X.totalLeft)],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'why',
    md: [
      '**Why a refused tender protects the promisor**',
      'A promisor cannot force the other side to accept. If the law asked for acceptance, a promisee could turn a kept promise into a broken one simply by saying no.',
      'So the Act looks at the offer. If it is a fair and complete offer, at a proper time and place, the promisor has done all that it can, and the refusal is the promisee’s own act.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const cards: Card[] = [
  {
    id: 'L05-k01',
    conceptId: 'c1',
    front: 'Who must perform a promise (Section 40)?',
    back: 'The promisor personally, if the nature of the case shows the parties intended that. Otherwise the promisor, or a representative, may employ a competent person.',
    example: `A sculptor paid ${r(150000)} for a statue must carve it personally; a debt of ${r(150000)} may be paid by anyone on the debtor’s behalf.`,
    usualMistake: 'Thinking every promise must be performed by the promisor in person.',
  },
  {
    id: 'L05-k02',
    conceptId: 'c1',
    front: 'What happens to a promise if the promisor dies before performing it (Section 37)?',
    back: 'It binds the representatives of the promisor, unless a contrary intention appears from the contract, as with a promise resting on personal skill. The representatives are liable only up to the value of the property they inherit.',
    example: `A dealer who dies before delivering goods worth ${r(90000)} leaves the promise to the representatives; a sculptor’s promise ends.`,
    usualMistake: 'Thinking that death ends every contract.',
  },
  {
    id: 'L05-k03',
    conceptId: 'c1',
    front: 'What can a promisee demand from joint promisors (Sections 42 and 43)?',
    back: 'The whole from any one or more of them, unless expressly agreed otherwise. All the joint promisors must perform together during their joint lives, and after a death the representative joins the survivors.',
    example: `Three friends jointly promise ${r(420000)}: the lender may recover all ${r(420000)} from any one of them.`,
    usualMistake: 'Limiting each joint promisor to an equal share against the promisee.',
  },
  {
    id: 'L05-k04',
    conceptId: 'c1',
    front: 'Contribution and release among joint promisors (Sections 43 and 44)',
    back: 'Each must contribute equally, and a default falls on the rest in equal shares. Releasing one does not discharge the others, nor free the one released from responsibility to them.',
    example: `Of ${r(420000)}, one pays all and a second cannot pay: the first recovers ${r(210000)} from the third.`,
    usualMistake: 'Forgetting that the default of one is shared by the rest.',
  },
  {
    id: 'L05-k05',
    conceptId: 'c2',
    front: 'When must a promise be performed if no time is fixed (Section 46)?',
    back: 'Within a reasonable time, which is a question of fact in each case. If a day is fixed, performance is within the usual hours of business on that day (Sections 47 and 48).',
    example: `A promise to repair a roof for ${r(60000)} with no date: a reasonable time, not at once.`,
    usualMistake: 'Reading silence on time as “immediately”.',
  },
  {
    id: 'L05-k06',
    conceptId: 'c2',
    front: 'Who applies, and for what, under Sections 48 and 49?',
    back: 'Section 48: where performance on a day depends on application, the promisee must apply at the proper place within usual hours. Section 49: where no application is needed and no place is fixed, the promisor must ask the promisee to appoint a reasonable place.',
    example: `A seller of ${r(200000)} worth of coal, with no place fixed, must ask the buyer to name a reasonable place.`,
    usualMistake: 'Letting the promisor pick the place alone.',
  },
  {
    id: 'L05-k07',
    conceptId: 'c2',
    front: 'What does Section 55 say about failure to perform on time?',
    back: 'Time of the essence: the contract becomes voidable at the promisee’s option. Time not of the essence: not voidable, but compensation for the loss. A promisee who accepts late performance keeps that claim only by giving notice at the time of acceptance.',
    example: `A late delivery of a ${r(500000)} generator, accepted without a word, leaves no claim for the delay.`,
    usualMistake: 'Claiming compensation after accepting late performance in silence.',
  },
  {
    id: 'L05-k08',
    conceptId: 'c3',
    front: 'In what order are reciprocal promises performed (Sections 51 and 52)?',
    back: 'Simultaneous promises: neither need perform unless the other is ready and willing. Otherwise, the order the contract fixes, or else the order the nature of the transaction requires. Independent promises: each party performs without waiting for the other.',
    example: `A house built for ${r(2500000)}, price on completion: the house comes first, then the money.`,
    usualMistake: 'Assuming that payment always comes first.',
  },
  {
    id: 'L05-k09',
    conceptId: 'c3',
    front: 'What is the effect of prevention and of failing in the first promise (Sections 53 and 54)?',
    back: 'Prevention: the contract becomes voidable at the option of the party prevented, who may claim compensation. Failing in a promise that must come first: that party cannot claim the reciprocal promise, and must compensate the other.',
    example: `An owner who locks out a painter on a ${r(80000)} job: the painter may end the contract and claim for the loss.`,
    usualMistake: 'Blaming the party who was prevented from performing.',
  },
  {
    id: 'L05-k10',
    conceptId: 'c3',
    front: 'What if reciprocal promises mix the legal and the illegal (Sections 57 and 58)?',
    back: 'Section 57: the legal set of promises is a contract, and the illegal set is void. Section 58: in an alternative promise, only the legal branch can be enforced.',
    example: `A sale of a godown for ${r(700000)} stands, though a further promise tied to storing smuggled goods is void.`,
    usualMistake: 'Letting the illegal part spoil the whole contract.',
  },
  {
    id: 'L05-k11',
    conceptId: 'c4',
    front: 'Who may appropriate a payment, and in what order (Sections 59 and 60)?',
    back: 'First the debtor, by express direction or by circumstances. If not, the creditor, to any lawful debt actually due and payable, even a time-barred one, but not a disputed debt.',
    example: `A debtor sends ${r(50000)} marked for one bill: the creditor must apply it there, not to an older bill.`,
    usualMistake: 'Letting the creditor choose a debt that is not yet due.',
  },
  {
    id: 'L05-k12',
    conceptId: 'c4',
    front: 'How is a payment applied when neither party appropriates it (Section 61)?',
    back: 'To the debts in order of time, oldest first, whether or not barred by limitation. Debts of equal standing are discharged proportionately.',
    example: `${r(90000)} against debts of ${r(100000)} and ${r(200000)} of equal standing: ${r(30000)} and ${r(60000)}.`,
    usualMistake: 'Dividing the payment into equal slices.',
  },
  {
    id: 'L05-k13',
    conceptId: 'c5',
    front: 'What are the main modes of discharge of a contract?',
    back: 'By performance (actual or attempted), by mutual agreement, by supervening impossibility, by lapse of time, by operation of law (such as death or insolvency), by breach, and by merger of a lesser right in a greater one.',
    example: `A sale of ${r(120000)} where goods are delivered and the price is paid is discharged by performance.`,
    usualMistake: 'Thinking performance is the only way a contract can end.',
  },
  {
    id: 'L05-k14',
    conceptId: 'c5',
    front: 'What does Section 56 say about impossibility?',
    back: 'An agreement to do an impossible act is void. A contract that later becomes impossible, or unlawful by an event the promisor could not prevent, becomes void at that moment. A promisor who knew of the impossibility, or could have known with reasonable diligence, must compensate a promisee who did not.',
    example: `A hall hired for ${r(100000)} burns down before the day: the contract is void. A rise in cost does not make it so.`,
    usualMistake: 'Treating mere hardship or higher cost as impossibility.',
  },
  {
    id: 'L05-k15',
    conceptId: 'c6',
    front: 'Novation, rescission and alteration (Section 62)',
    back: 'Novation: a new contract replaces the old, and all parties must agree. Rescission: the contract is cancelled. Alteration: a term changes between the same parties. In each case the original contract need not be performed.',
    example: `A third firm takes over a debt of ${r(400000)} with the creditor’s assent: novation, and the old debtor is free.`,
    usualMistake: 'Calling a change of one term a novation.',
  },
  {
    id: 'L05-k16',
    conceptId: 'c6',
    front: 'What may a promisee do under Section 63?',
    back: 'Remit performance wholly or in part, extend the time for it, or accept any satisfaction it thinks fit instead.',
    example: `A creditor who accepts ${r(70000)} in full settlement of ${r(100000)} cannot later sue for the ${r(30000)}.`,
    usualMistake: 'Thinking the rest of the debt can still be claimed after accepting less in full settlement.',
  },
  {
    id: 'L05-k17',
    conceptId: 'c7',
    front: 'What are the conditions of a valid tender (Section 38)?',
    back: 'Unconditional; at a proper time and place; the promisor able and willing there and then to do the whole; and, for goods, a reasonable opportunity to see that they are the goods promised.',
    example: `Offering ${r(80000)} of ${r(100000)} owed is no tender of the whole; nor is delivery at midnight.`,
    usualMistake: 'Thinking a tender of part, or one with a new condition, still counts.',
  },
  {
    id: 'L05-k18',
    conceptId: 'c7',
    front: 'What is the effect of a valid tender that is refused (Section 38)?',
    back: 'This is attempted performance. The promisor is not responsible for non-performance, and does not lose its rights under the contract. An offer to one of several joint promisees counts as an offer to all.',
    example: `A seller whose proper delivery of ${r(250000)} worth of goods is refused is not in default.`,
    usualMistake: 'Thinking an offer has no effect unless it is accepted.',
  },
  {
    id: 'L05-k19',
    conceptId: 'c1',
    front: 'What is the effect of accepting performance from a third person (Section 41)?',
    back: 'The promisee cannot afterwards enforce the promise against the promisor, to the extent of what was accepted, even if the promisor never asked the third person to pay.',
    example: `Of ${r(200000)} owed, a friend pays ${r(120000)} and the creditor accepts it: the creditor can sue the debtor for only ${r(80000)}.`,
    usualMistake: 'Thinking the creditor can still sue for the whole debt.',
  },
  {
    id: 'L05-k20',
    conceptId: 'c1',
    front: 'Who may claim a promise made to joint promisees (Section 45)?',
    back: 'All of them together during their joint lives. After a death, the representative joins the survivor; after the last death, the representatives of all claim jointly.',
    example: `${r(500000)} is owed to two lenders jointly and one dies: the survivor and that lender’s representative claim it together.`,
    usualMistake: 'Letting the survivor claim alone.',
  },
  {
    id: 'L05-k21',
    conceptId: 'c1',
    front: 'Can a contract be assigned?',
    back: 'The benefit can be assigned, unless it is coupled with a liability or rests on personal confidence. A liability cannot be assigned without the creditor’s assent. On succession by law, the heir takes on debts only up to the value of the estate.',
    example: `A creditor may assign a claim for ${r(300000)}; the debtor cannot hand the ${r(300000)} debt to a friend and walk away.`,
    usualMistake: 'Thinking a debtor can get rid of a debt by assigning it.',
  },
  {
    id: 'L05-k22',
    conceptId: 'c3',
    front: 'What if the promisee neglects to give reasonable facilities (Section 67)?',
    back: 'The promisor is excused as to any non-performance caused by that neglect or refusal.',
    example: `A contractor on a ${r(250000)} repair is not told which rooms need the work: any delay so caused is excused.`,
    usualMistake: 'Holding the promisor to the date despite the promisee’s neglect.',
  },
  {
    id: 'L05-k23',
    conceptId: 'c5',
    front: 'What must be restored when an agreement or contract turns out void (Section 65)?',
    back: 'Any person who received an advantage under an agreement discovered to be void, or a contract that becomes void, must restore it or compensate the person who gave it.',
    example: `An advance of ${r(150000)} for a shipment that a later ban makes unlawful must be returned.`,
    usualMistake: 'Thinking that a void contract leaves the money where it is.',
  },
  {
    id: 'L05-k24',
    conceptId: 'c5',
    front: 'What follows when a voidable contract is rescinded (Sections 64 and 66)?',
    back: 'The party rescinding need not perform, and must restore any benefit received. The rescission is communicated, or revoked, in the same way as a proposal. A deposit given as security for performance is not such a benefit, and may be kept.',
    example: `A seller who rightly rescinds may keep a security deposit of ${r(50000)}, though any part of the price already received goes back.`,
    usualMistake: 'Thinking a private decision to rescind is enough.',
  },
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:L05:01',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA promisee who accepts performance of a promise from a third person can still enforce the same promise against the promisor.` },
    conventions: [ICA],
    hints: ['What is left to enforce once the promisee has accepted the performance?'],
    working: [{ title: 'Check the statement', text: 'Once the promisee accepts performance from a third person, the promise cannot be enforced again against the promisor.' }],
    explanation: 'False. Acceptance of performance from a third person ends the right against the promisor.',
    answer: false,
    reason: 'Under Section 41, when a promisee accepts performance of the promise from a third person, the promisee cannot afterwards enforce it against the promisor.',
    errors: [{ value: true, mistake: 'Thought only the promisor’s own performance counts.', why: 'Section 41 stops the promisee from enforcing the promise again.', key: true }],
  },
  {
    id: 'hw:L05:02',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nNikhil Gowda owes Aparna Deshmukh ${r(200000)}. Nikhil Gowda and Thomas Kurian agree between themselves that Thomas Kurian will pay this debt in place of Nikhil Gowda. Aparna Deshmukh knows nothing of it. The debt of Nikhil Gowda is discharged by novation.`,
    },
    conventions: [ICA],
    hints: ['Who must agree to a new contract in place of the old?'],
    working: [{ title: 'Check the statement', text: 'The creditor has not agreed to accept a new debtor, so no new contract has replaced the old one.' }],
    explanation: 'False. A novation needs the assent of all the parties, the creditor included.',
    answer: false,
    reason: 'Under Section 62, the original contract is discharged only if the parties to it agree to substitute a new contract, so the creditor must assent to a new debtor.',
    errors: [{ value: true, mistake: 'Let the debtor change the debtor alone.', why: 'A creditor cannot be given a new debtor without assent.', key: true }],
  },
  {
    id: 'hw:L05:03',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which one of these events discharges a contract by supervening impossibility?' },
    conventions: [ICA],
    hints: ['Look for an event after the contract, beyond the promisor’s control, that makes the act impossible.'],
    working: [{ title: 'The event', text: 'The destruction of the only thing the contract depends on, without fault, makes performance impossible.' }],
    explanation: 'Under Section 56, a contract becomes void when the act later becomes impossible. A higher cost, a failed supplier or a party’s own act does not do that.',
    options: [
      { id: 'a', text: 'A rise of a third in the price of the raw material' },
      { id: 'b', text: 'A fire, with no fault of either party, destroys the one building that was to be repaired' },
      { id: 'c', text: 'The promisor’s usual supplier fails, though the goods are on sale elsewhere' },
      { id: 'd', text: 'The promisor sells the only machine it could have used for the work' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Treated a rise in cost as impossibility.', why: 'Performance is dearer but still possible.', key: true },
      { value: 'c', mistake: 'Took the failure of a supplier as impossibility.', why: 'The goods can still be bought.' },
      { value: 'd', mistake: 'Let the promisor rely on its own act.', why: 'The event was within the promisor’s own control.' },
    ],
  },
  {
    id: 'hw:L05:04',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Priya Chatterjee agreed to rewire the shop of Tapti Chemicals for ${r(90000)}, payable on completion. After a week, Tapti Chemicals locked the shop and refused to let Priya Chatterjee finish. What is the legal position?`,
    },
    conventions: [ICA],
    hints: ['One party has prevented the other from performing.'],
    working: [{ title: 'Apply Section 53', text: 'Tapti Chemicals prevented performance, so Priya Chatterjee may end the contract and claim compensation.' }],
    explanation: 'Under Section 53, the contract becomes voidable at the option of the party prevented, who may also claim compensation for any loss.',
    options: [
      { id: 'a', text: 'The contract is voidable at the option of Priya Chatterjee, who may claim compensation' },
      { id: 'b', text: 'Priya Chatterjee is in breach for not finishing the work' },
      { id: 'c', text: 'The contract is void, and neither party has any claim' },
      { id: 'd', text: 'Priya Chatterjee must wait until Tapti Chemicals reopens the shop' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Blamed the party who was prevented.', why: 'Section 53 protects the party prevented.', key: true },
      { value: 'c', mistake: 'Treated voidable as void.', why: 'The contract is voidable, and the party prevented has a claim.' },
      { value: 'd', mistake: 'Left the party prevented without a remedy.', why: 'Section 53 gives the choice and the compensation at once.' },
    ],
  },
  {
    id: 'hw:L05:05',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: `Hooghly Packaging owes Sharada Stores ${r(160000)}, payable at the office of Sharada Stores on 15 July 2026. On that day, during office hours, Hooghly Packaging offers ${r(120000)} there, and says the rest will follow next month. Sharada Stores refuses the money. Is this a valid tender?`,
    },
    conventions: [ICA],
    hints: ['Test the offer against the words “the whole of what”.'],
    working: [{ title: 'Apply Section 38', text: `${r(120000)} is less than ${r(160000)}, so the debtor was not offering the whole there and then.` }],
    explanation: 'Under Section 38, the promisor must be able and willing, there and then, to do the whole of what was promised, so an offer of part is not a valid tender.',
    options: [
      { id: 'a', text: 'Yes: a tender needs only the right time and place' },
      { id: 'b', text: 'No: only the whole of what is due would be a valid tender' },
      { id: 'c', text: 'No: a tender is valid only if it is accepted' },
      { id: 'd', text: 'Yes, but only for the part offered' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Looked only at the time and place.', why: 'The offer must also be of the whole.', key: true },
      { value: 'c', mistake: 'Thought a tender must be accepted to have effect.', why: 'Section 38 is about an offer that is not accepted.' },
      { value: 'd', mistake: 'Treated a part as a tender of that part.', why: 'The test is the whole of what the promisor is bound to do.' },
    ],
  },
  {
    id: 'hw:L05:06',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c4',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Pennar Ceramics owes Kosi Agro Mart two debts: ${r(70000)} dated 10 January 2026 and ${r(130000)} dated 10 March 2026, both due. On 1 August 2026, Pennar Ceramics pays ${r(100000)}. Neither party appropriates it, and nothing else shows which debt is meant. How much of the debt of 10 March 2026 remains unpaid?`,
    },
    conventions: [ICA, WHOLE_RUPEES],
    hints: ['Neither party has appropriated, so which debt goes first?'],
    working: [
      { title: 'Oldest debt first', text: `${r(100000)} - ${r(70000)} = ${r(30000)} left` },
      { title: 'Then the later debt', text: `${r(130000)} - ${r(30000)} = ${r(100000)}` },
    ],
    explanation: `Under Section 61 the older debt is cleared first, and the remaining ${r(30000)} reduces the later debt to ${r(100000)}.`,
    unit: 'rupees',
    answer: 100000,
    tolerance: 0,
    display: r(100000),
    errors: [
      { value: 30000, mistake: 'Applied the payment to the later debt first.', why: 'Section 61 follows order of time, oldest first.', key: true },
      { value: 130000, mistake: 'Left the later debt untouched.', why: 'The payment is more than the older debt, so the surplus reaches the later one.' },
    ],
  },
  {
    id: 'hw:L05:07',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c1',
    kind: 'numeric',
    difficulty: 'complex',
    marks: 4,
    prompt: {
      text: `Bhavna Shah, Devendra Yadav and Vivek Pandey jointly promised to pay Damodar Steel Traders ${r(900000)}. Damodar Steel Traders compelled Bhavna Shah to pay the whole. Vivek Pandey is insolvent, and Vivek Pandey’s estate can pay only one-third of Vivek Pandey’s debts. How much can Bhavna Shah recover from Devendra Yadav?`,
    },
    conventions: [ICA, 'The three are joint promisors: none is a surety for the others, and the contract shows no contrary intention.', 'The estate pays that fraction of the equal share owed by the insolvent promisor.', WHOLE_RUPEES],
    hints: ['Find the equal share first.', 'What Vivek Pandey’s estate cannot pay of that share falls equally on the other two.'],
    working: [
      { title: 'Equal share', text: `${r(900000)} ÷ 3 = ${r(300000)}` },
      { title: 'From the estate', text: `One-third of ${r(300000)} = ${r(100000)}` },
      { title: 'Shared by the other two', text: `(${r(900000)} - ${r(100000)}) ÷ 2 = ${r(400000)}` },
    ],
    explanation: `Under Section 43 the loss from the default is borne equally by the remaining promisors, so Devendra Yadav bears ${r(300000)} + ${r(100000)} = ${r(400000)}.`,
    unit: 'rupees',
    answer: 400000,
    tolerance: 0,
    display: r(400000),
    errors: [
      { value: 300000, mistake: 'Stopped at the equal share and forgot the default.', why: 'The default falls on the remaining promisors in equal shares.', key: true },
      { value: 500000, mistake: 'Put the whole default on one co-promisor.', why: 'Bhavna Shah bears half of the default too.' },
      { value: 450000, mistake: 'Split the whole sum between two and ignored the estate.', why: 'The estate pays ₹ 1,00,000, which reduces the burden.' },
    ],
  },
  {
    id: 'hw:L05:08',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c2',
    kind: 'long',
    difficulty: 'complex',
    marks: 7,
    prompt: {
      text: 'On 2 March 2026, Satpura Timber Depot agreed to deliver seasoned teak to Saraswati Agencies by 31 May 2026, for a furniture order that Saraswati Agencies had to complete in June. The contract says that time is of the essence. The teak arrived on 20 June 2026, and Saraswati Agencies refused to take it.\n\n(a) Advise Satpura Timber Depot: was Saraswati Agencies entitled to refuse?\n(b) What would your answer be if Saraswati Agencies had accepted the teak on 20 June 2026 without a word, and had claimed compensation for the delay a month later?',
    },
    conventions: [ICA],
    hints: ['Section 55 decides both parts.', 'For part (b), look for a notice at the moment of acceptance.'],
    working: [{ title: 'Plan the answer', text: 'Provision (Section 55) → facts applied → conclusion for (a); then the changed facts of (b) and their conclusion.' }],
    explanation: 'Time was of the essence, so the failure made the contract voidable at the option of Saraswati Agencies, and it was entitled to refuse. On the changed facts: having accepted without notice, Saraswati Agencies cannot claim compensation for the delay.',
    steps: [
      { text: 'Provision: under Section 55, when a party fails to do a thing at or before the specified time and the parties intended time to be of the essence, the contract, or so much of it as has not been performed, becomes voidable at the option of the promisee. A promisee who accepts performance at another time cannot claim compensation for the delay unless notice of that intention is given at the time of acceptance.', marks: 2 },
      { text: 'Facts applied: the contract made time of the essence, and the teak came on 20 June 2026, after the date of 31 May 2026.', marks: 2 },
      { text: 'Conclusion: the contract became voidable at the option of Saraswati Agencies, which was entitled to refuse the teak.', marks: 1 },
      { text: 'Variation: Saraswati Agencies accepted the late teak and gave no notice at that time of an intention to claim compensation.', marks: 1 },
      { text: 'Variation conclusion: Saraswati Agencies cannot claim compensation for the delay; a claim made a month later is too late.', marks: 1 },
    ],
  },
  {
    id: 'hw:L05:09',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `Girish Menon owed Kaveri Fabrics ${r(750000)} and died leaving an estate worth ${r(500000)}, which passed to a legal representative. How much can Kaveri Fabrics recover from the representative?`,
    },
    conventions: [ICA],
    hints: ['The promise binds the representative, but how far?'],
    working: [{ title: 'Limit of liability', text: `The representative answers only up to the value inherited, ${r(500000)}.` }],
    explanation: 'Under Section 37 the promise binds the representative, whose liability is limited to the value of the property inherited.',
    options: [
      { id: 'a', text: `${r(750000)}, the whole debt` },
      { id: 'b', text: `${r(500000)}, the value of the estate` },
      { id: 'c', text: 'Nothing, because the debtor has died' },
      { id: 'd', text: `${r(250000)}, the shortfall` },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Made the representative liable beyond the estate.', why: 'The liability stops at the value of the property inherited.', key: true },
      { value: 'c', mistake: 'Thought death ends the debt.', why: 'A promise to pay money binds the representative.' },
      { value: 'd', mistake: 'Took the shortfall as the sum recoverable.', why: 'The estate is what can be reached; the shortfall is what is lost.' },
    ],
  },
  {
    id: 'hw:L05:10',
    templateId: 'hw',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nRamesh Iyer owes Yamuna Exports ${r(300000)}. Ramesh Iyer can get rid of the debt by assigning it to a friend, without the assent of Yamuna Exports.` },
    conventions: [ICA],
    hints: ['Is it the benefit or the burden of the contract that is being passed on?'],
    working: [{ title: 'Check the statement', text: 'The benefit of a contract can be assigned, but a debtor cannot pass the liability to another person on the debtor’s own.' }],
    explanation: 'False. A liability under a contract cannot be assigned without the creditor’s assent, because that would force a new debtor on the creditor.',
    answer: false,
    reason: 'A debtor cannot relieve itself of a liability by assigning it to someone else; only the benefit of a contract can be assigned.',
    errors: [{ value: true, mistake: 'Treated a liability as assignable.', why: 'Only the benefit of a contract can be assigned.', key: true }],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: carrying out a contract'),
  cardsLevel(T, 2, 'Cards: performance and discharge'),
  questionLevel(T, 3, 'recognition', 'Who, when and how it ends', 8, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3, 9),
  }),
  questionLevel(T, 4, 'practice', 'Payments and shares in figures', 6, 0.7, {
    kinds: ['numeric'],
    difficulty: ['easy', 'medium'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 5, 'guided', 'Performing and reciprocal promises', 6, 0.7, {
    kinds: ['mcq', 'tf', 'numeric'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2', 'c3'],
    handwrittenIds: hw(4, 10),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Appropriation, discharge and tender', 6, 0.7, {
    templateIds: [
      'L05.mcq-appropriation-rule',
      'L05.tf-appropriation',
      'L05.tf-impossibility',
      'L05.mcq-restitution',
      'L05.mcq-agreed-discharge',
      'L05.mcq-valid-tender',
      'L05.tf-tender',
    ],
    handwrittenIds: hw(2, 5),
  }),
  questionLevel(T, 7, 'complex', 'Harder cases', 4, 0.7, {
    kinds: ['numeric', 'set'],
    difficulty: ['complex'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 8, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 9, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 10, 'long', 'Exam-length cases', 2, 0.6, {
    templateIds: ['L05.long-reciprocal-case', 'L05.long-novation-case', 'L05.long-tender-case', 'L05.set-appropriation-case'],
    handwrittenIds: hw(8),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Promisor and promisee', definition: 'The promisor makes a promise; the promisee is the person to whom it is made.' },
  { term: 'Joint promisors', definition: 'Two or more persons who make the same promise together; any one can be compelled to perform the whole.' },
  { term: 'Contribution', definition: 'The right of a joint promisor who has performed more than an equal share to recover from the others.' },
  { term: 'Representative', definition: 'A person who stands in the place of someone who has died, such as an executor or administrator.' },
  { term: 'Time of the essence', definition: 'The parties’ intention that performance by the time fixed is vital, so that a failure makes the contract voidable.' },
  { term: 'Reciprocal promises', definition: 'Promises that form the consideration, or part of it, for each other.' },
  { term: 'Appropriation of payments', definition: 'Setting a payment against one of several debts owed by the same debtor to the same creditor.' },
  { term: 'Time-barred debt', definition: 'A debt whose recovery by suit is barred by the law of limitation; it can still take an appropriation.' },
  { term: 'Debts of equal standing', definition: 'Debts of which neither comes before the other in time; a payment not appropriated is shared proportionately.' },
  { term: 'Discharge of contract', definition: 'The ending of the obligations under a contract.' },
  { term: 'Supervening impossibility', definition: 'An impossibility arising after the contract is made, which makes the contract void under Section 56.' },
  { term: 'Novation', definition: 'A new contract in place of the old, with or without a new party, by the assent of all the parties.' },
  { term: 'Rescission', definition: 'Cancelling a contract, with nothing put in its place.' },
  { term: 'Alteration', definition: 'A change in a term of the contract, between the same parties, with the contract going on.' },
  { term: 'Remission', definition: 'A promisee giving up the promise in whole or in part, or accepting less than was promised.' },
  { term: 'Tender', definition: 'An offer of performance that meets the conditions of Section 38; also called attempted performance.' },
  { term: 'Merger', definition: 'The ending of a lesser right when it meets a greater right in the same person, as when a tenant buys the property.' },
  { term: 'Assignment', definition: 'Passing the benefit of a contract to another person; a liability cannot be passed on in this way.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    title: 'Performance of contract',
    summary:
      'Who must perform, what joint promisors owe and who may claim; the time and place of performance and failure to perform on time; the order and effect of reciprocal promises; appropriation of payments; the modes of discharge, with Section 56 and what must be restored afterwards; novation, rescission, alteration and remission; and valid tender.',
    order: 5,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
