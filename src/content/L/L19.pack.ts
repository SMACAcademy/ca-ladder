/**
 * L19 Companies Act, 2013: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Features of a company and the corporate veil; classes of companies; holding, subsidiary
 * and associate companies; share capital; the memorandum and the doctrine of ultra vires; the articles,
 * constructive notice and indoor management.
 */
import { factEntry } from '../facts';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, CommonError, Concept, LessonBlock, LongQuestion, McqQuestion, OptionId, Question, TfQuestion } from '../types';

const T = 'L19';
const ACT = 'Answer under the Companies Act, 2013.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

/** Small company limits in force on the exam date (the first paper of the January 2027 sitting), with the dates they took effect. */
const SMALL_ON = '2027-01-03';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const smallCap = factEntry('smallCompanyPaidUpMaxCrore', SMALL_ON);
const smallTurn = factEntry('smallCompanyTurnoverMaxCrore', SMALL_ON);
const CAP = smallCap.value;
const TURN = smallTurn.value;
const SMALL_FROM =
  smallCap.from === smallTurn.from
    ? `the limits in force from ${longDate(smallCap.from)}`
    : `the capital limit in force from ${longDate(smallCap.from)} and the turnover limit from ${longDate(smallTurn.from)}`;
const SMALL_LIMITS = `Take the prescribed limits for a small company as paid-up share capital not exceeding ₹ ${CAP} crore and turnover not exceeding ₹ ${TURN} crore, ${SMALL_FROM}.`;

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Features of a company', oneLiner: 'A company is an artificial legal person, separate from its members, with limited liability, perpetual succession, its own property and transferable shares.', links: ['c2', 'c6'] },
  { id: 'c2', title: 'Lifting the corporate veil', oneLiner: 'The law looks behind the company to the persons in control when its separate personality is used for fraud, tax evasion or to escape the law.', links: ['c1'] },
  { id: 'c3', title: 'Private, public, One Person and small companies', oneLiner: 'The articles decide private or public; a One Person Company has a single member; only a private company within both limits and outside the excluded classes is small.', links: ['c4', 'c5'] },
  { id: 'c4', title: 'Holding, subsidiary and associate companies', oneLiner: 'Control of the Board or of more than one-half of the voting power, alone or with subsidiaries, makes a subsidiary; at least 20% without control makes an associate.', links: ['c3'] },
  { id: 'c5', title: 'Other classes of companies', oneLiner: 'Government, foreign, Section 8, dormant, listed, and companies limited by guarantee or unlimited, each defined by one key fact.', links: ['c3', 'c4'] },
  { id: 'c6', title: 'Share capital', oneLiner: 'Authorised, issued, subscribed, called-up and paid-up capital each sit inside the one before; share capital is equity or preference.', links: ['c1', 'c7'] },
  { id: 'c7', title: 'Memorandum and the doctrine of ultra vires', oneLiner: 'The memorandum fixes the name, office, objects, liability and capital; an act beyond its objects is void and cannot be ratified.', links: ['c6', 'c8'] },
  { id: 'c8', title: 'Articles, constructive notice and indoor management', oneLiner: 'Outsiders are deemed to know the public documents but may assume internal procedures were followed, unless they knew, were put on inquiry, or relied on a forgery.', links: ['c7'] },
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

