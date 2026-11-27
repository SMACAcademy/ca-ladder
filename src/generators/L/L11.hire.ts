/**
 * L11 sale against hire purchase and bailment (c5). A hire purchase is a bailment with an option to
 * buy: the hirer is a bailee until the last instalment is paid. Each scenario prints the terms it
 * depends on, because hire purchase is governed by the agreement between the parties.
 */
import type { McqQuestion, NumericQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  ARTICLES,
  FIRMS,
  PEOPLE,
  SGA,
  TF_ASK,
  WHOLE_ANSWER,
  bankMcq,
  err,
  judge,
  mcqBody,
  mcqOk,
  meta,
  numericBody,
  pickNames,
  rupees,
  rupeesIn,
  sumOf,
  tfBody,
  type Body,
  type McqScenario,
  type TfEntry,
} from './L11.shared';

export const HIRE_TERMS = 'A hire purchase agreement in this question means: the goods are let on hire for instalments; the hirer may buy them by paying the last instalment; the hirer may return them at any time; and on default the owner may take them back and keep what has been paid as hire charges.';

export const HIRE_SCENARIOS: McqScenario[] = [
  {
    id: 'owner',
    text: '{s} delivered a {art} to {p} under a hire purchase agreement of 12 monthly instalments. {p} has paid 8 of them.',
    answer: '{s} is the owner, and {p} is a bailee of the {art} until the last instalment is paid',
    wrong: [
      err('{p} became the owner of the {art} on delivery', 'Treated hire purchase as a sale.', 'Delivery passes possession only; ownership passes on the last instalment.', true),
      err('{p} owns two-thirds of the {art}, and {s} owns the rest', 'Split ownership by the instalments paid.', 'Ownership does not pass in parts; nothing passes until the last instalment.'),
      err('{p} and {s} are joint owners of the {art} until the last instalment is paid', 'Invented a joint ownership.', 'The owner stays sole owner until the option is exercised.'),
    ],
    rule: 'A hire purchase is a bailment with an option to buy, so the ownership passes only when the last instalment is paid.',
  },
  {
    id: 'default',
    text: '{s} delivered a {art} to {p} under a hire purchase agreement of 12 monthly instalments. After paying 5 of them, {p} stopped paying without any excuse.',
    answer: '{s} may take back the {art} and keep the 5 instalments as hire charges',
    wrong: [
      err('{s} may only sue {p} for the unpaid instalments and cannot take back the {art}', 'Applied the rule for a sale on instalments.', 'That is the position of an unpaid seller who has parted with ownership; here {s} is still the owner.', true),
      err('{s} may take back the {art} but must refund the 5 instalments', 'Treated the instalments as part of a failed price.', 'They were paid as hire for the use of the {art}.'),
      err('{p} keeps the {art} as its owner, and owes only the balance', 'Treated hire purchase as a sale.', 'Ownership passes only on the last instalment.'),
    ],
    rule: 'Until the last instalment the hirer is a bailee, so on default the owner may take the goods back and keep the instalments paid as hire charges.',
  },
  {
    id: 'return',
    text: '{s} delivered a {art} to {p} under a hire purchase agreement of 12 monthly instalments. After paying 6 of them, {p} decided that the {art} was not wanted and returned it.',
    answer: '{p} owes no further instalments, and the 6 paid stay with {s} as hire charges',
    wrong: [
      err('{p} must still pay the other 6 instalments', 'Treated the hirer as a buyer bound to pay the price.', 'A hirer may end the hiring; a buyer cannot simply return goods and walk away from the price.', true),
      err('{s} must refund the 6 instalments', 'Treated the instalments as an advance.', 'They were paid as hire for the use of the {art}.'),
      err('{p} cannot return the {art} without the consent of {s}', 'Overlooked the printed terms.', 'The hirer may return the goods at any time.'),
    ],
    rule: 'A hirer is not bound to buy, so a hirer who returns the goods ends the hiring and owes no further instalments.',
  },
  {
    id: 'resale',
    text: '{s} delivered a {art} to {p} under a hire purchase agreement of 12 monthly instalments. After paying 7 of them, {p} sold the {art} to {q}.',
    answer: '{p} had no ownership to pass, being only a bailee',
    wrong: [
      err('{q} became the owner, because {p} was in possession', 'Treated possession as ownership.', 'A hirer holds the goods as a bailee, and {p} had not agreed to buy.', true),
      err('{q} became the owner of a share matching the 7 instalments paid', 'Split ownership by the instalments paid.', 'Nothing passes to the hirer until the last instalment, so there is no share to sell.'),
      err('{p} could sell, because the hirer may buy the {art}', 'Treated an option as ownership.', 'An option to buy gives no ownership until it is exercised.'),
    ],
    rule: 'A hirer is only a bailee until the last instalment, with an option and no duty to buy, so the hirer cannot sell as owner before that.',
  },
  {
    id: 'instalment-sale',
    text: '{s} sold a {art} to {p} for {amt}, payable in 12 monthly instalments. The contract says that the ownership passes to {p} at once. After paying 5 instalments, {p} stopped paying.',
    answer: '{s} may sue {p} for the unpaid instalments, but cannot take back the {art}',
    wrong: [
      err('{s} may take back the {art} and keep the 5 instalments', 'Treated every instalment deal as hire purchase.', 'Here the ownership passed at once, so this is a sale with payment by instalments, and {s} is only an unpaid seller.', true),
      err('{s} may take back the {art} and must refund the 5 instalments', 'Treated default as ending the sale.', 'The ownership has passed; the claim of {s} is for money.'),
      err('{p} may return the {art} and owe nothing more', 'Gave a buyer the right of a hirer.', 'A buyer who owns the goods is bound to pay the price.'),
    ],
    rule: 'Payment by instalments is allowed in a sale under Section 5(1); where the ownership passed at once, the seller’s claim on default is for the price.',
  },
  {
    id: 'job-work',
    text: '{p} left a {art} with {s} for repair, to be collected when the work is done. The charge for the work is {amt}.',
    answer: 'A bailment: {p} stays the owner, and {s} must return the {art} after the work',
    wrong: [
      err('A sale: {s} has received the {art}, and the charge is the price', 'Treated any delivery with a payment as a sale.', 'The money is paid for work, and the same {art} comes back to {p}.', true),
      err('A hire purchase: {p} will get the {art} after paying', 'Saw only payment followed by possession.', '{p} never gave up the ownership, so there is nothing to buy.'),
      err('An agreement to sell, because the ownership will pass on payment', 'Assumed ownership moves.', 'No ownership moves at all here.'),
    ],
    rule: 'In a bailment goods are delivered for a purpose and are to be returned; the ownership does not move, so it is not a sale.',
  },
];

