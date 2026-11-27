/**
 * A10 recognition templates: multiple-choice, true/false and long answers on the parties and features of
 * bills and promissory notes (c1), what the drawee records (c3), noting charges (c4), accommodation bills
 * (c8) and the bills books (c9). Multiple-choice answers are re-derived in `verify` by an independent
 * classifier over the prompt; true/false verdicts by an independent rule list.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  BP,
  BR,
  CASH,
  BANK,
  NOTING,
  acc,
  byRules,
  err,
  fmt,
  mcqOk,
  mcqParts,
  meta,
  pair,
  parties,
  randomDate,
  readAmount,
  rupees,
  sumOf,
  tfTemplate,
  addDays,
  type Body,
  type TfItem,
  poss,
} from './A10.shared';

// ---------------------------------------------------------------- c1: who is who in a bill

const ROLE = {
  drawer: 'Drawer',
  drawee: 'Drawee (acceptor)',
  payee: 'Payee',
  endorsee: 'Endorsee',
  endorser: 'Endorser',
} as const;

export const mcqPartyTemplate: Template<McqQuestion> = {
  ...meta('A10.mcq-identify-party', 'c1', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const [x, y, z] = parties(rng, 3) as [string, string, string];
    const amount = rng.step(10000, 300000, 1000);
    const n = rng.int(2, 4);
    const toThird = rng.bool();
    const target = toThird ? rng.pick([x, y, z]) : rng.pick([y, z]);
    const story = toThird
      ? `${x} sells goods to ${y} and draws a bill on ${y} for ${rupees(amount)}, payable ${n} months after date to the order of ${z}, to whom ${x} owes money. ${y} accepts the bill.`
      : `${x} draws a bill on ${y} for ${rupees(amount)}, payable ${n} months after date to the order of ${x}. ${y} accepts the bill, and ${x} later endorses it to ${z} in settlement of a debt.`;
    let correct: string;
    let errors: CommonError<string>[];
    if (target === y) {
      correct = ROLE.drawee;
      errors = [
        err(ROLE.drawer, 'Mixed up the drawer and the drawee.', `The bill is drawn on ${y}, who accepts it, so ${y} is the drawee; ${x} drew it.`, true),
        err(ROLE.payee, 'Thought the person who pays is the payee.', `The payee is the person to whom the money is paid; ${y} is the one who pays it.`),
        err(toThird ? ROLE.endorser : ROLE.endorsee, toThird ? 'Took acceptance for an endorsement.' : 'Thought the acceptor is the endorsee.', `${y} accepts the bill; an endorsement is a transfer of the bill by its holder.`),
      ];
    } else if (target === z && toThird) {
      correct = ROLE.payee;
      errors = [
        err(ROLE.endorsee, 'Took a person named in the bill for an endorsee.', `${z} is named in the bill itself as the person to be paid, which makes ${z} the payee; an endorsee receives a bill by a later endorsement.`, true),
        err(ROLE.drawee, 'Thought the third person named is the one who must pay.', `The bill is drawn on ${y}, who pays it; ${z} receives the money.`),
        err(ROLE.drawer, 'Thought the person owed money draws the bill.', `${x} drew the bill; ${z} is only named as the person to be paid.`),
      ];
    } else if (target === z) {
      correct = ROLE.endorsee;
      errors = [
        err(ROLE.payee, 'Thought whoever finally receives the money is the payee.', `The payee is the person named in the bill, here ${x}; ${z} gets the bill later by endorsement and is the endorsee.`, true),
        err(ROLE.endorser, 'Mixed up who gives and who receives the endorsement.', `${x} endorses the bill and is the endorser; ${z} receives it.`),
        err(ROLE.drawee, 'Thought the new holder must pay the bill.', `${y} accepted the bill and still pays it on the due date; ${z} is now entitled to receive the money.`),
      ];
    } else {
      correct = ROLE.drawer;
      errors = [
        err(ROLE.payee, 'Thought the seller is always the payee.', `The bill is payable to the order of ${z}, so ${z} is the payee; ${x} drew it.`, true),
        err(ROLE.drawee, 'Mixed up the person who draws and the person drawn on.', `${x} draws the bill on ${y}; ${y} is the drawee.`),
        err(ROLE.endorser, 'Thought naming a creditor in the bill is an endorsement.', `${z} is named when the bill is drawn; no endorsement has taken place.`),
      ];
    }
    const parts = mcqParts(rng, correct, errors);
    if (parts === null) return null;
    return {
      prompt: rich(`${story}\n\nWhat is the position of ${target} in this bill?`),
      conventions: [],
      hints: ['The drawer writes the order; the drawee is ordered to pay and accepts; the payee is the person to be paid.', 'An endorsee is someone to whom the holder later transfers the bill.'],
      working: [
        {
          title: 'Parties',
          text: toThird
            ? `Drawer: ${x}. Drawee (acceptor): ${y}. Payee: ${z}.`
            : `Drawer and payee: ${x}. Drawee (acceptor): ${y}. Endorser: ${x}. Endorsee: ${z}.`,
        },
      ],
      explanation: `${target} is the ${correct.toLowerCase()} of this bill.`,
      ...parts,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const drawee = /draws a bill on (.+?) for /.exec(t)?.[1];
    const payee = /to the order of (.+?)(?:, to whom|\. )/.exec(t)?.[1];
    const endorsee = /later endorses it to (.+?) in settlement/.exec(t)?.[1];
    const drawer = /^(.+?) sells goods to /.exec(t)?.[1] ?? /^(.+?) draws a bill on/.exec(t)?.[1];
    const target = /What is the position of (.+?) in this bill\?/.exec(t)?.[1];
    if (drawee === undefined || payee === undefined || drawer === undefined || target === undefined) return false;
    const expected =
      target === drawee
        ? ROLE.drawee
        : target === endorsee
          ? ROLE.endorsee
          : target === drawer
            ? ROLE.drawer
            : target === payee
              ? ROLE.payee
              : undefined;
    return mcqOk(q, expected);
  },
};

// ---------------------------------------------------------------- c1: bill or note

const NOTE_ONLY = [
  'It contains an unconditional promise by the maker to pay.',
  'It has only two parties, the maker and the payee.',
  'It needs no acceptance.',
  'The maker is primarily liable on it from the moment it is made.',
];
const BILL_ONLY = [
  'It contains an unconditional order by the drawer to pay.',
  'It must be accepted by the drawee before the drawee is liable on it.',
  'It normally has three parties: the drawer, the drawee and the payee.',
  'The drawer is liable on it only if the acceptor fails to pay.',
];
const COMMON = [
  'It must be in writing and signed.',
  'It is for a certain sum of money only.',
  'It gets three days of grace when it is payable after a stated period.',
  'It can be transferred by endorsement and delivery.',
];

/** Independent classifier: which instrument a feature belongs to only, or 'both'. */
function featureOf(text: string): 'note' | 'bill' | 'both' {
  if (/promise|maker|no acceptance/.test(text)) return 'note';
  if (/order by the drawer|drawee|three parties|drawer is liable/.test(text)) return 'bill';
  return 'both';
}

