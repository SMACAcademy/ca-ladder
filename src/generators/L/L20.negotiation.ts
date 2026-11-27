/**
 * L20 negotiation and endorsement (c4), and holder and holder in due course (c5). The matching set reads
 * each endorsement back by its own wording; the banks are checked against key tables.
 */
import type { McqQuestion, OptionId, SetQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, TOPIC, bankLong, bankMcq, bankTf, err, fill, mcqOk, meta, optionText, pickVars, sumOf, type Body, type LongScenario, type McqScenario, type TfEntry } from './L20.shared';

// ---------------------------------------------------------------- c4: match the endorsement

const BLANK = 'Endorsement in blank';
const FULL = 'Endorsement in full';
const RESTRICTIVE = 'Restrictive endorsement';
const NO_RECOURSE = 'Endorsement excluding the endorser’s liability';
const TYPES = [BLANK, FULL, RESTRICTIVE, NO_RECOURSE] as const;
type EndType = (typeof TYPES)[number];

const WORDINGS: Record<EndType, string[]> = {
  [BLANK]: ['{p} signs on the back of the bill and writes nothing else.', '{p} signs an allonge attached to the bill and writes nothing else.'],
  [FULL]: ['“Pay {q} or order.” Signed, {p}.', '“Pay to the order of {q}.” Signed, {p}.', '“Pay {q}.” Signed, {p}.'],
  [RESTRICTIVE]: ['“Pay {q} only.” Signed, {p}.', '“Pay {q} for the account of {r}.” Signed, {p}.', '“The within must be credited to {q}.” Signed, {p}.'],
  [NO_RECOURSE]: ['“Pay {q} or order, without recourse to me.” Signed, {p}.', '“Pay {q} or order, sans recourse.” Signed, {p}.'],
};

/** The type of an endorsement, read from its wording (independent of the table above). */
function typeOfWording(text: string): EndType | undefined {
  if (/without recourse|sans recourse/.test(text)) return NO_RECOURSE;
  if (/only\.”|for the account of|must be credited/.test(text)) return RESTRICTIVE;
  if (/“Pay /.test(text)) return FULL;
  if (/writes nothing else/.test(text)) return BLANK;
  return undefined;
}

const TYPE_RULE: Record<EndType, string> = {
  [BLANK]: 'Section 16: a bare signature with no direction to pay anyone is in blank, and under Section 54 it makes the instrument payable to bearer.',
  [FULL]: 'Section 16: a signature with a direction to pay a specified person is in full.',
  [RESTRICTIVE]: 'Section 50: words that limit or exclude further negotiation, or make the endorsee only an agent, restrict the endorsement.',
  [NO_RECOURSE]: 'Section 52: an endorser may exclude personal liability by express words, such as without recourse.',
};

const TYPE_CONFUSED: Record<EndType, EndType> = { [BLANK]: FULL, [FULL]: RESTRICTIVE, [RESTRICTIVE]: FULL, [NO_RECOURSE]: RESTRICTIVE };

const MATCH_ID = 'L20.set-match-endorsement';
const MATCH_VERSION = 2;
const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

