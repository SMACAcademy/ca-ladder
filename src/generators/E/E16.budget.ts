/**
 * E16 budget process templates (c1): the terms of the budget (annual financial statement, revenue
 * and capital budgets, demands for grants, the Appropriation and Finance Bills, vote on account,
 * charged expenditure, supplementary grants, cut motions, balanced, surplus and deficit budgets)
 * and the situations in which each is used. Procedure is taught as it works; no dates are printed.
 */
import type { TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { categoryTemplate, fixedTfTemplate, termTemplate, type Category, type FixedTf, type Term } from './E16.shared';

// ---------------------------------------------------------------- easy: budget terms

export const BUDGET_TERMS: Term[] = [
  {
    term: 'Annual financial statement',
    definition: 'The statement of the estimated receipts and expenditure of the government for the coming financial year, which the Constitution requires to be laid before Parliament.',
    confused: 'Demands for grants',
  },
  {
    term: 'Revenue budget',
    definition: 'The part of the budget that shows revenue receipts and the revenue expenditure met from them.',
    confused: 'Capital budget',
  },
  {
    term: 'Capital budget',
    definition: 'The part of the budget that shows capital receipts, such as borrowings, and capital expenditure, such as loans given and assets built.',
    confused: 'Revenue budget',
  },
  {
    term: 'Demands for grants',
    definition: 'The estimates of voted expenditure, ministry by ministry, that the Lok Sabha is asked to approve.',
    confused: 'Appropriation Bill',
  },
  {
    term: 'Appropriation Bill',
    definition: 'The Bill that authorises the government to withdraw the approved amounts from the Consolidated Fund of India.',
    confused: 'Finance Bill',
  },
  {
    term: 'Finance Bill',
    definition: 'The Bill that gives legal effect to the government’s tax proposals for the coming year.',
    confused: 'Appropriation Bill',
  },
  {
    term: 'Vote on account',
    definition: 'An approval by the Lok Sabha that lets the government draw money for part of the year until the full budget is passed.',
    confused: 'Supplementary grant',
  },
  {
    term: 'Charged expenditure',
    definition: 'Expenditure that Parliament may discuss but does not vote on, such as interest on public debt and the salaries of judges of the Supreme Court.',
    confused: 'Demands for grants',
  },
  {
    term: 'Supplementary grant',
    definition: 'An extra grant sought during the year when the amount approved for a service proves too little.',
    confused: 'Vote on account',
  },
  {
    term: 'Cut motion',
    definition: 'A motion moved in the Lok Sabha to reduce the amount of a demand for grant.',
    confused: 'Demands for grants',
  },
  {
    term: 'Deficit budget',
    definition: 'A budget in which estimated expenditure is more than estimated receipts.',
    confused: 'Surplus budget',
  },
  {
    term: 'Surplus budget',
    definition: 'A budget in which estimated receipts are more than estimated expenditure.',
    confused: 'Deficit budget',
  },
  {
    term: 'Balanced budget',
    definition: 'A budget in which estimated receipts equal estimated expenditure.',
    confused: 'Surplus budget',
  },
];

export const budgetTermTemplate = termTemplate({
  name: 'budget-term',
  conceptId: 'c1',
  difficulty: 'easy',
  terms: BUDGET_TERMS,
  noun: 'budget term',
  hint: 'Ask what the term does: shows estimates, approves spending, authorises withdrawal, or gives effect to taxes.',
});

// ---------------------------------------------------------------- medium: which step of the process

export const BUDGET_STEPS: Category[] = [
  {
    name: 'Vote on account',
    meaning: 'Parliament lets the government draw money for part of the year until the full budget is passed.',
    confused: 'Supplementary grant',
    scenes: [
      'A general election is due, and there is no time for Parliament to pass the full budget before the financial year begins. Parliament allows the government to draw funds for the first few months.',
      'The full budget will not be passed until the middle of the first quarter, so Parliament approves a sum to keep the ministries running from the start of the year until then.',
    ],
  },
  {
    name: 'Supplementary grant',
    meaning: 'An extra amount is sought during the year when the sum approved for a service proves too little.',
    confused: 'Vote on account',
    scenes: [
      'Midway through the year, floods force the government to spend far more on relief than Parliament approved, so it asks Parliament for an additional amount.',
      'The fertiliser subsidy approved for the year runs out by December because prices rose, and the ministry seeks more money for the rest of the year.',
    ],
  },
  {
    name: 'Cut motion',
    meaning: 'A member moves to reduce the amount of a demand for grant, to show disapproval or press for economy.',
    confused: 'Demands for grants',
    scenes: [
      'Members who disagree with a ministry’s policy move in the Lok Sabha that its demand be reduced, to record their disapproval.',
      'During the voting on demands, a member proposes that a ministry’s grant be reduced by a stated amount, arguing that it can be spent more economically.',
    ],
  },
  {
    name: 'Charged expenditure',
    meaning: 'Expenditure that Parliament may discuss but does not vote on.',
    confused: 'Demands for grants',
    scenes: [
      'The interest due on the government’s debt is discussed in Parliament, but no vote is taken on it.',
      'The salaries of the judges of the Supreme Court are paid without any vote of the Lok Sabha.',
    ],
  },
  {
    name: 'Finance Bill',
    meaning: 'The Bill that gives legal effect to the government’s tax proposals.',
    confused: 'Appropriation Bill',
    scenes: [
      'The Finance Minister proposes a higher customs duty on imported gold, and the change needs a law passed by Parliament before it can be collected.',
      'A cut in income tax rates announced in the budget speech is given legal effect by Parliament.',
    ],
  },
  {
    name: 'Appropriation Bill',
    meaning: 'The Bill that authorises withdrawal of the approved amounts from the Consolidated Fund of India.',
    confused: 'Finance Bill',
    scenes: [
      'After the Lok Sabha has voted all the demands, a Bill is passed so that the government can take the money out of the Consolidated Fund of India.',
      'Even with every demand voted, not a rupee can leave the Consolidated Fund of India until one more law is passed covering the voted and charged amounts.',
    ],
  },
  {
    name: 'Demands for grants',
    meaning: 'The estimates of voted expenditure, ministry by ministry, that the Lok Sabha approves, reduces or rejects.',
    confused: 'Appropriation Bill',
    scenes: [
      'The Lok Sabha takes up the spending estimates of the Ministry of Health and votes on them.',
      'Each ministry’s estimates of the expenditure that needs a vote are put before the Lok Sabha for approval.',
    ],
  },
];

export const budgetStepTemplate = categoryTemplate({
  name: 'budget-step',
  conceptId: 'c1',
  difficulty: 'medium',
  categories: BUDGET_STEPS,
  ask: 'Which part of the budget process is this?',
  hint: 'Ask what is happening: approving spending, authorising withdrawal, changing taxes, adding money in the year, or bridging time.',
});

// ---------------------------------------------------------------- easy: true or false on the budget process

export const BUDGET_FACTS: FixedTf[] = [
  {
    statement: 'A vote on account lets the government draw money for part of the year until the full budget is passed.',
    answer: true,
    reason: 'It keeps the government running when the full budget cannot be passed before the year begins.',
    mistake: 'Confused a vote on account with a supplementary grant.',
    why: 'A supplementary grant adds money during the year; a vote on account bridges the time until the budget is passed.',
  },
  {
    statement: 'Charged expenditure is voted on by the Lok Sabha like any other demand for grant.',
    answer: false,
    reason: 'Charged expenditure, such as interest on public debt, may be discussed in Parliament but is not put to the vote.',
    mistake: 'Thought every item of spending needs a vote.',
    why: 'Some spending is charged on the Consolidated Fund of India and is paid without a vote.',
  },
  {
    statement: 'The Finance Bill authorises the government to withdraw money from the Consolidated Fund of India.',
    answer: false,
    reason: 'That is the Appropriation Bill; the Finance Bill gives legal effect to the tax proposals.',
    mistake: 'Mixed up the Finance Bill and the Appropriation Bill.',
    why: 'One Bill covers spending (appropriation), the other covers taxes (finance).',
  },
  {
    statement: 'The capital budget shows capital receipts, such as borrowings, and capital expenditure, such as loans given.',
    answer: true,
    reason: 'Items that change the government’s assets or liabilities are shown in the capital budget.',
    mistake: 'Thought borrowings belong to the revenue budget.',
    why: 'Borrowing creates a liability, so it is a capital receipt in the capital budget.',
  },
  {
    statement: 'In a deficit budget, estimated expenditure is more than estimated receipts.',
    answer: true,
    reason: 'A deficit budget plans to spend more than it expects to receive; the gap is met by borrowing.',
    mistake: 'Confused a deficit budget with a surplus budget.',
    why: 'In a surplus budget receipts exceed expenditure; in a deficit budget it is the other way round.',
  },
  {
    statement: 'Demands for grants are voted on only by the Lok Sabha.',
    answer: true,
    reason: 'The Rajya Sabha may discuss the budget but the power to vote demands for grants rests with the Lok Sabha.',
    mistake: 'Thought both Houses vote on the demands.',
    why: 'Voting on demands for grants is a power of the Lok Sabha alone.',
  },
  {
    statement: 'A supplementary grant is sought before the financial year begins.',
    answer: false,
    reason: 'A supplementary grant is sought during the year, when the amount approved for a service proves too little.',
    mistake: 'Confused a supplementary grant with a vote on account.',
    why: 'A vote on account covers the start of the year; a supplementary grant tops up an approved amount later.',
  },
  {
    statement: 'The budget is a statement of the estimated receipts and expenditure of the government for the coming financial year.',
    answer: true,
    reason: 'The annual financial statement sets out the estimates for the year ahead, not the accounts of a past year.',
    mistake: 'Thought the budget reports actual figures of the year gone by.',
    why: 'The budget is a plan of estimates; actual figures come later in the accounts.',
  },
  {
    statement: 'A cut motion is a motion to increase the amount of a demand for grant.',
    answer: false,
    reason: 'A cut motion seeks to reduce a demand, to show disapproval of a policy or to press for economy.',
    mistake: 'Misread what a cut motion does.',
    why: 'As the name says, a cut motion proposes a cut in the amount demanded.',
  },
];

export const tfBudgetTemplate: Template<TfQuestion> = fixedTfTemplate({
  name: 'tf-budget-process',
  conceptId: 'c1',
  difficulty: 'easy',
  list: BUDGET_FACTS,
  hint: 'Recall what each step of the budget process does and which House does it.',
});
