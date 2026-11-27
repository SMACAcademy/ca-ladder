/**
 * E16 public debt templates (c4): the kinds of public debt and its instruments, ways of redeeming
 * it, its burden (internal and external), and the aims of debt management. Taught as mechanisms;
 * no debt figure is printed.
 */
import type { TfQuestion } from '@/content/types';
import type { Template } from '../api';
import { err, fixedMcqTemplate, fixedTfTemplate, termTemplate, type FixedMcq, type FixedTf, type Term } from './E16.shared';

// ---------------------------------------------------------------- easy: debt terms

export const DEBT_TERMS: Term[] = [
  {
    term: 'Internal debt',
    definition: 'Loans the government raises from lenders within the country, such as banks, firms and households.',
    confused: 'External debt',
  },
  {
    term: 'External debt',
    definition: 'Loans the government raises from foreign governments, international institutions and other lenders abroad.',
    confused: 'Internal debt',
  },
  {
    term: 'Treasury bills',
    definition: 'Short-term government securities, repayable within a year, issued at a discount and repaid at face value.',
    confused: 'Dated securities',
  },
  {
    term: 'Dated securities',
    definition: 'Long-term government bonds with a fixed date of repayment, on which interest is paid at set intervals.',
    confused: 'Treasury bills',
  },
  {
    term: 'Ways and means advances',
    definition: 'Temporary advances from the Reserve Bank of India that cover short gaps between the government’s receipts and payments.',
    confused: 'Treasury bills',
  },
  {
    term: 'Debt servicing',
    definition: 'Paying the interest on debt and repaying the principal as it falls due.',
    confused: 'Sinking fund',
  },
  {
    term: 'Sinking fund',
    definition: 'A fund into which the government sets aside money every year so that a loan can be repaid when it matures.',
    confused: 'Refunding',
  },
  {
    term: 'Conversion of debt',
    definition: 'Replacing old loans with new ones that carry a lower rate of interest, to cut the interest burden.',
    confused: 'Refunding',
  },
  {
    term: 'Refunding',
    definition: 'Raising fresh loans to repay loans that are maturing.',
    confused: 'Conversion of debt',
  },
];

export const debtTermTemplate = termTemplate({
  name: 'debt-term',
  conceptId: 'c4',
  difficulty: 'easy',
  terms: DEBT_TERMS,
  noun: 'public debt term',
  hint: 'Ask who lends, for how long, and whether the term is about raising, servicing or repaying debt.',
});

// ---------------------------------------------------------------- medium: burden and management of debt

