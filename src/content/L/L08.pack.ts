/**
 * L08 Indemnity and guarantee (Indian Contract Act, 1872, Sections 124 to 147): teaching pack.
 */
import type { Card, Concept, LessonBlock, Question } from '../types';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';

const T = 'L08';
const ACT = 'Answer under the Indian Contract Act, 1872.';
const WHOLE = 'Amounts are in whole rupees.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Indemnity and guarantee: meaning and differences', oneLiner: 'An indemnity is a two-party promise to save from loss; a guarantee is a three-party promise to answer for another’s default.', links: ['c2', 'c3'] },
  { id: 'c2', title: 'Rights of the indemnity holder', oneLiner: 'Section 125: damages in a covered suit, costs of a prudent defence not against orders, and a prudent compromise not against orders.', links: ['c1'] },
  { id: 'c3', title: 'Nature and extent of the surety’s liability', oneLiner: 'Co-extensive with the principal debtor’s unless the contract limits it; void if obtained by misrepresentation or concealment.', links: ['c1', 'c5'] },
  { id: 'c4', title: 'Continuing guarantee and its revocation', oneLiner: 'A guarantee for a series of transactions, revoked as to future transactions by notice or by the surety’s death.', links: ['c3', 'c5'] },
  { id: 'c5', title: 'Discharge of the surety', oneLiner: 'Variance, release of the debtor, a binding promise to give time and impairing the surety’s remedy discharge the surety; forbearance does not.', links: ['c3', 'c4', 'c6'] },
  { id: 'c6', title: 'Rights of the surety', oneLiner: 'After paying, the surety steps into the creditor’s shoes, takes the benefit of securities and is indemnified by the principal debtor.', links: ['c5', 'c7'] },
  { id: 'c7', title: 'Co-sureties', oneLiner: 'Co-sureties contribute equally, within each one’s limit; releasing one does not free the others.', links: ['c5', 'c6'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L08:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nThe promise Ritu Saxena made to Konkan Urban Bank in the story is a contract of indemnity, because Ritu pays only if a loss arises.` },
    conventions: [ACT],
    hints: ['Who is primarily liable to the bank?'],
    working: [{ title: 'Check the statement', text: 'Kunal Bhatia owes the loan; Ritu answers only if Kunal defaults.' }],
    explanation: 'False. Ritu promised to discharge Kunal’s liability on default, which is a guarantee under Section 126.',
    answer: false,
    reason: 'Ritu answers for the default of Kunal, who is primarily liable to the bank, so under Section 126 it is a contract of guarantee.',
    errors: [{ value: true, mistake: 'Took a promise contingent on default as an indemnity.', why: 'A guarantee is also contingent; what marks it is a third person who is primarily liable.', key: true }],
  },
  {
    id: 'lesson:L08:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Three co-sureties are bound for ₹ 50,000, ₹ 1,50,000 and ₹ 3,00,000. The debtor defaults leaving ₹ 2,40,000 unpaid. As between the co-sureties, how much does the one bound for ₹ 1,50,000 finally bear?' },
    conventions: [ACT, WHOLE],
    hints: ['An equal share would be ₹ 80,000, above the smallest limit.'],
    working: [{ title: 'Shares', text: '₹ 50,000 for the first (its limit); the remaining ₹ 1,90,000 shared equally: ₹ 95,000 each.' }],
    explanation: 'Under Section 147 the co-surety bound for ₹ 50,000 pays only ₹ 50,000; the other two share the remaining ₹ 1,90,000 equally, ₹ 95,000 each.',
    options: [
      { id: 'a', text: '₹ 95,000' },
      { id: 'b', text: '₹ 80,000' },
      { id: 'c', text: '₹ 1,50,000' },
      { id: 'd', text: '₹ 72,000' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Shared equally and ignored the limits.', why: 'The co-surety bound for ₹ 50,000 cannot pay ₹ 80,000; the excess falls on the other two.' },
      { value: 'c', mistake: 'Took the whole limit.', why: 'The limit is a ceiling, not the share.' },
      { value: 'd', mistake: 'Shared the loss in the ratio of the limits.', why: 'Section 147 shares equally, using each limit only as a ceiling.', key: true },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Two promises at Konkan Urban Bank**',
      'Kunal Bhatia wants a loan of ₹ 6,00,000 from Konkan Urban Bank to open a bakery. The bank agrees only if someone stands behind Kunal, so Kunal’s aunt, Ritu Saxena, signs a letter: “If Kunal does not repay, I will.” That is a **contract of guarantee** (Section 126): Ritu is the **surety**, Kunal the **principal debtor** and the bank the **creditor**. Kunal is liable first; Ritu answers only for Kunal’s default.',
      '',
      'The same week Kunal loses the bank’s fixed deposit receipt for some savings. Before repaying the deposit without the receipt, the bank makes Kunal promise to make good any loss if someone later presents the original. That is a **contract of indemnity** (Section 124): Kunal is the **indemnifier**, the bank the **indemnity holder**. Only two parties, and nobody else’s debt is being secured.',
      '',
      'Both promises may be oral or written. The rest of this topic follows what happens next: what the bank can recover, how far Ritu is bound, when Ritu is set free and what Ritu can do after paying.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Indemnity and guarantee side by side',
      head: ['Point', 'Indemnity (Section 124)', 'Guarantee (Section 126)'],
      rows: [
        ['Parties', 'Two: indemnifier and indemnity holder', 'Three: surety, principal debtor and creditor'],
        ['Contracts', 'One', 'Three, one of them implied (debtor to surety)'],
        ['Liability of the promisor', 'Primary', 'Secondary: only on the principal debtor’s default'],
        ['Purpose', 'To save from loss', 'To secure a third person’s liability'],
        ['Existing debt', 'Not needed', 'Presupposes a present or future liability of the principal debtor'],
        ['After paying', 'No right against third parties without an assignment', 'Steps into the creditor’s shoes (Section 140)'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Is the surety liable, and for how much?',
    steps: [
      { title: '1. Is the guarantee valid?', md: 'Consideration may be a benefit to the principal debtor (Section 127). A guarantee obtained by the creditor’s misrepresentation (Section 142) or concealment of a material circumstance (Section 143), or given on condition that a co-surety joins who never does (Section 144), is invalid.' },
      { title: '2. How far does it reach?', md: 'Co-extensive with the principal debtor’s liability, interest included, unless the contract sets a limit (Section 128). The creditor need not sue the principal debtor first.' },
      { title: '3. Is it continuing?', md: 'A guarantee for a series of transactions (Section 129) is revoked as to future transactions by notice (Section 130) or by the surety’s death (Section 131). A specific guarantee for one debt cannot be revoked once the debt exists.' },
      { title: '4. Has the creditor discharged the surety?', md: 'Variance without consent (Section 133), release of the principal debtor (Section 134), a contract with the principal debtor to give time or not to sue (Section 135), an act or omission impairing the surety’s remedy (Section 139), or parting with a security (Section 141, to the extent of its value).' },
      { title: '5. What are the surety’s rights after paying?', md: 'Subrogation to the creditor’s rights (Section 140), the benefit of the creditor’s securities (Section 141), indemnity for sums rightfully paid (Section 145) and equal contribution from co-sureties within their limits (Sections 146 and 147).' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'Does this discharge the surety?',
      head: ['What the creditor did', 'Surety discharged?', 'Section'],
      rows: [
        ['Raised the rate of interest with the debtor, without the surety’s consent', 'Yes, as to later transactions', 'Section 133'],
        ['Released the principal debtor', 'Yes', 'Section 134'],
        ['Contracted with the principal debtor to give time or not to sue', 'Yes, unless the surety assents', 'Section 135'],
        ['Agreed with a third person to give the debtor time', 'No', 'Section 136'],
        ['Simply did not sue for a while', 'No', 'Section 137'],
        ['Released a co-surety', 'No, for the others', 'Section 138'],
        ['Gave up a security without the surety’s consent', 'Yes, to the extent of its value', 'Section 141'],
      ],
    },
  },
  {
    type: 'example',
    title: 'Ritu revokes, then pays',
    md: 'A year later Ritu also gives Deccan Agro Supplies a continuing guarantee for flour supplied to Kunal’s bakery, up to ₹ 4,00,000. Flour worth ₹ 1,60,000 is supplied and not paid for; then Ritu gives written notice revoking the guarantee, and a further ₹ 90,000 of flour is supplied. Under Section 130 the notice acts only on future supplies, so Ritu is liable for ₹ 1,60,000, not ₹ 2,50,000. When Ritu pays, Ritu steps into the supplier’s shoes (Section 140) and may recover the ₹ 1,60,000 from Kunal under the implied promise to indemnify (Section 145).',
    table: {
      head: ['Supplies', 'Amount', 'Covered?'],
      rows: [
        ['Before the notice', '₹ 1,60,000', 'Yes'],
        ['After the notice', '₹ 90,000', 'No'],
        ['Ritu’s liability', '₹ 1,60,000', '—'],
      ],
    },
  },
  {
    type: 'why',
    md: 'Why is the surety discharged when the creditor gives the debtor time, but not when the creditor simply waits? A binding promise to give time ties the creditor’s hands, so the surety, who could otherwise pay and sue the debtor at once, is locked out too (Section 135). Mere waiting binds nobody: the surety can still pay and proceed against the debtor, so Section 137 keeps the surety liable.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'why',
    md: 'Why do co-sureties with different limits share equally rather than in the ratio of their limits? Each promised the creditor up to a ceiling, not a proportion. Section 147 therefore treats them as equals and uses the limits only to stop anyone paying more than promised; whatever one cannot bear is spread equally over the rest.',
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L08.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Contract of indemnity (Section 124)', 'A contract by which one party promises to save the other from loss caused by the conduct of the promisor or of any other person.', 'A bank repays a lost deposit receipt after the customer promises to make good any loss if the original turns up.', 'Calling it a guarantee because the loss may be caused by a third person.'),
  card(2, 'c1', 'Contract of guarantee (Section 126)', 'A contract to perform the promise, or discharge the liability, of a third person in case of that person’s default. It may be oral or written.', 'An aunt tells a bank, “If my nephew does not repay the loan, I will.”', 'Thinking a guarantee must be in writing.'),
  card(3, 'c1', 'Parties and contracts', 'Indemnity: two parties, one contract. Guarantee: surety, principal debtor and creditor, with three contracts, one of them the debtor’s implied promise to the surety.', 'Ritu (surety), Kunal (principal debtor), Konkan Urban Bank (creditor).', 'Counting only the two people who signed the guarantee.'),
  card(4, 'c1', 'Primary or secondary liability?', 'The indemnifier’s liability is primary; the surety’s is secondary, arising only on the principal debtor’s default.', 'Kunal is liable to repay the loan; the bank may claim from Ritu as soon as Kunal defaults, without first suing Kunal.', 'Saying the indemnifier answers for someone else’s liability.'),
  card(5, 'c2', 'What the indemnity holder can recover (Section 125)', 'Damages paid in a suit on a covered matter; costs of the suit if the indemnity holder obeyed orders and acted prudently, or was authorised; sums paid in a prudent compromise not against orders, or authorised.', 'Damages ₹ 2,00,000 and costs ₹ 30,000 of a prudent defence: ₹ 2,30,000 recoverable.', 'Allowing costs of a defence made against the indemnifier’s orders.'),
  card(6, 'c2', 'When the indemnifier must pay', 'Once the indemnity holder’s liability has become absolute and certain; the indemnity holder need not first pay out of pocket.', 'A court decree against the indemnity holder makes the liability absolute, so the indemnifier must meet it.', 'Thinking the indemnifier pays only after the indemnity holder has paid.'),
  card(7, 'c3', 'Co-extensive liability (Section 128)', 'The surety is liable to the same extent as the principal debtor, interest included, unless the contract limits it; the creditor need not sue the debtor first.', 'Debtor owes ₹ 3,40,000 with interest; an unlimited surety owes ₹ 3,40,000; a surety limited to ₹ 2,00,000 owes ₹ 2,00,000.', 'Leaving out the interest, or making the creditor sue the debtor first.'),
  card(8, 'c3', 'Consideration for a guarantee (Section 127)', 'Anything done or promised for the benefit of the principal debtor is enough; the surety need receive nothing. A guarantee of a past debt with nothing new given is void.', 'Goods sold on credit to the buyer because of the guarantee support the surety’s promise.', 'Looking for consideration flowing to the surety.'),
  card(9, 'c3', 'Invalid guarantees (Sections 142 to 144)', 'Obtained by the creditor’s misrepresentation about a material part of the transaction, by concealment of a material circumstance, or given on condition that a co-surety joins who never does.', 'An employer hides a cashier’s past theft when asking for a fidelity guarantee: invalid.', 'Treating the creditor’s silence as harmless.'),
  card(10, 'c4', 'Continuing guarantee (Section 129)', 'A guarantee that extends to a series of transactions. A limit does not make it specific; instalments of one loan do not make a guarantee continuing.', 'Guarantee of all supplies over a year up to ₹ 5,00,000: continuing.', 'Calling a guarantee of one loan repaid in instalments continuing.'),
  card(11, 'c4', 'Revoking a continuing guarantee (Sections 130 and 131)', 'By notice to the creditor, or by the surety’s death unless the contract says otherwise, but only as to future transactions.', 'Supplies ₹ 1,60,000 before notice and ₹ 90,000 after: liability ₹ 1,60,000.', 'Treating revocation as cancelling liability for past transactions.'),
  card(12, 'c5', 'Discharge by variance or release (Sections 133 and 134)', 'Any variance in the terms without the surety’s consent discharges the surety as to later transactions; a release of the principal debtor discharges the surety.', 'Creditor and debtor raise the interest rate from 9% to 12% without the surety: surety discharged.', 'Thinking only a change in the amount of the debt counts.'),
  card(13, 'c5', 'Time, forbearance and third persons (Sections 135 to 137)', 'A contract with the principal debtor to give time or not to sue discharges the surety unless the surety assents; an agreement with a third person, or mere forbearance, does not.', 'The bank agrees with the debtor’s friend to wait three months: surety still bound.', 'Treating any delay as giving time.'),
  card(14, 'c6', 'Subrogation and indemnity (Sections 140 and 145)', 'A surety who pays steps into the creditor’s shoes against the debtor and may recover whatever was rightfully paid, but not costs of a groundless defence.', 'Surety pays ₹ 2,50,000 and ₹ 20,000 costs of a defence without reasonable ground: recovers ₹ 2,50,000.', 'Thinking the surety needs an express promise from the debtor.'),
  card(15, 'c6', 'Benefit of securities (Section 141)', 'The surety takes the benefit of every security the creditor held when the guarantee was given, known or not; if the creditor loses it or gives it up without consent, the surety is discharged to the extent of its value.', 'Debt ₹ 5,00,000; shares worth ₹ 1,20,000 returned without consent: surety liable for ₹ 3,80,000.', 'Treating the release of a security as a total discharge.'),
  card(16, 'c7', 'Release of a co-surety (Section 138)', 'The creditor’s release of one co-surety does not discharge the others, and does not free the released co-surety from responsibility to them.', 'Two co-sureties for ₹ 4,00,000; the creditor releases one. The other is still liable to the creditor and can still claim an equal contribution from the released one.', 'Thinking the release frees every co-surety, or ends the released one’s duty to contribute.'),
  card(17, 'c7', 'Co-sureties (Sections 146 and 147)', 'Co-sureties contribute equally, within each one’s limit, whether bound jointly or by separate contracts and whether or not they know of each other.', 'Limits ₹ 60,000, ₹ 1,20,000, ₹ 2,40,000 and a loss of ₹ 2,10,000: shares ₹ 60,000, ₹ 75,000, ₹ 75,000.', 'Sharing in the ratio of the limits.'),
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
    prompt: { text: `${TF_ASK}\n\nNeeraj Batra told Aravali Finance Ltd. over the telephone that Neeraj would repay Simran Kohli’s loan if Simran did not. Since the promise was not written down, Neeraj cannot be held liable as a surety.` },
    conventions: [ACT],
    hints: ['What does Section 126 say about the form of a guarantee?'],
    working: [{ title: 'Check the statement', text: 'Section 126: a guarantee may be either oral or written.' }],
    explanation: 'False. An oral guarantee is valid; writing only makes it easier to prove.',
    answer: false,
    reason: 'Section 126 provides that a guarantee may be either oral or written, so Neeraj is bound as a surety.',
    errors: [{ value: true, mistake: 'Assumed a guarantee must be written.', why: 'The Act allows an oral guarantee.', key: true }],
  },
  {
    ...base(2, 'c1', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Harish Menon, a transporter, is about to deliver machinery for Lata Iyer. Lata promises Harish in writing to make good any loss Harish may suffer if a third person claims the machinery and sues Harish. What kind of contract is this?' },
    conventions: [ACT],
    hints: ['Is anyone’s debt being secured?'],
    working: [{ title: 'Apply the provision', text: 'Two parties, and a promise to make good a possible loss: Section 124.' }],
    explanation: 'A contract of indemnity: Lata promises to save Harish from loss caused by the conduct of another person, and no third person’s debt is secured.',
    options: [
      { id: 'a', text: 'A contract of guarantee, because the loss would be caused by a third person' },
      { id: 'b', text: 'A contract of indemnity' },
      { id: 'c', text: 'A contract of guarantee, because the promise is to pay money' },
      { id: 'd', text: 'A contract of guarantee, because the promisor pays only if a future event happens' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took loss caused by someone else as a guarantee.', why: 'Section 124 covers loss caused by any other person; no debt of a third person is secured.', key: true },
      { value: 'c', mistake: 'Treated every promise to pay money as a guarantee.', why: 'Paying to make good a loss is an indemnity.' },
      { value: 'd', mistake: 'Took the contingent nature of the promise as a guarantee.', why: 'An indemnity is also contingent on a loss.' },
    ],
  },
  {
    ...base(3, 'c2', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nAsif Khan promised to indemnify Meera Joshi against claims over a property sale. When sued, Meera settled the claim for a sum Asif had expressly told Meera not to pay. Meera can recover that sum from Asif.` },
    conventions: [ACT],
    hints: ['Section 125 attaches conditions to compromise sums.'],
    working: [{ title: 'Check the statement', text: 'The compromise went against the indemnifier’s express orders and was not authorised.' }],
    explanation: 'False. A compromise sum is recoverable only if the compromise was not contrary to the indemnifier’s orders and was prudent, or was authorised.',
    answer: false,
    reason: 'Under Section 125 a sum paid under a compromise contrary to the indemnifier’s orders, and not authorised by the indemnifier, is not recoverable.',
    errors: [{ value: true, mistake: 'Treated a compromise sum like damages awarded by a court.', why: 'Only damages are recoverable without conditions.', key: true }],
  },
  {
    ...base(4, 'c3', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Tapti Co-operative Bank lent ₹ 5,00,000 to Rahul Verma, and Pooja Nair guaranteed repayment of the loan together with interest, with no limit. Rahul repaid ₹ 1,50,000 and then defaulted, with ₹ 24,000 of interest due and unpaid. The bank claims from Pooja without first suing Rahul. For how much is Pooja liable?' },
    conventions: [ACT, WHOLE],
    hints: ['Work out what Rahul owes, interest included.'],
    working: [{ title: 'Owed by the debtor', text: '₹ 5,00,000 - ₹ 1,50,000 + ₹ 24,000 = ₹ 3,74,000' }],
    explanation: 'Under Section 128 Pooja’s liability is co-extensive with Rahul’s: ₹ 3,74,000, and the bank need not sue Rahul first.',
    options: [
      { id: 'a', text: '₹ 3,50,000' },
      { id: 'b', text: '₹ 5,24,000' },
      { id: 'c', text: '₹ 3,74,000' },
      { id: 'd', text: 'Nil' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Left out the interest the debtor owes.', why: 'Co-extensive liability includes unpaid interest.', key: true },
      { value: 'b', mistake: 'Ignored the repayments already made.', why: 'The surety answers only for what is still owed.' },
      { value: 'd', mistake: 'Thought the creditor must first sue the principal debtor.', why: 'The surety’s liability arises on the debtor’s default.' },
    ],
  },
  {
    ...base(5, 'c4', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nSanjay Mishra gave Coromandel Paper Mills a continuing guarantee for paper supplied to Anjali Rao and later revoked it by notice. Sanjay is now free of liability even for paper supplied before the notice.` },
    conventions: [ACT],
    hints: ['Section 130 revokes a continuing guarantee as to future transactions.'],
    working: [{ title: 'Check the statement', text: 'The notice acts only on supplies made after it.' }],
    explanation: 'False. Sanjay remains liable for paper supplied before the notice.',
    answer: false,
    reason: 'Under Section 130 a continuing guarantee is revoked by notice only as to future transactions, so liability for earlier supplies remains.',
    errors: [{ value: true, mistake: 'Treated revocation as cancelling past liability.', why: 'Revocation acts only on later transactions.', key: true }],
  },
  {
    ...base(6, 'c5', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Indus Credit Society lent money to Gopal Shetty on the guarantee of Nandini Arora. Gopal defaulted, but for three years the society did not sue Gopal and made no agreement with anyone about the delay. Is Nandini discharged?' },
    conventions: [ACT],
    hints: ['Was there a contract to give time, or only waiting?'],
    working: [{ title: 'Apply the provision', text: 'Section 137: mere forbearance to sue does not discharge the surety.' }],
    explanation: 'Not discharged: the society only forbore to sue, which under Section 137 leaves the surety liable.',
    options: [
      { id: 'a', text: 'Discharged: the creditor delayed suing the principal debtor' },
      { id: 'b', text: 'Not discharged: mere forbearance to sue does not discharge the surety' },
      { id: 'c', text: 'Discharged: the surety did not consent to the delay' },
      { id: 'd', text: 'Discharged: any delay by the creditor prejudices the surety' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Treated forbearance as giving time.', why: 'Section 137 says mere forbearance does not discharge the surety.', key: true },
      { value: 'c', mistake: 'Thought any step without consent discharges the surety.', why: 'Waiting is not a step the surety must consent to.' },
      { value: 'd', mistake: 'Treated every delay as a discharge.', why: 'The surety could pay and sue the debtor at any time.' },
    ],
  },
  {
    ...base(7, 'c7', 'complex', 1),
    kind: 'mcq',
    prompt: { text: 'Kiran, Leela and Manish are co-sureties for a loan, bound for ₹ 60,000, ₹ 1,20,000 and ₹ 2,40,000 respectively by separate guarantees. The debtor defaults leaving ₹ 2,10,000 unpaid, which the co-sureties pay. As between them, how much must Leela finally bear?' },
    conventions: [ACT, WHOLE],
    hints: ['An equal share would be ₹ 70,000, above Kiran’s limit.'],
    working: [{ title: 'Shares', text: 'Kiran ₹ 60,000 (limit); ₹ 1,50,000 left, shared equally: Leela ₹ 75,000, Manish ₹ 75,000.' }],
    explanation: 'Under Section 147 co-sureties pay equally as far as their limits permit: Kiran pays ₹ 60,000 and Leela and Manish ₹ 75,000 each.',
    options: [
      { id: 'a', text: '₹ 70,000' },
      { id: 'b', text: '₹ 60,000' },
      { id: 'c', text: '₹ 1,20,000' },
      { id: 'd', text: '₹ 75,000' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Shared equally and ignored the limits.', why: 'Kiran cannot pay beyond ₹ 60,000; the excess falls on the other two.' },
      { value: 'b', mistake: 'Shared the loss in the ratio of the limits.', why: 'Section 147 shares equally, using each limit only as a ceiling.', key: true },
      { value: 'c', mistake: 'Took the whole limit.', why: 'The limit is a ceiling, not the share.' },
    ],
  },
  {
    ...base(8, 'c6', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nWhen Vikram Sethi guaranteed a loan, Vikram did not know the bank also held the debtor’s shares as security. Vikram, having paid the debt, cannot claim the benefit of those shares.` },
    conventions: [ACT],
    hints: ['Does Section 141 depend on the surety’s knowledge?'],
    working: [{ title: 'Check the statement', text: 'Section 141 applies whether or not the surety knows of the security.' }],
    explanation: 'False. Vikram is entitled to the benefit of the shares.',
    answer: false,
    reason: 'Under Section 141 the surety is entitled to every security the creditor held when the guarantee was given, whether or not the surety knew of it.',
    errors: [{ value: true, mistake: 'Added a condition of knowledge.', why: 'Section 141 expressly ignores the surety’s knowledge.', key: true }],
  },
  {
    ...base(9, 'c5', 'complex', 7),
    kind: 'long',
    prompt: {
      text: 'Ganga Finance Ltd. lent ₹ 10,00,000 to Prakash Jain, guaranteed by Suresh Bose and Farida Ali as co-sureties. When Prakash got into difficulty, Ganga Finance agreed with Prakash to accept ₹ 6,00,000 in full settlement and released Prakash from the rest. It now sues Suresh for the remaining ₹ 4,00,000.\n\nIs Suresh liable? What would be your answer if, instead, Ganga Finance had released Farida from the guarantee and Prakash had then defaulted on the whole loan?',
    },
    conventions: [ACT],
    hints: ['Section 134 deals with the release of the principal debtor.', 'Section 138 deals with the release of a co-surety.'],
    working: [{ title: 'Plan the answer', text: 'State the provision, apply it, conclude; then repeat for the changed facts.' }],
    explanation: 'Suresh is discharged, because the creditor released the principal debtor. On the changed facts: Suresh remains liable, because the release of a co-surety does not discharge the others.',
    steps: [
      { text: 'Provision: Under Section 134, the surety is discharged by any contract between the creditor and the principal debtor by which the principal debtor is released. Under Section 138, the release of one co-surety by the creditor does not discharge the others.', marks: 2 },
      { text: 'Facts applied: Ganga Finance (the creditor) contracted with Prakash (the principal debtor) to accept ₹ 6,00,000 in full settlement, releasing Prakash from the remaining ₹ 4,00,000.', marks: 2 },
      { text: 'Conclusion: Suresh is discharged and is not liable for the ₹ 4,00,000.', marks: 1 },
      { text: 'Variation: Releasing Farida, a co-surety, is not a release of the principal debtor, and Section 138 keeps the other co-surety bound.', marks: 1 },
      { text: 'Variation conclusion: Suresh remains liable on Prakash’s default, and Farida stays responsible to Suresh for contribution.', marks: 1 },
    ],
  },
  {
    ...base(10, 'c3', 'complex', 7),
    kind: 'long',
    prompt: {
      text: 'Sahyadri Co-operative Bank discovered that its clerk, Ramesh Pawar, had taken ₹ 40,000 from the cash. It kept Ramesh in service and asked Deepika Sharma to guarantee Ramesh’s honest conduct in future, without telling Deepika about the shortfall. Ramesh later took a further ₹ 1,00,000, and the bank sues Deepika.\n\nIs Deepika liable? What would be your answer if the bank had told Deepika about the earlier shortfall before Deepika signed?',
    },
    conventions: [ACT],
    hints: ['Section 143 deals with guarantees obtained by concealment.'],
    working: [{ title: 'Plan the answer', text: 'State the provision, apply it, conclude; then repeat for the changed facts.' }],
    explanation: 'Deepika is not liable, because the guarantee was obtained by concealing a material circumstance. On the changed facts: Deepika is liable, because nothing material was concealed.',
    steps: [
      { text: 'Provision: Under Section 143, any guarantee which the creditor has obtained by means of keeping silence as to a material circumstance is invalid.', marks: 2 },
      { text: 'Facts applied: The earlier taking of cash was a material circumstance for a guarantee of the clerk’s honesty, and the bank kept silent about it when obtaining the guarantee.', marks: 2 },
      { text: 'Conclusion: The guarantee is invalid and Deepika is not liable for the ₹ 1,00,000.', marks: 1 },
      { text: 'Variation: If the bank disclosed the earlier shortfall, there was no concealment and Deepika signed knowing the risk.', marks: 1 },
      { text: 'Variation conclusion: The guarantee would be valid and Deepika liable for the ₹ 1,00,000.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: indemnity and guarantee'),
  cardsLevel(T, 2, 'Cards: sureties, creditors and indemnities'),
  questionLevel(T, 3, 'recognition', 'Indemnity or guarantee?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'Indemnity holder and surety', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2', 'c3'],
    handwrittenIds: hw(3, 4),
  }),
  questionLevel(T, 5, 'guided', 'How much is payable?', 6, 0.7, {
    templateIds: ['L08.mcq-indemnity-recovery', 'L08.mcq-surety-liability-amount', 'L08.num-surety-liability', 'L08.mcq-surety-recovery', 'L08.mcq-co-surety-share'],
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Continuing guarantees and discharge', 8, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c4', 'c5'],
    handwrittenIds: hw(5, 6),
  }),
  questionLevel(T, 7, 'medium', 'Rights of the surety and co-sureties', 6, 0.7, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c6', 'c7'],
    handwrittenIds: hw(8),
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
    templateIds: ['L08.long-discharge-case', 'L08.long-indemnity-case', 'L08.long-continuing-case', 'L08.long-surety-rights-case', 'L08.long-distinguish'],
    handwrittenIds: hw(9, 10),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Indemnifier', definition: 'The party who promises to save the other from loss in a contract of indemnity.' },
  { term: 'Indemnity holder', definition: 'The party who is promised protection from loss in a contract of indemnity; also called the indemnified.' },
  { term: 'Surety', definition: 'The person who gives a guarantee, answering for the principal debtor’s default.' },
  { term: 'Principal debtor', definition: 'The person whose liability or promise a guarantee secures, and who is primarily liable.' },
  { term: 'Creditor', definition: 'The person to whom a guarantee is given.' },
  { term: 'Specific guarantee', definition: 'A guarantee of a single debt or transaction, which cannot be revoked once the debt is incurred.' },
  { term: 'Continuing guarantee', definition: 'A guarantee which extends to a series of transactions (Section 129).' },
  { term: 'Co-extensive liability', definition: 'The rule in Section 128 that the surety is liable to the same extent as the principal debtor unless the contract provides otherwise.' },
  { term: 'Variance', definition: 'A change in the terms of the contract between the creditor and the principal debtor; made without the surety’s consent, it discharges the surety (Section 133).' },
  { term: 'Forbearance', definition: 'Holding back from suing or enforcing a remedy, without any binding promise; it does not discharge the surety (Section 137).' },
  { term: 'Subrogation', definition: 'The surety’s right, on paying the debt, to step into the creditor’s place against the principal debtor (Section 140).' },
  { term: 'Co-sureties', definition: 'Two or more sureties for the same debt, who contribute equally within their limits (Sections 146 and 147).' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U2',
    unitTitle: 'The Indian Contract Act, 1872',
    title: 'Indemnity and guarantee',
    summary:
      'Telling a contract of indemnity from a contract of guarantee; what an indemnity holder can recover; how far a surety is liable and when a guarantee is invalid; continuing guarantees and their revocation; the acts that do and do not discharge a surety; and the surety’s rights against the principal debtor, the creditor and co-sureties.',
    order: 8,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