export const setMatchEndorsementTemplate: Template<SetQuestion> = {
  ...meta(MATCH_ID, 'c4', 'set', 'medium', 4, MATCH_VERSION),
  generate(rng, ctx): Body<SetQuestion> {
    const v = pickVars(rng);
    const order = rng.shuffle(TYPES);
    const options = TYPES.map((t, i) => ({ id: IDS[i] as OptionId, text: t }));
    const items: McqQuestion[] = order.map((t, n) => ({
      id: `gen:${MATCH_ID}:${MATCH_VERSION}:${ctx.seed}#${n + 1}`,
      templateId: MATCH_ID,
      topicId: TOPIC,
      conceptId: 'c4',
      kind: 'mcq',
      difficulty: 'medium',
      marks: 1,
      prompt: { text: `(${String.fromCharCode(97 + n)}) ${fill(rng.pick(WORDINGS[t]), v)}` },
      conventions: [ACT],
      hints: [],
      working: [],
      explanation: `${t}. ${TYPE_RULE[t]}`,
      options,
      answer: IDS[TYPES.indexOf(t)] as OptionId,
      errors: TYPES.filter((o) => o !== t).map((o) => {
        const e = { value: IDS[TYPES.indexOf(o)] as OptionId, mistake: `Called it: ${o}.`, why: TYPE_RULE[t] };
        return o === TYPE_CONFUSED[t] ? { ...e, key: true as const } : e;
      }),
    }));
    return {
      prompt: { text: `Match each endorsement in parts (a) to (d) with its type. Each type is used once:\n${TYPES.join('; ')}.` },
      conventions: [ACT],
      hints: ['No words at all means blank; a plain direction to pay means full.', 'Words that limit further transfer restrict it; words about recourse deal with the endorser’s liability.'],
      working: order.map((t, n) => ({ title: `Part (${String.fromCharCode(97 + n)})`, text: `${t}. ${TYPE_RULE[t]}` })),
      explanation: 'Read the words: a bare signature is in blank, a direction to pay is in full, limiting words restrict, and without recourse excludes the endorser’s liability.',
      items,
    };
  },
  verify(q) {
    const answers = q.items.map((item) => (item.kind === 'mcq' ? optionText(item, item.answer) : ''));
    return (
      q.conventions[0] === ACT &&
      q.items.length === 4 &&
      new Set(answers).size === 4 &&
      q.items.every((item) => {
        if (item.kind !== 'mcq') return false;
        const expected = typeOfWording(item.prompt.text);
        return expected !== undefined && mcqOk(item, expected);
      }) &&
      sumOf(q.items.map((item) => item.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c4: true or false

const NEGOTIATION_STATEMENTS: TfEntry[] = [
  {
    id: 'bearer-delivery',
    text: 'A cheque payable to bearer is negotiated by delivery alone.',
    answer: true,
    reason: 'Section 47 makes an instrument payable to bearer negotiable by delivery.',
    mistake: 'Thought every transfer needs an endorsement.',
    why: 'Only an order instrument needs endorsement as well as delivery.',
  },
  {
    id: 'convert',
    text: 'The holder of a bill endorsed in blank may write above the endorser’s signature a direction to pay {q}, without becoming liable as an endorser.',
    answer: true,
    reason: 'Section 49 lets the holder turn a blank endorsement into one in full, without taking on an endorser’s liability.',
    mistake: 'Thought such a holder becomes an endorser.',
    why: 'The holder signs nothing, so no endorser’s liability arises.',
  },
  {
    id: 'after-maturity',
    text: 'An instrument may be negotiated after maturity, until it has been paid or satisfied by the party primarily liable.',
    answer: true,
    reason: 'Section 60 allows negotiation until payment or satisfaction by the maker, drawee or acceptor at or after maturity.',
    mistake: 'Thought negotiation ends at maturity.',
    why: 'Maturity limits the taker’s rights, not the power to negotiate.',
  },
  {
    id: 'endorser-liable',
    text: 'An endorser is liable to later holders unless the endorsement excludes that liability.',
    answer: true,
    reason: 'An endorser undertakes to pay on dishonour, unless Section 52 words exclude or limit that liability.',
    mistake: 'Thought an endorser drops out once the instrument is passed on.',
    why: 'Endorsers stay liable to later holders.',
  },
  {
    id: 'part',
    text: 'The holder of a bill of {amt2} may endorse half of it to {q} and keep the other half.',
    answer: false,
    reason: 'Section 56 makes an endorsement of only part of the amount due invalid for negotiation.',
    mistake: 'Treated an instrument as divisible.',
    why: 'The instrument must be negotiated for the whole amount due.',
  },
  {
    id: 'order-delivery',
    text: 'A bill payable to {q} or order is negotiated when {q} hands it to {r}, without signing it.',
    answer: false,
    reason: 'Section 48 requires endorsement and delivery for an instrument payable to order.',
    mistake: 'Treated an order instrument like a bearer instrument.',
    why: 'Delivery alone passes a bearer instrument only.',
  },
  {
    id: 'sans-stops',
    text: 'An endorsement “without recourse” stops the instrument from being negotiated further.',
    answer: false,
    reason: 'Section 52 words exclude only the endorser’s own liability; the instrument stays negotiable.',
    mistake: 'Took a limit on liability for a limit on transfer.',
    why: 'A restrictive endorsement limits transfer; this one limits liability.',
  },
  {
    id: 'blank-order',
    text: 'After an endorsement in blank, a bill can be passed on only by a further endorsement.',
    answer: false,
    reason: 'Section 54 makes an instrument endorsed in blank payable to bearer, so it passes by delivery.',
    mistake: 'Thought a once-order instrument always needs endorsement.',
    why: 'The last endorsement in blank makes it payable to bearer.',
  },
];

NEGOTIATION_STATEMENTS.push(
  {
    id: 'constructive',
    text: 'Delivery of a bill to the clerk of {q}, to hold on {q}’s behalf, can complete a negotiation to {q}.',
    answer: true,
    reason: 'Section 46 accepts constructive delivery, as where the instrument is delivered to the agent, clerk or servant of the endorsee on the endorsee’s behalf.',
    mistake: 'Thought only physical delivery to the endorsee counts.',
    why: 'Delivery may be actual or constructive.',
  },
  {
    id: 'no-delivery',
    text: 'A signed endorsement in favour of {q} passes the bill to {q} even though the endorser keeps the bill.',
    answer: false,
    reason: 'Section 46 makes delivery essential: until the instrument is delivered, the contract on it is incomplete and revocable, and nothing passes to the endorsee.',
    mistake: 'Treated the signature as the whole transfer.',
    why: 'Endorsement must be followed by delivery.',
  },
);

const NEGOTIATION_VERDICTS: Record<string, boolean> = {
  constructive: true,
  'no-delivery': false,
  'bearer-delivery': true,
  convert: true,
  'after-maturity': true,
  'endorser-liable': true,
  part: false,
  'order-delivery': false,
  'sans-stops': false,
  'blank-order': false,
};

export const tfNegotiationTemplate: Template<TfQuestion> = bankTf({
  id: 'L20.tf-negotiation',
  conceptId: 'c4',
  difficulty: 'easy',
  entries: NEGOTIATION_STATEMENTS,
  key: NEGOTIATION_VERDICTS,
  version: 2,
  hints: ['Bearer: delivery. Order: endorsement and delivery.'],
});

// ---------------------------------------------------------------- c4: delivery

const DELIVERY_SCENARIOS: McqScenario[] = [
  {
    id: 'kept',
    text: '{p}, the payee of a cheque of {amt}, endorsed it in favour of {q} and put it in {p}’s own desk. {p} died, and {q} later came across the cheque while helping to clear the desk.',
    answer: 'No, because the endorsement was never followed by delivery',
    wrong: [
      err('Yes, because the endorsement named {q}', 'Treated the signature as the whole transfer.', 'Section 48 needs endorsement and delivery.', true),
      err('Yes, because {q} now has the cheque in hand', 'Treated finding it as delivery.', 'Delivery must be a voluntary act of the endorser or the endorser’s authorised person.'),
      err('Yes, because the death of {p} completed the transfer', 'Thought death completes it.', 'Death does not supply the missing delivery.'),
    ],
    rule: 'Section 46: delivery is essential and must be voluntary, so an endorsement kept back by the endorser passes nothing.',
  },
  {
    id: 'representative',
    text: '{p} endorsed a bill of {amt} in favour of {q}, but died before handing it over. {r}, the legal representative of {p}, then handed the bill to {q}.',
    answer: 'No, because a legal representative cannot complete by delivery alone an endorsement the deceased did not deliver',
    wrong: [
      err('Yes, because a legal representative steps into the deceased’s shoes for all purposes', 'Treated the representative as the deceased.', 'Section 57 bars negotiation by delivery only in this case.', true),
      err('Yes, because the bill was already endorsed', 'Stopped at the endorsement.', 'The endorsement was never delivered.'),
      err('Yes, because delivery by any person is enough', 'Thought anyone can deliver.', 'Delivery must be by the party or a person authorised by that party.'),
    ],
    rule: 'Section 57: the legal representative of a deceased person cannot negotiate by delivery only an instrument payable to order, endorsed by the deceased but not delivered.',
  },
  {
    id: 'clerk',
    text: '{p} endorsed a note of {amt} in favour of {q} and handed it to {q}’s clerk at {q}’s office, to hold for {q}. {q} was away at the time.',
    answer: 'Yes, because delivery to the endorsee’s clerk is constructive delivery',
    wrong: [
      err('No, because {q} did not take it in hand', 'Required actual delivery.', 'Delivery may be actual or constructive.', true),
      err('No, because a clerk cannot hold an instrument', 'Thought a clerk cannot act.', 'Section 46 names the agent, clerk or servant of the endorsee.'),
      err('No, because delivery needs a written receipt', 'Thought a receipt is needed.', 'The Act needs no receipt.'),
    ],
    rule: 'Section 46: delivery may be constructive, as when the instrument is delivered to the agent, clerk or servant of the endorsee on the endorsee’s behalf.',
  },
  {
    id: 'holds-as-agent',
    text: '{p} endorsed a bill of {amt} in favour of {q}. At {q}’s request, {p} agreed in writing to keep it in {p}’s safe as {q}’s agent until {q} asked for it.',
    answer: 'Yes, because an endorser who holds as the endorsee’s agent has made constructive delivery',
    wrong: [
      err('No, because the bill never left {p}’s safe', 'Required the paper to move.', 'Constructive delivery needs no physical movement.', true),
      err('No, because an endorser can never be an agent of the endorsee', 'Thought the roles cannot combine.', 'Section 46 accepts it.'),
      err('No, because a safe is not a place of delivery', 'Looked at the place.', 'The capacity in which the bill is held decides it.'),
    ],
    rule: 'Section 46: there is constructive delivery where the endorser, after endorsing, holds the instrument as agent of the endorsee.',
  },
  {
    id: 'half',
    text: '{p} made a promissory note of {amt} in favour of {q}. For safety in the post, {p} cut the note in two and sent {q} one half. {p} then changed {p}’s mind and refused to send the other half.',
    answer: 'No, because delivery of half is not delivery of the note',
    wrong: [
      err('Yes, because sending half shows the intention to deliver the whole', 'Treated half as constructive delivery.', 'Delivery refers to the whole instrument.', true),
      err('Yes, because the note was complete once signed', 'Thought signing completes it.', 'Making is completed by delivery.'),
      err('Yes, because {q} holds enough to identify the note', 'Looked for identification.', 'Identifying the note is not delivering it.'),
    ],
    rule: 'Section 46: making is completed by delivery of the instrument, and sending part of it is not delivery of the whole, so {p} may refuse.',
  },
  {
    id: 'condition',
    text: '{p} handed {q} a bearer cheque of {amt} on the condition that it was not to take effect unless the goods {p} had ordered arrived by a stated date. The goods did not arrive, and {q} still holds the cheque.',
    answer: 'No, because an instrument delivered on a condition does not pass unless the condition happens',
    wrong: [
      err('Yes, because a bearer cheque passes by delivery alone', 'Forgot the exception.', 'Section 47 excepts delivery on a condition, as between these parties.', true),
      err('Yes, because the condition is not written on the cheque', 'Thought the condition must be written.', 'Section 46 lets the condition be shown between the immediate parties.'),
      err('Yes, because {q} is the holder of a bearer cheque', 'Stopped at possession.', 'Property in it did not pass.'),
    ],
    rule: 'Sections 46 and 47: an instrument delivered on a condition is not negotiated unless the event happens, except in the hands of a holder for value without notice of the condition.',
  },
];

const DELIVERY_KEY: Record<string, string> = {
  kept: 'No, because the endorsement was never followed by delivery',
  representative: 'No, because a legal representative cannot complete by delivery alone an endorsement the deceased did not deliver',
  clerk: 'Yes, because delivery to the endorsee’s clerk is constructive delivery',
  'holds-as-agent': 'Yes, because an endorser who holds as the endorsee’s agent has made constructive delivery',
  half: 'No, because delivery of half is not delivery of the note',
  condition: 'No, because an instrument delivered on a condition does not pass unless the condition happens',
};

export const mcqDeliveryTemplate = bankMcq({
  id: 'L20.mcq-delivery',
  conceptId: 'c4',
  difficulty: 'medium',
  ask: 'Has there been an effective delivery of the instrument?',
  scenarios: DELIVERY_SCENARIOS,
  key: DELIVERY_KEY,
  hints: ['Was the delivery voluntary, and by the right person?', 'Delivery may be actual or constructive, and may be conditional.'],
});

// ---------------------------------------------------------------- c5: holder in due course

const HDC_SCENARIOS: McqScenario[] = [
  {
    id: 'good',
    text: '{q} bought a bill of {amt} from {p} at its full value, one month before it fell due. {q} had no reason to doubt {p}’s title, though {p} had in fact got the bill by fraud.',
    answer: 'Yes, because {q} took it for value, before it was due and with no reason to doubt the title',
    wrong: [
      err('No, because {p} got the bill by fraud', 'Let the transferor’s fraud defeat the transferee.', 'That is the very defect a holder in due course takes free of.', true),
      err('No, because {q} did not deal with the acceptor', 'Looked for a dealing with the acceptor.', 'Section 9 asks about how the holder took it, not whom the holder dealt with.'),
      err('No, because a bill cannot pass by sale', 'Thought a bill cannot be sold.', 'A bill may be negotiated for value.'),
    ],
    rule: 'Section 9 asks for three things: consideration, before the amount became payable, and no sufficient cause to believe the transferor’s title was defective.',
  },
  {
    id: 'overdue',
    text: '{q} bought a bill of {amt} from {p} at its full value, two weeks after it had fallen due. {q} had no reason to doubt {p}’s title.',
    answer: 'No, because {q} took it after the amount had become payable',
    wrong: [
      err('Yes, because {q} paid full value in good faith', 'Forgot the time test.', 'Section 9 also needs the instrument to be taken before the amount became payable.', true),
      err('Yes, because an instrument can be negotiated after maturity', 'Mixed up negotiating with holding in due course.', 'It can be negotiated, but the taker is not a holder in due course.'),
      err('Yes, because {q} is now the holder', 'Treated every holder as a holder in due course.', 'A holder in due course must meet all the tests in Section 9.'),
    ],
    rule: 'Section 9 requires the instrument to be taken before the amount became payable; under Section 59 a taker after maturity gets only the transferor’s rights.',
  },
  {
    id: 'gift',
    text: '{p}, the holder of a cheque of {amt}, gave it to {q} as a birthday gift by endorsing and delivering it. {q} paid nothing.',
    answer: 'No, because {q} gave no consideration',
    wrong: [
      err('Yes, because the endorsement and delivery were valid', 'Stopped at the valid transfer.', 'The transfer makes {q} a holder, not a holder in due course.', true),
      err('Yes, because love and affection count as consideration', 'Treated a gift as made for value.', 'Section 9 requires the instrument to be taken for consideration.'),
      err('Yes, because consideration is presumed', 'Relied on the presumption when the facts rebut it.', 'The facts show that nothing was paid.'),
    ],
    rule: 'Section 9 requires the instrument to be taken for consideration; a donee is a holder but not a holder in due course.',
  },
  {
    id: 'knew',
    text: '{q} bought a bill of {amt} from {p} before it fell due, at its full value, knowing that {p} had stolen it from {r}.',
    answer: 'No, because {q} had reason to believe {p}’s title was defective',
    wrong: [
      err('Yes, because {q} paid full value before the due date', 'Forgot the good-faith test.', 'All three tests in Section 9 must be met.', true),
      err('Yes, because a bill passes free of defects', 'Stretched the protection.', 'Only a taker without cause to doubt the title takes free of defects.'),
      err('Yes, because the theft was against {r}, not {q}', 'Looked at who was wronged.', 'The test is what {q} had cause to believe.'),
    ],
    rule: 'Section 9 protects only a taker with no sufficient cause to believe that the transferor’s title was defective.',
  },
  {
    id: 'forged',
    text: 'A bill payable to {r} or order was stolen from {r}. The thief forged {r}’s endorsement and sold the bill to {q}, who paid full value before the due date and suspected nothing.',
    answer: 'No, because no title passes through a forged endorsement',
    wrong: [
      err('Yes, because {q} met every test in Section 9', 'Stopped at the three tests.', 'An order instrument needs a genuine endorsement before anyone can become its holder.', true),
      err('Yes, because forgery is only a defect in title', 'Treated forgery like fraud.', 'A defect passes a voidable title; forgery passes none.'),
      err('Yes, because {q} is protected as a buyer in good faith', 'Applied the rule for goods.', 'Good faith cannot create the missing endorsement.'),
    ],
    rule: 'A forged endorsement is a nullity, so {q} never became a holder, and only a holder can be a holder in due course.',
  },
  {
    id: 'finder',
    text: '{q} found a cheque of {amt} payable to bearer lying in a car park and kept it.',
    answer: 'No, because a finder is not entitled to the cheque in the finder’s own name',
    wrong: [
      err('Yes, because a bearer cheque belongs to the person holding it', 'Treated possession as entitlement.', 'Section 8 requires entitlement in one’s own name, not mere possession.', true),
      err('Yes, because it passes by delivery', 'Treated finding as delivery.', 'Nobody delivered the cheque to {q}.'),
      err('Yes, because {q} had no reason to doubt it', 'Assumed good faith is enough.', '{q} also gave no consideration.'),
    ],
    rule: 'Section 8 makes a holder only a person entitled in that person’s own name to possess the instrument; a finder is not, and gave no consideration either.',
  },
];

const HDC_KEY: Record<string, string> = {
  good: 'Yes, because {q} took it for value, before it was due and with no reason to doubt the title',
  overdue: 'No, because {q} took it after the amount had become payable',
  gift: 'No, because {q} gave no consideration',
  knew: 'No, because {q} had reason to believe {p}’s title was defective',
  forged: 'No, because no title passes through a forged endorsement',
  finder: 'No, because a finder is not entitled to the cheque in the finder’s own name',
};

export const mcqHolderTemplate = bankMcq({
  id: 'L20.mcq-holder-in-due-course',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: 'Is the person who took the instrument a holder in due course?',
  scenarios: HDC_SCENARIOS,
  key: HDC_KEY,
  hints: ['Is the person a holder at all?', 'Then test consideration, time and good faith.'],
});

const PROVISION = 'Section 9 makes a holder in due course of one who, for consideration, became the holder before the amount became payable, with no sufficient cause to believe the transferor’s title was defective. Under Section 58 fraud or a similar defect cannot be set up against a holder in due course, and under Section 59 a taker after maturity gets only the transferor’s rights.';

const LONG_SCENARIOS: LongScenario[] = [
  {
    id: 'fraud',
    text: '{p} signed a promissory note of {amt}, payable three months after date, in favour of {q}, who obtained it by fraud. Before the due date {q} endorsed it to {r} for full value. {r} knew nothing of the fraud. At maturity {p} refuses to pay, pleading the fraud.\n\n(a) Can {r} recover from {p}?\n(b) What would be your answer if {r} had known of the fraud when taking the note, other facts being the same?',
    steps: [
      PROVISION,
      '{r} gave full value, took the note before it fell due and had no cause to doubt {q}’s title, so {r} is a holder in due course, and {p} cannot set up the fraud.',
      '{r} can recover {amt} from {p}.',
      'A taker who knows of the fraud has cause to believe the title is defective, so the third test in Section 9 fails, and the fraud can be set up under Section 58.',
      '{r} could not recover from {p}.',
    ],
  },
  {
    id: 'overdue',
    text: '{p} accepted a bill of {amt} drawn by {q} after {q} had misled {p} about the goods supplied. Ten days after the bill fell due, {q} endorsed it to {r} for full value. {r} knew nothing of what had happened. {p} refuses to pay {r}.\n\n(a) Can {r} recover from {p}?\n(b) What would be your answer if {r} had taken the bill ten days before it fell due, other facts being the same?',
    steps: [
      PROVISION,
      '{r} took the bill after the amount had become payable, so {r} is not a holder in due course, and gets only {q}’s rights, which are subject to the defence {p} has against {q}.',
      '{r} cannot recover from {p}.',
      '{r} would then have taken the bill before maturity, for value and with no cause to doubt the title, and so would be a holder in due course, free of the defence.',
      '{r} could recover {amt} from {p}.',
    ],
  },
  {
    id: 'gift',
    text: '{p} signed a note of {amt} in favour of {q}, who got it by fraud. {q} endorsed it for full value, before the due date, to {co} Traders, which knew nothing of the fraud. {co} Traders then gave the note as a gift to {r}. {p} refuses to pay {r}.\n\n(a) Can {r} recover from {p}?\n(b) What would be your answer if {r} had received the note as a gift directly from {q}, other facts being the same?',
    steps: [
      `${PROVISION} Section 53 gives a holder who derives title from a holder in due course the rights of that holder in due course.`,
      '{co} Traders was a holder in due course. {r} gave no value and so is not one, but {r} derives title from {co} Traders.',
      '{r} can recover {amt} from {p}.',
      'A gift from {q} would not come through a holder in due course, so {r} would take {q}’s defective title, and the fraud could be set up.',
      '{r} could not recover from {p}.',
    ],
  },
  {
    id: 'inchoate',
    text: '{p} signed a stamped promissory note form, leaving the amount blank, and gave it to {q}, with authority to fill in {amt}. The stamp was enough for {amt2}. {q} filled in {amt2} and endorsed the note to {r} for full value before the due date. {r} knew nothing of the limit.\n\n(a) How much can {r} recover from {p}?\n(b) What would be your answer if {r} had known of the limit when taking the note, other facts being the same?',
    steps: [
      'Section 20 gives the holder of a signed and delivered stamped paper authority to complete it up to the amount the stamp covers, and makes the signer liable to a holder in due course for that amount; anyone else cannot recover more than the signer intended.',
      '{r} took for value, before the due date and with no cause to doubt, so {r} is a holder in due course, and {amt2} is within the stamp.',
      '{r} can recover {amt2} from {p}.',
      'Knowing of the limit, {r} would not be a holder in due course, and could recover only what {p} intended to be paid.',
      '{r} could recover only {amt} from {p}.',
    ],
  },
];

const LONG_KEY: Record<string, [string, string]> = {
  fraud: ['{r} can recover {amt} from {p}.', '{r} could not recover from {p}.'],
  overdue: ['{r} cannot recover from {p}.', '{r} could recover {amt} from {p}.'],
  gift: ['{r} can recover {amt} from {p}.', '{r} could not recover from {p}.'],
  inchoate: ['{r} can recover {amt2} from {p}.', '{r} could recover only {amt} from {p}.'],
};

export const longHolderTemplate = bankLong({
  id: 'L20.long-holder-in-due-course',
  conceptId: 'c5',
  scenarios: LONG_SCENARIOS,
  key: LONG_KEY,
  hints: ['Test the three conditions in Section 9 in turn.', 'If the person is not a holder in due course, ask through whom the title came.'],
});

export const negotiationTemplates: Template[] = [setMatchEndorsementTemplate, tfNegotiationTemplate, mcqDeliveryTemplate, mcqHolderTemplate, longHolderTemplate];