function long(n: number, conceptId: string, text: string, steps: [string, string, string, string, string], hints: string[]): LongQuestion {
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
    conventions: [ACT],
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
    'c3',
    'easy',
    `Tapti Garments Private Limited has articles with all the private company restrictions, paid-up share capital of ₹ ${(60 * CAP) / 100} crore and turnover of ₹ ${(140 * TURN) / 100} crore for the preceding financial year. It is neither a holding nor a subsidiary company. How is it classified?`,
    [
      ['Private company; not a small company'],
      ['Private company; a small company', 'Tested only the paid-up capital.', `Both limits must be met; turnover of ₹ ${(140 * TURN) / 100} crore is above ₹ ${TURN} crore.`, true],
      ['Public company; not a small company', 'Called it a public company.', 'Its articles carry the private company restrictions and no public company holds it.'],
      ['Public company; a small company', 'Applied the small company limits to a public company.', 'A public company can never be a small company.'],
    ],
    ['c', 'a', 'd', 'b'],
    { conventions: [SMALL_LIMITS], hints: ['Both limits must be met for a small company.'], working: `Private (articles); turnover ₹ ${(140 * TURN) / 100} crore is above ₹ ${TURN} crore, so not small.`, explanation: 'Private company; not a small company. Its turnover is above the limit, and both limits must be met.' },
    'lesson',
  ),
  tf(
    2,
    'c8',
    'easy',
    'An outsider who lends money to a company in good faith may assume that the members’ resolution its articles require for the loan has been passed.',
    true,
    'Under the doctrine of indoor management, an outsider dealing in good faith may assume that internal procedures, such as passing a resolution, have been complied with.',
    'Stretched constructive notice to internal proceedings.',
    'Constructive notice covers what the articles say, not whether an internal resolution was passed.',
    ['Is passing the resolution something an outsider can see?'],
    [],
    'lesson',
  ),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: 'Meenakshi Rao runs a printing business as a sole trader. When a large order goes bad, a creditor can claim Meenakshi’s house. So Meenakshi forms **Godavari Paper Private Limited** and becomes its main shareholder and director.\n\nThe company is now a **person in law**, separate from Meenakshi: it owns the presses, signs the contracts and owes the debts. Meenakshi’s liability is limited to anything unpaid on the shares. If Meenakshi dies, the shares pass to the heirs and the company carries on.\n\nThis topic covers what a company is, when the law looks behind it, the classes of company, the share capital, and the two documents every company has: the **memorandum** and the **articles**.',
  },
  { type: 'why', md: 'Separate personality is the whole point of incorporating, so the law lets go of it only for a recognised reason: fraud, evasion of tax or of a welfare law, enemy character in war, or a section of the Act that makes the persons behind the company liable. Control alone is never enough.' },
  {
    type: 'table',
    table: {
      caption: 'Classes of companies and their defining tests',
      head: ['Class', 'Defining test'],
      rows: [
        ['Private company (Section 2(68))', 'Articles restrict share transfers, limit members to 200 (employee members left out) and bar invitations to the public; at least 2 members and 2 directors'],
        ['Public company (Section 2(71))', 'Not a private company; at least 7 members and 3 directors; a private subsidiary of a public company is treated as public'],
        ['One Person Company (Section 2(62))', 'One member, a natural person who is an Indian citizen; a nominee is named in the memorandum'],
        ['Small company (Section 2(85))', 'Not a public company; paid-up capital and turnover both within the prescribed limits; not a holding, subsidiary or Section 8 company, nor one governed by a special Act'],
        ['Holding and subsidiary (Section 2(87))', 'Control of the Board, or of more than one-half of the total voting power, alone or with subsidiaries'],
        ['Associate (Section 2(6))', 'Significant influence (at least 20% of total voting power) without being a subsidiary'],
        ['Government company (Section 2(45))', 'Not less than 51% of paid-up share capital held by the Central Government, State Governments or both; includes their subsidiaries'],
        ['Others', 'Foreign (Section 2(42)), Section 8, dormant (Section 455), listed (Section 2(52)), limited by guarantee, unlimited'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Classifying a company',
    steps: [
      { title: 'Private or public', md: 'Read the articles. Without the three private company restrictions it is public. With them it is private, unless a public company holds more than one-half of its voting power.' },
      { title: 'Small or not', md: 'Only a private company can be small. Test **both** paid-up capital and turnover against the limits stated; a figure equal to a limit is within it.' },
      { title: 'Exclusions', md: 'A holding company, a subsidiary company, a Section 8 company and a company governed by a special Act are never small, whatever their figures.' },
      { title: 'Group position', md: 'Add the voting power held by the company’s own subsidiaries to its own holding. More than one-half, or control of the Board, makes a subsidiary; at least 20% short of that, an associate.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'A subsidiary through a subsidiary',
    md: 'Shivalik Motors Limited holds 60% of Tapti Garments Private Limited, so Tapti is its subsidiary. Shivalik holds 35% and Tapti holds 20% of Chilika Fisheries Private Limited. Together Shivalik and its subsidiary control 35% + 20% = 55%, more than one-half, so Chilika is a subsidiary of Shivalik. If Tapti sold its 20%, Shivalik’s own 35% would make Chilika only an associate.',
    table: {
      head: ['Holder', 'Company held', 'Voting power'],
      rows: [
        ['Shivalik Motors Limited', 'Tapti Garments Private Limited', '60%'],
        ['Shivalik Motors Limited', 'Chilika Fisheries Private Limited', '35%'],
        ['Tapti Garments Private Limited', 'Chilika Fisheries Private Limited', '20%'],
      ],
    },
  },
  {
    type: 'text',
    md: '**The memorandum** states the name, the State of the registered office, the objects, the liability, the capital and the subscribers (and, for a One Person Company, the nominee). The objects clause is altered by special resolution; the name, or a move of the office to another State, needs a special resolution and Central Government approval; the capital clause needs an ordinary resolution if the articles allow.\n\n**Ultra vires.** An act beyond the objects clause is void and cannot be ratified, even by all the members. An act beyond the directors’ authority but within the company’s powers can be ratified by the members; one beyond the articles but within the memorandum, by altering the articles by special resolution.\n\n**Constructive notice and indoor management.** Everyone dealing with a company is deemed to know its memorandum and articles. But an outsider may assume that internal steps, such as a resolution or a quorum, were properly taken, unless the outsider knew of the irregularity, ignored suspicious circumstances, or relied on a forged document.',
  },
  { type: 'why', md: 'The two doctrines balance each other: constructive notice protects the company from outsiders who ignore its public documents, and indoor management protects honest outsiders from defects they had no way to see.' },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (id: string, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({ id, conceptId, front, back, example, usualMistake });

const cards: Card[] = [
  card('L19.k01', 'c1', 'Separate legal entity', 'On incorporation a company becomes a person in law, distinct from its members, able to own property, contract and sue in its own name.', 'A member holding most of the shares can still be employed by the company on a salary.', 'Treating the company as the same person as its controlling member.'),
  card('L19.k02', 'c1', 'Limited liability and perpetual succession', 'A member of a company limited by shares owes at most the amount unpaid on the shares; the company survives the death or change of its members.', 'A holder of fully paid shares pays nothing towards the debts of a company being wound up.', 'Thinking a company ends when its members die.'),
  card('L19.k03', 'c2', 'Lifting the corporate veil', 'Looking behind the company to the persons in control, under a section of the Act or by the courts, when separate personality is misused.', 'A company formed only to evade a promise not to compete is disregarded.', 'Thinking control of most shares is itself a ground.'),
  card('L19.k04', 'c2', 'Statutory grounds for lifting the veil', 'Among them: misstatement in a prospectus (Sections 34 and 35), fraudulent conduct of business (Section 339), incorporation by false information (Section 7(7)).', 'Directors knowingly party to defrauding creditors can be made personally liable for the company’s debts.', 'Mixing up judicial grounds such as tax evasion with the statutory ones.'),
  card('L19.k05', 'c3', 'Private company', 'Articles restrict share transfers, limit members to 200 (employee members not counted) and bar invitations to the public; at least 2 members and 2 directors.', 'A company with 210 members of whom 20 are employees is within the limit.', 'Counting employee members towards the limit of 200.'),
  card('L19.k06', 'c3', 'Public company', 'A company that is not a private company, with at least 7 members and 3 directors; a private subsidiary of a public company is treated as public.', 'A private company 60% held by a public company is treated as public.', 'Going by the articles alone and missing the public parent.'),
  card('L19.k07', 'c3', 'One Person Company', 'A company with one member, a natural person who is an Indian citizen, resident in India or otherwise; its memorandum names a nominee; at least one director.', 'An Indian citizen living abroad can form one; a minor or a company cannot be its member.', 'Thinking a company can be the sole member.'),
  card('L19.k08', 'c3', 'Small company', 'A company other than a public company whose paid-up capital and turnover are both within the prescribed limits; holding, subsidiary and Section 8 companies, and companies governed by a special Act, are excluded.', `With limits of ₹ ${CAP} crore and ₹ ${TURN} crore, a private company with ₹ ${CAP} crore capital and ₹ ${(80 * TURN) / 100} crore turnover is small.`, 'Testing only one of the two limits.'),
  card('L19.k09', 'c4', 'Subsidiary company', 'A company whose Board composition, or more than one-half of whose total voting power, another company controls, alone or with its subsidiaries.', 'A holding of 30% plus a subsidiary’s 25% makes 55%: a subsidiary.', 'Looking only at the direct holding.'),
  card('L19.k10', 'c4', 'Associate company', 'A company over which another has significant influence, at least 20% of the total voting power or participation in decisions under an agreement, without being its subsidiary.', 'A holding of exactly 50% with no Board control makes an associate, not a subsidiary.', 'Treating exactly one-half as more than one-half.'),
  card('L19.k11', 'c5', 'Government company', 'A company with not less than 51% of its paid-up share capital held by the Central Government, State Governments or both together; includes a subsidiary of such a company.', 'Central 30% plus a State 21% makes 51%: a government company.', 'Counting only one government’s holding.'),
  card('L19.k12', 'c5', 'Section 8, dormant and foreign companies', 'Section 8: charitable or like objects, profits applied to them, no dividend. Dormant: on application, for a future project, an asset or inactivity. Foreign: incorporated outside India with business in India.', 'A company formed to promote sports, under a licence and barred from dividends, is a Section 8 company.', 'Thinking a licence from the government makes it a government company.'),
  card('L19.k13', 'c6', 'Categories of capital', 'Authorised (ceiling in the memorandum), issued (offered), subscribed (taken up), called-up (called for payment), paid-up (received).', '₹ 10 called on 1,00,000 shares with ₹ 2 unpaid on 5,000 shares gives paid-up capital of ₹ 9,90,000.', 'Treating called-up capital as paid-up when calls are in arrear.'),
  card('L19.k14', 'c6', 'Equity and preference shares', 'Preference shares carry a preferential right to a fixed dividend and to repayment of capital in a winding up; all other share capital is equity.', 'Shares with a fixed 9% dividend paid before equity dividends are preference shares.', 'Adding securities premium to paid-up capital.'),
  card('L19.k15', 'c7', 'Clauses of the memorandum', 'Name, registered office (State), objects, liability, capital and subscription; a nominee clause for a One Person Company.', 'The State of Karnataka as the place of the registered office goes in the registered office clause.', 'Putting the authorised capital in the liability clause.'),
  card('L19.k16', 'c7', 'Doctrine of ultra vires', 'An act beyond the objects of the memorandum is void and cannot be ratified, even by all the members; directors who misapply funds may be personally liable.', 'A textile company’s loan for a film business is void even if every member approves it.', 'Thinking unanimous approval cures an act beyond the memorandum.'),
  card('L19.k17', 'c8', 'Constructive notice', 'Everyone dealing with a company is deemed to know its memorandum and articles, which are public documents.', 'A supplier who accepts a contract signed by one director, where the articles need two, cannot hold the company to it.', 'Thinking the outsider is bound only if the articles were actually read.'),
  card('L19.k18', 'c8', 'Indoor management and its exceptions', 'An outsider in good faith may assume internal procedures were followed; not if the outsider knew, was put on inquiry, or relied on a forgery.', 'A lender unaware that a members’ resolution was not passed can recover the loan.', 'Letting an insider who knew of the irregularity rely on the doctrine.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  tf(1, 'c1', 'easy', 'Narmada Steel Private Limited can own a factory in its own name, and its members have no ownership of that factory while the company exists.', true, 'A company is a legal person with property of its own; its members, however large their holdings, do not own its assets.', 'Treated the members as owners of the company’s property.', 'The shares give rights in the company, not ownership of its assets.', ['Who owns the property of a company?']),
  tf(2, 'c3', 'medium', 'Ganga Foods Private Limited, with paid-up share capital of ₹ 3 crore and turnover of ₹ 30 crore for the preceding financial year, is a subsidiary of Deccan Tiles Private Limited. Ganga Foods Private Limited is a small company.', false, 'Section 2(85) excludes a subsidiary company from being a small company, whatever its capital and turnover.', 'Tested the figures but missed the exclusion.', 'Holding and subsidiary companies can never be small companies.', ['Check the excluded classes as well as the two limits.'], [SMALL_LIMITS]),
  tf(3, 'c7', 'medium', 'An act of the directors that is within the memorandum of a company but beyond its articles can never be ratified.', false, 'An act within the memorandum but beyond the articles can be ratified by altering the articles by special resolution.', 'Treated an act beyond the articles like one beyond the memorandum.', 'Only an act beyond the memorandum is beyond the company’s capacity.', ['Is the act beyond the memorandum, or only beyond the articles?']),
  mcq(
    4,
    'c5',
    'easy',
    'Which of these is a government company?',
    [
      ['Kaveri Agro Limited, in which the Government of Odisha holds 51% of the paid-up share capital'],
      ['Thar Solar Limited, in which the Central Government holds 50% of the paid-up share capital', 'Treated a holding of one half as enough.', 'Section 2(45) needs not less than 51%; 50% falls short.', true],
      ['Konkan Marine Limited, which holds a licence from the Central Government under Section 8', 'Took a licence as government ownership.', 'A licence does not make the government a shareholder.'],
      ['Godavari Paper Limited, a listed company in which the Central Government, its largest shareholder, holds 40% of the paid-up share capital', 'Treated the largest single holding as enough.', 'The test is not less than 51% of the paid-up share capital.'],
    ],
    ['b', 'd', 'a', 'c'],
    { hints: ['Look for not less than 51% of the paid-up share capital held by government.'], working: 'The Government of Odisha holds 51%, which is not less than 51%.', explanation: 'Kaveri Agro Limited is a government company: a State Government holds 51% of its paid-up share capital.' },
  ),
  mcq(
    5,
    'c6',
    'medium',
    'Sundarban Herbals Limited allotted 2,00,000 equity shares of ₹ 10 each at a premium of ₹ 2 per share, received in full on application. It has called ₹ 8 per share, excluding premium. The holders of 5,000 shares have not paid the last call of ₹ 3 per share; every other amount has been received. What is its paid-up share capital?',
    [
      ['₹ 15,85,000'],
      ['₹ 16,00,000', 'Ignored the calls in arrear.', 'Paid-up capital counts only the amount received on the shares.', true],
      ['₹ 19,85,000', 'Added the securities premium.', 'Section 2(64) leaves premium out of paid-up capital.'],
      ['₹ 20,00,000', 'Gave the subscribed capital.', 'Subscribed capital is the face value of the shares taken up, called or not.'],
    ],
    ['c', 'a', 'd', 'b'],
    { hints: ['Start from the called-up capital, then take out what has not been received.'], working: '2,00,000 x ₹ 8 - 5,000 x ₹ 3 = ₹ 16,00,000 - ₹ 15,000 = ₹ 15,85,000', explanation: 'Paid-up capital is called-up capital less calls in arrear, without premium: ₹ 15,85,000.' },
  ),
  mcq(
    6,
    'c4',
    'medium',
    'Vindhya Cement Limited holds 70% of the total voting power of Konkan Marine Private Limited. Vindhya Cement Limited holds 28% and Konkan Marine Private Limited holds 24% of the total voting power of Godavari Paper Private Limited. What is Godavari Paper Private Limited in relation to Vindhya Cement Limited?',
    [
      ['A subsidiary of Vindhya Cement Limited'],
      ['An associate of Vindhya Cement Limited', 'Looked only at the direct holding.', 'Vindhya with its subsidiary Konkan controls 28% + 24% = 52%, more than one-half.', true],
      ['Neither a subsidiary nor an associate of Vindhya Cement Limited', 'Called it neither.', 'Vindhya controls 52% with its subsidiary, and even alone holds 28%.'],
      ['A subsidiary of Konkan Marine Private Limited but not of Vindhya Cement Limited', 'Treated it as a subsidiary of the intermediate company only.', 'Konkan holds only 24%, so it does not control Godavari on its own.'],
    ],
    ['a', 'd', 'b', 'c'],
    { conventions: ['No other holding, agreement or link exists between these companies.'], hints: ['Is Konkan a subsidiary of Vindhya? If so, add its holding.'], working: 'Konkan is Vindhya’s subsidiary (70%). 28% + 24% = 52%, more than one-half.', explanation: 'A subsidiary of Vindhya Cement Limited, which controls 52% of the voting power together with its subsidiary.' },
  ),
  mcq(
    7,
    'c8',
    'medium',
    'The articles of Malabar Spices Limited let the directors borrow beyond ₹ 2 crore only with the members’ approval by ordinary resolution. The directors borrowed ₹ 4 crore from Kunal Bose without that resolution. Kunal did not know that the resolution had not been passed. Can Kunal hold the company bound to repay?',
    [
      ['Yes, because Kunal may assume that the resolution the articles require was duly passed'],
      ['No, because Kunal had constructive notice of the articles', 'Stretched constructive notice to internal proceedings.', 'Constructive notice covers what the articles say, not whether the resolution was passed.', true],
      ['No, because Kunal should have inspected the minutes of the members’ meetings', 'Expected an outsider to check internal records.', 'An outsider in good faith need not inquire into internal proceedings.'],
      ['No, because the borrowing was beyond the directors’ powers', 'Ignored that the articles allow it with a resolution.', 'The articles permit the borrowing once the resolution is passed, and Kunal may assume it was.'],
    ],
    ['b', 'c', 'd', 'a'],
    { conventions: ['Any approval mentioned is required by the articles only, not by any provision of the Act.'], hints: ['Could Kunal see whether the resolution was passed?'], working: 'Passing the resolution is an internal matter; Kunal acted in good faith without knowledge.', explanation: 'Yes: under the doctrine of indoor management Kunal may assume the internal resolution was passed, so the company is bound.' },
  ),
  long(
    8,
    'c3',
    'Ritu Sharma, an Indian citizen who has lived in Dubai for the last six years, wants to form a One Person Company in India with Ritu as its only member and Zoya Khan as nominee.\n\n(a) Can Ritu form the One Person Company?\n(b) What would be your answer if Ritu had given up Indian citizenship and become a citizen of another country, other facts being the same?',
    [
      'Under the Act and the rules, only a natural person who is an Indian citizen, whether resident in India or otherwise, can incorporate a One Person Company or be its nominee.',
      'Ritu is a natural person and an Indian citizen; living in Dubai does not matter, because residence in India is not required.',
      'Ritu can form the One Person Company.',
      'A person who is not an Indian citizen cannot incorporate a One Person Company.',
      'Ritu could not form the One Person Company.',
    ],
    ['Who can be the member of a One Person Company?', 'Does residence matter, or only citizenship?'],
  ),
  long(
    9,
    'c7',
    'The registered office of Aravalli Pharma Limited is in Chennai, Tamil Nadu. Its Board of Directors has passed a resolution to shift the registered office to Bengaluru, Karnataka.\n\n(a) Is the Board resolution enough for the shift?\n(b) What would be your answer if the office were to move from Chennai to Coimbatore in Tamil Nadu, within the jurisdiction of the same Registrar, other facts being the same?',
    [
      'Under Section 13(4), shifting the registered office from one State to another alters the memorandum and needs a special resolution of the members and the approval of the Central Government.',
      'The move from Tamil Nadu to Karnataka is a move to another State, so a resolution of the Board alone cannot achieve it.',
      'The Board resolution is not enough; Aravalli Pharma Limited needs a special resolution and the approval of the Central Government.',
      'Under Section 12(5), moving the registered office outside the local limits of its city, town or village within the same State needs a special resolution; no approval is needed while the Registrar stays the same.',
      'Aravalli Pharma Limited would need a special resolution of its members, but no Central Government approval.',
    ],
    ['Which clause of the memorandum does the move touch?', 'Ask whether the office leaves the State, or only the city.'],
  ),
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what a company is'),
  cardsLevel(T, 2, 'Cards: classes, capital and doctrines'),
  questionLevel(T, 3, 'recognition', 'Features and classes', 10, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1, 4) }),
  questionLevel(T, 4, 'practice', 'Veil, classes and capital', 8, 0.7, { kinds: ['tf', 'mcq'], difficulty: ['easy', 'medium'], conceptIds: ['c2', 'c3', 'c5', 'c6'], handwrittenIds: hw(2, 5) }),
  questionLevel(T, 5, 'guided', 'Holding and subsidiary companies', 6, 0.7, {
    templateIds: ['L19.mcq-subsidiary', 'L19.tf-holding', 'L19.mcq-classify-company', 'L19.tf-government-company'],
    handwrittenIds: hw(6),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The memorandum and ultra vires', 6, 0.7, {
    templateIds: ['L19.mcq-moa-clause', 'L19.mcq-alteration', 'L19.mcq-ultra-vires', 'L19.tf-moa'],
    handwrittenIds: hw(3),
  }),
  questionLevel(T, 7, 'medium', 'Articles, notice and indoor management', 6, 0.7, {
    templateIds: ['L19.mcq-indoor-management', 'L19.tf-aoa', 'L19.mcq-lifting-veil', 'L19.tf-veil'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 8, 'complex', 'Company law cases', 3, 0.7, { kinds: ['set'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'mcq', 'set'], difficulty: ['easy', 'medium', 'complex'] }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq'], difficulty: ['medium'] }),
  questionLevel(T, 11, 'long', 'Exam-length answers', 3, 0.6, { kinds: ['long'], difficulty: ['complex'], handwrittenIds: hw(8, 9) }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Company', definition: 'A company incorporated under the Companies Act, 2013 or under any previous company law.' },
  { term: 'Corporate veil', definition: 'The separation between a company and its members that the law creates on incorporation.' },
  { term: 'Perpetual succession', definition: 'The continued existence of a company despite changes in, or the death of, its members.' },
  { term: 'One Person Company', definition: 'A company with only one person, a natural person who is an Indian citizen, as its member.' },
  { term: 'Small company', definition: 'A company other than a public company whose paid-up capital and turnover are within the prescribed limits and which is not a holding, subsidiary or Section 8 company, nor one governed by a special Act.' },
  { term: 'Holding company', definition: 'A company of which another company is a subsidiary.' },
  { term: 'Significant influence', definition: 'Control of at least 20% of the total voting power, or control of or participation in business decisions under an agreement.' },
  { term: 'Government company', definition: 'A company in which not less than 51% of the paid-up share capital is held by the Central Government, State Governments or both, including its subsidiaries.' },
  { term: 'Dormant company', definition: 'A company that, on application to the Registrar, holds that status because it is formed for a future project or to hold an asset, or is inactive.' },
  { term: 'Paid-up share capital', definition: 'The amount received as paid-up on the shares issued, excluding any other amount such as premium.' },
  { term: 'Memorandum of association', definition: 'The charter of a company stating its name, registered office, objects, liability and capital.' },
  { term: 'Articles of association', definition: 'The regulations for the internal management of a company.' },
  { term: 'Ultra vires', definition: 'Beyond the powers; an act beyond the objects of the memorandum is void and cannot be ratified.' },
  { term: 'Constructive notice', definition: 'The rule that everyone dealing with a company is deemed to know its memorandum and articles.' },
  { term: 'Indoor management', definition: 'The rule that an outsider in good faith may assume a company’s internal procedures were complied with.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U6',
    unitTitle: 'The Companies Act, 2013',
    title: 'Companies Act, 2013',
    summary:
      'What a company is and when its veil is lifted; private, public, One Person, small, holding, subsidiary, associate, government and other classes of companies; the categories and kinds of share capital; the memorandum, its alteration and the doctrine of ultra vires; the articles, constructive notice and indoor management.',
    order: 19,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