export const HIRE_KEY: Record<string, string> = {
  owner: '{s} is the owner, and {p} is a bailee of the {art} until the last instalment is paid',
  default: '{s} may take back the {art} and keep the 5 instalments as hire charges',
  return: '{p} owes no further instalments, and the 6 paid stay with {s} as hire charges',
  resale: '{p} had no ownership to pass, being only a bailee',
  'instalment-sale': '{s} may sue {p} for the unpaid instalments, but cannot take back the {art}',
  'job-work': 'A bailment: {p} stays the owner, and {s} must return the {art} after the work',
};

export const mcqHireTemplate = bankMcq({
  id: 'L11.mcq-hire',
  conceptId: 'c5',
  difficulty: 'medium',
  ask: 'What is the legal position?',
  scenarios: HIRE_SCENARIOS,
  key: HIRE_KEY,
  hints: ['Find who owns the goods. A sale passes ownership; a hire purchase and a bailment do not, for now.'],
  conventions: [HIRE_TERMS],
});

export const HIRE_TF: TfEntry[] = [
  {
    id: 'bailee-t',
    text: 'Until the last instalment is paid, {p}, a hirer under a hire purchase agreement with {s}, is a bailee of the goods.',
    answer: true,
    reason: 'A hire purchase is a bailment with an option to buy, so the hirer is a bailee until the last instalment is paid.',
    mistake: 'Treated the hirer as a buyer.',
    why: 'The hirer has possession and an option, not ownership.',
  },
  {
    id: 'bound-f',
    text: '{p}, a hirer under a hire purchase agreement with {s}, is bound to buy the goods once the agreement is signed.',
    answer: false,
    reason: 'A hirer has an option to buy, not a duty to buy, and may end the hiring by returning the goods.',
    mistake: 'Treated an option as a duty.',
    why: 'That is the very thing that separates a hirer from a buyer.',
  },
  {
    id: 'sale-return-f',
    text: 'After a sale in which the ownership has passed, {p} may return the goods to {s} at will and stop paying the price.',
    answer: false,
    reason: 'A buyer who owns the goods is bound to pay the price; only a hirer may end the deal by returning the goods.',
    mistake: 'Gave a buyer the right of a hirer.',
    why: 'A sale is final once the ownership has passed.',
  },
  {
    id: 'bail-return-t',
    text: 'If {p} delivers goods to {s} for a purpose, on the terms that they are to come back to {p}, there is no sale.',
    answer: true,
    reason: 'That is a bailment: possession passes for a purpose and the goods are to be returned, so no ownership moves.',
    mistake: 'Treated any delivery as a sale.',
    why: 'A sale needs a transfer of ownership.',
  },
  {
    id: 'insolvency-t',
    text: '{s}, the owner under a hire purchase agreement with {p}, does not carry the risk of the insolvency of {p} in the way a seller on credit does.',
    answer: true,
    reason: 'An owner who is not paid an instalment may take the goods back, while a seller who has parted with ownership has only a claim for the price.',
    mistake: 'Treated the owner as an unpaid seller.',
    why: 'The owner still owns the goods, so they are not lost in the insolvency.',
  },
];

