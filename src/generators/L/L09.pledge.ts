/**
 * L09 pledge templates: true/false banks on the essentials of pledge, pledge by non-owners and the
 * rights of the pawnee and pawnor; multiple choice on whether a pledge is valid and on what passes
 * after the pawnee's sale.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { keyOf, tf } from './L09.bailment';
import { ACT, WHOLE, bankMcq, bankTf, err, mcqBody, mcqOk, meta, pickVars, rupees, rupeesIn, type Body, type McqScenario, type TfEntry } from './L09.shared';

// ---------------------------------------------------------------- c7: essentials of pledge

export const PLEDGE: TfEntry[] = [
  tf('definition', true, 'A pledge is the bailment of goods as security for the payment of a debt or the performance of a promise.', 'Section 172 defines a pledge in these words.', 'Thought a pledge is separate from a bailment.', 'Section 172 defines a pledge as a kind of bailment.'),
  tf('names', true, 'In a pledge the bailor is called the pawnor and the bailee is called the pawnee.', 'Section 172 gives these names to the two parties.', 'Reversed the names of the parties.', 'The pawnor gives the goods; the pawnee holds them as security.'),
  tf('constructive', true, 'Handing over the keys of a godown holding the goods can be enough delivery for a pledge.', 'A pledge is a bailment, and Section 149 accepts anything having the effect of putting the goods in the possession of the pawnee.', 'Thought the goods must physically move.', 'Delivery may be constructive.'),
  tf('every-pledge', true, 'Every pledge is a bailment, but not every bailment is a pledge.', 'Section 172 makes a pledge a bailment for one purpose only: security for a debt or promise.', 'Treated the two words as meaning the same.', 'A bailment may be for any purpose; a pledge is only for security.'),
  tf('owner-stays', true, 'The pawnor remains the owner of the goods during a pledge.', 'Section 172 makes the goods security only; the pawnee gets possession and the rights in Sections 173 to 176, not ownership.', 'Thought ownership passes to the lender.', 'The pawnor keeps ownership and may redeem the goods.'),
  tf('no-delivery', false, 'A trader who signs a paper pledging stock to a bank, but keeps the stock and gives the bank no control over it, has made a valid pledge.', 'A pledge under Section 172 is a bailment, so it needs delivery of the goods to the pawnee.', 'Thought a written promise alone makes a pledge.', 'Without delivery there is no bailment and so no pledge.'),
  tf('pawnee-owner', false, 'A pawnee becomes the owner of the goods as soon as the pawnor defaults.', 'On default Section 176 lets the pawnee sue, or sell on reasonable notice, and any surplus goes back to the pawnor; the pawnee does not become owner.', 'Thought default passes the goods to the lender.', 'The goods are only security.'),
  tf('land', false, 'A house can be pledged by handing its title deeds to the lender.', 'A pledge under Section 172 is a bailment of goods, so immovable property cannot be pledged.', 'Treated a house as goods.', 'A pledge concerns movable goods only.'),
  tf('free-use', false, 'A pawnee may freely use the goods pledged, because the pawnee has lent money on them.', 'The pawnee holds the goods only as security under Section 172, and as a bailee is liable for an unauthorised use under Section 154.', 'Treated security as a right of use.', 'Holding as security gives no right to use the goods.'),
  tf('every-bailment', false, 'Goods left with a repairer are pledged to the repairer.', 'Section 172 needs goods bailed as security for a debt or promise; goods left for repair are bailed for a different purpose.', 'Treated every bailment as a pledge.', 'A pledge is a bailment for security only.'),
];

export const tfPledgeTemplate = bankTf({
  id: 'L09.tf-pledge',
  conceptId: 'c7',
  difficulty: 'easy',
  entries: PLEDGE,
  key: keyOf(PLEDGE, ['definition', 'names', 'constructive', 'every-pledge', 'owner-stays']),
  hints: ['Section 172 defines a pledge.', 'A pledge is a bailment, so what does a bailment always need?'],
});

// ---------------------------------------------------------------- c8: pledge by non-owners

export const NON_OWNER: TfEntry[] = [
  tf('agent', true, 'A pledge by a mercantile agent in possession of goods with the owner’s consent, acting in the ordinary course of business, is as valid as if the owner had authorised it, if the pawnee acts in good faith without notice of want of authority.', 'Section 178 gives this effect to such a pledge.', 'Thought only an owner can ever pledge.', 'Section 178 is an exception to that rule.'),
  tf('documents', true, 'Section 178 covers a mercantile agent who with the owner’s consent holds a document of title to goods as well as one who holds the goods.', 'Section 178 speaks of possession of goods or the documents of title to goods.', 'Thought the agent must hold the goods themselves.', 'Documents of title are covered.'),
  tf('voidable', true, 'A pawnee acting in good faith and without notice of the defect gets a good title from a pawnor who obtained the goods under a voidable contract not rescinded at the time of the pledge.', 'Section 178A gives the pawnee a good title if the pawnee acts in good faith and without notice of the pawnor’s defect of title.', 'Thought a defect in the pawnor’s title always defeats the pledge.', 'Section 178A protects such a pawnee.'),
  tf('limited', true, 'A person with only a limited interest in goods can pledge them, and the pledge is valid to the extent of that interest.', 'Section 179 provides that the pledge is valid to the extent of that interest.', 'Thought a limited interest cannot be pledged at all.', 'Section 179 allows it up to the interest.'),
  tf('co-owner', true, 'A co-owner in sole possession of goods with the consent of the other co-owners can make a valid pledge of them.', 'A co-owner so placed is treated as able to pledge the goods, as an exception to the rule that only an owner can pledge.', 'Thought all co-owners must join.', 'The consent to sole possession supports the pledge.'),
  tf('seller', true, 'A seller left in possession of goods after a sale can make a valid pledge of them to a pawnee who acts in good faith and does not know of the sale.', 'A seller or a buyer in possession of the goods is an exception to the rule that only an owner can pledge, if the pawnee acts in good faith without knowledge of the defect in title.', 'Thought the sale ended all power over the goods.', 'The goods were left in the seller’s possession, and the honest pawnee is protected.'),
  tf('seller-knew', false, 'A seller left in possession of goods after a sale can make a valid pledge of them even to a pawnee who knows of the sale.', 'The pledge is good only if the pawnee acts in good faith and has no knowledge of the defect in the pawnor’s title.', 'Left out the good faith of the pawnee.', 'A pawnee who knows of the sale is not protected.'),
  tf('notice', false, 'A pledge by a mercantile agent binds the owner even if the pawnee knew at the time that the agent had no authority to pledge.', 'Section 178 protects only a pawnee who acts in good faith and has no notice that the pawnor has no authority.', 'Left out the need for good faith.', 'Notice of want of authority defeats the pledge.'),
  tf('outside-course', false, 'A mercantile agent’s pledge binds the owner even if made outside the ordinary course of a mercantile agent’s business.', 'Section 178 applies only when the agent is acting in the ordinary course of business of a mercantile agent.', 'Left out the need for ordinary course of business.', 'The section covers only pledges in that course.'),
  tf('thief', false, 'A person who pledges stolen goods gives the pawnee a good title if the pawnee acts in good faith.', 'A thief has no title to give, and none of Sections 178, 178A or 179 applies, so the true owner can recover the goods.', 'Thought good faith alone cures the title.', 'Good faith helps only within the exceptions.'),
  tf('rescinded', false, 'A pawnee in good faith gets a good title under Section 178A even if the contract under which the pawnor obtained the goods was rescinded before the pledge.', 'Section 178A applies only where the voidable contract has not been rescinded at the time of the pledge.', 'Ignored the timing of the rescission.', 'After rescission the pawnor has no title left to pass.'),
  tf('limited-void', false, 'A pledge by a person with only a limited interest in the goods is wholly void.', 'Section 179 makes such a pledge valid to the extent of that interest.', 'Thought a limited interest cannot be pledged at all.', 'Section 179 allows it up to the interest.'),
];

export const tfNonOwnerTemplate = bankTf({
  id: 'L09.tf-non-owner',
  conceptId: 'c8',
  difficulty: 'medium',
  entries: NON_OWNER,
  key: keyOf(NON_OWNER, ['agent', 'documents', 'voidable', 'limited', 'co-owner', 'seller']),
  version: 2,
  hints: ['Sections 178, 178A and 179 are exceptions to the rule that only an owner can pledge, and a co-owner, seller or buyer in possession may also pledge.', 'Good faith and no notice are common conditions.'],
});

const VALID = 'Valid';
const NOT_VALID = 'Not valid';

export const PLEDGE_VALID: McqScenario[] = [
  {
    id: 'agent-good',
    text: '{p} sent silk to {q}, a mercantile agent, to sell. Acting in the ordinary course of business, {q} pledged the silk to {co} Bank, which acted in good faith and had no notice that {q} lacked authority to pledge.',
    answer: `${VALID}: a mercantile agent’s pledge binds the owner where the pawnee acts in good faith without notice`,
    wrong: [
      err(`${NOT_VALID}: {q} was not the owner of the silk`, 'Applied the general rule and missed the exception.', 'Section 178 makes such a pledge valid.', true),
      err(`${NOT_VALID}: {q} had authority only to sell, not to pledge`, 'Looked at the agent’s actual authority.', 'Section 178 treats the pledge as if expressly authorised.'),
      err(`${NOT_VALID}: the bank should have asked {p} first`, 'Added a duty to enquire of the owner.', 'Section 178 asks only for good faith and no notice.'),
    ],
    rule: 'Under Section 178 the pledge is as valid as if the owner had expressly authorised it.',
  },
  {
    id: 'agent-notice',
    text: '{p} sent silk to {q}, a mercantile agent, to sell, and told {co} Bank in writing that {q} had no authority to pledge it. {q} still pledged the silk to {co} Bank, which took it.',
    answer: `${NOT_VALID}: the pawnee had notice that the agent had no authority`,
    wrong: [
      err(`${VALID}: a mercantile agent in possession can always pledge`, 'Left out the need for good faith and no notice.', 'Section 178 protects only a pawnee without notice.', true),
      err(`${VALID}: the bank gave value for the silk`, 'Treated value as enough.', 'The pawnee must also act in good faith without notice.'),
      err(`${VALID}: the silk was delivered to the bank`, 'Stopped at delivery.', 'Delivery does not cure the want of authority.'),
    ],
    rule: 'Section 178 protects a pawnee only if, at the time of the pledge, the pawnee has no notice that the pawnor has no authority to pledge.',
  },
  {
    id: 'voidable',
    text: '{q} induced {p} by fraud to sell a diamond ring to {q}. Before {p} rescinded the contract, {q} pledged the ring to {r}, a moneylender, who acted in good faith and knew nothing of the fraud.',
    answer: `${VALID}: the contract had not been rescinded and the pawnee acted in good faith`,
    wrong: [
      err(`${NOT_VALID}: {q} obtained the ring by fraud`, 'Treated a voidable title as no title.', 'Section 178A protects a good-faith pawnee until rescission.', true),
      err(`${NOT_VALID}: only the original owner can pledge goods`, 'Applied the general rule and missed the exception.', 'Section 178A is an exception to it.'),
      err(`${NOT_VALID}: a contract induced by fraud is void`, 'Confused void with voidable.', 'A contract induced by fraud is voidable, and stands until rescinded.'),
    ],
    rule: 'Under Section 178A a pawnee gets a good title from a pawnor holding under a voidable contract not rescinded at the time of the pledge, if the pawnee acts in good faith without notice of the defect.',
  },
  {
    id: 'rescinded',
    text: '{q} induced {p} by fraud to sell a diamond ring to {q}. {p} rescinded the contract and told {q} so. A week later {q} pledged the ring to {r}, a moneylender.',
    answer: `${NOT_VALID}: the voidable contract had been rescinded before the pledge`,
    wrong: [
      err(`${VALID}: a contract induced by fraud stands until the court sets it aside`, 'Ignored the rescission by the party defrauded.', 'Section 178A needs a contract not rescinded at the time of the pledge.', true),
      err(`${VALID}: {q} had possession of the ring`, 'Stopped at possession.', 'Possession alone does not give a right to pledge.'),
      err(`${VALID}: {r} gave value for the ring`, 'Treated value as enough.', 'Section 178A needs an unrescinded contract as well.'),
    ],
    rule: 'Section 178A applies only where the contract has not been rescinded at the time of the pledge, so {q} had nothing left to pledge.',
  },
  {
    id: 'thief',
    text: '{q} stole a gold chain from {p} and pledged it to {r}, a moneylender, who acted in good faith and paid a fair sum.',
    answer: `${NOT_VALID}: a thief has no title and no exception applies`,
    wrong: [
      err(`${VALID}: the pawnee acted in good faith and paid a fair sum`, 'Thought good faith alone cures the title.', 'Good faith helps only within Sections 178, 178A and 179.', true),
      err(`${VALID}: {q} had possession of the chain`, 'Stopped at possession.', 'Possession alone does not give a right to pledge.'),
      err(`${VALID}: {q} held the chain under a voidable contract`, 'Treated theft as a voidable contract.', 'There is no contract at all between {p} and {q}.'),
    ],
    rule: 'Only the owner or a person within the exceptions can pledge; a thief is neither, so {p} can recover the chain.',
  },
  {
    id: 'no-delivery',
    text: '{p} borrowed money from {q} and signed a paper saying that a car was pledged as security. {p} kept the car and went on driving it, and {q} never had any control over it.',
    answer: `${NOT_VALID}: the car was never delivered to the lender`,
    wrong: [
      err(`${VALID}: the pledge was made in writing`, 'Thought writing is what makes a pledge.', 'A pledge is a bailment, and needs delivery.', true),
      err(`${VALID}: {p} owns the car`, 'Stopped at ownership.', 'An owner can pledge, but must deliver the goods.'),
      err(`${VALID}: {q} gave consideration by lending money`, 'Stopped at consideration.', 'The missing element is delivery.'),
    ],
    rule: 'A pledge under Section 172 is a bailment, so without delivery of the goods there is no pledge.',
  },
  {
    id: 'keys',
    text: '{p} borrowed money from {co} Bank and, as security, handed over the only keys of a locked godown holding {p}’s stock of rice, so that the bank alone could reach the stock.',
    answer: `${VALID}: handing over the keys put the goods in the bank’s possession`,
    wrong: [
      err(`${NOT_VALID}: the rice itself never moved`, 'Thought goods must physically move.', 'Section 149 accepts anything having the effect of putting the goods in possession.', true),
      err(`${NOT_VALID}: the godown remains the property of {p}`, 'Looked at who owns the godown.', 'What matters is possession of the goods.'),
      err(`${NOT_VALID}: a pledge must be made in writing`, 'Added a need for writing.', 'Section 172 asks for no writing.'),
    ],
    rule: 'Under Sections 149 and 172 any act having the effect of putting the goods in the pawnee’s possession is delivery, so the pledge is valid.',
  },
];

export const mcqPledgeValidTemplate = bankMcq({
  id: 'L09.mcq-pledge-valid',
  conceptId: 'c8',
  difficulty: 'medium',
  ask: 'Is this a valid pledge?',
  scenarios: PLEDGE_VALID,
  key: {
    'agent-good': `${VALID}: a mercantile agent’s pledge binds the owner where the pawnee acts in good faith without notice`,
    'agent-notice': `${NOT_VALID}: the pawnee had notice that the agent had no authority`,
    voidable: `${VALID}: the contract had not been rescinded and the pawnee acted in good faith`,
    rescinded: `${NOT_VALID}: the voidable contract had been rescinded before the pledge`,
    thief: `${NOT_VALID}: a thief has no title and no exception applies`,
    'no-delivery': `${NOT_VALID}: the car was never delivered to the lender`,
    keys: `${VALID}: handing over the keys put the goods in the bank’s possession`,
  },
  hints: ['Was there delivery of the goods to the pawnee?', 'If the pawnor is not the owner, does Section 178, 178A or 179 apply?'],
});

// ---------------------------------------------------------------- c9: rights of the pawnee and pawnor

export const PAWNEE: TfEntry[] = [
  tf('retainer', true, 'A pawnee may retain the goods not only for the debt but also for interest on it and necessary expenses of keeping or preserving the goods.', 'Section 173 allows retention for the payment of the debt or performance of the promise, interest and all necessary expenses in respect of possession or preservation.', 'Thought retention covers the debt alone.', 'Section 173 lists interest and necessary expenses as well.'),
  tf('extraordinary', true, 'A pawnee may recover from the pawnor extraordinary expenses incurred for preserving the goods pledged.', 'Section 175 gives the pawnee this right.', 'Thought the pawnee bears unusual expenses.', 'Section 175 lets the pawnee recover them.'),
  tf('sue-retain', true, 'On the pawnor’s default the pawnee may sue on the debt and keep the goods as collateral security.', 'Section 176 gives the pawnee this right.', 'Thought suing means giving up the goods.', 'Section 176 lets the pawnee do both.'),
  tf('sale-notice', true, 'On the pawnor’s default the pawnee may sell the goods after giving the pawnor reasonable notice of the sale.', 'Section 176 gives this right on reasonable notice.', 'Thought a pawnee needs a court order to sell.', 'Section 176 gives the right directly.'),
  tf('shortfall', true, 'If the sale of the pledged goods brings in less than the amount due, the pawnor remains liable for the balance.', 'Section 176 keeps the pawnor liable to pay the balance.', 'Thought the sale ends the debt.', 'Section 176 keeps the balance payable.'),
  tf('redeem', true, 'A pawnor who has defaulted may still redeem the goods at any time before their actual sale, on paying the expenses arising from the default as well.', 'Section 177 gives this right.', 'Thought default ends the right to redeem.', 'The right lasts until the actual sale.'),
  tf('pawnee-duties', true, 'A pawnee must take care of the goods pledged, must not use them without authority and must return them when the debt is repaid.', 'A pawnee is a bailee, so the duties of a bailee apply, including Sections 151, 154 and 160.', 'Thought a lender owes no duties for the goods.', 'A pledge is a bailment, and the pawnee has a bailee’s duties.'),
  tf('no-notice', false, 'A pawnee may sell the goods on default without giving the pawnor any notice.', 'Section 176 allows sale only on giving the pawnor reasonable notice of the sale.', 'Left out the notice.', 'Reasonable notice is part of the right.'),
  tf('surplus', false, 'If the sale of the pledged goods brings in more than the amount due, the pawnee keeps the surplus.', 'Section 176 requires the pawnee to pay over the surplus to the pawnor.', 'Treated the goods as the pawnee’s own.', 'The goods are only security.'),
  tf('other-debt', false, 'In the absence of a contract, a moneylender who is not a banker may retain goods held in pledge for an earlier debt of the pawnor for which they were not pledged.', 'Section 174 bars retention for any debt or promise other than that for which the goods were pledged, unless there is a contract to that effect; only a banker has a general lien under Section 171.', 'Treated the pawnee as having a general lien.', 'Section 174 limits retention to the debt secured.'),
  tf('retain-extra', false, 'A pawnee may retain the goods until extraordinary expenses are paid.', 'Section 173 allows retention only for the debt, interest and necessary expenses; extraordinary expenses are a claim under Section 175.', 'Treated extraordinary expenses like necessary ones.', 'Section 175 gives a right to receive them, not to retain for them.'),
  tf('default-ends', false, 'A pawnor who misses the agreed date for repayment loses the right to get the goods back.', 'Section 177 lets the defaulting pawnor redeem at any subsequent time before the actual sale.', 'Thought default ends the right to redeem.', 'The right lasts until the actual sale.'),
];

export const tfPawneeTemplate = bankTf({
  id: 'L09.tf-pawnee',
  conceptId: 'c9',
  difficulty: 'medium',
  entries: PAWNEE,
  key: keyOf(PAWNEE, ['retainer', 'extraordinary', 'sue-retain', 'sale-notice', 'shortfall', 'redeem', 'pawnee-duties']),
  version: 2,
  hints: ['Sections 173 to 175 deal with retention and expenses.', 'Sections 176 and 177 deal with default, sale and redemption.'],
});

export const FROM_PAWNOR = 'to be paid by the pawnor to the pawnee';
export const FROM_PAWNEE = 'to be paid by the pawnee to the pawnor';
export const NOTHING = 'Nothing passes either way: the sale settles the matter';

const GOODS = ['gold ornaments', 'a stock of silk sarees', 'bales of cotton', 'shares in a listed company'] as const;
const SALE_MARK = 'gave reasonable notice and sold them.';

export const mcqPawneeSaleTemplate: Template<McqQuestion> = {
  ...meta('L09.mcq-pawnee-sale', 'c9', 'mcq', 'complex', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const debt = rng.step(200000, 800000, 20000);
    const interest = rng.step(10000, 40000, 2000);
    const expenses = rng.step(3000, 15000, 1000);
    const due = debt + interest + expenses;
    const surplus = rng.bool();
    const sale = surplus ? due + rng.step(30000, 150000, 10000) : debt - rng.step(30000, 150000, 10000);
    const dir = surplus ? FROM_PAWNEE : FROM_PAWNOR;
    const answer = Math.abs(sale - due);
    const put = (n: number) => `${rupees(n)} ${dir}`;
    const errors: CommonError<string>[] = [
      err(NOTHING, surplus ? 'Let the pawnee keep the surplus.' : 'Thought the sale ends the debt.', surplus ? 'Section 176 requires the pawnee to pay over the surplus.' : 'Section 176 keeps the pawnor liable for the balance.', true),
      err(put(Math.abs(sale - debt)), 'Left out the interest and the expenses.', 'Section 173 lets the pawnee hold the goods for the debt, interest and necessary expenses, so all three are due.'),
      err(put(Math.abs(sale - debt - interest)), 'Left out the necessary expenses.', 'Necessary expenses of preserving the goods are also due under Section 173.'),
    ];
    return mcqBody(rng, {
      prompt: rich(
        `${v.p} pledged ${rng.pick(GOODS)} to ${v.co} Bank as security for a loan. ${v.p} defaulted, and ${v.co} Bank ${SALE_MARK}\n\nWhat is the position after the sale?`,
        [table(['Loan', 'Interest due', 'Necessary expenses of preserving the goods', 'Sale proceeds'], [[rupees(debt), rupees(interest), rupees(expenses), rupees(sale)]])],
      ),
      conventions: [ACT, WHOLE, 'Ignore the costs of the sale.'],
      hints: ['Add up everything due to the pawnee first.', 'Compare it with the sale proceeds: Section 176 deals with both a shortfall and a surplus.'],
      working: [
        { title: 'Amount due', text: `${rupees(debt)} + ${rupees(interest)} + ${rupees(expenses)} = ${rupees(due)}` },
        { title: surplus ? 'Surplus' : 'Shortfall', text: `Difference from the sale proceeds of ${rupees(sale)}: ${rupees(answer)}` },
      ],
      explanation: `Under Section 176 ${surplus ? 'the pawnee must pay over the surplus to the pawnor' : 'the pawnor remains liable for the balance'}: ${rupees(answer)}.`,
      correct: put(answer),
      errors,
    });
  },
  verify(q) {
    const [debt, interest, expenses, sale] = (q.prompt.tables?.[0]?.rows[0] ?? []).map((c) => rupeesIn(c)[0] ?? NaN);
    if (debt === undefined || interest === undefined || expenses === undefined || sale === undefined || !q.prompt.text.includes(SALE_MARK)) return false;
    const balance = sale - (debt + interest + expenses);
    return q.conventions.includes(ACT) && balance !== 0 && mcqOk(q, `${rupees(Math.abs(balance))} ${balance > 0 ? FROM_PAWNEE : FROM_PAWNOR}`);
  },
};

export const pledgeTemplates: Template[] = [tfPledgeTemplate, tfNonOwnerTemplate, mcqPledgeValidTemplate, tfPawneeTemplate, mcqPawneeSaleTemplate];
