/**
 * A01 templates on the meaning, process and objectives of accounting (c1), its users (c2), and
 * book-keeping, accounting and the sub-fields of accounting (c3).
 */
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  byRules,
  caseMcqTemplate,
  err,
  longTemplate,
  poss,
  tf,
  tfTemplate,
  type Cast,
  type McqCase,
} from './A01.shared';

// ---------------------------------------------------------------- c1: stage of the accounting process

const IDENTIFY = 'Identifying the transaction';
const RECORD = 'Recording (journalising)';
const CLASSIFY = 'Classifying (posting to ledger accounts)';
const SUMMARISE = 'Summarising (trial balance and financial statements)';
const ANALYSE = 'Analysing and interpreting';
const COMMUNICATE = 'Communicating';

const STAGE_ASK = 'Which stage of the accounting process is this?';

const stageCase = (text: string, correct: string, errors: McqCase['errors'], working: string): McqCase => ({
  text: `${text}\n\n${STAGE_ASK}`,
  correct,
  errors,
  working,
  explanation: `${correct}. ${working}`,
});

const stageCases = [
  (c: Cast) =>
    stageCase(
      `${c.owner}, who runs ${c.firm}, decides that a sale of goods to a customer on credit must go into the firm’s books, but a gift ${c.owner} received from a relative must not, because it is not a transaction of the business.`,
      IDENTIFY,
      [
        err(RECORD, 'Thought deciding what goes into the books is part of recording.', 'Recording starts only after an event has been picked out as a financial transaction of the business.', true),
        err(CLASSIFY, 'Confused choosing the transactions with grouping them.', 'Classifying groups entries that are already recorded; here nothing has been recorded yet.'),
        err(COMMUNICATE, 'Thought any decision by the owner is communication.', 'Communicating is passing finished information to users, not deciding what to record.'),
      ],
      'Picking out which events are financial transactions of the business, measurable in money, is the first stage: identifying.',
    ),
  (c: Cast) =>
    stageCase(
      `The accountant of ${c.firm} writes each day’s transactions in the journal, in the order of their dates, as they happen.`,
      RECORD,
      [
        err(CLASSIFY, 'Mixed up the journal with the ledger.', 'Writing transactions in date order in the journal is recording; grouping them by account comes next.', true),
        err(SUMMARISE, 'Thought any writing up of the books is summarising.', 'Summarising brings the accounts together in a trial balance and statements at the end of a period.'),
        err(IDENTIFY, 'Treated the writing up as the choice of transactions.', 'The transactions have already been identified; now they are being written in the journal.'),
      ],
      'Writing each transaction in the journal in date order is recording, also called journalising.',
    ),
  (c: Cast) =>
    stageCase(
      `The accountant of ${c.firm} transfers every journal entry into separate accounts for cash, sales, purchases and each customer.`,
      CLASSIFY,
      [
        err(RECORD, 'Thought posting is the same as recording.', 'The entries are already recorded in the journal; sorting them account by account in the ledger is classifying.', true),
        err(SUMMARISE, 'Thought grouping by account is summarising.', 'Summarising comes later, when the ledger balances are brought together in a trial balance and statements.'),
        err(ANALYSE, 'Thought sorting the figures is analysis.', 'Analysis studies the finished figures to draw meaning from them; posting only sorts them.'),
      ],
      'Posting the journal entries to the ledger groups like items together, which is classifying.',
    ),
  (c: Cast) =>
    stageCase(
      `At the end of the year the accountant of ${c.firm} lists the ledger balances in a trial balance and then prepares the Profit and Loss Account and the Balance Sheet.`,
      SUMMARISE,
      [
        err(CLASSIFY, 'Thought working from the ledger is still classifying.', 'Classifying puts entries into ledger accounts; bringing the balances together into statements is summarising.', true),
        err(COMMUNICATE, 'Thought preparing the statements is communicating them.', 'The statements are being prepared, not yet passed to the people who will use them.'),
        err(ANALYSE, 'Thought preparing statements is the same as studying them.', 'Analysis comes after the statements exist, when their figures are compared and explained.'),
      ],
      'Bringing the classified data together in a trial balance and the financial statements is summarising.',
    ),
  (c: Cast) =>
    stageCase(
      `${c.owner} works out the gross profit of ${c.firm} as a percentage of sales for each of the last three years and concludes that the margin is falling.`,
      ANALYSE,
      [
        err(SUMMARISE, 'Thought working with the final figures is still summarising.', 'The statements are already prepared; comparing their figures and drawing a conclusion is analysing and interpreting.', true),
        err(COMMUNICATE, 'Thought reaching a conclusion is communicating it.', 'The conclusion has been reached, but it has not been passed to any user yet.'),
        err(RECORD, 'Treated any calculation in the books as recording.', 'No transaction is being written up; existing figures are being studied.'),
      ],
      'Comparing figures across years and explaining what they show is analysing and interpreting.',
    ),
  (c: Cast) =>
    stageCase(
      `${c.firm} sends its financial statements, with a short note on the results, to the bank that has lent it money.`,
      COMMUNICATE,
      [
        err(ANALYSE, 'Thought the note on the results makes this analysis.', 'The analysis was done earlier; sending the statements and the note to the bank passes the information to a user.', true),
        err(SUMMARISE, 'Thought sending the statements is part of preparing them.', 'The statements are finished; this step gets them to the people who need them.'),
        err(RECORD, 'Thought sending documents is a recording step.', 'Nothing is being entered in the books; information is being given to an outside user.'),
      ],
      'Passing the financial information to the people who use it, here a lender, is communicating.',
    ),
];