export const mcqFeatureTemplate: Template<McqQuestion> = {
  ...meta('A10.mcq-bill-or-note-feature', 'c1', 'mcq', 'medium', 1),
  generate(rng) {
    const askNote = rng.bool();
    const [ask, other] = askNote ? ['promissory note', 'bill of exchange'] : ['bill of exchange', 'promissory note'];
    const own = askNote ? NOTE_ONLY : BILL_ONLY;
    const others = askNote ? BILL_ONLY : NOTE_ONLY;
    const correct = rng.pick(own);
    const [k, o] = rng.shuffle(others) as [string, string];
    const [c1, c2] = rng.shuffle(COMMON) as [string, string];
    const errors = [
      err(k, 'Mixed up a bill of exchange and a promissory note.', `That is a feature of a ${other}, not of a ${ask}.`, true as const),
      err(o, `Took a feature of a ${other} for one of a ${ask}.`, `That is true of a ${other} only.`),
      err(c1, 'Picked a feature both instruments share.', 'Both a bill of exchange and a promissory note have this feature, so it does not set one apart.'),
      err(c2, 'Picked a feature both instruments share.', 'Both a bill of exchange and a promissory note have this feature, so it does not set one apart.'),
    ];
    const parts = mcqParts(rng, correct, errors);
    if (parts === null) return null;
    const [x, y] = parties(rng, 2) as [string, string];
    return {
      prompt: rich(
        rng.pick([
          `${x} owes ${y} money and is deciding which instrument to sign. Which of the following is true of a ${ask} but not of a ${other}?`,
          `Which statement is true of a ${ask} but not of a ${other}?`,
        ]),
      ),
      conventions: [],
      hints: ['A bill is an order made by one person to another; a note is a promise made by the person who will pay.', 'Rule out the features that both instruments share.'],
      working: [{ title: 'Classify each option', text: `Only one option belongs to a ${ask} alone: ${correct}` }],
      explanation: `${correct} This sets a ${ask} apart from a ${other}.`,
      ...parts,
    };
  },
  verify(q) {
    const m = /true of a (promissory note|bill of exchange) but not of a/.exec(q.prompt.text);
    if (!m) return false;
    const want = m[1] === 'promissory note' ? 'note' : 'bill';
    const right = q.options.filter((o) => featureOf(o.text) === want);
    return right.length === 1 && mcqOk(q, right[0]?.text);
  },
};

// ---------------------------------------------------------------- c1: true/false

