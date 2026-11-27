/**
 * L07 Contingent and quasi contracts (Indian Contract Act, 1872, Sections 31 to 36 with Section 30,
 * and Sections 68 to 72 with Sections 168 and 169): teaching pack.
 */
import type { Card, Concept, LessonBlock, Question } from '../types';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';

const T = 'L07';
const ACT = 'Answer under the Indian Contract Act, 1872.';
const WHOLE = 'Amounts are in whole rupees.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Contingent contracts: meaning and essentials', oneLiner: 'A valid contract whose performance depends on an uncertain event collateral to it and not at the mere will of the promisor.', links: ['c2', 'c3'] },
  { id: 'c2', title: 'Rules for enforcing contingent contracts', oneLiner: 'Sections 32 to 36: wait for the event; void if it becomes impossible; a fixed time counts; an impossible event voids from the start.', links: ['c1'] },
  { id: 'c3', title: 'Contingent contract and wager', oneLiner: 'A contingent contract is valid and rests on a real interest; a wager is void because each side simply wins or loses.', links: ['c1'] },
  { id: 'c4', title: 'Quasi-contracts: nature and necessaries', oneLiner: 'Obligations imposed by law without agreement, to prevent unjust enrichment, starting with necessaries under Section 68.', links: ['c5', 'c6', 'c7'] },
  { id: 'c5', title: 'Payment by an interested person and non-gratuitous acts', oneLiner: 'Section 69 reimburses a person who pays what another is bound by law to pay; Section 70 pays for a lawful, non-gratuitous benefit enjoyed.', links: ['c4', 'c7'] },
  { id: 'c6', title: 'Finder of goods', oneLiner: 'A finder has a bailee’s responsibility and a better right than all but the true owner, may keep the goods until paid, sue only for a specific reward, and sell only on set conditions.', links: ['c4'] },
  { id: 'c7', title: 'Money paid by mistake or under coercion', oneLiner: 'Section 72: what is paid or delivered by mistake or under coercion must be repaid or returned.', links: ['c4', 'c5'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L07:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nIn the story, Tanvi can claim the ₹ 60,000 bonus as soon as the contract is signed, because the contract is valid.` },
    conventions: [ACT],
    hints: ['Valid is not the same as enforceable now.'],
    working: [{ title: 'Check the statement', text: 'The bonus depends on the award being won, so it must wait for that event.' }],
    explanation: 'False. The contract is valid, but under Section 32 it cannot be enforced until the award is won.',
    answer: false,
    reason: 'Under Section 32 a contract contingent on an uncertain event cannot be enforced unless and until the event has happened.',
    errors: [{ value: true, mistake: 'Treated a valid contract as enforceable at once.', why: 'Enforcement waits for the event.', key: true }],
  },
  {
    id: 'lesson:L07:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Tanvi spends ₹ 2,000 tracing the owner of a lost mobile phone, Pranav Kale, who offered no reward. Pranav demands the phone and refuses to pay. What can Tanvi do?' },
    conventions: [ACT],
    hints: ['Section 168 separates suing from retaining.'],
    working: [{ title: 'Apply the provision', text: 'No reward was offered, so there is no suit for voluntary expense, but the phone may be kept until paid.' }],
    explanation: 'Tanvi may keep the phone until paid, but cannot sue for the ₹ 2,000, because under Section 168 expense voluntarily incurred gives a right to retain and not a right to sue.',
    options: [
      { id: 'a', text: 'Keep the phone until paid, but not sue for the ₹ 2,000' },
      { id: 'b', text: 'Sue for the ₹ 2,000 and keep the phone' },
      { id: 'c', text: 'Sell the phone at once' },
      { id: 'd', text: 'Nothing: the phone must be returned at once' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Gave the finder a suit for voluntary expense.', why: 'A suit lies only for a specific reward.', key: true },
      { value: 'c', mistake: 'Ignored the conditions for sale.', why: 'Section 169 allows a sale only on stated conditions.' },
      { value: 'd', mistake: 'Missed the right to retain.', why: 'Section 168 lets the finder keep the goods until compensated.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Two kinds of “if”**',
      'Tanvi Bhosale designs furniture. Shantanu Ghate agrees to pay Tanvi a bonus of ₹ 60,000 if Tanvi’s chair wins the Pune Design Award. That is a **contingent contract** (Section 31): a real contract now, whose performance depends on an uncertain event that stands outside the bargain. The contract is valid today; only its enforcement waits.',
      '',
      'Later a courier leaves ten boxes of hinges at Tanvi’s workshop by mistake, and Tanvi uses them. Nobody agreed anything, yet the law makes Tanvi pay. That is a **quasi-contract**: no offer, no acceptance, just an obligation the law imposes so that no one is unjustly enriched at another’s expense.',
      '',
      'This topic follows both kinds of “if”: when a contingent contract can be enforced, how it differs from a bet, and the five situations in which the law makes a person pay or give back without any agreement.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'What makes a contract contingent?',
    steps: [
      { title: '1. A valid contract', md: 'A contract to do or not to do something (Section 31). It must meet all the usual requirements of a contract. An absolute contract binds the promisor in any event; a contingent one depends on a condition, which may be precedent or subsequent. Insurance, indemnity and guarantee are the common examples.' },
      { title: '2. An uncertain future event', md: 'The event may or may not happen. A date that must arrive is not enough, and nor is a permission granted as a matter of course.' },
      { title: '3. A collateral event', md: 'The event is neither a performance promised nor the consideration for a promise. Delivery of goods sold is the seller’s own promise, so that contract is conditional, not contingent. So is a payment for a repair, if the repair is done.' },
      { title: '4. Not the promisor’s mere will', md: '“I will pay if I feel like it” binds nobody, so it is no contingency. An event partly within the promisor’s will can still qualify, if it does not rest on that will alone.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'When can a contingent contract be enforced?',
      head: ['The contract depends on', 'Enforceable', 'Void', 'Section'],
      rows: [
        ['An event happening', 'Once it has happened', 'If it becomes impossible', 'Section 32'],
        ['An event not happening', 'When its happening becomes impossible, not before', 'If the event happens', 'Section 33'],
        ['How a living person will act, no time fixed', 'As under Section 32 or 33', 'Event deemed impossible once that person acts so that it could happen only under further contingencies', 'Section 34'],
        ['An event happening within a fixed time', 'If it happens in time', 'If the time expires, or the event becomes impossible earlier', 'Section 35'],
        ['An event not happening within a fixed time', 'When the time expires without it, or earlier if it becomes certain it will not happen', 'If the event happens within the time', 'Section 35'],
        ['An impossible event', 'Never', 'From the start, known or not', 'Section 36'],
      ],
    },
  },
  {
    type: 'why',
    md: 'Why does impossibility destroy a contract under Section 32 but trigger one under Section 33? Under Section 32 the promise waits for something to happen, so if it never can, there is nothing left to wait for. Under Section 33 the promise waits for something not to happen, so once it cannot happen, the condition is met.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'Contingent contract and wager',
      head: ['Point', 'Contingent contract', 'Wager'],
      rows: [
        ['Meaning', 'A contract that turns on a collateral event', 'A promise to give money or money’s worth on an uncertain event'],
        ['Reciprocal promises', 'Not needed', 'Each side promises to pay if the event goes against it'],
        ['Uncertain event', 'Collateral to a real bargain', 'The core of the agreement'],
        ['Nature', 'Need not be a wager', 'Always contingent in nature'],
        ['Interest', 'A real interest in the subject matter', 'None beyond the stake'],
        ['Winning and losing', 'Not the basis of the contract', 'One side must win and the other lose'],
        ['Effect', 'Valid; enforceable once the condition is met', 'Void (Section 30)'],
      ],
    },
  },
  {
    type: 'why',
    md: 'Why is a quasi-contract not a contract? The essentials of a valid contract are absent, and the obligation is imposed by law, not created by consent. It only resembles a contract in its result: a right to money, generally though not always a fixed sum, against particular persons and not the whole world.',
  },
  {
    type: 'table',
    table: {
      caption: 'The five quasi-contracts',
      head: ['Section', 'Situation', 'Result'],
      rows: [
        ['Section 68', 'Necessaries supplied to a person who cannot contract, or to that person’s dependants', 'Reasonable price from that person’s property only'],
        ['Section 69', 'Payment by a person interested in money another is bound by law to pay', 'Reimbursement by the other person'],
        ['Section 70', 'A lawful, non-gratuitous act or delivery whose benefit is enjoyed', 'Compensation, or restore the thing'],
        ['Section 71', 'Goods found and taken into custody', 'Finder has a bailee’s responsibility: take care, do not appropriate, restore to the owner; a better right than all but the true owner'],
        ['Section 72', 'Money paid or a thing delivered by mistake or under coercion', 'Repay or return it'],
      ],
    },
  },
  {
    type: 'example',
    title: 'Tanvi finds a bicycle',
    md: 'Tanvi finds a bicycle worth ₹ 18,000 and takes it in, so Tanvi has a bailee’s responsibility (Section 71). Storing it and tracing the owner costs ₹ 12,000. The owner refuses on demand to pay. Without a reward Tanvi cannot sue for the charges, but may keep the bicycle until paid (Section 168). Bicycles are commonly on sale and the charges amount to two-thirds of the value, so Tanvi may also sell it (Section 169).',
    table: {
      head: ['Value of the bicycle', 'Two-thirds of the value', 'Lawful charges'],
      rows: [['₹ 18,000', '₹ 12,000', '₹ 12,000']],
    },
  },
  {
    type: 'why',
    md: 'Why can a finder sue for an offered reward but not for expenses? An offered reward is the owner’s own promise, and returning the goods accepts it. Expenses are something the finder chose to take on, so the law gives only a right to hold the goods as a lever, not a right to sue.',
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L07.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Contingent contract (Section 31)', 'A contract to do or not to do something if some event, collateral to the contract, does or does not happen.', 'A fire insurance policy: the insurer pays only if the fire happens.', 'Calling it void until the event happens.'),
  card(2, 'c1', 'Essentials of a contingent contract', 'A valid contract; an uncertain future event; an event collateral to the contract, meaning neither a performance promised nor the consideration; and an event not at the mere will of the promisor. The condition may be precedent or subsequent.', 'A bonus payable if a design wins an award meets all four.', 'Treating delivery of goods sold as a collateral event, or an event partly within the promisor’s will as ruled out.'),
  card(3, 'c2', 'Event happening (Section 32)', 'A contract contingent on an uncertain event happening cannot be enforced until it has happened, and becomes void if the event becomes impossible.', 'A promise to pay if a named person’s appeal succeeds waits for the judgment.', 'Claiming the promise before the event.'),
  card(4, 'c2', 'Event not happening (Section 33)', 'A contract contingent on an event not happening can be enforced when its happening becomes impossible, and not before. It becomes void if the event happens.', 'A promise to pay if a cinema is not reopened can be enforced once the building is pulled down.', 'Calling the contract void because the event became impossible.'),
  card(5, 'c2', 'Future conduct of a living person (Section 34)', 'If the event is how a person will act at an unspecified time, it is deemed impossible when that person does something that makes it impossible to act so within any definite time, or otherwise than under further contingencies.', 'A promise depends on an owner selling an orchard to Ravi; the owner sells it to Sunil. The sale to Ravi is deemed impossible, though Sunil may resell. So too a promise that depends on a marriage, once one of the two marries someone else.', 'Keeping the contract alive on the chance of a resale.'),
  card(6, 'c2', 'Fixed time (Section 35)', 'Event to happen within a fixed time: void if the time expires without it or it becomes impossible earlier. Event not to happen within a fixed time: enforceable when the time expires without it, or earlier if it becomes certain it will not happen.', 'A promise to pay if a bridge opens by 31 March is void on 1 April if it is still closed, even if it opens in May.', 'Letting the event happen after the time fixed.'),
  card(7, 'c2', 'Impossible event (Section 36)', 'An agreement contingent on an impossible event is void from the start, whether or not the parties knew it was impossible.', 'A promise to pay if a person signs a deed, when that person had already died unknown to both parties; or a promise to pay if a triangle is drawn with four sides.', 'Thinking ignorance of the impossibility saves the agreement.'),
  card(8, 'c3', 'Wagering agreement (Section 30)', 'A promise to pay money or money’s worth on an uncertain event on which each side simply wins or loses, neither having control of the event or any other interest in it. It is void and no suit lies to recover what is won.', 'Two friends stake money on the result of a cricket final.', 'Calling every agreement on an uncertain event a wager.'),
  card(9, 'c3', 'Contingent contract and wager: the key differences', 'A contingent contract is valid, needs no reciprocal promises, rests on a real interest, has a collateral event and need not be a wager. A wager is void, has reciprocal promises and no interest beyond the stake, turns on winning and losing, has the event at its core, and is always contingent in nature.', 'Fire insurance of one’s own warehouse is a contingent contract; a bet on the rain is a wager.', 'Treating insurance as a bet.'),
  card(10, 'c4', 'Quasi-contract', 'An obligation imposed by law without any agreement, resembling that of a contract, to prevent unjust enrichment. Sections 68 to 72 list five kinds.', 'A person who uses goods left by mistake must pay for them or return them.', 'Mixing it up with an implied contract, which has an agreement shown by conduct.'),
  card(11, 'c4', 'Necessaries (Section 68)', 'A person who supplies necessaries to someone who cannot contract, or to anyone that person is legally bound to support, is reimbursed a reasonable price from the property of the person who cannot contract. The supplier must prove the goods suited the actual requirements at the time of sale and delivery.', 'Food and lodging for a minor student are paid for out of the money the minor has inherited; so is a loan taken to pay college fees.', 'Making the minor personally liable, or enforcing the agreed price.'),
  card(12, 'c5', 'Payment by an interested person (Section 69)', 'A person interested in the payment of money another is bound by law to pay, and who pays it for that reason, is entitled to be reimbursed by the other.', 'A tenant pays the owner’s property tax to stop a sale that would end the lease.', 'Stretching the section to money the other person only morally owes.'),
  card(13, 'c5', 'Non-gratuitous act (Section 70)', 'A person who lawfully does something for another or delivers something, not meaning it as a gift, is entitled to compensation or to the thing back if the other enjoys the benefit.', 'Paint delivered by mistake and used on the office must be paid for.', 'Requiring a request, or forgetting that all three conditions are needed.'),
  card(14, 'c6', 'Finder’s responsibility (Section 71)', 'A person who finds goods belonging to another and takes them into custody has the same responsibility as a bailee: the care of a person of ordinary prudence, no right to appropriate the goods, and return to the owner when found.', 'A finder who leaves a gold watch on an open windowsill answers for its theft.', 'Thinking a finder owes no duty or becomes the owner.'),
  card(15, 'c6', 'Finder’s rights (Section 168)', 'A finder cannot sue for trouble and expense voluntarily incurred, but may keep the goods until compensated; where the owner has offered a specific reward, the finder may sue for it and keep the goods until paid.', 'Expenses ₹ 3,000, no reward: keep the goods, no suit. Reward ₹ 3,000: keep the goods and sue.', 'Giving the finder a suit for expenses.'),
  card(16, 'c6', 'Finder’s sale (Section 169)', 'A thing commonly on sale may be sold if the owner cannot with reasonable diligence be found or refuses on demand to pay lawful charges, and the thing is in danger of perishing or of losing most of its value, or the charges amount to two-thirds of its value.', 'Value ₹ 18,000 and charges ₹ 12,000: the charges are two-thirds, so the finder may sell.', 'Letting the finder sell for any unpaid charge.'),
  card(17, 'c7', 'Mistake or coercion (Section 72)', 'A person to whom money has been paid, or anything delivered, by mistake or under coercion must repay or return it. “Mistake” covers a mistake of law as well as of fact, whatever Section 21 says about consent.', 'A bill paid twice by oversight: the second payment comes back.', 'Limiting the section to mistakes of fact or to money.'),
  card(18, 'c7', 'How much comes back under Section 72?', 'Only what was not due: the whole of a mistaken double payment, but only the illegal excess of an inflated charge.', 'Charge ₹ 50,000, lawful ₹ 32,000, paid to get goods released: ₹ 18,000 comes back.', 'Claiming the lawful part as well.'),
  card(19, 'c1', 'Absolute, conditional and contingent contracts', 'An absolute contract binds the promisor in any event. A conditional contract waits on something that is part of the bargain, such as delivery. A contingent contract waits on an uncertain collateral event.', 'Payment after delivery is conditional; payment if the warehouse burns is contingent.', 'Calling every contract with an “if” contingent.'),
  card(20, 'c4', 'Salient features of a quasi-contract', 'It arises from no agreement and is imposed by law; duty, not promise, is its basis; the right is to money, generally though not always a fixed sum; it lies against particular persons, not the whole world; and it can be sued on as a contract can.', 'A person paid by mistake owes that money to the payer alone.', 'Calling the right good against everyone.'),
  card(21, 'c4', 'Quasi-contract and contract', 'In a quasi-contract the essentials of a valid contract are absent and the obligation is imposed by law. In a contract the essentials are present and the obligation is created by consent.', 'A person who eats food delivered by mistake must pay, with no agreement at all.', 'Looking for offer and acceptance in a quasi-contract.'),
  card(22, 'c6', 'Finder’s right against others', 'A finder may keep found goods against everyone except the true owner.', 'A finder who leaves a found chain with a supervisor can take it back from the supervisor if no owner comes.', 'Thinking a person holding the goods may refuse because the finder is not the owner.'),
  card(23, 'c7', 'Coercion under Section 72', 'Coercion in Section 72 is not limited to Section 15. It also covers oppression, extortion and similar means of forcing a payment.', 'A charge extorted to release goods comes back, though no offence listed in Section 15 was committed.', 'Reading Section 15 into Section 72.'),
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
    prompt: { text: `${TF_ASK}\n\nVarsha Lele agrees to buy Ajit Rane’s car for ₹ 3,00,000 if Varsha’s bank sanctions a loan. This agreement is a contingent contract.` },
    conventions: [ACT],
    hints: ['Is the sanction uncertain, and is it apart from the promises exchanged?'],
    working: [{ title: 'Check the statement', text: 'The sale depends on the bank’s decision, an uncertain event collateral to the contract.' }],
    explanation: 'True. The sanction of the loan is an uncertain event collateral to the contract.',
    answer: true,
    reason: 'Under Section 31 a contract that depends on an uncertain collateral event, here the bank’s sanction, is a contingent contract.',
    errors: [{ value: false, mistake: 'Took the sale to be an ordinary contract.', why: 'Nothing is due unless the bank sanctions the loan.', key: true }],
  },
  {
    ...base(2, 'c3', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Bipin Sood takes out a fire policy on a factory owned by a stranger, Rohini Wagh, in which Bipin has no interest of any kind, hoping to collect if it burns. What is the agreement in law?' },
    conventions: [ACT],
    hints: ['Has Bipin any interest in the factory apart from the money?'],
    working: [{ title: 'Apply the provision', text: 'With no interest in the factory, Bipin simply stands to win or lose on the fire.' }],
    explanation: 'A wagering agreement, void under Section 30: without any interest in the factory, Bipin simply bets on the fire.',
    options: [
      { id: 'a', text: 'A contingent contract, enforceable if the fire happens' },
      { id: 'b', text: 'A wagering agreement, void under Section 30' },
      { id: 'c', text: 'An ordinary contract, enforceable at once' },
      { id: 'd', text: 'An agreement that is valid for Bipin and voidable for the insurer' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Looked only at the form of the policy.', why: 'A policy without any interest in the property is a bet.', key: true },
      { value: 'c', mistake: 'Ignored the uncertain event.', why: 'Nothing is payable unless the fire happens.' },
      { value: 'd', mistake: 'Treated the defect as making it voidable.', why: 'A wager is void for both sides.' },
    ],
  },
  {
    ...base(3, 'c2', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nSmita Karnik agreed to pay Yusuf Patel ₹ 40,000 if a new highway reached Satara by 31 December. On 31 December it had not, but it reached Satara in January. Yusuf can still enforce the promise.` },
    conventions: [ACT],
    hints: ['Is a time fixed for the event?'],
    working: [{ title: 'Check the statement', text: 'The time expired without the event, so the contract became void.' }],
    explanation: 'False. The contract became void when the time expired.',
    answer: false,
    reason: 'Under Section 35 a contract contingent on an event happening within a fixed time becomes void if the event has not happened when the time expires.',
    errors: [{ value: true, mistake: 'Allowed the event to happen late.', why: 'The fixed time is part of the contingency.', key: true }],
  },
  {
    ...base(4, 'c4', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Mahesh Rawal supplied food and medicines worth a reasonable ₹ 28,000 to Sunita Bedi, a person of unsound mind, under an agreement to pay ₹ 35,000. Sunita owns property worth ₹ 2,00,000. How much can Mahesh recover, and from what?' },
    conventions: [ACT, WHOLE],
    hints: ['Section 68 gives a reasonable price, from the property.'],
    working: [{ title: 'Apply the provision', text: 'Necessaries, a person who cannot contract, and ₹ 28,000 as the reasonable price.' }],
    explanation: '₹ 28,000 from Sunita’s property: Section 68 reimburses a reasonable price for necessaries, and the agreement itself gives no claim.',
    options: [
      { id: 'a', text: '₹ 35,000 from Sunita personally' },
      { id: 'b', text: '₹ 35,000 from Sunita’s property' },
      { id: 'c', text: '₹ 28,000 from Sunita’s property' },
      { id: 'd', text: 'Nil, because the agreement is void' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Enforced the agreement against the person.', why: 'The person is not liable; only the property is.' },
      { value: 'b', mistake: 'Took the agreed price.', why: 'Section 68 gives a reasonable price, not the agreed one.', key: true },
      { value: 'd', mistake: 'Ignored Section 68.', why: 'The void agreement does not defeat the claim for necessaries.' },
    ],
  },
  {
    ...base(5, 'c5', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nA tanker driver, Salim Sheikh, saw a fire at Reena Gokhale’s farm and put it out with the tanker’s water, expecting nothing in return. Salim can claim compensation from Reena under Section 70.` },
    conventions: [ACT],
    hints: ['What did Salim intend?'],
    working: [{ title: 'Check the statement', text: 'Section 70 requires that the person did not intend to act gratuitously.' }],
    explanation: 'False. Salim intended to act gratuitously, so Section 70 gives no claim.',
    answer: false,
    reason: 'Section 70 applies only where the person did not intend to act gratuitously, and Salim expected nothing in return.',
    errors: [{ value: true, mistake: 'Thought any benefit must be paid for.', why: 'An act meant to be free gives no claim.', key: true }],
  },
  {
    ...base(6, 'c7', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'A customs agent refused to release Lata Shenoy’s machine unless Lata paid ₹ 75,000, though only ₹ 48,000 was lawfully due. Lata paid in order to get the machine. How much can Lata recover?' },
    conventions: [ACT, WHOLE],
    hints: ['What part of the payment was not due?'],
    working: [{ title: 'Excess', text: '₹ 75,000 - ₹ 48,000 = ₹ 27,000' }],
    explanation: '₹ 27,000. Under Section 72 the excess paid under coercion must be repaid; the ₹ 48,000 was lawfully due.',
    options: [
      { id: 'a', text: '₹ 75,000' },
      { id: 'b', text: '₹ 48,000' },
      { id: 'c', text: 'Nil' },
      { id: 'd', text: '₹ 27,000' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Claimed the whole payment.', why: 'The lawful part was due.', key: true },
      { value: 'b', mistake: 'Took the lawful part as the claim.', why: 'That is the part that stays with the receiver.' },
      { value: 'c', mistake: 'Treated the payment as voluntary.', why: 'The machine was held back to force payment.' },
    ],
  },
  {
    ...base(7, 'c6', 'complex', 1),
    kind: 'mcq',
    prompt: { text: 'Omkar Dalvi found a generator worth ₹ 45,000, which is a thing commonly on sale and in no danger. The owner, Rashmi Goyal, was traced but refuses on demand to pay Omkar’s lawful charges. In which of these cases may Omkar sell it?' },
    conventions: [ACT, WHOLE],
    hints: ['Two-thirds of ₹ 45,000 is ₹ 30,000.'],
    working: [{ title: 'Two-thirds test', text: '₹ 45,000 × 2/3 = ₹ 30,000' }],
    explanation: 'When the charges are ₹ 30,000: under Section 169 the finder may sell when lawful charges amount to two-thirds of the value.',
    options: [
      { id: 'a', text: 'When the charges are ₹ 15,000' },
      { id: 'b', text: 'When the charges are ₹ 22,500' },
      { id: 'c', text: 'When the charges are ₹ 30,000' },
      { id: 'd', text: 'When the charges are ₹ 5,000' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Used one-third of the value.', why: 'The test is two-thirds.' },
      { value: 'b', mistake: 'Used half of the value.', why: 'The test is two-thirds, not half.', key: true },
      { value: 'd', mistake: 'Thought any unpaid charge allows a sale.', why: 'The charges must amount to two-thirds of the value.' },
    ],
  },
  {
    ...base(8, 'c2', 'complex', 4),
    kind: 'long',
    prompt: { text: 'Prakash Jadhav agreed to pay Heena Soni ₹ 1,50,000 if the Kolhapur trade fair, held each January, was not held again. No time was fixed. In December the State government permanently closed the fairground and the organisers wound up the fair for good. Heena claims the money at once, but Prakash says that Heena must wait.\n\nCan Heena enforce the promise now?' },
    conventions: [ACT],
    hints: ['Does the promise depend on the event happening or not happening?'],
    working: [{ title: 'Plan the answer', text: 'State the provision, apply it, conclude.' }],
    explanation: 'Heena can enforce the promise now, because the happening of the fair has become impossible.',
    steps: [
      { text: 'Provision: Under Section 33, a contingent contract to do something if an uncertain future event does not happen can be enforced when the happening of that event becomes impossible, and not before.', marks: 2 },
      { text: 'Facts applied: The promise depended on the fair not being held. The closure of the ground and the end of the fair make it impossible for the fair to be held.', marks: 1 },
      { text: 'Conclusion: Heena can enforce the promise now, without waiting any longer.', marks: 1 },
    ],
  },
  {
    ...base(9, 'c5', 'complex', 6),
    kind: 'long',
    prompt: { text: 'Ganesh Pawar holds a godown on lease from Vaishali Thorat. Vaishali did not pay property tax of ₹ 90,000, and the municipality advertised the godown for sale, which would have ended the lease. Ganesh paid the ₹ 90,000 to stop the sale. Vaishali had never promised to repay and now refuses.\n\nCan Ganesh recover the money? What would be your answer if Ganesh had no lease or other interest in the godown and paid only out of friendship?' },
    conventions: [ACT],
    hints: ['Section 69 turns on interest in the payment.'],
    working: [{ title: 'Plan the answer', text: 'State the provision, apply it, conclude; then repeat for the changed facts.' }],
    explanation: 'Ganesh can recover the ₹ 90,000. On the changed facts: Ganesh could not recover it, because a friend with no interest pays as a volunteer.',
    steps: [
      { text: 'Provision: Under Section 69, a person who is interested in the payment of money which another is bound by law to pay, and who therefore pays it, is entitled to be reimbursed by the other.', marks: 2 },
      { text: 'Facts applied: Vaishali was bound by law to pay the tax, and Ganesh, whose lease was at risk, had an interest in its payment and paid for that reason.', marks: 1 },
      { text: 'Conclusion: Ganesh can recover the ₹ 90,000 from Vaishali, though no promise was made.', marks: 1 },
      { text: 'Variation: With no lease or other interest, Ganesh is not a person interested in the payment, and paying out of friendship is meant as a free act.', marks: 1 },
      { text: 'Variation conclusion: Ganesh could not recover the ₹ 90,000 from Vaishali.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: contingent and quasi contracts'),
  cardsLevel(T, 2, 'Cards: if the event happens'),
  questionLevel(T, 3, 'recognition', 'Contingent, wager or quasi-contract?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'Contingent contracts', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2', 'c3'],
    handwrittenIds: hw(3),
  }),
  questionLevel(T, 5, 'guided', 'Enforceable when?', 6, 0.7, {
    templateIds: ['L07.tf-enforcement', 'L07.mcq-enforce-when', 'L07.mcq-is-contingent'],
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Necessaries, interested payers and benefits', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c4', 'c5'],
    handwrittenIds: hw(4, 5),
  }),
  questionLevel(T, 7, 'medium', 'Finders, mistake and coercion', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c6', 'c7'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['mcq', 'set'],
    difficulty: ['complex'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'set'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'set'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length cases', 3, 0.6, {
    templateIds: ['L07.long-enforcement-case', 'L07.long-finder-case', 'L07.long-distinguish'],
    handwrittenIds: hw(8, 9),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Contingent contract', definition: 'A contract to do or not to do something if some event, collateral to the contract, does or does not happen (Section 31).' },
  { term: 'Collateral event', definition: 'An event that stands apart from the promises the parties exchange.' },
  { term: 'Further contingencies', definition: 'Later chances that would have to come about before the event could happen; Section 34 ignores them in deciding whether an event is impossible.' },
  { term: 'Wager', definition: 'A promise to pay on an uncertain event on which each side simply wins or loses; void under Section 30.' },
  { term: 'Quasi-contract', definition: 'An obligation imposed by law without any agreement, resembling that of a contract (Sections 68 to 72).' },
  { term: 'Unjust enrichment', definition: 'Keeping a benefit at another’s expense when it would be unfair to keep it for nothing; the idea behind quasi-contracts.' },
  { term: 'Absolute contract', definition: 'A contract in which the promisor undertakes to perform in any event, without any condition.' },
  { term: 'Conditional contract', definition: 'A contract in which one party’s duty waits on something that is part of the bargain itself, such as delivery; it is not contingent.' },
  { term: 'Necessaries', definition: 'Goods and services suited to the condition in life of the person supplied and to that person’s actual requirements at the time.' },
  { term: 'Interested person', definition: 'For Section 69, a person who stands to lose if money another is bound by law to pay is left unpaid.' },
  { term: 'Gratuitous act', definition: 'An act done without any intention of being paid; it gives no claim under Section 70.' },
  { term: 'Finder of goods', definition: 'A person who finds goods belonging to another and takes them into custody; responsible as a bailee is (Section 71).' },
  { term: 'Bailee', definition: 'A person who holds another’s goods for a purpose and must take reasonable care of them and return them.' },
  { term: 'Coercion', definition: 'For Section 72, forcing a payment by oppression, extortion or similar means, for example by unlawfully holding back a person’s goods; wider than Section 15.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    title: 'Contingent and quasi contracts',
    summary:
      'What makes a contract contingent; when a contingent contract can be enforced and when it becomes void; how it differs from a wager; and the five quasi-contracts: necessaries, payment by an interested person, non-gratuitous acts, the finder of goods, and money paid by mistake or under coercion.',
    order: 7,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
