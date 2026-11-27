/**
 * E13 income templates: personal and personal disposable income (c2) and the income method (c4).
 * Each verify reads the printed item table and rebuilds the figure by a different grouping from
 * the generator (income received but not earned, income earned but not received, and so on).
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { gdpMpByExpenditure, ndpFcByIncome, personalIncome } from './E13.math';
import {
  CRORE_YEAR,
  DI_RULE,
  L,
  NFIA_RULE,
  NIT_RULE,
  NI_IS_NNP_FC,
  PI_RULE,
  aggregateMcq,
  amount,
  amountOr0,
  amt,
  crore,
  economy,
  err,
  fixedItems,
  fixedVerdict,
  items,
  itemsOf,
  mcqMeta,
  readNumber,
  share,
  shows,
  statementOf,
  sumLine,
  tfTemplate,
  withRetries,
  type FixedTf,
  type McqBody,
  type TfItem,
} from './E13.shared';

const INCOME_METHOD =
  'Under the income method, NDP at factor cost = compensation of employees + operating surplus (rent + interest + profit) + mixed income of the self-employed.';

// ---------------------------------------------------------------- c2: personal income from national income

interface PiFigures {
  ni: number;
  corporateTax: number;
  undistributed: number;
  socialSecurity: number;
  transfers: number;
}

function piFigures(rng: Rng): PiFigures {
  const ni = amt(rng, 20000, 300000, 100);
  return {
    ni,
    corporateTax: share(ni, 3, 7, rng),
    undistributed: share(ni, 2, 6, rng),
    socialSecurity: share(ni, 1, 4, rng),
    transfers: share(ni, 3, 8, rng),
  };
}

const piRows = (f: PiFigures): [string, number][] => [
  [L.ni, f.ni],
  [L.corpTax, f.corporateTax],
  [L.undist, f.undistributed],
  [L.ss, f.socialSecurity],
  [L.transfers, f.transfers],
];

const piWorking = (f: PiFigures, pi: number) =>
  sumLine([['+', f.ni], ['−', f.corporateTax], ['−', f.undistributed], ['−', f.socialSecurity], ['+', f.transfers]], pi);

/** Income received but not earned, less income earned but not received, read from a table. */
function piFromTable(m: Map<string, number>, base: number): number {
  const receivedNotEarned = amount(m, L.transfers);
  const earnedNotReceived = amount(m, L.corpTax) + amount(m, L.undist) + amount(m, L.ss);
  return base + receivedNotEarned - earnedNotReceived;
}