const billNoteItems: ((rng: Rng, names: string[]) => TfItem | null)[] = [
  (rng, n) =>
    pair(rng, {
      right: `${n[0]} signs a promissory note promising to pay ${n[1]}. The note binds ${n[0]} without any acceptance.`,
      wrong: `${n[0]} signs a promissory note promising to pay ${n[1]}. Like a bill, the note binds ${n[0]} only after it is accepted.`,
      reason: 'A promissory note is a promise made by the maker, who is liable on signing it; acceptance is needed only for a bill of exchange.',
      mistakeIfTrue: 'Thought every negotiable instrument has to be accepted.',
      mistakeIfFalse: 'Thought every negotiable instrument has to be accepted.',
      why: 'Acceptance is the drawee’s assent to the drawer’s order; a note has no drawee, only a maker who promises.',
      working: 'Who promises? The maker. Is there an order to anyone? No, so there is nothing to accept.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `${n[0]} draws a bill on ${n[1]} payable to ${poss(n[0])} own order. The drawer and the payee of a bill can be the same person.`,
      wrong: `${n[0]} draws a bill on ${n[1]} payable to ${poss(n[0])} own order. The bill is invalid, because the drawer and the payee of a bill must be different persons.`,
      reason: 'A bill may be drawn payable to the drawer’s own order, so the drawer and the payee can be the same person.',
      mistakeIfTrue: 'Thought a bill always needs three different persons.',
      mistakeIfFalse: 'Thought a bill always needs three different persons.',
      why: 'A bill has three parties in name, but the drawer may also be the payee.',
      working: 'A bill to the drawer’s own order is common; it is the usual trade bill.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `The maker and the payee of a promissory note signed by ${n[0]} must be different persons.`,
      wrong: `The maker and the payee of a promissory note signed by ${n[0]} can be the same person, ${n[0]}.`,
      reason: 'A promissory note is a promise to pay another person, so its maker and payee cannot be the same person.',
      mistakeIfTrue: 'Applied the bill rule (drawer may be payee) to a promissory note.',
      mistakeIfFalse: 'Applied the bill rule (drawer may be payee) to a promissory note.',
      why: 'A person cannot make a binding promise to pay money to that same person.',
      working: 'A note has two parties, the maker and the payee, who must differ.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `${n[1]} becomes liable on a bill drawn by ${n[0]} only after accepting it.`,
      wrong: `${n[1]} becomes liable on a bill drawn by ${n[0]} as soon as ${n[0]} draws it, whether or not ${n[1]} accepts it.`,
      reason: 'The drawee of a bill is not liable on it until the drawee accepts it by signing; after acceptance the drawee becomes the acceptor.',
      mistakeIfTrue: 'Thought the drawer’s order binds the drawee by itself.',
      mistakeIfFalse: 'Thought the drawer’s order binds the drawee by itself.',
      why: 'An order by one person cannot bind another until that other person accepts it.',
      working: 'Bill drawn: an order only. Bill accepted: the drawee is now liable.',
    }),
];

export const tfBillNoteTemplate = tfTemplate({
  id: 'A10.tf-bill-or-note',
  conceptId: 'c1',
  difficulty: 'easy',
  items: billNoteItems,
  hints: ['A bill is an order that the drawee must accept; a note is a promise by the maker.', 'Who must sign, and who must be different from whom?'],
  judge: byRules([
    [/binds .+ without any acceptance/, true],
    [/binds .+ only after it is accepted/, false],
    [/drawer and the payee of a bill can be/, true],
    [/drawer and the payee of a bill must be different/, false],
    [/maker and the payee of a promissory note .+ must be different/, true],
    [/maker and the payee of a promissory note .+ can be the same/, false],
    [/only after accepting it/, true],
    [/as soon as .+ draws it/, false],
  ]),
});

// ---------------------------------------------------------------- c3: what the drawee records

type DraweeEvent = 'discount' | 'endorse' | 'collect' | 'meet' | 'dishonour';

