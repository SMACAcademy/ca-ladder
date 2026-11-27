/**
 * L13 transfer of title by a non-owner (concept c5): the rule in Section 27 that no one can give a
 * better title than the seller has, and the exceptions: estoppel, a mercantile agent, a joint owner,
 * a voidable contract not rescinded, and a seller or a buyer in possession (Sections 27 to 30).
 */
import type { CommonError, LongQuestion, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  SGA,
  TF_ASK,
  err,
  fill,
  fills,
  judgeStatement,
  mcqBody,
  mcqOk,
  meta,
  ownerSlots,
  rupees,
  rupeesIn,
  statementOf,
  stepMarks,
  sumOf,
  tfBody,
  tfTemplate,
  type Body,
  type Slots,
  type TfPair,
} from './L13.shared';

export const TITLE = {
  ma: 'The proviso to Section 27: sale by a mercantile agent',
  est: 'Section 27: the owner is precluded by conduct from denying the authority of the seller',
  jo: 'Section 28: sale by one of several joint owners',
  vc: 'Section 29: sale by a person in possession under a voidable contract',
  sp: 'Section 30(1): sale by a seller who stays in possession after a sale',
  bp: 'Section 30(2): sale by a buyer who has obtained possession with the consent of the seller',
  none: 'Section 27, the general rule: no exception applies, and the buyer gets no better title than the seller had',
} as const;

type TitleKey = keyof typeof TITLE;

interface TitleCase {
  id: TitleKey | 'thief';
  text: string;
  correct: TitleKey;
  errors: CommonError<string>[];
}

const MA_TEXT =
  '%O% left a car with %X%, a dealer in used cars, for sale at not less than an agreed price. %X% sold the car below that price to %C%, who bought it in good faith in the ordinary course of the business of %X%, with no notice of the limit set by %O%.';

const MA_ERRORS: CommonError<string>[] = [
  err(TITLE.none, 'Overlooked the mercantile agent exception.', 'A mercantile agent in possession with the consent of the owner, selling in the ordinary course of business, passes a good title to a buyer in good faith without notice of the lack of authority.', true),
  err(TITLE.est, 'Treated the case as one of estoppel.', 'Nothing the owner said or did held the dealer out as the owner; the protection comes from the mercantile agent proviso.'),
  err(TITLE.jo, 'Treated the dealer as a joint owner.', 'The dealer owned no share in the car and held it only as an agent for sale.'),
];