const judgeStage = byRules<string>([
  [/is not a transaction of the business/, IDENTIFY],
  [/in the journal, in the order of their dates/, RECORD],
  [/transfers every journal entry into separate accounts/, CLASSIFY],
  [/lists the ledger balances in a trial balance/, SUMMARISE],
  [/as a percentage of sales for each of the last three years/, ANALYSE],
  [/sends its financial statements, with a short note/, COMMUNICATE],
]);

export const mcqProcessStageTemplate = caseMcqTemplate({
  id: 'A01.mcq-process-stage',
  conceptId: 'c1',
  difficulty: 'easy',
  cases: stageCases,
  hints: ['The stages run: identify, record, classify, summarise, analyse and interpret, communicate.', 'Ask what has already been done and what is being done now.'],
  judge: judgeStage,
});

// ---------------------------------------------------------------- c1: true/false on meaning and objectives

const meaningItems = [
  (c: Cast) =>
    tf(
      `${c.owner} says that accounting for ${c.firm} goes beyond recording: it also classifies, summarises, analyses and interprets the firm’s financial information and communicates the results to the people who use it.`,
      true,
      'Accounting is the whole process of identifying, measuring, recording, classifying, summarising, analysing, interpreting and communicating financial information; recording is only one part of it.',
      'Thought accounting means only recording transactions.',
      'Recording is only the part called book-keeping; accounting carries on to summarise, interpret and communicate.',
    ),
  (c: Cast) =>
    tf(
      `The books of ${c.firm} should record every event that affects the business, including a strike threatened by its workers and the poor health of its manager.`,
      false,
      'Accounting records only transactions and events of a financial character that can be measured in money; a threatened strike or a manager’s health cannot be.',
      'Thought every event that affects a business is recorded in its books.',
      'Only events that can be expressed in money and are financial in character enter the books.',
    ),
  (c: Cast) =>
    tf(
      `One objective of keeping accounts for ${c.firm} is to work out its profit or loss for each accounting period.`,
      true,
      'Ascertaining the profit or loss of a period, through the Profit and Loss Account, is one of the main objectives of accounting.',
      'Thought working out profit is outside the purpose of accounting.',
      'Finding the result of the period’s operations is a central reason for keeping accounts.',
    ),
  (c: Cast) =>
    tf(
      `${c.owner} believes that the only objective of accounting for ${c.firm} is to keep a record of cash received and cash paid.`,
      false,
      'Accounting also aims to find the profit or loss, show the financial position, help protect the assets and give information to users; a cash record is only one part.',
      'Treated accounting as a cash diary.',
      'A cash record alone shows neither the result of the period nor the assets and liabilities of the business.',
    ),
  (c: Cast) =>
    tf(
      `Accounting is called the language of business because it communicates the financial information of a business such as ${c.firm} to the people who use it.`,
      true,
      'Like a language, accounting is a means of communication: it conveys the results and position of a business to its users.',
      'Thought the phrase refers only to the special words used in accounting.',
      'The phrase describes accounting’s role as the means by which a business tells users about its finances.',
    ),
  (c: Cast) =>
    tf(
      `Once the transactions of ${c.firm} are written in its books, the accounting process is complete; analysing the figures and passing them on to users lies outside accounting.`,
      false,
      'Analysing, interpreting and communicating the results are themselves stages of the accounting process, which does not stop at recording.',
      'Stopped the accounting process at recording.',
      'Recording is an early stage; the later stages turn the records into information users can act on.',
    ),
  (c: Cast) =>
    tf(
      `Proper accounting records help ${c.firm} protect its assets, because they show what the firm should hold, which can then be checked against what it actually holds.`,
      true,
      'Records of assets and of amounts owed allow physical checks against the books, so losses and misuse can be detected; protecting assets is an objective of accounting.',
      'Did not see safeguarding assets as an objective of accounting.',
      'Without records there is nothing to compare the cash, inventory and other assets against.',
    ),
  (c: Cast) =>
    tf(
      `Because accounting deals only in rupee amounts, the figures in the accounts of ${c.firm} never depend on anyone’s personal judgment.`,
      false,
      'Many figures depend on estimates and choices, such as the useful life of an asset, provisions and the method of valuing inventory, so personal judgment does affect them.',
      'Assumed that figures in rupees must be exact and objective.',
      'Being expressed in money does not remove the estimates and choices behind many amounts.',
    ),
];