export const mcqDraweeEntryTemplate: Template<McqQuestion> = {
  ...meta('A10.mcq-drawee-entry', 'c3', 'mcq', 'medium', 1),
  generate(rng) {
    const [x, y, z] = parties(rng, 3) as [string, string, string];
    const amount = rng.step(10000, 300000, 1000);
    const noting = rng.step(100, 500, 50);
    const event = rng.pick(['discount', 'endorse', 'collect', 'meet', 'dishonour'] as const);
    const NO = `No entry is passed in the books of ${y}`;
    const MEET = `Debit ${BP}; credit ${BANK}`;
    const DISH = `Debit ${BP} and ${NOTING}; credit ${acc(x)}`;
    const TO_DRAWER = `Debit ${BP}; credit ${acc(x)}`;
    const AGAIN = `Debit ${acc(x)}; credit ${BP}`;
    const happened: Record<DraweeEvent, string> = {
      discount: `${x} then discounts the bill with the bank.`,
      endorse: `${x} then endorses the bill to ${z}, a creditor of ${x}.`,
      collect: `${x} then sends the bill to the bank for collection.`,
      meet: `On the due date, ${y} meets the bill by cheque.`,
      dishonour: `On the due date, ${y} fails to pay the bill, and noting charges of ${rupees(noting)} are paid by the holder.`,
    };
    const byEvent: Record<DraweeEvent, [string, CommonError<string>[]]> = {
      discount: [NO, [
        err(MEET, 'Treated the discounting as payment by the acceptor.', `${y} still owes the full amount and pays it on the due date to whoever then holds the bill; discounting is a matter between ${x} and the bank.`, true),
        err(`Debit Discount A/c; credit ${acc(x)}`, 'Thought the acceptor bears the discount.', `The discount is the cost of ${x} getting cash early, so ${x} bears it.`),
        err(AGAIN, 'Recorded the acceptance again.', `${y} recorded the bill payable once, on accepting it.`),
      ]],
      endorse: [NO, [
        err(`Debit ${BP}; credit ${acc(z)}`, 'Moved the liability to the endorsee in the acceptor’s books.', `${y} still owes the amount of the bill as a bill payable and simply pays whoever holds it on the due date.`, true),
        err(AGAIN, 'Recorded the acceptance again.', `${y} recorded the bill payable once, on accepting it.`),
        err(MEET, 'Treated the endorsement as payment.', `Nothing has been paid by ${y}; the bill has only changed hands.`),
      ]],
      collect: [NO, [
        err(MEET, 'Treated sending the bill for collection as payment.', `The bill is paid only on the due date; sending it to a bank changes nothing in ${poss(y)} books.`, true),
        err(AGAIN, 'Recorded the acceptance again.', `${y} recorded the bill payable once, on accepting it.`),
        err(TO_DRAWER, 'Cancelled the bill payable.', 'The bill is still outstanding until it is paid or dishonoured.'),
      ]],
      meet: [MEET, [
        err(`Debit ${acc(x)}; credit ${BANK}`, 'Debited the drawer instead of Bills Payable.', `${poss(x)} account was closed when the bill was accepted; the liability now sits in ${BP}.`, true),
        err(NO, 'Thought the acceptor records nothing when a bill is met.', `${y} pays cash out of the bank, so ${BP} is debited and the bank is credited.`),
        err(AGAIN, 'Reversed the entry for the liability.', `Paying the bill ends the liability, so ${BP} is debited.`),
      ]],
      dishonour: [DISH, [
        err(TO_DRAWER, 'Left out the noting charges.', `The acceptor must bear the noting charges caused by the dishonour, so ${NOTING} is debited and ${x} is credited with them as well.`, true),
        err(MEET, 'Recorded a payment that did not happen.', 'The bill was dishonoured, so no money left the bank.'),
        err(NO, 'Thought dishonour concerns only the holder.', `The bill payable is cancelled and ${y} again owes ${x} directly, with the noting charges.`),
      ]],
    };
    const [correct, errors] = byEvent[event];
    const parts = mcqParts(rng, correct, errors);
    if (parts === null) return null;
    return {
      prompt: rich(
        `${x} draws a bill on ${y} for ${rupees(amount)}, payable 3 months after date, and ${y} accepts it. ${happened[event]}\n\nWhat entry does ${y} pass for this event?`,
      ),
      conventions: [],
      hints: ['Does the event change what the acceptor owes, or to whom?', 'The acceptor’s liability sits in Bills Payable A/c from the day of acceptance.'],
      working: [{ title: 'Effect on the acceptor', text: event === 'meet' || event === 'dishonour' ? `The bill payable ends on the due date: ${correct}.` : `${y} still owes the same bill to whoever holds it, so nothing changes in ${poss(y)} books.` }],
      explanation: event === 'meet' || event === 'dishonour' ? `${correct}.` : `${NO}: discounting, endorsing or sending a bill for collection are dealings by the holder, and the acceptor still owes the bill.`,
      ...parts,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const x = /^(.+?) draws a bill on/.exec(t)?.[1];
    const y = /draws a bill on (.+?) for /.exec(t)?.[1];
    if (x === undefined || y === undefined) return false;
    const expected = /discounts the bill|endorses the bill|for collection/.test(t)
      ? `No entry is passed in the books of ${y}`
      : /fails to pay/.test(t)
        ? `Debit ${BP} and ${NOTING}; credit ${acc(x)}`
        : /meets the bill/.test(t)
          ? `Debit ${BP}; credit ${BANK}`
          : undefined;
    return mcqOk(q, expected);
  },
};

// ---------------------------------------------------------------- c4: noting charges, which account is credited

type Holding = 'retained' | 'discounted' | 'endorsed' | 'collection';

export const mcqNotingCreditTemplate: Template<McqQuestion> = {
  ...meta('A10.mcq-noting-credit', 'c4', 'mcq', 'medium', 1),
  generate(rng) {
    const [x, y, z] = parties(rng, 3) as [string, string, string];
    const amount = rng.step(10000, 300000, 1000);
    const noting = rng.step(100, 500, 50);
    const holding = rng.pick(['retained', 'discounted', 'endorsed', 'collection'] as const);
    const story: Record<Holding, string> = {
      retained: `${x} kept the bill till maturity. When it was dishonoured on the due date, ${x} paid noting charges of ${rupees(noting)} in cash.`,
      discounted: `${x} had discounted the bill with the bank. When it was dishonoured on the due date, the bank paid noting charges of ${rupees(noting)}.`,
      endorsed: `${x} had endorsed the bill to ${z}. When it was dishonoured on the due date, ${z} paid noting charges of ${rupees(noting)}.`,
      collection: `${x} had sent the bill to the bank for collection. When it was dishonoured on the due date, the bank paid noting charges of ${rupees(noting)}.`,
    };
    const payer: Record<Holding, string> = { retained: CASH, discounted: BANK, endorsed: acc(z), collection: BANK };
    const correct = payer[holding];
    const errors: CommonError<string>[] = [
      err(acc(y), 'Credited the acceptor with the noting charges.', `The acceptor must bear the noting charges, so ${acc(y)} is debited with them; the credit goes to whoever paid them.`, true),
      err(NOTING, 'Credited Noting Charges A/c.', `${x} recovers the noting charges from the acceptor, so no noting charges account appears in ${poss(x)} entry; the account credited is the one that paid them.`),
      err(BR, 'Credited Bills Receivable A/c with the noting charges.', 'Bills Receivable A/c only ever holds the amount of the bill; noting charges never pass through it.'),
      ...[CASH, BANK, ...(holding === 'endorsed' ? [acc(z)] : [])].filter((a) => a !== correct).map((a) => err(a, 'Credited the wrong payer.', `The noting charges were paid ${holding === 'retained' ? `by ${x} in cash` : holding === 'endorsed' ? `by ${z}` : 'by the bank'}, so that is the account credited.`)),
    ];
    const parts = mcqParts(rng, correct, errors);
    if (parts === null) return null;
    return {
      prompt: rich(`${x} drew a bill on ${y} for ${rupees(amount)}, which ${y} accepted. ${story[holding]}\n\nIn the books of ${x}, which account is credited with the noting charges?`),
      conventions: [],
      hints: ['Who actually paid the noting charges?', 'The acceptor is debited with them, because the acceptor must bear them.'],
      working: [{ title: 'Who paid', text: `The noting charges were paid by ${holding === 'retained' ? `${x} in cash` : holding === 'endorsed' ? z : 'the bank'}, so ${correct} is credited and ${acc(y)} is debited.` }],
      explanation: `The account credited is the one that paid the noting charges: ${correct}. The acceptor, ${y}, is debited because the acceptor finally bears them.`,
      ...parts,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const z = /had endorsed the bill to (.+?)\. When it was dishonoured/.exec(t)?.[1];
    const expected = /paid noting charges of .+ in cash/.test(t)
      ? CASH
      : /the bank paid noting charges/.test(t)
        ? BANK
        : z !== undefined
          ? acc(z)
          : undefined;
    return mcqOk(q, expected);
  },
};

// ---------------------------------------------------------------- c4: true/false on dishonour and noting

const notingItems: ((rng: Rng, names: string[]) => TfItem | null)[] = [
  (rng, n) =>
    pair(rng, {
      right: `A bill accepted by ${n[1]} is dishonoured and noted. The noting charges are finally borne by ${n[1]}, the acceptor.`,
      wrong: `A bill accepted by ${n[1]} is dishonoured and noted. The noting charges are finally borne by the drawer as a business expense.`,
      reason: 'The dishonour is caused by the acceptor, so the noting charges are recovered from the acceptor, whose account is debited with them.',
      mistakeIfTrue: 'Thought the person who pays the noting charges keeps the cost.',
      mistakeIfFalse: 'Thought the person who pays the noting charges keeps the cost.',
      why: 'Noting charges are paid by the holder at the time, but are always charged on to the acceptor.',
      working: 'Who caused the dishonour? The acceptor, who therefore bears the noting charges.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `When a bill drawn by ${n[0]} and discounted with the bank is dishonoured, ${n[0]} credits the Bank Account.`,
      wrong: `When a bill drawn by ${n[0]} and discounted with the bank is dishonoured, ${n[0]} credits the Bills Receivable Account.`,
      reason: 'Bills Receivable Account was already credited when the bill was discounted; on dishonour the bank recovers the amount from the drawer, so the Bank Account is credited.',
      mistakeIfTrue: 'Thought Bills Receivable Account is credited on every dishonour.',
      mistakeIfFalse: 'Thought Bills Receivable Account is credited on every dishonour.',
      why: 'Bills Receivable is credited only if the bill is still held by the drawer when it is dishonoured.',
      working: 'Discounting closed the bill in Bills Receivable; the bank now claims the money back.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `When a bill drawn by ${n[0]} and sent to the bank for collection is dishonoured, ${n[0]} credits Bills Sent for Collection Account.`,
      wrong: `When a bill drawn by ${n[0]} and sent to the bank for collection is dishonoured, ${n[0]} credits Bills Receivable Account.`,
      reason: 'On sending the bill for collection it was moved from Bills Receivable to Bills Sent for Collection, so on dishonour Bills Sent for Collection Account is credited.',
      mistakeIfTrue: 'Forgot that the bill was moved out of Bills Receivable when sent for collection.',
      mistakeIfFalse: 'Forgot that the bill was moved out of Bills Receivable when sent for collection.',
      why: 'The bill sits in Bills Sent for Collection Account until it is paid or dishonoured.',
      working: 'Sent for collection: Bills Sent for Collection Dr, To Bills Receivable. Dishonour closes that account.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `${n[0]} endorsed a bill accepted by ${n[1]} to ${n[2]}. On its dishonour, ${n[0]} credits ${n[2]} with the amount of the bill and the noting charges.`,
      wrong: `${n[0]} endorsed a bill accepted by ${n[1]} to ${n[2]}. On its dishonour, ${n[0]} credits Bills Receivable Account with the amount of the bill.`,
      reason: `The endorsee, ${n[2]}, can claim the amount and the noting charges from ${n[0]}, so ${n[2]} is credited and ${n[1]} is debited; Bills Receivable was closed on endorsement.`,
      mistakeIfTrue: 'Thought the endorsed bill is still in Bills Receivable.',
      mistakeIfFalse: 'Thought the endorsed bill is still in Bills Receivable.',
      why: 'Endorsement closed the bill in Bills Receivable; the endorsee now has a claim on the endorser.',
      working: 'Entry: acceptor Dr, To endorsee (amount plus noting charges).',
    }),
  (rng) =>
    pair(rng, {
      right: 'Noting is the recording by a Notary Public of the fact that a bill has been dishonoured.',
      wrong: 'Noting is the recording by the drawee of the reason for refusing to pay a bill.',
      reason: 'Noting is done by a Notary Public, an official who records the fact and date of dishonour as evidence; the fee charged is the noting charges.',
      mistakeIfTrue: 'Thought noting is done by one of the parties.',
      mistakeIfFalse: 'Thought noting is done by one of the parties.',
      why: 'Noting is independent evidence of dishonour, so it is made by a Notary Public, not by a party.',
      working: 'Who notes? A Notary Public. What is recorded? The fact of dishonour.',
    }),
];

export const tfNotingTemplate = tfTemplate({
  id: 'A10.tf-dishonour-noting',
  conceptId: 'c4',
  difficulty: 'medium',
  items: notingItems,
  hints: ['Where did the bill sit in the drawer’s books just before the dishonour?', 'Who caused the dishonour, and who therefore bears its cost?'],
  judge: byRules([
    [/finally borne by .+, the acceptor/, true],
    [/finally borne by the drawer/, false],
    [/discounted with the bank is dishonoured, .+ credits the Bank Account/, true],
    [/discounted with the bank is dishonoured, .+ credits the Bills Receivable/, false],
    [/for collection is dishonoured, .+ credits Bills Sent for Collection/, true],
    [/for collection is dishonoured, .+ credits Bills Receivable/, false],
    [/On its dishonour, .+ credits Bills Receivable/, false],
    [/On its dishonour, .+ credits .+ with the amount of the bill and the noting charges/, true],
    [/Notary Public/, true],
    [/recording by the drawee/, false],
  ]),
});

// ---------------------------------------------------------------- c8: true/false on accommodation bills

const accommodationItems: ((rng: Rng, names: string[]) => TfItem | null)[] = [
  (rng, n) =>
    pair(rng, {
      right: `${n[0]} draws a bill on ${n[1]} only so that ${n[0]} can discount it and raise cash; no goods or services pass between them. This is an accommodation bill.`,
      wrong: `${n[0]} draws a bill on ${n[1]} only so that ${n[0]} can discount it and raise cash; no goods or services pass between them. This is a trade bill.`,
      reason: 'A bill drawn and accepted without any trade transaction, only to help a party raise funds, is an accommodation bill.',
      mistakeIfTrue: 'Thought every bill arises from a sale of goods.',
      mistakeIfFalse: 'Thought every bill arises from a sale of goods.',
      why: 'A trade bill arises from a sale or service; an accommodation bill is drawn only to raise funds.',
      working: 'Is there a sale behind the bill? No, so it is an accommodation bill.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `${n[0]} and ${n[1]} share the proceeds of a discounted accommodation bill in the ratio 2:1. The discount is shared in the same ratio, 2:1.`,
      wrong: `${n[0]} and ${n[1]} share the proceeds of a discounted accommodation bill in the ratio 2:1. The discount is borne wholly by ${n[0]}, who discounted the bill.`,
      reason: 'Each party bears discount on the part of the funds it uses, so the discount is shared in the same ratio as the proceeds.',
      mistakeIfTrue: 'Thought the party who discounts the bill bears all the discount.',
      mistakeIfFalse: 'Thought the party who discounts the bill bears all the discount.',
      why: 'The discount is the cost of the funds raised, and each party uses its share of those funds.',
      working: 'Proceeds shared 2:1, so discount shared 2:1.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `${n[1]} accepted an accommodation bill for the benefit of ${n[0]}. If ${n[0]} becomes insolvent before sending the amount due, ${n[1]} must still meet the bill and suffers the loss.`,
      wrong: `${n[1]} accepted an accommodation bill for the benefit of ${n[0]}. If ${n[0]} becomes insolvent before sending the amount due, ${n[1]} is released from paying the bill.`,
      reason: 'The acceptor is liable to the holder on the bill whatever the arrangement between the parties, so the acceptor pays and claims from the insolvent estate, losing any unpaid part.',
      mistakeIfTrue: 'Thought the private arrangement binds the holder of the bill.',
      mistakeIfFalse: 'Thought the private arrangement binds the holder of the bill.',
      why: 'The holder, usually a bank, can enforce the bill against the acceptor; the arrangement between drawer and acceptor does not affect it.',
      working: 'Acceptance makes the acceptor liable to the holder; the loss falls on the acceptor.',
    }),
];

export const tfAccommodationTemplate = tfTemplate({
  id: 'A10.tf-accommodation-bill',
  conceptId: 'c8',
  difficulty: 'medium',
  items: accommodationItems,
  hints: ['Is there a trade transaction behind the bill?', 'Discount is the cost of funds: who uses the funds?'],
  judge: byRules([
    [/This is an accommodation bill/, true],
    [/This is a trade bill/, false],
    [/discount is shared in the same ratio/, true],
    [/discount is borne wholly by/, false],
    [/must still meet the bill/, true],
    [/is released from paying/, false],
  ]),
});

// ---------------------------------------------------------------- c9: posting the bills books

export const mcqBooksPostingTemplate: Template<McqQuestion> = {
  ...meta('A10.mcq-bills-book-posting', 'c9', 'mcq', 'easy', 1),
  generate(rng) {
    const [firm, ...others] = parties(rng, 4) as [string, string, string, string];
    const receivable = rng.bool();
    const start = { ...randomDate(rng), d: rng.int(1, 8) };
    const amounts = others.map(() => rng.step(8000, 150000, 500));
    if (new Set(amounts).size < 3) return null;
    const total = sumOf(amounts);
    const largest = Math.max(...amounts);
    const book = receivable ? 'Bills Receivable Book' : 'Bills Payable Book';
    const account = receivable ? BR : BP;
    const [right, wrong] = receivable ? ['Debit', 'Credit'] : ['Credit', 'Debit'];
    const opt = (side: string, n: number) => `${side} ${account} with ${rupees(n)}`;
    const errors: CommonError<string>[] = [
      err(opt(wrong, total), `Posted the total to the ${wrong.toLowerCase()} side.`, receivable ? 'Bills received are assets, so the total of the Bills Receivable Book is debited to Bills Receivable A/c.' : 'Bills accepted are liabilities, so the total of the Bills Payable Book is credited to Bills Payable A/c.', true),
      err(opt(right, largest), 'Posted only the largest bill.', `The periodic total of all the bills in the ${book}, ${rupees(total)}, is posted to ${account}.`),
      err(opt(wrong, largest), `Posted only the largest bill, and to the ${wrong.toLowerCase()} side.`, `Post the total of all the bills, ${rupees(total)}, to the ${right.toLowerCase()} of ${account}.`),
    ];
    const parts = mcqParts(rng, opt(right, total), errors);
    if (parts === null) return null;
    const rows = others.map((name, i) => [fmt(addDays(start, 5 * i + rng.int(0, 4))), name, `${rng.int(2, 4)} months`, rupees(amounts[i] ?? NaN)]);
    return {
      prompt: rich(
        `${firm} keeps a ${book}. Its entries for the month are given below. How is the ${book} posted to ${account} at the end of the month?`,
        [table(['Date', receivable ? 'Received from' : 'Accepted in favour of', 'Term', 'Amount'], rows, book)],
      ),
      conventions: [],
      hints: [receivable ? 'A bill receivable is an asset of the firm.' : 'A bill payable is a liability of the firm.', 'Personal accounts are posted bill by bill; the bills account gets the periodic total.'],
      working: [
        { title: 'Periodic total', text: `${amounts.map(rupees).join(' + ')} = ${rupees(total)}` },
        { title: 'Posting', text: `${right} ${account} with ${rupees(total)}; each ${receivable ? 'customer is credited' : 'supplier is debited'} with that party’s own bill.` },
      ],
      explanation: `The total of the ${book}, ${rupees(total)}, is posted to the ${right.toLowerCase()} of ${account}; the personal accounts are posted bill by bill on the other side.`,
      ...parts,
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const total = sumOf(rows.map((r) => readAmount(r[3])));
    const receivable = /keeps a Bills Receivable Book/.test(q.prompt.text);
    const payable = /keeps a Bills Payable Book/.test(q.prompt.text);
    if (receivable === payable || !(total > 0)) return false;
    return mcqOk(q, receivable ? `Debit ${BR} with ${rupees(total)}` : `Credit ${BP} with ${rupees(total)}`);
  },
};

// ---------------------------------------------------------------- c9: true/false on the bills books

const booksItems: ((rng: Rng, names: string[]) => TfItem | null)[] = [
  (rng, n) =>
    pair(rng, {
      right: `${n[0]} posts the monthly total of the Bills Receivable Book to the debit of Bills Receivable Account.`,
      wrong: `${n[0]} posts the monthly total of the Bills Receivable Book to the credit of Bills Receivable Account.`,
      reason: 'Bills received are assets, so the periodic total of the Bills Receivable Book is debited to Bills Receivable Account.',
      mistakeIfTrue: 'Reversed the posting of the Bills Receivable Book.',
      mistakeIfFalse: 'Reversed the posting of the Bills Receivable Book.',
      why: 'An increase in an asset is a debit; each customer is credited individually.',
      working: 'Bills received: asset up, so Bills Receivable A/c is debited with the total.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `${n[0]} posts the monthly total of the Bills Payable Book to the credit of Bills Payable Account.`,
      wrong: `${n[0]} posts the monthly total of the Bills Payable Book to the debit of Bills Payable Account.`,
      reason: 'Bills accepted are liabilities, so the periodic total of the Bills Payable Book is credited to Bills Payable Account.',
      mistakeIfTrue: 'Reversed the posting of the Bills Payable Book.',
      mistakeIfFalse: 'Reversed the posting of the Bills Payable Book.',
      why: 'An increase in a liability is a credit; each supplier is debited individually.',
      working: 'Bills accepted: liability up, so Bills Payable A/c is credited with the total.',
    }),
  (rng, n) =>
    pair(rng, {
      right: `From the Bills Receivable Book of ${n[0]}, each customer’s account is credited with the bill received from that customer.`,
      wrong: `From the Bills Receivable Book of ${n[0]}, each customer’s account is debited with the bill received from that customer.`,
      reason: 'A customer who gives a bill has settled that much of the debt, so the customer’s account is credited bill by bill.',
      mistakeIfTrue: 'Thought receiving a bill increases what the customer owes.',
      mistakeIfFalse: 'Thought receiving a bill increases what the customer owes.',
      why: 'The debt on open account is replaced by a bill, so the open account goes down.',
      working: 'Customer gives a bill: customer’s account credited; Bills Receivable debited (in total).',
    }),
  (rng, n) =>
    pair(rng, {
      right: `A bill accepted by ${n[0]} in favour of a supplier is recorded in ${poss(n[0])} Bills Payable Book.`,
      wrong: `A bill accepted by ${n[0]} in favour of a supplier is recorded in ${poss(n[0])} Bills Receivable Book.`,
      reason: 'A bill the business accepts is a liability to pay, so it is recorded in the Bills Payable Book.',
      mistakeIfTrue: 'Mixed up the two bills books.',
      mistakeIfFalse: 'Mixed up the two bills books.',
      why: 'The Bills Receivable Book records bills received; the Bills Payable Book records bills accepted.',
      working: 'Accepted by the business = payable by the business.',
    }),
];

export const tfBooksTemplate = tfTemplate({
  id: 'A10.tf-bills-books',
  conceptId: 'c9',
  difficulty: 'easy',
  items: booksItems,
  hints: ['A bill receivable is an asset; a bill payable is a liability.', 'The bills account gets the total; personal accounts are posted one by one.'],
  judge: byRules([
    [/Bills Receivable Book to the debit/, true],
    [/Bills Receivable Book to the credit/, false],
    [/Bills Payable Book to the credit/, true],
    [/Bills Payable Book to the debit/, false],
    [/customer’s account is credited/, true],
    [/customer’s account is debited/, false],
    [/recorded in .+ Bills Payable Book/, true],
    [/recorded in .+ Bills Receivable Book/, false],
  ]),
});

// ---------------------------------------------------------------- long answers

interface LongSpec {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((a: string, b: string) => string)[];
  steps: string[];
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
  version?: number;
}

function longTemplate(p: LongSpec): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length, p.version ?? 1),
    generate(rng): Body<LongQuestion> {
      const [a, b] = parties(rng, 2) as [string, string];
      return {
        prompt: rich(rng.pick(p.prompts)(a, b)),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return (
        q.steps.length === p.checks.length &&
        q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) &&
        sumOf(q.steps.map((s) => s.marks)) === q.marks
      );
    },
  };
}