export const TITLE_CASES: readonly TitleCase[] = [
  { id: 'ma', text: MA_TEXT, correct: 'ma', errors: MA_ERRORS },
  {
    id: 'jo',
    text: '%O% and %X% jointly own a truck. With the permission of %O%, %X% has sole possession of it. %X% sold the truck to %C%, who bought it in good faith without notice that %X% had no authority to sell the share of %O%.',
    correct: 'jo',
    errors: [
      err(TITLE.none, 'Overlooked the joint owner exception.', 'Under Section 28 a joint owner in sole possession by permission of the co-owners passes a good title to a buyer in good faith without notice of the lack of authority.', true),
      err(TITLE.ma, 'Treated the joint owner as a mercantile agent.', 'The seller was a co-owner, not an agent in the business of selling the goods of others.'),
      err(TITLE.vc, 'Looked for a voidable contract.', 'The seller held the truck as a co-owner; no contract induced by fraud or the like was involved.'),
    ],
  },
  {
    id: 'vc',
    text: '%X% obtained a diamond ring from %O% by fraud, so the contract was voidable at the option of %O%. Before %O% rescinded it, %X% sold the ring to %C%, who bought it in good faith without notice of the fraud.',
    correct: 'vc',
    errors: [
      err(TITLE.none, 'Thought fraud means no title can pass.', 'A contract induced by fraud is voidable, not void; until it is rescinded, the person holding the goods under it can pass a good title under Section 29.', true),
      err(TITLE.est, 'Treated the case as one of estoppel.', 'The owner was deceived, and did nothing to hold the seller out as having authority.'),
      err(TITLE.bp, 'Treated the fraudster as a buyer in possession.', 'The seller had obtained the ring under a voidable contract; Section 29 is the provision for a title that is open to being avoided.'),
    ],
  },
  {
    id: 'sp',
    text: '%X% sold a tractor to %O%, who paid for it but left it with %X% for a week. Before %O% collected it, %X% sold and delivered the same tractor to %C%, who bought it in good faith without notice of the earlier sale.',
    correct: 'sp',
    errors: [
      err(TITLE.bp, 'Confused the seller in possession with the buyer in possession.', 'The person who sold twice was the original seller, who kept possession after the first sale; that is Section 30(1).', true),
      err(TITLE.none, 'Overlooked the seller in possession exception.', 'Under Section 30(1) a seller who stays in possession and delivers the goods to a buyer in good faith without notice passes a good title.'),
      err(TITLE.ma, 'Treated the seller as a mercantile agent.', 'The seller was selling as owner, not as an agent for the first buyer.'),
    ],
  },
  {
    id: 'bp',
    text: '%X% agreed to buy a generator from %O%, on terms that it would remain the property of %O% until the price was paid, and with the consent of %O% obtained possession of it. Before paying, %X% sold and delivered the generator to %C%, who bought it in good faith without notice of the rights of %O%.',
    correct: 'bp',
    errors: [
      err(TITLE.sp, 'Confused the buyer in possession with the seller in possession.', 'The person who resold had agreed to buy and got possession with the consent of the seller; that is Section 30(2).', true),
      err(TITLE.none, 'Overlooked the buyer in possession exception.', 'Under Section 30(2) a buyer in possession with the consent of the seller passes a good title by delivering to a person in good faith without notice of the rights of the seller.'),
      err(TITLE.vc, 'Looked for a voidable contract.', 'Nothing in the facts made the contract voidable; the buyer simply had possession before ownership.'),
    ],
  },
  {
    id: 'est',
    text: '%O% told %C% that the motorcycle in the shop of %X% belonged to %X% and could be bought from %X%. Relying on that, %C% bought the motorcycle from %X% in good faith, though it in fact belonged to %O%.',
    correct: 'est',
    errors: [
      err(TITLE.none, 'Overlooked estoppel.', 'Section 27 itself saves the buyer where the owner, by conduct, is precluded from denying the authority of the seller to sell.', true),
      err(TITLE.ma, 'Treated the shopkeeper as a mercantile agent.', 'Nothing shows that the owner had entrusted the motorcycle to the shop for sale; the buyer relies on what the owner said.'),
      err(TITLE.jo, 'Treated the shopkeeper as a joint owner.', 'The shopkeeper had no share in the motorcycle.'),
    ],
  },
  {
    id: 'thief',
    text: '%X% stole a laptop from %O% and sold it to %C%, a second-hand dealer, who bought it in good faith for full value without notice of the theft.',
    correct: 'none',
    errors: [
      err(TITLE.vc, 'Treated the thief like a party to a voidable contract.', 'A thief has no title at all, voidable or otherwise, so no exception helps the buyer.', true),
      err(TITLE.ma, 'Treated the thief as a mercantile agent.', 'The goods were never entrusted to anyone with the consent of the owner.'),
      err(TITLE.est, 'Found estoppel without any conduct of the owner.', 'The owner did nothing to lead the buyer to believe that the thief could sell.'),
    ],
  },
];

const TITLE_ASK = / Which provision decides whether .+ gets a good title\?$/;

