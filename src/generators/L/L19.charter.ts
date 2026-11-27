/**
 * L19 the company's charter: the memorandum, its clauses and their alteration, and the doctrine of
 * ultra vires (c7); the articles, constructive notice and indoor management with its exceptions (c8).
 */
import type { LongQuestion, McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { ACT, COMPANIES, LONG_MARKS, PEOPLE, bankMcq, bankTf, err, longParts, meta, pickTwo, sumOf, type Body, type McqScenario, type TfEntry } from './L19.shared';

// ---------------------------------------------------------------- c7: clauses of the memorandum

const NAME = 'Name clause';
const OFFICE = 'Registered office clause';
const OBJECTS = 'Objects clause';
const LIABILITY = 'Liability clause';
const CAPITAL = 'Capital clause';
const SUBSCRIPTION = 'Subscription (association) clause';
const NOMINEE = 'Nominee clause';

const CLAUSE_HOLDS: Record<string, string> = {
  [NAME]: 'the name of the company, with its last word or words',
  [OFFICE]: 'the State in which the registered office is to be situated',
  [OBJECTS]: 'the objects for which the company is incorporated',
  [LIABILITY]: 'whether the members’ liability is limited by shares, by guarantee or unlimited',
  [CAPITAL]: 'the share capital with which the company is registered and its division into shares',
  [SUBSCRIPTION]: 'the subscribers’ names and the shares each agrees to take',
  [NOMINEE]: 'for a One Person Company, the person who becomes member on the sole member’s death or incapacity',
};

const clause = (c: string, key?: true) => err(c, `Chose the ${c.toLowerCase()}.`, `The ${c.toLowerCase()} states ${CLAUSE_HOLDS[c] ?? ''}.`, key);

const CLAUSE_SCENARIOS: McqScenario[] = [
  { id: 'office', text: 'The memorandum of {co} Limited is being drafted. One clause will state that the registered office of the company is to be in the State of Karnataka.', answer: OFFICE, wrong: [clause(NAME), clause(OBJECTS), clause(SUBSCRIPTION, true)], rule: 'Section 4(1)(b): the memorandum states the State in which the registered office is to be situated.' },
  { id: 'objects', text: 'The memorandum of {co} Limited is being drafted. One clause will state that the company is formed to manufacture and sell solar panels and related equipment.', answer: OBJECTS, wrong: [clause(NAME, true), clause(CAPITAL), clause(LIABILITY)], rule: 'Section 4(1)(c): the memorandum states the objects for which the company is proposed to be incorporated.' },
  { id: 'liability', text: 'The memorandum of {co} Limited is being drafted. One clause will state that the liability of its members is limited to the amount unpaid on the shares they hold.', answer: LIABILITY, wrong: [clause(CAPITAL, true), clause(OBJECTS), clause(OFFICE)], rule: 'Section 4(1)(d): the memorandum states the liability of the members, limited by shares or by guarantee, or unlimited.' },
  { id: 'capital', text: 'The memorandum of {co} Limited is being drafted. One clause will state that the company is registered with share capital of ₹ 5 crore divided into 50 lakh equity shares of ₹ 10 each.', answer: CAPITAL, wrong: [clause(LIABILITY, true), clause(SUBSCRIPTION), clause(NAME)], rule: 'Section 4(1)(e): the memorandum states the amount of share capital with which the company is registered and its division into shares of a fixed amount.' },
  { id: 'subscription', text: 'The memorandum of {co} Limited is being drafted. One clause will list {p}, {q} and five others, with the number of shares each agrees to take.', answer: SUBSCRIPTION, wrong: [clause(CAPITAL, true), clause(NOMINEE), clause(OBJECTS)], rule: 'The subscribers to the memorandum state their desire to form the company and the number of shares each agrees to take.' },
  { id: 'nominee', text: 'The memorandum of {co} (OPC) Private Limited is being drafted. One clause will state that {q} shall become the member of the company if {p}, its only member, dies or becomes incapable of contracting.', answer: NOMINEE, wrong: [clause(SUBSCRIPTION, true), clause(NAME), clause(LIABILITY)], rule: 'Section 4(1)(f): the memorandum of a One Person Company states the name of the person who becomes its member on the death or incapacity of the subscriber.' },
  { id: 'name', text: 'The memorandum of {co} is being drafted. One clause will state that the company is to be called "{co} Private Limited".', answer: NAME, wrong: [clause(OFFICE, true), clause(OBJECTS), clause(CAPITAL)], rule: 'Section 4(1)(a): the memorandum states the name of the company, ending with "Limited" for a public limited company or "Private Limited" for a private limited company.' },
];

const CLAUSE_KEY: Record<string, string> = { office: OFFICE, objects: OBJECTS, liability: LIABILITY, capital: CAPITAL, subscription: SUBSCRIPTION, nominee: NOMINEE, name: NAME };

export const mcqMoaClauseTemplate: Template<McqQuestion> = bankMcq({
  id: 'L19.mcq-moa-clause',
  conceptId: 'c7',
  difficulty: 'easy',
  ask: 'Which clause of the memorandum is this?',
  scenarios: CLAUSE_SCENARIOS,
  key: CLAUSE_KEY,
  hints: ['The memorandum states the name, the State of the registered office, the objects, the liability, the capital and the subscribers, and for a One Person Company the nominee.'],
});

// ---------------------------------------------------------------- c7: alteration of the memorandum

const BOARD = 'A resolution of the Board of Directors';
const ORDINARY = 'An ordinary resolution of the members';
const SPECIAL = 'A special resolution of the members';
const SPECIAL_CG = 'A special resolution and the approval of the Central Government';

const NEEDS: Record<string, string> = {
  [BOARD]: 'a board resolution is enough only for a change within the local limits of the same city, town or village',
  [ORDINARY]: 'an ordinary resolution is enough for altering the capital clause, as the articles allow',
  [SPECIAL]: 'a special resolution alone is enough for changing the objects or moving the office to another place in the same State under the same Registrar',
  [SPECIAL_CG]: 'government approval is added only for a change of name or a move of the registered office to another State',
};

const step = (r: string, mistake: string, key?: true) => err(r, mistake, `Not here: ${NEEDS[r] ?? ''}.`, key);

const ALTER_SCENARIOS: McqScenario[] = [
  {
    id: 'name',
    text: '{co} Limited wants to change its name to {co2} Limited.',
    answer: SPECIAL_CG,
    wrong: [step(SPECIAL, 'Left out the approval needed for a change of name.', true), step(ORDINARY, 'Took a change of name as an ordinary matter.'), step(BOARD, 'Thought the directors can change the name.')],
    rule: 'Section 13(2): a change of name needs a special resolution and the approval of the Central Government in writing (no approval is needed merely to add or drop "Private" on conversion).',
  },
  {
    id: 'state',
    text: '{co} Limited wants to shift its registered office from Pune in Maharashtra to Indore in Madhya Pradesh.',
    answer: SPECIAL_CG,
    wrong: [step(SPECIAL, 'Left out the approval needed for a move to another State.', true), step(BOARD, 'Treated the move as a change of address only.'), step(ORDINARY, 'Took the move as an ordinary matter.')],
    rule: 'Section 13(4): shifting the registered office from one State to another alters the memorandum and needs a special resolution and the approval of the Central Government.',
  },
  {
    id: 'objects',
    text: '{co} Limited wants to alter its objects clause to take up a new line of business. It has never raised money from the public through a prospectus.',
    answer: SPECIAL,
    wrong: [step(ORDINARY, 'Treated the objects clause like the capital clause.', true), step(SPECIAL_CG, 'Added a government approval the Act does not need here.'), step(BOARD, 'Thought the directors can change the objects.')],
    rule: 'Section 13(1): a company may alter its objects clause by a special resolution.',
  },
  {
    id: 'capital',
    text: 'The articles of {co} Limited allow it to increase its authorised share capital. It wants to raise the authorised capital from ₹ 5 crore to ₹ 8 crore.',
    answer: ORDINARY,
    wrong: [step(SPECIAL, 'Applied the rule for altering the objects clause.', true), step(BOARD, 'Thought the directors can raise the authorised capital.'), step(SPECIAL_CG, 'Added a government approval the Act does not need.')],
    rule: 'Section 61: a company limited by shares may, if its articles allow, increase its authorised share capital by altering its memorandum in general meeting, by an ordinary resolution.',
  },
  {
    id: 'same-city',
    text: '{co} Limited wants to move its registered office from one building to another within the local limits of the same city.',
    answer: BOARD,
    wrong: [step(SPECIAL, 'Treated a move within the city like a move to another town.', true), step(ORDINARY, 'Thought the members must approve every move of the office.'), step(SPECIAL_CG, 'Treated it like a move to another State.')],
    rule: 'Section 12: a move within the local limits of the same city, town or village does not alter the memorandum and is decided by the Board; notice is given to the Registrar.',
  },
  {
    id: 'same-state',
    text: '{co} Limited wants to move its registered office from one town to another town in the same State, both within the jurisdiction of the same Registrar.',
    answer: SPECIAL,
    wrong: [step(BOARD, 'Treated the move like one within the same city.', true), step(SPECIAL_CG, 'Treated the move like one to another State.'), step(ORDINARY, 'Took the move as an ordinary matter.')],
    rule: 'Section 12(5): moving the registered office outside the local limits of its city, town or village needs a special resolution.',
  },
];

const ALTER_KEY: Record<string, string> = { name: SPECIAL_CG, state: SPECIAL_CG, objects: SPECIAL, capital: ORDINARY, 'same-city': BOARD, 'same-state': SPECIAL };

export const mcqAlterationTemplate: Template<McqQuestion> = bankMcq({
  id: 'L19.mcq-alteration',
  conceptId: 'c7',
  difficulty: 'medium',
  ask: 'What does the company need for this change?',
  scenarios: ALTER_SCENARIOS,
  key: ALTER_KEY,
  hints: ['Ask which clause the change touches: name, registered office, objects or capital.', 'For the registered office, ask how far it moves: within the city, to another town in the State, or to another State.'],
});

// ---------------------------------------------------------------- c7: doctrine of ultra vires

const VOID = 'Void; it cannot be ratified, even by all the members';
const RATIFY_OR = 'Binding if the members ratify it by an ordinary resolution in general meeting';
const ALTER_ARTICLES = 'Binding if the company alters its articles by special resolution to cover it';
const BENEFIT = 'Binding without any ratification, as the company has the benefit of it';

const UV_WHY: Record<string, string> = {
  memo: 'The act is beyond the objects in the memorandum, so the company had no capacity to do it at all; no one can ratify it.',
  directors: 'The act is within the company’s objects and articles and only beyond the directors’ own authority, so the members can ratify it in general meeting.',
  articles: 'The act is within the memorandum but forbidden by the articles; a resolution cannot override the articles, so they must first be altered by special resolution.',
  benefit: 'Receiving a benefit does not make an unauthorised act binding; it needs ratification, or cannot be ratified at all if beyond the memorandum.',
};

const uv = (label: string, kind: keyof typeof UV_WHY, mistake: string, key?: true) => err(label, mistake, UV_WHY[kind] ?? '', key);

const UV_SCENARIOS: McqScenario[] = [
  {
    id: 'memo-loan',
    text: 'The objects clause of {co} Limited covers only the manufacture and sale of textiles. Its directors lent ₹ 2 crore to {p} for a film production business. Later, all the members passed a resolution approving the loan.',
    answer: VOID,
    wrong: [uv(RATIFY_OR, 'memo', 'Thought the approval of all the members cures the act.', true), uv(ALTER_ARTICLES, 'memo', 'Thought altering the articles can enlarge the company’s capacity.'), uv(BENEFIT, 'benefit', 'Treated the benefit to the company as enough.')],
    rule: 'An act beyond the objects clause of the memorandum is ultra vires the company and void from the start; it cannot be ratified, even unanimously.',
  },
  {
    id: 'memo-trade',
    text: 'The objects clause of {co} Limited covers only the running of hotels. Its directors entered into a contract to trade in gold bullion with {p}, and all the members later approved the contract at a general meeting.',
    answer: VOID,
    wrong: [uv(RATIFY_OR, 'memo', 'Thought the approval of all the members cures the act.', true), uv(ALTER_ARTICLES, 'memo', 'Thought altering the articles can enlarge the company’s capacity.'), uv(BENEFIT, 'benefit', 'Treated the benefit to the company as enough.')],
    rule: 'An act beyond the objects clause of the memorandum is ultra vires the company and void from the start; it cannot be ratified, even unanimously.',
  },
  {
    id: 'directors-machine',
    text: 'The articles of {co} Limited require the approval of the members by ordinary resolution for any single purchase of machinery above ₹ 50 lakh. Without that approval, the directors contracted to buy machinery worth ₹ 80 lakh from {p}, for a business within the company’s objects.',
    answer: RATIFY_OR,
    wrong: [uv(VOID, 'directors', 'Treated an act beyond the directors’ authority as beyond the company’s capacity.', true), uv(ALTER_ARTICLES, 'directors', 'Thought the articles must be altered to approve the purchase.'), uv(BENEFIT, 'benefit', 'Treated the benefit to the company as enough.')],
    rule: 'An act beyond the powers of the directors but within the powers of the company can be ratified by the members in general meeting, here by the ordinary resolution the articles call for.',
  },
  {
    id: 'directors-lease',
    text: 'The articles of {co} Limited allow the directors to take property on lease for up to five years; a longer lease needs the approval of the members by ordinary resolution. Without that approval, the directors took a ten-year lease of a godown from {p} for the company’s business.',
    answer: RATIFY_OR,
    wrong: [uv(VOID, 'directors', 'Treated an act beyond the directors’ authority as beyond the company’s capacity.', true), uv(ALTER_ARTICLES, 'directors', 'Thought the articles must be altered to approve the lease.'), uv(BENEFIT, 'benefit', 'Treated the benefit to the company as enough.')],
    rule: 'An act beyond the powers of the directors but within the powers of the company can be ratified by the members in general meeting, here by the ordinary resolution the articles call for.',
  },
  {
    id: 'articles-branch',
    text: 'The objects clause of {co} Limited allows it to carry on business anywhere in the world, but its articles confine its business to India. The directors opened a branch in Dubai and signed a lease there with {p}.',
    answer: ALTER_ARTICLES,
    wrong: [uv(RATIFY_OR, 'articles', 'Thought an ordinary resolution can override the articles.', true), uv(VOID, 'articles', 'Treated an act beyond the articles as beyond the memorandum.'), uv(BENEFIT, 'benefit', 'Treated the benefit to the company as enough.')],
    rule: 'An act within the memorandum but beyond the articles can be ratified by altering the articles by special resolution to permit it.',
  },
  {
    id: 'articles-product',
    text: 'The objects clause of {co} Limited allows it to make both paints and varnishes, but its articles allow it to make paints only. The directors began making varnishes and signed a supply contract with {p}.',
    answer: ALTER_ARTICLES,
    wrong: [uv(RATIFY_OR, 'articles', 'Thought an ordinary resolution can override the articles.', true), uv(VOID, 'articles', 'Treated an act beyond the articles as beyond the memorandum.'), uv(BENEFIT, 'benefit', 'Treated the benefit to the company as enough.')],
    rule: 'An act within the memorandum but beyond the articles can be ratified by altering the articles by special resolution to permit it.',
  },
];

const UV_KEY: Record<string, string> = {
  'memo-loan': VOID,
  'memo-trade': VOID,
  'directors-machine': RATIFY_OR,
  'directors-lease': RATIFY_OR,
  'articles-branch': ALTER_ARTICLES,
  'articles-product': ALTER_ARTICLES,
};

export const mcqUltraViresTemplate: Template<McqQuestion> = bankMcq({
  id: 'L19.mcq-ultra-vires',
  conceptId: 'c7',
  difficulty: 'medium',
  ask: 'What is the position of the act under the doctrine of ultra vires?',
  scenarios: UV_SCENARIOS,
  key: UV_KEY,
  hints: ['Ask what the act goes beyond: the memorandum, the articles, or only the directors’ authority.', 'Only an act beyond the memorandum is beyond the company’s capacity.'],
});

const MOA_STATEMENTS: TfEntry[] = [
  { id: 'void-unanimous', text: 'A contract beyond the objects in the memorandum of {co} Limited is void, even if every member later approves it.', answer: true, reason: 'An act ultra vires the memorandum is beyond the company’s capacity and void from the start, so not even all the members can ratify it.', mistake: 'Thought unanimous approval cures an act beyond the memorandum.', why: 'The members cannot give the company a capacity the memorandum denies it.' },
  { id: 'objects-ordinary', text: '{co} Limited may alter its objects clause by an ordinary resolution.', answer: false, reason: 'Section 13(1) requires a special resolution to alter the objects clause.', mistake: 'Applied the capital clause rule to the objects clause.', why: 'Only the capital clause is altered by an ordinary resolution.' },
  { id: 'opc-nominee', text: 'The memorandum of a One Person Company must state the person who will become its member if the sole member dies or becomes incapable of contracting.', answer: true, reason: 'Section 4(1)(f) requires the memorandum of a One Person Company to name that person.', mistake: 'Forgot the nominee clause of a One Person Company.', why: 'The nominee clause is compulsory for a One Person Company.' },
  { id: 'state-special', text: 'Shifting the registered office of {co} Limited from one State to another needs only a special resolution of its members.', answer: false, reason: 'Section 13(4) needs the approval of the Central Government as well as a special resolution for a move to another State.', mistake: 'Left out the government approval.', why: 'A change of State needs both the special resolution and the approval.' },
  { id: 'limited-word', text: 'The name of a public company limited by shares must end with the word "Limited".', answer: true, reason: 'Section 4(1)(a) requires a public limited company’s name to end with "Limited" and a private limited company’s with "Private Limited", subject to the Section 8 exception.', mistake: 'Thought the last word of the name is optional.', why: 'The name clause fixes the last words by class.' },
  { id: 'no-state', text: 'The memorandum of {co} Limited need not state the State in which its registered office is situated.', answer: false, reason: 'Section 4(1)(b) requires the memorandum to state the State in which the registered office is to be situated.', mistake: 'Overlooked the registered office clause.', why: 'The State decides the jurisdiction of the company’s Registrar.' },
  { id: 'directors-liable', text: 'Directors who apply the company’s money to an act beyond the objects in its memorandum can be made personally liable to make good the loss.', answer: true, reason: 'Funds applied ultra vires the memorandum are a breach of the directors’ duty, so they can be made personally liable to restore them to the company.', mistake: 'Thought the company alone bears the loss.', why: 'Directors answer personally for misapplying the company’s funds.' },
  { id: 'capital-cg', text: 'A company can increase its authorised share capital only with the approval of the Central Government.', answer: false, reason: 'Section 61 lets a company, if its articles allow, increase its authorised capital by ordinary resolution in general meeting, without any government approval.', mistake: 'Applied the change of name rule to the capital clause.', why: 'No government approval is needed for altering the capital clause.' },
];

const MOA_VERDICTS: Record<string, boolean> = {
  'void-unanimous': true,
  'objects-ordinary': false,
  'opc-nominee': true,
  'state-special': false,
  'limited-word': true,
  'no-state': false,
  'directors-liable': true,
  'capital-cg': false,
};

export const tfMoaTemplate: Template<TfQuestion> = bankTf({
  id: 'L19.tf-moa',
  conceptId: 'c7',
  difficulty: 'medium',
  entries: MOA_STATEMENTS,
  key: MOA_VERDICTS,
  hints: ['Recall what each clause states and what each alteration needs.', 'An act beyond the memorandum is void and cannot be ratified.'],
});

// ---------------------------------------------------------------- c7: long answer on ultra vires

const BUSINESSES = ['manufacturing cotton yarn', 'running cold storages', 'making auto parts', 'trading in tea'] as const;
const OUTSIDE = ['building a shopping mall', 'producing films', 'running a hospital', 'operating a bus service'] as const;

export const longUltraViresTemplate: Template<LongQuestion> = {
  ...meta('L19.long-ultra-vires', 'c7', 'long', 'complex', 7, 2),
  generate(rng): Body<LongQuestion> | null {
    const [co] = pickTwo(rng, COMPANIES);
    const [p] = pickTwo(rng, PEOPLE);
    const business = rng.pick(BUSINESSES);
    const outside = rng.pick(OUTSIDE);
    // Always above the ₹ 50 lakh limit of the articles, so the directors' variation really exceeds their authority.
    const amount = rng.pick([60, 75, 90, 120]);
    const variation = rng.pick(['articles', 'directors'] as const);
    const ask =
      variation === 'articles'
        ? `the objects clause had allowed ${outside}, but the articles of ${co} Limited had forbidden it`
        : `the objects clause and articles had allowed ${outside}, but the articles required the members’ approval by ordinary resolution for any contract above ₹ 50 lakh, and the directors had not obtained it`;
    const steps = [
      'Under the doctrine of ultra vires, the objects clause of the memorandum fixes the limits of a company’s capacity: an act beyond it is void from the start and cannot be ratified, even by all the members.',
      `The objects of ${co} Limited cover only ${business}; a contract for ${outside} is beyond them, so the later approval of all the members cannot cure it.`,
      `The contract is void, and ${p} cannot enforce it against ${co} Limited.`,
      variation === 'articles'
        ? 'An act within the memorandum but beyond the articles is within the company’s capacity and can be ratified by altering the articles by special resolution.'
        : 'An act within the company’s powers but beyond the directors’ authority can be ratified by the members in general meeting.',
      variation === 'articles'
        ? `The members’ approval does not alter the articles, so as the facts stand ${p} cannot enforce the contract; it would bind ${co} Limited only if the company altered its articles by special resolution to permit it.`
        : `The resolution of all the members approving the contract ratifies it, so the contract binds ${co} Limited and ${p} can enforce it.`,
    ];
    return {
      prompt: {
        text: `The objects clause of ${co} Limited covers only ${business}. Its directors signed a contract with ${p} worth ₹ ${amount} lakh for ${outside}. Later, all the members of ${co} Limited passed a resolution approving the contract. ${p} now sues ${co} Limited to enforce it.\n\n(a) Can ${p} enforce the contract against ${co} Limited?\n(b) What would be your answer if ${ask}, other facts being the same?`,
      },
      conventions: [ACT],
      hints: ['Decide what the contract goes beyond: the memorandum, the articles or the directors’ authority.', 'Then ask whether that kind of act can be ratified, and how.'],
      ...longParts(steps),
      explanation: `On the facts given: ${steps[2]} On the changed facts: ${steps[4]}`,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const articles = /but the articles of .+ had forbidden it/.test(t);
    const directors = /the directors had not obtained it/.test(t);
    if (articles === directors) return false;
    const s3 = q.steps[2]?.text ?? '';
    const s5 = q.steps[4]?.text ?? '';
    return (
      q.steps.length === 5 &&
      q.steps.every((s, i) => s.marks === LONG_MARKS[i]) &&
      /^Conclusion: The contract is void/.test(s3) &&
      (articles ? /cannot enforce the contract; it would bind .+ only if the company altered its articles by special resolution/.test(s5) : /approving the contract ratifies it/.test(s5)) &&
      sumOf(q.steps.map((s) => s.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c8: indoor management

const IM_SCENARIOS: McqScenario[] = [
  {
    id: 'borrow',
    text: 'The articles of {co} Limited let the directors borrow beyond ₹ 1 crore only with the members’ approval by ordinary resolution. The directors borrowed ₹ 3 crore from {q} without that resolution. {q} did not know that the resolution had not been passed.',
    answer: 'Yes, because {q} may assume that the resolution the articles require was duly passed',
    wrong: [
      err('No, because {q} had constructive notice of the articles', 'Stretched constructive notice to internal proceedings.', 'Constructive notice covers what the articles say, not whether an internal resolution was in fact passed.', true),
      err('No, because {q} should have inspected the minutes of the members’ meetings', 'Expected an outsider to check internal records.', 'An outsider dealing in good faith need not inquire into the company’s internal proceedings.'),
      err('No, because borrowing is beyond the powers of a company', 'Treated an internal approval as a question of capacity.', 'Borrowing for its business is within the company’s powers; only an internal approval was missing.'),
    ],
    rule: 'Under the doctrine of indoor management, a person dealing with a company in good faith may assume that its internal procedures have been complied with; the company is bound.',
  },
  {
    id: 'defective-appointment',
    text: '{q} supplied goods to {co} Limited under a contract signed for the company by {p}, acting as a director. It later turned out that the meeting that appointed {p} had lacked a quorum. {q} knew nothing of this.',
    answer: 'Yes, because {q} may assume that {p} was properly appointed',
    wrong: [
      err('No, because the appointment of {p} was invalid', 'Let an internal defect defeat an outsider.', 'An outsider may assume a director was properly appointed, and Section 176 keeps a director’s acts valid despite a defect in appointment found later.', true),
      err('No, because {q} had constructive notice of the articles', 'Stretched constructive notice to internal proceedings.', 'Constructive notice covers what the articles say, not how a particular meeting was held.'),
      err('No, because {q} did not check the quorum of the meeting', 'Expected an outsider to check internal records.', 'An outsider dealing in good faith need not inquire into the company’s internal proceedings.'),
    ],
    rule: 'Under the doctrine of indoor management an outsider may assume that a person acting as a director was properly appointed; the company is bound.',
  },
  {
    id: 'knowledge',
    text: '{q} is a director of {co} Limited. At a board meeting that {q} attended, the company borrowed ₹ 2 crore from {q}, though everyone present knew that the members’ resolution the articles require for such borrowing had not been passed.',
    answer: 'No, because {q} knew that the required resolution had not been passed',
    wrong: [
      err('Yes, because a lender may always assume that internal procedures were followed', 'Applied indoor management to an insider who knew.', 'The doctrine protects only persons without knowledge of the irregularity; {q} knew of it.', true),
      err('Yes, because the borrowing was within the objects of the company', 'Treated capacity as the only question.', 'Being within the objects does not help a lender who knew the required approval was missing.'),
      err('Yes, because only the members can object to a missing resolution', 'Thought the lender’s knowledge is irrelevant.', 'A person who knows of the irregularity cannot rely on the doctrine, whoever raises it.'),
    ],
    rule: 'The doctrine of indoor management does not protect a person who has actual knowledge of the irregularity, such as a director present when it occurred.',
  },
  {
    id: 'forgery',
    text: '{p}, the company secretary of {co} Limited, issued a share certificate to {q} bearing the forged signatures of two directors. {q} acted in good faith.',
    answer: 'No, because a forged document is a nullity, and the doctrine does not cover forgery',
    wrong: [
      err('Yes, because {q} acted in good faith and may assume the signatures were genuine', 'Applied indoor management to a forgery.', 'Good faith does not help; forgery makes the document void, and the doctrine never validates it.', true),
      err('Yes, because the company secretary is an officer of the company', 'Thought an officer’s position gives a forged document effect.', 'No officer’s position makes a forged document valid.'),
      err('Yes, because the certificate was issued from the company’s own office', 'Treated the place of issue as decisive.', 'Where a document came from does not cure a forgery.'),
    ],
    rule: 'The doctrine of indoor management does not apply to forgery: a forged document is a nullity and does not bind the company.',
  },
  {
    id: 'inquiry',
    text: 'The managing director of {co} Limited offered to sell the company’s office furniture to {q} at one-third of its value, asking for the money to be paid into the managing director’s personal bank account. {q} paid without asking any question.',
    answer: 'No, because the unusual terms called for inquiry, which {q} did not make',
    wrong: [
      err('Yes, because a managing director may be assumed to have authority to sell furniture', 'Ignored the suspicious circumstances.', 'The terms were irregular enough to put {q} on inquiry, so the assumption is not available.', true),
      err('Yes, because {q} paid the full price asked', 'Treated payment as enough.', 'Paying the price asked does not help when the circumstances called for inquiry.'),
      err('Yes, because constructive notice does not extend to bank accounts', 'Confused the two doctrines.', 'The question is whether {q} was put on inquiry, not what the public documents show.'),
    ],
    rule: 'The doctrine of indoor management does not protect a person who, in suspicious circumstances, fails to make the inquiry they call for.',
  },
  {
    id: 'constructive',
    text: 'The articles of {co} Limited, filed with the Registrar, say that any contract above ₹ 10 lakh must be signed by two directors. {q} accepted a contract for ₹ 25 lakh signed by one director only, without reading the articles.',
    answer: 'No, because {q} is deemed to know the articles, which show that one signature is not enough',
    wrong: [
      err('Yes, because {q} may assume that internal requirements were met', 'Used indoor management against a public document.', 'The defect shows on the face of the contract read with the public articles; indoor management covers only matters an outsider cannot see.', true),
      err('Yes, because {q} did not actually read the articles', 'Thought constructive notice needs actual reading.', 'Every person dealing with the company is deemed to know its articles, read or not.'),
      err('Yes, because one director can sign any contract for a company', 'Ignored what the articles say.', 'The articles require two signatures for a contract of this size.'),
    ],
    rule: 'Under the doctrine of constructive notice, every person dealing with a company is deemed to know its memorandum and articles, so cannot rely on an act that the articles plainly do not permit.',
  },
];

const IM_KEY: Record<string, string> = {
  borrow: 'Yes, because {q} may assume that the resolution the articles require was duly passed',
  'defective-appointment': 'Yes, because {q} may assume that {p} was properly appointed',
  knowledge: 'No, because {q} knew that the required resolution had not been passed',
  forgery: 'No, because a forged document is a nullity, and the doctrine does not cover forgery',
  inquiry: 'No, because the unusual terms called for inquiry, which {q} did not make',
  constructive: 'No, because {q} is deemed to know the articles, which show that one signature is not enough',
};

export const mcqIndoorManagementTemplate: Template<McqQuestion> = bankMcq({
  id: 'L19.mcq-indoor-management',
  version: 2,
  conceptId: 'c8',
  difficulty: 'medium',
  ask: 'Can the person dealing with the company hold it bound?',
  scenarios: IM_SCENARIOS,
  key: IM_KEY,
  conventions: ['Any approval mentioned is required by the articles only, not by any provision of the Act.'],
  hints: ['Is the defect internal and unseen, or visible from the public documents?', 'Then test the exceptions: knowledge, forgery, and circumstances calling for inquiry.'],
});

const AOA_STATEMENTS: TfEntry[] = [
  { id: 'constructive', text: 'Every person dealing with {co} Limited is deemed to know the contents of its memorandum and articles.', answer: true, reason: 'Under the doctrine of constructive notice, the memorandum and articles are public documents filed with the Registrar, so everyone dealing with the company is deemed to know them.', mistake: 'Thought only persons who read the documents are bound by them.', why: 'Notice of public documents is presumed, read or not.' },
  { id: 'knew', text: 'The doctrine of indoor management protects {q} even though {q} knew that the internal procedure required by the articles had not been followed.', answer: false, reason: 'The doctrine protects only persons dealing in good faith without knowledge of the irregularity.', mistake: 'Applied the doctrine to a person who knew.', why: 'Knowledge of the irregularity is an exception to indoor management.' },
  { id: 'forgery', text: 'The doctrine of indoor management does not protect a person who relies on a forged document.', answer: true, reason: 'A forged document is a nullity, so the doctrine of indoor management cannot validate it.', mistake: 'Thought good faith cures a forgery.', why: 'Forgery is an exception to indoor management.' },
  { id: 'internal', text: 'Under the doctrine of constructive notice, an outsider is deemed to know whether the internal proceedings of a company, such as a members’ meeting, were properly held.', answer: false, reason: 'Constructive notice extends only to the contents of the public documents; whether internal proceedings were regular is covered by indoor management, which favours the outsider.', mistake: 'Stretched constructive notice to internal proceedings.', why: 'Outsiders cannot see internal proceedings and are not deemed to know them.' },
  { id: 'alter', text: '{co} Limited may alter its articles by a special resolution, subject to the Act and to the conditions in its memorandum.', answer: true, reason: 'Section 14 lets a company alter its articles by special resolution, subject to the Act and its memorandum.', mistake: 'Thought the articles can be altered only with government approval.', why: 'A special resolution is the general requirement.' },
  { id: 'conflict', text: 'Where the articles of a company conflict with its memorandum, the articles prevail.', answer: false, reason: 'The memorandum is the charter that defines the company’s powers; the articles are subordinate to it, and anything in them that conflicts with it is void.', mistake: 'Reversed the order of the two documents.', why: 'The memorandum prevails over the articles.' },
  { id: 'internal-rules', text: 'The articles of a company contain the regulations for its internal management.', answer: true, reason: 'Section 2(5) and Section 5 make the articles the regulations for the management of the company.', mistake: 'Confused the articles with the memorandum.', why: 'The memorandum defines the company’s powers; the articles govern how it is run.' },
  { id: 'model', text: 'A company must adopt the model articles in the Schedule word for word.', answer: false, reason: 'Section 5 lets a company adopt all or any of the regulations in the model articles, so it may frame its own.', mistake: 'Thought the model articles are compulsory in full.', why: 'Companies may adopt the model articles in whole or in part.' },
  { id: 'entrench', text: 'The articles may contain provisions for entrenchment, under which named provisions can be altered only if conditions more restrictive than a special resolution are met.', answer: true, reason: 'Section 5(3) allows entrenchment provisions in the articles, making specified provisions harder to alter than by special resolution.', mistake: 'Thought every provision of the articles can be altered by special resolution alone.', why: 'Entrenched provisions need more than a special resolution.' },
];

const AOA_VERDICTS: Record<string, boolean> = {
  constructive: true,
  knew: false,
  forgery: true,
  internal: false,
  alter: true,
  conflict: false,
  'internal-rules': true,
  model: false,
  entrench: true,
};

export const tfAoaTemplate: Template<TfQuestion> = bankTf({
  id: 'L19.tf-aoa',
  conceptId: 'c8',
  difficulty: 'medium',
  entries: AOA_STATEMENTS,
  key: AOA_VERDICTS,
  hints: ['Constructive notice: outsiders are deemed to know the public documents.', 'Indoor management: outsiders may assume internal procedures were followed, unless an exception applies.'],
});

// ---------------------------------------------------------------- c8: long answer on indoor management

export const longIndoorManagementTemplate: Template<LongQuestion> = {
  ...meta('L19.long-indoor-management', 'c8', 'long', 'complex', 7, 2),
  generate(rng): Body<LongQuestion> | null {
    const [co] = pickTwo(rng, COMPANIES);
    const [lender, other] = pickTwo(rng, PEOPLE);
    const limit = rng.pick([1, 2, 3]);
    const borrowed = limit + rng.pick([1, 2, 3, 5]);
    const variation = rng.pick(['knowledge', 'inquiry', 'forgery'] as const);
    const ask = {
      knowledge: `${lender} were a director of ${co} Limited who had attended the board meeting at which the borrowing was decided without the members’ resolution`,
      inquiry: `the managing director had asked ${lender} to pay the money into the personal bank account of ${other}, a director`,
      forgery: `the board resolution shown to ${lender} had carried the forged signatures of the directors`,
    }[variation];
    const vRule = {
      knowledge: 'The doctrine does not protect an insider: a director who took part in the very decision is taken to know of the irregularity and cannot assume that the procedure was followed.',
      inquiry: 'The doctrine does not protect a person who fails to inquire when the circumstances are suspicious, such as payment into a director’s personal account.',
      forgery: 'The doctrine does not apply where the outsider relies on a forged document, which is a nullity.',
    }[variation];
    const steps = [
      'Under the doctrine of indoor management, a person dealing with a company in good faith may assume that the internal procedures required by its memorandum and articles have been complied with; constructive notice extends only to the contents of those documents.',
      `The articles of ${co} Limited permit borrowing above ₹ ${limit} crore once the members pass an ordinary resolution; whether it was passed is an internal matter, and ${lender} lent ₹ ${borrowed} crore in good faith without knowledge that it was not.`,
      `${co} Limited is bound, and ${lender} can recover the loan.`,
      vRule,
      `${lender} could not rely on the doctrine, and ${co} Limited would not be bound.`,
    ];
    return {
      prompt: {
        text: `The articles of ${co} Limited allow its directors to borrow up to ₹ ${limit} crore, and beyond that only with the sanction of an ordinary resolution of the members in general meeting. The directors borrowed ₹ ${borrowed} crore from ${lender} without any such resolution. ${lender} did not know that the resolution had not been passed. ${co} Limited now refuses to repay, pleading that the borrowing was beyond the directors’ powers.\n\n(a) Can ${lender} recover the loan from ${co} Limited?\n(b) What would be your answer if ${ask}, other facts being the same?`,
      },
      conventions: [ACT, 'No provision of the Act requires the members’ approval for this borrowing; only the articles do.'],
      hints: ['Was the missing step something an outsider could see from the public documents, or an internal matter?', 'For part (b), test the exceptions to indoor management.'],
      ...longParts(steps),
      explanation: `On the facts given: ${steps[2]} On the changed facts: ${steps[4]}`,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const m = /allow its directors to borrow up to ₹ (\d+) crore.*borrowed ₹ (\d+) crore from (.+?) without any such resolution/.exec(t);
    if (m === null || !(Number(m[2]) > Number(m[1]))) return false;
    const lender = m[3] ?? '';
    const exception = /who had attended the board meeting|personal bank account|forged signatures/.test(t);
    return (
      exception &&
      q.steps.length === 5 &&
      q.steps.every((s, i) => s.marks === LONG_MARKS[i]) &&
      (q.steps[2]?.text ?? '').endsWith(`${lender} can recover the loan.`) &&
      (q.steps[4]?.text ?? '').startsWith(`Variation conclusion: ${lender} could not rely on the doctrine`) &&
      sumOf(q.steps.map((s) => s.marks)) === q.marks
    );
  },
};

export const charterTemplates: Template[] = [
  mcqMoaClauseTemplate,
  mcqAlterationTemplate,
  mcqUltraViresTemplate,
  tfMoaTemplate,
  longUltraViresTemplate,
  mcqIndoorManagementTemplate,
  tfAoaTemplate,
  longIndoorManagementTemplate,
];