export const DEBT_ITEMS: FixedMcq[] = [
  {
    prompt: 'A government repays a loan it had taken from a foreign government. What does this mean for the country as a whole?',
    correct: 'Real resources pass from the country to the foreign lender, a burden on the whole economy.',
    wrong: [
      err(
        'Nothing changes for the country, because the money only moves between its own citizens.',
        'Treated external debt as if it were internal debt.',
        'That is true of internal debt. External debt is owed abroad, so repaying it sends resources out of the country.',
        true,
      ),
      err('The country gains, because repaying debt always raises national income.', 'Thought repayment adds to national income.', 'Repayment is a transfer to the lender; it does not add to output.'),
      err('Only the government is affected; residents never bear any cost of external debt.', 'Forgot who pays for the repayment.', 'The repayment is met from taxes or other revenue raised from residents.'),
    ],
    working: 'External debt is owed to lenders abroad, so servicing and repaying it transfers resources out of the country.',
    explanation: 'External debt places a real burden on the country: goods and services worth the repayment go abroad.',
  },
  {
    prompt: 'Almost all of a government’s debt is held by banks and households within the country. When the government pays interest on it, what mainly happens?',
    correct: 'Income is transferred from taxpayers to bondholders within the country.',
    wrong: [
      err('Resources leave the country, as when external debt is repaid.', 'Treated internal debt as if it were external debt.', 'Internal debt is owed to residents, so the interest stays within the country.', true),
      err('National output falls by the amount of interest paid.', 'Thought interest uses up output.', 'Interest on public debt is a transfer of income; it is not a payment for current output.'),
      err('No one bears any cost at all, because the debt is owed to ourselves.', 'Ignored the costs of internal debt.', 'Raising taxes to pay interest can weaken incentives and shift income towards bondholders, and interest uses up revenue that could fund other spending.'),
    ],
    working: 'Interest on internal debt is paid out of taxes collected from residents to bondholders who are also residents.',
    explanation: 'Internal debt mainly redistributes income within the country, from taxpayers to bondholders.',
  },
  {
    prompt: 'Interest payments take up a larger share of a government’s revenue receipts every year. What risk does this show?',
    correct: 'Less revenue is left for other spending, and the government may have to borrow just to pay interest.',
    wrong: [
      err('No risk, because interest payments are capital expenditure that create assets.', 'Classed interest payments as capital expenditure.', 'Interest is revenue expenditure; it creates no asset and repays none of the debt.', true),
      err('Tax revenue will rise automatically to match the interest.', 'Assumed revenue keeps pace with interest.', 'Interest grows with the debt, which can grow faster than tax revenue.'),
      err('The fiscal deficit must be falling.', 'Misread the link between interest and the deficit.', 'Higher interest payments raise expenditure, which pushes the fiscal deficit up, not down.'),
    ],
    working: 'Interest is a charge on revenue. As it grows, it squeezes other spending and can force borrowing to meet interest itself.',
    explanation: 'A rising interest burden is a warning sign: it crowds out other spending and can start a cycle of borrowing to pay interest.',
  },
  {
    prompt: 'A government borrows heavily to pay for salaries and subsidies rather than for investment. Why does this worry economists?',
    correct: 'The borrowing creates no asset that earns the income needed to repay it, so the burden passes to future taxpayers.',
    wrong: [
      err('Borrowing for current spending reduces the revenue deficit.', 'Misread how current spending affects the revenue deficit.', 'Salaries and subsidies are revenue expenditure; more of it widens the revenue deficit.', true),
      err('All borrowing is equally harmless, whatever it is spent on.', 'Ignored what the borrowing finances.', 'Borrowing that builds productive assets can pay for itself; borrowing for current spending cannot.'),
      err('Current spending repays itself because it is spent within the year.', 'Thought spending within the year cancels the debt.', 'The loan remains to be repaid after the money is spent.'),
    ],
    working: 'Debt used for productive investment can generate the income to service it; debt used for consumption leaves only the liability.',
    explanation: 'Borrowing to meet current spending leaves future taxpayers with the debt and no asset to show for it.',
  },
  {
    prompt: 'Which of these is a sound aim of public debt management?',
    correct: 'Raise the funds the government needs at low cost over the medium term, while keeping risks prudent.',
    wrong: [
      err('Borrow only short-term, because short-term rates are usually the lowest.', 'Looked only at today’s interest cost.', 'Debt that falls due soon must be rolled over often, which exposes the government to a rise in rates.', true),
      err('Meet every deficit by creating new money instead of borrowing.', 'Thought money creation is a costless substitute for debt.', 'Financing deficits with new money tends to cause inflation.'),
      err('Never borrow at all, whatever the purpose.', 'Treated all borrowing as harmful.', 'Borrowing for productive investment or in a downturn can be justified; the aim is to manage it well.'),
    ],
    working: 'Debt management balances cost against risk over the medium term and keeps the government securities market working well.',
    explanation: 'Good debt management keeps borrowing costs low over the medium term without taking on undue risk.',
  },
  {
    prompt: 'Who manages the market borrowing and internal debt of the central government in India?',
    correct: 'The Reserve Bank of India, as the government’s banker and debt manager.',
    wrong: [
      err('The Comptroller and Auditor General of India.', 'Confused auditing the accounts with managing the debt.', 'The Comptroller and Auditor General audits government accounts; it does not raise or manage loans.', true),
      err('The Securities and Exchange Board of India.', 'Thought the securities market regulator issues government debt.', 'That board regulates the securities market; it does not borrow on the government’s behalf.'),
      err('Each ministry, for its own borrowing.', 'Thought borrowing is done ministry by ministry.', 'Borrowing is done centrally for the government as a whole.'),
    ],
    working: 'The Reserve Bank of India acts as banker to the government and runs its borrowing programme in the market.',
    explanation: 'The Reserve Bank of India manages the central government’s internal debt as its banker and debt manager.',
  },
  {
    prompt: 'A government replaces old bonds that pay 9% interest with new bonds that pay 7%. Which method of managing debt is this, and why is it used?',
    correct: 'Conversion, to reduce the burden of interest.',
    wrong: [
      err('Refunding, to put off repayment of maturing loans.', 'Mixed up conversion and refunding.', 'Refunding raises new loans to repay maturing ones; here the point is the lower interest rate.', true),
      err('A sinking fund, to repay the loan bit by bit.', 'Mixed up conversion with a sinking fund.', 'A sinking fund sets money aside each year to repay a loan; no money is set aside here.'),
      err('A capital levy, to repay the debt from a one-time tax on wealth.', 'Mixed up conversion with a capital levy.', 'A capital levy taxes wealth to repay debt; here old bonds are swapped for cheaper ones.'),
    ],
    working: 'Swapping high-interest debt for low-interest debt is conversion; it lowers the interest burden.',
    explanation: 'This is conversion of debt: the debt remains, but its interest cost falls.',
  },
];