export const mcqTitleExceptionTemplate: Template<McqQuestion> = {
  ...meta('L13.mcq-title-exception', 'c5', 'mcq', 'easy', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const c = rng.pick(TITLE_CASES);
    const slots = ownerSlots(rng);
    return mcqBody(rng, {
      prompt: rich(`${fill(c.text, slots)} Which provision decides whether ${slots.C} gets a good title?`),
      conventions: [SGA, 'The buyer acted in good faith throughout.'],
      hints: ['Start from the rule: no one can give a better title than the seller has.', 'Then ask who sold, and how that person came to hold the goods.'],
      working: [{ title: 'The provision', text: `${TITLE[c.correct]}.` }],
      explanation:
        c.correct === 'none'
          ? 'A thief has no title, and none of the exceptions applies, so the true owner can recover the goods.'
          : 'The seller was not the full owner, but this exception protects a buyer in good faith without notice.',
      correct: TITLE[c.correct],
      errors: c.errors,
    });
  },
  verify(q) {
    const scenario = q.prompt.text.replace(TITLE_ASK, '');
    const c = TITLE_CASES.find((x) => fills(x.text, scenario));
    return c !== undefined && TITLE_ASK.test(q.prompt.text) && mcqOk(q, TITLE[c.correct]);
  },
};

export const TITLE_PAIRS: readonly TfPair[] = [
  {
    truth: 'A buyer from %X%, a mercantile agent selling the goods of %O% without authority, gets no protection if the buyer knew at the time of the sale that %X% had no authority to sell.',
    lie: 'A buyer from %X%, a mercantile agent selling the goods of %O% without authority, gets a good title even if the buyer knew at the time of the sale that %X% had no authority to sell.',
    rule: 'The proviso to Section 27 protects a buyer from a mercantile agent only if the buyer acts in good faith and has no notice, at the time of the contract, that the agent has no authority to sell.',
    slip: 'Left out the good faith and notice condition.',
    slipWhy: 'A buyer who knows of the lack of authority is not protected.',
  },
  {
    truth: 'The protection for buyers from a mercantile agent applies only where %X% was in possession of the goods of %O% with the consent of %O%.',
    lie: 'The protection for buyers from a mercantile agent applies even where %X% obtained possession of the goods of %O% without the consent of %O%.',
    rule: 'The proviso to Section 27 applies only to a mercantile agent in possession of the goods, or of the documents of title to them, with the consent of the owner.',
    slip: 'Left out the consent of the owner.',
    slipWhy: 'Without the consent of the owner to the possession, the general rule applies.',
  },
  {
    truth: 'If %O% rescinds the voidable contract under which %X% obtained the goods before %X% sells them, a buyer from %X% gets no title, even in good faith.',
    lie: 'If %O% rescinds the voidable contract under which %X% obtained the goods before %X% sells them, a buyer from %X% still gets a good title, as long as the buyer acts in good faith.',
    rule: 'Section 29 protects a buyer only where the voidable contract had not been rescinded at the time of the sale.',
    slip: 'Overlooked the timing of the rescission.',
    slipWhy: 'Once the contract is rescinded the seller has no title left to pass.',
  },
  {
    truth: 'A person who buys stolen goods from %X% in good faith and for value gets no title as against %O%, the true owner.',
    lie: 'A person who buys stolen goods from %X% in good faith and for value gets a good title as against %O%, the true owner.',
    rule: 'Under Section 27 a buyer from a person who is not the owner and sells without the authority or consent of the owner gets no better title than the seller had, and a thief has none.',
    slip: 'Thought good faith and value cure a defect in title.',
    slipWhy: 'No exception protects a buyer from a thief.',
  },
  {
    truth: '%X%, who has agreed to buy goods from %O% and obtained possession of them with the consent of %O%, can pass a good title to a buyer in good faith even before %X% becomes the owner.',
    lie: '%X%, who has agreed to buy goods from %O% and obtained possession of them with the consent of %O%, cannot pass any title to anyone until %X% has paid %O% and become the owner.',
    rule: 'Under Section 30(2), a buyer in possession with the consent of the seller who delivers the goods to a person receiving them in good faith without notice of the rights of the seller passes a good title.',
    slip: 'Overlooked the buyer in possession exception.',
    slipWhy: 'Section 30(2) protects the person who buys from such a buyer.',
  },
];

export const tfTitleTemplate = tfTemplate({
  id: 'L13.tf-title',
  conceptId: 'c5',
  difficulty: 'medium',
  pairs: TITLE_PAIRS,
  slots: ownerSlots,
  hints: ['Each exception has its own conditions: possession with consent, good faith, no notice, or a contract not yet rescinded.'],
});

