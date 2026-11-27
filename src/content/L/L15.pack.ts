/**
 * L15 Partnership: general nature (Indian Partnership Act, 1932): the topic pack (concepts, lesson,
 * cards, hand-written questions, ladder and glossary). The definition and its elements (Sections 2(b)
 * and 4), the partnership deed, contract and status (Section 5), partnership compared with co-ownership,
 * a Hindu undivided family business, a company, a club and an association, the tests of partnership
 * (Section 6), the kinds of partnership (Sections 7 and 8) and the types of partner.
 */
import { factEntry } from '@/content/facts';
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L15';
const ACT = 'Answer under the Indian Partnership Act, 1932.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/** The most persons allowed in a partnership, and the date that figure took effect. */
const limit = factEntry('partnershipMaxPartners', '2026-10-30');
const MAX = String(limit.value);
const MAX_FROM = new Date(limit.from).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Definition and elements',
    oneLiner: 'Partnership has five elements: two or more persons, an agreement, a business, a sharing of its profits, and the business carried on by all or any of them acting for all.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c2',
    title: 'Co-ownership and the family business',
    oneLiner: 'Partnership arises from contract, so co-owners sharing returns and family members running a family business as such are not partners.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Partnership, company, club and association',
    oneLiner: 'A firm arises from agreement, is no legal person apart from its partners and carries unlimited liability; a company is a separate person created by registration; a club or association is not formed for profit.',
    links: ['c2'],
  },
  {
    id: 'c4',
    title: 'Tests of partnership',
    oneLiner: 'The real relation shown by all the facts decides: a share of profits is not conclusive, and mutual agency is the true test.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c5',
    title: 'Kinds of partnership',
    oneLiner: 'By duration a partnership is at will or for a fixed period; by extent it is particular, for one adventure or undertaking, or general.',
    links: ['c1'],
  },
  {
    id: 'c6',
    title: 'Types of partner',
    oneLiner: 'Partners differ in capital, work and share of profits, but every real partner answers to outsiders; a sub-partner is no partner in the firm, and an incoming partner answers only for later acts.',
    links: ['c4'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L15:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'In the story, Kunal Bose lent money to Meher Bakery and takes 10% of its profits. Which fact shows best that Kunal is not a partner?' },
    conventions: [ACT],
    hints: ['Which part of the definition is missing for Kunal?'],
    working: [{ title: 'Apply the rule', text: 'Section 4 needs the business carried on by all or any acting for all. Kunal cannot act for the bakery.' }],
    explanation: 'Kunal cannot act for the bakery, and Ritu and Farhan do not act for Kunal, so there is no mutual agency.',
    options: [
      { id: 'a', text: 'Kunal cannot buy, sell or sign for the bakery.' },
      { id: 'b', text: 'Kunal receives only 10% of the profits.' },
      { id: 'c', text: 'Kunal’s money was paid by bank transfer.' },
      { id: 'd', text: 'Kunal is a relative of Ritu.' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Thought the size of the share decides.', why: 'A partner’s share may be small; the real relation decides.', key: true },
      { value: 'c', mistake: 'Looked at how the money was paid.', why: 'How the money was paid says nothing about the relation.' },
      { value: 'd', mistake: 'Looked for a family link.', why: 'Partnership arises from contract, not from family ties.' },
    ],
  },
  {
    id: 'lesson:L15:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nRitu and Farhan said nothing about how long the bakery partnership would last or how it would end, so theirs is a partnership at will.` },
    conventions: [ACT],
    hints: ['What does Section 7 ask about the contract?'],
    working: [{ title: 'Check the statement', text: 'The contract provides neither for duration nor for determination, so Section 7 applies.' }],
    explanation: 'True. A contract with no provision on duration or determination gives a partnership at will.',
    answer: true,
    reason: 'Under Section 7, where the contract makes no provision for the duration of the partnership or for its determination, the partnership is a partnership at will.',
    errors: [{ value: false, mistake: 'Thought a partnership must have a term.', why: 'Section 7 deals with the case where none is stated.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The bakery and the three claims**',
      `Ritu Sharma and Farhan Qureshi agree over tea to run Meher Bakery in Pune and split the profits equally. Nothing is put in writing. Ritu’s uncle, Kunal Bose, lends them ${r(500000)} and, in place of interest, takes 10% of the yearly profits. Kunal signs nothing for the bakery and cannot buy or sell for it. Their head baker, Sandhya Rao, gets a salary and a 5% bonus out of profits.`,
      '',
      `A flour supplier, unpaid for ${r(240000)}, decides that anyone who takes money out of those profits must be a partner, and writes to Ritu, Farhan, Kunal and Sandhya.`,
      '',
      'Who is really a partner? Do Ritu and Farhan even have a partnership, with no deed? The answer turns on one short definition and on a rule that looks past labels to the real relation.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the law looks for mutual agency**',
      'A partner’s acts bind the other partners. That is a heavy result, so the law wants to know whether the persons really agreed to run a business for each other, and not merely whether money passed.',
      'Profits are shared by many people who are not partners, such as lenders and employees on a bonus. So a share of profits is only evidence, and mutual agency is the true test of partnership.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Definition (Section 4).** Partnership is the relation between persons who have agreed to share the profits of a business carried on by all or any of them acting for all. Taken together the partners are a firm, and the name of their business is the firm name.',
      '• **The five elements.** (1) An association of two or more persons recognised by law: a firm cannot be a partner, and a minor cannot be one, though with the consent of all the partners a minor may be admitted to the benefits. (2) An agreement, express or implied from conduct, oral or written. (3) A business, which by Section 2(b) includes every trade, occupation and profession, carried on for gain. (4) An agreement to share its profits; an agreement to share losses is not essential, and unless agreed otherwise losses follow the profit-sharing ratio. (5) The business carried on by all or any of them acting for all.',
      '• **Mutual agency.** Each partner carrying on the business is an agent, able to bind the others, and a principal, bound by their acts. So a creditor of the firm may recover from any partner, and leaving control with one partner does not destroy the partnership.',
      '• **Contract, not status (Section 5).** Members of a Hindu undivided family carrying on a family business as such, or a Burmese Buddhist husband and wife carrying on business as such, are not partners in that business.',
      '• **Real relation (Section 6).** All relevant facts taken together decide, such as any agreement, the conduct of the parties, and whether they kept records, accounts and a bank account. By Explanation 1, sharing the returns of jointly held property does not of itself make partners. By Explanation 2, a share of profits does not of itself make a partner, in particular where it goes to a lender, a servant or agent as remuneration, the widow or child of a deceased partner as an annuity, or a previous owner as the price of goodwill.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Kinds of partnership and the deed**',
      '• **By duration.** A contract with no provision for duration or for determination gives a partnership at will (Section 7): both must be missing. Any partner may end it by written notice to all the others (Section 43). A partnership for a fixed period ends when the period expires; if it is continued after that, it is treated as a partnership at will.',
      '• **By extent.** A particular partnership is for particular adventures or undertakings (Section 8); subject to agreement, completion dissolves it, and the liability of the partners reaches only that venture. A general partnership is constituted for the business in general, and differs from a limited liability partnership.',
      '• **Partnership deed.** The written terms between the partners. No form is required, but writing avoids disputes. It should be stamped under the Stamp Act, 1899; where the partnership comprises immovable property, it must be in writing, stamped and registered under the Registration Act. It usually gives the firm and its partners, the business and its place, the start and duration, capital, profit-sharing ratio, interest, salaries, admission, retirement, expulsion and settlement of accounts. A firm may add or delete any term.',
      '• **Club.** Formed to promote a purpose such as recreation, not profit. Members are not agents of each other, have no interest in its property, and a change of members does not affect it.',
      '• **Association.** Grows out of a social cause, with no motive to earn and share profits, such as a charitable society or a religious association. No charitable institution or club can be floated in partnership, though a company may be formed for non-economic purposes.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'A partnership beside the other forms',
      head: ['Point', 'Partnership', 'Co-ownership', 'Hindu undivided family business', 'Company'],
      rows: [
        ['Comes from', 'Agreement', 'Agreement or operation of law', 'Status, by birth', 'Registration'],
        ['Business needed', 'Yes', 'No', 'Yes', 'No: may be formed for non-economic purposes'],
        ['Who acts', 'All or any, as agents of each other', 'No agency among co-owners', 'The karta', 'Board and officers; a member is not an agent'],
        ['Liability', 'Unlimited', 'No liability for the acts of other co-owners', 'Karta unlimited; other coparceners to their share in the profits of the family business', 'Limited, for shares, to any amount unpaid'],
        ['Transfer of interest', 'Needs the consent of all the partners', 'Free', 'Does not arise by transfer: membership comes by birth', 'Shares are transferable, subject to the articles'],
        ['On death of a member', 'Dissolves the firm, unless agreed otherwise', 'Interest passes to the heirs', 'Family business continues', 'No effect: perpetual succession'],
        ['Limit on number', `${MAX} persons, prescribed from ${MAX_FROM}, under a ceiling of 100 in the Companies Act, 2013`, 'None', 'None', 'Private: up to 200. Public: at least seven, no upper limit'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'Types of partner',
      head: ['Type', 'Capital and work', 'Share of profits', 'Liable to outsiders?'],
      rows: [
        ['Active, actual or ostensible', 'Usually capital; runs the business', 'Yes', 'Yes; must give public notice on retiring'],
        ['Sleeping or dormant', 'Capital; no part in the business; not known to outsiders', 'Yes', 'Yes; need not give public notice on retiring'],
        ['Nominal', 'Only lends a name', 'No', 'Yes'],
        ['In profits only', 'As agreed', 'Yes, with no share of losses among the partners', 'Yes: the agreement on losses binds only the partners'],
        ['Sub-partner', 'Shares one partner’s share under a private arrangement', 'From that partner only', 'No: not a partner in the firm'],
        ['Incoming', 'Admitted to an existing firm with the consent of all', 'As agreed', 'Yes, but not for acts before admission'],
        ['Outgoing or retiring', 'Leaves; the others carry on', 'Until leaving', 'Yes, until public notice of retirement'],
        ['By estoppel or holding out (Section 28)', 'None: not really a partner', 'No', 'Yes, to the person who gave credit relying on the representation; no intent to deceive need be shown'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Worked case: answering the flour supplier',
    steps: [
      { title: 'Provision', md: 'Section 4 gives the elements of partnership. Section 6 makes the real relation decide, and by Explanation 2 a share of profits does not of itself make a lender, or a servant paid by way of remuneration, a partner.' },
      { title: 'Facts applied', md: 'Ritu and Farhan agreed to run a business and share its profits, each acting for both; writing is not needed. Kunal is a lender and Sandhya is an employee, and neither acts as a principal.' },
      { title: 'Conclusion', md: 'Ritu and Farhan are partners. Kunal and Sandhya are not, so the supplier’s claim lies against Ritu and Farhan.' },
      { title: 'Variation', md: 'Had Kunal also been allowed to buy and sell for the bakery, with Ritu and Farhan acting for Kunal in turn, the real relation would meet Section 4, and Kunal would be a partner.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a firm is not like a company**',
      'A company is a person the law creates, so its members can stand behind it. A firm is only a name for the partners, so nothing stands between a partner and the creditor. That is why partnership is simple to start, and why liability is unlimited.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L15.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Partnership (Section 4)', 'The relation between persons who have agreed to share the profits of a business carried on by all or any of them acting for all.', `Two friends agree orally to run a ${r(300000)} tea stall, split the profit and each buy for both: partners.`, 'Thinking a written deed is part of the definition.'),
  card(2, 'c1', 'Five elements of partnership', 'An association of two or more persons, an agreement, a business, an agreement to share its profits, and the business carried on by all or any of them acting for all.', `Two shop owners who only add their ${r(90000)} profits together and divide them, each running a shop alone, miss the last element.`, 'Stopping once a sharing of profits is found.'),
  card(3, 'c1', 'Firm and firm name (Section 4)', 'Partners are collectively a firm, and the name under which they carry on business is the firm name.', `Asha and Dev, with ${r(800000)} of capital, trade as Deccan Agencies: Asha and Dev are the firm, and Deccan Agencies is the firm name.`, 'Thinking the firm is a person apart from the partners.'),
  card(4, 'c1', 'Business (Section 2(b))', 'Includes every trade, occupation and profession.', `Two architects sharing fees of ${r(600000)} a year are in business in this sense.`, 'Thinking only trade in goods counts.'),
  card(5, 'c2', 'Contract, not status (Section 5)', 'The relation of partnership arises from contract and not from status, so members of a Hindu undivided family carrying on a family business as such, or a Burmese Buddhist husband and wife carrying on business as such, are not partners in it.', `A coparcener in a family shop earning ${r(400000)} a year is not a partner in it.`, 'Calling every family business a partnership.'),
  card(6, 'c2', 'Partnership and co-ownership', 'Co-ownership may arise by law and needs no business; co-owners are not agents of each other and may transfer their shares freely. Section 6, Explanation 1: sharing returns from jointly held property does not of itself make partners.', `Two heirs dividing a rent of ${r(60000)} a month are co-owners, not partners.`, 'Treating shared rent as shared business profit.'),
  card(7, 'c2', 'Partnership and a Hindu undivided family business', 'A firm rests on contract, and all partners may act; a family business rests on birth and is managed by the karta. A partner’s liability is unlimited; in the family business only the karta’s is unlimited, and other coparceners are liable only to the extent of their share in the profits of the family business.', `On a family debt of ${r(500000)}, a coparcener is liable only up to that share of the profits.`, 'Thinking every family member can bind the business as a partner can.'),
  card(8, 'c3', 'Firm and company: personality', 'A company is a legal person separate from its members. A firm is not separate from its partners, and registering a firm is optional.', `A company can own a ${r(9000000)} factory in its own name; a firm’s factory belongs to the partners jointly.`, 'Thinking registration gives a firm a separate personality.'),
  card(9, 'c3', 'Firm and company: liability and agency', 'Partners have unlimited liability and are agents of one another. Shareholders of a company limited by shares owe at most the amount unpaid and are not its agents.', `A partner who put in ${r(100000)} can be made to pay a firm’s debt of ${r(400000)}.`, 'Thinking a partner risks only the capital put in.'),
  card(10, 'c3', 'Limit on the number of partners', `Section 464 of the Companies Act, 2013 sets a ceiling of 100, and the number prescribed by rule from ${MAX_FROM} is ${MAX} persons: an association or partnership for gain may not exceed it unless registered as a company or formed under another law. It does not apply to a Hindu undivided family carrying on a business, or to professionals governed by special Acts.`, `A group of more than ${MAX} traders wanting to pool ${r(5000000)} for gain must take another form.`, 'Looking for the limit in the Partnership Act itself.'),
  card(11, 'c4', 'Real relation (Section 6)', 'Whether persons are partners depends on the real relation between them, shown by all relevant facts taken together.', `A paper headed "Partnership Agreement" gives a salaried cook ${r(25000)} a month and a bonus: the real relation is employment.`, 'Going by the label on the paper.'),
  card(12, 'c4', 'Share of profits (Section 6, Explanation 2)', 'A share of profits does not of itself make a partner, in particular for a lender, a servant or agent as remuneration, the widow or child of a deceased partner as an annuity, or a previous owner for goodwill.', `A lender of ${r(500000)} on 10% of the profits is not a partner for that reason alone.`, 'Treating a share of profits as conclusive.'),
  card(13, 'c4', 'Mutual agency as the test', 'Each partner is both an agent, who can bind the others, and a principal, who is bound by them. Mutual agency, rather than a share of profits, is the true test of partnership.', `A person who invests ${r(300000)} and may sign for all the others, who may sign in turn, is likely a partner.`, 'Looking only at who receives money.'),
  card(14, 'c5', 'Partnership at will (Section 7)', 'A partnership whose contract provides neither for its duration nor for its determination; any partner may end it by written notice to all the others (Section 43).', `Two traders with ${r(200000)} each and no term in their agreement are partners at will.`, 'Calling a partnership at will one that ends only by consent of all.'),
  card(15, 'c5', 'Particular partnership (Section 8)', 'A person may become a partner with another in particular adventures or undertakings. Liability reaches only that venture and, subject to agreement, its completion dissolves the partnership.', `Two contractors join for one ${r(4000000)} school building: a particular partnership.`, 'Thinking one deal cannot be a business.'),
  card(16, 'c6', 'Active, sleeping and nominal partners', 'An active partner runs the business and must give public notice on retiring. A sleeping partner brings in capital, takes no part and need give no such notice. A nominal partner lends only a name and takes no profit. All three are liable to outsiders.', `A sleeping partner who invested ${r(700000)} still answers for the firm’s debts.`, 'Thinking only the partners at work are liable.'),
  card(17, 'c6', 'Partner in profits only and sub-partner', 'A partner in profits only is freed from losses among the partners, yet is liable to outsiders. A sub-partner shares one partner’s share privately, and is not a partner in the firm.', `A person receiving 20% of one partner’s ${r(150000)} share has no rights against the firm and no liability for its debts.`, 'Mixing up a share of the firm’s profits with a share of one partner’s.'),
  card(18, 'c6', 'Partner by estoppel or holding out (Section 28)', 'A person who represents being a partner, or knowingly lets others say so, is liable as a partner to anyone who gave the firm credit on the faith of it, but gains no rights in the firm. No fraudulent intention need be shown, and the rule reaches a partner who retires without public notice.', `A person who tells a lender "I am a partner there" is answerable for the ${r(120000)} lent to the firm.`, 'Thinking the liability makes the person a real partner.'),
  card(19, 'c1', 'Partnership deed', 'The written document of the terms between the partners. It is not required, but should be stamped under the Stamp Act, 1899; where the partnership comprises immovable property it must be in writing, stamped and registered. A firm may add or delete any term.', `Two partners with ${r(1000000)} of land in the firm need a written, stamped and registered instrument.`, 'Thinking a partnership cannot exist without a deed.'),
  card(20, 'c1', 'Who can be a partner', 'Only a person recognised by law. A firm cannot be a partner. A minor cannot be one, but with the consent of all the partners may be admitted to the benefits of partnership.', `A firm with ${r(500000)} to invest must act through its partners, each of whom may join personally.`, 'Treating admission to the benefits as making a minor a partner.'),
  card(21, 'c3', 'Partnership and club', 'A firm exists for profit, its partners are agents of each other and have an interest in its property, and a change of partners affects it. A club exists for a purpose such as recreation, its members are not agents and have no interest in its property, and a change of members does not affect it.', `Members of a club paying ${r(10000)} a year are not partners.`, 'Treating a club as a firm because members pay in money.'),
  card(22, 'c3', 'Partnership and association', 'A partnership is a relation of agency in a business for gain. An association grows out of a social cause, with no necessary motive to earn and share profits, such as a charitable society or a religious association.', `A charitable society that raises ${r(200000)} for a school is not a partnership.`, 'Thinking any group of persons working together is a firm.'),
  card(23, 'c5', 'Fixed period and general partnership', 'By duration, a partnership for a fixed period ends on its expiry and, if continued, is treated as a partnership at will. By extent, a general partnership is constituted for the business in general, and differs from a limited liability partnership.', `Partners with ${r(600000)} of capital who carry on after a five-year term ends are partners at will.`, 'Thinking the old term runs on after it has ended.'),
  card(24, 'c6', 'Incoming and outgoing partners', 'An incoming partner joins with the consent of all the existing partners and is not liable for acts before admission. An outgoing partner remains liable to third parties for acts of the firm until public notice of the retirement is given.', `A partner who joins in June does not answer for ${r(80000)} of goods bought in March.`, 'Thinking retirement alone ends liability to outsiders.'),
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
    prompt: { text: `${TF_ASK}\n\nNeha Kulkarni and Omkar Pawar, both chartered accountants, share the fees of their office under an oral agreement. They cannot be partners, because a profession is not a business.` },
    conventions: [ACT],
    hints: ['What does Section 2(b) include?'],
    working: [{ title: 'Check the statement', text: 'Section 2(b): business includes every trade, occupation and profession.' }],
    explanation: 'False. A profession is a business under the Act, and an oral agreement is enough.',
    answer: false,
    reason: 'Section 2(b) says that a business includes every trade, occupation and profession, and Section 4 does not require writing.',
    errors: [{ value: true, mistake: 'Thought only trade in goods counts.', why: 'Section 2(b) also includes occupations and professions.', key: true }],
  },
  {
    ...base(2, 'c6', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: `Bhavna Shah puts ${r(600000)} into Lotus Enterprises as a partner, shares its profits and losses, and takes no part in running it. What is Bhavna?` },
    conventions: [ACT],
    hints: ['Capital and a share in the results, but no work.'],
    working: [{ title: 'Apply the rule', text: 'A partner who brings in capital and shares the results but takes no part is a sleeping or dormant partner.' }],
    explanation: 'Bhavna is a sleeping partner.',
    options: [
      { id: 'a', text: 'A sleeping partner' },
      { id: 'b', text: 'A nominal partner' },
      { id: 'c', text: 'A sub-partner' },
      { id: 'd', text: 'A lender' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Mixed up lending money with lending a name.', why: 'A nominal partner brings in no capital.', key: true },
      { value: 'c', mistake: 'Took a partner of the firm for a partner of a partner.', why: 'Bhavna is a partner in the firm.' },
      { value: 'd', mistake: 'Took capital for a loan.', why: 'Bhavna was admitted as a partner and shares losses too.' },
    ],
  },
  {
    ...base(3, 'c2', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Three heirs jointly inherit a shopping arcade and divide the monthly rent of ${r(180000)}. One of them says: "We share what the property earns, so we are a firm." Is that correct?` },
    conventions: [ACT],
    hints: ['Look at Section 6, Explanation 1.'],
    working: [{ title: 'Apply the rule', text: 'Section 6, Explanation 1: sharing gross returns from jointly held property does not of itself make persons partners.' }],
    explanation: 'No. The heirs are co-owners, as no agreement to carry on a business appears.',
    options: [
      { id: 'a', text: 'No: they are co-owners, and sharing the returns of jointly held property does not of itself make partners.' },
      { id: 'b', text: 'Yes: any division of income among several persons is a partnership.' },
      { id: 'c', text: 'Yes: a shopping arcade is a business in itself.' },
      { id: 'd', text: 'Yes: inheritance makes heirs into partners.' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated any shared income as shared profit.', why: 'Section 6, Explanation 1 says otherwise.', key: true },
      { value: 'c', mistake: 'Assumed a business from ownership.', why: 'Holding property and receiving rent does not show an agreed business.' },
      { value: 'd', mistake: 'Treated status as a source of partnership.', why: 'Section 5: partnership arises from contract.' },
    ],
  },
  {
    ...base(4, 'c3', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nTushar Rane holds fully paid shares of Vindhya Marketing Ltd. and is also a partner in Godavari Traders. Tushar may be called on for the debts of Godavari Traders but not for those of Vindhya Marketing Ltd.` },
    conventions: [ACT],
    hints: ['Compare the liability of a partner with that of a shareholder.'],
    working: [{ title: 'Check the statement', text: 'A partner’s liability is unlimited, while a shareholder with fully paid shares owes nothing more.' }],
    explanation: 'True. A firm’s debts are the partners’ debts, while a company’s debts are its own.',
    answer: true,
    reason: 'A partner is liable without limit for the debts of the firm, while a company is a separate person and the holder of fully paid shares owes nothing further.',
    errors: [{ value: false, mistake: 'Treated a partner and a shareholder alike.', why: 'Only the company is a person apart from its members.', key: true }],
  },
  {
    ...base(5, 'c4', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Rohini Pillai, the sales manager of Konark Sales, receives ${r(50000)} a month and 5% of the profits, and is bound to follow the partners’ directions. A creditor says Rohini is a partner. Which provision answers the creditor?` },
    conventions: [ACT],
    hints: ['A share of profits paid as remuneration.'],
    working: [{ title: 'Apply the rule', text: 'Section 6, Explanation 2 covers a servant or agent who receives a share of the profits as remuneration.' }],
    explanation: 'Section 6, Explanation 2: the share does not of itself make Rohini a partner.',
    options: [
      { id: 'a', text: 'Section 6, Explanation 2' },
      { id: 'b', text: 'Section 6, Explanation 1' },
      { id: 'c', text: 'Section 5' },
      { id: 'd', text: 'Section 7' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Picked the Explanation on jointly held property.', why: 'No property is held jointly with Rohini.', key: true },
      { value: 'c', mistake: 'Picked the rule on status.', why: 'No family business is in the facts.' },
      { value: 'd', mistake: 'Picked the rule on duration.', why: 'The question is whether Rohini is a partner at all.' },
    ],
  },
  {
    ...base(6, 'c5', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nJoseph Mathew and Sana Mirza agree to act as partners only to supply uniforms under one order worth ${r(1200000)}. Each continues a separate business. They are partners in that order only.` },
    conventions: [ACT],
    hints: ['Look at Section 8.'],
    working: [{ title: 'Check the statement', text: 'Section 8 lets a person become a partner with another in particular adventures or undertakings.' }],
    explanation: 'True. This is a particular partnership under Section 8.',
    answer: true,
    reason: 'Under Section 8, a person may become a partner with another person in particular adventures or undertakings, so the partnership extends only to this order.',
    errors: [{ value: false, mistake: 'Thought a partnership must cover a continuing business.', why: 'Section 8 allows a partnership limited to one venture.', key: true }],
  },
  {
    ...base(7, 'c6', 'mcq', 'complex', 1),
    kind: 'mcq',
    prompt: { text: `Dinesh Yadav is a partner in Malabar Stores. The partners agree among themselves that Dinesh bears no loss. A supplier is unpaid for ${r(330000)} of goods. Dinesh shows the supplier the agreement and refuses to pay. Is Dinesh right?` },
    conventions: [ACT],
    hints: ['Who is bound by an agreement among the partners?'],
    working: [{ title: 'Apply the rule', text: 'A partner in profits only is freed from losses among the partners, but remains liable to third parties.' }],
    explanation: 'No. The agreement binds the partners only.',
    options: [
      { id: 'a', text: 'No: the agreement binds only the partners, so Dinesh is liable to the supplier.' },
      { id: 'b', text: 'Yes: an agreement in writing binds everyone who sees it.' },
      { id: 'c', text: 'Yes: Dinesh is not really a partner.' },
      { id: 'd', text: 'Yes: the supplier must recover from the other partners alone.' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Thought an agreement among the partners binds outsiders.', why: 'The supplier is no party to it.', key: true },
      { value: 'c', mistake: 'Took a partner in profits only for an outsider.', why: 'Dinesh is a partner.' },
      { value: 'd', mistake: 'Read the agreement as limiting outsiders.', why: 'It settles only what the partners owe each other.' },
    ],
  },
  {
    ...base(8, 'c4', 'long', 'complex', 7),
    kind: 'long',
    prompt: {
      text: `Pooja Hegde sold a printing business and its goodwill to Vindhya Marketing, a firm of two partners, the goodwill to be paid for by 15% of the profits for four years. Pooja takes no part in the business. A paper supplier unpaid for ${r(275000)} claims against Pooja as a partner.\n\nIs Pooja a partner? What would be your answer if Pooja had stayed on with a power to buy and sell for all, and the partners could act for Pooja in the same way?`,
    },
    conventions: [ACT],
    hints: ['State Section 4, Section 6 and the part of Explanation 2 that the facts raise.', 'Apply it, conclude, then do the same for the changed facts.'],
    working: [{ title: 'Plan the answer', text: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.' }],
    explanation: 'Pooja is not a partner, so the supplier’s claim against Pooja as a partner fails. On the changed facts: Pooja would be a partner.',
    steps: [
      { text: 'Provision: Under Section 4, partnership is the relation between persons who have agreed to share the profits of a business carried on by all or any of them acting for all. Under Section 6, the real relation decides; and by Explanation 2(d), a share of the profits received by a previous owner as consideration for goodwill does not of itself make that person a partner.', marks: 2 },
      { text: 'Facts applied: Pooja receives the share as the price of the goodwill, takes no part in the business and cannot act for the firm.', marks: 2 },
      { text: 'Conclusion: Pooja is not a partner, so the supplier’s claim against Pooja as a partner fails.', marks: 1 },
      { text: 'Variation: With a share of the profits and each able to act for all, the real relation would meet Section 4.', marks: 1 },
      { text: 'Variation conclusion: Pooja would then be a partner.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what makes a partnership'),
  cardsLevel(T, 2, 'Cards: elements, tests and types'),
  questionLevel(T, 3, 'recognition', 'Elements, forms and types', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'Co-owners, families and companies', 8, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c2', 'c3'],
    handwrittenIds: hw(3, 4),
  }),
  questionLevel(T, 5, 'guided', 'Who shares profits but is no partner', 6, 0.7, {
    templateIds: ['L15.mcq-share-of-profits', 'L15.tf-tests-of-partnership'],
    handwrittenIds: hw(5),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Duration and types of partner', 6, 0.7, {
    templateIds: ['L15.mcq-type-of-partnership', 'L15.mcq-extent-and-expiry', 'L15.tf-duration', 'L15.tf-types-of-partner'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 7, 'complex', 'Harder cases', 6, 0.7, {
    kinds: ['mcq', 'set'],
    difficulty: ['complex'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 8, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 9, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 10, 'long', 'Case answers', 2, 0.6, {
    templateIds: ['L15.long-case-is-it-a-partnership', 'L15.set-case-is-it-a-partnership', 'L15.long-compare'],
    handwrittenIds: hw(8),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Partnership', definition: 'The relation between persons who have agreed to share the profits of a business carried on by all or any of them acting for all (Section 4).' },
  { term: 'Firm', definition: 'The partners taken together; not a legal person apart from them.' },
  { term: 'Firm name', definition: 'The name under which the partners carry on their business.' },
  { term: 'Mutual agency', definition: 'Each partner being an agent who can bind the others and a principal bound by them; the true test of partnership.' },
  { term: 'Co-ownership', definition: 'The joint holding of property, which may arise by law and needs no business.' },
  { term: 'Hindu undivided family', definition: 'A family whose members hold property and may carry on business together by birth, under Hindu law.' },
  { term: 'Karta', definition: 'The governing member, male or female, who manages a Hindu undivided family and its business.' },
  { term: 'Coparcener', definition: 'A member of a Hindu undivided family with a right by birth in the family property.' },
  { term: 'Partnership at will', definition: 'A partnership whose contract provides for neither its duration nor its determination (Section 7).' },
  { term: 'Particular partnership', definition: 'A partnership formed for particular adventures or undertakings (Section 8).' },
  { term: 'General partnership', definition: 'A partnership constituted with respect to the business in general.' },
  { term: 'Partnership deed', definition: 'The written document of the terms of the relationship of the partners.' },
  { term: 'Sleeping partner', definition: 'A partner who brings in capital and shares the results but takes no part in the business; also called a dormant partner.' },
  { term: 'Nominal partner', definition: 'A person who lends a name to a firm, with no real interest in it.' },
  { term: 'Sub-partner', definition: 'A person who shares one partner’s share of profits under a private arrangement, and is not a partner in the firm.' },
  { term: 'Holding out', definition: 'Representing that a person is a partner, which makes that person liable as a partner to anyone who relied on it.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U4',
    unitTitle: 'The Indian Partnership Act, 1932',
    title: 'Partnership: general nature',
    summary:
      'The definition and elements of partnership, the deed, partnership compared with co-ownership, a Hindu undivided family business, a company, a club and an association, the tests of partnership, the kinds of partnership, and the types of partner.',
    order: 15,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
