/**
 * L18 Limited Liability Partnership Act, 2008: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Nature and features; partners and designated partners; incorporation;
 * the name and its change; the small LLP; and the comparison with a partnership firm and a company.
 */
import { factEntry } from '../facts';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, CommonError, Concept, LessonBlock, LongQuestion, McqQuestion, OptionId, Question, TfQuestion } from '../types';

const T = 'L18';
const ACT = 'Answer under the Limited Liability Partnership Act, 2008.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/** Figures in force on the exam date (the first paper of the January 2027 sitting), with the dates they took effect. */
const LAW_ON = '2027-01-03';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const contribution = factEntry('smallLlpContributionMaxLakh', LAW_ON);
const turnover = factEntry('smallLlpTurnoverMaxLakh', LAW_ON);
const resident = factEntry('llpResidentMinDays', LAW_ON);
const C = contribution.value;
const TN = turnover.value;
const DAYS = resident.value;
/** Fixed in the Act itself, so literal: Sections 6(1) and 7(1) and the ceilings in Section 2(1)(ta). */
const C_CEIL = 5;
const T_CEIL = 50;
const DP = 2;
const PARTNERS = 2;
const LIMITS_FROM =
  contribution.from === turnover.from
    ? `the limits in force from ${longDate(contribution.from)}`
    : `the contribution limit in force from ${longDate(contribution.from)} and the turnover limit from ${longDate(turnover.from)}`;