export const debtBurdenTemplate = fixedMcqTemplate({
  name: 'debt-burden-and-management',
  conceptId: 'c4',
  difficulty: 'medium',
  items: DEBT_ITEMS,
  hint: 'Ask who the debt is owed to, what the borrowing paid for, and what servicing it costs.',
});

// ---------------------------------------------------------------- medium: true or false on public debt

export const DEBT_FACTS: FixedTf[] = [
  {
    statement: 'Servicing internal debt involves no transfer of resources out of the country.',
    answer: true,
    reason: 'Internal debt is owed to residents, so interest and repayment move income from one group of residents to another.',
    mistake: 'Treated internal debt like external debt.',
    why: 'Only external debt sends resources abroad when it is serviced.',
  },
  {
    statement: 'External debt can be repaid without any burden on the residents of the country.',
    answer: false,
    reason: 'Repaying external debt sends resources abroad, and the money comes from taxes or other revenue raised from residents.',
    mistake: 'Ignored the real burden of external debt.',
    why: 'External debt is owed abroad, so repaying it reduces the resources available at home.',
  },
  {
    statement: 'Treasury bills are long-term government bonds.',
    answer: false,
    reason: 'Treasury bills are short-term securities repayable within a year; long-term bonds are dated securities.',
    mistake: 'Mixed up treasury bills and dated securities.',
    why: 'Treasury bills meet short-term needs; dated securities raise long-term funds.',
  },
  {
    statement: 'Ways and means advances from the Reserve Bank of India cover temporary gaps between the government’s receipts and payments.',
    answer: true,
    reason: 'They are short advances that bridge timing mismatches, not a source of long-term finance.',
    mistake: 'Thought ways and means advances are long-term loans.',
    why: 'They are meant only for temporary gaps within the year.',
  },
  {
    statement: 'Borrowing to build productive assets is easier to justify than borrowing to pay for current spending.',
    answer: true,
    reason: 'Productive assets can earn the income needed to service the debt; current spending leaves only the liability.',
    mistake: 'Treated all borrowing as alike.',
    why: 'What the borrowing pays for decides whether it can pay for itself.',
  },
  {
    statement: 'Interest paid on public debt is capital expenditure.',
    answer: false,
    reason: 'Interest is revenue expenditure: it creates no asset and repays none of the debt.',
    mistake: 'Linked interest to borrowing and called it capital.',
    why: 'Only repaying the principal reduces a liability; interest does not.',
  },
  {
    statement: 'Public debt can pass a burden to future generations when it pays for spending that creates no productive asset.',
    answer: true,
    reason: 'Future taxpayers must service the debt, but inherit no asset that earns income to help pay for it.',
    mistake: 'Thought debt is always settled by the generation that borrows.',
    why: 'Long-term debt is repaid out of future taxes.',
  },
  {
    statement: 'A sinking fund is built up by setting aside money every year to repay a loan when it matures.',
    answer: true,
    reason: 'Regular contributions accumulate so that the loan can be repaid on time without fresh borrowing.',
    mistake: 'Confused a sinking fund with refunding.',
    why: 'Refunding repays old loans with new ones; a sinking fund saves up to repay them.',
  },
];

export const tfDebtTemplate: Template<TfQuestion> = fixedTfTemplate({
  name: 'tf-public-debt',
  conceptId: 'c4',
  difficulty: 'medium',
  list: DEBT_FACTS,
  hint: 'Ask who holds the debt, how long it runs, and what it was used for.',
});
