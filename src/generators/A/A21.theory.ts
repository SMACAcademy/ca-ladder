/**
 * A21 true/false and long-answer templates: what a debenture is, how it differs from a share, the kinds
 * of debentures, collateral debentures, the terms of issue and redemption, and writing off discount.
 * Each true/false template decides its verdict from the printed statement by its own rule list.
 */
import type { Template } from '../api';
import { byRules, longTemplate, tfTemplate, type TfItem } from './A21.shared';

const item = (statement: (co: string) => string, answer: boolean, reason: string, mistake: string, why: string): TfItem => ({ statement, answer, reason, mistake, why });

export const tfFeaturesTemplate = tfTemplate({
  id: 'A21.tf-features',
  conceptId: 'c1',
  difficulty: 'easy',
  hints: ['Is a debenture holder lending to the company or owning it?', 'Does the promise depend on profit?'],
  items: [
    item((co) => `${co} must pay interest on its debentures on the due dates even in a year of loss.`, true, 'Debenture interest is a fixed obligation on a debt, payable whether or not there is any profit.', 'Treated debenture interest like a dividend.', 'A dividend depends on profit; interest on a loan does not.'),
    item((co) => `${co} may skip debenture interest in a year of loss, as it does with an equity dividend.`, false, 'Debenture interest is a fixed obligation on a debt, payable whether or not there is any profit.', 'Treated debenture interest like a dividend.', 'A dividend depends on profit; interest on a loan does not.'),
    item((co) => `${co} cannot give its debenture holders any right to vote through the debentures it issues.`, true, 'No company may issue debentures carrying voting rights.', 'Thought debenture holders can be given votes.', 'Section 71(2) of the Companies Act, 2013 bars debentures with voting rights.'),
    item((co) => `${co} may attach voting rights to its debentures if the holders pay a premium.`, false, 'No company may issue debentures carrying voting rights, whatever the price.', 'Thought debenture holders can be given votes.', 'Section 71(2) of the Companies Act, 2013 bars debentures with voting rights.'),
    item((co) => `A bond of ${co} evidencing a debt is a debenture even if it creates no charge on any asset.`, true, 'The Act’s definition covers any instrument evidencing a debt, whether or not it creates a charge on the assets.', 'Thought every debenture must be secured.', 'Debentures may be secured or unsecured.'),
    item((co) => `An instrument of ${co} counts as a debenture only when it creates a charge on the company’s assets.`, false, 'The Act’s definition covers any instrument evidencing a debt, whether or not it creates a charge on the assets.', 'Thought every debenture must be secured.', 'Debentures may be secured or unsecured.'),
  ],
  judge: byRules([
    [/must pay interest/, true],
    [/may skip debenture interest/, false],
    [/cannot give its debenture holders/, true],
    [/may attach voting rights/, false],
    [/even if it creates no charge/, true],
    [/only when it creates a charge/, false],
  ]),
});

export const tfVsSharesTemplate = tfTemplate({
  id: 'A21.tf-vs-shares',
  conceptId: 'c2',
  difficulty: 'medium',
  hints: ['Owner or creditor?', 'Think about who is paid first, and where each item sits in the accounts.'],
  items: [
    item((co) => `Debenture holders of ${co} are its creditors, while its shareholders are its owners.`, true, 'A debenture is a loan to the company, so its holders are creditors; shareholders own the company.', 'Thought debenture holders own part of the company.', 'A debenture evidences a debt, not a share in ownership.'),
    item((co) => `Debenture holders of ${co} are part-owners of the company.`, false, 'A debenture is a loan to the company, so its holders are creditors; shareholders own the company.', 'Thought debenture holders own part of the company.', 'A debenture evidences a debt, not a share in ownership.'),
    item((co) => `If ${co} is wound up, debenture holders are paid off before shareholders.`, true, 'On liquidation creditors, including debenture holders, rank ahead of shareholders.', 'Reversed the order on liquidation.', 'Shareholders are paid last, after the company’s debts.'),
    item((co) => `If ${co} is wound up, shareholders are paid off before debenture holders.`, false, 'On liquidation creditors, including debenture holders, rank ahead of shareholders.', 'Reversed the order on liquidation.', 'Shareholders are paid last, after the company’s debts.'),
    item((co) => `Interest on the debentures of ${co} is a charge against profit, deductible in working out its taxable profit.`, true, 'Debenture interest is an expense charged against profit, so it is deductible, unlike a dividend.', 'Treated interest as an appropriation of profit.', 'A dividend is an appropriation; interest is an expense.'),
    item((co) => `Interest on the debentures of ${co} is an appropriation of profit, like a dividend.`, false, 'Debenture interest is an expense charged against profit, so it is deductible, unlike a dividend.', 'Treated interest as an appropriation of profit.', 'A dividend is an appropriation; interest is an expense.'),
  ],
  judge: byRules([
    [/are its creditors/, true],
    [/are part-owners/, false],
    [/debenture holders are paid off before shareholders/, true],
    [/shareholders are paid off before debenture holders/, false],
    [/is a charge against profit/, true],
    [/is an appropriation of profit/, false],
  ]),
});

