/**
 * L09 case templates: a set of linked questions on who bears a loss, 7-mark law cases laid out as
 * provision, facts applied, conclusion, variation and variation conclusion, and a 6-mark answer
 * distinguishing bailment from pledge.
 */
import type { LongQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { ACT, TF_ASK, err, fill, lawCaseTemplate, meta, pickVars, readBack, type Body, type LawCase } from './L09.shared';

// ---------------------------------------------------------------- c3: set on who bears the loss

export interface LossEvent {
  id: string;
  /** What happened, with tokens. */
  text: string;
  reason: string;
  mistake: string;
  why: string;
}

export const EVENTS: LossEvent[] = [
  {
    id: 'theft-care',
    text: 'Thieves broke a strong lock on {q}’s shed, where the generator was kept as a careful owner would keep it, and stole it.',
    reason: 'Under Sections 151 and 152, in the absence of a special contract, a bailee who has taken the care of a person of ordinary prudence is not responsible for the loss.',
    mistake: 'Treated the bailee as an insurer.',
    why: 'A bailee who took due care does not answer for the loss.',
  },
  {
    id: 'cyclone-care',
    text: 'During the hire a cyclone wrecked the generator, though {q} had done all a careful owner could to protect it.',
    reason: 'Under Sections 151 and 152, in the absence of a special contract, a bailee who has taken the care of a person of ordinary prudence is not responsible for the loss.',
    mistake: 'Treated the bailee as an insurer.',
    why: 'A bailee who took due care does not answer for the destruction of the goods.',
  },
  {
    id: 'wear',
    text: 'The generator wore out somewhat through ordinary, careful running on the farm during the hire.',
    reason: 'Section 152 relieves a bailee who has taken the required care from responsibility for deterioration of the goods, and the running was the very use agreed.',
    mistake: 'Charged the bailee with ordinary wear from the agreed use.',
    why: 'Deterioration without any failure of care is not the bailee’s loss.',
  },
  {
    id: 'open-yard',
    text: '{q} left the generator overnight beside the public road, unlocked, and it was stolen.',
    reason: 'Section 151 requires the care a person of ordinary prudence would take of that person’s own goods, and leaving the generator unlocked beside a road falls short of it.',
    mistake: 'Blamed the thief and ignored the lack of care.',
    why: 'The bailee’s own carelessness allowed the theft.',
  },
  {
    id: 'other-use',
    text: 'Without asking {p}, {q} took the generator to a wedding hall in the city and ran it there. It broke down, though {q} ran it carefully.',
    reason: 'Under Section 154 a bailee who makes a use not allowed by the bailment must compensate the bailor for damage arising from or during that use, even without negligence.',
    mistake: 'Thought negligence must be shown.',
    why: 'Section 154 attaches to the unauthorised use itself.',
  },
  {
    id: 'late',
    text: '{q} did not return the generator on 30 June and gave no reason. A cyclone wrecked it on 10 July, though {q} did all a careful owner could to protect it.',
    reason: 'Under Section 161 a bailee who by default does not return the goods at the proper time is responsible for any loss, destruction or deterioration from that time.',
    mistake: 'Applied Section 152 after the time for return had passed.',
    why: 'From the default the risk is the bailee’s, whatever the care taken.',
  },
  {
    id: 'special',
    text: 'When hiring it, {q} agreed in writing to answer for any loss of the generator whatever the cause. Lightning destroyed it, though {q} took every care.',
    reason: 'Section 152 protects a careful bailee only in the absence of a special contract, and here {q} agreed to answer for any loss.',
    mistake: 'Overlooked the special contract.',
    why: 'Section 152 itself allows for a special contract.',
  },
];

/** Whether each event makes the bailee answer for the loss, kept apart from the bank. */
export const EVENT_KEY: Record<string, boolean> = { 'theft-care': false, 'cyclone-care': false, wear: false, 'open-yard': true, 'other-use': true, late: true, special: true };

const LETTERS = ['a', 'b', 'c'] as const;
export const LOSS_INTRO = 'Consider each event below separately, as if it were the only thing that happened.';
const claim = (letter: string, q: string) => `Under event (${letter}) alone, ${q} must answer to the bailor for the loss or damage.`;
const verdictOf = (id: string) => EVENT_KEY[id] === true;

export const setLossEventsTemplate: Template<SetQuestion> = {
  ...meta('L09.set-loss-events', 'c3', 'set', 'complex', 6),
  generate(rng, ctx): Body<SetQuestion> | null {
    const v = pickVars(rng);
    const picked = rng.shuffle(EVENTS).slice(0, 3);
    const answers = picked.map((e) => verdictOf(e.id));
    if (answers.every(Boolean) || answers.every((a) => !a)) return null;
    const id = 'L09.set-loss-events';
    const items: TfQuestion[] = picked.map((e, n) => {
      const answer = verdictOf(e.id);
      const reason = fill(e.reason, v);
      return {
        id: `gen:${id}:1:${ctx.seed}#${n + 1}`,
        templateId: id,
        topicId: 'L09',
        conceptId: 'c3',
        kind: 'tf',
        difficulty: 'complex',
        marks: 2,
        prompt: { text: `${TF_ASK}\n\n${claim(LETTERS[n] ?? 'a', v.q ?? '')}` },
        conventions: [ACT],
        hints: [],
        working: [],
        explanation: `${answer ? 'True' : 'False'}. ${reason}`,
        answer,
        reason,
        errors: [err(!answer, e.mistake, e.why, true)],
      };
    });
    const list = picked.map((e, n) => `(${LETTERS[n]}) ${fill(e.text, v)}`).join('\n');
    return {
      prompt: rich(`${v.p} let out a diesel generator on hire to ${v.q} until 30 June, to run a pump on ${v.q}’s farm. No special contract was made unless an event says so. ${LOSS_INTRO}\n\n${list}`),
      conventions: [ACT],
      hints: ['Did the bailee take the care of a person of ordinary prudence?', 'Is there a special contract, an unauthorised use or a late return?'],
      working: picked.map((e, n) => ({ title: `Event (${LETTERS[n]})`, text: `${verdictOf(e.id) ? 'The bailee answers' : 'The bailee does not answer'}. ${fill(e.reason, v)}` })),
      explanation: 'Sections 151 and 152 leave the loss on the bailor when the bailee took due care and made no special contract; Sections 151, 154 and 161 throw it on the bailee for want of care, unauthorised use or late return.',
      items,
    };
  },
  verify(q) {
    const [, list] = q.prompt.text.split('\n\n');
    const lines = (list ?? '').split('\n');
    if (lines.length !== 3 || q.items.length !== 3) return false;
    return (
      lines.every((line, n) => {
        const text = line.replace(/^\([abc]\) /, '');
        const hits = EVENTS.filter((e) => readBack(e.text, text) !== null);
        const item = q.items[n];
        const event = hits[0];
        return hits.length === 1 && event !== undefined && item?.kind === 'tf' && item.answer === verdictOf(event.id) && item.prompt.text.includes(`Under event (${LETTERS[n]}) alone`);
      }) && q.items.reduce((s, i) => s + i.marks, 0) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c3: law cases on the bailee's liability

export const LOSS_CASES: LawCase[] = [
  {
    facts: '{p} paid {co} Warehousing to store two hundred bags of rice. The manager of {co} Warehousing knew the roof over that bay leaked, but did nothing and moved nothing, though dry space was free. Monsoon rain ruined the rice, and {p} claims its value.',
    ask: 'Is {co} Warehousing liable? What would be your answer if the roof had been sound and the rice had been ruined by a flood of a kind never seen in that town, in spite of every precaution a careful trader would take?',
    provision: 'Under Section 151, in all cases of bailment the bailee must take as much care of the goods as a person of ordinary prudence would, in similar circumstances, take of that person’s own goods of the same bulk, quality and value. Under Section 152, in the absence of a special contract, a bailee who has taken that care is not responsible for loss, destruction or deterioration of the goods.',
    applied: '{co} Warehousing is the bailee. A person of ordinary prudence would not leave rice under a known leak when dry space was free, so it did not take the care Section 151 requires.',
    conclusion: '{co} Warehousing is liable to {p} for the value of the rice.',
    variation: 'If the roof was sound and every precaution was taken, the bailee has taken the care Section 151 requires, and no special contract is stated, so Section 152 applies.',
    variationConclusion: '{co} Warehousing is not liable, and the loss falls on {p}.',
    hints: ['Would a person of ordinary prudence have acted this way with their own rice?', 'Sections 151 and 152 answer both limbs.'],
  },
  {
    facts: '{p} lent a car to {q} for a trip to the next town. {q} drove well beyond that town to a hill station, without telling {p}. On the way a landslide damaged the car, though {q} was driving with full care.',
    ask: 'Is {q} liable to {p} for the damage? What would be your answer if {p} had agreed by telephone, before the journey went further, that {q} could go on to the hill station?',
    provision: 'Under Section 154, if the bailee makes any use of the goods bailed which is not according to the conditions of the bailment, the bailee is liable to make compensation to the bailor for any damage arising to the goods from or during such use. Under Section 152, in the absence of a special contract, a bailee who has taken the care required by Section 151 is not responsible for the loss.',
    applied: 'The car was lent for a trip to the next town only. Driving on to the hill station was a use not according to the conditions of the bailment, and the damage arose during that use, so it does not matter that {q} drove with care.',
    conclusion: '{q} is liable to compensate {p} for the damage.',
    variation: 'If {p} agreed to the longer trip, the use was according to the conditions of the bailment, so Section 154 does not apply, and {q} took due care.',
    variationConclusion: '{q} is not liable under Section 152, and the loss falls on {p}.',
    hints: ['Was the use according to the conditions of the bailment?', 'Does Section 154 need negligence?'],
  },
  {
    facts: '{p} stored one hundred bags of wheat with {q}, a grain dealer. Without asking {p}, {q} tipped the wheat into a bin with {q}’s own wheat of a different grade, and the two can no longer be told apart or separated.',
    ask: 'What is the right of {p}? What would be your answer if {q} had mixed the bags with {q}’s own bags in a stack, each bag still marked, so that they could be sorted?',
    provision: 'Under Section 157, if the bailee without the bailor’s consent mixes the goods with the bailee’s own goods so that they cannot be separated, the bailor is entitled to be compensated by the bailee for the loss of the goods. Under Section 156, if they can be separated, the property in the goods remains in the parties respectively, but the bailee must bear the expense of separation and any damage arising from the mixture.',
    applied: '{q} mixed the wheat without consent, and the wheat of {p} cannot be separated from the rest.',
    conclusion: '{p} is entitled to be compensated by {q} for the loss of the wheat.',
    variation: 'If the bags can be sorted, Section 156 applies, so each party keeps the property in that party’s own bags.',
    variationConclusion: '{p} remains owner of the bags, and {q} must bear the expense of sorting them and any damage from the mixture.',
    hints: ['Was there consent to the mixture?', 'Can the goods be separated? Sections 156 and 157 turn on that.'],
  },
];

export const longLossTemplate = lawCaseTemplate({ id: 'L09.long-bailee-case', conceptId: 'c3', difficulty: 'complex', cases: LOSS_CASES });

// ---------------------------------------------------------------- c6: law cases on lien

export const LIEN_CASES: LawCase[] = [
  {
    facts: '{p} owed {q}, a tailor, an unpaid bill for shirts stitched last year. {p} then gave {q} cloth for a suit, agreeing the stitching charge. The suit is ready. {p} offers the stitching charge for the suit, but {q} refuses to hand it over until last year’s bill is also paid.',
    ask: 'Is {q} entitled to keep the suit? What would be your answer if {p} and {q} had agreed by an express contract that {q} could hold any work of {p} for all sums owing?',
    provision: 'Under Section 170, a bailee who has rendered a service involving labour or skill on the goods bailed may, in the absence of a contract to the contrary, retain them until paid for those services. Under Section 171, a general lien for a general balance of account belongs to bankers, factors, wharfingers, attorneys of a High Court and policy-brokers; no other person has it without an express contract to that effect.',
    applied: 'The tailor has a particular lien on the suit for the charge for stitching it, and {p} has offered that charge. A tailor is not named in Section 171, and no express contract exists, so the suit cannot be held for last year’s bill.',
    conclusion: '{q} is not entitled to keep the suit, and must deliver it on payment of its stitching charge.',
    variation: 'With an express contract to hold work for all sums owing, the last words of Section 171 give the tailor a general lien by agreement.',
    variationConclusion: '{q} may keep the suit until all the sums owing are paid.',
    hints: ['Is a tailor’s lien particular or general?', 'Who has a general lien without an express contract?'],
  },
  {
    facts: '{co} Commission Agents, a factor, holds jute sent by {p} for sale. {p} owes the firm commission on earlier, unconnected consignments and demands the jute back. The firm refuses until the whole balance is paid. There is no contract on the point.',
    ask: 'Can the firm refuse? What would be your answer if the jute were held instead by {q}, a carrier who is not a factor, for the unpaid charges on earlier, unconnected carriage?',
    provision: 'Under Section 171, bankers, factors, wharfingers, attorneys of a High Court and policy-brokers may, in the absence of a contract to the contrary, retain as security for a general balance of account any goods bailed to them; no other person may do so without an express contract to that effect.',
    applied: 'A factor is named in Section 171, the jute was bailed to the firm, and there is no contract to the contrary, so the firm has a general lien for the balance.',
    conclusion: 'The firm can refuse to return the jute until the general balance is paid.',
    variation: 'A carrier is not named in Section 171 and has no express contract, so it has no general lien for the earlier charges.',
    variationConclusion: '{q} cannot retain the jute for the charges on earlier, unconnected carriage.',
    hints: ['Is the holder one of the five classes in Section 171?', 'What must any other bailee show?'],
  },
  {
    facts: '{p} left a tractor at {co} Garage for an engine overhaul. The garage finished the work and let {p} drive the tractor away on {p}’s promise to pay on Monday. {p} did not pay, and when {p} brought the tractor in for a wash a week later the garage held on to it for the old bill, though {p} had paid for the wash.',
    ask: 'Has the garage a lien for the overhaul? What would be your answer if the garage had kept the tractor from the start, and {p} had never taken it away?',
    provision: 'Under Section 170, a bailee who has rendered a service involving labour or skill on the goods bailed may, in the absence of a contract to the contrary, retain them until paid for those services. A lien is a right to retain, so it depends on the bailee keeping possession and is lost when the bailee voluntarily gives up the goods.',
    applied: 'The overhaul gave the garage a particular lien, but the garage voluntarily let {p} take the tractor. The lien ended then and did not revive when the tractor came back for different work, and a garage has no general lien under Section 171.',
    conclusion: 'The garage has no lien for the overhaul; it has only a claim against {p} for the bill.',
    variation: 'If the garage never gave up possession, its right under Section 170 continues until it is paid.',
    variationConclusion: 'The garage could retain the tractor until paid for the overhaul.',
    hints: ['What does a lien depend on?', 'A lien for one job does not cover goods held for another job.'],
  },
];

export const longLienTemplate = lawCaseTemplate({ id: 'L09.long-lien-case', conceptId: 'c6', difficulty: 'complex', cases: LIEN_CASES });

// ---------------------------------------------------------------- c8: law cases on pledge by non-owners

export const PLEDGE_CASES: LawCase[] = [
  {
    facts: '{p} sent a stock of carpets to {q}, a mercantile agent, for sale. Needing cash, {q} pledged the carpets to {co} Bank in the ordinary course of {q}’s business as an agent. The bank acted in good faith and had no notice that {q} lacked authority to pledge. {p} now demands the carpets from the bank.',
    ask: 'Can {p} recover the carpets without paying the bank? What would be your answer if the manager of the bank had known at the time that {q} had no authority to pledge?',
    provision: 'Under Section 178, where a mercantile agent is, with the consent of the owner, in possession of goods or documents of title to goods, any pledge made when acting in the ordinary course of business of a mercantile agent is as valid as if expressly authorised by the owner, provided the pawnee acts in good faith and has not at the time of the pledge notice that the pawnor has no authority to pledge.',
    applied: '{q} is a mercantile agent holding the carpets with the consent of {p}, and pledged them in the ordinary course of business. The bank acted in good faith and without notice, so every condition of Section 178 is met.',
    conclusion: 'The pledge is valid, and {p} cannot recover the carpets without paying what is due to the bank.',
    variation: 'If the bank knew that {q} had no authority, it had notice at the time of the pledge, so the proviso to Section 178 is not met.',
    variationConclusion: 'The pledge does not bind {p}, who can recover the carpets from the bank.',
    hints: ['Check each condition of Section 178.', 'What must the pawnee not know?'],
  },
  {
    facts: '{q} induced {p} by a fraudulent misrepresentation to sell a car to {q}. Before {p} discovered the fraud, {q} pledged the car to {r}, a moneylender, who acted in good faith and without notice of the fraud. {p} has now rescinded the sale and claims the car from {r}.',
    ask: 'Can {p} recover the car from {r} without paying the loan? What would be your answer if {p} had rescinded the sale before {q} made the pledge?',
    provision: 'Under Section 178A, when the pawnor has obtained possession of the goods under a contract voidable under Section 19 or Section 19A, but the contract has not been rescinded at the time of the pledge, the pawnee acquires a good title to the goods, provided the pawnee acts in good faith and without notice of the pawnor’s defect of title.',
    applied: 'The sale was voidable for fraud and had not been rescinded when the car was pledged, and {r} acted in good faith without notice, so {r} acquired a good title as pawnee. Later rescission does not undo that.',
    conclusion: '{p} cannot recover the car from {r} without paying what is due on the pledge.',
    variation: 'If the sale was rescinded before the pledge, the condition in Section 178A is not met.',
    variationConclusion: '{r} gets no good title, and {p} can recover the car.',
    hints: ['Was the contract rescinded at the time of the pledge?', 'Did the pawnee act in good faith?'],
  },
  {
    facts: '{p} pledged gold bangles to {q} as security for a loan of ₹ 1,00,000. Without telling {p}, {q} pledged the same bangles to {r} for a loan of ₹ 1,60,000. {p} now offers to pay {r} the ₹ 1,00,000 and asks for the bangles, but {r} demands ₹ 1,60,000. No interest is due.',
    ask: 'How much must {p} pay {r} to get the bangles back? What would be your answer if {q} had not been a pawnee at all, but had stolen the bangles from {p}?',
    provision: 'Under Section 179, where a person pledges goods in which that person has only a limited interest, the pledge is valid to the extent of that interest.',
    applied: 'As pawnee, {q} had only a limited interest in the bangles, measured by the debt of ₹ 1,00,000 they secured. The pledge to {r} is valid only to that extent.',
    conclusion: '{p} can recover the bangles from {r} on paying ₹ 1,00,000. {r} must look to {q} for the rest.',
    variation: 'A thief has no interest in the goods at all, and Sections 178, 178A and 179 do not help, however honest the pawnee.',
    variationConclusion: 'The pledge gives {r} no right, and {p} can recover the bangles without paying anything.',
    hints: ['What interest did the first pawnee have to pledge?', 'Section 179 fixes the extent.'],
  },
];

export const longPledgeTemplate = lawCaseTemplate({ id: 'L09.long-pledge-case', conceptId: 'c8', difficulty: 'complex', cases: PLEDGE_CASES });

// ---------------------------------------------------------------- c9: law cases on the pawnee's rights

export const PAWNEE_CASES: LawCase[] = [
  {
    facts: '{p} pledged silverware to {co} Bank for a loan of ₹ 3,00,000, repayable on 31 March. {p} did not repay. The bank gave {p} reasonable notice of sale and sold the silverware for ₹ 2,40,000. No interest or expenses are due. The bank claims the difference, and {p} says the sale ended the debt.',
    ask: 'Is {p} right? What would be your answer if the silverware had been sold for ₹ 3,50,000?',
    provision: 'Under Section 176, if the pawnor makes default, the pawnee may sue on the debt and retain the goods as collateral security, or may sell the goods on giving the pawnor reasonable notice of the sale. If the proceeds are less than the amount due, the pawnor remains liable for the balance. If they are greater, the pawnee must pay over the surplus to the pawnor.',
    applied: '{p} defaulted, and the bank gave reasonable notice, so the sale was within Section 176. The proceeds of ₹ 2,40,000 are less than the ₹ 3,00,000 due.',
    conclusion: '{p} is wrong and remains liable to the bank for the balance of ₹ 60,000.',
    variation: 'If the proceeds were ₹ 3,50,000, they exceed the amount due of ₹ 3,00,000 by ₹ 50,000.',
    variationConclusion: 'The bank must pay the surplus of ₹ 50,000 over to {p}.',
    hints: ['What does Section 176 say about a shortfall?', 'And about a surplus?'],
  },
  {
    facts: '{p} pledged a diamond necklace to {q}, a moneylender, with repayment due on 30 June. {p} missed that date. On 20 August, before any sale had taken place, {p} offered {q} the loan, the interest and the expenses caused by the default. {q} refused, saying the right to the necklace was lost on 30 June.',
    ask: 'Is {q} entitled to refuse? What would be your answer if {q} had already sold the necklace on 10 August after reasonable notice?',
    provision: 'Under Section 177, if a time is stipulated for the payment of the debt, and the pawnor makes default, the pawnor may redeem the goods pledged at any subsequent time before their actual sale, but must also pay any expenses which have arisen from the default.',
    applied: 'The necklace had not been sold on 20 August, and {p} offered all that was due together with the expenses of the default, so {p} was within Section 177.',
    conclusion: '{q} is not entitled to refuse and must return the necklace.',
    variation: 'If the necklace had already been actually sold, the time for redemption under Section 177 had passed, and the sale after reasonable notice was within Section 176.',
    variationConclusion: '{p} cannot redeem the necklace, and has only the right to any surplus from the sale.',
    hints: ['When does the right to redeem end?', 'What must a defaulting pawnor pay?'],
  },
  {
    facts: '{p} had an unsecured loan from {co} Finance, a moneylender and not a bank. Later {p} took a second loan from {co} Finance and pledged shares for that second loan only. {p} has repaid the second loan in full and asks for the shares. {co} Finance refuses until the earlier unsecured loan is also repaid. There is no contract on the point.',
    ask: 'Can {co} Finance retain the shares? What would be your answer if that other loan had been made after the pledge, and there was nothing to the contrary in the dealings of the parties?',
    provision: 'Under Section 174, the pawnee shall not, in the absence of a contract to that effect, retain the goods pledged for any debt or promise other than that for which they are pledged; but such a contract, in the absence of anything to the contrary, is presumed in regard to subsequent advances made by the pawnee.',
    applied: 'The shares were pledged for the second loan alone, which has been repaid. The unsecured loan came earlier, so it is not a subsequent advance, no contract covers it, and {co} Finance is not a banker with a general lien under Section 171.',
    conclusion: '{co} Finance cannot retain the shares and must return them to {p}.',
    variation: 'A loan made after the pledge is a subsequent advance, so a contract to hold the goods for it is presumed under Section 174.',
    variationConclusion: '{co} Finance may retain the shares until that later loan is also repaid.',
    hints: ['Was the other loan made before or after the pledge?', 'Section 174 has a presumption for one of these.'],
  },
];

export const longPawneeTemplate = lawCaseTemplate({ id: 'L09.long-pawnee-case', conceptId: 'c9', difficulty: 'complex', cases: PAWNEE_CASES, version: 2 });

// ---------------------------------------------------------------- c7: distinguish bailment from pledge

export const DISTINCTIONS = [
  'Purpose: a bailment may be for any purpose, such as repair, storage or carriage (Section 148); a pledge is only for security for a debt or promise (Section 172).',
  'Relation: every pledge is a bailment, but not every bailment is a pledge.',
  'Parties: in a bailment they are the bailor and the bailee; in a pledge they are the pawnor and the pawnee.',
  'Consideration: a bailment may be made with or without consideration; a pledge is always made for consideration, the debt or promise it secures.',
  'Right on non-payment: a bailee with a lien may only retain the goods (Sections 170 and 171); a pawnee may also sell them after reasonable notice (Section 176).',
  'Use of the goods: a bailee may use them as the bailment allows, as a hirer does; a pawnee holds them only as security and has no right to use them.',
] as const;

const DISTINGUISH_PROMPTS = ['{p} says that leaving a watch for repair and leaving it as security for a loan are both just bailments, so the law treats them alike. Distinguish a bailment from a pledge on six points.', '{co} Bank trains new staff on loans against goods. Set out six differences between a bailment and a pledge for that training.', '{p} has been asked to sign one paper as a bailor and another as a pawnor. Explain to {p}, on six points, how a bailment differs from a pledge.'];

export const longDistinguishTemplate: Template<LongQuestion> = {
  ...meta('L09.long-distinguish', 'c7', 'long', 'medium', 6, 2),
  generate(rng): Body<LongQuestion> {
    return {
      prompt: { text: fill(rng.pick(DISTINGUISH_PROMPTS), pickVars(rng)) },
      conventions: [ACT],
      hints: ['Think of purpose, relation, parties, consideration, the right on non-payment and use of the goods.'],
      working: [{ title: 'Plan the answer', text: 'One mark for each point, stating the position in both contracts.' }],
      explanation: 'A pledge is a bailment for one purpose only, security for a debt or promise, and it gives the pawnee a right of sale after reasonable notice that an ordinary bailee does not have.',
      steps: DISTINCTIONS.map((text) => ({ text, marks: 1 })),
    };
  },
  verify(q) {
    return (
      q.steps.length === DISTINCTIONS.length &&
      q.steps.every((s, i) => s.text === DISTINCTIONS[i] && s.marks === 1) &&
      q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks &&
      DISTINGUISH_PROMPTS.some((pattern) => readBack(pattern, q.prompt.text) !== null)
    );
  },
};

export const caseTemplates: Template[] = [setLossEventsTemplate, longLossTemplate, longLienTemplate, longPledgeTemplate, longPawneeTemplate, longDistinguishTemplate];
