/**
 * L01 the bodies of the framework: the Ministry of Finance and the Ministry of Law and Justice (c5),
 * the Ministry of Corporate Affairs and the IBBI (c6), SEBI and the RBI (c7), and telling them apart
 * (c8: matching, near misses and a short note on one body).
 */
import type { LongQuestion, McqQuestion, OptionId, SetQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { BODY, BODY_IDS, FRAME, PEOPLE, ROLE, TOPIC, bankMcq, bankTf, bodyErr, mcqOk, meta, pickTwo, readBack, sumOf, type Body, type BodyId, type McqScenario, type TfEntry } from './L01.shared';

const ASK = 'Which body is chiefly responsible for this?';
const B = BODY;
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- c5: the two ministries

const MINISTRY_SCENARIOS: McqScenario[] = [
  { id: 'budget', text: 'The Union Budget for the coming financial year is to be prepared and presented to Parliament.', answer: B.mof, wrong: [bodyErr('rbi', 'Thought the central bank prepares the Government’s Budget.', true), bodyErr('mlj', 'Thought the Budget is drafted as a law by the law ministry.'), bodyErr('mca', 'Chose the ministry for companies.')], rule: 'The Department of Economic Affairs of the Ministry of Finance prepares the Union Budget.' },
  { id: 'cbdt', text: 'The Central Board of Direct Taxes, which administers income tax, needs instructions on a matter of tax administration.', answer: B.mof, wrong: [bodyErr('rbi', 'Thought taxes fall under the central bank.', true), bodyErr('mca', 'Thought tax on companies falls under the ministry for companies.'), bodyErr('mlj', 'Thought tax law is run by the law ministry.')], rule: 'The Central Board of Direct Taxes works under the Department of Revenue of the Ministry of Finance.' },
  { id: 'disinvest', text: 'The Central Government decides to sell part of its shareholding in a public sector company.', answer: B.mof, wrong: [bodyErr('sebi', 'Thought the market regulator decides the Government’s sale of its shares.', true), bodyErr('mca', 'Chose the ministry for companies.'), bodyErr('rbi', 'Thought the central bank manages the Government’s shareholdings.')], rule: 'Disinvestment is handled by the Department of Investment and Public Asset Management of the Ministry of Finance; SEBI only regulates how listed shares are sold.' },
  { id: 'psb', text: 'The Central Government frames its policy for public sector banks and public sector insurance companies, as their owner.', answer: B.mof, wrong: [bodyErr('rbi', 'Mixed up the owner’s policy with banking regulation.', true), bodyErr('sebi', 'Chose the market regulator.'), bodyErr('mca', 'Chose the ministry for companies.')], rule: 'The Department of Financial Services of the Ministry of Finance handles the Government’s policy for public sector banks and insurers; the RBI regulates banks as banks.' },
  { id: 'draft', text: 'The Ministry of Corporate Affairs has a proposal to amend the Companies Act, 2013 and needs the amending Bill drafted in proper legal form.', answer: B.mlj, wrong: [bodyErr('mca', 'Thought the ministry that proposes a change drafts the Bill itself.', true), bodyErr('mof', 'Chose the finance ministry.'), bodyErr('sebi', 'Thought the market regulator drafts company law.')], rule: 'The Legislative Department of the Ministry of Law and Justice drafts the Central Government’s Bills.' },
  { id: 'advice', text: 'Before acting on a proposal, the Ministry of Finance wants an opinion on how a provision of the Constitution should be interpreted.', answer: B.mlj, wrong: [bodyErr('mof', 'Thought a ministry settles its own legal questions.', true), bodyErr('rbi', 'Chose the central bank.'), bodyErr('mca', 'Chose the ministry for companies.')], rule: 'The Department of Legal Affairs of the Ministry of Law and Justice advises the other ministries on legal questions, including the interpretation of the Constitution and laws.' },
  { id: 'counsel', text: 'The Central Government is a party to a case in the Supreme Court and needs its case conducted by its law officers.', answer: B.mlj, wrong: [bodyErr('mof', 'Thought the ministry that pays the costs conducts the case.', true), bodyErr('mca', 'Chose the ministry for companies.'), bodyErr('ibbi', 'Chose the insolvency regulator.')], rule: 'The Department of Legal Affairs, with law officers such as the Attorney General for India, conducts the Central Government’s cases.' },
  { id: 'justice', text: 'The Central Government’s work connected with appointing judges of the Supreme Court and the High Courts, and with legal aid, is to be carried out.', answer: B.mlj, wrong: [bodyErr('mof', 'Thought funding courts makes it a finance matter.', true), bodyErr('mca', 'Chose the ministry for companies.'), bodyErr('ibbi', 'Chose the insolvency regulator.')], rule: 'The Department of Justice of the Ministry of Law and Justice deals with the administration of justice, including the appointment of judges of the higher courts and legal aid.' },
];

const MINISTRY_KEY: Record<string, string> = { budget: B.mof, cbdt: B.mof, disinvest: B.mof, psb: B.mof, draft: B.mlj, advice: B.mlj, counsel: B.mlj, justice: B.mlj };

export const mcqMinistryRoleTemplate: Template<McqQuestion> = bankMcq({
  id: 'L01.mcq-ministry-role',
  conceptId: 'c5',
  difficulty: 'easy',
  ask: ASK,
  scenarios: MINISTRY_SCENARIOS,
  key: MINISTRY_KEY,
  hints: ['Money matters of the Union, its Budget, taxes and holdings, belong to the Ministry of Finance.', 'Drafting laws, legal advice to the Government and the administration of justice belong to the Ministry of Law and Justice.'],
});

const MINISTRY_STATEMENTS: TfEntry[] = [
  { id: 'budget-dea', text: 'The Union Budget is prepared by the Department of Economic Affairs of the Ministry of Finance.', answer: true, reason: 'The Department of Economic Affairs prepares the Union Budget and presents it through the Finance Minister to Parliament.', mistake: 'Thought the RBI prepares the Budget.', why: 'The Budget is the Government’s own financial statement.' },
  { id: 'cbdt-mca', text: 'The Central Board of Direct Taxes works under the Ministry of Corporate Affairs.', answer: false, reason: 'The Central Board of Direct Taxes, like the Central Board of Indirect Taxes and Customs, works under the Department of Revenue of the Ministry of Finance.', mistake: 'Linked company taxation to the ministry for companies.', why: 'All central taxes are run by the Department of Revenue.' },
  { id: 'legislative', text: 'The Legislative Department of the Ministry of Law and Justice drafts Bills for the Central Government.', answer: true, reason: 'The Legislative Department drafts the Central Government’s Bills, ordinances and other legislation.', mistake: 'Thought each ministry drafts its own Bills.', why: 'Drafting is centralised in the Legislative Department.' },
  { id: 'own-drafts', text: 'Each ministry puts its own Bills into final legal form without any help from the Ministry of Law and Justice.', answer: false, reason: 'A ministry proposes the policy, but the Legislative Department of the Ministry of Law and Justice drafts the Bill in its legal form.', mistake: 'Overlooked the Legislative Department.', why: 'Central legislation is drafted by one department for consistency.' },
  { id: 'legal-affairs', text: 'The Department of Legal Affairs advises the ministries of the Central Government on legal matters.', answer: true, reason: 'The Department of Legal Affairs gives legal advice to the ministries, including on the interpretation of the Constitution and laws.', mistake: 'Thought the ministries go to court for advice.', why: 'Advice comes from the Department of Legal Affairs.' },
  { id: 'decides-cases', text: 'The Ministry of Law and Justice decides disputes between citizens and the Government.', answer: false, reason: 'Disputes are decided by independent courts and tribunals; the Ministry of Law and Justice is part of the executive and only conducts the Government’s side of a case.', mistake: 'Took the law ministry for a court.', why: 'The executive cannot judge its own disputes.' },
  { id: 'dipam', text: 'The sale of the Central Government’s shares in public sector companies is handled by a department of the Ministry of Finance.', answer: true, reason: 'The Department of Investment and Public Asset Management of the Ministry of Finance handles disinvestment.', mistake: 'Thought SEBI decides disinvestment.', why: 'SEBI regulates the market, not the Government’s choice to sell.' },
  { id: 'mof-notes', text: 'The Ministry of Finance issues the bank notes used in India.', answer: false, reason: 'Bank notes are issued by the Reserve Bank of India under the Reserve Bank of India Act, 1934.', mistake: 'Took the finance ministry for the issuer of notes.', why: 'The central bank, not the ministry, issues bank notes.' },
];

const MINISTRY_VERDICTS: Record<string, boolean> = { 'budget-dea': true, 'cbdt-mca': false, legislative: true, 'own-drafts': false, 'legal-affairs': true, 'decides-cases': false, dipam: true, 'mof-notes': false };

export const tfMinistriesTemplate: Template<TfQuestion> = bankTf({
  id: 'L01.tf-ministries',
  conceptId: 'c5',
  difficulty: 'medium',
  entries: MINISTRY_STATEMENTS,
  key: MINISTRY_VERDICTS,
  hints: ['The Ministry of Finance works through departments: Economic Affairs, Expenditure, Revenue, Financial Services, Investment and Public Asset Management, and Public Enterprises.', 'The Ministry of Law and Justice has the Legislative Department, the Department of Legal Affairs and the Department of Justice.'],
});

// ---------------------------------------------------------------- c6: MCA and IBBI

const CORPORATE_SCENARIOS: McqScenario[] = [
  { id: 'incorporate', text: '{p} and {q} want to incorporate {co} Foods Private Limited and file its documents with the Registrar of Companies.', answer: B.mca, wrong: [bodyErr('sebi', 'Thought SEBI registers every company.', true), bodyErr('ibbi', 'Chose the insolvency regulator.'), bodyErr('rbi', 'Chose the central bank.')], rule: 'Companies are incorporated by the Registrars of Companies, who work under the Ministry of Corporate Affairs.' },
  { id: 'llp', text: '{p} and {q} want to register {co} Consultants LLP under the Limited Liability Partnership Act, 2008.', answer: B.mca, wrong: [bodyErr('sebi', 'Thought SEBI registers business entities.', true), bodyErr('ibbi', 'Chose the insolvency regulator.'), bodyErr('mof', 'Chose the finance ministry.')], rule: 'The Ministry of Corporate Affairs administers the Limited Liability Partnership Act, 2008, and LLPs are registered by its Registrars.' },
  { id: 'annual-return', text: '{co} Foods Private Limited, an unlisted company, has not filed its annual return for the last two years.', answer: B.mca, wrong: [bodyErr('sebi', 'Thought SEBI checks the filings of every company.', true), bodyErr('ibbi', 'Chose the insolvency regulator.'), bodyErr('rbi', 'Chose the central bank.')], rule: 'Annual returns are filed with the Registrar of Companies under the Companies Act, 2013, which the Ministry of Corporate Affairs administers.' },
  { id: 'company-rules', text: 'New rules under the Companies Act, 2013 on the form of a company’s annual return are to be notified.', answer: B.mca, wrong: [bodyErr('sebi', 'Thought SEBI makes the rules under the Companies Act.', true), bodyErr('mlj', 'Thought the law ministry makes rules for every Act.'), bodyErr('ibbi', 'Chose the insolvency regulator.')], rule: 'The Central Government makes rules under the Companies Act, 2013 through the Ministry of Corporate Affairs.' },
  { id: 'ip', text: '{p}, a chartered accountant, wants to be registered as an insolvency professional so as to act as a resolution professional.', answer: B.ibbi, wrong: [bodyErr('mca', 'Thought the ministry registers insolvency professionals itself.', true), bodyErr('sebi', 'Chose the market regulator.'), bodyErr('rbi', 'Thought lenders’ regulator registers them.')], rule: 'Insolvency professionals are registered and regulated by the Insolvency and Bankruptcy Board of India.' },
  { id: 'ipa', text: 'An insolvency professional agency wants to be registered so that it can enrol insolvency professionals as its members.', answer: B.ibbi, wrong: [bodyErr('mca', 'Thought the ministry registers the agencies itself.', true), bodyErr('sebi', 'Chose the market regulator.'), bodyErr('mlj', 'Chose the law ministry.')], rule: 'The IBBI registers and regulates insolvency professional agencies.' },
  { id: 'cirp-regs', text: 'Detailed regulations are needed on how a corporate insolvency resolution process is to be run, such as how a committee of creditors meets.', answer: B.ibbi, wrong: [bodyErr('mca', 'Thought the ministry frames the process regulations.', true), bodyErr('rbi', 'Thought the bank regulator runs insolvency processes.'), bodyErr('sebi', 'Chose the market regulator.')], rule: 'The IBBI frames regulations for the corporate insolvency resolution process and the other processes under the Code.' },
  { id: 'iu', text: 'A company that wants to act as an information utility, storing financial information for use in insolvency cases, needs registration.', answer: B.ibbi, wrong: [bodyErr('rbi', 'Thought the bank regulator registers holders of credit data.', true), bodyErr('mca', 'Chose the ministry.'), bodyErr('sebi', 'Chose the market regulator.')], rule: 'Information utilities are registered and regulated by the IBBI under the Insolvency and Bankruptcy Code, 2016.' },
];

const CORPORATE_KEY: Record<string, string> = { incorporate: B.mca, llp: B.mca, 'annual-return': B.mca, 'company-rules': B.mca, ip: B.ibbi, ipa: B.ibbi, 'cirp-regs': B.ibbi, iu: B.ibbi };

export const mcqCorporateRegulatorTemplate: Template<McqQuestion> = bankMcq({
  id: 'L01.mcq-corporate-regulator',
  conceptId: 'c6',
  difficulty: 'easy',
  ask: ASK,
  scenarios: CORPORATE_SCENARIOS,
  key: CORPORATE_KEY,
  hints: ['Forming and running companies and LLPs comes under the Ministry of Corporate Affairs.', 'The people and agencies that run insolvency processes, and the process regulations, come under the IBBI.'],
});

const CORPORATE_STATEMENTS: TfEntry[] = [
  { id: 'acts', text: 'The Ministry of Corporate Affairs administers the Companies Act, 2013 and the Limited Liability Partnership Act, 2008.', answer: true, reason: 'Both Acts are administered by the Ministry of Corporate Affairs, which also administers the Insolvency and Bankruptcy Code, 2016.', mistake: 'Thought SEBI administers company law.', why: 'SEBI regulates the securities market, not company law as a whole.' },
  { id: 'ibbi-decides', text: 'The IBBI decides applications to start the insolvency resolution process of a company.', answer: false, reason: 'Applications are decided by the National Company Law Tribunal as the adjudicating authority; the IBBI regulates the professionals and the processes.', mistake: 'Took the regulator for the adjudicating authority.', why: 'A regulator makes rules; a tribunal decides cases.' },
  { id: 'ip-register', text: 'A person must be registered with the IBBI to act as an insolvency professional.', answer: true, reason: 'The Code allows only insolvency professionals registered with the IBBI to act as resolution professionals or liquidators.', mistake: 'Thought any chartered accountant may act without registration.', why: 'Registration with the IBBI is compulsory.' },
  { id: 'sebi-incorporates', text: 'Companies in India are incorporated by SEBI.', answer: false, reason: 'Companies are incorporated by the Registrars of Companies under the Ministry of Corporate Affairs; SEBI regulates only the securities market.', mistake: 'Took the market regulator for the company registrar.', why: 'Incorporation is a company law matter.' },
  { id: 'ibbi-code', text: 'The IBBI was set up under the Insolvency and Bankruptcy Code, 2016.', answer: true, reason: 'The IBBI is a statutory body set up on 1 October 2016 under the Insolvency and Bankruptcy Code, 2016.', mistake: 'Thought the IBBI was set up under the Companies Act, 2013.', why: 'Its parent law is the Code.' },
  { id: 'mca-no-ibc', text: 'The Ministry of Corporate Affairs has no role under the Insolvency and Bankruptcy Code, 2016.', answer: false, reason: 'The Ministry of Corporate Affairs administers the Code, while the IBBI regulates under it.', mistake: 'Thought the IBBI works alone under the Code.', why: 'The ministry administers the law; the board regulates under it.' },
  { id: 'roc', text: 'Registrars of Companies work under the Ministry of Corporate Affairs.', answer: true, reason: 'The Registrars of Companies, with the Regional Directors, are the field offices of the Ministry of Corporate Affairs.', mistake: 'Thought the Registrars work under SEBI.', why: 'They administer company law for the ministry.' },
  { id: 'ibbi-banks', text: 'The IBBI regulates the banks that lend to companies under insolvency.', answer: false, reason: 'Banks are regulated by the Reserve Bank of India; the IBBI regulates insolvency professionals, their agencies and information utilities.', mistake: 'Thought the insolvency regulator regulates lenders.', why: 'Lenders stay under the RBI even when they are creditors in insolvency.' },
];

const CORPORATE_VERDICTS: Record<string, boolean> = { acts: true, 'ibbi-decides': false, 'ip-register': true, 'sebi-incorporates': false, 'ibbi-code': true, 'mca-no-ibc': false, roc: true, 'ibbi-banks': false };

export const tfMcaIbbiTemplate: Template<TfQuestion> = bankTf({
  id: 'L01.tf-mca-ibbi',
  conceptId: 'c6',
  difficulty: 'medium',
  entries: CORPORATE_STATEMENTS,
  key: CORPORATE_VERDICTS,
  hints: ['The ministry administers the laws; the IBBI regulates the insolvency profession and processes; the tribunal decides cases.'],
});

// ---------------------------------------------------------------- c7: SEBI and RBI

const FINANCIAL_SCENARIOS: McqScenario[] = [
  { id: 'broker', text: '{p} wants to register as a stock broker to trade on a stock exchange for clients.', answer: B.sebi, wrong: [bodyErr('rbi', 'Thought every financial business is regulated by the RBI.', true), bodyErr('mca', 'Chose the ministry for companies.'), bodyErr('mof', 'Chose the finance ministry.')], rule: 'Stock brokers must be registered with SEBI, which regulates intermediaries in the securities market.' },
  { id: 'mutual-fund', text: '{co} Asset Management Limited wants to launch a mutual fund scheme for the public.', answer: B.sebi, wrong: [bodyErr('rbi', 'Thought the RBI regulates investment schemes.', true), bodyErr('mca', 'Chose the ministry for companies.'), bodyErr('ibbi', 'Chose the insolvency regulator.')], rule: 'Mutual funds are registered and regulated by SEBI.' },
  { id: 'insider', text: '{p}, a director of {co} Industries Limited, a listed company, buys its shares while holding unpublished price-sensitive information.', answer: B.sebi, wrong: [bodyErr('mca', 'Thought a director’s conduct is only a company law matter.', true), bodyErr('rbi', 'Chose the central bank.'), bodyErr('ibbi', 'Chose the insolvency regulator.')], rule: 'Insider trading in listed securities is prohibited and punished by SEBI.' },
  { id: 'takeover', text: '{co} Holdings Limited plans to acquire enough shares of a listed company to make an open offer to its other shareholders.', answer: B.sebi, wrong: [bodyErr('mca', 'Thought a share acquisition is only a company law matter.', true), bodyErr('rbi', 'Chose the central bank.'), bodyErr('mof', 'Chose the finance ministry.')], rule: 'Substantial acquisitions of shares and takeovers of listed companies are regulated by SEBI.' },
  { id: 'bank-licence', text: '{co} Capital Limited wants a licence to start a new private sector bank.', answer: B.rbi, wrong: [bodyErr('mof', 'Thought the finance ministry licenses banks.', true), bodyErr('sebi', 'Chose the market regulator.'), bodyErr('mca', 'Chose the ministry for companies.')], rule: 'Banks are licensed and supervised by the RBI under the Banking Regulation Act, 1949.' },
  { id: 'notes', text: 'A new series of bank notes is to be issued to the public.', answer: B.rbi, wrong: [bodyErr('mof', 'Thought the finance ministry issues bank notes.', true), bodyErr('sebi', 'Chose the market regulator.'), bodyErr('mca', 'Chose the ministry for companies.')], rule: 'The RBI has the sole right to issue bank notes in India.' },
  { id: 'nbfc', text: '{co} Finance Limited wants to start business as a non-banking financial company lending to small traders.', answer: B.rbi, wrong: [bodyErr('sebi', 'Thought every finance company is regulated by SEBI.', true), bodyErr('mca', 'Thought registration as a company is enough.'), bodyErr('ibbi', 'Chose the insolvency regulator.')], rule: 'A non-banking financial company needs a certificate of registration from the RBI, which regulates it.' },
  { id: 'repo', text: 'The policy repo rate is to be changed to keep inflation within the target.', answer: B.rbi, wrong: [bodyErr('mof', 'Mixed up monetary policy with the Government’s fiscal policy.', true), bodyErr('sebi', 'Chose the market regulator.'), bodyErr('mca', 'Chose the ministry for companies.')], rule: 'Monetary policy, including the policy repo rate, is set by the RBI through its Monetary Policy Committee.' },
  { id: 'remit', text: '{p}, a resident individual, wants to know how much money may be sent abroad each year under the foreign exchange rules for individuals.', answer: B.rbi, wrong: [bodyErr('mof', 'Thought the finance ministry runs foreign exchange rules day to day.', true), bodyErr('sebi', 'Chose the market regulator.'), bodyErr('mca', 'Chose the ministry for companies.')], rule: 'The RBI manages foreign exchange under the Foreign Exchange Management Act, 1999 and sets the rules for remittances abroad.' },
];

const FINANCIAL_KEY: Record<string, string> = { broker: B.sebi, 'mutual-fund': B.sebi, insider: B.sebi, takeover: B.sebi, 'bank-licence': B.rbi, notes: B.rbi, nbfc: B.rbi, repo: B.rbi, remit: B.rbi };

export const mcqFinancialRegulatorTemplate: Template<McqQuestion> = bankMcq({
  id: 'L01.mcq-financial-regulator',
  conceptId: 'c7',
  difficulty: 'easy',
  ask: ASK,
  scenarios: FINANCIAL_SCENARIOS,
  key: FINANCIAL_KEY,
  hints: ['Securities, stock exchanges, brokers, mutual funds and listed companies’ dealings are SEBI’s field.', 'Money, banks, non-banking finance companies and foreign exchange are the RBI’s field.'],
});

const FINANCIAL_STATEMENTS: TfEntry[] = [
  { id: 'sebi-act', text: 'SEBI was given statutory powers by the Securities and Exchange Board of India Act, 1992.', answer: true, reason: 'SEBI, set up in 1988 by a Government resolution, became a statutory body with its own powers under the SEBI Act, 1992.', mistake: 'Thought SEBI works only under Government orders.', why: 'Its powers come from its own Act.' },
  { id: 'rbi-brokers', text: 'The RBI regulates stock brokers.', answer: false, reason: 'Stock brokers are intermediaries in the securities market and are registered and regulated by SEBI.', mistake: 'Thought every financial business is under the RBI.', why: 'The securities market is SEBI’s field.' },
  { id: 'rbi-monetary', text: 'The RBI conducts monetary policy in India.', answer: true, reason: 'The RBI, through its Monetary Policy Committee, sets the policy repo rate and conducts monetary policy.', mistake: 'Thought the finance ministry sets monetary policy.', why: 'The ministry runs fiscal policy; the RBI runs monetary policy.' },
  { id: 'sebi-banks', text: 'SEBI grants licences to new banks.', answer: false, reason: 'Banking licences are granted by the RBI under the Banking Regulation Act, 1949.', mistake: 'Thought SEBI licenses banks.', why: 'SEBI regulates securities, not banking.' },
  { id: 'sat', text: 'An appeal against an order of SEBI lies to the Securities Appellate Tribunal.', answer: true, reason: 'The SEBI Act, 1992 provides for appeals against SEBI’s orders to the Securities Appellate Tribunal.', mistake: 'Thought SEBI’s orders go to the NCLAT.', why: 'The SAT is the appellate forum for SEBI.' },
  { id: 'rbi-department', text: 'The RBI was set up after Independence as a department of the Ministry of Finance.', answer: false, reason: 'The RBI was set up on 1 April 1935 under the Reserve Bank of India Act, 1934 as a separate central bank, and has been wholly owned by the Government since it was nationalised in 1949.', mistake: 'Took the RBI for a government department.', why: 'The RBI is a statutory body older than Independence.' },
  { id: 'fema', text: 'The RBI manages foreign exchange under the Foreign Exchange Management Act, 1999.', answer: true, reason: 'The RBI administers the Foreign Exchange Management Act, 1999, making regulations and giving directions on foreign exchange dealings.', mistake: 'Thought foreign exchange is SEBI’s field.', why: 'Foreign exchange management belongs to the central bank.' },
  { id: 'sebi-unlisted', text: 'SEBI regulates only companies whose securities are not listed on any stock exchange.', answer: false, reason: 'SEBI’s main field is listed securities and public issues; an unlisted company’s internal affairs fall under company law.', mistake: 'Reversed SEBI’s field.', why: 'Listing is what brings a company under SEBI’s rules.' },
];

const FINANCIAL_VERDICTS: Record<string, boolean> = { 'sebi-act': true, 'rbi-brokers': false, 'rbi-monetary': true, 'sebi-banks': false, sat: true, 'rbi-department': false, fema: true, 'sebi-unlisted': false };

export const tfSebiRbiTemplate: Template<TfQuestion> = bankTf({
  id: 'L01.tf-sebi-rbi',
  conceptId: 'c7',
  difficulty: 'medium',
  entries: FINANCIAL_STATEMENTS,
  key: FINANCIAL_VERDICTS,
  hints: ['SEBI is the securities market regulator; the RBI is the central bank and the regulator of banks.'],
});

// ---------------------------------------------------------------- c8: match the function to the body

const FUNCTIONS: Record<BodyId, string[]> = {
  mof: ['Prepares the Union Budget', 'Administers direct and indirect taxes through its Department of Revenue', 'Handles disinvestment of the Central Government’s holdings in public sector companies'],
  mca: ['Registers companies through the Registrars of Companies', 'Administers the Limited Liability Partnership Act, 2008', 'Administers the Companies Act, 2013'],
  sebi: ['Registers stock brokers and mutual funds', 'Protects investors in securities and regulates the stock exchanges', 'Prohibits insider trading in listed securities'],
  rbi: ['Issues bank notes and conducts monetary policy', 'Licenses and supervises banks', 'Regulates non-banking financial companies'],
  ibbi: ['Registers and regulates insolvency professionals', 'Frames regulations for the corporate insolvency resolution process', 'Regulates information utilities under the Insolvency and Bankruptcy Code, 2016'],
  mlj: ['Drafts Bills and ordinances for the Central Government', 'Advises the ministries on the interpretation of laws', 'Deals with the appointment of judges of the higher courts and with legal aid'],
};

/** The body most often confused with each one: the key mistake when it is among the options. */
const CONFUSED: Record<BodyId, BodyId> = { mof: 'rbi', mca: 'sebi', sebi: 'rbi', rbi: 'mof', ibbi: 'mca', mlj: 'mca' };

/** The body a function belongs to, read from its words (independent of the FUNCTIONS table). */
function bodyOfFunction(text: string): string | undefined {
  const rules: [RegExp, BodyId][] = [
    [/Budget|taxes|disinvestment/, 'mof'],
    [/Registrars of Companies|Liability Partnership|Companies Act/, 'mca'],
    [/stock brokers|investors in securities|insider trading/, 'sebi'],
    [/bank notes|supervises banks|non-banking/, 'rbi'],
    [/insolvency professionals|insolvency resolution process|information utilities/, 'ibbi'],
    [/Drafts Bills|interpretation of laws|appointment of judges/, 'mlj'],
  ];
  const id = rules.find(([re]) => re.test(text))?.[1];
  return id === undefined ? undefined : BODY[id];
}

const MATCH_ID = 'L01.set-match-regulator';
const MATCH_VERSION = 1;
const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

export const setMatchRegulatorTemplate: Template<SetQuestion> = {
  ...meta(MATCH_ID, 'c8', 'set', 'medium', 4, MATCH_VERSION),
  generate(rng, ctx): Body<SetQuestion> {
    const bodies = rng.shuffle(BODY_IDS).slice(0, 4);
    const listed = rng.shuffle(bodies);
    const options = listed.map((b, i) => ({ id: IDS[i] as OptionId, text: BODY[b] }));
    const items: McqQuestion[] = bodies.map((b, n) => {
      const fn = rng.pick(FUNCTIONS[b]);
      const others = listed.filter((x) => x !== b);
      const keyBody = others.includes(CONFUSED[b]) ? CONFUSED[b] : (others[0] as BodyId);
      return {
        id: `gen:${MATCH_ID}:${MATCH_VERSION}:${ctx.seed}#${n + 1}`,
        templateId: MATCH_ID,
        topicId: TOPIC,
        conceptId: 'c8',
        kind: 'mcq',
        difficulty: 'medium',
        marks: 1,
        prompt: { text: `(${String.fromCharCode(97 + n)}) ${fn}` },
        conventions: [FRAME],
        hints: [],
        working: [],
        explanation: `${upperFirst(ROLE[b])}.`,
        options,
        answer: IDS[listed.indexOf(b)] as OptionId,
        errors: others.map((o) => {
          const e = { value: IDS[listed.indexOf(o)] as OptionId, mistake: `Matched it to the ${BODY[o]}.`, why: `Not this body: ${ROLE[o]}.` };
          return o === keyBody ? { ...e, key: true as const } : e;
        }),
      };
    });
    return {
      prompt: { text: `Match each function in parts (a) to (d) with the body that performs it. Each body is used once:\n${listed.map((b) => BODY[b]).join('; ')}.` },
      conventions: [FRAME],
      hints: ['Start with the function you are surest of, and strike out its body.', 'Ministries make policy and administer Acts; regulators register and supervise; the central bank runs money and banks.'],
      working: bodies.map((b, n) => ({ title: `Part (${String.fromCharCode(97 + n)})`, text: `${BODY[b]}: ${ROLE[b]}.` })),
      explanation: 'Each body has its own field: finance and the Budget, company law, the securities market, money and banks, insolvency, and law-making and justice.',
      items,
    };
  },
  verify(q) {
    const answers = q.items.map((item) => (item.kind === 'mcq' ? optionText(item, item.answer) : ''));
    return (
      q.conventions[0] === FRAME &&
      q.items.length === 4 &&
      new Set(answers).size === 4 &&
      q.items.every((item) => {
        if (item.kind !== 'mcq') return false;
        const expected = bodyOfFunction(item.prompt.text);
        return expected !== undefined && q.prompt.text.includes(expected) && mcqOk(item, expected);
      }) &&
      sumOf(q.items.map((item) => item.marks)) === q.marks
    );
  },
};

const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

// ---------------------------------------------------------------- c8: near misses

const NEAR_SCENARIOS: McqScenario[] = [
  { id: 'listed-nbfc', text: '{co} Finance Limited is listed on a stock exchange. Its business is lending to small traders as a non-banking financial company, and it needs a certificate of registration for that lending business.', answer: B.rbi, wrong: [bodyErr('sebi', 'Let the listing decide the regulator of the lending business.', true), bodyErr('mca', 'Thought registration as a company covers the lending business.'), bodyErr('mof', 'Chose the finance ministry.')], rule: 'Listing brings the company’s shares under SEBI, but a non-banking financial company’s business is registered and regulated by the RBI.' },
  { id: 'listed-return', text: '{co} Industries Limited, a listed company, has not filed its annual return with the Registrar of Companies.', answer: B.mca, wrong: [bodyErr('sebi', 'Thought every lapse of a listed company is for SEBI.', true), bodyErr('ibbi', 'Chose the insolvency regulator.'), bodyErr('rbi', 'Chose the central bank.')], rule: 'Filing annual returns is a duty under the Companies Act, 2013, enforced through the Registrar of Companies under the Ministry of Corporate Affairs, whether or not the company is listed.' },
  { id: 'valuer', text: '{p} wants to be registered as a valuer in order to value the shares of companies where the Companies Act, 2013 requires a registered valuer.', answer: B.ibbi, wrong: [bodyErr('mca', 'Thought the ministry registers valuers itself because the need arises under the Companies Act.', true), bodyErr('sebi', 'Thought valuing shares is a securities market matter.'), bodyErr('rbi', 'Chose the central bank.')], rule: 'Under the rules on registered valuers made under the Companies Act, 2013, the IBBI is the authority that registers and regulates registered valuers.' },
  { id: 'ip-misconduct', text: '{p}, an insolvency professional acting as resolution professional of {co} Textiles Limited, is accused of misconduct, and action against {p}’s registration is being considered.', answer: B.ibbi, wrong: [bodyErr('mca', 'Thought the ministry disciplines insolvency professionals itself.', true), bodyErr('rbi', 'Thought the regulator of the lending banks acts.'), bodyErr('sebi', 'Chose the market regulator.')], rule: 'The IBBI registers insolvency professionals and can inspect, investigate and take disciplinary action against them, including on their registration.' },
  { id: 'bank-mf', text: '{co} Bank Limited, a bank, wants its asset management company to launch a mutual fund scheme for the public.', answer: B.sebi, wrong: [bodyErr('rbi', 'Let the bank’s regulator decide the regulator of the mutual fund.', true), bodyErr('mca', 'Chose the ministry for companies.'), bodyErr('mof', 'Chose the finance ministry.')], rule: 'A mutual fund scheme is regulated by SEBI, even when the sponsor is a bank regulated by the RBI.' },
  { id: 'ibc-bill', text: 'A Bill amending the Insolvency and Bankruptcy Code, 2016 is to be put into proper legal form before it goes to Parliament.', answer: B.mlj, wrong: [bodyErr('ibbi', 'Thought the regulator under the Code drafts amendments to it.', true), bodyErr('mca', 'Thought the ministry that proposes the change drafts the Bill.'), bodyErr('mof', 'Chose the finance ministry.')], rule: 'The Legislative Department of the Ministry of Law and Justice drafts the Central Government’s Bills, whichever ministry proposes them.' },
  { id: 'repo-vs-budget', text: 'Prices are rising fast, and the policy interest rate at which banks borrow from the central bank is to be raised.', answer: B.rbi, wrong: [bodyErr('mof', 'Mixed up monetary policy with the Government’s fiscal policy.', true), bodyErr('sebi', 'Chose the market regulator.'), bodyErr('mca', 'Chose the ministry for companies.')], rule: 'The policy repo rate is set by the RBI’s Monetary Policy Committee; the Ministry of Finance runs fiscal policy through taxes and spending.' },
  { id: 'disinvest-listed', text: 'The Central Government decides to sell part of its shareholding in a listed public sector company and plans the sale.', answer: B.mof, wrong: [bodyErr('sebi', 'Thought the market regulator decides the Government’s own sale.', true), bodyErr('mca', 'Chose the ministry for companies.'), bodyErr('rbi', 'Chose the central bank.')], rule: 'The decision and plan to disinvest belong to the Department of Investment and Public Asset Management of the Ministry of Finance; SEBI regulates only the manner of sale on the market.' },
];

const NEAR_KEY: Record<string, string> = { 'listed-nbfc': B.rbi, 'listed-return': B.mca, valuer: B.ibbi, 'ip-misconduct': B.ibbi, 'bank-mf': B.sebi, 'ibc-bill': B.mlj, 'repo-vs-budget': B.rbi, 'disinvest-listed': B.mof };

export const mcqRegulatorNearMissTemplate: Template<McqQuestion> = bankMcq({
  id: 'L01.mcq-regulator-near-miss',
  conceptId: 'c8',
  difficulty: 'complex',
  ask: ASK,
  scenarios: NEAR_SCENARIOS,
  key: NEAR_KEY,
  hints: ['Two bodies may seem to fit. Ask what the activity itself is, not who the person doing it is regulated by.', 'Listing, being a bank or proposing a law does not move every matter to one body.'],
});

// ---------------------------------------------------------------- c8: short note on one body

const NOTE_POINTS: Record<BodyId, [string, string][]> = {
  sebi: [
    ['Status', 'set up by the Government in 1988 and given statutory powers by the Securities and Exchange Board of India Act, 1992.'],
    ['Investors', 'protects the interests of investors in securities and promotes the development of the securities market.'],
    ['Regulation', 'regulates stock exchanges and registers and regulates intermediaries such as stock brokers, merchant bankers and mutual funds.'],
    ['Enforcement', 'frames regulations, prohibits insider trading and fraudulent practices, investigates and imposes penalties; appeals lie to the Securities Appellate Tribunal.'],
  ],
  rbi: [
    ['Status', 'the central bank of India, set up on 1 April 1935 under the Reserve Bank of India Act, 1934 and wholly owned by the Government since 1949.'],
    ['Money', 'issues bank notes and conducts monetary policy to keep prices stable while keeping growth in mind.'],
    ['Regulation', 'licenses and supervises banks and regulates non-banking financial companies and payment systems.'],
    ['Banker and foreign exchange', 'acts as banker to the Government and to banks, and manages foreign exchange under the Foreign Exchange Management Act, 1999.'],
  ],
  ibbi: [
    ['Status', 'a statutory body set up on 1 October 2016 under the Insolvency and Bankruptcy Code, 2016.'],
    ['Service providers', 'registers and regulates insolvency professionals, insolvency professional agencies and information utilities.'],
    ['Processes', 'frames regulations for the corporate insolvency resolution process, liquidation and the other processes under the Code.'],
    ['Valuers', 'acts as the authority that registers and regulates registered valuers under the Companies Act, 2013 and its rules.'],
  ],
  mca: [
    ['Laws', 'administers the Companies Act, 2013, the Limited Liability Partnership Act, 2008 and the Insolvency and Bankruptcy Code, 2016, with allied Acts such as the Competition Act, 2002.'],
    ['Registration', 'registers companies and LLPs and receives their filings through the Registrars of Companies.'],
    ['Enforcement', 'enforces company law through the Regional Directors, the Registrars of Companies and the Serious Fraud Investigation Office.'],
    ['Professions', 'administers the Acts that govern chartered accountants, company secretaries and cost accountants.'],
  ],
  mof: [
    ['Budget', 'through the Department of Economic Affairs, prepares the Union Budget and looks after economic policy.'],
    ['Revenue', 'through the Department of Revenue, administers direct and indirect taxes with the Central Board of Direct Taxes and the Central Board of Indirect Taxes and Customs.'],
    ['Expenditure', 'through the Department of Expenditure, oversees the spending and financial management of the Central Government.'],
    ['Financial sector', 'through the Department of Financial Services, handles policy for banks, insurance and pensions; disinvestment is handled by the Department of Investment and Public Asset Management.'],
  ],
  mlj: [
    ['Legislative Department', 'drafts Bills, ordinances and other legislation of the Central Government.'],
    ['Department of Legal Affairs', 'advises the ministries on legal questions, including the interpretation of the Constitution and laws.'],
    ['Litigation', 'through the Department of Legal Affairs and law officers such as the Attorney General for India, conducts the Central Government’s cases.'],
    ['Department of Justice', 'deals with the administration of justice, such as the appointment of judges of the higher courts, legal aid and court infrastructure.'],
  ],
};

/** The four heads each body's note must cover, in order (independent of the note texts). */
const NOTE_HEADS: Record<string, string[]> = {
  [B.sebi]: ['Status', 'Investors', 'Regulation', 'Enforcement'],
  [B.rbi]: ['Status', 'Money', 'Regulation', 'Banker and foreign exchange'],
  [B.ibbi]: ['Status', 'Service providers', 'Processes', 'Valuers'],
  [B.mca]: ['Laws', 'Registration', 'Enforcement', 'Professions'],
  [B.mof]: ['Budget', 'Revenue', 'Expenditure', 'Financial sector'],
  [B.mlj]: ['Legislative Department', 'Department of Legal Affairs', 'Litigation', 'Department of Justice'],
};

const NOTE_PROMPT = '{p} is starting to study business laws and asks what the {body} does.\n\nWrite a short note on the role of the {body}. (4 marks)';

export const longNoteRegulatorTemplate: Template<LongQuestion> = {
  ...meta('L01.long-note-regulator', 'c8', 'long', 'complex', 4),
  generate(rng): Body<LongQuestion> | null {
    const b = rng.pick(BODY_IDS);
    const [p] = pickTwo(rng, PEOPLE);
    const points = NOTE_POINTS[b];
    const steps = points.map(([h, t]) => ({ text: `${h}: ${t}`, marks: 1 }));
    return {
      prompt: { text: NOTE_PROMPT.replace('{p}', p).replaceAll('{body}', BODY[b]) },
      conventions: [FRAME, 'One mark for each of four points: what the body is or the law it administers, and its main functions.'],
      hints: ['Begin with what the body is, or the laws it administers.', 'Then give its three main functions, one point each.'],
      working: points.map(([h, t]) => ({ title: h, text: t })),
      explanation: `${upperFirst(ROLE[b])}.`,
      steps,
    };
  },
  verify(q) {
    const v = readBack(NOTE_PROMPT, q.prompt.text);
    const heads = v?.body === undefined ? undefined : NOTE_HEADS[v.body];
    return (
      heads !== undefined &&
      q.conventions[0] === FRAME &&
      q.steps.length === 4 &&
      q.steps.every((s, i) => s.marks === 1 && s.text.startsWith(`${heads[i] ?? '?'}: `)) &&
      sumOf(q.steps.map((s) => s.marks)) === q.marks
    );
  },
};

export const bodyTemplates: Template[] = [
  mcqMinistryRoleTemplate,
  tfMinistriesTemplate,
  mcqCorporateRegulatorTemplate,
  tfMcaIbbiTemplate,
  mcqFinancialRegulatorTemplate,
  tfSebiRbiTemplate,
  setMatchRegulatorTemplate,
  mcqRegulatorNearMissTemplate,
  longNoteRegulatorTemplate,
] as Template[];