export const longBillVsNoteTemplate = longTemplate({
  id: 'A10.long-bill-vs-note',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (a, b) => `${a} sells goods to ${b} on credit and must choose between drawing a bill of exchange on ${b} and asking ${b} to sign a promissory note. Distinguish between the two instruments.`,
    (a, b) => `Explain five points of difference between a bill of exchange and a promissory note, for ${a}, who has just received each kind of instrument from ${b}.`,
    () => 'Distinguish between a bill of exchange and a promissory note.',
  ],
  steps: [
    'Nature: a bill of exchange contains an unconditional order to pay; a promissory note contains an unconditional promise to pay.',
    'Parties: a bill has three parties, the drawer, the drawee and the payee (the drawer may also be the payee); a note has two, the maker and the payee, who must be different persons.',
    'Acceptance: a bill must be accepted by the drawee before the drawee is liable on it; a note needs no acceptance, because the maker signs the promise.',
    'Liability: the drawer of a bill is liable only if the acceptor fails to pay; the maker of a note is liable on it from the start, without any condition.',
    'Notice of dishonour: when a bill is dishonoured, notice must be given to the drawer and to earlier endorsers to hold them liable; when a note is dishonoured, no notice to the maker is needed.',
  ],
  checks: [/^Nature: .*order.*promise/, /^Parties: .*three parties.*two/, /^Acceptance: .*no acceptance/, /^Liability: .*only if the acceptor fails/, /^Notice of dishonour: .*no notice to the maker/],
  hints: ['Order or promise? How many parties? Is acceptance needed?', 'Who is liable first, and who must be told of a dishonour?'],
  working: 'Give one point under each head (nature, parties, acceptance, liability, notice of dishonour), saying what applies to each instrument.',
  explanation: 'A bill is an order with three parties that must be accepted; a note is a promise by the maker, with two parties and no acceptance, and the maker is liable from the start.',
});