const judgeMeaning = byRules<boolean>([
  [/goes beyond recording: it also classifies/, true],
  [/including a strike threatened by its workers/, false],
  [/One objective of keeping accounts .* is to work out its profit or loss/, true],
  [/the only objective of accounting .* is to keep a record of cash/, false],
  [/called the language of business because it communicates/, true],
  [/the accounting process is complete; analysing the figures/, false],
  [/help .* protect its assets, because they show what the firm should hold/, true],
  [/never depend on anyone’s personal judgment/, false],
]);

export const tfMeaningTemplate = tfTemplate({
  id: 'A01.tf-meaning',
  conceptId: 'c1',
  difficulty: 'easy',
  items: meaningItems,
  hints: ['Accounting runs from identifying transactions all the way to communicating results.', 'Only events that can be measured in money are recorded.'],
  judge: judgeMeaning,
});

// ---------------------------------------------------------------- c1: long answer on the limitations of financial statements

const LIMITATIONS: [string, string][] = [
  ['Historical cost', 'most assets are shown at cost, less depreciation, not at their current value, so the Balance Sheet does not show what the business would fetch or what it is worth.'],
  ['Money measurement', 'facts that cannot be measured in money, such as the skill of the staff, the loyalty of customers or the quality of management, are left out, however important they are.'],
  ['Estimates and judgment', 'figures such as depreciation, provisions and the value of inventory rest on estimates and on the policies chosen, so they are not exact and can differ between businesses.'],
  ['Changing price levels', 'the rupee is treated as if its value were stable, so amounts recorded in different years are added together although their purchasing power differs.'],
  ['Period and past focus', 'the statements report on a past period and split a continuing business into years, so the results are to some extent provisional and do not by themselves predict the future.'],
];

export const longLimitationsTemplate = longTemplate({
  id: 'A01.long-limitations',
  conceptId: 'c1',
  difficulty: 'complex',
  marks: 5,
  build: (c: Cast) => ({
    prompt: `${c.owner}, the owner of ${c.firm}, believes that the firm’s financial statements show exactly what the business is worth and everything that matters about it. Explain five limitations of financial statements that show why this belief is mistaken.`,
    steps: LIMITATIONS.map(([head, body]) => ({ text: `${head}: ${body}`, marks: 1 })),
    hints: ['Think about the basis on which assets are shown, and what cannot be put in rupees.', 'Think about estimates, inflation and the fact that the statements look back.'],
    working: 'One mark for each limitation explained: historical cost, money measurement, estimates and judgment, changing price levels, and the period and past focus.',
    explanation: `Financial statements are useful but limited: they show cost, not worth; they leave out what money cannot measure; they rest on estimates; they ignore changes in the value of money; and they look back at a past period. So they cannot show exactly what ${c.firm} is worth.`,
  }),
  check: (prompt) => (/Explain five limitations of financial statements/.test(prompt) ? LIMITATIONS.map(([head]) => new RegExp(`^${head}: `)) : undefined),
});

// ---------------------------------------------------------------- c2: users of accounting information

const LENDERS = 'Lenders, such as banks';
const INVESTORS = 'Investors, present and prospective';
const EMPLOYEES = 'Employees';
const SUPPLIERS = 'Suppliers who give credit';
const GOVERNMENT = 'Government and its agencies';
const CUSTOMERS = 'Customers';
const MANAGEMENT = 'Management';

const USER_ASK = 'Which user of accounting information is this most likely to be?';