export const HIRE_TF_KEY: Record<string, boolean> = { 'bailee-t': true, 'bound-f': false, 'sale-return-f': false, 'bail-return-t': true, 'insolvency-t': true };

// ---------------------------------------------------------------- c5: set on a default

const SET_ID = 'L11.set-hire-default';
const SET_VERSION = 2;

/** The answer of part (a), rebuilt from the names. */
export const ownerAnswer = (F: string, H: string) => `${F} is the owner, and ${H} is a bailee`;

export const setHireDefaultTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c5', 'set', 'complex', 4, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const [F = ''] = pickNames(rng, FIRMS, 1);
    const [H = ''] = pickNames(rng, PEOPLE, 1);
    const art = rng.pick(ARTICLES);
    const down = rng.step(10000, 40000, 5000);
    const inst = rng.step(6000, 20000, 500);
    const total = rng.pick([12, 15, 18, 24]);
    const paid = rng.int(3, total - 4);
    const kept = down + paid * inst;
    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_ID, topicId: 'L11', conceptId: 'c5', difficulty: 'complex' as const, hints: [], working: [] };
    const a = mcqBody(rng, {
      prompt: rich(`(a) What was the position on the day ${H} stopped paying?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: `Ownership passes only on the last instalment, so ${H} was still a bailee.`,
      correct: ownerAnswer(F, H),
      errors: [
        err(`${H} is the owner, and ${F} is an unpaid seller`, 'Treated hire purchase as a sale.', 'Ownership passes on the last instalment, not on delivery.', true),
        err(`${F} and ${H} are joint owners in proportion to the money paid`, 'Split ownership by the money paid.', 'Ownership does not pass in parts.'),
        err(`${H} is the owner, because ${H} has paid more than the down payment`, 'Thought a part payment passes ownership.', 'Nothing short of the last instalment passes it.'),
      ],
    });
    const b = numericBody({
      prompt: rich(`(b) ${F} takes the ${art.item} back. How much money received from ${H} may ${F} keep?`),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `The down payment and the instalments paid are all kept as hire charges: ${rupees(down)} + ${paid} × ${rupees(inst)} = ${rupees(kept)}.`,
      answer: kept,
      errors: [
        err(paid * inst, 'Left out the down payment.', 'The down payment was paid under the same agreement, and it is kept too.', true),
        err(down, 'Kept only the down payment.', 'The instalments paid are hire charges as well.'),
        err(down + total * inst, 'Counted all the instalments, paid or not.', 'The question asks for money received; once the goods are taken back the unpaid instalments are not due.'),
      ],
    });
    const statement = rng.pick(HIRE_TF);
    const c = tfBody(statement, { s: F, p: H }, [], []);
    if (a === null || b === null) return null;
    return {
      prompt: rich(
        `${F} delivered a ${art.item} to ${H} under a hire purchase agreement: a down payment of ${rupees(down)} and ${total} monthly instalments of ${rupees(inst)}. ${H} paid the down payment and ${paid} instalments, and then stopped paying without any excuse. Answer each part.`,
      ),
      conventions: [SGA, HIRE_TERMS],
      hints: ['Who owns the goods until the last instalment?', 'What the hirer has paid was paid for the use of the goods.'],
      working: [{ title: 'Money kept', text: `${rupees(down)} + ${paid} × ${rupees(inst)} = ${rupees(kept)}` }],
      explanation: 'A hirer is a bailee with an option to buy, so the owner may take the goods back on default and keep what has been paid as hire charges.',
      items: [
        { ...base, ...a, id: id(1), kind: 'mcq', marks: 1 } as McqQuestion,
        { ...base, ...b, id: id(2), kind: 'numeric', marks: 1 } as NumericQuestion,
        { ...base, ...c, prompt: rich(`(c) ${c.prompt.text}`), id: id(3), kind: 'tf', marks: 2, conventions: [], hints: [], working: [] } as TfQuestion,
      ],
    };
  },
  verify(q) {
    const m = /^(.+?) delivered a .+? to (.+?) under a hire purchase agreement/.exec(q.prompt.text);
    const [down, inst] = rupeesIn(q.prompt.text);
    const paid = Number(/ and (\d+) instalments, and then/.exec(q.prompt.text)?.[1]);
    const [a, b, c] = q.items;
    if (!m || down === undefined || inst === undefined || !paid) return false;
    if (q.items.length !== 3 || a?.kind !== 'mcq' || b?.kind !== 'numeric' || c?.kind !== 'tf') return false;
    const statement = c.prompt.text.replace(`(c) ${TF_ASK}\n\n`, '');
    return (
      mcqOk(a, ownerAnswer(m[1] ?? '', m[2] ?? '')) &&
      b.answer === down + paid * inst &&
      judge(HIRE_TF, HIRE_TF_KEY, statement) === c.answer &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

export const hireTemplates: Template[] = [mcqHireTemplate, setHireDefaultTemplate] as Template[];
