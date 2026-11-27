/**
 * Q07 Bonds, EMI, returns and CAGR: question templates. Every template is a one-mark, four-option
 * MCQ whose wrong options are the results of named slips. The templates live in helper files by
 * theme; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  chargeInYearTemplate,
  leaseOrBuyTemplate,
  leaseRentalTemplate,
  leaseTermsTemplate,
  lessorTemplate,
  lifeByLogsTemplate,
  scrapValueTemplate,
} from './Q07.assets';
import {
  bondTermsTemplate,
  buyOrNotTemplate,
  couponAmountTemplate,
  premiumOrDiscountTemplate,
  priceFactorsTemplate,
  priceHalfYearlyTemplate,
  priceTwoYearsTemplate,
  rateChangeTemplate,
} from './Q07.bonds';
import {
  emiMonthlyTemplate,
  emiTotalInterestTemplate,
  firstInterestTemplate,
  firstPrincipalTemplate,
  secondInterestTemplate,
  thirdPrincipalTemplate,
  yearsToClearTemplate,
} from './Q07.loans';
import {
  cagrAgainstAverageTemplate,
  cagrForecastTemplate,
  cagrInvestmentTemplate,
  cagrTableTemplate,
  cagrTwoYearsTemplate,
  compareRealTemplate,
  effectiveRealTemplate,
  rateWordsTemplate,
  realRateTemplate,
  reasonsTemplate,
} from './Q07.returns';

export const templates: Template[] = [
  // easy
  bondTermsTemplate,
  couponAmountTemplate,
  premiumOrDiscountTemplate,
  priceTwoYearsTemplate,
  firstInterestTemplate,
  reasonsTemplate,
  rateWordsTemplate,
  realRateTemplate,
  cagrTwoYearsTemplate,
  leaseTermsTemplate,
  scrapValueTemplate,
  // medium
  rateChangeTemplate,
  priceFactorsTemplate,
  emiMonthlyTemplate,
  emiTotalInterestTemplate,
  firstPrincipalTemplate,
  secondInterestTemplate,
  effectiveRealTemplate,
  cagrInvestmentTemplate,
  cagrTableTemplate,
  cagrForecastTemplate,
  lessorTemplate,
  leaseOrBuyTemplate,
  chargeInYearTemplate,
  // complex
  priceHalfYearlyTemplate,
  buyOrNotTemplate,
  yearsToClearTemplate,
  thirdPrincipalTemplate,
  compareRealTemplate,
  cagrAgainstAverageTemplate,
  leaseRentalTemplate,
  lifeByLogsTemplate,
] as Template[];