const userCase = (text: string, correct: string, errors: McqCase['errors'], working: string): McqCase => ({
  text: `${text}\n\n${USER_ASK}`,
  correct,
  errors,
  working,
  explanation: `${correct}. ${working}`,
});

const userCases = [
  (c: Cast) =>
    userCase(
      `A user of the accounts of ${c.company} wants to know whether the company can pay interest on time and repay a five-year loan when it falls due.`,
      LENDERS,
      [
        err(SUPPLIERS, 'Mixed up a lender with a supplier.', 'Suppliers want to be paid for goods sold on credit; interest and repayment of a loan concern a lender.', true),
        err(INVESTORS, 'Thought anyone who puts money in is an investor.', 'Investors look at the return on their ownership and its risk, not at interest and loan repayment.'),
        err(MANAGEMENT, 'Thought only management cares about meeting obligations.', 'This user is outside the company and is owed money under a loan.'),
      ],
      'Ability to pay interest and repay the loan on time is what a lender looks for.',
    ),
  (c: Cast) =>
    userCase(
      `A user of the accounts of ${c.company} is deciding whether to buy its shares, and wants to judge the risk, the likely return and whether dividends will be paid.`,
      INVESTORS,
      [
        err(LENDERS, 'Thought any provider of funds is a lender.', 'A lender earns interest and wants repayment; a buyer of shares becomes an owner and looks at risk, return and dividends.', true),
        err(EMPLOYEES, 'Thought interest in profits points to employees.', 'Employees look at job security and pay; dividends go to the owners.'),
        err(GOVERNMENT, 'Thought only the government studies the profits.', 'The government looks at profits for tax and policy, not to decide whether to buy shares.'),
      ],
      'Judging risk and return before buying shares is the concern of present and prospective investors.',
    ),
  (c: Cast) =>
    userCase(
      `A user of the accounts of ${c.company} wants to know whether the company is stable and profitable enough to keep paying salaries and bonus and to provide retirement benefits.`,
      EMPLOYEES,
      [
        err(MANAGEMENT, 'Thought anyone working inside the company is management.', 'Management runs the company; job security, pay and retirement benefits are what employees look for.', true),
        err(INVESTORS, 'Thought interest in profitability points to investors.', 'Investors look at returns on their shares, not at salaries and retirement benefits.'),
        err(CUSTOMERS, 'Thought anyone relying on the company’s survival is a customer.', 'Customers care about continued supply, not about salaries and bonus.'),
      ],
      'Job security, pay, bonus and retirement benefits are the concern of employees.',
    ),
  (c: Cast) =>
    userCase(
      `A user of the accounts of ${c.firm} has sold goods to it on credit and wants to know whether the amounts owing will be paid on the due dates.`,
      SUPPLIERS,
      [
        err(LENDERS, 'Thought anyone owed money is a lender.', 'Credit for goods supplied is trade credit, given by a supplier; a lender advances money under a loan.', true),
        err(CUSTOMERS, 'Mixed up who sells to whom.', 'This user sells goods to the business, so it is a supplier, not a customer.'),
        err(INVESTORS, 'Thought anyone with money at stake is an investor.', 'An investor owns part of the business; a supplier is owed for goods.'),
      ],
      'A trade creditor who has sold goods on credit wants to know whether the business can pay on time: a supplier.',
    ),
  (c: Cast) =>
    userCase(
      `A user of the accounts of ${c.company} needs them to assess the taxes the company must pay and to collect statistics for national policy.`,
      GOVERNMENT,
      [
        err(LENDERS, 'Thought anyone collecting money from the company is a lender.', 'Taxes are levied by the government; a lender collects interest and repayment.', true),
        err(MANAGEMENT, 'Thought tax planning makes this management.', 'Assessing the tax due and framing national policy are done by the government and its agencies.'),
        err(INVESTORS, 'Thought an interest in profits points to investors.', 'Investors look at returns; tax assessment and national statistics are government functions.'),
      ],
      'Assessing taxes and framing policy is the government’s use of accounting information.',
    ),
  (c: Cast) =>
    userCase(
      `A user of the accounts of ${c.company} buys its products under a long-term contract and wants to be sure the company will continue to supply them.`,
      CUSTOMERS,
      [
        err(SUPPLIERS, 'Mixed up who sells to whom.', 'This user buys from the company, so it is a customer; a supplier sells to the company.', true),
        err(INVESTORS, 'Thought an interest in the company’s future points to investors.', 'Investors look at risk and return on their shares; continued supply is a customer’s concern.'),
        err(EMPLOYEES, 'Thought anyone who depends on the company’s survival is an employee.', 'Employees depend on it for jobs; this user depends on it for goods.'),
      ],
      'A buyer who depends on continued supply is a customer.',
    ),
  (c: Cast) =>
    userCase(
      `A user of the accounts of ${c.company} relies on them inside the company to plan, to control costs and to take day-to-day decisions.`,
      MANAGEMENT,
      [
        err(INVESTORS, 'Thought the owners take the day-to-day decisions.', 'In a company, the shareholders are outside the daily running; planning and control are done by management.', true),
        err(EMPLOYEES, 'Thought anyone working inside the company is just an employee.', 'Using accounts to plan and control is the role of management, an internal user.'),
        err(GOVERNMENT, 'Thought control of the company is a government function.', 'The government regulates from outside; planning and cost control happen inside the company.'),
      ],
      'Planning, controlling and day-to-day decision-making inside the business are the uses management makes of accounts.',
    ),
];

