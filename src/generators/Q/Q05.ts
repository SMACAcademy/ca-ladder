/**
 * Q05 Simple and compound interest: question templates. Every template is a one-mark, four-option
 * MCQ whose wrong options are the results of named slips. The templates live in helper files so each
 * stays readable; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import {
  ciAmountAnnualTemplate,
  ciHalfYearlyTemplate,
  ciInterestTwoYearsTemplate,
  ciMonthlyTemplate,
  ciPrincipalTemplate,
  ciQuarterlyTemplate,
  ciRateFromAmountsTemplate,
  factorTableTemplate,
  splitEqualAmountsTemplate,
  twoSuccessiveRatesTemplate,
} from './Q05.compound';
import { depreciationRateTemplate, doublingLogTemplate, populationTemplate, reducingBalanceTemplate } from './Q05.growth';
import {
  compareOffersTemplate,
  effectiveFromGapTemplate,
  effectiveHalfYearlyTemplate,
  effectiveQuarterlyTemplate,
  equalRatesLoanTemplate,
  firstYearTemplate,
  gapThreeYearsTemplate,
  gapTwoYearsTemplate,
  mixedInvestmentTemplate,
  nominalFromEffectiveTemplate,
  principalFromGapTemplate,
} from './Q05.rates';
import {
  definitionTemplate,
  ruleIdentifyFormulaTemplate,
  siAmountTemplate,
  siInterestTemplate,
  siPrincipalTemplate,
  siRateTemplate,
  siRatioTemplate,
  siSumFromTwoPeriodsTemplate,
  siTimeTemplate,
  siTwoSumsTemplate,
} from './Q05.simple';

export const templates: Template[] = [
  // easy
  siInterestTemplate,
  siAmountTemplate,
  siRateTemplate,
  siTimeTemplate,
  siPrincipalTemplate,
  ciAmountAnnualTemplate,
  ciInterestTwoYearsTemplate,
  effectiveHalfYearlyTemplate,
  effectiveQuarterlyTemplate,
  definitionTemplate,
  reducingBalanceTemplate,
  firstYearTemplate,
  ciMonthlyTemplate,
  ruleIdentifyFormulaTemplate,
  // medium
  siTwoSumsTemplate,
  siSumFromTwoPeriodsTemplate,
  siRatioTemplate,
  ciRateFromAmountsTemplate,
  doublingLogTemplate,
  ciPrincipalTemplate,
  ciQuarterlyTemplate,
  ciHalfYearlyTemplate,
  compareOffersTemplate,
  nominalFromEffectiveTemplate,
  gapTwoYearsTemplate,
  gapThreeYearsTemplate,
  populationTemplate,
  depreciationRateTemplate,
  twoSuccessiveRatesTemplate,
  // complex
  splitEqualAmountsTemplate,
  principalFromGapTemplate,
  effectiveFromGapTemplate,
  mixedInvestmentTemplate,
  factorTableTemplate,
  equalRatesLoanTemplate,
] as Template[];
