/**
 * L20 Negotiable Instruments Act, 1881: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). What makes an instrument negotiable; notes, bills and cheques; classification;
 * negotiation and endorsement; holder and holder in due course; presentment and maturity; dishonour of a
 * cheque under Sections 138 to 142; notice of dishonour and compensation. Due dates match the A10 topic.
 */
import { factEntry } from '../facts';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, CommonError, Concept, LessonBlock, LongQuestion, McqQuestion, OptionId, Question, TfQuestion } from '../types';

const T = 'L20';
const ACT = 'Answer under the Negotiable Instruments Act, 1881.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/** Figures in force on the exam date (the first paper of the January 2027 sitting), with the dates they took effect. */
const ON = '2027-01-03';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
/** Set by the Reserve Bank, so it is a dated fact. The other figures below are fixed by the Act and stay literal. */
const validity = factEntry('chequeValidityMonths', ON);

const monthsText = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`;
const V = monthsText(validity.value);
const N = 30;
const P = 15;
const C = monthsText(1);

const PERIODS = `Take the periods as: a cheque is valid for ${V} from its date (for cheques dated from ${longDate(validity.from)}); notice of demand within ${N} days of the information from the bank; payment within ${P} days of receipt of the notice; complaint within ${C} of the date the cause of action arises.`;
const COUNTING = 'Leave out the day a period starts from. A period in months ends on the same date of the final month. Take every date as a day on which the step can be done.';
const CAUSE_DAY = 'The cause of action arises on the day after the days allowed for payment end.';

/** The lesson example's last date for a complaint; the probe in the pack test recomputes it. */
const LAST_COMPLAINT = '30 June 2026';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Meaning and features of negotiable instruments', oneLiner: 'A note, bill or cheque payable to order or bearer passes freely, carries presumptions, and can give a holder in due course a better title.', links: ['c2', 'c5'] },
  { id: 'c2', title: 'Promissory note, bill of exchange and cheque', oneLiner: 'A note is a promise, a bill is an order, and a cheque is a bill on a banker payable on demand; each is written, signed, unconditional and for a certain sum of money.', links: ['c1', 'c3'] },
  { id: 'c3', title: 'Classes of instruments', oneLiner: 'Bearer or order, inland or foreign, demand or time; an ambiguous instrument may be treated as note or bill, and an inchoate one may be completed up to the stamp.', links: ['c2', 'c4'] },
  { id: 'c4', title: 'Negotiation and endorsement', oneLiner: 'Bearer instruments pass by delivery, order instruments by endorsement and delivery; an endorsement may be in blank, in full, restrictive or without recourse.', links: ['c3', 'c5'] },
  { id: 'c5', title: 'Holder and holder in due course', oneLiner: 'A holder is entitled in that person’s own name; a holder in due course also took for value, before the amount was payable and with no cause to doubt the title.', links: ['c1', 'c4'] },
  { id: 'c6', title: 'Presentment and maturity', oneLiner: 'Present at the right time and place; a time instrument matures three days after its term ends, and a public holiday moves the date back.', links: ['c7', 'c8'] },
  { id: 'c7', title: 'Dishonour of a cheque: Sections 138 to 142', oneLiner: 'A cheque for a debt, returned unpaid, followed by a written demand and no payment, is an offence; each step has its own time limit.', links: ['c6', 'c8'] },
  { id: 'c8', title: 'Notice of dishonour and compensation', oneLiner: 'Notice keeps other parties liable unless an exception applies; Section 117 sets what a holder or a paying endorser recovers.', links: ['c6', 'c7'] },
];

// ---------------------------------------------------------------- question helpers

type Opt = [text: string, mistake?: string, why?: string, key?: true];

/** A hand-written multiple-choice question; the first option is the answer, shown in the given order. */
function mcq(n: number, conceptId: string, difficulty: McqQuestion['difficulty'], text: string, opts: Opt[], order: OptionId[], extra: { conventions?: string[]; hints: string[]; working: string; explanation: string }, idPrefix = 'hw'): McqQuestion {
  const ids: OptionId[] = ['a', 'b', 'c', 'd'];
  const options = order.map((at, i) => ({ id: ids[i] as OptionId, text: opts[ids.indexOf(at)]?.[0] ?? '' }));
  const idOf = (k: number) => ids[order.indexOf(ids[k] as OptionId)] as OptionId;
  const errors: CommonError<OptionId>[] = opts.slice(1).map((o, i) => {
    const e: CommonError<OptionId> = { value: idOf(i + 1), mistake: o[1] ?? '', why: o[2] ?? '' };
    return o[3] ? { ...e, key: true } : e;
  });
  return {
    id: `${idPrefix}:${T}:${String(n).padStart(2, '0')}`,
    templateId: idPrefix === 'hw' ? 'handwritten' : 'lesson',
    topicId: T,
    conceptId,
    kind: 'mcq',
    difficulty,
    marks: 1,
    prompt: { text },
    conventions: [ACT, ...(extra.conventions ?? [])],
    hints: extra.hints,
    working: [{ title: 'Apply the rule', text: extra.working }],
    explanation: extra.explanation,
    options,
    answer: idOf(0),
    errors,
  };
}

function tf(n: number, conceptId: string, difficulty: TfQuestion['difficulty'], statement: string, answer: boolean, reason: string, mistake: string, why: string, hints: string[], conventions: string[] = [], idPrefix = 'hw'): TfQuestion {
  return {
    id: `${idPrefix}:${T}:${String(n).padStart(2, '0')}`,
    templateId: idPrefix === 'hw' ? 'handwritten' : 'lesson',
    topicId: T,
    conceptId,
    kind: 'tf',
    difficulty,
    marks: 2,
    prompt: { text: `${TF_ASK}\n\n${statement}` },
    conventions: [ACT, ...conventions],
    hints,
    working: [{ title: 'The rule', text: reason }],
    explanation: `${answer ? 'True' : 'False'}. ${reason}`,
    answer,
    reason,
    errors: [{ value: !answer, mistake, why, key: true }],
  };
}

const LONG_TITLES = ['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion'];

function long(n: number, conceptId: string, text: string, steps: [string, string, string, string, string], hints: string[], conventions: string[] = []): LongQuestion {
  const marks = [2, 2, 1, 1, 1];
  return {
    id: `hw:${T}:${String(n).padStart(2, '0')}`,
    templateId: 'handwritten',
    topicId: T,
    conceptId,
    kind: 'long',
    difficulty: 'complex',
    marks: 7,
    prompt: { text },
    conventions: [ACT, ...conventions],
    hints,
    working: steps.map((s, i) => ({ title: LONG_TITLES[i] ?? '', text: s })),
    explanation: `On the facts given: ${steps[2]} On the changed facts: ${steps[4]}`,
    steps: steps.map((s, i) => ({ text: `${LONG_TITLES[i] ?? ''}: ${s}`, marks: marks[i] ?? 1 })),
  };
}

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  mcq(
    1,
    'c4',
    'easy',
    'A cheque is payable to Farhan Qureshi or order. Farhan signs on the back, writes nothing else, and hands it to Lakshmi Iyer. How can Lakshmi pass the cheque on?',
    [
      ['By delivery alone, because a blank endorsement makes it payable to bearer'],
      ['Only by endorsing it, because it was drawn payable to order', 'Looked only at the face of the cheque.', 'The last endorsement is in blank, so it is now payable to bearer.', true],
      ['Only with the drawer’s consent', 'Thought the drawer must agree.', 'Negotiation needs no consent from the drawer.'],
      ['It cannot be passed on, because a cheque is negotiated only once', 'Thought negotiation happens only once.', 'An instrument can be negotiated until it is paid or satisfied.'],
    ],
    ['c', 'a', 'd', 'b'],
    { hints: ['What does a blank endorsement do?'], working: 'Sections 13 and 54: an instrument whose last endorsement is in blank is payable to bearer, and Section 47 passes it by delivery.', explanation: 'By delivery alone: the blank endorsement made the cheque payable to bearer.' },
    'lesson',
  ),
  tf(
    2,
    'c7',
    'easy',
    `A demand for payment under Section 138 must be made in writing within ${N} days of the payee’s receiving the bank’s information.`,
    true,
    'Proviso (b) to Section 138 requires a notice in writing within that time from the receipt of information from the bank.',
    'Thought the demand may be oral or at any time.',
    'Both the writing and the time are conditions of the offence.',
    ['What does proviso (b) to Section 138 ask for?'],
    [PERIODS],
    'lesson',
  ),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: 'Anil Mehta sells cloth to Ritu Sharma on three months’ credit. Anil cannot wait, so Ritu signs a paper promising to pay, and Anil hands that paper to a supplier in settlement of a bill of the supplier’s own. The supplier does not need to know Ritu, does not need to notify Ritu, and can sue Ritu if the paper is not paid.\n\nThat is a **negotiable instrument**: a written promise or order to pay money that passes from hand to hand like cash. Section 13 names three: the **promissory note**, the **bill of exchange** and the **cheque**, each payable to order or to bearer.\n\nThis topic covers the three instruments, how they are classified, how they pass, who is protected, when they mature and what happens on dishonour.',
  },
  { type: 'why', md: 'Trade runs on credit, and credit runs on paper that strangers will accept. A buyer of a note will pay for it only if defects in the seller’s title cannot hurt the buyer, so the Act gives the honest taker a better title than the seller had.' },
  {
    type: 'table',
    table: {
      caption: 'The three instruments compared',
      head: ['Point', 'Promissory note (Section 4)', 'Bill of exchange (Section 5)', 'Cheque (Section 6)'],
      rows: [
        ['Nature', 'A promise to pay', 'An order to pay', 'An order to a banker to pay'],
        ['Parties at the start', 'Maker and payee', 'Drawer, drawee and payee', 'Drawer, bank and payee'],
        ['Acceptance', 'Not needed', 'Needed to bind the drawee', 'Never accepted'],
        ['When payable', 'On demand or after a term', 'On demand or after a term', 'Only on demand'],
        ['Days of grace', 'Three, if it has a term', 'Three, if it has a term', 'None'],
        ['Primarily liable', 'The maker', 'The acceptor', 'The drawer'],
      ],
    },
  },
  {
    type: 'text',
    md: '**Classes.** Bearer (or last endorsed in blank) or order; inland (drawn in India, and either payable in India or drawn on a person resident in India) or foreign; demand or time. An **ambiguous** instrument may be treated as a note or as a bill, as the holder elects (Section 17). An **inchoate** stamped paper may be completed up to the amount the stamp covers (Section 20).\n\n**Negotiation** makes the transferee the holder: delivery for bearer instruments, endorsement and delivery for order instruments. An endorsement is **in blank** (bare signature), **in full** (“Pay Sneha Kulkarni or order”), **restrictive** (“Pay Sneha Kulkarni only”) or **without recourse** (the endorser excludes personal liability).\n\n**A holder** is entitled in that person’s own name to the instrument and its amount (Section 8). **A holder in due course** (Section 9) also took it for consideration, before the amount became payable, with no sufficient cause to believe the transferor’s title was defective. Such a holder takes free of fraud and similar defects. No title passes through a forged endorsement.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: '**Delivery** completes everything. A note or bill is not made, and an endorsement passes nothing, until the paper is delivered (Section 46). Delivery may be actual, or constructive: to the endorsee’s agent or clerk, or where the endorser holds as the endorsee’s agent. A legal representative cannot finish by delivery an order instrument the deceased endorsed but never delivered (Section 57).\n\n**The bearer bar.** Under Section 31 of the Reserve Bank of India Act, 1934, only the Reserve Bank or the Central Government may issue a promissory note payable to bearer, or a bill payable to bearer on demand. A cheque payable to bearer is allowed.\n\n**Presentment** is showing the paper to the right person at the right time and place. A bill after sight goes for acceptance within a reasonable time, and the drawee may ask for 48 hours (Sections 61 and 63); a note after sight goes for sight (Section 62). For payment: time instruments at maturity (Section 66), instalments on the third day after each date fixed (Section 67), demand instruments within a reasonable time (Section 74). The place is the one named; if none, the place of business or usual residence; failing both, wherever the party is found (Sections 68 to 71). Section 76 lists when presentment is unnecessary.\n\n**Compensation** (Section 117). The holder gets the amount due and the expenses of presenting, noting and protesting, and where no rate is stated Section 80 adds interest at 18% a year from the due date. An endorser who has paid gets the amount paid, 18% a year from the date of payment, and all expenses. Parties at different places settle at the current rate of exchange, and the party entitled may draw a fresh bill at sight or on demand.',
  },
  {
    type: 'steps',
    title: 'Following a dishonoured cheque',
    steps: [
      { title: 'Present it in time', md: `The cheque must be presented within its validity, ${V} from its date for cheques dated from ${longDate(validity.from)}. Section 138 still reads six months or the period of validity, whichever is earlier; the Reserve Bank’s direction makes the shorter period the one that counts. A post-dated cheque is treated as drawn on the date it bears.` },
      { title: 'Demand in writing', md: `Within **${N} days** of receiving the bank’s information, the payee or holder in due course sends a written notice.` },
      { title: 'Wait for the drawer', md: `The drawer has **${P} days** from receiving the notice to pay. A complaint filed before those days end is premature.` },
      { title: 'File the complaint', md: `If the drawer does not pay, the cause of action arises. The complaint is made within **${C}** of that date, before a Metropolitan Magistrate or a Judicial Magistrate of the first class. A court may accept a late complaint for sufficient cause.` },
      { title: 'The outcome', md: 'The drawer faces imprisonment up to 2 years, a fine up to twice the amount of the cheque, or both. It is no defence that the drawer had no reason to expect dishonour (Section 140), and a stop-payment instruction does not by itself take a cheque given for a debt outside the section. The trial court may order interim compensation up to 20% of the cheque, and on appeal at least 20% of the fine or compensation may be ordered to be deposited. The offence can be compounded.' },
    ],
  },
  {
    type: 'example',
    title: 'Counting the time limits',
    md: `Meenakshi Rao’s cheque is returned, and the payee, Harish Patel, learns of it on 4 May 2026. The last date for the notice is ${N} days later: ${fmtDay(4, 'May', N)}. The notice is sent on 12 May and reaches Meenakshi on 15 May. The last day to pay is ${P} days after that: ${fmtDay(15, 'May', P)}. Taking the cause of action as arising on the next day, ${fmtDay(15, 'May', P + 1)}, the last date for a complaint is ${C} later: ${LAST_COMPLAINT} (June has no 31st).`,
    table: {
      head: ['Step', 'Runs from', 'Date'],
      rows: [
        ['Last date for the notice', 'Information from the bank, 4 May 2026', fmtDay(4, 'May', N)],
        ['Last day for the drawer to pay', 'Receipt of the notice, 15 May 2026', fmtDay(15, 'May', P)],
        ['Earliest date for a complaint', 'The day after the days for payment end', fmtDay(15, 'May', P + 1)],
        ['Last date for a complaint', `The cause of action, ${fmtDay(15, 'May', P + 1)}`, LAST_COMPLAINT],
      ],
    },
  },
  { type: 'why', md: 'The offence is built from steps because a returned cheque can be an honest accident. The notice gives the drawer a last chance to pay, so only a drawer who ignores it is punished. Section 141 then stops a company or firm from sheltering the people who ran its business.' },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (id: string, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({ id, conceptId, front, back, example, usualMistake });

const cards: Card[] = [
  card('L20.k01', 'c1', 'Negotiable instrument (Section 13)', 'A promissory note, bill of exchange or cheque payable either to order or to bearer.', 'A cheque payable to Zoya Khan or order is a negotiable instrument.', 'Thinking any money document is negotiable.'),
  card('L20.k02', 'c1', 'Presumptions (Section 118)', 'Until the contrary is proved: consideration, date, time of acceptance, transfer before maturity, order of endorsements, due stamping of a lost instrument, and that the holder is a holder in due course.', 'A holder need not first prove that value was given for a note.', 'Treating a presumption as conclusive.'),
  card('L20.k03', 'c2', 'Promissory note (Section 4)', 'A signed writing, not a bank note or currency note, with an unconditional undertaking by the maker to pay a certain sum of money only to, or to the order of, a certain person. Only the Reserve Bank or the Central Government may issue one payable to bearer.', '“I promise to pay Kunal Bose or order ₹ 50,000” is a note; “I O U ₹ 50,000” is not.', 'Accepting a promise tied to an event that may never happen.'),
  card('L20.k04', 'c2', 'Bill of exchange (Section 5)', 'A signed writing with an unconditional order directing a certain person to pay a certain sum of money only to, or to the order of, a certain person, or to bearer.', 'Three months after date pay Deepa Menon or order ₹ 75,000, addressed to a named drawee.', 'Thinking the drawee is liable before accepting.'),
  card('L20.k05', 'c2', 'Cheque (Section 6)', 'A bill of exchange drawn on a specified banker and not expressed to be payable otherwise than on demand; it includes the electronic image of a truncated cheque and a cheque in electronic form.', 'An order on a shop payable on demand is a bill, not a cheque.', 'Thinking any demand order is a cheque.'),
  card('L20.k06', 'c3', 'Bearer and order instruments (Section 13)', 'Bearer: expressed to be payable to bearer, or the last endorsement is in blank; a cheque with the payee’s name left blank is also treated as bearer. Order: payable to order, or to a particular person with no words barring transfer.', '“Pay Vikram Joshi” with nothing barring transfer is payable to order.', 'Thinking “or order” must be written.'),
  card('L20.k07', 'c3', 'Inland and foreign instruments (Sections 11 and 12)', 'Inland: drawn or made in India, and payable in India or drawn on a person resident in India. Every other instrument is foreign.', 'A bill drawn in Kochi on a resident of Jaipur, payable in Dubai, is inland.', 'Treating payment abroad as enough to make it foreign.'),
  card('L20.k08', 'c3', 'Demand and time instruments (Sections 19 and 21)', 'Payable on demand: no time stated, at sight, on presentment, and all cheques. A time instrument is payable after a stated period.', 'A bill payable at sight is a demand instrument and has no days of grace.', 'Mixing up at sight with after sight.'),
  card('L20.k09', 'c3', 'Ambiguous and inchoate instruments (Sections 17 and 20)', 'Ambiguous: may be treated as a note or a bill, as the holder elects, and is so treated afterwards. Inchoate: a signed, stamped paper left blank may be completed up to the amount the stamp covers.', 'A holder in due course recovers the full amount filled in, within the stamp, even beyond the signer’s authority.', 'Ignoring the limit set by the stamp.'),
  card('L20.k10', 'c4', 'Negotiation (Sections 14, 47, 48)', 'A transfer that makes the transferee the holder: delivery for a bearer instrument, endorsement and delivery for an order instrument.', 'An order bill handed over without a signature is not negotiated.', 'Thinking delivery alone passes an order instrument.'),
  card('L20.k11', 'c4', 'Blank and full endorsement (Section 16)', 'Blank: the bare signature of the endorser. Full: the signature with a direction to pay a specified person or order.', 'A blank endorsement makes an order cheque payable to bearer.', 'Calling “Pay Ritu Sharma” restrictive.'),
  card('L20.k12', 'c4', 'Restrictive and without-recourse endorsements (Sections 50 and 52)', 'Restrictive: words limit or exclude further negotiation, or make the endorsee only an agent. Without recourse: the endorser excludes personal liability, and the instrument stays negotiable.', '“Pay Arjun Nair only” restricts; “Pay Arjun Nair or order, sans recourse” does not.', 'Thinking sans recourse stops negotiation.'),
  card('L20.k13', 'c5', 'Holder (Section 8)', 'A person entitled in that person’s own name to the possession of the instrument and to recover the amount from the parties liable.', 'A finder or a thief holds the paper but is not a holder.', 'Treating possession as entitlement.'),
  card('L20.k14', 'c5', 'Holder in due course (Section 9)', 'A person who, for consideration, became the holder before the amount was payable, with no sufficient cause to believe the transferor’s title was defective.', 'A buyer at full value a month before maturity, with no suspicion, qualifies.', 'Forgetting that a donee or a taker after maturity cannot qualify.'),
  card('L20.k15', 'c5', 'Title through a holder in due course (Sections 53, 58, 59)', 'A person deriving title from a holder in due course has those rights; fraud cannot be set up against a holder in due course; a taker after maturity gets only the transferor’s rights.', 'A donee from a holder in due course can recover from the maker.', 'Thinking forgery is a defect a holder in due course takes free of.'),
  card('L20.k16', 'c6', 'Maturity (Sections 22 to 24)', 'The third day after the term ends, for an instrument not payable on demand. Months run by the calendar, to the same date or the last day of the month; days exclude the first day.', 'A note of 31 January 2026 at one month: 28 February + 3 days = 3 March 2026.', 'Leaving out the days of grace or counting a month as 30 days.'),
  card('L20.k17', 'c6', 'Public holiday (Section 25)', 'If maturity falls on a public holiday, including a Sunday, the instrument is due on the next preceding business day.', 'A bill maturing on a Sunday is due on the Saturday before.', 'Moving the date forward.'),
  card('L20.k18', 'c6', 'Presentment (Sections 61, 64, 66, 76)', 'A bill after sight is presented for acceptance; every instrument is presented for payment, a time instrument at maturity. Without due presentment the other parties are not liable, unless excused.', 'A holder who never presents loses the claim against the endorsers.', 'Thinking a cheque is presented for acceptance.'),
  card('L20.k19', 'c7', 'Section 138: the conditions', `A cheque for a legally enforceable debt or other liability, returned for insufficient funds or as exceeding the arrangement, presented within its validity (${V}; the section itself says six months or the validity, whichever is earlier), demand in writing within ${N} days of the bank’s information, and no payment within ${P} days of receipt of the notice.`, 'A cheque given as a gift cannot lead to an offence.', 'Thinking every returned cheque is an offence.'),
  card('L20.k20', 'c7', 'Section 142: the complaint', `A written complaint by the payee or the holder in due course, within ${C} of the cause of action, before a Metropolitan Magistrate or a Judicial Magistrate of the first class; delay may be excused for sufficient cause.`, 'A complaint before the days for payment end is premature.', 'Filing before the cause of action arises.'),
  card('L20.k21', 'c7', 'Section 141: companies and firms', 'The company, and every person in charge of and responsible to it for its business, are guilty; “company” includes any body corporate, a firm or an association, and a director of a firm means a partner.', 'A director who never ran the business is not caught by the title alone.', 'Thinking only the company can be punished.'),
  card('L20.k22', 'c7', 'Sections 139, 143A, 147 and 148', 'Presumption of a debt for the holder; interim compensation up to 20% of the cheque; every offence compoundable; deposit of at least 20% of the fine or compensation on appeal.', 'On a cheque of ₹ 5,00,000, interim compensation cannot exceed ₹ 1,00,000.', 'Mixing up the ceiling in Section 143A with the floor in Section 148.'),
  card('L20.k23', 'c8', 'Notice of dishonour (Sections 93, 94, 98)', 'Given to every party to be held liable, not to the maker or acceptor; oral or written; not needed where the drawer countermanded payment or the party, knowing the facts, promised unconditionally to pay.', 'An endorser given no notice is discharged.', 'Applying the written-notice rule of Section 138 here.'),
  card('L20.k24', 'c8', 'Compensation (Section 117)', 'The holder gets the amount due and the expenses of presenting, noting and protesting; an endorser who has paid gets the amount paid, interest at 18% a year from payment, and all expenses of dishonour and payment. Where an instrument states no rate, Section 80 gives 18% a year from the due date.', 'An endorser who paid the bill and noting charges claims both with interest from the prior endorser.', 'Leaving out the interest or the noting charges.'),
  card('L20.k25', 'c4', 'Delivery (Sections 46 and 57)', 'Delivery is essential to make an instrument and to negotiate it, and must be voluntary. It may be actual or constructive: to the endorsee’s agent, clerk or servant, or where the endorser holds as the endorsee’s agent. A legal representative cannot negotiate by delivery an order instrument the deceased endorsed but did not deliver.', 'A bill endorsed to Kunal Bose and left in the endorser’s own drawer has not passed to Kunal.', 'Treating the signature as the whole transfer.'),
  card('L20.k26', 'c2', 'Section 31 of the Reserve Bank of India Act, 1934', 'Only the Reserve Bank or the Central Government may issue a promissory note payable to bearer, or a bill payable to bearer on demand. Cheques payable to bearer are allowed.', '“On demand pay Deepa Menon or order” is a valid bill; “On demand pay the bearer” is not.', 'Reading the words of Section 4 or 5 alone.'),
  card('L20.k27', 'c1', 'Reach of the Act', 'Section 13 names notes, bills and cheques. The Act also applies to hundis unless a local usage is contrary, and treasury bills, bearer debentures and similar papers are negotiable by custom or under other enactments.', 'A hundi is governed by the Act where no contrary local usage applies.', 'Thinking the three named instruments are the only negotiable ones.'),
  card('L20.k28', 'c3', 'Foreign instruments: which law (Section 134)', 'Unless otherwise agreed, the maker’s or drawer’s liability follows the law of the place of making, and the acceptor’s and endorser’s liability the law of the place of payment.', 'A bill made where the rate is 15% and payable where it is 6%: the acceptor pays 6%, the drawer 15%.', 'Applying Indian law to every foreign instrument.'),
  card('L20.k29', 'c6', 'Presentment: when (Sections 61 to 63, 66, 67, 74)', 'Bill after sight, for acceptance; note after sight, for sight: within a reasonable time in business hours on a business day. The drawee may ask for 48 hours, exclusive of public holidays. For payment: at maturity for a time instrument, the third day after each date for an instalment, a reasonable time for a demand instrument.', 'A note payable by instalments on the 1st of each month is presented on the 4th.', 'Presenting an instalment on the date fixed.'),
  card('L20.k30', 'c6', 'Presentment: where and to whom (Sections 64, 68 to 73, 75)', 'At the place named, and if “and not elsewhere”, there alone to charge any party; if none, the place of business or usual residence; failing both, in person wherever found. It may go to an agent, a legal representative or an assignee. A cheque must reach the bank before the drawer is prejudiced, and within a reasonable time to charge anyone else. A note on demand with no named place need not be presented to charge the maker.', 'A bill payable only at a named bank is not duly presented at the acceptor’s home.', 'Thinking presentment to the party anywhere is enough.'),
  card('L20.k31', 'c6', 'Presentment unnecessary (Sections 75A, 76, 77)', 'Not needed where the party prevents it, closes the place of payment in business hours, cannot be found, promised to pay regardless, or later paid part or waived it knowing the facts, or where the drawer could suffer no damage. Delay beyond the holder’s control is excused. A banker who negligently deals with a dishonoured bill must compensate the holder.', 'An endorser who pays part after maturity, knowing the note was not presented, cannot rely on non-presentment.', 'Thinking every failure to present is fatal.'),
  card('L20.k32', 'c7', 'Stop payment and post-dated cheques', `A stop-payment instruction does not by itself take a cheque given for a debt outside Section 138, and Section 139 still presumes the debt. A post-dated cheque is treated as drawn on the date it bears, and the ${V} run from that date. Section 140: it is no defence that the drawer had no reason to expect dishonour.`, 'A cheque dated 20 September and handed over in June can be presented up to 20 December.', 'Thinking the drawer escapes by stopping the cheque.'),
  card('L20.k33', 'c8', 'Rate of exchange and fresh bill (Section 117(b), (d), (e))', 'Where the person charged lives elsewhere than the place of payment, or the endorser and the person charged live at different places, the sum is at the current rate of exchange between them. The party entitled may draw a bill at sight or on demand on the party liable, with the dishonoured instrument and any protest.', 'An endorser in Dubai claims from an earlier endorser in Jaipur at the current rate between the two places.', 'Thinking only a suit can recover compensation.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  tf(1, 'c2', 'easy', 'Every cheque is a bill of exchange, but not every bill of exchange is a cheque.', true, 'Section 6 defines a cheque as a bill of exchange drawn on a specified banker and payable only on demand.', 'Thought a cheque is a separate species.', 'A cheque is a kind of bill.', ['How does Section 6 define a cheque?']),
  tf(2, 'c4', 'medium', 'An endorsement that passes only part of the amount due on a bill is invalid for negotiation.', true, 'Section 56 makes an endorsement of part of the amount due invalid for the purpose of negotiation.', 'Treated a bill as divisible.', 'The instrument is negotiated for the whole amount due.', ['Can a bill be split?']),
  tf(3, 'c6', 'medium', 'A bill payable two months after date falling due on a Sunday is payable on the following Monday.', false, 'Section 25 makes it due on the next preceding business day, which here is the Saturday.', 'Moved the date forward.', 'The Act moves it back.', ['Forward or back?'], ['Sundays are public holidays. Every other day is a business day unless the question says otherwise.']),
  mcq(
    4,
    'c3',
    'medium',
    'A bill is drawn in Surat by Nirmala Das on Harish Patel, a resident of Toronto, and is payable in Toronto. Which is correct?',
    [
      ['It is a foreign instrument'],
      ['It is an inland instrument, because it is drawn in India', 'Stopped at the place of drawing.', 'It must also be payable in India or drawn on a person resident in India.', true],
      ['It is an ambiguous instrument', 'Called it ambiguous.', 'Its form is clear; the question concerns its place.'],
      ['It is not a negotiable instrument', 'Thought a bill across borders is not an instrument.', 'A foreign bill is still a negotiable instrument.'],
    ],
    ['b', 'd', 'a', 'c'],
    { hints: ['Apply both limbs of Section 11.'], working: 'Drawn in India, but neither payable in India nor drawn on a resident of India, so it is not inland.', explanation: 'A foreign instrument: Section 12 covers every instrument that is not inland.' },
  ),
  mcq(
    5,
    'c6',
    'medium',
    'A promissory note dated 30 November 2025 is payable three months after date. No public holiday affects it. On what date does it mature?',
    [
      ['3 March 2026'],
      ['28 February 2026', 'Left out the three days of grace.', 'Section 22 adds three days to the end of the term.', true],
      ['2 March 2026', 'Counted the last day of the term as a day of grace.', 'The three days follow the end of the term.'],
      ['5 March 2026', 'Carried the missing days into March.', 'Section 23 stops at the last day of February.'],
    ],
    ['d', 'b', 'a', 'c'],
    { conventions: ['No public holiday affects the due date in this question.'], hints: ['February 2026 has no 30th.', 'Then add the days of grace.'], working: 'Term ends on the last day of February, 28 February 2026; + 3 days = 3 March 2026.', explanation: 'Under Section 23 the term ends on 28 February 2026, and three days of grace give 3 March 2026.' },
  ),
  mcq(
    6,
    'c7',
    'medium',
    'Gurpreet Singh’s cheque in favour of Sneha Kulkarni was returned, and Sneha received the bank’s information on 2 June 2026. The notice reached Gurpreet on 20 June 2026, and Gurpreet did not pay. What is the earliest date on which Sneha can file a complaint?',
    [
      [fmtDay(20, 'June', P + 1)],
      [fmtDay(20, 'June', P), 'Filed on the last day allowed for payment.', 'The offence is complete only when those days have ended.', true],
      ['21 June 2026', 'Did not wait for the days allowed for payment.', `The drawer has ${P} days to pay after receiving the notice.`],
      [fmtDay(2, 'June', N), 'Took the last date for the notice.', 'That date closes the notice step, not the waiting period.'],
    ],
    ['b', 'a', 'd', 'c'],
    { conventions: [PERIODS, COUNTING, CAUSE_DAY], hints: ['When can the drawer no longer pay in time?'], working: `20 June 2026 + ${P} days is the last day to pay; the cause of action arises on the next day.`, explanation: 'A complaint can be filed from the day after the days allowed for payment end.' },
  ),
  mcq(
    7,
    'c8',
    'medium',
    'Sneha Kulkarni, an endorser, paid the holder of a dishonoured bill. Which of these can Sneha recover from an earlier endorser who is liable?',
    [
      ['The amount paid, interest on it from the date of payment, and all expenses caused by the dishonour and payment'],
      ['Only the amount of the bill', 'Left out interest and expenses.', 'Section 117(c) allows both.', true],
      ['The amount paid, but no interest', 'Left out the interest.', 'Section 117(c) adds interest from the date of payment.'],
      ['Twice the amount of the bill', 'Applied the fine under Section 138.', 'That limit belongs to the offence, and to cheques.'],
    ],
    ['c', 'a', 'd', 'b'],
    { conventions: ['Section 117(c): interest at 18% a year.'], hints: ['What did the endorser lose?'], working: 'Section 117(c): the amount paid, with interest, and all expenses.', explanation: 'All three heads are recoverable under Section 117(c).' },
  ),
  long(
    8,
    'c7',
    'Sahyadri Polymers Private Limited gave Lakshmi Iyer a cheque of ₹ 3,40,000 for goods supplied. The cheque was returned for insufficient funds. Lakshmi sent a written notice in time, which the company received on 10 August 2026. The company did not pay. Lakshmi wants to proceed against Zoya Khan, a director who ran the company’s day-to-day business, and Anil Mehta, a director who has never taken part in the business.\n\n(a) Can Zoya Khan be proceeded against?\n(b) What would be your answer if the proceeding were against Anil Mehta, other facts being the same?',
    [
      'Section 141 makes the company, and every person who, when the offence was committed, was in charge of and responsible to the company for the conduct of its business, guilty of the offence under Section 138; such a person is not liable if the offence was committed without that person’s knowledge or despite all due diligence.',
      'Zoya Khan ran the day-to-day business, so Zoya was in charge of and responsible for it when the offence was committed.',
      'Zoya Khan can be proceeded against along with the company.',
      'Section 141 turns on being in charge of the business; holding the post of director is not enough, and Anil Mehta never took part in the business.',
      'Anil Mehta could not be proceeded against merely as a director.',
    ],
    ['Who was in charge of the business?', 'Does the title of director alone decide it?'],
    [PERIODS, COUNTING, CAUSE_DAY],
  ),
  long(
    9,
    'c5',
    'Vikram Joshi drew a cheque of ₹ 90,000 payable to bearer in favour of Deepa Menon. A thief stole it from Deepa and sold it for full value to Harish Patel, who took it before it was presented and had no cause to doubt the thief’s title.\n\n(a) Can Harish Patel recover from Vikram Joshi?\n(b) What would be your answer if the cheque had been payable to Deepa Menon or order and the thief had forged Deepa’s endorsement, other facts being the same?',
    [
      'Section 9 makes a holder in due course of one who took for consideration, before the amount became payable, with no sufficient cause to believe the transferor’s title was defective; under Section 58 a defect such as theft cannot be set up against a holder in due course. A forged endorsement passes no title at all.',
      'The cheque was payable to bearer, so it passed by delivery. Harish gave full value, before presentment, with no cause to doubt, so Harish is a holder in due course.',
      'Harish Patel can recover from Vikram Joshi.',
      'An order cheque needs a genuine endorsement. A forged endorsement is a nullity, so Harish never became a holder.',
      'Harish Patel could not recover from Vikram Joshi.',
    ],
    ['Does the cheque pass by delivery alone?', 'What is the difference between a defect in title and a forgery?'],
  ),
  long(
    10,
    'c4',
    'Ritu Sharma, the payee of a cheque of ₹ 1,60,000, signed an endorsement in favour of Arjun Nair and locked the cheque in Ritu’s own cupboard. Ritu died a week later. Sneha Kulkarni, Ritu’s legal representative, found the cheque and handed it to Arjun.\n\n(a) Has Arjun Nair become the holder of the cheque?\n(b) What would be your answer if Ritu, before dying, had handed the cheque to Arjun’s clerk at Arjun’s office, to keep for Arjun, other facts being the same?',
    [
      'Section 48 requires endorsement and delivery for an instrument payable to order, and Section 46 requires a voluntary delivery, actual or constructive. Under Section 57 a legal representative cannot negotiate by delivery only an instrument payable to order that the deceased endorsed but did not deliver.',
      'Ritu endorsed the cheque but kept it, so there was no delivery. Sneha’s handing it over cannot complete the negotiation.',
      'Arjun Nair has not become the holder.',
      'Delivery to the endorsee’s clerk, on the endorsee’s behalf, is constructive delivery under Section 46, and it was made by Ritu personally.',
      'Arjun Nair would have become the holder.',
    ],
    ['Was the endorsement followed by delivery?', 'Who may deliver, and to whom?'],
  ),
  long(
    11,
    'c7',
    'Kunal Bose owed Nirmala Das ₹ 2,75,000 and gave Nirmala a cheque for it. Before it was presented, Kunal quarrelled with Nirmala and told the bank to stop payment. The bank returned the cheque unpaid. Nirmala gave notice in writing in time, and Kunal did not pay.\n\n(a) Can Kunal Bose be charged under Section 138?\n(b) What would be your answer if the cheque had been a wedding gift to Nirmala Das, other facts being the same?',
    [
      'Section 138 makes the drawer of a cheque given for a legally enforceable debt or other liability guilty if the cheque is returned unpaid and the drawer fails to pay after a written demand. Section 139 presumes that the holder received the cheque for a debt, until the contrary is proved, and Section 140 bars the defence that the drawer had no reason to expect dishonour.',
      'The cheque was given for a debt. A stop-payment instruction does not by itself take it outside Section 138, and Kunal did not pay after notice.',
      'Kunal Bose can be charged under Section 138.',
      'A gift is not a legally enforceable debt or other liability, so the Explanation to Section 138 is not met, and the facts rebut the presumption in Section 139.',
      'Kunal Bose could not be charged under Section 138.',
    ],
    ['Was the cheque for a debt?', 'Does stopping payment end the matter?'],
    [PERIODS],
  ),
];

function fmtDay(d: number, month: string, plus: number): string {
  const i = MONTHS.indexOf(month);
  const t = new Date(Date.UTC(2026, i, d + plus));
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
}

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: paper that passes like cash'),
  cardsLevel(T, 2, 'Cards: instruments, holders and dishonour'),
  questionLevel(T, 3, 'recognition', 'The three instruments', 10, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1) }),
  questionLevel(T, 4, 'practice', 'Classes and endorsements', 8, 0.7, { kinds: ['tf', 'mcq', 'set'], difficulty: ['easy', 'medium'], conceptIds: ['c2', 'c3', 'c4'], handwrittenIds: hw(2, 4) }),
  questionLevel(T, 5, 'guided', 'Holder in due course', 6, 0.7, { templateIds: ['L20.mcq-holder-in-due-course', 'L20.mcq-feature', 'L20.tf-negotiation', 'L20.tf-nature'] }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Maturity and presentment', 6, 0.7, { templateIds: ['L20.mcq-maturity-months', 'L20.mcq-maturity-term', 'L20.mcq-maturity-holiday', 'L20.tf-presentment', 'L20.mcq-presentment'], handwrittenIds: hw(3, 5) }),
  questionLevel(T, 7, 'medium', 'Dishonour and compensation', 6, 0.7, { templateIds: ['L20.mcq-s138-timeline', 'L20.mcq-s138-applies', 'L20.tf-s138', 'L20.num-s138-sums', 'L20.mcq-notice-of-dishonour', 'L20.num-compensation', 'L20.mcq-compensation-rules'], handwrittenIds: hw(6, 7) }),
  questionLevel(T, 8, 'complex', 'A cheque case', 3, 0.7, { kinds: ['set'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'mcq', 'set'], difficulty: ['easy', 'medium', 'complex'] }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq', 'numeric'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 11, 'long', 'Exam-length answers', 5, 0.6, { kinds: ['long'], difficulty: ['complex'], handwrittenIds: hw(8, 9, 10, 11) }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Negotiable instrument', definition: 'A promissory note, bill of exchange or cheque payable either to order or to bearer.' },
  { term: 'Maker', definition: 'The person who signs a promissory note and promises to pay.' },
  { term: 'Drawer', definition: 'The person who signs a bill or cheque ordering payment.' },
  { term: 'Drawee', definition: 'The person directed to pay a bill or cheque.' },
  { term: 'Acceptor', definition: 'The drawee of a bill who has signed an assent to the order.' },
  { term: 'Payee', definition: 'The person to whom, or to whose order, the money is to be paid.' },
  { term: 'Holder', definition: 'A person entitled in that person’s own name to possess the instrument and recover its amount.' },
  { term: 'Holder in due course', definition: 'A holder who took for consideration, before the amount became payable, with no sufficient cause to doubt the transferor’s title.' },
  { term: 'Negotiation', definition: 'A transfer of an instrument that makes the transferee its holder.' },
  { term: 'Endorsement', definition: 'A signature on the instrument, or on a paper attached to it, made for the purpose of negotiation.' },
  { term: 'Allonge', definition: 'A slip of paper attached to an instrument to carry endorsements.' },
  { term: 'Ambiguous instrument', definition: 'An instrument that may be treated either as a note or as a bill, as the holder elects.' },
  { term: 'Inchoate instrument', definition: 'A signed and delivered stamped paper left blank or incomplete, which the holder may complete up to the amount of the stamp.' },
  { term: 'Days of grace', definition: 'The three days added to the term of an instrument not payable on demand, at sight or on presentment.' },
  { term: 'Maturity', definition: 'The date on which an instrument falls due.' },
  { term: 'Presentment', definition: 'Showing the instrument to the party who must accept or pay it.' },
  { term: 'Dishonour', definition: 'Refusal or failure to accept or to pay an instrument duly presented.' },
  { term: 'Noting', definition: 'A notary’s record on a dishonoured instrument of the fact and date of dishonour.' },
  { term: 'Cause of action', definition: 'The set of facts that gives the right to complain; under Section 138 it arises when the drawer fails to pay in the time allowed.' },
  { term: 'Constructive delivery', definition: 'Delivery with no change of hands to the endorsee: to the endorsee’s agent, clerk or servant, or where the endorser holds as the endorsee’s agent.' },
  { term: 'Drawee in case of need', definition: 'A person named in a bill or an endorsement, besides the drawee, to be resorted to in case of need.' },
  { term: 'Banker', definition: 'Under Section 3, any person acting as a banker and any post office savings bank.' },
  { term: 'Hundi', definition: 'An indigenous instrument in an oriental language, governed by the Act unless a local usage is contrary.' },
  { term: 'Compounding', definition: 'Settling an offence between the parties, with the effect of ending the proceedings.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U7',
    unitTitle: 'The Negotiable Instruments Act, 1881',
    title: 'Negotiable Instruments Act, 1881',
    summary:
      'Promissory notes, bills of exchange and cheques; bearer, order, inland, foreign, demand, time, ambiguous and inchoate instruments; negotiation, delivery and endorsement; holder and holder in due course; presentment and maturity; dishonour of cheques under Sections 138 to 142; notice of dishonour and rules of compensation.',
    order: 20,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