const judgeUser = byRules<string>([
  [/pay interest on time and repay a five-year loan/, LENDERS],
  [/is deciding whether to buy its shares/, INVESTORS],
  [/keep paying salaries and bonus/, EMPLOYEES],
  [/has sold goods to it on credit/, SUPPLIERS],
  [/assess the taxes the company must pay/, GOVERNMENT],
  [/buys its products under a long-term contract/, CUSTOMERS],
  [/inside the company to plan, to control costs/, MANAGEMENT],
]);

export const mcqUserNeedTemplate = caseMcqTemplate({
  id: 'A01.mcq-user-need',
  conceptId: 'c2',
  difficulty: 'easy',
  cases: userCases,
  hints: ['Ask what relationship the user has with the business: lender, owner, worker, seller, buyer, regulator or manager.', 'Each user looks for the information that bears on its own decision.'],
  judge: judgeUser,
});

// ---------------------------------------------------------------- c2: true/false on users

const usersItems = [
  (c: Cast) =>
    tf(
      `The bank that has lent money to ${c.firm} uses the firm’s accounts mainly to judge whether interest and the loan can be repaid on time.`,
      true,
      'Lenders are interested in the ability of the business to pay interest and repay the principal when due.',
      'Did not link lenders with repayment ability.',
      'A lender’s risk is non-payment, so the accounts are read for evidence of the ability to pay.',
    ),
  (c: Cast) =>
    tf(
      `Only ${c.owner}, as owner, has any use for the accounts of ${c.firm}; outsiders such as employees, suppliers or the government have none.`,
      false,
      'Many outsiders use accounting information: lenders, suppliers, customers, employees, investors, the government and the public each use it for their own decisions.',
      'Thought accounts are kept only for the owner.',
      'Each group dealing with the business relies on its accounts for a different decision.',
    ),
  (c: Cast) =>
    tf(
      `The management of ${c.company} is an internal user of its accounting information, while its lenders, suppliers, investors and the government are external users.`,
      true,
      'Users inside the business, such as management, are internal users; those outside it who deal with or regulate it are external users.',
      'Mixed up internal and external users.',
      'Internal or external depends on whether the user is inside the business running it.',
    ),
  (c: Cast) =>
    tf(
      `The suppliers who sell goods on credit to ${c.firm} are internal users of its accounting information.`,
      false,
      'Suppliers are outside the business, so they are external users; they look at whether the business can pay its dues on time.',
      'Thought regular dealings make a supplier an internal user.',
      'However close the dealings, a supplier is outside the business.',
    ),
  (c: Cast) =>
    tf(
      `The government uses the accounting information of ${c.company} to assess its taxes and to frame economic policy.`,
      true,
      'Tax assessment and policy-making both rely on the accounting information of businesses.',
      'Did not see the government as a user of accounts.',
      'Taxes such as income tax and GST are worked out from accounting records.',
    ),
  (c: Cast) =>
    tf(
      `People who are only thinking of buying shares in ${c.company} are not users of its accounting information, because they have not yet invested anything.`,
      false,
      'Prospective investors are users too: they study the accounts to decide whether to invest at all.',
      'Counted only present investors as users.',
      'The decision whether to invest is made before investing, from the accounts.',
    ),
  (c: Cast) =>
    tf(
      `A customer who buys from ${c.company} under a long-term contract may use its accounts to judge whether the company will continue to supply.`,
      true,
      'Customers with long-term dealings are interested in the continuance of the business that supplies them.',
      'Thought customers have no interest in a supplier’s accounts.',
      'A buyer who depends on regular supply needs the supplier to stay in business.',
    ),
  (c: Cast) =>
    tf(
      `The management of ${c.company} needs accounting information only once a year, when the financial statements are published.`,
      false,
      'Management uses accounting information throughout the year to plan, control and take day-to-day decisions, not just at the year-end.',
      'Treated the published statements as the only accounting information.',
      'Internal reports are prepared as often as management needs them.',
    ),
];

