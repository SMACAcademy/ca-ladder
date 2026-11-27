/**
 * E16 term banks added on comparison with the current material: the funds and devices of the
 * budget process (c1) and the lags that limit discretionary fiscal policy (c5). Both use the topic's
 * shared term template, so each question asks for a term from its meaning or the reverse.
 */
import { termTemplate, type Term } from './E16.shared';

export const FUND_TERMS: Term[] = [
  {
    term: 'Consolidated Fund of India',
    definition: 'The fund into which the government’s revenues, the loans it raises and the repayments of loans it has given are credited, and from which money is spent only as Parliament appropriates.',
    confused: 'Contingency Fund of India',
  },
  {
    term: 'Contingency Fund of India',
    definition: 'A fund at the disposal of the President for advances to meet urgent, unforeseen spending before Parliament approves it; the advances are later made good from the main fund.',
    confused: 'Consolidated Fund of India',
  },
  {
    term: 'Public Account',
    definition: 'The account for money the government holds as a banker, such as provident funds and small savings, which belongs to the depositors and is paid out without a vote of Parliament.',
    confused: 'Consolidated Fund of India',
  },
  {
    term: 'Guillotine',
    definition: 'When the time set aside for debating spending demands runs out, every demand not yet voted on is put to the vote at once, debated or not.',
    confused: 'Outcome budget',
  },
  {
    term: 'Outcome budget',
    definition: 'A report card that sets what each scheme achieved in the year, in outputs and results, against the money given to it.',
    confused: 'Guillotine',
  },
];

export const fundTermTemplate = termTemplate({
  name: 'budget-funds-and-devices',
  conceptId: 'c1',
  difficulty: 'easy',
  terms: FUND_TERMS,
  noun: 'budget term',
  hint: 'The main fund takes in revenue and loans; the emergency fund lends ahead of approval; the account for deposits holds money that is not the government’s own.',
});

export const LAG_TERMS: Term[] = [
  {
    term: 'Recognition lag',
    definition: 'The delay before the government sees that the economy needs a change of policy, because data arrive late and are hard to read.',
    confused: 'Decision lag',
  },
  {
    term: 'Decision lag',
    definition: 'The delay while the government weighs the possible measures and chooses one, after the need for action has been seen.',
    confused: 'Implementation lag',
  },
  {
    term: 'Implementation lag',
    definition: 'The delay in passing the laws and getting the chosen measure working through the administration.',
    confused: 'Impact lag',
  },
  {
    term: 'Impact lag',
    definition: 'The delay between a measure coming into force and its results showing in output, jobs and prices.',
    confused: 'Implementation lag',
  },
];

export const lagTermTemplate = termTemplate({
  name: 'fiscal-policy-lag',
  conceptId: 'c5',
  difficulty: 'easy',
  terms: LAG_TERMS,
  noun: 'lag in fiscal policy',
  hint: 'Put the stages in order: seeing the problem, choosing a measure, putting it into effect, and waiting for results.',
});