// ---------------------------------------------------------------- c5: set on a sale by a dealer

const SET_TITLE_ID = 'L13.set-title-dispute';
const SET_TITLE_VERSION = 2;

/** The conclusion in part (c), where the dealer is a thief: rebuilt from the names. */
export const thiefConclusion = (O: string, C: string) => `${C} gets no title, and ${O} can recover the car from ${C}`;

export const setTitleDisputeTemplate: Template<SetQuestion> = {
  ...meta(SET_TITLE_ID, 'c5', 'set', 'complex', 4, SET_TITLE_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const slots: Slots = ownerSlots(rng);
    const O = slots.O ?? '';
    const X = slots.X ?? '';
    const C = slots.C ?? '';
    const floor = rng.step(300000, 900000, 10000);
    const sold = floor - rng.step(20000, 80000, 5000);
    const id = (n: number) => `gen:${SET_TITLE_ID}:${SET_TITLE_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_TITLE_ID, topicId: 'L13', conceptId: 'c5', difficulty: 'complex' as const, conventions: [], hints: [], working: [] };
    const a = mcqBody(rng, {
      prompt: rich(`(a) Which provision decides whether ${C} gets a good title?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'The dealer is a mercantile agent in possession with the consent of the owner, selling in the ordinary course of business.',
      correct: TITLE.ma,
      errors: MA_ERRORS,
    });
    const pair = rng.pick(TITLE_PAIRS.slice(0, 2));
    const b = tfBody(pair, slots, rng.bool(), ['Recall the conditions in the proviso to Section 27.']);
    const c = mcqBody(rng, {
      prompt: rich(`(c) What would the position be if ${X} had stolen the car from the garage of ${O} instead of receiving it for sale?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'A thief has no title and no consent of the owner to possession, so the general rule in Section 27 applies.',
      correct: thiefConclusion(O, C),
      errors: [
        err(`${C} gets a good title, because ${C} bought in good faith from a dealer`, 'Protected a buyer from a thief.', 'The mercantile agent proviso needs possession with the consent of the owner; a thief has none, so the general rule in Section 27 applies.', true),
        err(`${C} gets a good title, because ${C} paid the full price`, 'Thought paying value cures a defect in title.', 'Value and good faith do not help a buyer from a thief.'),
        err(`${C} and ${O} share the loss of the car equally`, 'Split the loss between two innocent parties.', 'The law does not divide the loss: the owner keeps the title, and the buyer must look to the thief.'),
      ],
    });
    if (a === null || c === null) return null;
    return {
      prompt: rich(
        `${O} left a car with ${X}, a dealer in used cars, to sell for not less than ${rupees(floor)}. ${X} sold it for ${rupees(sold)} to ${C}, who bought it in good faith in the ordinary course of the business of ${X}, with no notice of the limit set by ${O}. ${X} has disappeared without paying anything to ${O}, and ${O} now claims the car from ${C}. Answer each part.`,
      ),
      conventions: [SGA],
      hints: ['Who is the dealer, and how did the dealer come to hold the car?', 'Part (c) changes how the seller got possession: does any exception still apply?'],
      working: [{ title: 'The provision', text: `${TITLE.ma}: ${C} gets a good title and ${O} cannot recover the car; the remedy of ${O} is against ${X}.` }],
      explanation: 'A buyer in good faith from a mercantile agent in possession with the consent of the owner is protected; a buyer from a thief is not.',
      items: [
        { ...base, ...a, id: id(1), kind: 'mcq', marks: 1 } as McqQuestion,
        { ...base, ...b, prompt: rich(`(b) ${b.prompt.text}`), id: id(2), kind: 'tf', marks: 2, conventions: [], hints: [], working: [] } as TfQuestion,
        { ...base, ...c, id: id(3), kind: 'mcq', marks: 1 } as McqQuestion,
      ],
    };
  },
  verify(q) {
    const m = /^(.+?) left a car with (.+?), a dealer in used cars, .+? to (.+?), who bought it in good faith/.exec(q.prompt.text);
    const [floor, sold] = rupeesIn(q.prompt.text);
    const [a, b, c] = q.items;
    if (!m || floor === undefined || sold === undefined || !(sold < floor)) return false;
    if (q.items.length !== 3 || a?.kind !== 'mcq' || b?.kind !== 'tf' || c?.kind !== 'mcq') return false;
    const statement = statementOf(b.prompt.text.replace(/^\(b\) /, ''));
    return (
      mcqOk(a, TITLE.ma) &&
      judgeStatement(TITLE_PAIRS, statement) === b.answer &&
      b.prompt.text.startsWith(`(b) ${TF_ASK}`) &&
      mcqOk(c, thiefConclusion(m[1] ?? '', m[3] ?? '')) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c5: short note on the exceptions

const NOTE_PROMPTS = [
  'Explain the rule that no one can give a better title than the seller has, and its exceptions under the Sale of Goods Act, 1930.',
  'A buyer in good faith may sometimes get a good title from a seller who is not the owner. Write a short note on these cases.',
  'Write a short note on the transfer of title by a person who is not the owner of the goods.',
] as const;

const NOTE_STEPS: [RegExp, string][] = [
  [/^The rule:/, 'The rule: under Section 27, where goods are sold by a person who is not their owner and who does not sell them with the authority or consent of the owner, the buyer gets no better title than the seller had, unless the owner is by conduct precluded from denying the authority of the seller to sell.'],
  [/^Mercantile agent:/, 'Mercantile agent: under the proviso to Section 27, a sale by a mercantile agent in possession of the goods or of the documents of title with the consent of the owner, acting in the ordinary course of business, gives a good title to a buyer in good faith without notice of the lack of authority.'],
  [/^Joint owner:/, 'Joint owner: under Section 28, a sale by one of several joint owners who has sole possession by permission of the co-owners gives a good title to a buyer in good faith without notice of the lack of authority.'],
  [/^Voidable contract:/, 'Voidable contract: under Section 29, a seller who obtained possession under a contract voidable for coercion, fraud, misrepresentation or undue influence, not rescinded at the time of the sale, gives a good title to a buyer in good faith without notice of the defect.'],
  [/^Seller or buyer in possession:/, 'Seller or buyer in possession: under Section 30(1), a seller who stays in possession after a sale, and under Section 30(2), a buyer who has obtained possession with the consent of the seller, can pass a good title by delivering the goods to a person who receives them in good faith without notice.'],
];

export const longTitleNoteTemplate: Template<LongQuestion> = {
  ...meta('L13.long-title-note', 'c5', 'long', 'medium', 5, 2),
  generate(rng): Body<LongQuestion> {
    return {
      prompt: rich(rng.pick(NOTE_PROMPTS)),
      conventions: [SGA],
      hints: ['One paragraph for the rule, then one for each group of exceptions, each with its section.'],
      working: [{ title: 'Plan the answer', text: 'The rule in Section 27 with estoppel; the mercantile agent; the joint owner; the voidable contract; the seller and the buyer in possession.' }],
      explanation:
        'The rule protects the owner; each exception protects a buyer in good faith where the owner trusted someone with the goods or the seller held them under a defeasible title. A resale by an unpaid seller under Section 54(3) is a further exception, taken up with the rights of an unpaid seller.',
      steps: NOTE_STEPS.map(([, text]) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return (
      NOTE_PROMPTS.some((p) => p === q.prompt.text) &&
      q.steps.length === NOTE_STEPS.length &&
      q.steps.every((s, i) => s.marks === 1 && (NOTE_STEPS[i]?.[0].test(s.text) ?? false)) &&
      stepMarks(q) === q.marks
    );
  },
};

export const titleTemplates: Template[] = [mcqTitleExceptionTemplate, tfTitleTemplate, setTitleDisputeTemplate, longTitleNoteTemplate] as Template[];