export const longAccommodationTemplate = longTemplate({
  id: 'A10.long-accommodation-bill',
  version: 2,
  conceptId: 'c8',
  difficulty: 'medium',
  prompts: [
    (a, b) => `${a} and ${b} are short of cash and agree to help each other with an accommodation bill. Explain what an accommodation bill is and how it is used and settled.`,
    (a, b) => `${b} has agreed to accept a bill drawn by ${a} for mutual accommodation. Explain the meaning of an accommodation bill, how the funds are raised and shared, and how the bill is settled.`,
    () => 'What is an accommodation bill? Explain how such a bill is used to raise funds and how the parties settle it.',
  ],
  steps: [
    'Meaning: an accommodation bill is drawn and accepted without any trade transaction behind it, only to help one or both parties raise funds.',
    'Raising funds: the holder discounts the accepted bill with a bank and receives cash at once, less the discount.',
    'Sharing: when the funds are shared, the proceeds and the discount are shared in the agreed ratio, so each party bears discount on the share of funds it uses.',
    'Settlement: before the due date the drawer sends the acceptor the drawer’s share of the amount of the bill, so that the acceptor can meet it; if one party becomes insolvent, the other bears the loss of the share that is not paid.',
  ],
  checks: [/^Meaning: .*without any trade transaction/, /^Raising funds: .*discounts/, /^Sharing: .*same|^Sharing: .*agreed ratio/, /^Settlement: .*before the due date.*insolvent/],
  hints: ['Is there a sale behind the bill?', 'How do the parties get cash, share it, and pay the bill when it falls due?'],
  working: 'Cover the meaning, how cash is raised by discounting, how proceeds and discount are shared, and how the bill is met at maturity.',
  explanation: 'An accommodation bill raises funds without a trade transaction: it is discounted, the proceeds and discount are shared in the agreed ratio, and the drawer sends the drawer’s share of the amount of the bill to the acceptor before maturity.',
});

export const theoryTemplates: Template[] = [
  mcqPartyTemplate,
  mcqFeatureTemplate,
  tfBillNoteTemplate,
  mcqDraweeEntryTemplate,
  mcqNotingCreditTemplate,
  tfNotingTemplate,
  tfAccommodationTemplate,
  mcqBooksPostingTemplate,
  tfBooksTemplate,
  longBillVsNoteTemplate,
  longAccommodationTemplate,
] as Template[];

