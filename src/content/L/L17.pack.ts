/**
 * L17 Registration and dissolution (Indian Partnership Act, 1932): the topic pack (concepts, lesson,
 * cards, hand-written questions, ladder and glossary). Registration (Sections 56 to 63), the effects
 * of non-registration and its exceptions (Section 69), dissolution of a firm against dissolution of a
 * partnership (Section 39), the modes of dissolution (Sections 40 to 44), its consequences (Sections
 * 45 to 47, 50 to 55) and the settlement of accounts (Sections 48 and 49).
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'L17';
const ACT = 'Answer under the Indian Partnership Act, 1932.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/** The small-claims limit of Section 69(4)(b): fixed in the Act itself, so it stays a literal. */
const SMALL = r(100);

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Registration of a firm',
    oneLiner: 'Registration is optional and may be done at any time, by a statement signed and verified by all the partners and sent to the Registrar with the fee.',
    links: ['c2'],
  },
  {
    id: 'c2',
    title: 'Effects of non-registration',
    oneLiner: 'An unregistered firm and its partners cannot sue to enforce contractual rights or claim a set-off, but third parties can still sue them.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'What Section 69 leaves open',
    oneLiner: 'Suits for dissolution, accounts of a dissolved firm, realising its property, insolvency powers, firms with no place of business here and very small claims stay outside the bar.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c4',
    title: 'Dissolution of a firm and of a partnership',
    oneLiner: 'A firm is dissolved when the partnership between all the partners ends; if some carry on, only the partnership with the outgoing partner ends and the firm is reconstituted.',
    links: ['c5'],
  },
  {
    id: 'c5',
    title: 'Modes of dissolution',
    oneLiner: 'A firm ends by agreement, compulsorily, on a contingency unless the contract says otherwise, by notice if the partnership is at will, or by the court on a partner’s suit.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Consequences of dissolution',
    oneLiner: 'Partners stay liable until public notice is given, their authority lasts only for winding up, and rules govern the firm’s name, goodwill, restraints and premium.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Settlement of accounts',
    oneLiner: 'Losses fall on profits, capital and then the partners; assets go to third-party debts, partners’ advances, capital and the residue, in that order.',
    links: ['c6'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:L17:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `In the story, Sahyadri Spices is unregistered when Malabar Hotels Ltd. refuses to pay ${r(480000)}. Can the firm sue the hotel for the price?` },
    conventions: [ACT],
    hints: ['Who is suing whom, and is the firm registered?'],
    working: [{ title: 'Apply the rule', text: 'Section 69(2): an unregistered firm cannot sue a third party to enforce a right arising from a contract.' }],
    explanation: 'No. The firm is unregistered, and the suit is to enforce a contract with a third party, so Section 69(2) bars it.',
    options: [
      { id: 'a', text: 'No: an unregistered firm cannot sue a third party on a contract.' },
      { id: 'b', text: 'Yes: the debt is genuine, so the court must hear the suit.' },
      { id: 'c', text: 'Yes: the partners can sue in their own names instead.' },
      { id: 'd', text: 'Yes: registration matters only for tax.' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Thought a genuine debt overrides the bar.', why: 'Section 69(2) stops the suit however genuine the debt is.', key: true },
      { value: 'c', mistake: 'Thought suing through the partners avoids the bar.', why: 'Section 69(2) covers a suit by or on behalf of the firm.' },
      { value: 'd', mistake: 'Thought registration has no effect on suits.', why: 'Section 69 is about suits.' },
    ],
  },
  {
    id: 'lesson:L17:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen Sahyadri Spices is wound up, the loan of ${r(200000)} from Bashir is repaid before the partners’ capital.` },
    conventions: [ACT],
    hints: ['Is a partner’s loan the same as capital?'],
    working: [{ title: 'Check the statement', text: 'Section 48(b) applies the assets to third-party debts, then advances by partners, then capital.' }],
    explanation: 'True. Under Section 48(b), an advance as distinct from capital is paid before capital.',
    answer: true,
    reason: 'Section 48(b) applies the assets to third-party debts first, then to partners’ advances, and only then to capital.',
    errors: [{ value: false, mistake: 'Thought a loan ranks with capital.', why: 'An advance is a debt of the firm to the partner.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The firm that could not collect its own money**',
      `Anita, Bashir and Chitra have traded in spices at Kochi for six years as Sahyadri Spices. They never registered the firm: it seemed like paperwork. Then Malabar Hotels Ltd., their biggest customer, refuses to pay a bill of ${r(480000)}.`,
      '',
      'Their lawyer has bad news. An unregistered firm cannot sue on its contracts. Anita asks: "Are we illegal, then?" Bashir, who lent the firm money, asks: "Can I at least sue the others?" Chitra, tired of it all, asks: "Can I just leave?"',
      '',
      'The firm registers, and then sues and wins. But the quarrel has done its damage, and the three decide to close. Now come the last questions: how does a firm end, who is liable after it ends, and who gets paid first?',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the law does not simply force registration**',
      'The Act leaves registration to the partners, but makes it worth their while. The Register tells the world who the partners are; a firm that stays off the Register loses the courts as a way to enforce its bargains.',
      'Notice who bears the cost: only the firm and its partners. An outsider who dealt with the firm has done nothing wrong, so the outsider’s rights are untouched.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Registration (Sections 58 and 59).** Optional, and possible at any time. A statement in the prescribed form, with the fee, gives the firm name, its places of business, the date each partner joined, the partners’ names and permanent addresses, and the firm’s duration. All the partners, or their agents specially authorised, sign and verify it. Once satisfied, the Registrar enters it in the Register of Firms and files it. Some States have added a time limit and a penalty for late registration (Sections 58(1A) and 59A in Maharashtra); there a late firm can still register, on paying the penalty. Questions here apply the Act as passed by Parliament unless they say otherwise.',
      '• **Non-registration (Section 69).** A partner cannot sue the firm or a partner, and the firm cannot sue a third party, to enforce a right arising from a contract; a partner’s rights under the Act are barred as well. The bar reaches a claim of set-off. Third parties can still sue the firm. The test is applied on the day the suit is filed: registering afterwards does not save the suit, so the firm must withdraw it, register, and sue afresh.',
      `• **What stays open.** The right to sue for dissolution, for accounts of a dissolved firm, and to realise its property; insolvency powers over a partner’s property; firms with no place of business in the territories to which the Act extends; and a suit or claim of set-off not exceeding ${SMALL} of a kind not listed in the Small Cause Courts Acts.`,
      '• **Firm or partnership (Section 39).** If all the partners part, the firm is dissolved. If some carry on, the partnership ends only for the one who leaves, and the firm is reconstituted.',
      '• **After dissolution (Sections 45 and 47).** Partners stay liable to third parties until public notice is given, except the estate of a partner who dies or becomes insolvent. Authority lasts only to wind up and finish what was begun.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The modes of dissolution',
      head: ['Mode', 'Section', 'When', 'Can a contract change it?'],
      rows: [
        ['Agreement', 'Section 40', 'Consent of all the partners, or a contract between them', 'It rests on the partners’ contract'],
        ['Compulsory', 'Section 41', 'All the partners, or all but one, adjudicated insolvent; or an event making the business unlawful', 'No'],
        ['Contingencies', 'Section 42', 'Expiry of a fixed term; completion of the adventure; death or insolvency of a partner', 'Yes: subject to contract'],
        ['Notice', 'Section 43', 'Partnership at will: written notice to all the other partners', 'Applies only to a partnership at will'],
        ['Court', 'Section 44', 'On a partner’s suit: unsound mind, permanent incapacity, misconduct, persistent breach, transfer of interest, business only at a loss, just and equitable', 'The court decides'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked case: closing Sahyadri Spices',
    steps: [
      { title: 'Provision', md: 'Section 40: a firm may be dissolved with the consent of all the partners. Section 48: subject to agreement, the assets go to third-party debts, then partners’ advances, then capital, and any residue is shared in the profit-sharing proportions.' },
      { title: 'Facts applied', md: `All three agree to close, so the firm is dissolved. They share profits equally. The assets realise ${r(1750000)}. Creditors are owed ${r(500000)}, Bashir’s loan is ${r(200000)}, and the capitals are ${r(300000)} each.` },
      { title: 'Conclusion', md: `Pay ${r(500000)} to creditors, ${r(200000)} to Bashir, and ${r(900000)} as capital. The residue of ${r(150000)} is shared equally. Bashir receives ${r(550000)} in all, and Anita and Chitra ${r(350000)} each.` },
      { title: 'Variation', md: `Had the assets realised only ${r(1300000)}, ${r(600000)} would be left for capitals of ${r(900000)}. The shortfall of ${r(300000)} is a loss, shared equally here as they share profits equally, so each partner would receive ${r(200000)} on account of capital.` },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why outsiders are paid first**',
      'Those who lent to or sold to a firm stand outside it; the partners own it and took its profits. So the Act pays outsiders first, and a partner’s loan next, because a loan is a debt the firm owes. Capital is the partners’ own stake and comes after, and only then the surplus.',
      'A partner of a firm has no limited liability: if profits and capital are not enough, the partners must pay the rest from their own pockets.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `L17.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Is a firm bound to register?', 'No. Registration is optional and may be done at any time (Section 58). An unregistered firm is lawful but suffers the disabilities in Section 69.', `A firm with sales of ${r(4000000)} runs for six years unregistered: it is lawful, though it cannot sue on its contracts.`, 'Thinking an unregistered firm is illegal.'),
  card(2, 'c1', 'Statement for registration (Section 58)', 'Firm name; place or principal place of business; other places of business; date each partner joined; partners’ names in full and permanent addresses; duration of the firm.', `Partners’ capital of ${r(600000)} need not appear in the statement.`, 'Adding the capital or the profit-sharing ratio to the list.'),
  card(3, 'c1', 'Who signs the statement for registration?', 'All the partners, or their agents specially authorised, and they verify it in the prescribed manner (Section 58(1) and (2)).', `A fee of ${r(500)} paid with a statement signed by one partner of three does not meet the rule.`, 'Letting the managing partner sign for all.'),
  card(4, 'c1', 'Restricted words in a firm name (Section 58(3))', 'Crown, Emperor, Empress, Empire, Imperial, King, Queen, Royal, or words implying the sanction of Government, unless the State Government consents in writing.', `"Royal Kaveri Traders", with capital of ${r(500000)}, needs the State Government’s written consent.`, 'Thinking the words are banned with no exception.'),
  card(5, 'c1', 'Keeping the Register up to date (Sections 60 to 63)', 'Firm name and principal place of business: a statement as for registration. Branches, and a partner’s name or address: an intimation. A change of partners, or dissolution: a notice with the date.', `A branch opened for ${r(250000)}: any partner may send an intimation.`, 'Thinking any change needs a fresh registration.'),
  card(24, 'c1', 'Late registration where a State has set a time limit', 'The Act as passed by Parliament sets no time limit. Some States have added one, with a penalty for delay (Sections 58(1A) and 59A in Maharashtra). A firm that misses the limit may still register, on paying the penalty fixed by that State.', `A Pune firm with capital of ${r(800000)} that registers late still gets registered, on paying the penalty.`, 'Thinking the State limit shuts the Register for good.'),
  card(6, 'c2', 'Suit by a partner (Section 69(1))', 'A person suing as a partner cannot enforce a right arising from a contract or conferred by the Act against the firm or a partner, unless the firm is registered and that person is or has been shown in the Register as a partner.', `A partner of a running unregistered firm cannot sue for a profit share of ${r(90000)}.`, 'Thinking the bar stops only suits against outsiders.'),
  card(7, 'c2', 'Suit by the firm (Section 69(2))', 'No suit to enforce a right arising from a contract can be filed by or on behalf of a firm against a third party, unless the firm is registered and the persons suing are or have been shown as partners.', `An unregistered firm cannot sue a customer for ${r(480000)}, however genuine the debt.`, 'Thinking the partners can sue in their own names instead.'),
  card(8, 'c2', 'Set-off (Section 69(3))', 'The bar also applies to a claim of set-off and to any other proceeding to enforce a right arising from a contract.', `Sued for ${r(300000)}, an unregistered firm cannot set off ${r(50000)} due to it on another contract.`, 'Thinking a defence escapes the bar.'),
  card(9, 'c2', 'Third parties and an unregistered firm', 'Section 69 restricts only the firm and its partners. A third party can sue the firm and its partners, and the firm’s contracts stay valid. Criminal proceedings are not barred either.', `A supplier owed ${r(150000)} by an unregistered firm can sue it.`, 'Thinking an unregistered firm cannot be sued.'),
  card(25, 'c2', 'Registering after the suit is filed (Section 69)', 'Section 69 is tested on the day the suit is filed. A firm registered before that day may sue on an earlier contract. A suit filed while the firm is unregistered is not saved by a later registration: the firm must withdraw it, register, and sue afresh.', `A suit for ${r(260000)} filed in June is not saved by registering in July.`, 'Thinking a registration during the suit cures the defect.'),
  card(26, 'c2', 'Who must be shown in the Register to sue (Section 69(2))', 'Every person suing must be or have been shown in the Register as a partner. If a new partner joins and no notice reaches the Registrar, a suit by all the partners fails. If a shown partner dies and the shown survivors sue, the suit stands.', `A claim of ${r(340000)} by three partners, one of them never shown, is barred.`, 'Thinking the firm’s registration alone is enough.'),
  card(10, 'c3', 'Rights kept by Section 69(3)', 'The right to sue for dissolution, for accounts of a dissolved firm, and to realise its property; and the powers of an official assignee, receiver or court over an insolvent partner’s property. The heirs of a deceased partner may likewise sue for accounts of the dissolved firm.', `After dissolution, a partner may sue for accounts to recover ${r(120000)}.`, 'Thinking accounts of a running firm are also saved.'),
  card(11, 'c3', 'Firms and claims outside Section 69 (Section 69(4))', `Firms with no place of business in the territories to which the Act extends; and a suit or claim of set-off not exceeding ${SMALL}, of a kind not listed in the Small Cause Courts Acts.`, `A Singapore firm with no place of business in India may sue for ${r(800000)} though not registered here.`, 'Thinking the small-claims limit covers any modest claim.'),
  card(12, 'c4', 'Firm against partnership (Section 39)', 'If the partnership between all the partners ends, the firm is dissolved. If some carry on after another leaves, only that partner’s partnership ends and the firm is reconstituted. Dissolution of a firm always ends the partnership; dissolution of a partnership need not end the firm.', `A partner retires and is paid ${r(400000)}; the other two carry on: the firm is not dissolved.`, 'Using the two terms as if they mean the same.'),
  card(13, 'c5', 'Compulsory dissolution (Section 41)', 'All the partners, or all but one, are adjudicated insolvent; or an event makes the business unlawful. No contract can prevent it. If only one of several separate undertakings becomes unlawful, the lawful ones are not dissolved by that alone.', `A ban on a firm’s only business, with stock of ${r(700000)}, dissolves it whatever the deed says.`, 'Thinking a deed can keep the firm alive.'),
  card(14, 'c5', 'Contingencies (Section 42)', 'Subject to contract: expiry of a fixed term, completion of the adventure, death of a partner, adjudication of a partner as insolvent.', `A firm formed for one contract worth ${r(2000000)} ends when it is completed.`, 'Forgetting the words "subject to contract".'),
  card(15, 'c5', 'Notice of a partnership at will (Section 43)', 'Any partner may dissolve the firm by written notice to all the other partners, from the date in the notice or, if none, the date of communication. Once given, the notice cannot be withdrawn without the consent of all the partners.', `In a partnership at will with assets of ${r(500000)}, a written notice alone ends the firm.`, 'Using notice for a fixed-term firm, or giving it orally.'),
  card(16, 'c5', 'Dissolution by the court (Section 44)', 'On a partner’s suit: unsound mind; permanent incapacity; prejudicial conduct; persistent breach; transfer of the whole interest; business only at a loss; just and equitable. The transfer ground also covers a share charged or sold for arrears of land revenue. In clauses (b) to (e), the partner at fault must be someone other than the partner suing. A temporary illness is no ground.', `A partner who draws ${r(75000)} in breach of the deed cannot rely on that breach to dissolve the firm.`, 'Thinking the guilty partner may also sue on the partner’s own breach.'),
  card(17, 'c6', 'Liability after dissolution (Section 45)', 'Partners stay liable for acts that would have bound the firm, until public notice is given. The estate of a partner who dies or becomes insolvent is not liable for later acts, nor is a retired partner not known to the third party as a partner.', `A purchase of ${r(90000)} after dissolution, with no public notice, binds the former partners.`, 'Thinking dissolution alone ends liability.'),
  card(18, 'c6', 'Public notice of dissolution (Section 72)', 'For a registered firm: notice to the Registrar under Section 63, and publication in the Official Gazette and at least one vernacular newspaper circulating in the district.', `A firm with debts of ${r(300000)} tells only the Registrar: the notice is incomplete.`, 'Stopping at the notice to the Registrar.'),
  card(19, 'c6', 'Authority after dissolution (Section 47)', 'A partner can bind the firm only so far as needed to wind up and to complete transactions begun but unfinished; the firm is never bound by the acts of a partner adjudicated insolvent.', `A partner may finish a half-done sale of ${r(220000)}, but may not start a new one.`, 'Thinking business goes on as usual.'),
  card(20, 'c6', 'Firm name, goodwill and restraints (Sections 53 to 55)', 'A partner may restrain others from using the firm name or property until winding up ends, unless they bought the goodwill. Reasonable restraints on competition are valid. A seller of goodwill may compete but not solicit old customers.', `The goodwill sells for ${r(350000)}: a former partner may open a rival shop but not canvass the firm’s customers.`, 'Thinking the sale of goodwill bars all competition.'),
  card(27, 'c6', 'Personal profits after dissolution (Section 50)', 'Subject to contract, a surviving partner, or the representatives of a deceased partner, must account for a private profit made from the firm’s affairs after dissolution by death and before the winding up is complete. A partner who bought the goodwill may still use the firm name.', `A survivor who pockets ${r(45000)} from a firm’s transaction during the winding up must account for it.`, 'Thinking the duty to account ends on dissolution.'),
  card(21, 'c7', 'Losses on dissolution (Section 48(a))', 'Subject to agreement, losses, including deficiencies of capital, are paid first out of profits, next out of capital, and lastly by the partners individually in their profit-sharing proportions.', `A deficiency of ${r(300000)} in a firm sharing equally between three costs each ${r(100000)}.`, 'Paying the capitals rateably instead of sharing the loss.'),
  card(22, 'c7', 'Order of payment (Section 48(b))', 'Subject to agreement: (i) third-party debts; (ii) partners’ advances, rateably; (iii) capital, rateably; (iv) the residue, in the profit-sharing proportions.', `Creditors of ${r(500000)} are paid before a partner’s loan of ${r(200000)}, which is paid before capital.`, 'Treating a partner’s loan as capital.'),
  card(23, 'c7', 'Firm debts and separate debts (Section 49)', 'The firm’s property goes first to the firm’s debts, and each partner’s separate property first to that partner’s separate debts; any surplus crosses over.', `A partner’s house worth ${r(4000000)} goes first to that partner’s own creditors.`, 'Mixing up the two sets of creditors.'),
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
    prompt: { text: `${TF_ASK}\n\nDeepak Rao and Sana Ali have traded as Lotus Enterprises for eight years without registering the firm. It is now too late for them to register it.` },
    conventions: [ACT, 'Apply the Act as passed by Parliament and ignore any State amendment.'],
    hints: ['Does Section 58 set a time limit?'],
    working: [{ title: 'Check the statement', text: 'Section 58(1): the registration of a firm may be effected at any time.' }],
    explanation: 'False. A firm may be registered at any time.',
    answer: false,
    reason: 'Section 58(1) says the registration of a firm may be effected at any time, so eight years’ delay is no obstacle.',
    errors: [{ value: true, mistake: 'Read a time limit into the Act.', why: 'The Act sets none.', key: true }],
  },
  {
    ...base(2, 'c5', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Which of these dissolves a firm whatever the partners have agreed?' },
    conventions: [ACT],
    hints: ['Which section is not subject to contract?'],
    working: [{ title: 'Apply the rule', text: 'Section 41 is not subject to contract; Section 42 is.' }],
    explanation: 'An event that makes the firm’s whole business unlawful dissolves the firm under Section 41(b), whatever the partners have agreed.',
    options: [
      { id: 'a', text: 'The death of a partner of a firm of three.' },
      { id: 'b', text: 'An event that makes the firm’s whole business unlawful.' },
      { id: 'c', text: 'The expiry of the fixed term of the firm.' },
      { id: 'd', text: 'The insolvency of one partner of a firm of three.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Treated death as a compulsory dissolution.', why: 'Section 42(c) is subject to contract.', key: true },
      { value: 'c', mistake: 'Treated the end of the term as compulsory.', why: 'Section 42(a) is subject to contract.' },
      { value: 'd', mistake: 'Treated one partner’s insolvency as compulsory.', why: 'Section 42(d) is subject to contract, and Section 41(a) needs all the partners, or all but one, to be insolvent.' },
    ],
  },
  {
    ...base(3, 'c2', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Godavari Traders, an unregistered firm, sues Ramesh Pillai for ${r(275000)} for goods sold on credit. Ramesh pleads Section 69. Who is right?` },
    conventions: [ACT],
    hints: ['Who is suing, and on what kind of right?'],
    working: [{ title: 'Apply the rule', text: 'Section 69(2): an unregistered firm cannot sue a third party to enforce a right arising from a contract.' }],
    explanation: 'Ramesh is right: the suit by the unregistered firm is barred.',
    options: [
      { id: 'a', text: 'Ramesh: an unregistered firm cannot sue on the contract.' },
      { id: 'b', text: 'The firm: Section 69 protects only the partners.' },
      { id: 'c', text: 'The firm: Ramesh took the goods and must pay.' },
      { id: 'd', text: 'The firm: registration is needed only for suits between partners.' },
    ],
    answer: 'a',
    errors: [
      { value: 'c', mistake: 'Thought a genuine debt overrides the bar.', why: 'The debt may be real, but the firm cannot enforce it through a suit.', key: true },
      { value: 'b', mistake: 'Misread whom the bar binds.', why: 'Section 69(2) binds the firm.' },
      { value: 'd', mistake: 'Knew only Section 69(1).', why: 'Section 69(2) covers suits against third parties.' },
    ],
  },
  {
    ...base(4, 'c3', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nKonark Sales, an unregistered firm, has been dissolved. Rina Das, a former partner, can sue the other partners for accounts of the dissolved firm.` },
    conventions: [ACT],
    hints: ['Look at Section 69(3)(a).'],
    working: [{ title: 'Check the statement', text: 'Section 69(3)(a) keeps the right to sue for accounts of a dissolved firm outside the bar.' }],
    explanation: 'True. The right to sue for accounts of a dissolved firm is saved.',
    answer: true,
    reason: 'Section 69(3)(a) keeps the right to sue for accounts of a dissolved firm outside the bar, so non-registration does not stop Rina.',
    errors: [{ value: false, mistake: 'Thought the bar follows the firm into winding up.', why: 'The saving is for rights that wind up a firm.', key: true }],
  },
  {
    ...base(5, 'c4', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Mohan, Salma and Tara are partners in Deccan Supplies. Tara retires, and Mohan and Salma carry on the same business. What has happened in law?' },
    conventions: [ACT],
    hints: ['Have all the partners parted?'],
    working: [{ title: 'Apply the rule', text: 'Section 39 needs the partnership between all the partners to end. Here two partners carry on.' }],
    explanation: 'The partnership has ended only as regards Tara, and the firm is reconstituted.',
    options: [
      { id: 'a', text: 'The firm is dissolved, and Mohan and Salma must wind it up.' },
      { id: 'b', text: 'The partnership has ended only as regards Tara, and the firm is reconstituted.' },
      { id: 'c', text: 'Nothing has changed, as Tara’s name stays in the firm’s books.' },
      { id: 'd', text: 'The firm has become a new firm that must register afresh.' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Thought any retirement dissolves the firm.', why: 'Only the parting of all the partners dissolves the firm.', key: true },
      { value: 'c', mistake: 'Thought nothing changes in law.', why: 'The relation with Tara has ended.' },
      { value: 'd', mistake: 'Thought a change of partners needs a fresh registration.', why: 'A change in a registered firm is noted under Section 63.' },
    ],
  },
  {
    ...base(6, 'c6', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nAravalli Agencies was dissolved on 30 June, and no public notice was given. In July a former partner, Yash Mehta, buys goods for ${r(65000)} in the firm’s name from a supplier who knows nothing of the dissolution. Isha Roy, another former partner, is liable to the supplier.` },
    conventions: [ACT, 'The purchase is of a kind that would have bound the firm before dissolution.'],
    hints: ['Has public notice been given?'],
    working: [{ title: 'Check the statement', text: 'Section 45: partners stay liable for such acts until public notice of the dissolution is given.' }],
    explanation: 'True. No public notice was given, so Isha stays liable.',
    answer: true,
    reason: 'Under Section 45, partners stay liable to third parties for acts that would have been acts of the firm until public notice of the dissolution is given.',
    errors: [{ value: false, mistake: 'Thought dissolution alone ends liability.', why: 'Without public notice, third parties may still hold the partners liable.', key: true }],
  },
  {
    ...base(7, 'c7', 'mcq', 'complex', 1),
    kind: 'mcq',
    prompt: { text: `Vindhya Marketing is dissolved. Partners Asha and Ravi share profits equally. After paying all outside creditors, ${r(900000)} is left. Asha has lent the firm ${r(100000)}. Their capitals are ${r(300000)} for Asha and ${r(200000)} for Ravi. How much does Ravi receive in all?` },
    conventions: [ACT, 'The partners have made no agreement that varies Section 48.'],
    hints: ['Pay the loan, then the capitals, then share the residue equally.'],
    working: [{ title: 'Apply the rule', text: `Residue: ${r(900000)} less ${r(100000)} loan and ${r(500000)} capital is ${r(300000)}. Ravi receives capital ${r(200000)} and half the residue, ${r(150000)}.` }],
    explanation: `Ravi receives ${r(350000)}: capital of ${r(200000)} and half of the residue of ${r(300000)}.`,
    options: [
      { id: 'a', text: r(350000) },
      { id: 'b', text: r(400000) },
      { id: 'c', text: r(450000) },
      { id: 'd', text: r(320000) },
    ],
    answer: 'a',
    errors: [
      { value: 'c', mistake: 'Shared everything left equally.', why: 'The loan and the capitals are repaid first; only the residue is shared equally.', key: true },
      { value: 'b', mistake: 'Shared the loan as well, leaving a larger residue.', why: 'The residue is worked out after the loan is repaid.' },
      { value: 'd', mistake: 'Shared the residue in the capital ratio.', why: 'The residue follows the profit-sharing proportions.' },
    ],
  },
  {
    ...base(8, 'c2', 'long', 'complex', 7),
    kind: 'long',
    prompt: {
      text: `Narmada Distributors, a firm of Karan Shah, Leela Paul and Omar Sheikh, has never been registered and is still in business. Karan lent the firm ${r(150000)} under the partnership agreement and now sues Leela and Omar for its repayment.\n\nAdvise whether the suit can succeed. What would be your answer if Karan first filed a suit for dissolution of the firm?`,
    },
    conventions: [ACT],
    hints: ['Which part of Section 69 covers a suit by a partner against partners?', 'Then see what Section 69(3) saves.'],
    working: [{ title: 'Plan the answer', text: 'Provision, facts applied and conclusion for the main question; then the variation applied and its conclusion.' }],
    explanation: 'The suit is barred by Section 69(1). On the changed facts: a suit for dissolution is saved by Section 69(3)(a), and the sum can then be claimed in the settlement of accounts.',
    steps: [
      { text: 'Provision: Under Section 69(1), no suit to enforce a right arising from a contract or conferred by the Act can be instituted by a person suing as a partner against the firm or any partner, unless the firm is registered and that person is or has been shown in the Register of Firms as a partner.', marks: 2 },
      { text: 'Facts applied: The firm is unregistered and running. Karan sues as a partner against other partners, to enforce a right under the partnership agreement.', marks: 2 },
      { text: 'Conclusion: The suit is barred and cannot succeed.', marks: 1 },
      { text: 'Variation: Section 69(3)(a) keeps the right to sue for dissolution of a firm, and for accounts of a dissolved firm, outside the bar. In the settlement, an advance by a partner is paid under Section 48(b)(ii) before capital.', marks: 1 },
      { text: 'Variation conclusion: The suit for dissolution can go ahead, and Karan can recover the loan in the settlement of accounts.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a firm’s registration and its end'),
  cardsLevel(T, 2, 'Cards: the sections to know'),
  questionLevel(T, 3, 'recognition', 'Register, sue or dissolve?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2, 5),
  }),
  questionLevel(T, 4, 'practice', 'Registering a firm', 8, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c1'],
    handwrittenIds: hw(1),
  }),
  questionLevel(T, 5, 'guided', 'Can the firm sue?', 6, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c2', 'c3'],
    handwrittenIds: hw(3, 4),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'How a firm ends', 6, 0.7, {
    templateIds: ['L17.mcq-firm-or-partnership', 'L17.tf-firm-or-partnership', 'L17.mcq-mode-of-dissolution', 'L17.tf-modes-of-dissolution', 'L17.mcq-court-ground'],
    handwrittenIds: hw(2, 5),
  }),
  questionLevel(T, 7, 'medium', 'After dissolution', 6, 0.7, {
    templateIds: ['L17.mcq-after-dissolution', 'L17.tf-consequences', 'L17.tf-settlement', 'L17.mcq-settlement-order'],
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
    templateIds: ['L17.long-case-can-the-firm-sue', 'L17.long-case-dissolution', 'L17.set-case-can-the-firm-sue', 'L17.set-case-dissolution', 'L17.long-section-69', 'L17.long-firm-or-partnership', 'L17.long-settlement'],
    handwrittenIds: hw(8),
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Registrar of Firms', definition: 'The officer of the State who keeps the Register of Firms and records a firm’s statement.' },
  { term: 'Register of Firms', definition: 'The record in which the Registrar enters the statement of each registered firm (Section 59).' },
  { term: 'Unregistered firm', definition: 'A lawful firm that has not been entered in the Register of Firms, and so suffers the disabilities in Section 69.' },
  { term: 'Set-off', definition: 'A claim that one party raises against the other’s claim, to reduce or cancel what it must pay.' },
  { term: 'Third party', definition: 'A person outside the firm who deals with it, such as a customer or supplier.' },
  { term: 'Official assignee', definition: 'An officer in whom the property of an insolvent person vests in insolvency proceedings, to be realised for creditors.' },
  { term: 'Dissolution of a firm', definition: 'The ending of the partnership between all the partners of a firm (Section 39).' },
  { term: 'Reconstitution', definition: 'A change among the partners after which the firm carries on, as when a partner retires and the others continue.' },
  { term: 'Partnership at will', definition: 'A partnership with no fixed term or fixed undertaking, which any partner may end by written notice.' },
  { term: 'Adjudicated insolvent', definition: 'Declared insolvent by a court.' },
  { term: 'Public notice', definition: 'Notice to the Registrar where required, and publication in the Official Gazette and at least one vernacular newspaper circulating in the district (Section 72).' },
  { term: 'Winding up', definition: 'Selling the assets, paying the debts and sharing what is left, after dissolution.' },
  { term: 'Goodwill', definition: 'The value of a firm’s name and custom; it is an asset on dissolution, and may be sold (Section 55).' },
  { term: 'Premium', definition: 'A sum a person pays to be admitted as a partner.' },
  { term: 'Residue', definition: 'What remains after third-party debts, partners’ advances and capital have been paid.' },
  { term: 'Advance', definition: 'A loan by a partner to the firm, as distinct from capital.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U4',
    unitTitle: 'The Indian Partnership Act, 1932',
    title: 'Registration and dissolution',
    summary:
      'Registering a firm, the effects of non-registration and what Section 69 leaves open, dissolution of a firm against dissolution of a partnership, the modes of dissolution, what follows dissolution, and the settlement of accounts.',
    order: 17,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