const SMALL_LIMITS = `Take the limits for a small limited liability partnership as contribution not exceeding ₹ ${C} lakh and turnover, as per the Statement of Account and Solvency for the immediately preceding financial year, not exceeding ₹ ${TN} lakh, ${LIMITS_FROM}. Take it that no other requirement has been prescribed.`;
const DESIGNATED_RULE = `Take the rule as at least ${DP} designated partners who are individuals, at least one of them resident in India; a person is resident in India on a stay of not less than ${DAYS} days during the financial year (in force from ${longDate(resident.from)}).`;

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Nature and features of an LLP', oneLiner: 'An LLP is a body corporate separate from its partners, with perpetual succession, in which a partner is the agent of the LLP alone and is protected from its obligations.', links: ['c2', 'c6'] },
  { id: 'c2', title: 'Partners and designated partners', oneLiner: 'Any individual or body corporate may be a partner unless disqualified; designated partners are individuals who answer for compliance, and one must be resident in India.', links: ['c1', 'c3'] },
  { id: 'c3', title: 'Incorporation of an LLP', oneLiner: 'Persons carrying on a lawful business with a view to profit file an incorporation document; the Registrar registers it and issues a conclusive certificate.', links: ['c2', 'c4'] },
  { id: 'c4', title: 'Name of an LLP and change of name', oneLiner: 'The name must end with LLP or limited liability partnership and must not be undesirable or like another name; a wrong name can be rectified, and any LLP can change its name by notice.', links: ['c3'] },
  { id: 'c5', title: 'Small limited liability partnership', oneLiner: 'An LLP within both the contribution limit and the turnover limit is small, and pays lesser penalties for non-compliance.', links: ['c1', 'c6'] },
  { id: 'c6', title: 'LLP compared with a partnership firm and a company', oneLiner: 'An LLP has the corporate form and limited liability of a company with the flexible internal structure of a partnership.', links: ['c1', 'c5'] },
  { id: 'c7', title: 'The Act: scheme, definitions and conversion', oneLiner: 'The Act has 81 sections and 4 Schedules, defines terms such as body corporate and financial year, and lets a firm, a private company or an unlisted public company convert into an LLP.', links: ['c1', 'c6'] },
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
    'c2',
    'easy',
    `Deccan Interiors LLP has named Sneha Kulkarni and Arjun Nair, both individuals, as its designated partners. During the financial year Sneha stayed in India for ${DAYS + 40} days and Arjun for ${DAYS - 50} days. Do they meet the requirement of Section 7(1)?`,
    [
      ['Yes, because one of them is resident in India'],
      ['No, because both must be resident in India', 'Read one resident as all resident.', 'Section 7(1) requires only one of them to be resident in India.', true],
      ['No, because neither is resident in India', 'Missed the stay that satisfies the rule.', `Sneha stayed ${DAYS + 40} days, which is not less than ${DAYS}.`],
      ['No, because all the partners must be designated partners', 'Gave a rule the Act does not contain.', 'An LLP chooses which partners are designated.'],
    ],
    ['c', 'a', 'd', 'b'],
    { conventions: [DESIGNATED_RULE], hints: ['Two individuals, and one resident: test each.'], working: `Two individuals are named; Sneha’s ${DAYS + 40} days is not less than ${DAYS}.`, explanation: 'Yes: two individuals are named, and one of them is resident in India.' },
    'lesson',
  ),
  tf(
    2,
    'c5',
    'easy',
    `An LLP with contribution of ₹ ${C} lakh and turnover of ₹ ${TN - 2} lakh for the preceding financial year is a small LLP.`,
    true,
    `Contribution equal to the limit does not exceed it, and turnover of ₹ ${TN - 2} lakh is within ₹ ${TN} lakh, so both tests in Section 2(1)(ta) are met.`,
    'Treated a figure equal to the limit as above it.',
    'The figures must not exceed the limits; a figure equal to a limit is within it.',
    ['Test both figures; a figure equal to a limit is within it.'],
    [SMALL_LIMITS],
    'lesson',
  ),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: 'Lakshmi Iyer and Harish Patel run a design practice as a partnership firm. A careless act by Harish could cost Lakshmi personal savings, because every partner in a firm is liable without limit for the acts of the others in the business.\n\nThey convert to a **limited liability partnership**, Kaveri Design LLP. It is a **body corporate**: it owns the assets, signs the contracts and owes the debts, and it survives any change in its partners. Lakshmi and Harish keep the freedom of a partnership, running the business under an LLP agreement, but neither answers for the LLP’s obligations merely as a partner: each partner’s liability is limited to the agreed contribution, which may be tangible, intangible or both. Harish still answers for Harish’s own wrongful acts, and anyone who acts to defraud creditors loses the protection altogether.\n\nEvery LLP needs at least ' + PARTNERS + ' partners, and at least ' + DP + ' **designated partners**: individuals who answer for compliance, one of them resident in India. A body corporate may be a partner, acting as a designated partner only through an individual nominee. All the partners may manage the business, but only the designated partners answer for legal compliance.\n\nThe LLP is a hybrid of a company and a partnership, and an **artificial legal person**: created by law, invisible and intangible, it acts through its partners. It may have a common seal if it decides to have one; a seal is not compulsory.',
  },
  { type: 'why', md: 'Separate personality is what makes limited liability possible. The debts belong to the LLP because the LLP is a person, so a partner who has done nothing wrong has nothing to answer for. For the same reason a partner is the agent of the LLP, and not of the other partners.' },
  {
    type: 'steps',
    title: 'Forming an LLP',
    steps: [
      { title: 'Reserve the name', md: 'Apply to the Registrar under Section 16. An approved name is held for three months from the date of intimation.' },
      { title: 'File the incorporation document', md: `At least ${PARTNERS} persons carrying on a lawful business with a view to profit subscribe to it (Section 11). It gives the name, the proposed business, the registered office, and the partners and designated partners. It is filed with the Registrar of the State of the registered office. An advocate, company secretary, chartered accountant or cost accountant engaged in the formation, and one subscriber, state that the Act has been complied with. Making that statement knowing it to be false, or not believing it to be true, is punishable with imprisonment of up to 2 years and a fine of ₹ 10,000 to ₹ 5 lakh (Section 11(3)).` },
      { title: 'Registration', md: 'The Registrar registers the document and issues a certificate within fourteen days (Section 12). The certificate is conclusive evidence of incorporation under that name. By its name the LLP can then sue and be sued, deal in property, have a common seal if it wishes, and do what bodies corporate may lawfully do (Section 14). Its registered office receives all communications and notices, and a change of office takes effect only on filing notice of it (Section 13).' },
      { title: 'LLP agreement', md: 'The agreement among the partners and any changes to it are filed with the Registrar (Section 23). On any matter it does not cover, the First Schedule to the Act applies.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'Three forms of business compared',
      head: ['Point', 'Partnership firm', 'LLP', 'Company'],
      rows: [
        ['Governing Act', 'Indian Partnership Act, 1932', 'Limited Liability Partnership Act, 2008', 'Companies Act, 2013'],
        ['Legal status', 'No personality apart from its partners', 'Body corporate', 'Body corporate'],
        ['Name', 'Any name the partners choose', 'Ends with LLP or limited liability partnership', 'Ends with Limited, or Private Limited'],
        ['Numbers', 'At least 2 partners', 'At least 2 partners with no maximum, and at least 2 designated partners', 'Private: 2 to 200 members and 2 directors. Public: at least 7 members and 3 directors'],
        ['Existence', 'By agreement; registration optional', 'By registration', 'By registration'],
        ['Liability of owners', 'Unlimited, joint and several', 'Limited; own wrongful act and fraud excepted', 'Limited to what is unpaid on shares, or to the guarantee'],
        ['Agency', 'Each partner is the agent of the others', 'A partner is the agent of the LLP alone', 'Directors act for the company'],
        ['Internal rules', 'Partnership deed', 'LLP agreement', 'Memorandum and articles'],
        ['Who runs it', 'Partners', 'Partners; designated partners answer for compliance', 'Board of directors'],
        ['Succession', 'Depends on the partners', 'Perpetual', 'Perpetual'],
        ['Minor', 'May be admitted to the benefits with the consent of the partners', 'Cannot be admitted to the benefits', '—'],
        ['Yearly filing', 'None with the Registrar of Firms', 'Statement of Account and Solvency, and annual return', 'Financial statements and annual return'],
        ['Common seal', 'No such concept', 'Optional', 'Optional'],
      ],
    },
  },
  {
    type: 'example',
    title: 'Small LLP: both tests',
    md: `A small LLP is defined by Section 2(1)(ta). Both figures must be within the limits in force: contribution ₹ ${C} lakh and turnover ₹ ${TN} lakh, ${LIMITS_FROM}. Rules may raise these, up to ceilings of ₹ ${C_CEIL} crore and ₹ ${T_CEIL} crore; the ceilings are not themselves the limits. Section 2(1)(ta) also covers an LLP that meets such other requirements as may be prescribed. Under Section 76A, a small LLP pays one-half of the penalty specified, subject to a maximum.`,
    table: {
      head: ['LLP', 'Contribution', 'Turnover, preceding year', 'Small LLP?'],
      rows: [
        ['Tapti Fabrics LLP', `₹ ${C} lakh`, `₹ ${(90 * TN) / 100} lakh`, 'Yes: both within the limits, a figure equal to a limit being within it'],
        ['Chilika Tours LLP', `₹ ${(60 * C) / 100} lakh`, `₹ ${(150 * TN) / 100} lakh`, 'No: turnover above the limit'],
        ['Konkan Seafoods LLP', `₹ ${2 * C} lakh`, `₹ ${(70 * TN) / 100} lakh`, 'No: contribution above the limit'],
      ],
    },
  },
  {
    type: 'text',
    md: '**The Act at a glance.** The Limited Liability Partnership Act, 2008 came into force on 31 March 2009 and extends to the whole of India. It has 81 sections and 4 Schedules. The Ministry of Corporate Affairs and the Registrar administer it, the Central Government makes the rules, and Section 4 keeps out the Indian Partnership Act, 1932 unless the Act says otherwise.\n\n**The Schedules.** The First sets the mutual rights and duties of partners where no agreement covers them. The Second, Third and Fourth deal with conversion into an LLP of a firm, a private company and an unlisted public company. A listed company has no such route.\n\n**Key terms.** A *body corporate* is a company, and includes an LLP registered under the Act, an LLP incorporated outside India and a company incorporated outside India; it does not include a corporation sole or a co-operative society. *Business* includes every trade, profession, service and occupation, except what the Central Government excludes by notification. The *financial year* runs from 1 April to 31 March, though an LLP incorporated after 30 September may end its first financial year on 31 March of the year after next. A *foreign LLP* is formed outside India and establishes a place of business in India, and it can be a partner in an Indian LLP.\n\n**Other features.** The Central Government can investigate the affairs of an LLP. A compromise, arrangement, merger or amalgamation follows the Act. Documents are filed electronically, authenticated by a partner or designated partner with a digital signature. The form is easy to set up and dissolve, has a flexible capital structure and runs on agreement rather than detailed procedure, which suits professionals, small enterprises and venture capital.',
  },
  {
    type: 'text',
    md: '**The name.** It must end with *limited liability partnership* or *LLP* (Section 15(1)). It must not be undesirable, nor identical with or too nearly resembling the name of another LLP, a company or a registered trade mark (Section 15(2)).\n\n**Two routes to a new name.** An LLP may change its name of its own accord by filing a notice with the Registrar (Section 19). Or, under Section 17, the Central Government may direct an LLP registered under a clashing name to change it within three months. Another LLP or a company may apply, and so may a trade mark proprietor, who has three years from the incorporation, registration or change of name. The LLP tells the Registrar within fifteen days of the change and updates its agreement within thirty days of the amended certificate. If it does not obey, the Central Government allots a new name and the Registrar issues a fresh certificate.',
  },
  { type: 'why', md: 'A name tells the public who they are dealing with and that liability is limited. That is why the ending is compulsory, why Section 21 puts the name and the fact of limited liability on invoices, and why Section 20 punishes anyone who uses the ending without being incorporated.' },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (id: string, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({ id, conceptId, front, back, example, usualMistake });

const cards: Card[] = [
  card('L18.k01', 'c1', 'LLP as a body corporate', 'Under Section 3, an LLP is a body corporate, a legal entity separate from its partners, with perpetual succession; a change in partners does not affect it.', 'An LLP keeps its contracts and property when a partner dies.', 'Treating an LLP as a firm that is reconstituted on a change of partners.'),
  card('L18.k02', 'c1', 'Liability in an LLP', 'The obligations of an LLP are solely its own and are met from its own property (Section 27); a partner is not liable merely for being a partner (Section 28).', 'A bank cannot claim an LLP’s loan from a blameless partner’s savings.', 'Applying the joint liability of partners in a firm.'),
  card('L18.k03', 'c1', 'Partner as agent; own wrongful act', 'A partner is the agent of the LLP, not of the other partners (Section 26). A partner stays liable for that partner’s own wrongful act, but not for another partner’s.', 'The partner who damages a customer’s goods is liable with the LLP; the others are not.', 'Holding all the partners liable for one partner’s wrongful act.'),
  card('L18.k04', 'c1', 'Fraud and the sole partner', 'Those who act with intent to defraud creditors have unlimited liability (Section 30). A sole partner who knowingly carries on for more than six months is personally liable for that period (Section 6(2)).', 'A partner who takes credit intending never to pay loses the protection.', 'Thinking limited liability has no exceptions.'),
  card('L18.k05', 'c2', 'Who can be a partner', 'Any individual or body corporate (Section 5), except an individual found by a court to be of unsound mind, an undischarged insolvent, or one with a pending application to be adjudicated insolvent.', 'A company can be a partner of an LLP; an undischarged insolvent cannot.', 'Thinking only individuals can be partners.'),
  card('L18.k06', 'c2', 'Minimum partners, no maximum', `Section 6(1) requires at least ${PARTNERS} partners; the Act sets no maximum.`, 'An LLP of 300 partners is lawful; an LLP left with one partner for more than six months exposes that partner personally.', 'Carrying over a ceiling from another form of business.'),
  card('L18.k07', 'c2', 'Designated partners', `At least ${DP} individuals, at least one resident in India (Section 7(1)). Where a partner is a body corporate, its individual nominee may act. Resident means a stay of not less than ${DAYS} days during the financial year.`, `A stay of exactly ${DAYS} days makes a person resident in India.`, 'Naming a body corporate itself as a designated partner.'),
  card('L18.k08', 'c2', 'Duties and vacancies of designated partners', 'They answer for compliance and filings and for penalties on the LLP (Section 8). Prior consent is needed, particulars are filed within thirty days, and a vacancy is filled within thirty days (Section 9).', 'If a vacancy is not filled in time, each partner is deemed a designated partner.', 'Thinking every partner carries these duties from the start.'),
  card('L18.k09', 'c3', 'Who can form an LLP', `${PARTNERS} or more persons associated for carrying on a lawful business with a view to profit (Section 11(1)).`, 'A group running a free school for charity cannot use this form.', 'Forgetting the words with a view to profit.'),
  card('L18.k10', 'c3', 'Incorporation document', 'States the name, proposed business, registered office, and the partners and designated partners (Section 11(2)); filed with a statement of compliance by a professional and one subscriber.', 'A missing registered office address makes the document incomplete.', 'Thinking the LLP agreement is what forms the LLP.'),
  card('L18.k11', 'c3', 'Registration and certificate', 'The Registrar registers and issues a certificate within fourteen days; it is conclusive evidence of incorporation under that name (Section 12).', 'The LLP exists from registration, not from the date of its agreement.', 'Treating the certificate as open to challenge on the fact of incorporation.'),
  card('L18.k12', 'c3', 'LLP agreement', 'Governs the rights and duties of partners and is filed with the Registrar (Section 23); on matters it does not cover, the First Schedule applies.', 'An LLP with no term on sharing profits falls back on the First Schedule.', 'Thinking an LLP cannot run without a full agreement.'),
  card('L18.k13', 'c4', 'Rules for the name', 'Must end with limited liability partnership or LLP; must not be undesirable, or identical with or too nearly resembling another LLP, a company or a registered trade mark (Section 15).', 'A new LLP cannot take an existing LLP’s name even in another trade.', 'Thinking a different trade makes the name free.'),
  card('L18.k14', 'c4', 'Reservation of name', 'An application goes to the Registrar, and an approved name is reserved for three months from the date of intimation (Section 16).', 'It covers a name for a new LLP or a name an existing LLP wants to change to.', 'Thinking a reservation lasts until used.'),
  card('L18.k15', 'c4', 'Change of name: voluntary and directed', 'Voluntary: notice to the Registrar (Section 19). Directed: rectification by the Central Government within three months; a trade mark proprietor applies within three years; on failure a new name is allotted (Section 17).', 'An LLP told to change its name tells the Registrar within fifteen days of the change.', 'Mixing up the periods of three months, fifteen days and three years.'),
  card('L18.k16', 'c5', 'Small LLP', `Contribution not exceeding ₹ ${C} lakh and turnover, as per the Statement of Account and Solvency for the preceding financial year, not exceeding ₹ ${TN} lakh (Section 2(1)(ta)); both must be met. Limits in force from ${longDate(contribution.from)}. The clause also covers an LLP that meets such other requirements as may be prescribed.`, `Contribution of ₹ ${C} lakh and turnover of ₹ ${TN} lakh make a small LLP.`, 'Testing only one figure.'),
  card('L18.k17', 'c5', 'Ceilings and benefit of a small LLP', `Rules may raise the limits up to ₹ ${C_CEIL} crore and ₹ ${T_CEIL} crore, which are ceilings and not the limits in force. A small LLP pays one-half of the penalty specified, subject to a maximum (Section 76A).`, `An LLP with contribution of ₹ ${2 * C} lakh is not small until rules raise the limit.`, 'Taking the ceilings for the limits.'),
  card('L18.k18', 'c6', 'LLP compared with a partnership firm', 'An LLP is a body corporate with limited liability, compulsory registration and yearly filings; a firm has no separate personality, unlimited liability, optional registration and mutual agency.', 'A partner of an LLP does not bind the other partners; a partner of a firm does.', 'Applying the Indian Partnership Act, 1932 to an LLP.'),
  card('L18.k19', 'c6', 'LLP compared with a company', 'Both are bodies corporate with perpetual succession; an LLP has partners, contribution and an LLP agreement, a company has shareholders, a Board of directors, a memorandum and articles.', 'An LLP has no share capital and no directors.', 'Calling the partners of an LLP its shareholders.'),
  card('L18.k20', 'c7', 'The LLP Act at a glance', 'In force from 31 March 2009, extending to the whole of India, with 81 sections and 4 Schedules. The Ministry of Corporate Affairs and the Registrar administer it; the Indian Partnership Act, 1932 does not apply unless the Act says so (Section 4).', 'A dispute among partners of an LLP is decided under the LLP Act, not the 1932 Act.', 'Giving 1 April 2009 as the date the Act came into force.'),
  card('L18.k21', 'c7', 'The four Schedules', 'First: mutual rights and duties of partners where there is no agreement. Second: conversion of a firm. Third: conversion of a private company. Fourth: conversion of an unlisted public company.', 'An unlisted public company converts under the Fourth Schedule.', 'Mixing up the Third and Fourth Schedules.'),
  card('L18.k22', 'c7', 'Conversion into an LLP', 'A firm, a private company or an unlisted public company can convert into an LLP. A listed company cannot.', 'A company listed on a stock exchange has no route to become an LLP.', 'Thinking every company can convert.'),
  card('L18.k23', 'c7', 'Body corporate under the LLP Act', 'A company, including an LLP registered under the Act, an LLP incorporated outside India and a company incorporated outside India (Section 2(1)(d)). A corporation sole and a co-operative society are left out.', 'A company incorporated abroad can be a partner of an LLP; a co-operative society is not a body corporate here.', 'Treating every incorporated society as a body corporate.'),
  card('L18.k24', 'c7', 'Business and financial year', 'Business includes every trade, profession, service and occupation, except what is excluded by notification. The financial year runs from 1 April to 31 March; an LLP incorporated after 30 September may end its first one on 31 March of the year after next.', 'An LLP incorporated in November 2025 may end its first financial year on 31 March 2027.', 'Thinking a profession is not a business under the Act.'),
  card('L18.k25', 'c7', 'Foreign LLP', 'An LLP formed, incorporated or registered outside India that establishes a place of business in India (Section 2(1)(m)). It can be a partner in an Indian LLP.', 'An LLP formed in Singapore with an office in Chennai is a foreign LLP.', 'Thinking a foreign LLP cannot join an Indian LLP.'),
  card('L18.k26', 'c1', 'Artificial legal person and common seal', 'An LLP is created by law and acts through its partners. It may have a common seal if it decides to have one (Section 14(c)); if it has one, the seal is affixed in the presence of at least 2 designated partners.', 'An LLP with no seal is fully valid.', 'Thinking every LLP must have a common seal.'),
  card('L18.k27', 'c1', 'Extent of a partner’s liability', 'A partner’s liability is limited to the agreed contribution, which may be tangible, intangible or both; the LLP itself is liable to the full extent of its assets. Wilful fraud removes the limit.', 'Creditors of an LLP are creditors of the LLP alone.', 'Thinking a partner has no exposure at all.'),
  card('L18.k28', 'c1', 'Other features of an LLP', 'Partners manage the business and designated partners answer for compliance. The Central Government can investigate its affairs; compromise, arrangement, merger and amalgamation follow the Act; documents are filed electronically with a digital signature.', 'A partner or designated partner authenticates an electronic filing.', 'Thinking management belongs to designated partners alone.'),
  card('L18.k29', 'c1', 'Why the LLP form exists', 'It offers limited liability with the flexibility of a partnership, at low compliance cost: a hybrid of a company and a partnership. It is easy to set up and dissolve, has a flexible capital structure and suits professionals, small enterprises and venture capital.', 'Accountants can join in one LLP without answering for each other’s wrongful acts.', 'Calling an LLP a kind of partnership firm.'),
  card('L18.k30', 'c3', 'False statement at incorporation', 'A person who makes the Section 11 statement knowing it to be false, or not believing it to be true, is punishable with imprisonment of up to 2 years and a fine of ₹ 10,000 to ₹ 5 lakh (Section 11(3)).', 'The Registrar may accept the statement as sufficient evidence, so its truth matters.', 'Thinking the statement is a mere formality.'),
  card('L18.k31', 'c3', 'Effect of registration', 'By its name an LLP can sue and be sued; acquire, own, hold, develop or dispose of property; have a common seal if it decides to have one; and do what bodies corporate may lawfully do (Section 14).', 'The LLP itself holds title to its office.', 'Leaving out the words if it decides to have one.'),
  card('L18.k32', 'c3', 'Registered office', 'Every LLP has a registered office for all communications and notices, and documents may be served there. A change takes effect only on filing notice with the Registrar. Default: ₹ 500 a day, up to ₹ 50,000, for the LLP and every partner (Section 13).', 'Notice sent by registered post to the registered office is good service.', 'Treating a change as effective from the partners’ decision.'),
  card('L18.k33', 'c6', 'Minors and foreign nationals', 'A minor cannot be admitted to the benefits of an LLP, though a minor may be admitted to the benefits of a firm with the consent of its partners. A foreign national can be a partner of an LLP.', 'A foreign national may be a partner, subject to the rule on a resident designated partner.', 'Carrying the rule on minors over from a firm.'),
  card('L18.k34', 'c6', 'Numbers: LLP and company', 'LLP: at least 2 partners, no maximum, at least 2 designated partners. Private company: 2 to 200 members, at least 2 directors. Public company: at least 7 members, no maximum, at least 3 directors.', 'An LLP may have 450 partners; a private company may not have 450 members.', 'Applying the ceiling of 200 to an LLP.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  tf(1, 'c1', 'easy', 'Aravalli Wellness LLP can sue a customer for an unpaid bill in its own name.', true, 'Section 14 makes a registered LLP capable of suing and being sued in its own name.', 'Thought the partners must sue.', 'That is the position of a firm’s partners; an LLP is a person in law.', ['Is an LLP a person in law?']),
  tf(2, 'c2', 'medium', 'Kunal Bose, a partner of Sundarban Organics LLP, can be a designated partner of it without having a Designated Partner Identification Number.', false, 'Section 7(6) requires every individual who is to be a designated partner to obtain a Designated Partner Identification Number.', 'Thought the number is optional.', 'The Act requires it of every designated partner.', ['What does every designated partner need to obtain?'], [DESIGNATED_RULE]),
  tf(3, 'c5', 'medium', `Vindhya Engineers LLP has contribution of ₹ ${(80 * C) / 100} lakh and turnover of ₹ ${(125 * TN) / 100} lakh for the preceding financial year. It is a small LLP.`, false, `Turnover of ₹ ${(125 * TN) / 100} lakh is above the limit of ₹ ${TN} lakh, and Section 2(1)(ta) requires both tests to be met.`, 'Tested only the contribution.', 'Both figures must be within the limits.', ['Test each figure against its own limit.'], [SMALL_LIMITS]),
  mcq(
    4,
    'c3',
    'easy',
    'When does an LLP come into existence?',
    [
      ['On registration of the incorporation document by the Registrar'],
      ['When the partners sign the LLP agreement', 'Treated an LLP like a firm.', 'A firm arises from agreement; an LLP arises from registration.', true],
      ['When the name is reserved', 'Took a preliminary step for the result.', 'Reserving a name only holds the name.'],
      ['When the first contribution is received', 'Linked existence to money.', 'Contribution comes under the agreement; it does not create the LLP.'],
    ],
    ['b', 'a', 'd', 'c'],
    { hints: ['What does the certificate of incorporation prove?'], working: 'Section 12: the Registrar registers the document and issues the certificate.', explanation: 'On registration of the incorporation document: an LLP is a creation of registration.' },
  ),
  mcq(
    5,
    'c6',
    'easy',
    'Which of these is true of an LLP but not of a partnership firm?',
    [
      ['It is a body corporate with perpetual succession'],
      ['Its partners carry on business with a view to profit', 'Named a point common to both.', 'A firm also carries on business with a view to profit.', true],
      ['It has more than one owner', 'Named a point common to both.', 'A firm also needs more than one partner.'],
      ['Its partners may share profits as they agree', 'Named a point common to both.', 'Partners in either form may agree how to share profits.'],
    ],
    ['c', 'd', 'a', 'b'],
    { hints: ['Look for the one point that needs a separate legal person.'], working: 'Section 3 makes an LLP a body corporate; a firm is not one.', explanation: 'A body corporate with perpetual succession: this is what sets an LLP apart from a firm.' },
  ),
  mcq(
    6,
    'c4',
    'medium',
    'Ganga Logistics LLP was directed by the Central Government on 14 March 2026 to change its name, which too nearly resembled that of a company. It changed the name on 2 May 2026. Within what time must it tell the Registrar?',
    [
      ['Within fifteen days from 2 May 2026'],
      ['Within three months from 14 March 2026', 'Used the period for obeying the direction.', 'Three months is the time to change the name; notice follows the change.', true],
      ['Within thirty days from 2 May 2026', 'Used the period for updating the agreement.', 'Thirty days runs from the amended certificate, for the LLP agreement.'],
      ['Within three years from incorporation', 'Used the trade mark proprietor’s period.', 'That period is for an application, not for this notice.'],
    ],
    ['d', 'a', 'b', 'c'],
    { hints: ['Which event starts the period for notice?'], working: 'Section 17(2): notice within fifteen days from the date of the change, with a copy of the order.', explanation: 'Within fifteen days from 2 May 2026, the date of the change.' },
  ),
  mcq(
    7,
    'c1',
    'medium',
    'Godavari Packaging LLP continued in business for eleven months with Nirmala Das as its only partner, and Nirmala knew this. For which obligations is Nirmala personally liable?',
    [
      ['Those incurred by the LLP after the first six months of that period'],
      ['None, because a partner of an LLP has limited liability', 'Missed the exception.', 'Section 6(2) lifts the protection after six months.', true],
      ['All the obligations of the LLP since its incorporation', 'Went too far.', 'The liability covers only the period after the six months.'],
      ['Those incurred in the whole of the eleven months', 'Forgot the first six months.', 'The first six months are a period of grace.'],
    ],
    ['b', 'c', 'a', 'd'],
    { hints: ['For how long may an LLP run with too few partners?'], working: 'Section 6(2): personal liability for obligations incurred during the time the business goes on after those six months.', explanation: 'Those incurred after the first six months: Section 6(2) makes the sole partner personally liable for that period.' },
  ),
  long(
    8,
    'c4',
    'Malabar Trading LLP was incorporated in 2024. In 2026 Malabar Trading Limited, a company with an older name, applies to the Central Government, and the Central Government directs the LLP to change its name. The LLP ignores the direction for four months.\n\n(a) Can the LLP go on using its name?\n(b) What would be your answer if the LLP had, before the direction, itself filed a notice with the Registrar changing its name to a clearly different one, other facts being the same?',
    [
      'Under Section 17(1), an LLP registered under a name identical with or too nearly resembling that of a company may be directed by the Central Government to change it within three months; under Section 17(3), on failure the Central Government allots a new name and the Registrar issues a fresh certificate.',
      'The direction was given on the application of a company with an older, similar name, and the LLP has let more than three months pass without changing its name.',
      'The LLP cannot go on using its name: the Central Government may allot it a new name, and the Registrar will record it and issue a fresh certificate.',
      'Section 19 lets any LLP change its registered name by filing a notice with the Registrar, in which case the clash has ended before any direction.',
      'No direction would be needed, as the LLP would already have changed its name of its own accord.',
    ],
    ['Which section gives the power, and what is the time limit?', 'What happens to a name that is not changed in time?'],
  ),
  long(
    9,
    'c6',
    'Meenakshi Rao and Vikram Joshi run a partnership firm. A careless act by Vikram in the course of the business causes loss to a customer, and the firm’s assets cannot meet the claim.\n\n(a) Is Meenakshi personally liable for the balance?\n(b) What would be your answer if the business were carried on by a limited liability partnership with these two as partners, other facts being the same?',
    [
      'Partners of a firm are jointly and severally liable for its acts, including a wrongful act of a partner in the ordinary course of the business, and their liability is without limit.',
      'Vikram’s careless act was in the course of the business of the firm, so every partner, including Meenakshi, answers for it.',
      'Meenakshi is personally liable for the balance.',
      'Under Sections 27 and 28, the LLP is liable for a partner’s wrongful act in the course of its business, the partner who did it stays personally liable, and no other partner is liable for it.',
      'Meenakshi would not be personally liable; the LLP and Vikram would.',
    ],
    ['Who answers for a partner’s wrongful act in a firm?', 'What changes when the partner is an agent of the LLP alone?'],
  ),
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what an LLP is'),
  cardsLevel(T, 2, 'Cards: partners, name and small LLP'),
  questionLevel(T, 3, 'recognition', 'Features and formation', 10, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1, 4, 5) }),
  questionLevel(T, 4, 'practice', 'Partners and liability', 8, 0.7, { kinds: ['tf', 'mcq'], difficulty: ['easy', 'medium'], conceptIds: ['c1', 'c2'], handwrittenIds: hw(2, 7) }),
  questionLevel(T, 5, 'guided', 'Designated partners and small LLPs', 6, 0.7, {
    templateIds: ['L18.mcq-designated', 'L18.tf-designated', 'L18.mcq-small-llp', 'L18.tf-small'],
    handwrittenIds: hw(3),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Incorporation and the name', 6, 0.7, {
    templateIds: ['L18.mcq-incorporation-order', 'L18.tf-incorporation', 'L18.mcq-name-rule', 'L18.tf-name'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 7, 'medium', 'The Act, the firm and the company', 6, 0.7, {
    templateIds: ['L18.mcq-compare-match', 'L18.mcq-compare-fact', 'L18.tf-compare', 'L18.mcq-scheme', 'L18.tf-scheme', 'L18.mcq-liability', 'L18.mcq-feature'],
  }),
  questionLevel(T, 8, 'complex', 'LLP cases', 3, 0.7, { kinds: ['set'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'mcq', 'set'], difficulty: ['easy', 'medium', 'complex'] }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq'], difficulty: ['medium'] }),
  questionLevel(T, 11, 'long', 'Exam-length answers', 3, 0.6, { kinds: ['long'], difficulty: ['complex'], handwrittenIds: hw(8, 9) }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Limited liability partnership', definition: 'A body corporate formed and incorporated under the Limited Liability Partnership Act, 2008, separate from its partners.' },
  { term: 'Body corporate', definition: 'A person in law created by incorporation, such as a company or an LLP.' },
  { term: 'Perpetual succession', definition: 'The continued existence of an LLP despite changes in, or the death of, its partners.' },
  { term: 'Partner', definition: 'A person who becomes a partner in an LLP under the LLP agreement.' },
  { term: 'Designated partner', definition: 'An individual partner, or an individual nominee of a body corporate partner, who answers for the LLP’s compliance with the Act.' },
  { term: 'Resident in India', definition: 'For a designated partner, having stayed in India for the number of days the Act requires during the financial year.' },
  { term: 'Designated Partner Identification Number', definition: 'The number every designated partner must obtain from the Central Government.' },
  { term: 'Incorporation document', definition: 'The document filed with the Registrar to form an LLP, giving its name, proposed business, registered office, partners and designated partners.' },
  { term: 'Certificate of incorporation', definition: 'The Registrar’s certificate, conclusive evidence that the LLP is incorporated under the name in it.' },
  { term: 'LLP agreement', definition: 'The written agreement among the partners, or between them and the LLP, that sets their mutual rights and duties.' },
  { term: 'First Schedule', definition: 'The schedule to the Act that applies on matters an LLP agreement does not cover.' },
  { term: 'Contribution', definition: 'The money, tangible or intangible property or other benefit a partner puts into an LLP.' },
  { term: 'Small limited liability partnership', definition: 'An LLP whose contribution and turnover are both within the limits in force, or which meets such other requirements as may be prescribed.' },
  { term: 'Statement of Account and Solvency', definition: 'The yearly statement of an LLP filed with the Registrar; its turnover figure is used to test for a small LLP.' },
  { term: 'Foreign limited liability partnership', definition: 'An LLP formed, incorporated or registered outside India that establishes a place of business in India.' },
  { term: 'Financial year', definition: 'For an LLP, 1 April to 31 March; an LLP incorporated after 30 September may end its first financial year on 31 March of the year after next.' },
  { term: 'Rectification of name', definition: 'A change of an LLP’s name that the Central Government directs because the name clashes with another LLP, a company or a registered trade mark.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U5',
    unitTitle: 'The Limited Liability Partnership Act, 2008',
    title: 'Limited Liability Partnership Act, 2008',
    summary:
      'What an LLP is and how far its partners are liable; who can be a partner and a designated partner; the steps of incorporation; the rules for the name, and voluntary and directed changes of name; the small LLP; how an LLP compares with a partnership firm and a company; and the scheme of the Act, its key definitions and conversion into an LLP.',
    order: 18,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
