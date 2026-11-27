/**
 * E16 FRBM templates (c8): the Fiscal Responsibility and Budget Management Act, 2003 taught as a
 * mechanism: rules for reducing the deficits (the revenue deficit target belongs to the Act as first
 * passed and is always stated so: the 2018 amendments dropped it), limits on borrowing from the central bank,
 * transparency statements, periodic review and an escape clause. No target figure is printed: a
 * target is a dated fact, and none is needed to answer.
 */
import type { TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { err, fixedMcqTemplate, fixedTfTemplate, type FixedMcq, type FixedTf } from './E16.shared';

const ACT = 'Fiscal Responsibility and Budget Management (FRBM) Act, 2003';

// ---------------------------------------------------------------- easy: what the Act does

export const FRBM_BASICS: FixedMcq[] = [
  {
    prompt: `What is the main purpose of the ${ACT}?`,
    correct: 'To bring discipline to the central government’s finances through rules for reducing deficits and debt, with greater transparency.',
    wrong: [
      err('To fix the tax rates the government may charge each year.', 'Thought the Act sets tax rates.', 'Tax rates are set each year through the Finance Bill; the Act sets rules for deficits and debt.', true),
      err('To let the government borrow without limit from the Reserve Bank of India.', 'Got the Act’s stance on borrowing the wrong way round.', 'The Act restricts borrowing from the Reserve Bank of India.'),
      err('To hand the preparation of the budget over to Parliament.', 'Confused fiscal rules with the budget process.', 'The government still prepares the budget; the Act binds it to fiscal targets and reporting.'),
    ],
    working: 'The Act is a fiscal rule: it commits the government to lower deficits and debt and to report its fiscal plans openly.',
    explanation: 'The FRBM Act institutionalises fiscal discipline through deficit and debt rules and transparency requirements.',
  },
  {
    prompt: `When it was first passed, which deficits did the ${ACT} set out to reduce?`,
    correct: 'The fiscal deficit, to a target level, and the revenue deficit, which it aimed to eliminate.',
    wrong: [
      err('Only the primary deficit, which it aimed to turn into a large surplus.', 'Picked the wrong measure of the deficit.', 'As passed, the Act framed its targets in terms of the fiscal deficit and the revenue deficit.', true),
      err('Only the trade deficit with other countries.', 'Confused the budget deficit with the external deficit.', 'The Act is about the government’s budget, not the country’s trade.'),
      err('Only the deficits of the state governments.', 'Thought the central Act binds the states.', 'The Act binds the central government; the states have fiscal responsibility laws of their own.'),
    ],
    working: 'As passed in 2003, the Act targeted a lower fiscal deficit and the elimination of the revenue deficit, so that borrowing would pay for investment rather than current spending.',
    explanation: 'The two original targets were the fiscal deficit (to be cut to a target level) and the revenue deficit (to be eliminated). Amendments in 2018 later added a ceiling on debt, kept the fiscal deficit as the operational target and dropped the revenue deficit target.',
  },
  {
    prompt: `Under the ${ACT}, what must the government lay before Parliament along with the budget?`,
    correct: 'Statements of its medium-term fiscal policy, its fiscal policy strategy and the macroeconomic framework.',
    wrong: [
      err('The audited accounts of the previous year.', 'Confused fiscal policy statements with audited accounts.', 'Audited accounts come later, after audit by the Comptroller and Auditor General; the Act requires forward-looking policy statements.', true),
      err('A list of the tax owed by every taxpayer.', 'Thought transparency means publishing taxpayers’ details.', 'The statements cover the government’s own targets and strategy, not individual taxpayers.'),
      err('The monetary policy statement of the Reserve Bank of India.', 'Confused fiscal and monetary policy statements.', 'Monetary policy statements come from the central bank; the FRBM statements are the government’s own.'),
    ],
    working: 'The statements set out fiscal targets for the coming years, the strategy to meet them and the assumptions about the economy behind them.',
    explanation: 'These statements make fiscal plans open, so Parliament and the public can judge the government against them.',
  },
  {
    prompt: `How does the ${ACT} treat borrowing by the central government from the Reserve Bank of India?`,
    correct: 'It restricts such borrowing, apart from temporary ways and means advances to cover short gaps.',
    wrong: [
      err('It requires the whole deficit to be financed by the Reserve Bank of India.', 'Got the Act’s stance on central bank finance the wrong way round.', 'Financing deficits with central bank money fuels inflation; the Act limits it.', true),
      err('It lets the Reserve Bank of India set the government’s tax rates.', 'Confused the roles of the government and the central bank.', 'Tax rates are set by Parliament through the Finance Bill.'),
      err('It says nothing about how the deficit is financed.', 'Overlooked the Act’s borrowing rules.', 'Limiting borrowing from the central bank is one of the Act’s main provisions.'),
    ],
    working: 'Borrowing from the central bank creates new money; the Act limits it to temporary advances that bridge short gaps.',
    explanation: 'By keeping the government from financing deficits with central bank money, the Act guards against inflation.',
  },
  {
    prompt: 'Why does a fiscal rule such as the FRBM Act set targets for deficits instead of leaving them to each year’s budget?',
    correct: 'A binding rule makes deficit reduction credible and protects future generations from an ever-rising debt burden.',
    wrong: [
      err('Because deficits never matter for the economy.', 'Thought deficits are harmless.', 'Persistent deficits pile up debt and interest costs; that is why a rule is needed.', true),
      err('Because a rule lets the government spend more each year without any limit.', 'Got the purpose of a rule the wrong way round.', 'A fiscal rule limits deficits; it does not remove limits.'),
      err('Because a fixed rule removes the need for an annual budget.', 'Thought the rule replaces the budget.', 'The budget is still presented each year; the rule guides the deficit it plans.'),
    ],
    working: 'Left to yearly choices, deficits tend to persist; a rule binds future budgets and gives lenders and voters a yardstick.',
    explanation: 'Fiscal rules add credibility and fairness between generations by tying budgets to declared targets.',
  },
];

export const frbmBasicsTemplate = fixedMcqTemplate({
  name: 'frbm-basics',
  version: 2,
  conceptId: 'c8',
  difficulty: 'easy',
  items: FRBM_BASICS,
  hint: 'The Act is a set of rules for deficits, debt and openness; ask which option fits that purpose.',
});

// ---------------------------------------------------------------- complex: the Act at work

export const FRBM_SCENARIOS: FixedMcq[] = [
  {
    prompt: 'A severe national calamity forces the government to spend far more than planned, and the fiscal deficit overshoots its FRBM target. What does the FRBM framework allow?',
    correct: 'The target may be exceeded on such specified grounds, with the reasons explained to Parliament.',
    wrong: [
      err('Nothing: the target can never be exceeded, whatever happens.', 'Overlooked the escape clause.', 'The Act allows deviation on specified grounds such as national security or a national calamity.', true),
      err('The government may ignore the targets for good from then on.', 'Thought one overshoot cancels the rule.', 'The deviation is limited to the grounds stated, and the path back to the targets must be explained.'),
      err('The Reserve Bank of India must pay for all the extra spending.', 'Thought a calamity removes the limit on central bank finance.', 'The escape clause relaxes the deficit target; it does not turn the central bank into the government’s financier.'),
    ],
    working: 'The escape clause lets the government deviate from the targets on specified grounds, provided it explains the deviation to Parliament.',
    explanation: 'A fiscal rule needs flexibility for shocks; the escape clause provides it while keeping the government accountable.',
  },
  {
    prompt: 'Midway through the year, the government’s receipts fall well short of the budget estimates. What does the FRBM framework expect the government to do?',
    correct: 'Review receipts and expenditure, take corrective measures and report them to Parliament.',
    wrong: [
      err('Wait for the next budget and do nothing in the meantime.', 'Overlooked the review within the year.', 'The Act requires periodic review of receipts and expenditure during the year and corrective action.', true),
      err('Borrow the shortfall directly from the Reserve Bank of India without limit.', 'Ignored the limit on central bank borrowing.', 'The Act restricts borrowing from the Reserve Bank of India.'),
      err('Stop reporting its accounts to Parliament until the year ends.', 'Got the transparency rules the wrong way round.', 'The Act requires more reporting to Parliament, not less.'),
    ],
    working: 'Periodic reviews catch shortfalls during the year, so the government can correct course and keep Parliament informed.',
    explanation: 'Review within the year and corrective action are part of how the Act enforces its targets.',
  },
  {
    prompt: 'A government meets its fiscal deficit target only by cutting capital expenditure, while revenue expenditure keeps growing. Why is this a poor way of meeting the target?',
    correct: 'The target is met, but the revenue deficit persists and public investment that supports future growth is lost.',
    wrong: [
      err('It is the best way, because capital expenditure adds nothing to the economy.', 'Undervalued capital expenditure.', 'Capital expenditure builds assets that raise future output; it is current spending that fiscal discipline should squeeze.', true),
      err('It cannot work, because capital expenditure is not part of the fiscal deficit.', 'Left capital expenditure out of the fiscal deficit.', 'The fiscal deficit is total expenditure, capital included, less non-debt receipts.'),
      err('It widens the fiscal deficit.', 'Got the effect of a spending cut wrong.', 'Cutting any expenditure lowers the fiscal deficit; the problem is what kind of spending is cut.'),
    ],
    working: 'Fiscal discipline is meant to make borrowing pay for investment rather than current spending; cutting investment instead defeats that aim.',
    explanation: 'Meeting the fiscal deficit target by cutting capital expenditure keeps the number but loses the purpose of the rule.',
  },
  {
    prompt: 'As first passed, the FRBM Act aimed to eliminate the revenue deficit. Why is a revenue deficit seen as worse than borrowing that pays for investment?',
    correct: 'Borrowing to cover a revenue deficit pays for current spending, creating debt with no asset to help service it.',
    wrong: [
      err('Because a revenue deficit is always larger than the fiscal deficit.', 'Misread how the deficits are related.', 'The revenue deficit is usually a part of the fiscal deficit, not larger than it.', true),
      err('Because a revenue deficit is met from taxes, not borrowing.', 'Misread what a revenue deficit means.', 'A revenue deficit means revenue receipts fall short of revenue spending, so the gap is borrowed.'),
      err('Because a revenue deficit creates assets that lose value.', 'Thought revenue expenditure creates assets.', 'Revenue expenditure creates no asset; that is the problem.'),
    ],
    working: 'A revenue deficit means borrowing for consumption; future taxpayers inherit the debt without an asset that earns income.',
    explanation: 'That is why the Act, as first passed, treated eliminating the revenue deficit as a target in its own right.',
  },
  {
    prompt: 'Why does the FRBM Act require statements on medium-term fiscal policy to be laid with every budget?',
    correct: 'So the government states its fiscal targets for the coming years, and Parliament and the public can hold it to them.',
    wrong: [
      err('To replace the annual budget with a plan made once every few years.', 'Thought the statements replace the budget.', 'The budget is still presented every year; the statements add a medium-term view.', true),
      err('To keep fiscal plans secret until the year ends.', 'Got the purpose of the statements the wrong way round.', 'The statements are laid before Parliament precisely to make plans public.'),
      err('To set the interest rates on government bonds.', 'Thought the statements fix bond rates.', 'Interest rates on bonds are set in the market when the bonds are sold.'),
    ],
    working: 'Medium-term statements turn one-year budgets into a declared path that can be checked year after year.',
    explanation: 'Transparency is one of the Act’s main tools for enforcing fiscal discipline.',
  },
];

export const frbmScenarioTemplate = fixedMcqTemplate({
  name: 'frbm-at-work',
  version: 2,
  conceptId: 'c8',
  difficulty: 'complex',
  items: FRBM_SCENARIOS,
  hint: 'The Act sets targets, limits central bank finance, requires statements and reviews, and allows deviation only on specified grounds.',
});

// ---------------------------------------------------------------- complex: true or false on the Act

export const FRBM_FACTS: FixedTf[] = [
  {
    statement: 'The FRBM Act lets the government exceed its deficit targets on specified grounds such as national security or a national calamity.',
    answer: true,
    reason: 'An escape clause allows such deviations, provided the government explains them to Parliament.',
    mistake: 'Thought the targets can never be exceeded.',
    why: 'A fiscal rule needs room for serious shocks; the escape clause provides it.',
  },
  {
    statement: 'The FRBM Act gives the central government unlimited access to borrowing from the Reserve Bank of India.',
    answer: false,
    reason: 'The Act restricts such borrowing, apart from temporary ways and means advances.',
    mistake: 'Got the Act’s stance on central bank finance the wrong way round.',
    why: 'Financing deficits with central bank money fuels inflation, which the Act guards against.',
  },
  {
    statement: 'As first passed in 2003, the FRBM Act aimed to eliminate the revenue deficit.',
    answer: true,
    reason: 'The original Act set a target to eliminate the revenue deficit, so that borrowing would pay for investment rather than current spending; amendments in 2018 later dropped that target.',
    mistake: 'Thought the Act only ever targeted the fiscal deficit.',
    why: 'As passed, the Act had a target for the revenue deficit as well as the fiscal deficit.',
  },
  {
    statement: 'Cutting capital expenditure is the only way to meet an FRBM fiscal deficit target.',
    answer: false,
    reason: 'The target can also be met by raising revenue or cutting revenue expenditure, and cutting revenue expenditure narrows the revenue deficit as well.',
    mistake: 'Thought only capital spending can be cut.',
    why: 'The fiscal deficit falls when any expenditure falls or any non-debt receipt rises.',
  },
  {
    statement: 'Laying fiscal policy statements before Parliament under the FRBM Act makes the government’s finances more transparent.',
    answer: true,
    reason: 'The statements set out targets, strategy and assumptions, so the government can be judged against them.',
    mistake: 'Underrated the transparency provisions.',
    why: 'Openness about targets is one of the main ways the Act enforces discipline.',
  },
  {
    statement: 'The FRBM Act fixes the tax rates the government must charge.',
    answer: false,
    reason: 'Tax rates are set through the Finance Bill each year; the Act sets rules for deficits, debt and reporting.',
    mistake: 'Thought the Act sets tax rates.',
    why: 'The Act governs the overall deficit and debt, not individual taxes.',
  },
];

export const tfFrbmTemplate: Template<TfQuestion> = fixedTfTemplate({
  name: 'tf-frbm',
  version: 2,
  conceptId: 'c8',
  difficulty: 'complex',
  list: FRBM_FACTS,
  hint: 'Recall the Act’s parts: deficit targets, limits on central bank borrowing, statements, reviews and an escape clause.',
});
