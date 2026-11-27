/**
 * L09 Bailment and pledge (Indian Contract Act, 1872, Sections 148 to 181, with Section 71): teaching pack.
 */
import type { Card, Concept, LessonBlock, Question } from '../types';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';

const T = 'L09';
const ACT = 'Answer under the Indian Contract Act, 1872.';
const WHOLE = 'Amounts are in whole rupees.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Bailment: meaning and essentials', oneLiner: 'Delivery of goods for a purpose, on a contract that they will be returned or disposed of as directed; possession passes, ownership does not.', links: ['c2', 'c3', 'c7'] },
  { id: 'c2', title: 'Duties and rights of the bailor', oneLiner: 'Disclose known faults, answer for every fault in goods let for hire, answer for a want of title, and take any increase from the goods.', links: ['c1', 'c3'] },
  { id: 'c3', title: 'Duties and rights of the bailee', oneLiner: 'Take the care of a person of ordinary prudence, keep to the agreed use, keep the goods separate, and return them on time.', links: ['c1', 'c2', 'c4'] },
  { id: 'c4', title: 'Gratuitous bailment', oneLiner: 'Necessary expenses are repaid, the lender may recall the goods at any time subject to Section 159, and the death of either party ends it.', links: ['c2', 'c3'] },
  { id: 'c5', title: 'Finder of goods', oneLiner: 'A finder is treated as a bailee, may keep the goods until paid but cannot sue for expenses, and may sell only on the conditions of Section 169.', links: ['c3', 'c6'] },
  { id: 'c6', title: 'Lien: particular and general', oneLiner: 'A particular lien secures the charge for work on those goods; a general lien secures a whole balance and belongs only to five named classes.', links: ['c3', 'c5', 'c9'] },
  { id: 'c7', title: 'Pledge: meaning and essentials', oneLiner: 'A bailment of goods as security for a debt or promise, which needs delivery and leaves ownership with the pawnor.', links: ['c1', 'c8', 'c9'] },
  { id: 'c8', title: 'Pledge by non-owners', oneLiner: 'A mercantile agent, a holder under a voidable contract and a holder of a limited interest can pledge within Sections 178, 178A and 179.', links: ['c7', 'c9'] },
  { id: 'c9', title: 'Rights of the pawnee and pawnor', oneLiner: 'The pawnee retains for debt, interest and necessary expenses, and on default may sue or sell on reasonable notice; the pawnor may redeem until actual sale.', links: ['c6', 'c7', 'c8'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L09:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nIn the story, Basil Thomas may keep Rekha Nambiar’s sewing machine until Rekha also pays for last year’s repair to a different machine, there being no agreement to that effect.` },
    conventions: [ACT],
    hints: ['Is a repairer one of the persons named in Section 171?'],
    working: [{ title: 'Check the statement', text: 'Basil has a particular lien for this repair only.' }],
    explanation: 'False. Section 170 lets Basil keep the machine only for the charge on that machine; a repairer has no general lien without an express contract.',
    answer: false,
    reason: 'Basil has a particular lien under Section 170 for the work on this machine, and Section 171 gives a repairer no general lien without an express contract.',
    errors: [{ value: true, mistake: 'Treated a particular lien as a general one.', why: 'A general balance needs a general lien, and a repairer is not named in Section 171.', key: true }],
  },
  {
    id: 'lesson:L09:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c9',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Rekha pledged gold bangles to Konkan Urban Bank for a loan of ₹ 2,00,000. Rekha defaulted, with interest of ₹ 12,000 and necessary expenses of ₹ 3,000 also due. After reasonable notice the bank sold the bangles for ₹ 1,90,000. How much does Rekha still owe the bank?' },
    conventions: [ACT, WHOLE, 'Ignore the costs of the sale.'],
    hints: ['Add up everything due to the bank first.'],
    working: [{ title: 'Amount due', text: '₹ 2,00,000 + ₹ 12,000 + ₹ 3,000 = ₹ 2,15,000; less sale proceeds ₹ 1,90,000 = ₹ 25,000' }],
    explanation: 'Under Section 176 the pawnor remains liable for the balance: ₹ 2,15,000 due less ₹ 1,90,000 received is ₹ 25,000.',
    options: [
      { id: 'a', text: '₹ 25,000' },
      { id: 'b', text: '₹ 10,000' },
      { id: 'c', text: 'Nil' },
      { id: 'd', text: '₹ 22,000' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Left out the interest and the expenses.', why: 'The pawnee holds the goods for the debt, interest and necessary expenses (Section 173).' },
      { value: 'c', mistake: 'Thought the sale ends the debt.', why: 'Section 176 keeps the pawnor liable for the balance.', key: true },
      { value: 'd', mistake: 'Left out the necessary expenses.', why: 'Necessary expenses are also due under Section 173.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A busy month for Rekha’s embroidery unit**',
      'Rekha Nambiar runs a small embroidery unit. On Monday Rekha leaves a sewing machine with Basil Thomas for repair, on the understanding that it will be collected when fixed. On Tuesday Rekha stores rolls of silk at Deccan Warehousing for a monthly charge. Each time, goods are delivered for a purpose, on a contract that they will come back or be dealt with as Rekha directs. That is a **bailment** (Section 148): Rekha is the **bailor**, and Basil and the warehouse are **bailees**. Possession passes; ownership does not.',
      '',
      'The contract may be express or implied, and no consideration is needed. Delivery need not be hand to hand: actual delivery is a physical handing over, and constructive delivery is anything else that puts the goods in the bailee’s possession (Section 149), such as handing over the keys of a store. A person who already holds the goods and agrees to hold them as bailee becomes one without any fresh delivery (Explanation to Section 148), and goods seized by customs authorities are held as a bailment because possession has passed to them.',
      '',
      'There is no bailment of land or a shop room, because only movable goods can be bailed; none when Rekha banks cash, because money is not bailed and the bank owes an equal sum and not the same notes; none when Rekha’s employee uses a machine at work, because that is custody and not possession; and none for ornaments in a bank locker, or a car parked and locked in a parking lot, while the key stays with the owner, because possession has not passed.',
      '',
      'By benefit, a bailment is for the bailor alone (a neighbour keeps valuables free), for the bailee alone (a friend borrows a bicycle free) or for both (a paid repair). By reward, it is **gratuitous** or **non-gratuitous**.',
      '',
      'A bailment ends when the agreed period expires or the purpose is fulfilled. The bailor may end it by notice if the bailee acts inconsistently with its conditions, because the contract is then voidable at the bailor’s option (Section 153). A gratuitous bailment may be ended by the lender at any time, subject to Section 159, and ends on the death of either party (Section 162). Any bailment ends if the goods are destroyed, or so changed that they cannot be used for the purpose.',
      '',
      'Later that month Rekha needs money, and hands gold bangles to Konkan Urban Bank as security for a loan. That too is a bailment, of one special kind: a **pledge** (Section 172). Rekha is the **pawnor** and the bank the **pawnee**. The rest of this topic follows what each person owes the other, who bears a loss, and what happens when someone does not pay.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'What bailor and bailee owe each other',
      head: ['Point', 'Bailor', 'Bailee'],
      rows: [
        ['Main duty', 'Disclose known faults; answer for all faults in goods let for hire (Section 150)', 'Take the care of a person of ordinary prudence (Section 151)'],
        ['Expenses', 'Repay necessary expenses of a bailee working without reward (Section 158); bear extraordinary expenses in a bailment for reward', 'Bear the usual and ordinary expenses of a bailment for reward; bear the expense of separating goods mixed without consent (Section 156)'],
        ['Title', 'Answer for loss from having no right to bail (Section 164)', 'Must not set up a title adverse to the bailor; protected on a good-faith return to the bailor (Section 166). A rival claim to the goods goes to the court (Section 167)'],
        ['Use and return', 'Takes any increase from the goods (Section 163); must receive the goods back at the proper time, or pay the expenses of keeping them', 'Keep to the agreed use (Section 154); return on time without demand (Sections 160 and 161); may return to any one joint owner (Section 165)'],
        ['Against a wrong-doer', 'May sue (Section 180)', 'May sue (Section 180); any compensation is shared by their interests (Section 181)'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Who bears the loss of goods bailed?',
    steps: [
      { title: '1. Is there a special contract?', md: 'A bailee who agreed to answer for any loss does so, however careful (Section 152).' },
      { title: '2. Did the bailee use the goods without authority?', md: 'Then the bailee answers for damage from or during that use, even without negligence (Section 154).' },
      { title: '3. Was the return late through the bailee’s default?', md: 'From that time the goods are at the bailee’s risk, whatever the care taken (Section 161).' },
      { title: '4. Did the bailee take due care?', md: 'A bailee who took the care of a person of ordinary prudence is not responsible (Sections 151 and 152), so the loss stays on the bailor. A bailee who did not take it answers for the loss.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'Particular lien and general lien',
      head: ['Point', 'Particular lien (Section 170)', 'General lien (Section 171)'],
      rows: [
        ['Who has it', 'Any bailee who has spent labour or skill on the goods', 'Bankers, factors, wharfingers, attorneys of a High Court and policy-brokers'],
        ['What it secures', 'The charge for work on those goods', 'A general balance of account'],
        ['Other persons', 'Not applicable', 'Only by an express contract'],
        ['Excluded by contract?', 'Yes', 'Yes'],
      ],
    },
  },
  {
    type: 'example',
    title: 'Rekha finds a generator',
    md: 'Rekha finds a portable generator by the road and takes it in. Rekha now has the responsibility of a bailee (Section 71). Tracing the owner and keeping the generator costs ₹ 18,000, and it is worth ₹ 24,000. Rekha cannot sue the owner for that money, but may keep the generator until paid (Section 168). If the owner cannot be found, Rekha may sell, because a generator is commonly on sale and the charges exceed two-thirds of its value, which is ₹ 16,000 (Section 169).',
    table: {
      head: ['Value of the generator', 'Two-thirds of the value', 'Rekha’s lawful charges'],
      rows: [['₹ 24,000', '₹ 16,000', '₹ 18,000']],
    },
  },
  {
    type: 'why',
    md: 'Why can a free lender take goods back at any time, while a hirer’s bailor cannot? A free lender gets nothing from the arrangement, so Section 159 lets the lender recall the goods. But a borrower who has acted on the loan should not be left worse off for it, so a lender who forces an early return must make up any loss that exceeds the benefit the borrower has had.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Is the pledge good, and what can the pawnee do?',
    steps: [
      { title: '1. Was the pledge made by the owner?', md: 'If not, it stands only within an exception: a mercantile agent in the ordinary course of business with a pawnee in good faith and without notice (Section 178), a holder under a voidable contract not yet rescinded with a pawnee in good faith and without notice (Section 178A), or a holder of a limited interest, to that extent (Section 179). A co-owner in sole possession with the others’ consent can also pledge, and so can a seller left in possession after a sale, or a buyer who has possession with the seller’s consent before the sale, if the pawnee acts in good faith without knowledge of the defect in title.' },
      { title: '2. Were the goods delivered?', md: 'A pledge is a bailment of goods that exist, so a promise without delivery is no pledge. The delivery may be constructive, such as handing over the keys of a godown (Section 149).' },
      { title: '3. What does the pledge secure?', md: 'The debt, interest and necessary expenses (Section 173). Not other debts, unless agreed, though a contract is presumed for later advances (Section 174). A banker is different: the general lien of Section 171 lets a bank hold the goods for an earlier unsecured loan too. Extraordinary expenses are recoverable but give no right to retain (Section 175).' },
      { title: '4. What if the pawnor defaults?', md: 'The pawnee may sue and keep the goods as collateral security, or sell on reasonable notice. A shortfall stays payable by the pawnor and a surplus goes back to the pawnor (Section 176). The pawnor may redeem until the actual sale (Section 177).' },
      { title: '5. What do they owe each other meanwhile?', md: 'The pawnee has a bailee’s duties: take care of the goods, make no unauthorised use, keep them unmixed, and return them with any accretion once paid. The pawnor must pay the debt or perform the promise, repay extraordinary expenses, disclose faults, make good any loss from a defect in title, and pay any deficit after a sale.' },
    ],
  },
  {
    type: 'why',
    md: 'Why does the law protect a pawnee who took goods from someone who was not the owner? Trade runs on trust in those who appear to hold goods rightly. An owner who hands goods to a mercantile agent, or who lets a contract stand unrescinded, has made it possible for an honest lender to be misled, so the loss falls on that owner. A thief’s victim has done no such thing, so a pledge by a thief gives no title, however honest the lender.',
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L09.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Bailment (Section 148)', 'The delivery of goods by one person to another for some purpose, on a contract that they will be returned or otherwise disposed of as directed when the purpose is over.', 'A watch left for repair; a suit length given to a tailor; goods stored in a warehouse.', 'Thinking a bailment transfers ownership.'),
  card(2, 'c1', 'Delivery to the bailee (Section 149)', 'Anything that puts the goods in the possession of the intended bailee, or of a person authorised to hold them for the bailee, is delivery.', 'Handing over the only keys of a locked store.', 'Thinking the goods must physically pass from hand to hand.'),
  card(3, 'c1', 'What is not a bailment', 'Land and buildings (not goods); a bank deposit (an equal sum is owed, not the same notes); an employee’s custody of the employer’s goods (no possession); ornaments in a bank locker, or a parked car, while the owner keeps the key (no possession); a sale (nothing comes back).', 'A driver who drives the employer’s car daily is not a bailee of it.', 'Calling every handing over of property a bailment.'),
  card(4, 'c2', 'Bailor’s duty about faults (Section 150)', 'Every bailor must disclose known faults that materially interfere with use or expose the bailee to extraordinary risks. A bailor for hire answers for faults whether or not aware of them.', 'A free lender of a ladder with a hidden crack, unknown to the lender, is not liable; a hire firm is.', 'Applying the rule for hire to a free loan, or the other way round.'),
  card(5, 'c2', 'Increase and title (Sections 163 and 164)', 'Any increase or profit from the goods belongs to the bailor unless otherwise agreed. A bailor answers for loss caused by having no right to bail the goods.', 'A calf born to a bailed cow belongs to the bailor.', 'Letting the bailee keep what the goods produce.'),
  card(6, 'c3', 'Care required of a bailee (Sections 151 and 152)', 'The care a person of ordinary prudence would take of that person’s own goods of the same bulk, quality and value. With that care, and no special contract, the bailee is not responsible for loss.', 'Goods in a sound, guarded godown destroyed by lightning: the bailor bears the loss.', 'Treating the bailee as an insurer, or testing care by the bailee’s own habits.'),
  card(7, 'c3', 'Unauthorised use and late return (Sections 154, 160 and 161)', 'A bailee answers for damage from or during an unauthorised use, even without negligence. Goods must be returned on time without demand; after a default they are at the bailee’s risk.', 'A car lent for a trip to the next town is driven to a hill station and damaged there without fault: the bailee pays.', 'Looking for negligence in these two cases.'),
  card(8, 'c3', 'Mixture of goods (Sections 155 to 157)', 'With consent, each party has a proportionate interest. Without consent and separable, the bailee bears the expense of separation. Without consent and inseparable, the bailee compensates the bailor.', 'Wheat tipped into the bailee’s bin and no longer separable: the bailee pays for it.', 'Thinking the mixture belongs to the bailee.'),
  card(9, 'c3', 'Bailee’s protection and remedies (Sections 166 and 180)', 'A bailee who in good faith returns goods to a bailor without title is not responsible to the true owner. A bailee may sue a wrong-doer as an owner could.', 'A cycle stolen from the bailee’s yard: the bailee may sue the thief.', 'Thinking only the owner can sue.'),
  card(10, 'c4', 'Expenses in a bailment (Section 158)', 'Where the bailee is to receive no remuneration, the bailor must repay the necessary expenses incurred for the purpose of the bailment. In a bailment for reward the bailor bears extraordinary expenses and the bailee the usual and ordinary ones.', 'A friend keeping a cow free recovers the cost of its feed, but not a charge for the trouble.', 'Thinking a free bailee bears the expenses.'),
  card(11, 'c4', 'Recalling goods lent free (Section 159)', 'The lender may ask for the goods at any time, even if lent for a fixed time. If the borrower acted on the loan, the lender must pay the amount by which the loss exceeds the benefit derived.', 'Loss ₹ 90,000 and benefit ₹ 70,000: the lender pays ₹ 20,000.', 'Paying the whole loss, or saying a free loan cannot be recalled.'),
  card(12, 'c4', 'Death in a gratuitous bailment (Section 162)', 'A gratuitous bailment ends on the death of either the bailor or the bailee.', 'A friend keeping goods free dies: the heirs must return them.', 'Thinking the arrangement passes to the heirs.'),
  card(13, 'c5', 'Finder’s responsibility and retention (Sections 71 and 168)', 'A finder who takes goods has a bailee’s responsibility, cannot sue for expenses voluntarily incurred, but may keep the goods until compensated. A specific reward may be sued for.', 'A finder spends ₹ 2,000 tracing the owner: no suit, but the goods may be held until paid.', 'Thinking a finder can sue for expenses.'),
  card(14, 'c5', 'Finder’s sale (Section 169)', 'For a thing commonly on sale, if the owner cannot be found or refuses on demand to pay: the finder may sell if it is in danger of perishing or of losing the greater part of its value, or the lawful charges amount to two-thirds of its value.', 'Value ₹ 24,000, charges ₹ 18,000, owner untraceable: sale allowed.', 'Selling on one condition alone, or using one-half.'),
  card(15, 'c6', 'Particular lien (Section 170)', 'A bailee who has spent labour or skill on the goods may, unless otherwise agreed, retain those goods until paid for that service.', 'A tailor holds a suit for its stitching charge, but not for an old bill.', 'Stretching it to other debts, or giving it to a bailee who spent no labour or skill.'),
  card(16, 'c6', 'General lien (Section 171)', 'Bankers, factors, wharfingers, attorneys of a High Court and policy-brokers may, unless otherwise agreed, retain goods bailed to them for a general balance of account. Others need an express contract.', 'A factor holds new bales for commission on old sales.', 'Giving every bailee a general lien.'),
  card(17, 'c6', 'Limits of a lien', 'A lien is a right to retain, not to sell, and depends on possession: it is lost when the bailee voluntarily gives up the goods.', 'A garage that lets the owner drive the vehicle away has no lien left.', 'Treating a lien as a right of sale.'),
  card(18, 'c7', 'Pledge (Section 172)', 'The bailment of goods as security for the payment of a debt or the performance of a promise. The bailor is the pawnor and the bailee the pawnee.', 'Gold bangles handed to a bank for a loan.', 'Thinking a signed paper without delivery is a pledge.'),
  card(19, 'c7', 'Bailment and pledge compared', 'Every pledge is a bailment, not the reverse. A pledge is only for security, rests on a debt or promise, and lets the pawnee sell on default after notice; a bailee with a lien may only retain.', 'A watch left for repair is bailed; a watch left for a loan is pledged.', 'Using the two words as if they meant the same.'),
  card(20, 'c8', 'Mercantile agent (Section 178)', 'A mercantile agent in possession of goods or documents of title with the owner’s consent, pledging in the ordinary course of business, binds the owner if the pawnee acts in good faith without notice.', 'An agent holding silk for sale pledges it to an unsuspecting bank: valid.', 'Forgetting the good-faith and no-notice condition.'),
  card(21, 'c8', 'Voidable contract and limited interest (Sections 178A and 179)', 'A pledge by a holder under a voidable contract not rescinded at the time is good for a pawnee in good faith without notice. A holder of a limited interest can pledge to that extent.', 'A pawnee of bangles for ₹ 1,00,000 re-pledges them for ₹ 1,60,000: valid only up to ₹ 1,00,000.', 'Ignoring when the contract was rescinded; treating a thief like a voidable holder.'),
  card(22, 'c9', 'What a pledge secures (Sections 173 to 175)', 'The pawnee retains for the debt, interest and necessary expenses, not for other debts unless agreed, though that is presumed for later advances. Extraordinary expenses are recoverable but give no right to retain.', 'A moneylender’s loan made before the pledge is not secured; one made after is presumed to be. A banker may hold the goods for an earlier loan under Section 171.', 'Treating a pawnee as having a general lien.'),
  card(23, 'c9', 'Default by the pawnor (Sections 176 and 177)', 'The pawnee may sue and retain the goods, or sell on reasonable notice. A shortfall stays payable; a surplus goes to the pawnor. The pawnor may redeem until the actual sale, paying the expenses of the default.', 'Due ₹ 2,15,000, sold for ₹ 1,90,000: the pawnor still owes ₹ 25,000.', 'Thinking the sale ends the debt, or that the pawnee keeps a surplus.'),
  card(24, 'c1', 'Kinds of bailment', 'By benefit: for the bailor alone, for the bailee alone, or for both. By reward: gratuitous, or non-gratuitous for reward. A contract of bailment may be express or implied, and needs no consideration.', 'A parcel minded free by a neighbour; a ladder borrowed free; a radio left for paid repair.', 'Thinking a bailment always needs payment.'),
  card(25, 'c2', 'How a bailment ends', 'On expiry of the period; on fulfilment of the purpose; by the bailor’s notice after an act inconsistent with its conditions (Section 153), or at any time if gratuitous (Section 159); by death in a gratuitous bailment (Section 162); by destruction of the goods.', 'A camera lent for the borrower’s own use is passed on to a stranger: the lender may end the bailment.', 'Saying an inconsistent act makes the bailment void; it is voidable at the bailor’s option.'),
  card(26, 'c8', 'Co-owner, seller or buyer in possession', 'A co-owner in sole possession with the others’ consent can pledge. So can a seller left in possession after a sale, or a buyer who has possession with the seller’s consent before the sale, if the pawnee acts in good faith without knowledge of the defect.', 'A buyer of a sewing machine leaves it at the shop, and the shopkeeper pledges it to an unsuspecting lender: valid.', 'Stopping at Sections 178, 178A and 179.'),
  card(27, 'c9', 'Duties of pawnee and pawnor', 'The pawnee has a bailee’s duties: care, no unauthorised use, no mixture, return with any accretion when paid. The pawnor must pay, repay extraordinary expenses, disclose faults, answer for a bad title and pay any deficit.', 'A pawnee who wears the pledged necklace to a wedding breaks the duty on use.', 'Thinking a lender owes no duties for the goods.'),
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
    prompt: { text: `${TF_ASK}\n\nAlka Sinha handed a car to Yash Dubey to repair. Since Alka is still the owner of the car, there is no bailment.` },
    conventions: [ACT],
    hints: ['What passes in a bailment: ownership or possession?'],
    working: [{ title: 'Check the statement', text: 'Possession passed to Yash for a purpose, and the car is to be returned.' }],
    explanation: 'False. Ownership staying with Alka is what a bailment expects; only possession passes.',
    answer: false,
    reason: 'Section 148 needs delivery of goods for a purpose on a contract for their return, and only possession, not ownership, passes to the bailee.',
    errors: [{ value: true, mistake: 'Thought ownership must pass.', why: 'A bailee holds the goods for a purpose and returns them.', key: true }],
  },
  {
    ...base(2, 'c2', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Kaveri Hire Service let out a delivery van to Tanvi Shah for a week’s hire. The brakes had a hidden defect that neither of them knew about. The van crashed, and Tanvi spent money on treatment for injuries. Is Kaveri Hire Service liable to Tanvi?' },
    conventions: [ACT],
    hints: ['Was the van bailed for hire?'],
    working: [{ title: 'Apply the provision', text: 'Section 150: a bailor for hire answers for faults whether or not aware of them.' }],
    explanation: 'Liable: under Section 150, goods bailed for hire make the bailor responsible for damage from faults, known or not.',
    options: [
      { id: 'a', text: 'Liable: a bailor for hire answers for faults whether or not it knew of them' },
      { id: 'b', text: 'Not liable: the hire firm did not know of the defect' },
      { id: 'c', text: 'Not liable: a hidden defect is a pure accident' },
      { id: 'd', text: 'Not liable: the hirer took the van as it stood' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Applied the rule for free loans to goods let for hire.', why: 'Knowledge matters only where goods are not bailed for hire.', key: true },
      { value: 'c', mistake: 'Treated a hidden fault as nobody’s responsibility.', why: 'The Act places this risk on the bailor for hire.' },
      { value: 'd', mistake: 'Assumed the hirer accepts the risk.', why: 'No such term is stated, and Section 150 applies.' },
    ],
  },
  {
    ...base(3, 'c3', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nFaisal Mirza kept Roshni Sen’s furniture in an open shed, as Faisal does with Faisal’s own furniture, and rain spoiled it. A prudent person would have covered it. Faisal is not liable, because Faisal treated Roshni’s furniture exactly like Faisal’s own.` },
    conventions: [ACT],
    hints: ['Is the test the bailee’s own habits?'],
    working: [{ title: 'Check the statement', text: 'Section 151 asks what a person of ordinary prudence would do.' }],
    explanation: 'False. Faisal’s own habits are not the test.',
    answer: false,
    reason: 'Section 151 sets the care a person of ordinary prudence would take of that person’s own goods, not the care the particular bailee happens to take.',
    errors: [{ value: true, mistake: 'Took the bailee’s own habits as the test.', why: 'The standard is objective.', key: true }],
  },
  {
    ...base(4, 'c4', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Prem Rawat agreed to look after Lavanya Shetty’s cow for two months, free of charge. Prem spent ₹ 6,000 on necessary feed and asks also for ₹ 4,000 for Prem’s own trouble. How much can Prem recover from Lavanya?' },
    conventions: [ACT, WHOLE],
    hints: ['Section 158 speaks of necessary expenses.'],
    working: [{ title: 'Apply the provision', text: 'Feed is a necessary expense: ₹ 6,000. Trouble is not an expense, and no remuneration was agreed.' }],
    explanation: 'Under Section 158 the bailor repays necessary expenses, ₹ 6,000; there is no remuneration in a bailment agreed to be free.',
    options: [
      { id: 'a', text: '₹ 10,000' },
      { id: 'b', text: 'Nil' },
      { id: 'c', text: '₹ 6,000' },
      { id: 'd', text: '₹ 4,000' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Added a charge for the trouble.', why: 'The bailee agreed to receive no remuneration.' },
      { value: 'b', mistake: 'Thought a free bailee bears the expenses.', why: 'Section 158 makes the bailor repay necessary expenses.', key: true },
      { value: 'd', mistake: 'Allowed the trouble and left out the feed.', why: 'It is the necessary expense that is recoverable.' },
    ],
  },
  {
    ...base(5, 'c6', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nMohit Arora, a jeweller, reset the stones of Sunita Kaur’s ring and gave it back on Sunita’s promise to pay next week. Mohit still has a lien on the ring.` },
    conventions: [ACT],
    hints: ['What does a lien depend on?'],
    working: [{ title: 'Check the statement', text: 'Mohit voluntarily gave up possession of the ring.' }],
    explanation: 'False. A lien is a right to retain, so it ended when Mohit gave the ring back.',
    answer: false,
    reason: 'A lien under Section 170 is a right to retain the goods, so it is lost when the bailee voluntarily gives up possession.',
    errors: [{ value: true, mistake: 'Thought a lien follows the goods.', why: 'There is nothing to retain once possession is given up.', key: true }],
  },
  {
    ...base(6, 'c5', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Ayesha Noor lost a laptop and advertised a reward of ₹ 5,000 for its return. Vinay Goel found it, and now holds it and asks for the reward. Ayesha demands the laptop first. What is Vinay’s position?' },
    conventions: [ACT],
    hints: ['Section 168 deals with a specific reward.'],
    working: [{ title: 'Apply the provision', text: 'Section 168: the finder may sue for the reward and retain the goods until it is received.' }],
    explanation: 'Vinay may sue for the reward and keep the laptop until paid, because Section 168 gives a finder both rights.',
    options: [
      { id: 'a', text: 'Vinay may sue for the reward and keep the laptop until it is paid' },
      { id: 'b', text: 'Vinay must hand over the laptop first and then sue for the reward' },
      { id: 'c', text: 'Vinay may keep the laptop until paid but can never sue the owner' },
      { id: 'd', text: 'Vinay may sell the laptop at once to recover the reward' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Overlooked the right to retain.', why: 'Section 168 lets the finder hold the goods until the reward is received.' },
      { value: 'c', mistake: 'Applied the rule for expenses to a specific reward.', why: 'A finder cannot sue for voluntary expenses, but can sue for a specific reward.', key: true },
      { value: 'd', mistake: 'Ignored the conditions for sale.', why: 'Section 169 allows sale only on its stated conditions.' },
    ],
  },
  {
    ...base(7, 'c8', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Bela Roy held a van on hire from Tushar Lele and, pretending to own it, pledged it to Deccan Finance, which acted in good faith. Bela is not a mercantile agent, and no sale or other contract gave Bela any title. Is the pledge valid against Tushar?' },
    conventions: [ACT],
    hints: ['Does Bela fall within Section 178, 178A or 179?'],
    working: [{ title: 'Apply the provision', text: 'A hirer is not a mercantile agent, holds under no voidable contract of transfer, and has no interest to pledge beyond the right to use the van.' }],
    explanation: 'Not valid: only the owner or a person within the exceptions can pledge, and Bela is neither.',
    options: [
      { id: 'a', text: 'Valid: the pawnee acted in good faith' },
      { id: 'b', text: 'Not valid: a hirer is not within any exception, so the owner is not bound' },
      { id: 'c', text: 'Valid: Bela had possession of the van with the owner’s consent' },
      { id: 'd', text: 'Valid: the finance company gave value' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Thought good faith alone cures the title.', why: 'Good faith helps only within the exceptions.', key: true },
      { value: 'c', mistake: 'Applied Section 178 to someone who is not a mercantile agent.', why: 'Possession with consent helps only a mercantile agent.' },
      { value: 'd', mistake: 'Treated value as enough.', why: 'Value does not supply a right to pledge.' },
    ],
  },
  {
    ...base(8, 'c9', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nIshaan Puri pledged a painting to Nitin Bajaj. Nitin spent an extraordinary sum on restoring it after a burst pipe. Nitin may retain the painting until that sum is paid.` },
    conventions: [ACT],
    hints: ['Compare Sections 173 and 175.'],
    working: [{ title: 'Check the statement', text: 'Section 173 covers necessary expenses; Section 175 only gives a right to receive extraordinary ones.' }],
    explanation: 'False. Nitin may recover the sum from Ishaan under Section 175, but cannot retain the painting for it.',
    answer: false,
    reason: 'Section 173 allows retention for the debt, interest and necessary expenses only; extraordinary expenses are a claim under Section 175.',
    errors: [{ value: true, mistake: 'Treated extraordinary expenses like necessary ones.', why: 'Section 175 gives a right to receive them, not to retain for them.', key: true }],
  },
  {
    ...base(9, 'c4', 'complex', 7),
    kind: 'long',
    prompt: {
      text: 'Harsh Vora lent a tent to Pallavi Dutt, free of charge, for a ten-day exhibition. On the faith of the loan Pallavi cancelled another booking. On the fourth day Harsh compelled Pallavi to return the tent. Pallavi lost ₹ 70,000 by having to hire one at short notice, and had by then had a benefit of ₹ 45,000 from the loan.\n\nWhat can Pallavi claim from Harsh? What would be your answer if Harsh had hired the tent to Pallavi for a fee for the ten days?',
    },
    conventions: [ACT, WHOLE],
    hints: ['Section 159 deals with goods lent without reward.'],
    working: [{ title: 'Plan the answer', text: 'State the provision, apply it, conclude; then repeat for the changed facts.' }],
    explanation: 'Pallavi can claim ₹ 25,000, the excess of the loss over the benefit. On the changed facts: Harsh could not recall the tent at will, and would be liable for breach of the contract of hire.',
    steps: [
      { text: 'Provision: Under Section 159, the lender of a thing for use without reward may at any time require its return, even though it was lent for a specified time or purpose. But if the borrower has acted on the faith of the loan so that its return before the agreed time would cause loss exceeding the benefit actually derived, the lender must indemnify the borrower for the excess.', marks: 2 },
      { text: 'Facts applied: Harsh could recall the tent. Pallavi acted on the faith of the loan, and the loss of ₹ 70,000 exceeds the benefit of ₹ 45,000 by ₹ 25,000.', marks: 2 },
      { text: 'Conclusion: Pallavi can claim ₹ 25,000 from Harsh.', marks: 1 },
      { text: 'Variation: Section 159 applies only to a thing lent without reward. A hire for a fixed period binds the bailor for that period.', marks: 1 },
      { text: 'Variation conclusion: Harsh could not recall the tent at will, and would be liable to Pallavi for breach of the contract of hire.', marks: 1 },
    ],
  },
  {
    ...base(10, 'c5', 'complex', 7),
    kind: 'long',
    prompt: {
      text: 'Govind Naik found a costly camera in a train and spent ₹ 3,000 on advertisements to trace its owner, Meher Contractor. Meher came forward and demanded the camera, refusing to pay anything. No reward had been offered.\n\nCan Govind sue Meher for ₹ 3,000? Can Govind keep the camera? What would be your answer if Meher had advertised a reward of ₹ 10,000 for its return?',
    },
    conventions: [ACT, WHOLE],
    hints: ['Section 168 separates expenses from a specific reward.'],
    working: [{ title: 'Plan the answer', text: 'State the provision, apply it, conclude; then repeat for the changed facts.' }],
    explanation: 'Govind cannot sue for the ₹ 3,000 but may keep the camera until paid. On the changed facts: Govind may sue for the ₹ 10,000 and keep the camera until it is paid.',
    steps: [
      { text: 'Provision: Under Section 71, a finder who takes goods into custody has the responsibility of a bailee. Under Section 168, the finder has no right to sue the owner for trouble and expense voluntarily incurred in preserving the goods and finding the owner, but may retain the goods against the owner until compensated; and where the owner has offered a specific reward, the finder may sue for it and may retain the goods until it is received.', marks: 2 },
      { text: 'Facts applied: Govind’s ₹ 3,000 is an expense voluntarily incurred in finding the owner, and no reward was offered.', marks: 2 },
      { text: 'Conclusion: Govind cannot sue Meher for the ₹ 3,000, but may keep the camera until the ₹ 3,000 is paid.', marks: 1 },
      { text: 'Variation: A specific reward offered by the owner is a sum the finder may sue for, with the same right to retain.', marks: 1 },
      { text: 'Variation conclusion: Govind may sue Meher for the ₹ 10,000 and keep the camera until it is paid.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: bailment and pledge'),
  cardsLevel(T, 2, 'Cards: bailors, bailees and pawnees'),
  questionLevel(T, 3, 'recognition', 'Bailment, lien or pledge?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'Bailor and bailee', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2', 'c3'],
    handwrittenIds: hw(3),
  }),
  questionLevel(T, 5, 'guided', 'Apply the rule', 6, 0.7, {
    templateIds: ['L09.mcq-who-bears-loss', 'L09.mcq-bailor-liable', 'L09.mcq-recall-amount', 'L09.mcq-lien-type', 'L09.mcq-pledge-valid'],
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Free bailments, finders and liens', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c4', 'c5', 'c6'],
    handwrittenIds: hw(4, 5, 6),
  }),
  questionLevel(T, 7, 'medium', 'Pledge and the pawnee', 6, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c7', 'c8', 'c9'],
    handwrittenIds: hw(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['mcq', 'set'],
    difficulty: ['complex'],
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
    templateIds: ['L09.long-bailee-case', 'L09.long-lien-case', 'L09.long-pledge-case', 'L09.long-pawnee-case', 'L09.long-distinguish'],
    handwrittenIds: hw(9, 10),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Bailment', definition: 'The delivery of goods for a purpose, on a contract that they will be returned or disposed of as directed (Section 148).' },
  { term: 'Bailor', definition: 'The person who delivers the goods in a bailment.' },
  { term: 'Bailee', definition: 'The person to whom the goods are delivered in a bailment.' },
  { term: 'Gratuitous bailment', definition: 'A bailment in which the bailee receives no reward.' },
  { term: 'Lien', definition: 'A right to retain goods in one’s possession until a claim is paid.' },
  { term: 'Particular lien', definition: 'A bailee’s right to retain goods on which labour or skill was spent until paid for that service (Section 170).' },
  { term: 'General lien', definition: 'A right to retain goods for a general balance of account, belonging to the five classes named in Section 171 or given by express contract.' },
  { term: 'Pledge', definition: 'The bailment of goods as security for the payment of a debt or the performance of a promise (Section 172).' },
  { term: 'Pawnor', definition: 'The person who pledges the goods.' },
  { term: 'Pawnee', definition: 'The person to whom the goods are pledged.' },
  { term: 'Mercantile agent', definition: 'An agent whose business gives authority to sell goods, consign them for sale, buy goods or raise money on them for others; a pledge by such an agent can bind the owner (Section 178).' },
  { term: 'Redemption', definition: 'The pawnor’s recovery of the goods by paying what is due, possible until the actual sale (Section 177).' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    title: 'Bailment and pledge',
    summary:
      'What makes a bailment; the duties and rights of bailor and bailee, and who bears a loss; bailments without reward; the finder of goods; particular and general liens; what makes a pledge; when a non-owner can pledge; and the rights of the pawnee and the pawnor on default.',
    order: 9,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
