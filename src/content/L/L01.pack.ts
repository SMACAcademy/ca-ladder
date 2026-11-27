/**
 * L01 Indian regulatory framework: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Law and its sources; how a central law is made; how law is enforced; the
 * structure of the judiciary; and the roles of the Ministry of Finance, the Ministry of Corporate
 * Affairs, SEBI, the RBI, the IBBI and the Ministry of Law and Justice.
 *
 * Recognition level only, as the house rules ask. No membership, judge strength or other changeable
 * count is printed; the dates used are fixed dates of history (when a body was set up).
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, CommonError, Concept, LessonBlock, LongQuestion, McqQuestion, OptionId, Question, TfQuestion } from '../types';

const T = 'L01';
const FRAME = 'Answer on the Indian regulatory framework as it stands now.';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Law and its sources', oneLiner: 'Law is the body of rules the State enforces; it comes from the Constitution, Acts of legislatures, rules and regulations made under Acts, judicial precedent and custom.', links: ['c2', 'c4'] },
  { id: 'c2', title: 'How a central law is made', oneLiner: 'A Bill passes three readings in one House, is passed by the other, receives the President’s assent and is published as an Act; Money Bills and ordinances follow their own rules.', links: ['c1', 'c5'] },
  { id: 'c3', title: 'Enforcement of law', oneLiner: 'Law is enforced by the executive and the police, by regulators under their own Acts, and by courts and tribunals, with an appeal open against every order.', links: ['c4', 'c7'] },
  { id: 'c4', title: 'Structure of the judiciary', oneLiner: 'One integrated judiciary: the Supreme Court, a High Court for each State and the subordinate civil and criminal courts of each district, with statutory tribunals alongside.', links: ['c3', 'c1'] },
  { id: 'c5', title: 'Ministry of Finance and Ministry of Law and Justice', oneLiner: 'The Ministry of Finance runs the Budget, taxes, spending, disinvestment and financial-sector policy; the Ministry of Law and Justice drafts laws, advises the Government and looks after justice.', links: ['c2', 'c8'] },
  { id: 'c6', title: 'Ministry of Corporate Affairs and IBBI', oneLiner: 'The Ministry of Corporate Affairs administers company, LLP and insolvency law; the IBBI regulates insolvency professionals, their agencies, information utilities and registered valuers.', links: ['c7', 'c8'] },
  { id: 'c7', title: 'SEBI and RBI', oneLiner: 'SEBI regulates the securities market and protects investors; the RBI is the central bank, the issuer of bank notes and the regulator of banks, NBFCs and foreign exchange.', links: ['c6', 'c8'] },
  { id: 'c8', title: 'Which body does what', oneLiner: 'Find the body by the activity, not by who carries it on: listing, being a bank or proposing a law does not move every matter to one regulator.', links: ['c5', 'c6', 'c7'] },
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
    conventions: [FRAME, ...(extra.conventions ?? [])],
    hints: extra.hints,
    working: [{ title: 'Apply the rule', text: extra.working }],
    explanation: extra.explanation,
    options,
    answer: idOf(0),
    errors,
  };
}

function tf(n: number, conceptId: string, difficulty: TfQuestion['difficulty'], statement: string, answer: boolean, reason: string, mistake: string, why: string, hints: string[], idPrefix = 'hw'): TfQuestion {
  return {
    id: `${idPrefix}:${T}:${String(n).padStart(2, '0')}`,
    templateId: idPrefix === 'hw' ? 'handwritten' : 'lesson',
    topicId: T,
    conceptId,
    kind: 'tf',
    difficulty,
    marks: 2,
    prompt: { text: `${TF_ASK}\n\n${statement}` },
    conventions: [FRAME],
    hints,
    working: [{ title: 'The rule', text: reason }],
    explanation: `${answer ? 'True' : 'False'}. ${reason}`,
    answer,
    reason,
    errors: [{ value: !answer, mistake, why, key: true }],
  };
}

/** A hand-written short note: four one-mark points, each led by its head. */
function note(n: number, conceptId: string, text: string, points: [string, string][], hints: string[], explanation: string): LongQuestion {
  return {
    id: `hw:${T}:${String(n).padStart(2, '0')}`,
    templateId: 'handwritten',
    topicId: T,
    conceptId,
    kind: 'long',
    difficulty: 'complex',
    marks: 4,
    prompt: { text },
    conventions: [FRAME, 'One mark for each of the four points.'],
    hints,
    working: points.map(([title, t]) => ({ title, text: t })),
    explanation,
    steps: points.map(([h, t]) => ({ text: `${h}: ${t}`, marks: 1 })),
  };
}

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  tf(
    1,
    'c2',
    'easy',
    'A Bill passed by both Houses of Parliament becomes an Act as soon as the second House passes it.',
    false,
    'A Bill passed by both Houses becomes an Act only when the President gives assent.',
    'Thought passing by the Houses is the last step.',
    'The President’s assent is the step that turns the Bill into an Act.',
    ['What happens after both Houses have passed the Bill?'],
    'lesson',
  ),
  mcq(
    2,
    'c8',
    'easy',
    'Sahyadri Snacks Private Limited wants to borrow ₹ 40 lakh from Konkan Bank Limited. Which body licenses and supervises Konkan Bank Limited as a bank?',
    [
      ['Reserve Bank of India (RBI)'],
      ['Ministry of Finance', 'Thought the finance ministry licenses banks.', 'The Ministry of Finance frames the Government’s policy for the financial sector; the RBI licenses and supervises banks.', true],
      ['Securities and Exchange Board of India (SEBI)', 'Chose the market regulator.', 'SEBI regulates the securities market, not banking.'],
      ['Ministry of Corporate Affairs', 'Thought registration as a company makes the ministry the bank’s regulator.', 'The ministry administers company law; banking is regulated by the RBI.'],
    ],
    ['b', 'a', 'd', 'c'],
    { hints: ['Who regulates banks as banks?'], working: 'Licensing and supervising banks is the RBI’s work under the Banking Regulation Act, 1949.', explanation: 'The Reserve Bank of India licenses and supervises banks.' },
    'lesson',
  ),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: 'Sneha Kulkarni wants to turn a home snacks business into **Sahyadri Snacks Private Limited**. Before the first packet is sold, the business meets the regulatory framework of India.\n\nThe **Registrar of Companies**, an office of the **Ministry of Corporate Affairs**, incorporates the company.\nIts working capital loan comes from a bank that the **Reserve Bank of India** licenses and supervises.\nIts taxes are collected under laws run by the **Ministry of Finance**.\nIf it later lists its shares, **SEBI** regulates the issue and the trading.\nIf it ever fails, an insolvency professional registered with the **IBBI** runs the process before the National Company Law Tribunal.\nAnd every one of those laws was drafted by the **Ministry of Law and Justice**, passed by Parliament, and is enforced, in the end, by the **courts**.\n\nThis topic asks one question again and again: **which body does what?**',
  },
  { type: 'why', md: 'Each body gets a narrow field so that it can know it deeply: a central bank thinks about money and banks, a market regulator about investors. That is why the exam tests the boundaries, such as a listed lending company, which answers to SEBI for its shares but to the RBI for its lending.' },
  {
    type: 'table',
    table: {
      caption: 'The six bodies at a glance',
      head: ['Body', 'Works under', 'Main field', 'For example'],
      rows: [
        ['Ministry of Finance', 'The Union Government, through its departments', 'Budget, taxes, spending, disinvestment, financial-sector policy', 'Prepares the Union Budget; the Central Board of Direct Taxes works under it'],
        ['Ministry of Corporate Affairs', 'The Union Government', 'Companies Act, 2013; LLP Act, 2008; Insolvency and Bankruptcy Code, 2016', 'Incorporates companies through the Registrars of Companies'],
        ['SEBI', 'Securities and Exchange Board of India Act, 1992', 'Securities market and investor protection', 'Registers stock brokers; prohibits insider trading'],
        ['RBI', 'Reserve Bank of India Act, 1934', 'Currency, monetary policy, banks, NBFCs, foreign exchange', 'Issues bank notes; licenses banks'],
        ['IBBI', 'Insolvency and Bankruptcy Code, 2016', 'Insolvency professionals, their agencies, information utilities, registered valuers', 'Registers insolvency professionals'],
        ['Ministry of Law and Justice', 'The Union Government, through its departments', 'Drafting laws, legal advice, the Government’s cases, administration of justice', 'Drafts Bills through its Legislative Department'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'How an ordinary Bill becomes an Act',
    steps: [
      { title: 'Introduction (first reading)', md: 'A minister or member introduces the Bill in either House. A **Money Bill** can begin only in the **Lok Sabha**, on the President’s recommendation.' },
      { title: 'Second reading', md: 'The House discusses the Bill and considers it clause by clause, often after a committee has examined it.' },
      { title: 'Third reading and the other House', md: 'The House passes the Bill and sends it to the other House, which goes through the same stages. A deadlock on an ordinary Bill can be settled at a **joint sitting**; on a Money Bill the Rajya Sabha can only make recommendations.' },
      { title: 'Assent and publication', md: 'The President assents, withholds assent, or returns an ordinary Bill **once** for reconsideration. On assent the Bill becomes an **Act** and is published in the Official Gazette. When Parliament is not in session, the President may make an **ordinance**, which must be laid before Parliament and lapses six weeks after it reassembles unless an Act replaces it.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: '**Sources of law.** The **Constitution** is the supreme law. Under it, Parliament and the State Legislatures make **Acts**. Acts let the Government and regulators make **rules and regulations** (delegated legislation), which bind only within the Act. The law declared by the **Supreme Court** binds every court (**precedent**), and a long, reasonable **custom** may be enforced where no law speaks.\n\n**Enforcement.** The police and prosecutors enforce criminal law; a person wronged brings **civil** proceedings for a remedy; **regulators** investigate, give directions and impose penalties under their own Acts; and **courts and tribunals** decide disputes, with an appeal open against every order.\n\n**The judiciary** is one integrated system: the **Supreme Court**, a **High Court** for each State, and in each district the civil courts (District Judge, Civil Judges) and criminal courts (Court of Session, Judicial Magistrates), all under the control of the High Court. **Tribunals** such as the NCLT and the SAT decide specialised disputes.',
  },
  {
    type: 'example',
    title: 'Following an order up the ladder',
    md: 'SEBI imposes a penalty on Arjun Nair, a stock broker. Arjun appeals to the **Securities Appellate Tribunal**, and on a question of law can go on to the **Supreme Court**. A company unhappy with an order of the **National Company Law Tribunal** goes first to the **National Company Law Appellate Tribunal**. A person convicted by a **Judicial Magistrate** appeals to the **Court of Session**.',
    table: {
      head: ['Order made by', 'First appeal to', 'Then, on a question of law'],
      rows: [
        ['SEBI', 'Securities Appellate Tribunal', 'Supreme Court'],
        ['National Company Law Tribunal', 'National Company Law Appellate Tribunal', 'Supreme Court'],
        ['Competition Commission of India', 'National Company Law Appellate Tribunal', 'Supreme Court'],
        ['Court of Session (after a trial)', 'High Court', 'Supreme Court'],
      ],
    },
  },
  { type: 'why', md: 'A regulator that could never be questioned would be judge in its own cause. So every Act that gives a regulator power to penalise also names a forum for appeal, and the courts can review whether the regulator stayed within its powers.' },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (id: string, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({ id, conceptId, front, back, example, usualMistake });

const cards: Card[] = [
  card('L01.k01', 'c1', 'Sources of Indian law', 'The Constitution (supreme), Acts of Parliament and the State Legislatures, delegated legislation made under Acts, judicial precedent and custom.', 'An Act that takes away a fundamental right is void to that extent, because the Constitution ranks above it.', 'Ranking an Act of Parliament above the Constitution.'),
  card('L01.k02', 'c1', 'Delegated legislation', 'Rules, regulations and notifications made by the Government or a regulator under powers given by an Act; valid only within the parent Act.', 'Regulations framed by SEBI under the SEBI Act, 1992 bind listed companies.', 'Thinking a rule can override the Act it is made under.'),
  card('L01.k03', 'c1', 'Precedent and custom', 'The law declared by the Supreme Court binds all courts in India; a long, certain and reasonable custom may be enforced where it conflicts with no law.', 'A High Court follows a principle the Supreme Court laid down earlier.', 'Thinking a High Court decision binds the Supreme Court.'),
  card('L01.k04', 'c2', 'Stages of an ordinary Bill', 'Introduction (first reading), discussion and clause-by-clause consideration (second reading), passing (third reading), the same in the other House, the President’s assent, publication as an Act.', 'A Bill amending the LLP Act, 2008 may begin in the Rajya Sabha.', 'Putting the President’s assent before the second House passes the Bill.'),
  card('L01.k05', 'c2', 'Money Bill', 'Introduced only in the Lok Sabha on the President’s recommendation; the Rajya Sabha can only recommend changes, which the Lok Sabha may reject; no joint sitting; the Speaker decides whether a Bill is a Money Bill.', 'A Bill imposing a new tax is a Money Bill and cannot begin in the Rajya Sabha.', 'Applying the joint sitting to a Money Bill.'),
  card('L01.k06', 'c2', 'Ordinance and the President’s assent', 'When Parliament is not in session the President may make an ordinance, which must be laid before Parliament and lapses six weeks after it reassembles unless an Act replaces it; an ordinary Bill may be returned for reconsideration only once.', 'An urgent law needed between sessions is made by ordinance, not by a Cabinet decision.', 'Thinking an ordinance lasts for ever, or that the President can return a Bill again and again.'),
  card('L01.k07', 'c3', 'Modes of enforcement', 'Civil proceedings for a private remedy; criminal prosecution by the State for an offence; regulatory action by a regulator under its own Act; appeal to a higher forum.', 'A suit for damages for breach of contract is civil; a charge sheet for cheating starts a prosecution.', 'Taking every penalty for a criminal punishment.'),
  card('L01.k08', 'c3', 'Regulators enforce, and can be appealed', 'Regulators investigate, give directions and impose penalties under their Acts; each Act names an appellate forum, and courts review whether the regulator stayed within its powers.', 'A penalty order of SEBI is appealed to the Securities Appellate Tribunal.', 'Thinking a regulator’s order is final.'),
  card('L01.k09', 'c4', 'Hierarchy of courts', 'Supreme Court at the top; a High Court for each State (some serve more than one); then the subordinate courts of each district, under the High Court’s control.', 'An appeal from a Court of Session lies to the High Court, and from the High Court to the Supreme Court.', 'Treating the Court of Session as the highest criminal court of a State.'),
  card('L01.k10', 'c4', 'Courts of a district', 'Civil side: District Judge, then Civil Judge (Senior Division), then Civil Judge (Junior Division). Criminal side: Court of Session, then Chief Judicial Magistrate, then Judicial Magistrates of the first and second class.', 'A conviction by a Judicial Magistrate of the first class is appealed to the Court of Session.', 'Skipping the Court of Session and going straight to the High Court.'),
  card('L01.k11', 'c4', 'Tribunals and their appeals', 'Statutory bodies for specialised disputes: the NCLT (company and corporate insolvency matters) with appeals to the NCLAT; SEBI orders to the SAT; appeals from the NCLAT and the SAT to the Supreme Court.', 'An order of the Competition Commission of India is appealed to the NCLAT.', 'Sending an NCLT order straight to the Supreme Court.'),
  card('L01.k12', 'c5', 'Ministry of Finance', 'The Union’s finances through its departments: Economic Affairs (Budget), Expenditure, Revenue (taxes, with the CBDT and the CBIC), Financial Services (banks, insurance, pensions), Investment and Public Asset Management (disinvestment), Public Enterprises.', 'The sale of part of the Government’s stake in a public sector company is planned by the Department of Investment and Public Asset Management.', 'Thinking the Ministry of Finance issues bank notes or sets the repo rate.'),
  card('L01.k13', 'c5', 'Ministry of Law and Justice', 'Legislative Department: drafts central Bills and ordinances. Department of Legal Affairs: advises the ministries and conducts the Government’s cases with law officers such as the Attorney General. Department of Justice: appointment of judges, legal aid, court infrastructure.', 'A Bill to amend the Companies Act, 2013 is proposed by the Ministry of Corporate Affairs but drafted by the Legislative Department.', 'Thinking the law ministry decides cases; courts do.'),
  card('L01.k14', 'c6', 'Ministry of Corporate Affairs', 'Administers the Companies Act, 2013, the LLP Act, 2008, the Insolvency and Bankruptcy Code, 2016 and allied Acts; works through Regional Directors, Registrars of Companies and the Serious Fraud Investigation Office; administers the Acts of the accounting and secretarial professions.', 'An unlisted company that fails to file its annual return is dealt with by the Registrar of Companies.', 'Thinking SEBI incorporates companies.'),
  card('L01.k15', 'c6', 'Insolvency and Bankruptcy Board of India', 'Set up on 1 October 2016 under the Insolvency and Bankruptcy Code, 2016; registers and regulates insolvency professionals, insolvency professional agencies and information utilities; frames process regulations; the authority for registered valuers.', 'A chartered accountant must register with the IBBI to act as a resolution professional.', 'Thinking the IBBI decides insolvency cases; the NCLT does.'),
  card('L01.k16', 'c7', 'Securities and Exchange Board of India', 'Set up in 1988 and made statutory by the SEBI Act, 1992; protects investors in securities, develops and regulates the securities market, registers intermediaries, prohibits insider trading and fraud, imposes penalties.', 'A mutual fund scheme needs SEBI’s registration even when a bank sponsors it.', 'Thinking SEBI regulates banks.'),
  card('L01.k17', 'c7', 'Reserve Bank of India', 'India’s central bank, set up on 1 April 1935 under the RBI Act, 1934 and wholly owned by the Government since 1949; issues bank notes, conducts monetary policy, regulates banks, NBFCs and payment systems, manages foreign exchange under FEMA, 1999, and is banker to the Government.', 'A finance company lending to traders needs registration with the RBI as an NBFC.', 'Mixing up the RBI’s monetary policy with the Government’s fiscal policy.'),
  card('L01.k18', 'c8', 'Find the body by the activity', 'Ask what is being done, not who is doing it: lending by a listed NBFC is the RBI’s field, its shares SEBI’s; a bank’s mutual fund is SEBI’s; any ministry’s Bill is drafted by the law ministry.', 'A listed company that has not filed its annual return is dealt with under company law, not by SEBI.', 'Letting a company’s listing decide every question about it.'),
  card('L01.k19', 'c8', 'Regulator or adjudicator', 'A regulator registers, supervises and makes regulations; an adjudicator decides cases. The IBBI regulates and the NCLT decides insolvency cases; SEBI regulates and the SAT hears appeals from it.', 'An application to start the insolvency of a company is decided by the NCLT, not the IBBI.', 'Treating the regulator as the court.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  tf(1, 'c1', 'easy', 'A regulation made by a regulator under powers given by an Act binds the persons it covers, so long as it stays within that Act.', true, 'Delegated legislation has the force of law within the limits of its parent Act; a regulation that goes beyond the Act is void.', 'Thought only Acts of a legislature can bind.', 'Acts may delegate the power to make binding rules and regulations.', ['Where does a regulation get its force from?']),
  tf(2, 'c4', 'easy', 'A High Court can hear an appeal against a judgment of the Supreme Court.', false, 'The Supreme Court is the highest court of appeal; appeals go up from the High Courts to the Supreme Court, never down.', 'Reversed the hierarchy.', 'No court sits above the Supreme Court.', ['Which court is at the top?']),
  tf(3, 'c6', 'medium', 'Registered valuers under the Companies Act, 2013 are registered by the Registrar of Companies.', false, 'Under the rules on registered valuers made under the Companies Act, 2013, the IBBI is the authority that registers and regulates registered valuers.', 'Thought every registration under the Companies Act goes to the Registrar.', 'The rules make the IBBI the authority for valuers.', ['Which body is the authority for registered valuers?']),
  mcq(
    4,
    'c1',
    'easy',
    'Which of these is delegated legislation?',
    [
      ['Rules notified by the Central Government under the Companies Act, 2013'],
      ['The Companies Act, 2013 itself', 'Took the parent Act for law made under it.', 'The Act is legislation by Parliament; the rules made under it are delegated legislation.', true],
      ['A principle laid down by the Supreme Court', 'Took a precedent for delegated legislation.', 'A principle declared by a court is judicial precedent.'],
      ['A long-standing practice among traders', 'Took a custom for delegated legislation.', 'A practice followed by the people is custom.'],
    ],
    ['c', 'a', 'd', 'b'],
    { hints: ['Look for a rule made by someone other than the legislature, under an Act.'], working: 'Rules made by the Government under powers given by an Act are delegated legislation.', explanation: 'Rules notified by the Central Government under the Companies Act, 2013 are delegated legislation.' },
  ),
  mcq(
    5,
    'c4',
    'easy',
    'Which is the highest criminal court of a sessions division, to which an appeal against a conviction by a Judicial Magistrate lies?',
    [
      ['The Court of Session'],
      ['The High Court', 'Skipped the Court of Session.', 'The High Court is the highest court of the State; the highest criminal court of a sessions division is the Court of Session.', true],
      ['The Court of the Chief Judicial Magistrate', 'Took the senior magistrate for the court above the magistrates.', 'The Chief Judicial Magistrate heads the magistrates but ranks below the Court of Session.'],
      ['The Court of the District Judge', 'Took the principal civil court for a criminal court.', 'The District Judge is the principal civil court of the district.'],
    ],
    ['d', 'b', 'a', 'c'],
    { conventions: ['Criminal courts are named as in the Bharatiya Nagarik Suraksha Sanhita, 2023.'], hints: ['Which court sits directly above the magistrates?'], working: 'Magistrates, then the Court of Session, then the High Court.', explanation: 'The Court of Session is the highest criminal court of a sessions division and hears appeals from the Judicial Magistrates.' },
  ),
  mcq(
    6,
    'c7',
    'medium',
    'Which of these is NOT a function of the Reserve Bank of India?',
    [
      ['Registering and regulating mutual funds'],
      ['Managing foreign exchange under the Foreign Exchange Management Act, 1999', 'Thought foreign exchange belongs to the Ministry of Finance.', 'The RBI administers the Foreign Exchange Management Act, 1999.', true],
      ['Issuing bank notes', 'Thought the Government issues bank notes.', 'The RBI has the sole right to issue bank notes.'],
      ['Licensing and supervising banks', 'Thought the finance ministry licenses banks.', 'Banks are licensed and supervised by the RBI.'],
    ],
    ['b', 'c', 'a', 'd'],
    { hints: ['Three of these belong to the central bank; one belongs to the securities market regulator.'], working: 'Mutual funds are registered and regulated by SEBI.', explanation: 'Registering and regulating mutual funds is SEBI’s function, not the RBI’s.' },
  ),
  mcq(
    7,
    'c5',
    'medium',
    'Under which department of the Ministry of Finance do the Central Board of Direct Taxes and the Central Board of Indirect Taxes and Customs work?',
    [
      ['Department of Revenue'],
      ['Department of Economic Affairs', 'Linked taxes to the department that prepares the Budget.', 'The Department of Economic Affairs prepares the Budget; taxes are administered by the Department of Revenue.', true],
      ['Department of Expenditure', 'Mixed up raising money with spending it.', 'The Department of Expenditure oversees spending, not taxes.'],
      ['Department of Financial Services', 'Took tax for a financial-sector matter.', 'The Department of Financial Services deals with banks, insurance and pensions.'],
    ],
    ['c', 'a', 'd', 'b'],
    { hints: ['Which department collects the Government’s money?'], working: 'Both tax boards work under the Department of Revenue.', explanation: 'The Department of Revenue administers direct and indirect taxes through the two Boards.' },
  ),
  mcq(
    8,
    'c8',
    'complex',
    'Kaveri Bank Limited, a bank whose shares are listed on a stock exchange, makes a rights issue of shares to its shareholders. Which body’s regulations govern the disclosures in its letter of offer?',
    [
      ['Securities and Exchange Board of India (SEBI)'],
      ['Reserve Bank of India (RBI)', 'Let the bank’s regulator decide every question about it.', 'The RBI regulates the bank’s banking business; an issue of listed securities is regulated by SEBI.', true],
      ['Ministry of Finance', 'Thought the Government regulates share issues.', 'The Ministry of Finance makes financial-sector policy but does not regulate disclosures in an issue.'],
      ['Insolvency and Bankruptcy Board of India (IBBI)', 'Chose the insolvency regulator.', 'The IBBI regulates insolvency professionals and processes, not share issues.'],
    ],
    ['d', 'a', 'b', 'c'],
    { hints: ['What is the activity: banking, or an issue of listed securities?'], working: 'An issue of securities by a listed company, bank or not, is regulated by SEBI.', explanation: 'SEBI: disclosures in an issue of listed securities fall under its regulations, whoever the issuer is.' },
  ),
  note(
    9,
    'c2',
    'Write a short note on how an ordinary Bill becomes an Act of Parliament. (4 marks)',
    [
      ['Introduction', 'a minister or member introduces the Bill in either House (the first reading); a Money Bill, by contrast, can begin only in the Lok Sabha.'],
      ['Consideration', 'the House discusses the Bill, often after a committee has examined it, and considers it clause by clause (the second reading), then passes it (the third reading).'],
      ['Other House', 'the Bill goes through the same stages in the other House; if the Houses disagree on an ordinary Bill, the President may summon a joint sitting.'],
      ['Assent', 'the President assents, withholds assent or returns the Bill once for reconsideration; on assent it becomes an Act and is published in the Official Gazette.'],
    ],
    ['Follow the Bill from the House where it begins to the President.', 'Say what happens if the Houses disagree, and what the President may do.'],
    'An ordinary Bill passes three readings in one House, the same in the other House (or a joint sitting on disagreement), and becomes an Act on the President’s assent.',
  ),
  note(
    10,
    'c3',
    'Write a short note on how law is enforced in India. (4 marks)',
    [
      ['Executive', 'the police investigate offences and the State prosecutes offenders before the criminal courts; ministries and their offices, such as the Registrars of Companies, enforce the laws they administer.'],
      ['Regulators', 'bodies such as SEBI, the RBI and the IBBI investigate, give directions, cancel registrations and impose penalties under their own Acts.'],
      ['Courts', 'civil courts give private remedies such as damages, criminal courts try offences, and the higher courts review whether the Government and regulators stayed within the law.'],
      ['Tribunals and appeals', 'statutory tribunals such as the NCLT decide specialised disputes, and every order can be taken to an appellate forum, such as the SAT or the NCLAT, and on to the Supreme Court.'],
    ],
    ['Think of who enforces: the executive, the regulators, the courts and the tribunals.', 'End with how an order can be challenged.'],
    'Law is enforced by the executive and police, by regulators under their own Acts, and by courts and tribunals, with an appeal open against every order.',
  ),
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: who makes, runs and enforces the law'),
  cardsLevel(T, 2, 'Cards: sources, courts and the six bodies'),
  questionLevel(T, 3, 'recognition', 'Which body, which court, which source', 10, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1, 4, 5) }),
  questionLevel(T, 4, 'practice', 'Sources, law-making and enforcement', 8, 0.7, { kinds: ['tf', 'mcq'], difficulty: ['easy', 'medium'], conceptIds: ['c1', 'c2', 'c3', 'c4'], handwrittenIds: hw(2) }),
  questionLevel(T, 5, 'guided', 'Courts, appeals and the stages of a Bill', 6, 0.7, {
    templateIds: ['L01.mcq-court-order', 'L01.mcq-appeal-forum', 'L01.tf-judiciary', 'L01.mcq-law-making-order'],
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The ministries and the IBBI', 6, 0.7, {
    templateIds: ['L01.mcq-ministry-role', 'L01.tf-ministries', 'L01.mcq-corporate-regulator', 'L01.tf-mca-ibbi'],
    handwrittenIds: hw(3, 7),
  }),
  questionLevel(T, 7, 'medium', 'SEBI, the RBI and matching', 6, 0.7, {
    templateIds: ['L01.mcq-financial-regulator', 'L01.tf-sebi-rbi', 'L01.set-match-regulator', 'L01.tf-enforcement'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 8, 'complex', 'Telling the bodies apart', 4, 0.7, { kinds: ['mcq', 'set'], difficulty: ['complex'], handwrittenIds: hw(8) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'mcq', 'set'], difficulty: ['easy', 'medium', 'complex'] }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq'], difficulty: ['medium'] }),
  questionLevel(T, 11, 'long', 'Short notes', 3, 0.6, { kinds: ['long'], difficulty: ['complex'], handwrittenIds: hw(9, 10) }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Law', definition: 'The body of rules that the State recognises and enforces, through its courts and other authorities.' },
  { term: 'Delegated legislation', definition: 'Rules, regulations and notifications made by the executive or a regulator under powers given by an Act.' },
  { term: 'Judicial precedent', definition: 'A principle laid down by a court that later courts must follow; the law declared by the Supreme Court binds all courts in India.' },
  { term: 'Bill', definition: 'A proposal for a law placed before a legislature; it becomes an Act on being passed and receiving assent.' },
  { term: 'Money Bill', definition: 'A Bill dealing only with taxes, borrowing or money of the Union of the kinds the Constitution lists; it can begin only in the Lok Sabha.' },
  { term: 'Ordinance', definition: 'A law made by the President (or a Governor) when the legislature is not in session; it lapses six weeks after the legislature reassembles unless an Act replaces it.' },
  { term: 'Joint sitting', definition: 'A sitting of both Houses of Parliament together, which the President may summon to settle a disagreement on an ordinary Bill.' },
  { term: 'Tribunal', definition: 'A body set up by statute to decide specialised disputes in a judicial manner, such as the NCLT or the SAT.' },
  { term: 'Regulator', definition: 'A body set up by law to register, supervise and make regulations for a sector, such as SEBI, the RBI or the IBBI.' },
  { term: 'Insolvency professional', definition: 'A person registered with the IBBI who may act as resolution professional or liquidator under the Insolvency and Bankruptcy Code, 2016.' },
  { term: 'Information utility', definition: 'A company registered with the IBBI that stores financial information for use in insolvency processes.' },
  { term: 'Registrar of Companies', definition: 'The office of the Ministry of Corporate Affairs that incorporates companies and LLPs and receives their filings.' },
  { term: 'Monetary policy', definition: 'The RBI’s management of interest rates and money to keep prices stable while keeping growth in mind.' },
  { term: 'Disinvestment', definition: 'The sale by the Government of part or all of its shareholding in a public sector company.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'L',
    unitId: 'L-U1',
    unitTitle: 'Indian Regulatory Framework',
    title: 'Indian regulatory framework',
    summary:
      'What law is and where it comes from; how a Bill becomes an Act; how law is enforced; the Supreme Court, High Courts, subordinate courts and tribunals; and what the Ministry of Finance, the Ministry of Corporate Affairs, SEBI, the RBI, the IBBI and the Ministry of Law and Justice each do.',
    order: 1,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
