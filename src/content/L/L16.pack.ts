/**
 * L16 Relations of partners (Indian Partnership Act, 1932): the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Mutual rights and duties, the firm's property and
 * personal profits, implied authority and its limits, liability to third parties, holding out, the
 * minor admitted to benefits, incoming and outgoing partners, expulsion and competing business.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L16';
const ACT = 'Answer under the Indian Partnership Act, 1932.';
const SILENT = 'The partnership agreement says nothing on the point beyond what the facts state.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Mutual rights and duties', oneLiner: 'Good faith, true accounts and diligence bind every partner, and unless the contract says otherwise, there is no salary, profits and losses are equal, and advances earn 6% a year.', links: ['c2', 'c3'] },
  { id: 'c2', title: 'Partnership property and personal profits', oneLiner: 'What the firm owns is used only for its business, and a partner must pay over any profit made from the firm’s dealings, property, connection or name, or from a competing business.', links: ['c1', 'c9'] },
  { id: 'c3', title: 'Implied authority and its limits', oneLiner: 'A partner is the firm’s agent: an act done in the usual way binds the firm, except the eight acts listed in the Act and where a third party knows of a restriction.', links: ['c1', 'c4'] },
  { id: 'c4', title: 'Liability to third parties', oneLiner: 'Every partner is liable jointly and also severally for acts of the firm, and the firm answers for a partner’s wrong in the ordinary course of business.', links: ['c3', 'c5'] },
  { id: 'c5', title: 'Holding out', oneLiner: 'A person who claims to be a partner, or knowingly lets others say so, is liable as a partner to anyone who gave the firm credit on the faith of it.', links: ['c4', 'c7'] },
  { id: 'c6', title: 'Minor admitted to the benefits', oneLiner: 'A minor cannot be a partner but may share in the benefits with everyone’s consent: the share is at risk, the person is not, until the choice made at majority.', links: ['c4', 'c7'] },
  { id: 'c7', title: 'Incoming and outgoing partners', oneLiner: 'A new partner needs everyone’s consent and takes on no past acts, the buyer of a share is not a partner, and a retired partner stays liable for later acts until public notice is given.', links: ['c4', 'c8', 'c9'] },
  { id: 'c8', title: 'Expulsion of a partner', oneLiner: 'A majority can expel a partner only by using, in good faith, a power given by the contract between the partners.', links: ['c7'] },
  { id: 'c9', title: 'Competing business', oneLiner: 'A partner who competes must hand over the profits, but an outgoing partner may compete and advertise, without using the firm name, posing as the firm or soliciting its customers.', links: ['c2', 'c7'] },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L16:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `In the story, Ritesh ordered seeds worth ${r(420000)} in the firm name, above the private limit of ${r(100000)}. Vaishnavi Seeds Co. knew nothing of the limit. Is the firm bound to pay?` },
    conventions: [ACT],
    hints: ['Did the supplier know of the restriction?'],
    working: [{ title: 'Apply the rule', text: 'Section 20: an act within implied authority binds the firm despite a restriction, unless the other person knows of it or does not know or believe the person to be a partner.' }],
    explanation: 'Buying seeds is the usual business of the firm, and the supplier did not know of the limit, so the firm is bound.',
    options: [
      { id: 'a', text: 'Yes: the order is within implied authority, and the supplier did not know of the limit.' },
      { id: 'b', text: 'No: Ritesh broke the limit, so only Ritesh must pay.' },
      { id: 'c', text: 'No: the firm need pay nothing, because all the partners did not sign.' },
      { id: 'd', text: 'No: the supplier should have asked to see the partnership deed.' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Let a private limit defeat an outsider.', why: 'The limit binds the partners among themselves; Section 20 protects a third party who does not know of it.', key: true },
      { value: 'c', mistake: 'Required every partner’s signature.', why: 'One partner’s act in the usual way binds the firm.' },
      { value: 'd', mistake: 'Put a duty of enquiry on the outsider.', why: 'Section 20 asks what the outsider knew.' },
    ],
  },
  {
    id: 'lesson:L16:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nAarav, a minor admitted to the benefits of the firm in the story, is personally liable for the firm’s debt to the supplier.` },
    conventions: [ACT],
    hints: ['What is at risk while the person is a minor?'],
    working: [{ title: 'Check the statement', text: 'Section 30(3): the minor’s share is liable for the acts of the firm, but the minor is not personally liable.' }],
    explanation: 'False. Only Aarav’s share in the firm can be reached.',
    answer: false,
    reason: 'Under Section 30(3), a minor’s share is liable for the acts of the firm, but the minor is not personally liable for any such act.',
    errors: [{ value: true, mistake: 'Made a minor personally liable.', why: 'Section 30(3) protects the minor personally.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The order that shook the firm**',
      `Ritesh, Salma and Dinesh are partners in Tungabhadra Agro, a seed dealer in Hospet. Aarav, Salma’s child and a minor, has been admitted to the benefits of the firm with everyone’s consent. The partners have a private rule: no one orders more than ${r(100000)} alone.`,
      '',
      `One morning Ritesh orders seeds worth ${r(420000)} from Vaishnavi Seeds Co., in the firm name. The supplier has dealt with the firm for years and has never heard of the rule. The firm cannot pay when the bill falls due, and the supplier wants its money.`,
      '',
      'Dinesh says: "I took no part, so I owe nothing." Salma says: "Sue Ritesh, not the firm." A family friend who once told the supplier "I am a partner there too" is suddenly nervous. And the others want to throw Ritesh out at once by a vote. Each of these is a question about how partners stand to one another, and to the outside world.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why two sets of rules**',
      'Inside the firm, the partners can arrange things nearly as they please: the Act fills only the gaps their agreement leaves. That is why most rules in Sections 12 to 17 start with the words "subject to contract".',
      'Outside the firm, strangers cannot read the agreement. So the rules on authority and liability protect the third party who deals with a partner in the usual way, and a private arrangement does not reach that third party unless it is known.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Duties and rights (Sections 9 to 13).** Partners must act for the greatest common advantage, be just and faithful, and give true accounts and full information. Unless the contract says otherwise, each may take part in the business and see the books; ordinary differences go by majority, but the nature of the business changes only with everyone’s consent; there is no salary; profits and losses are shared equally; interest on capital comes only out of profits; an advance beyond agreed capital earns 6% a year.',
      '• **Property and profits (Sections 14 to 16).** Firm property includes what was brought in, what was acquired for the firm, and goodwill, and is used only for the business. A partner pays over any profit from a transaction, property, connection or name of the firm, and all profits of a competing business of the same nature.',
      '• **Change and transfer (Sections 17 and 29).** When the firm changes, by a partner coming or going, by running on past a fixed term, or by taking up a new undertaking, the old rights and duties carry on unless the partners agree otherwise. A partner may transfer an interest in the firm, but the transferee does not become a partner: while the firm runs, the transferee gets only the share of profits and cannot interfere, require accounts or inspect the books.',
      '• **Authority (Sections 18 to 22).** A partner is the firm’s agent. An act done in the usual way, in the firm name or showing an intention to bind the firm, binds it. A private restriction binds a third party only if known. In an emergency, a partner may do what a prudent person would.',
      '• **Liability (Sections 23 to 28).** A partner’s admission in the ordinary course of business is evidence against the firm, and notice to a partner who habitually acts is notice to the firm. Every partner is liable jointly and also severally for acts of the firm done while a partner. The firm answers for a partner’s wrongful act in the ordinary course of business, and for money misapplied. A person held out as a partner is liable to one who gave credit on the faith of it.',
      '• **Minor (Section 30).** Benefits only, with everyone’s consent. Share at risk, person not. Within six months of majority or of learning of the admission, whichever date is later, public notice decides; silence makes the person a partner.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Acts outside a partner’s implied authority, unless a usage or custom of trade says otherwise (Section 19(2))',
      head: ['Clause', 'A partner cannot, on implied authority alone'],
      rows: [
        ['Section 19(2)(a)', 'Submit a dispute of the firm to arbitration'],
        ['Section 19(2)(b)', 'Open a banking account for the firm in the partner’s own name'],
        ['Section 19(2)(c)', 'Compromise or give up a claim of the firm, or part of one'],
        ['Section 19(2)(d)', 'Withdraw a suit or proceeding filed for the firm'],
        ['Section 19(2)(e)', 'Admit a liability in a suit or proceeding against the firm'],
        ['Section 19(2)(f)', 'Acquire immovable property for the firm'],
        ['Section 19(2)(g)', 'Transfer immovable property of the firm'],
        ['Section 19(2)(h)', 'Enter into partnership on behalf of the firm'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked case: answering for Vaishnavi Seeds Co.',
    steps: [
      { title: 'Provision', md: 'Section 19(1): an act done to carry on, in the usual way, business of the kind carried on by the firm binds the firm. Section 20: a restriction does not affect a person who does not know of it and who knows or believes the person to be a partner. Section 25: every partner is liable jointly and also severally.' },
      { title: 'Facts applied', md: 'Buying seeds is the usual business of a seed dealer. The supplier knew Ritesh as a partner and knew nothing of the limit. Dinesh was a partner when the act was done.' },
      { title: 'Conclusion', md: 'The firm is bound, and the supplier may recover the whole sum from any partner, including Dinesh. Between the partners, Ritesh may have to answer for breaking the rule. Only Aarav’s share can be reached, not Aarav personally.' },
      { title: 'Variation', md: 'Had the supplier known of the limit, Section 20 would not protect it, and the firm would not be bound.' },
    ],
  },
  {
    type: 'text',
    md: [
      '**Coming, going and being pushed out**',
      'A new partner needs the consent of all (Section 31(1)) and is not liable for past acts (Section 31(2)). A retired partner stays liable for later acts until public notice is given (Section 32(3)), though not to someone who never knew of the partnership. Discharge from old debts needs an agreement with the creditor (Section 32(2)). Any change in the firm also ends a continuing guarantee for future dealings, unless agreed otherwise (Section 38).',
      'Ritesh cannot be voted out unless the contract gives a power to expel and the majority uses it in good faith (Section 33(1)): in the firm’s interest, with notice and a chance to be heard. An expulsion made any other way is null and void. Once out, Ritesh could compete and advertise, but could not use the firm name, pose as the firm or solicit its customers (Section 36(1)), and a reasonable restraint agreed beforehand would hold (Section 36(2)).',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L16.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'General duties of partners (Sections 9 and 10)', 'Carry on the business to the greatest common advantage, be just and faithful to each other, render true accounts and full information, and indemnify the firm for loss caused by fraud.', `A partner who hides a ${r(60000)} refund from the others breaks the duty to give true accounts.`, 'Thinking these duties exist only if the agreement states them.'),
  card(2, 'c1', 'Conduct of the business (Section 12)', 'Subject to contract: every partner may take part, must attend diligently, and may see and copy the books. Ordinary differences go by majority; the nature of the business changes only with the consent of all. On a partner’s death, the heirs or legal representatives may see and copy the books.', `Changing a ${r(20000)} a month packing supplier is for the majority; turning a yarn dealer into a hotel is not.`, 'Letting a majority change the nature of the business.'),
  card(3, 'c1', 'Money between partners (Section 13)', 'Subject to contract: no remuneration; profits and losses shared equally; interest on capital only out of profits; 6% a year on advances beyond agreed capital.', `Profit of ${r(300000)} and three partners with unequal capital and no agreement: ${r(100000)} each.`, 'Sharing in the ratio of capitals when the agreement is silent.'),
  card(4, 'c1', 'Indemnity (Section 13(e) and 13(f))', 'The firm indemnifies a partner for payments in the ordinary and proper conduct of business and in an emergency; a partner indemnifies the firm for loss by wilful neglect.', `A partner pays ${r(30000)} to save stock from a flood: the firm must repay it.`, 'Requiring the others’ consent for an emergency payment.'),
  card(5, 'c2', 'Property of the firm (Sections 14 and 15)', 'Subject to contract: property brought into stock, acquired for the firm, or bought with its money, plus goodwill. It is to be held and used only for the business.', `A ${r(900000)} godown bought with firm money in one partner’s name is firm property.`, 'Going by the name on the deed.'),
  card(6, 'c2', 'Personal profits (Section 16(a))', 'Subject to contract, a partner must account for and pay to the firm any profit from a transaction of the firm, or from the use of its property, business connection or name.', `A secret ${r(25000)} commission from a supplier goes to the firm.`, 'Asking whether the firm lost anything.'),
  card(7, 'c3', 'A partner as agent (Sections 18 and 19(1))', 'A partner is the agent of the firm for its business; an act done to carry on, in the usual way, business of the kind carried on by the firm binds the firm. This is implied authority. In a trading firm it covers buying and selling goods, receiving payments, borrowing for the business, engaging staff, engaging a lawyer to defend the firm, and signing negotiable instruments in the firm name.', `A partner in a seed firm buys seed worth ${r(150000)}: the firm is bound.`, 'Thinking each act needs every partner’s consent.'),
  card(8, 'c3', 'Limits on implied authority (Section 19(2))', 'Unless a usage or custom of trade says otherwise: no arbitration, bank account in own name, compromise of a claim, withdrawal of a suit, admission of liability in a suit, buying or selling immovable property, or entering a partnership for the firm.', `A partner cannot, on implied authority, buy a ${r(800000)} plot for the firm.`, 'Thinking a business purpose brings the act within implied authority.'),
  card(9, 'c3', 'Restricting authority (Section 20)', 'Partners may extend or restrict implied authority by contract. An act within implied authority still binds the firm unless the other person knows of the restriction or does not know or believe the person to be a partner.', `A secret ${r(100000)} order limit does not bind a supplier who never heard of it.`, 'Letting a private limit defeat an outsider.'),
  card(10, 'c3', 'Emergency and mode of acting (Sections 21 and 22)', 'In an emergency, a partner may do what a prudent person would to protect the firm from loss. To bind the firm, an act must be in the firm name or show an intention to bind it.', `Hiring a ${r(40000)} salvage crew during a fire binds the firm.`, 'Thinking the firm name is the only way to bind the firm.'),
  card(11, 'c4', 'Liability of partners (Section 25)', 'Every partner is liable, jointly with all the others and also severally, for all acts of the firm done while a partner.', `A creditor owed ${r(600000)} may recover it all from one partner, whatever that partner’s profit share.`, 'Applying the profit ratio to a creditor.'),
  card(12, 'c4', 'Admissions and notice (Sections 23 and 24)', 'A partner’s admission in the ordinary course of business is evidence against the firm. Notice to a partner who habitually acts is notice to the firm, except in a fraud on the firm by or with that partner.', `A partner writes that the firm owes ${r(70000)}: that letter is evidence against the firm, not final proof.`, 'Treating an admission as conclusive.'),
  card(13, 'c4', 'Wrongs and misapplication (Sections 26 and 27)', 'The firm is liable for a partner’s wrongful act in the ordinary course of business or with the partners’ authority, and for money or property misapplied by a partner within apparent authority or while in the firm’s custody.', `A partner who usually collects dues keeps ${r(35000)} from a customer: the firm must make it good.`, 'Keeping the wrong personal to the partner.'),
  card(14, 'c5', 'Holding out (Section 28(1))', 'A person who by words or conduct represents being a partner, or knowingly permits it, is liable as a partner to anyone who has on the faith of it given credit to the firm, whether or not the person knows it reached that creditor.', `A friend who says "I am a partner" is liable for ${r(250000)} of credit given on that faith.`, 'Forgetting that credit must be given on the faith of the statement.'),
  card(15, 'c5', 'A deceased partner’s name (Section 28(2))', 'Continuing the business in the old firm name after a partner’s death does not of itself make the legal representative or the estate liable for later acts.', `Goods worth ${r(90000)} supplied to the firm after the death: the estate is not liable on this ground.`, 'Treating the old name as holding out by the estate.'),
  card(16, 'c6', 'A minor in a firm (Sections 30(1) to 30(4))', 'A minor cannot be a partner but may be admitted to the benefits with the consent of all. The minor gets the agreed share and may see and copy accounts. The share is liable, the minor personally is not, and the minor may sue only when severing the connection. A minor cannot be adjudged insolvent, but if the firm is, the share passes to the official receiver or assignee.', `A firm’s debt of ${r(500000)}: a creditor can reach the minor’s share, not the minor’s house.`, 'Thinking a majority of the partners can admit a minor.'),
  card(17, 'c6', 'The choice at majority (Section 30(5))', 'Within six months of majority or of learning of the admission, whichever date is later, the person may give public notice of joining or not joining. Silence makes the person a partner when the six months end. Anyone who claims to have learned late must prove it (Section 30(6)).', `A person with a ${r(80000)} share who says nothing for six months after majority becomes a partner.`, 'Counting from the earlier date, or thinking silence means no.'),
  card(18, 'c6', 'After the choice (Sections 30(7) and 30(8))', 'One who becomes a partner is personally liable for all acts since admission to the benefits, and keeps the same share. One who opts out stays as a minor up to the notice, the share is not liable for later acts, and the person may sue the partners for the share.', `A ${r(300000)} debt from the years as a minor: personal liability follows if the person becomes a partner.`, 'Dating the liability from the day of becoming a partner.'),
  card(19, 'c7', 'Coming in (Section 31)', 'No one is introduced as a partner without the consent of all the existing partners, subject to contract and Section 30. A new partner is not liable for acts of the firm done before joining.', `A partner who joined in April owes nothing on a ${r(150000)} bill for January supplies.`, 'Letting a majority admit a partner.'),
  card(20, 'c7', 'Going out (Sections 32, 34 and 35)', 'A partner may retire with everyone’s consent, under an express agreement, or by written notice in a partnership at will. Liability for later acts lasts until public notice; old debts end only by agreement with the creditor. Insolvency ends membership on the date of the order, and after it neither the insolvent’s estate nor the firm answers for the other’s acts. An estate is not liable for acts after death, and no public notice is needed.', `A retired partner with no public notice is liable for ${r(200000)} of later credit from a supplier who knew of the partnership.`, 'Thinking retirement alone ends liability.'),
  card(21, 'c8', 'Expulsion (Section 33)', 'A majority may expel only in the exercise, in good faith, of a power given by contract: in the firm’s interest, with notice and a chance to be heard. Any other expulsion is null and void, and the partner stays in the firm.', `Voting out a partner to divide that partner’s ${r(120000)} profit share is not in good faith.`, 'Treating expulsion as an ordinary matter for the majority.'),
  card(22, 'c9', 'Competing while a partner (Sections 11(2) and 16(b))', 'A partner who runs a competing business of the same nature must pay all its profits to the firm, subject to contract. The contract may also bar all other business during the partnership.', `A secret rival shop earning ${r(90000)}: all of it goes to the firm.`, 'Paying over only what the firm lost.'),
  card(23, 'c9', 'Competing after leaving (Section 36)', 'An outgoing partner may compete and advertise, but, subject to contract, may not use the firm name, represent carrying on the firm’s business or solicit its old customers. An agreement not to compete for a specified period or within local limits is valid if reasonable.', `A retired partner may open a ${r(500000)} shop next door, but may not write to the firm’s customers.`, 'Thinking the rule against competing survives leaving.'),
  card(24, 'c8', 'After an expulsion (Section 33(2))', 'An expelled partner is treated like a retired partner: liable for later acts until public notice is given, and discharged from old debts only by agreement with the creditor.', `An expelled partner with no public notice is liable for ${r(160000)} of later credit from a supplier who knew of the partnership.`, 'Thinking expulsion ends every liability at once.'),
  card(25, 'c9', 'Later profits (Section 37)', 'If the business goes on with the firm’s property and no final settlement, the outgoing partner or estate may choose the share of profits attributable to the use of that share of the property, or interest at 6% a year on it, unless a contract says otherwise. If the contract gives the others an option to buy the share and they use it as agreed, no further profit is due.', `On an unsettled share of ${r(400000)}, the outgoing partner may take ${r(24000)} a year as interest instead.`, 'Thinking the claim ends on the day of leaving.'),
  card(26, 'c7', 'After a change in the firm (Section 17)', 'Subject to contract, when the firm changes the mutual rights and duties stay as they were, as far as may be. A firm that runs past its fixed term keeps them so far as they fit a partnership at will, and a firm that takes up new undertakings has the same rights and duties in those.', `A partner joins a firm whose partners draw ${r(30000)} a month each: the old terms carry on unless changed.`, 'Thinking every change in the firm needs a fresh agreement.'),
  card(27, 'c7', 'Transfer of a partner’s interest (Section 29)', 'While the firm carries on, a transferee cannot interfere in the business, require accounts or inspect the books, and takes only the share of profits as the partners agree them. On dissolution or when the transferring partner leaves, the transferee may claim the share of the assets, with an account from the date of dissolution.', `A partner’s interest sold for ${r(500000)}: the buyer takes the profits but has no say in the business.`, 'Thinking the buyer of a share becomes a partner.'),
  card(28, 'c7', 'A continuing guarantee (Section 38)', 'Unless agreed otherwise, a continuing guarantee given to a firm, or to a third party for the firm’s dealings, ends for future transactions from the date of any change in the firm.', `A guarantee of a firm’s ${r(200000)} credit limit: it stops covering new supplies when a partner retires.`, 'Thinking a guarantee outlives every change in the firm.'),
];

// ---------------------------------------------------------------- hand-written questions

const base = (n: number, conceptId: string, kind: Question['kind'], difficulty: Question['difficulty'], marks: number) => ({
  id: `hw:${T}:${String(n).padStart(2, '0')}`,
  templateId: 'handwritten',
  topicId: T,
  conceptId,
  kind,
  difficulty,
  marks,
});

const handwritten: Question[] = [
  {
    ...base(1, 'c1', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nReena Thomas has put twice the capital of Bilal Sheikh into Periyar Hardware, and their agreement is silent on profits. Reena is entitled to two-thirds of the profit.` },
    conventions: [ACT, SILENT],
    hints: ['What does Section 13 say when the agreement is silent?'],
    working: [{ title: 'Check the statement', text: 'Section 13(b): subject to contract, partners share equally in the profits, whatever their capitals.' }],
    explanation: 'False. With no agreement, profits are shared equally.',
    answer: false,
    reason: 'Under Section 13(b), subject to contract, partners are entitled to share equally in the profits earned, whatever capital each has put in.',
    errors: [{ value: true, mistake: 'Shared the profit in the ratio of capitals.', why: 'Capital does not set the profit share unless the contract says so.', key: true }],
  },
  {
    ...base(2, 'c2', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: `Which of these is property of the firm Sutlej Motors, in the absence of any contrary agreement?` },
    conventions: [ACT],
    hints: ['Section 14 lists what the property of the firm includes.'],
    working: [{ title: 'Apply the rule', text: 'Section 14: the property of the firm includes the goodwill of the business, and what is brought in or acquired for the firm.' }],
    explanation: 'The goodwill of the business is property of the firm.',
    options: [
      { id: 'a', text: 'The goodwill of the business of Sutlej Motors.' },
      { id: 'b', text: 'A flat that a partner bought with a personal loan and uses as a home.' },
      { id: 'c', text: 'A car that a partner’s spouse owns and sometimes lends to the firm.' },
      { id: 'd', text: 'The salary a partner’s child earns from another employer.' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated a partner’s private property as the firm’s.', why: 'It was neither brought in nor acquired for the firm.', key: true },
      { value: 'c', mistake: 'Treated occasional use as ownership.', why: 'Use by the firm does not make property the firm’s.' },
      { value: 'd', mistake: 'Took a family member’s income as the firm’s.', why: 'It has nothing to do with the firm.' },
    ],
  },
  {
    ...base(3, 'c3', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `A customer sues Pench Timber. Without consulting anyone, Tejas Rane, a partner, admits in court that the firm owes ${r(180000)}. No usage or custom of trade applies. Does this bind the firm by Tejas’s implied authority?` },
    conventions: [ACT],
    hints: ['Check the list in Section 19(2).'],
    working: [{ title: 'Apply the rule', text: 'Section 19(2)(e): implied authority does not empower a partner to admit any liability in a suit or proceeding against the firm.' }],
    explanation: 'No. Admitting a liability in a suit is outside implied authority.',
    options: [
      { id: 'a', text: 'Yes: a partner is an agent of the firm for all purposes.' },
      { id: 'b', text: 'No: admitting a liability in a suit against the firm is outside implied authority.' },
      { id: 'c', text: 'Yes: an admission by a partner always binds the firm.' },
      { id: 'd', text: 'Yes: the suit concerns the firm’s business.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Read a partner’s agency as unlimited.', why: 'A partner’s implied authority has the limits in Section 19(2).' },
      { value: 'c', mistake: 'Took Section 23 as settling the point.', why: 'Section 23 makes an ordinary-course admission evidence; Section 19(2)(e) withholds authority to admit liability in a suit.', key: true },
      { value: 'd', mistake: 'Treated a business connection as enough.', why: 'Section 19(2)(e) applies to suits about the business.' },
    ],
  },
  {
    ...base(4, 'c2', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nFiroz Ansari, a partner in Betwa Textiles, uses the firm’s customer list to arrange a private sale and earns ${r(45000)}. The firm suffered no loss, so Firoz may keep the money.` },
    conventions: [ACT, SILENT],
    hints: ['Does Section 16(a) ask about the firm’s loss?'],
    working: [{ title: 'Check the statement', text: 'Section 16(a): a profit from the use of the firm’s business connection must be accounted for and paid to the firm.' }],
    explanation: 'False. The firm need not have suffered any loss.',
    answer: false,
    reason: 'Under Section 16(a), subject to contract, a partner must account for and pay to the firm any profit derived from the use of its property or business connection, whether or not the firm suffered a loss.',
    errors: [{ value: true, mistake: 'Asked whether the firm suffered a loss.', why: 'The test is the profit the partner made.', key: true }],
  },
  {
    ...base(5, 'c5', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Gautam Sen visits Kosi Fabrics and helps at the counter. The partners tell a supplier, Nisha Arora, in Gautam’s presence, "Gautam is our new partner." Gautam knows that this is untrue but stays quiet. Nisha gives the firm credit of ${r(340000)} on that footing. The firm fails to pay. Can Nisha hold Gautam liable?` },
    conventions: [ACT],
    hints: ['Can a person be held out by the words of others?'],
    working: [{ title: 'Apply the rule', text: 'Section 28(1): one who knowingly permits being represented as a partner is liable as a partner to anyone who gave credit on the faith of it.' }],
    explanation: 'Yes. Gautam knowingly permitted the representation, and Nisha gave credit on the faith of it.',
    options: [
      { id: 'a', text: 'No: Gautam never said so.' },
      { id: 'b', text: 'No: Gautam has no share in the profits.' },
      { id: 'c', text: 'Yes: Gautam knowingly permitted being represented as a partner.' },
      { id: 'd', text: 'No: only the partners who spoke are liable.' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Required the person’s own words.', why: 'Section 28(1) also covers knowingly permitting the representation.', key: true },
      { value: 'b', mistake: 'Applied the test of a real partnership.', why: 'Holding out does not depend on a share of profits.' },
      { value: 'd', mistake: 'Stopped at those who spoke.', why: 'The one who stood by knowingly is liable too.' },
    ],
  },
  {
    ...base(6, 'c7', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nAsha Varghese retires from Cauvery Traders, and the firm gives public notice. Asha is now free of a debt of ${r(275000)} that the firm incurred while Asha was a partner.` },
    conventions: [ACT],
    hints: ['Does public notice look backward or forward?'],
    working: [{ title: 'Check the statement', text: 'Public notice under Section 32(3) ends liability for later acts. A debt from before retirement ends only by an agreement under Section 32(2).' }],
    explanation: 'False. Public notice does not discharge liability for acts done before retirement.',
    answer: false,
    reason: 'Under Section 32(2), a retiring partner is discharged from liability for acts done before retirement only by an agreement with the third party and the partners of the reconstituted firm; public notice under Section 32(3) deals with later acts.',
    errors: [{ value: true, mistake: 'Treated the public notice as a discharge.', why: 'The notice looks forward only.', key: true }],
  },
  {
    ...base(7, 'c4', 'mcq', 'complex', 1),
    kind: 'mcq',
    prompt: { text: `Mohan Pillai and Ruchi Bansal are partners in Tapti Finance Agents, whose business includes receiving customers’ money to place in fixed deposits. Mohan receives ${r(500000)} from Ila Das in the firm’s office for such a deposit, gives the firm’s receipt and spends the money. Ruchi knew nothing of it. Who must make good the loss to Ila?` },
    conventions: [ACT],
    hints: ['Was Mohan acting within apparent authority?'],
    working: [{ title: 'Apply the rule', text: 'Section 27(a): where a partner acting within apparent authority receives money from a third party and misapplies it, the firm is liable to make good the loss. Under Section 25, Ruchi is liable as a partner.' }],
    explanation: 'The firm is liable, so Ruchi as a partner stands behind the loss as well as Mohan.',
    options: [
      { id: 'a', text: 'Only Mohan, who took the money.' },
      { id: 'b', text: 'The firm, and so both partners, though Ruchi knew nothing.' },
      { id: 'c', text: 'No one: Ila took the risk of trusting Mohan.' },
      { id: 'd', text: 'Only Ruchi, as the partner who did nothing wrong and can pay.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Kept the wrong personal to the partner.', why: 'Section 27(a) makes the firm liable.', key: true },
      { value: 'c', mistake: 'Put the loss on the customer.', why: 'Mohan acted within apparent authority.' },
      { value: 'd', mistake: 'Let the wrongdoer off.', why: 'Mohan is liable too.' },
    ],
  },
  {
    ...base(8, 'c9', 'long', 'complex', 7),
    kind: 'long',
    prompt: {
      text: `Sanjana Ghosh is a partner in Mahanadi Paints, a paint dealer. While still a partner, Sanjana secretly opens a paint shop nearby and earns ${r(210000)} from it. The other partners find out. The partnership agreement says nothing on the point.\n\nAdvise the other partners. What would be your answer if Sanjana had first retired from the firm and only then opened the shop?`,
    },
    conventions: [ACT],
    hints: ['Which section covers a competing business run while a partner, and which covers one run after leaving?', 'Apply each, conclude, and name what an outgoing partner still may not do.'],
    working: [{ title: 'Plan the answer', text: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.' }],
    explanation: `Sanjana must pay the whole ${r(210000)} to the firm. On the changed facts: Sanjana could keep the profits of the shop, within the limits of Section 36(1).`,
    steps: [
      { text: 'Provision: Under Section 16(b), subject to contract, a partner who carries on a business of the same nature as and competing with that of the firm must account for and pay to the firm all profits made in that business. Under Section 36(1), an outgoing partner may carry on a competing business and advertise it, but subject to contract may not use the firm name, represent carrying on the firm’s business or solicit the firm’s customers.', marks: 2 },
      { text: `Facts applied: Sanjana’s shop sells the same goods nearby, so it is of the same nature as and competes with the firm’s business, and Sanjana was a partner when the ${r(210000)} was earned. The agreement says nothing to the contrary.`, marks: 2 },
      { text: `Conclusion: Sanjana must account for and pay the whole ${r(210000)} to the firm.`, marks: 1 },
      { text: 'Variation: After retiring, Sanjana would be an outgoing partner, and Section 16(b) would not apply to a later business. Section 36(1) would allow the shop, with no agreement restraining it.', marks: 1 },
      { text: 'Variation conclusion: Sanjana could then keep the profits of the shop, so long as Sanjana did not use the firm name, pose as the firm or solicit its customers.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: how partners stand to one another and to the world'),
  cardsLevel(T, 2, 'Cards: the rules and their sections'),
  questionLevel(T, 3, 'recognition', 'Rights, property, authority and minors', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'Between the partners', 8, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1', 'c2'],
    handwrittenIds: hw(4),
  }),
  questionLevel(T, 5, 'guided', 'Does the act bind the firm?', 6, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c3'],
    handwrittenIds: hw(3),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Liability and holding out', 6, 0.7, {
    templateIds: ['L16.mcq-liability-acts', 'L16.mcq-joint-several', 'L16.tf-liability', 'L16.mcq-holding-out', 'L16.tf-holding-out'],
    handwrittenIds: hw(5),
  }),
  questionLevel(T, 7, 'medium', 'Minors, and partners who come and go', 6, 0.7, {
    templateIds: ['L16.mcq-minor-position', 'L16.tf-minor', 'L16.mcq-incoming-outgoing', 'L16.mcq-share-transfer', 'L16.tf-outgoing', 'L16.mcq-expulsion', 'L16.tf-expulsion', 'L16.mcq-competing-business', 'L16.tf-competing'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 8, 'complex', 'Harder cases', 6, 0.7, {
    kinds: ['mcq', 'set'],
    difficulty: ['complex'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Case answers', 2, 0.6, {
    templateIds: ['L16.long-case-authority', 'L16.long-case-minor', 'L16.long-case-expulsion', 'L16.set-case-authority', 'L16.set-case-minor', 'L16.set-case-expulsion'],
    handwrittenIds: hw(8),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Firm', definition: 'The partners taken together. The name under which they carry on business is the firm name.' },
  { term: 'Implied authority', definition: 'A partner’s authority to bind the firm by an act done to carry on, in the usual way, business of the kind the firm carries on (Section 19(1)).' },
  { term: 'Apparent authority', definition: 'The authority a partner seems to have to outsiders from the nature of the firm’s business.' },
  { term: 'Joint and several liability', definition: 'Each partner is liable together with the others and also alone, so a creditor may recover the whole debt from any one of them.' },
  { term: 'Indemnity', definition: 'Making good a loss suffered by another: the firm to a partner, or a partner to the firm.' },
  { term: 'Goodwill', definition: 'The value of a business’s name and connection with its customers; part of the property of the firm.' },
  { term: 'Holding out', definition: 'Representing oneself, or knowingly being represented, as a partner, so as to be liable as one to a person who gave credit on the faith of it (Section 28).' },
  { term: 'Admitted to the benefits', definition: 'The position of a minor who shares in the property and profits of a firm without being a partner (Section 30).' },
  { term: 'Public notice', definition: 'Notice of a retirement, an expulsion or a choice made at majority, published in the Official Gazette and in at least one vernacular newspaper of the firm’s district, and for a registered firm also given to the Registrar (Section 72).' },
  { term: 'Partnership at will', definition: 'A partnership with no agreed term or end (Section 7).' },
  { term: 'Transferee', definition: 'A person to whom a partner transfers an interest in the firm; not a partner unless all the partners consent (Section 29).' },
  { term: 'Reconstituted firm', definition: 'The firm as it stands after a partner comes in or goes out.' },
  { term: 'Outgoing partner', definition: 'A partner who has left the firm by retirement, expulsion or otherwise.' },
  { term: 'Expulsion', definition: 'Removing a partner from the firm by the other partners, possible only under a power in the contract used in good faith (Section 33).' },
  { term: 'Restraint of trade', definition: 'A term limiting a person’s freedom to carry on a business; valid for partners only within Sections 11(2) and 36(2).' },
  { term: 'Continuing guarantee', definition: 'A guarantee covering a series of transactions; a change in the firm revokes it for the future unless agreed otherwise (Section 38).' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U4',
    unitTitle: 'The Indian Partnership Act, 1932',
    title: 'Relations of partners',
    summary:
      'The rights and duties of partners, the firm’s property and personal profits, implied authority and its limits, liability to third parties, holding out, a minor admitted to the benefits, incoming and outgoing partners, expulsion and competing business.',
    order: 16,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