export const piFromNiTemplate: Template<McqQuestion> = {
  ...mcqMeta('personal-income-from-ni', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const f = piFigures(rng);
    const pi = personalIncome(f);
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: piRows(f),
      ask: 'What is the personal income?',
      conventions: [CRORE_YEAR, PI_RULE],
      hints: ['Take out income that is earned but does not reach households.', 'Add income that households receive without earning it.'],
      working: [{ title: 'Personal income', text: piWorking(f, pi) }],
      explanation: `Corporation tax, undistributed profits and social security contributions never reach households, while transfer payments do, so personal income is ${crore(pi)}.`,
      answer: pi,
      errors: [
        err(pi - 2 * f.transfers, 'Subtracted the transfer payments instead of adding them.', 'Transfer payments are not part of national income but households do receive them, so they are added.', true),
        err(pi + f.corporateTax, 'Did not deduct corporation tax.', 'Corporation tax is part of profit, and so of national income, but it is paid to the government, not to households.'),
        err(pi + f.undistributed, 'Did not deduct undistributed profits.', 'Profits kept back by companies are earned but not paid out to households.'),
        err(pi - f.transfers, 'Left out the transfer payments.', 'Personal income counts all income households receive, transfers included.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    return shows(q, piFromTable(m, amount(m, L.ni)));
  },
};

// ---------------------------------------------------------------- c2: personal disposable income from personal income

export const diFromPiTemplate: Template<McqQuestion> = {
  ...mcqMeta('disposable-income-from-pi', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const pi = amt(rng, 20000, 300000, 100);
    const direct = share(pi, 6, 12, rng);
    const corp = share(pi, 3, 7, rng);
    const indirect = share(pi, 8, 13, rng);
    if (new Set([direct, corp, indirect]).size < 3) return null;
    const di = pi - direct;
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows: [[L.pi, pi], [L.directTax, direct], [L.corpTax, corp], [L.it, indirect]],
      ask: 'What is the personal disposable income?',
      conventions: [CRORE_YEAR, DI_RULE],
      hints: ['Disposable income is what households can spend or save.', 'Only taxes paid by households on their own income are deducted from personal income.'],
      working: [{ title: 'Personal disposable income', text: sumLine([['+', pi], ['−', direct]], di) }],
      explanation: `Households pay personal direct taxes out of personal income; corporation tax was already left out of personal income, and indirect taxes are paid out of spending. Disposable income is ${crore(di)}.`,
      answer: di,
      errors: [
        err(di - corp, 'Deducted corporation tax as well.', 'Corporation tax was already taken out on the way from national income to personal income.', true),
        err(di - indirect, 'Deducted indirect taxes as well.', 'Indirect taxes are paid when income is spent; they are not deducted to find disposable income.'),
        err(pi - direct - corp - indirect, 'Deducted every tax in the table.', 'Only personal direct taxes come out of personal income.'),
        err(pi + direct, 'Added the personal direct taxes.', 'Taxes paid reduce what households can spend, so they are subtracted.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    return shows(q, amount(m, L.pi) - amount(m, L.directTax));
  },
};

// ---------------------------------------------------------------- c2: national income to disposable income

export const niToDiTemplate: Template<McqQuestion> = {
  ...mcqMeta('disposable-income-from-ni', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const f = piFigures(rng);
    const direct = share(f.ni, 5, 10, rng);
    const indirect = share(f.ni, 8, 13, rng);
    const pi = personalIncome(f);
    const di = pi - direct;
    const rows = piRows(f);
    rows.push([L.directTax, direct], [L.it, indirect]);
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows,
      ask: 'What is the personal disposable income?',
      conventions: [CRORE_YEAR, PI_RULE, DI_RULE],
      hints: ['First find personal income from national income.', 'Then take out the personal direct taxes only.'],
      working: [
        { title: 'Personal income', text: piWorking(f, pi) },
        { title: 'Personal disposable income', text: sumLine([['+', pi], ['−', direct]], di) },
      ],
      explanation: `Personal income is ${crore(pi)}; after personal direct taxes, households have ${crore(di)} to spend or save. Indirect taxes play no part.`,
      answer: di,
      errors: [
        err(di - 2 * f.transfers, 'Subtracted the transfer payments instead of adding them.', 'Transfers are received by households without being earned, so they are added to reach personal income.', true),
        err(pi, 'Stopped at personal income.', 'Disposable income is what is left after personal direct taxes.'),
        err(di - indirect, 'Deducted indirect taxes as well.', 'Indirect taxes are not deducted from personal income; they are paid out of spending.'),
        err(di + f.corporateTax, 'Did not deduct corporation tax.', 'Corporation tax is earned within profits but never reaches households.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    return shows(q, piFromTable(m, amount(m, L.ni)) - amount(m, L.directTax));
  },
};

// ---------------------------------------------------------------- c2: NNP at market prices to personal income

export const nnpMpToPiTemplate: Template<McqQuestion> = {
  ...mcqMeta('personal-income-from-nnp-mp', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const f = piFigures(rng);
    const it = share(f.ni, 9, 14, rng);
    const sub = share(f.ni, 1, 4, rng);
    const nnpMp = f.ni + it - sub;
    const pi = personalIncome(f);
    const rows: [string, number][] = [[L.nnpMp, nnpMp], [L.it, it], [L.sub, sub], ...piRows(f).slice(1)];
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows,
      ask: 'What is the personal income?',
      conventions: [CRORE_YEAR, NI_IS_NNP_FC, NIT_RULE, PI_RULE],
      hints: ['First reach national income: NNP at market prices − net indirect taxes.', 'Then move from national income to personal income.'],
      working: [
        { title: 'National income', text: sumLine([['+', nnpMp], ['−', it], ['+', sub]], f.ni) },
        { title: 'Personal income', text: piWorking(f, pi) },
      ],
      explanation: `National income is NNP at market prices less net indirect taxes, ${crore(f.ni)}; adjusting for income earned but not received and income received but not earned gives ${crore(pi)}.`,
      answer: pi,
      errors: [
        err(pi + it - sub, 'Took NNP at market prices as national income.', 'National income is at factor cost, so net indirect taxes are taken out first.', true),
        err(pi - 2 * sub, 'Subtracted the subsidies instead of adding them back.', 'Factor cost = market prices − indirect taxes + subsidies.'),
        err(pi - 2 * f.transfers, 'Subtracted the transfer payments instead of adding them.', 'Transfers reach households without being earned, so they are added.'),
        err(pi + f.undistributed + f.corporateTax, 'Kept corporation tax and undistributed profits in personal income.', 'Both are part of profit earned, but neither is paid out to households.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const ni = amount(m, L.nnpMp) - (amount(m, L.it) - amount(m, L.sub));
    return shows(q, piFromTable(m, ni));
  },
};

// ---------------------------------------------------------------- c2: true or false on personal and disposable income

const PI_FACTS: FixedTf[] = [
  {
    statement: 'Transfer payments are part of personal income but not of national income.',
    answer: true,
    reason: 'Transfers are received without any productive service in return, so they are not factor income, but households do receive them.',
    mistake: 'Treated transfer payments as earned income.',
    why: 'National income counts only income earned by producing goods and services.',
  },
  {
    statement: 'Undistributed profits are part of national income but not of personal income.',
    answer: true,
    reason: 'Profits kept back by companies are earned in production but are not paid out to households.',
    mistake: 'Thought all profit reaches households.',
    why: 'Only the profit paid out as dividends reaches households.',
  },
  {
    statement: 'Corporation tax is deducted a second time when moving from personal income to personal disposable income.',
    answer: false,
    reason: 'Corporation tax is taken out once, between national income and personal income; only personal direct taxes are deducted from personal income.',
    mistake: 'Deducted corporation tax twice.',
    why: 'Personal income already excludes corporation tax.',
  },
  {
    statement: 'Personal income can be larger than national income.',
    answer: true,
    reason: 'When transfer payments exceed corporation tax, undistributed profits and social security contributions taken together, personal income exceeds national income.',
    mistake: 'Assumed personal income is always a part of national income.',
    why: 'Transfers are added to reach personal income, and they can outweigh the deductions.',
  },
  {
    statement: 'Personal disposable income is the income households have left to spend on consumption or to save.',
    answer: true,
    reason: 'It is personal income less personal direct taxes, which households divide between consumption and saving.',
    mistake: 'Thought saving is deducted to find disposable income.',
    why: 'Saving is one of the two uses of disposable income, not a deduction from it.',
  },
  {
    statement: 'Indirect taxes are deducted from personal income to find personal disposable income.',
    answer: false,
    reason: 'Only personal direct taxes are deducted; indirect taxes are paid out of spending, not out of income as it is received.',
    mistake: 'Deducted indirect taxes from personal income.',
    why: 'Indirect taxes are part of the prices households pay, not a deduction from income.',
  },
];

function piClaim(rng: Rng): TfItem | null {
  const f = piFigures(rng);
  const right = personalIncome(f);
  const truth = rng.bool();
  const claimed = truth ? right : right - 2 * f.transfers;
  return {
    statement: `From the figures below, personal income is ${crore(claimed)}.`,
    answer: truth,
    reason: truth ? `National income − corporation tax − undistributed profits − social security contributions + transfer payments = ${crore(right)}, as claimed.` : `Transfer payments are added, not subtracted: personal income is ${crore(right)}.`,
    mistake: truth ? 'Rejected a correct figure.' : 'Subtracted the transfer payments.',
    why: truth ? 'The deductions and the addition of transfers give exactly the claimed figure.' : 'Households receive transfer payments, so they raise personal income.',
    working: piWorking(f, right),
    tables: [items(piRows(f))],
    conventions: [CRORE_YEAR, PI_RULE],
  };
}

export const tfPiDiTemplate: Template<TfQuestion> = tfTemplate({
  name: 'tf-personal-income',
  conceptId: 'c2',
  difficulty: 'complex',
  items: [...fixedItems(PI_FACTS), piClaim, piClaim, piClaim],
  hints: ['Sort each item into income earned but not received, or income received but not earned.', 'Personal disposable income = personal income − personal direct taxes.'],
  judge(q) {
    const fixed = fixedVerdict(PI_FACTS, q);
    if (fixed !== undefined) return fixed;
    const m = itemsOf(q);
    const claimed = readNumber(/is (₹ [\d,]+ crore)/.exec(statementOf(q))?.[1]);
    if (!Number.isFinite(claimed) || m.size === 0) return undefined;
    return claimed === piFromTable(m, amount(m, L.ni));
  },
});

// ---------------------------------------------------------------- c4: income method, NDP at factor cost

interface IncomeFigures {
  compensation: number;
  rent: number;
  interest: number;
  profit: number;
  mixedIncome: number;
}

function incomeFigures(rng: Rng): IncomeFigures {
  const compensation = amt(rng, 10000, 200000, 100);
  return {
    compensation,
    rent: share(compensation, 8, 15, rng),
    interest: share(compensation, 10, 18, rng),
    profit: share(compensation, 25, 45, rng),
    mixedIncome: share(compensation, 30, 60, rng),
  };
}

export const incomeMethodNdpTemplate: Template<McqQuestion> = {
  ...mcqMeta('income-method-ndp-fc', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const f = incomeFigures(rng);
    const transfer = share(f.compensation, 4, 10, rng);
    const it = share(f.compensation, 15, 25, rng);
    const transferLabel = rng.pick([L.pensions, L.scholarships]);
    const ndp = ndpFcByIncome(f);
    const rows: [string, number][] = rng.shuffle([
      [L.coe, f.compensation],
      [L.rent, f.rent],
      [L.interest, f.interest],
      [L.profit, f.profit],
      [L.mixed, f.mixedIncome],
      [transferLabel, transfer],
      [L.it, it],
    ]);
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows,
      ask: 'Using the income method, what is the net domestic product at factor cost?',
      conventions: [CRORE_YEAR, INCOME_METHOD],
      hints: ['Add only incomes earned by supplying a factor of production.', 'Transfer payments and indirect taxes are not factor incomes.'],
      working: [
        { title: 'Operating surplus', text: sumLine([['+', f.rent], ['+', f.interest], ['+', f.profit]], f.rent + f.interest + f.profit) },
        { title: 'NDP at factor cost', text: sumLine([['+', f.compensation], ['+', f.rent + f.interest + f.profit], ['+', f.mixedIncome]], ndp) },
      ],
      explanation: `Compensation of employees, operating surplus and mixed income add up to ${crore(ndp)}. The ${transferLabel.toLowerCase()} are transfers and the indirect taxes are not a factor income.`,
      answer: ndp,
      errors: [
        err(ndp + transfer, 'Counted the transfer payments as income.', 'A transfer is received without any productive service in return, so it is not a factor income.', true),
        err(ndp - f.mixedIncome, 'Left out mixed income of the self-employed.', 'The self-employed earn factor income too; it is counted as mixed income.'),
        err(ndp + it, 'Added the indirect taxes.', 'That gives NDP at market prices; factor cost leaves indirect taxes out.'),
        err(ndp + transfer + it, 'Added every item in the table.', 'Only factor incomes make up NDP at factor cost.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const factorIncomes = [L.coe, L.rent, L.interest, L.profit, L.mixed].reduce((s, label) => s + amount(m, label), 0);
    return shows(q, factorIncomes);
  },
};

// ---------------------------------------------------------------- c4: income method to national income or GNP at market prices

export const incomeMethodNationalTemplate: Template<McqQuestion> = {
  ...mcqMeta('income-method-national', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const wages = amt(rng, 10000, 200000, 100);
    const employerSs = share(wages, 5, 12, rng);
    const rent = share(wages, 8, 15, rng);
    const interest = share(wages, 10, 18, rng);
    const dividends = share(wages, 8, 15, rng);
    const corpTax = share(wages, 6, 12, rng);
    const undist = share(wages, 5, 10, rng);
    const mixed = share(wages, 30, 60, rng);
    const fia = share(wages, 2, 6, rng);
    const fpa = share(wages, 2, 6, rng);
    const transfer = share(wages, 4, 10, rng);
    if (Math.abs(fia - fpa) < wages * 0.02) return null;
    const ndp = wages + employerSs + rent + interest + dividends + corpTax + undist + mixed;
    const n = fia - fpa;
    const ni = ndp + n;
    const askGnp = rng.bool();
    const dep = share(wages, 15, 25, rng);
    const it = share(wages, 20, 30, rng);
    const sub = share(wages, 3, 8, rng);
    const answer = askGnp ? ni + dep + it - sub : ni;
    const rows: [string, number][] = [
      [L.wages, wages],
      [L.employerSs, employerSs],
      [L.rent, rent],
      [L.interest, interest],
      [L.dividends, dividends],
      [L.corpTax, corpTax],
      [L.undist, undist],
      [L.mixed, mixed],
      [L.fia, fia],
      [L.fpa, fpa],
      [L.pensions, transfer],
    ];
    if (askGnp) rows.push([L.dep, dep], [L.it, it], [L.sub, sub]);
    const tail = askGnp ? dep + it - sub : 0;
    const errors = [
      err(answer + transfer, 'Counted the old-age pensions as income.', 'Pensions paid by the government are transfer payments, not payment for any productive service.', true),
      err(answer - 2 * n, 'Applied net factor income from abroad with the wrong sign.', 'Income received from abroad is added and income paid to abroad is subtracted.'),
      err(answer - employerSs, 'Left out employers’ contribution to social security.', 'It is part of compensation of employees, paid for their work.'),
      err(answer - corpTax - undist, 'Counted only dividends as profit.', 'Profit = dividends + corporation tax + undistributed profits.'),
      err(answer + 2 * fpa, 'Added the factor income paid to abroad instead of subtracting it.', 'Income earned here by non-residents is not income of the country’s residents, so it is subtracted.'),
    ];
    if (askGnp) {
      errors.push(
        err(answer + 2 * sub, 'Added the subsidies as well as the indirect taxes.', 'Going from factor cost to market prices adds indirect taxes but takes out subsidies.'),
        err(ni + dep - it + sub, 'Subtracted net indirect taxes instead of adding them.', 'Going from factor cost to market prices adds indirect taxes and takes out subsidies.'),
        err(ni + it - sub, 'Left out depreciation.', 'That is NNP at market prices; gross product adds depreciation back.'),
      );
    }
    return aggregateMcq(rng, {
      intro: economy(rng),
      rows,
      ask: askGnp ? 'Using the income method, what is the gross national product at market prices?' : 'Using the income method, what is the national income?',
      conventions: [CRORE_YEAR, INCOME_METHOD, NFIA_RULE, ...(askGnp ? [NIT_RULE] : [NI_IS_NNP_FC])],
      hints: [
        'Compensation of employees = wages and salaries + employers’ social security contributions; profit = dividends + corporation tax + undistributed profits.',
        'Add net factor income from abroad to NDP at factor cost to reach national income.',
        ...(askGnp ? ['Then add depreciation and net indirect taxes.'] : []),
      ],
      working: [
        { title: 'NDP at factor cost', text: sumLine([['+', wages], ['+', employerSs], ['+', rent], ['+', interest], ['+', dividends], ['+', corpTax], ['+', undist], ['+', mixed]], ndp) },
        { title: 'National income', text: sumLine([['+', ndp], [n < 0 ? '−' : '+', Math.abs(n)]], ni) },
        ...(askGnp ? [{ title: 'GNP at market prices', text: sumLine([['+', ni], ['+', dep], ['+', it], ['−', sub]], answer) }] : []),
      ],
      explanation: askGnp
        ? `Factor incomes give NDP at factor cost of ${crore(ndp)} and national income of ${crore(ni)}; adding depreciation and net indirect taxes (${crore(tail)} in all) gives ${crore(answer)}.`
        : `Factor incomes give NDP at factor cost of ${crore(ndp)}; adding net factor income from abroad gives national income of ${crore(ni)}. Pensions are left out.`,
      answer,
      errors,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const compensation = amount(m, L.wages) + amount(m, L.employerSs);
    const profit = amount(m, L.dividends) + amount(m, L.corpTax) + amount(m, L.undist);
    const ni = compensation + amount(m, L.rent) + amount(m, L.interest) + profit + amount(m, L.mixed) + amount(m, L.fia) - amount(m, L.fpa);
    const gnp = /gross national product/.test(q.prompt.text);
    return shows(q, gnp ? ni + amount(m, L.dep) + amount(m, L.it) - amount(m, L.sub) : ni);
  },
};

// ---------------------------------------------------------------- c4: the missing income when the methods agree

export const reconcileMethodsTemplate: Template<McqQuestion> = {
  ...mcqMeta('operating-surplus-by-difference', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const pfce = amt(rng, 20000, 250000, 100);
    const gfce = share(pfce, 15, 25, rng);
    const gfcf = share(pfce, 30, 45, rng);
    const stockChange = share(pfce, 2, 6, rng);
    const exports = share(pfce, 15, 30, rng);
    const imports = share(pfce, 18, 35, rng);
    const gdp = gdpMpByExpenditure({ pfce, gfce, gfcf, stockChange, exports, imports });
    const dep = share(gdp, 7, 12, rng);
    const it = share(gdp, 9, 13, rng);
    const sub = share(gdp, 1, 3, rng);
    const coe = share(gdp, 30, 40, rng);
    const mixed = share(gdp, 15, 25, rng);
    const os = gdp - dep - (it - sub) - coe - mixed;
    if (os < gdp * 0.08) return null;
    return aggregateMcq(rng, {
      intro: `${economy(rng)} The expenditure method and the income method must give the same domestic product.`,
      rows: [
        [L.pfce, pfce],
        [L.gfce, gfce],
        [L.gfcf, gfcf],
        [L.stock, stockChange],
        [L.exports, exports],
        [L.imports, imports],
        [L.dep, dep],
        [L.it, it],
        [L.sub, sub],
        [L.coe, coe],
        [L.mixed, mixed],
      ],
      ask: 'What must the operating surplus be?',
      conventions: [CRORE_YEAR, NIT_RULE, INCOME_METHOD],
      hints: ['Find GDP at market prices by the expenditure method.', 'Turn it into NDP at factor cost, then take out compensation of employees and mixed income.'],
      working: [
        { title: 'GDP at market prices', text: sumLine([['+', pfce], ['+', gfce], ['+', gfcf], ['+', stockChange], ['+', exports], ['−', imports]], gdp) },
        { title: 'NDP at factor cost', text: sumLine([['+', gdp], ['−', dep], ['−', it], ['+', sub]], gdp - dep - it + sub) },
        { title: 'Operating surplus', text: sumLine([['+', gdp - dep - it + sub], ['−', coe], ['−', mixed]], os) },
      ],
      explanation: `NDP at factor cost from the expenditure side is ${crore(gdp - dep - it + sub)}; the income side must match, so the operating surplus is ${crore(os)}.`,
      answer: os,
      errors: [
        err(os + it - sub, 'Did not take out net indirect taxes.', 'The income method gives domestic product at factor cost, so net indirect taxes are removed from the expenditure total.', true),
        err(os + dep, 'Did not take out depreciation.', 'Factor incomes add up to net domestic product; depreciation is not anyone’s income.'),
        err(os + 2 * imports, 'Added imports instead of subtracting them.', 'Imports are spending on output produced abroad, so they are subtracted.'),
        err(os + mixed, 'Forgot to take out mixed income.', 'Mixed income is a factor income separate from the operating surplus.'),
        err(os - 2 * sub, 'Subtracted the subsidies as well as the indirect taxes.', 'Subsidies are added back on the way from market prices to factor cost.'),
        err(os - stockChange, 'Left out the change in stocks.', 'Goods added to stock are part of gross domestic capital formation, so they are part of GDP.'),
      ],
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    const ndpFc =
      amount(m, L.pfce) + amount(m, L.gfce) + amount(m, L.gfcf) + amount(m, L.stock) + amount(m, L.exports) - amount(m, L.imports) - amount(m, L.dep) - amount(m, L.it) + amount(m, L.sub);
    return shows(q, ndpFc - amount(m, L.coe) - amount(m, L.mixed));
  },
};

// ---------------------------------------------------------------- c4: true or false on the income method

const INCOME_FACTS: FixedTf[] = [
  {
    statement: 'Under the income method, profit is the sum of dividends, corporation tax and undistributed profits.',
    answer: true,
    reason: 'All three are parts of the profit a company earns: paid out to shareholders, paid in tax, or kept back.',
    mistake: 'Counted only the dividends as profit.',
    why: 'Profit is earned before it is divided between tax, dividends and retained earnings.',
  },
  {
    statement: 'Employers’ contributions to social security schemes for their employees are part of compensation of employees.',
    answer: true,
    reason: 'They are paid by employers because of the work employees do, so they are part of the reward for labour.',
    mistake: 'Treated employers’ contributions as a transfer payment.',
    why: 'They are a payment for work done, not a payment without a service in return.',
  },
  {
    statement: 'Capital gains on the sale of shares are included in the operating surplus.',
    answer: false,
    reason: 'A capital gain arises from a change in the price of an existing asset, not from current production, so it is not factor income.',
    mistake: 'Counted a capital gain as income from production.',
    why: 'National income counts only incomes earned by producing goods and services in the year.',
  },
  {
    statement: 'Mixed income of the self-employed is left out of national income because it cannot be split into wages, rent, interest and profit.',
    answer: false,
    reason: 'Mixed income is included as a separate factor income; the self-employed earn it by producing goods and services.',
    mistake: 'Left out mixed income.',
    why: 'Failing to split an income into its parts does not stop it being factor income.',
  },
  {
    statement: 'Old-age pensions paid by the government are added under the income method.',
    answer: false,
    reason: 'Old-age pensions are transfer payments: nothing is produced in return for them in the year, so they are not factor income.',
    mistake: 'Counted a transfer payment as factor income.',
    why: 'The income method adds only rewards for factor services.',
  },
];

function ndpIncomeClaim(rng: Rng): TfItem | null {
  const f = incomeFigures(rng);
  const transfer = share(f.compensation, 4, 10, rng);
  const right = ndpFcByIncome(f);
  const truth = rng.bool();
  const claimed = truth ? right : right + transfer;
  const rows: [string, number][] = [
    [L.coe, f.compensation],
    [L.rent, f.rent],
    [L.interest, f.interest],
    [L.profit, f.profit],
    [L.mixed, f.mixedIncome],
    [L.scholarships, transfer],
  ];
  return {
    statement: `By the income method, the figures below give net domestic product at factor cost of ${crore(claimed)}.`,
    answer: truth,
    reason: truth ? `The factor incomes add up to ${crore(right)}, and the scholarships are rightly left out.` : `The scholarships are transfer payments and must be left out: NDP at factor cost is ${crore(right)}.`,
    mistake: truth ? 'Thought the scholarships should be added.' : 'Counted the scholarships as factor income.',
    why: truth ? 'Scholarships are transfers, so the figure without them is right.' : 'A scholarship is not a payment for any productive service.',
    working: sumLine([['+', f.compensation], ['+', f.rent], ['+', f.interest], ['+', f.profit], ['+', f.mixedIncome]], right),
    tables: [items(rows)],
    conventions: [CRORE_YEAR, INCOME_METHOD],
  };
}

export const tfIncomeMethodTemplate: Template<TfQuestion> = tfTemplate({
  name: 'tf-income-method',
  conceptId: 'c4',
  difficulty: 'complex',
  items: [...fixedItems(INCOME_FACTS), ndpIncomeClaim, ndpIncomeClaim, ndpIncomeClaim],
  hints: ['Ask whether the item is a reward for supplying labour, land, capital or enterprise in the year.', 'Profit counts whether it is paid out, taxed or kept back.'],
  judge(q) {
    const fixed = fixedVerdict(INCOME_FACTS, q);
    if (fixed !== undefined) return fixed;
    const m = itemsOf(q);
    const claimed = readNumber(/cost of (₹ [\d,]+ crore)/.exec(statementOf(q))?.[1]);
    if (!Number.isFinite(claimed) || m.size === 0) return undefined;
    const factor = [L.coe, L.rent, L.interest, L.profit, L.mixed].reduce((s, label) => s + amountOr0(m, label), 0);
    return claimed === factor;
  },
});