export const tfTypesTemplate = tfTemplate({
  id: 'A21.tf-types',
  conceptId: 'c3',
  difficulty: 'easy',
  hints: ['Which basis of classification does the statement use: security, convertibility, permanence, negotiability or priority?'],
  items: [
    item((co) => `Bearer debentures of ${co} pass from one holder to another by mere delivery.`, true, 'Bearer debentures are negotiable instruments transferable by delivery, and the company keeps no record of holders.', 'Mixed up bearer and registered debentures.', 'Registered debentures need the statutory transfer process.'),
    item((co) => `Registered debentures of ${co} pass from one holder to another by mere delivery.`, false, 'Registered debentures are recorded in the register of debenture holders and need a formal transfer; only bearer debentures pass by delivery.', 'Mixed up bearer and registered debentures.', 'Registered debentures need the statutory transfer process.'),
    item((co) => `Perpetual debentures of ${co} are repaid only when the company is liquidated.`, true, 'Perpetual, or irredeemable, debentures are not repayable during the life of the company.', 'Mixed up irredeemable and redeemable debentures.', 'Irredeemable debentures run for the life of the company.'),
    item((co) => `Redeemable debentures of ${co} are never repaid during the life of the company.`, false, 'Redeemable debentures are repaid as the terms of issue say; it is irredeemable debentures that wait for liquidation.', 'Mixed up irredeemable and redeemable debentures.', 'Redeemable debentures have a repayment date.'),
    item((co) => `Naked debentures of ${co} carry no charge on any of its assets.`, true, 'Unsecured, or naked, debentures rest only on the company’s promise to pay.', 'Thought all debentures are secured.', 'Only secured debentures carry a charge.'),
    item((co) => `Second mortgage debentures of ${co} are paid out of the charged property ahead of first mortgage debentures.`, false, 'Second mortgage debentures are paid only after the first mortgage debentures have been satisfied.', 'Reversed the order of priority.', 'First mortgage debentures rank first on the property charged.'),
  ],
  judge: byRules([
    [/Bearer debentures/, true],
    [/Registered debentures/, false],
    [/Perpetual debentures/, true],
    [/Redeemable debentures/, false],
    [/Naked debentures/, true],
    [/Second mortgage debentures/, false],
  ]),
});

export const tfCollateralTemplate = tfTemplate({
  id: 'A21.tf-collateral',
  conceptId: 'c6',
  difficulty: 'medium',
  hints: ['Collateral debentures are security for a loan, not a new borrowing.', 'Where would a suspense debit sit in the balance sheet?'],
  items: [
    item((co) => `A bank holding debentures of ${co} as collateral earns interest on the loan only, not on the debentures as well.`, true, 'The holder of collateral debentures is entitled to interest only on the loan.', 'Thought the lender earns interest twice.', 'The debentures are security for the loan, not a second loan.'),
    item((co) => `A bank holding debentures of ${co} as collateral earns interest on both the loan and the debentures.`, false, 'The holder of collateral debentures is entitled to interest only on the loan.', 'Thought the lender earns interest twice.', 'The debentures are security for the loan, not a second loan.'),
    item((co) => `The Debentures Suspense Account of ${co} is shown on the assets side, under Other Non-current Assets.`, true, 'The account has a debit balance, shown on the assets side under Other Non-current Assets.', 'Put the suspense account with the liabilities.', 'It is the debit side of the entry that credits the debentures.'),
    item((co) => `The Debentures Suspense Account of ${co} is shown on the liabilities side, with the debentures.`, false, 'The account has a debit balance, shown on the assets side under Other Non-current Assets.', 'Put the suspense account with the liabilities.', 'It is the debit side of the entry that credits the debentures.'),
    item((co) => `${co} may leave collateral debentures out of its journal and only note them under the loan they secure.`, true, 'Under the preferred method no entry is made and the fact is noted under the secured liability.', 'Thought every issue needs a journal entry.', 'Collateral debentures bring in no money, so no entry is required.'),
    item((co) => `${co} must add collateral debentures to its total borrowings as well as the loan they secure.`, false, 'Adding them would count one debt twice, because they only secure the loan already shown.', 'Counted the security as a further debt.', 'The company owes the loan only.'),
  ],
  judge: byRules([
    [/on the loan only/, true],
    [/on both the loan and the debentures/, false],
    [/shown on the assets side/, true],
    [/shown on the liabilities side/, false],
    [/only note them under the loan/, true],
    [/must add collateral debentures/, false],
  ]),
});