const judgeUsers = byRules<boolean>([
  [/uses the firm’s accounts mainly to judge whether interest and the loan/, true],
  [/as owner, has any use for the accounts/, false],
  [/is an internal user of its accounting information, while its lenders/, true],
  [/sell goods on credit to .* are internal users/, false],
  [/to assess its taxes and to frame economic policy/, true],
  [/only thinking of buying shares/, false],
  [/under a long-term contract may use its accounts/, true],
  [/needs accounting information only once a year/, false],
]);

export const tfUsersTemplate = tfTemplate({
  id: 'A01.tf-users',
  conceptId: 'c2',
  difficulty: 'medium',
  items: usersItems,
  hints: ['Internal users run the business; external users deal with it from outside.', 'Ask what decision each user is trying to make.'],
  judge: judgeUsers,
});

// ---------------------------------------------------------------- c3: sub-fields of accounting

const FINANCIAL = 'Financial accounting';
const COST = 'Cost accounting';
const MANAGEMENT_ACC = 'Management accounting';
const SOCIAL = 'Social responsibility accounting';
const HUMAN = 'Human resource accounting';

const FIELD_ASK = 'Which sub-field of accounting is this?';

const fieldCase = (text: string, correct: string, errors: McqCase['errors'], working: string): McqCase => ({
  text: `${text}\n\n${FIELD_ASK}`,
  correct,
  errors,
  working,
  explanation: `${correct}. ${working}`,
});

const fieldCases = [
  (c: Cast) =>
    fieldCase(
      `The accounts team of ${c.company} records the year’s transactions and prepares the Statement of Profit and Loss and the Balance Sheet for shareholders, lenders and other outsiders.`,
      FINANCIAL,
      [
        err(MANAGEMENT_ACC, 'Thought any report by the accounts team is management accounting.', 'Management accounting serves managers’ internal decisions; recording transactions and preparing the year’s statements for outsiders is financial accounting.', true),
        err(COST, 'Thought preparing profit statements means costing.', 'Cost accounting works out the cost of products and activities, not the year’s statements for outsiders.'),
        err(SOCIAL, 'Thought reporting to outsiders makes it social responsibility accounting.', 'Social responsibility accounting reports social costs and benefits, not the ordinary financial statements.'),
      ],
      'Recording transactions and preparing the periodic financial statements for owners and outsiders is financial accounting.',
    ),
  (c: Cast) =>
    fieldCase(
      `The accounts team of ${c.company} works out the cost of making one unit of each product and the cost of running each department of the factory.`,
      COST,
      [
        err(MANAGEMENT_ACC, 'Thought any internal figure work is management accounting.', 'Management accounting uses such data for decisions; finding the cost of each unit and department is cost accounting.', true),
        err(FINANCIAL, 'Thought costs belong to financial accounting.', 'Financial accounting reports total expenses for the period, not the cost of each unit or department.'),
        err(HUMAN, 'Thought department costs mean the cost of people.', 'Human resource accounting values the workforce; this is the cost of products and departments.'),
      ],
      'Ascertaining the cost of each product, process or department is cost accounting.',
    ),
  (c: Cast) =>
    fieldCase(
      `The accounts team of ${c.company} prepares budgets and reports that help its managers decide whether to make a part in-house or buy it from outside.`,
      MANAGEMENT_ACC,
      [
        err(COST, 'Thought any decision about costs is cost accounting.', 'Cost accounting supplies the cost data; using information to help managers plan and decide is management accounting.', true),
        err(FINANCIAL, 'Thought every report from the accounts team is financial accounting.', 'Financial accounting reports past results to outsiders; budgets and decision reports serve managers.'),
        err(SOCIAL, 'Thought a make-or-buy choice concerns society.', 'The decision is about the company’s own costs and benefits, not social ones.'),
      ],
      'Providing information to managers for planning, control and decisions such as make or buy is management accounting.',
    ),
  (c: Cast) =>
    fieldCase(
      `The accounts team of ${c.company} reports what the company spent on reducing pollution and the benefits its work brings to the local community.`,
      SOCIAL,
      [
        err(HUMAN, 'Mixed up social reporting with reporting on people.', 'Human resource accounting values the company’s workforce; costs and benefits to society at large are social responsibility accounting.', true),
        err(FINANCIAL, 'Thought anything in the annual report is financial accounting.', 'Financial accounting does not set out the social costs and benefits of the company’s work.'),
        err(COST, 'Thought any spending report is cost accounting.', 'Cost accounting costs products; this reports the company’s impact on society.'),
      ],
      'Measuring and reporting the social costs and benefits of a business is social responsibility accounting.',
    ),
  (c: Cast) =>
    fieldCase(
      `The accounts team of ${c.company} places a value on the skills and experience of its employees and reports the amount invested in training them.`,
      HUMAN,
      [
        err(SOCIAL, 'Thought anything about people is social responsibility accounting.', 'Social responsibility accounting reports costs and benefits to society; valuing the workforce as a resource is human resource accounting.', true),
        err(MANAGEMENT_ACC, 'Thought reports about staff are management accounting.', 'Management accounting helps managers decide; this measures the value of the people themselves.'),
        err(COST, 'Thought the cost of training makes this cost accounting.', 'Cost accounting finds the cost of products and departments, not the value of employees.'),
      ],
      'Identifying, measuring and reporting the value of the people in a business is human resource accounting.',
    ),
];