export const tfTermsTemplate = tfTemplate({
  id: 'A21.tf-terms',
  conceptId: 'c5',
  difficulty: 'medium',
  hints: ['When is a cost that is certain recognised?', 'Compare the rules for debentures with those for shares.'],
  items: [
    item((co) => `${co} provides for a premium payable on redemption at the time the debentures are issued.`, true, 'A redemption premium is a known cost, so it is recognised at issue on the ground of prudence.', 'Waited until redemption to record the premium.', 'The cost is known from the start.'),
    item((co) => `${co} records a premium payable on redemption only when the debentures are redeemed.`, false, 'A redemption premium is a known cost, so it is recognised at issue on the ground of prudence.', 'Waited until redemption to record the premium.', 'The cost is known from the start.'),
    item((co) => `${co} records no gain at issue on debentures that are redeemable at a discount.`, true, 'The expected gain is not recognised at issue, on the ground of conservatism.', 'Took credit for a gain before it arises.', 'Prudence does not allow a future gain to be booked early.'),
    item((co) => `${co} credits the expected gain to Capital Reserve at issue when its debentures are redeemable at a discount.`, false, 'The expected gain is not recognised at issue, on the ground of conservatism.', 'Took credit for a gain before it arises.', 'Prudence does not allow a future gain to be booked early.'),
    item((co) => `In its allotment entry, ${co} nets a premium received on issue against a premium payable on redemption of the same debentures.`, false, 'On allotment the issue premium is credited to the Securities Premium Account and the redemption premium is provided for separately as a loss; they are not netted.', 'Netted the two premiums.', 'One is money received and the other is a liability.'),
    item((co) => `${co} credits a premium received on an issue of debentures to the Securities Premium Account.`, true, 'Debentures are securities, so a premium on them goes to the Securities Premium Account and its use is governed by Section 52.', 'Thought only shares give rise to securities premium.', 'The account covers premium on all securities.'),
  ],
  judge: byRules([
    [/at the time the debentures are issued/, true],
    [/only when the debentures are redeemed/, false],
    [/records no gain at issue/, true],
    [/credits the expected gain/, false],
    [/nets a premium received/, false],
    [/credits a premium received/, true],
  ]),
});