const judgeField = byRules<string>([
  [/records the year’s transactions and prepares the Statement of Profit and Loss/, FINANCIAL],
  [/works out the cost of making one unit of each product/, COST],
  [/prepares budgets and reports that help its managers decide/, MANAGEMENT_ACC],
  [/spent on reducing pollution/, SOCIAL],
  [/places a value on the skills and experience of its employees/, HUMAN],
]);

export const mcqSubfieldTemplate = caseMcqTemplate({
  id: 'A01.mcq-subfield',
  conceptId: 'c3',
  difficulty: 'medium',
  cases: fieldCases,
  hints: ['Ask who the information is for, and what it measures.', 'Outsiders get financial accounting; managers get management accounting.'],
  judge: judgeField,
});

// ---------------------------------------------------------------- c3: true/false on book-keeping and accounting

const bookItems = [
  (c: Cast) =>
    tf(
      `At ${c.firm}, book-keeping is concerned with recording the transactions, while accounting goes further and includes summarising, analysing and interpreting them.`,
      true,
      'Book-keeping is the recording stage; accounting includes book-keeping and goes on to summarise, analyse, interpret and communicate.',
      'Thought book-keeping and accounting are the same thing.',
      'Accounting begins where book-keeping ends and covers the later stages too.',
    ),
  (c: Cast) =>
    tf(
      `${c.owner} says that accounting is one part of book-keeping.`,
      false,
      'It is the other way round: book-keeping is one part of accounting, its recording stage.',
      'Reversed the relationship between book-keeping and accounting.',
      'Accounting is the wider process; book-keeping is the part of it that records.',
    ),
  (c: Cast) =>
    tf(
      `Without properly kept records, the accountant of ${c.firm} could not prepare reliable financial statements, because book-keeping is the base on which accounting is built.`,
      true,
      'Accounting works on the records produced by book-keeping; if the records are poor, the statements built on them are too.',
      'Thought accounting can do without book-keeping.',
      'The summarising and analysis stages need complete and accurate records to work on.',
    ),
  (c: Cast) =>
    tf(
      `At ${c.firm}, book-keeping calls for more analytical skill and judgment than accounting.`,
      false,
      'Book-keeping is largely routine recording; accounting needs greater analytical skill and judgment to summarise, analyse and interpret.',
      'Thought recording is the harder, more judgmental task.',
      'Interpreting results and choosing how to present them needs more judgment than routine recording.',
    ),
  (c: Cast) =>
    tf(
      `The financial accounting, cost accounting and management accounting done at ${c.company} are all sub-fields of accounting.`,
      true,
      'Financial, cost and management accounting, along with social responsibility and human resource accounting, are sub-fields of accounting.',
      'Did not see cost and management accounting as branches of accounting.',
      'Each sub-field applies accounting to a different purpose or group of users.',
    ),
  (c: Cast) =>
    tf(
      `At ${c.firm}, book-keeping ends with analysing and interpreting the financial statements.`,
      false,
      'Analysing and interpreting are stages of accounting; book-keeping stops at recording transactions and posting them to the ledger.',
      'Placed the analysis stage inside book-keeping.',
      'Book-keeping produces the records; analysing them is accounting work beyond it.',
    ),
  (c: Cast) =>
    tf(
      `The human resource accounting of ${c.company} tries to measure and report the value of the people working for it.`,
      true,
      'Human resource accounting identifies, measures and reports the investment in, and value of, the people in a business.',
      'Mixed up human resource accounting with payroll accounting.',
      'It treats the workforce as a resource with a value, not just as a salary cost.',
    ),
  (c: Cast) =>
    tf(
      `Social responsibility accounting at ${c.company} is just another name for its financial accounting.`,
      false,
      'Social responsibility accounting reports the social costs and benefits of the business, which financial accounting does not set out.',
      'Thought every report to outsiders is financial accounting.',
      'Social responsibility accounting measures the effect of the business on society, a different purpose.',
    ),
];