export const tfWriteOffTemplate = tfTemplate({
  id: 'A21.tf-writeoff',
  conceptId: 'c8',
  difficulty: 'medium',
  hints: ['How is the benefit of the loan spread over the years?', 'Think about one repayment against several.'],
  items: [
    item((co) => `${co} writes off discount on debentures repayable in one sum in equal yearly amounts over their life.`, true, 'Debentures repaid in one sum give equal benefit each year, so the straight-line method applies.', 'Used the outstanding ratio for a single repayment.', 'The amount outstanding does not change, so the shares are equal.'),
    item((co) => `${co} writes off discount on debentures repayable at different dates in equal yearly amounts.`, false, 'When debentures are repaid at different dates the discount follows the ratio of the amounts outstanding in each year.', 'Used equal amounts for a staged repayment.', 'Later years have fewer debentures out, so they bear less.'),
    item((co) => `${co} writes off discount on debentures repayable at different dates in the ratio of the amounts outstanding each year.`, true, 'When debentures are repaid at different dates the discount follows the ratio of the amounts outstanding in each year.', 'Used equal amounts for a staged repayment.', 'Later years have fewer debentures out, so they bear less.'),
    item((co) => `${co} may spread the discount on its debentures over a period longer than their tenure.`, false, 'The discount is written off within the life of the debentures and cannot run past their tenure.', 'Spread the cost beyond the borrowing.', 'No year after redemption benefits from the loan.'),
    item((co) => `${co} shows the part of the discount to be written off within twelve months as a current asset.`, true, 'The unamortised balance is an asset, current or non-current according to the period over which it will be written off.', 'Showed the whole balance as non-current.', 'The part due for write-off within the year is current.'),
    item((co) => `${co} shows the unamortised discount on debentures as a deduction from share capital.`, false, 'The unamortised balance is shown as a non-current or current asset according to the period of write-off.', 'Mixed the discount up with share capital.', 'Debentures are not share capital, and the balance is an asset.'),
  ],
  judge: byRules([
    [/repayable in one sum in equal yearly/, true],
    [/repayable at different dates in equal yearly/, false],
    [/repayable at different dates in the ratio/, true],
    [/longer than their tenure/, false],
    [/as a current asset/, true],
    [/deduction from share capital/, false],
  ]),
});

export const longFeaturesTemplate = longTemplate({
  id: 'A21.long-purpose-features',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (co) => `The directors of ${co} want to raise funds without issuing more shares. Explain why a company raises money through debentures, and give the main features of a debenture.`,
    (co) => `Explain the purpose of raising debentures and the main features of debentures, using ${co} as your example.`,
    (co) => `A new director of ${co} asks what a debenture is and why a company would issue one. Answer the question and give its main features.`,
  ],
  steps: [
    'Purpose: share capital alone may not meet a growing company’s needs, and debt can lower the cost of capital and shape the capital structure without giving up control.',
    'Meaning: a debenture is an instrument of the company evidencing a debt, and it carries no voting rights.',
    'Interest: it bears interest at a fixed rate on set dates, whatever the level of profit.',
    'Repayment: the principal is repaid on a stated future date, or the debenture is converted into shares or other debentures.',
    'Security and transfer: it may or may not create a charge on the company’s assets, and it can usually be traded above or below face value.',
  ],
  checks: [/^Purpose: .*control/, /^Meaning: .*no voting rights/, /^Interest: .*fixed rate/, /^Repayment: .*converted/, /^Security and transfer: .*charge/],
  hints: ['Start with why equity may not be enough.', 'Then cover interest, repayment and security.'],
  working: 'Give the purpose first, then the features one by one.',
  explanation: 'Debentures supplement capital with fixed-interest debt: they are evidence of a loan, repayable or convertible on stated terms, and may or may not be secured.',
});

export const longVsSharesTemplate = longTemplate({
  id: 'A21.long-debentures-vs-shares',
  conceptId: 'c2',
  difficulty: 'medium',
  prompts: [
    (co) => `For an investor choosing between them, distinguish between the debentures and the shares of ${co} on five points.`,
    (co) => `Distinguish between debentures and shares of ${co} on five points.`,
  ],
  steps: [
    'Status: debenture holders are creditors of the company; shareholders are its owners.',
    'Control: debenture holders have no voting rights; shareholders vote and so control the company’s affairs.',
    'Return: debenture interest is fixed and payable with or without profit, and is a deductible charge; a dividend is an appropriation of profit and is not deductible.',
    'Balance sheet: debentures appear under Long-term Borrowings; shares appear under Shareholders’ Funds as Share Capital.',
    'Repayment: debenture holders are repaid under the terms of redemption and ahead of shareholders on liquidation; equity shareholders are paid last.',
  ],
  checks: [/^Status: .*creditors/, /^Control: .*no voting rights/, /^Return: .*deductible/, /^Balance sheet: .*Long-term Borrowings/, /^Repayment: .*ahead of shareholders/],
  hints: ['Take the points in turn: status, control, return, balance sheet, repayment.'],
  working: 'Set the two side by side on each point.',
  explanation: 'A debenture is a loan with a fixed return and a prior claim; a share is ownership with votes and a variable return.',
});

export const theoryTemplates: Template[] = [tfFeaturesTemplate, tfVsSharesTemplate, tfTypesTemplate, tfCollateralTemplate, tfTermsTemplate, tfWriteOffTemplate, longFeaturesTemplate, longVsSharesTemplate];