const judgeBook = byRules<boolean>([
  [/book-keeping is concerned with recording the transactions, while accounting goes further/, true],
  [/says that accounting is one part of book-keeping/, false],
  [/book-keeping is the base on which accounting is built/, true],
  [/book-keeping calls for more analytical skill and judgment than accounting/, false],
  [/are all sub-fields of accounting/, true],
  [/book-keeping ends with analysing and interpreting the financial statements/, false],
  [/tries to measure and report the value of the people/, true],
  [/is just another name for its financial accounting/, false],
]);

export const tfBookkeepingTemplate = tfTemplate({
  id: 'A01.tf-bookkeeping',
  conceptId: 'c3',
  difficulty: 'easy',
  items: bookItems,
  hints: ['Book-keeping records; accounting records and then summarises, analyses, interprets and communicates.', 'Each sub-field serves a different purpose.'],
  judge: judgeBook,
});

// ---------------------------------------------------------------- c3: long answer distinguishing book-keeping and accounting

const BASES: [string, string][] = [
  ['Scope', 'book-keeping covers identifying, recording and posting transactions; accounting includes book-keeping and also summarises, analyses, interprets and communicates the results.'],
  ['Stage', 'book-keeping is the first, primary stage; accounting begins where book-keeping ends and builds on its records.'],
  ['Skill', 'book-keeping is largely routine and clerical; accounting needs analytical skill and judgment.'],
  ['Objective', 'book-keeping aims to keep a complete and systematic record of transactions; accounting aims to find the results and financial position and give users information for decisions.'],
  ['Who does the work', 'book-keeping is usually done by junior staff; accounting is done by senior staff with wider knowledge of accounting.'],
];

const baseWord = (name: string) => name.toLowerCase();

export const longBookkeepingTemplate = longTemplate({
  id: 'A01.long-bookkeeping-vs-accounting',
  conceptId: 'c3',
  difficulty: 'medium',
  marks: 4,
  build: (c: Cast, rng: Rng) => {
    const chosen = rng.shuffle(BASES).slice(0, 4);
    const names = chosen.map(([n]) => baseWord(n));
    return {
      prompt: `${c.other} has just joined ${c.firm} and thinks book-keeping and accounting are the same thing. Distinguish between book-keeping and accounting on these four bases, in this order: ${names.slice(0, 3).join(', ')} and ${names[3]}.`,
      steps: chosen.map(([head, body]) => ({ text: `${head}: ${body}`, marks: 1 })),
      hints: ['Book-keeping records; accounting goes on to summarise, analyse, interpret and communicate.', 'One mark for each basis, answered for both sides.'],
      working: 'Take each basis in the order asked, and say what book-keeping does and what accounting does on it.',
      explanation: `Book-keeping is the recording part of accounting; accounting is the wider process. ${poss(c.firm)} records come from book-keeping, and accounting turns them into information for users.`,
    };
  },
  check: (prompt) => {
    const list = /on these four bases, in this order: (.+)\.$/.exec(prompt)?.[1];
    if (list === undefined) return undefined;
    const names = list.split(/, | and /);
    const heads = names.map((n) => BASES.find(([h]) => baseWord(h) === n)?.[0]);
    if (heads.length !== 4 || heads.some((h) => h === undefined)) return undefined;
    return heads.map((h) => new RegExp(`^${h}: book-keeping`));
  },
});

export const basicsTemplates: Template[] = [
  mcqProcessStageTemplate,
  tfMeaningTemplate,
  longLimitationsTemplate,
  mcqUserNeedTemplate,
  tfUsersTemplate,
  mcqSubfieldTemplate,
  tfBookkeepingTemplate,
  longBookkeepingTemplate,
] as Template[];
