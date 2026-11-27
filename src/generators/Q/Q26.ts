/**
 * Q26 Index numbers: question templates. Every template is a one-mark, four-option MCQ whose wrong
 * options are the results of named slips. The templates live in helper files so each stays
 * readable; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import {
  laspeyresQuantityTemplate,
  laspeyresTemplate,
  missingPriceTemplate,
  paascheTemplate,
  priceRelativeTemplate,
  quantityRelativeTemplate,
  simpleAggregateTemplate,
  valueIndexTemplate,
} from './Q26.aggregate';
import {
  baseShiftTemplate,
  chainFromLinksTemplate,
  chainShiftedTemplate,
  linkFromFixedTemplate,
  pointsVsPercentTemplate,
  spliceTemplate,
} from './Q26.chain';
import {
  purchasingPowerTemplate,
  realSalesTemplate,
  realWageChangeTemplate,
  realWageTemplate,
  shareIndexTemplate,
  wageToMaintainTemplate,
} from './Q26.deflate';
import { factorReversalTemplate, fisherQuantityTemplate, timeReversalTemplate } from './Q26.tests';
import {
  marketIndexFactsTemplate,
  methodFromFormulaTemplate,
  testFromStatementTemplate,
  trueStatementTemplate,
  whichIndexTemplate,
} from './Q26.theory';
import {
  familyBudgetTemplate,
  fisherFromIndicesTemplate,
  fisherTableTemplate,
  marshallTemplate,
  meanOfRelativesTemplate,
  missingWeightTemplate,
  paascheFromFisherTemplate,
  weightedRelativesTemplate,
} from './Q26.weighted';

export const templates: Template[] = [
  // easy
  priceRelativeTemplate,
  quantityRelativeTemplate,
  simpleAggregateTemplate,
  valueIndexTemplate,
  laspeyresTemplate,
  paascheTemplate,
  methodFromFormulaTemplate,
  fisherFromIndicesTemplate,
  testFromStatementTemplate,
  pointsVsPercentTemplate,
  realWageTemplate,
  purchasingPowerTemplate,
  trueStatementTemplate,
  marketIndexFactsTemplate,
  // medium
  meanOfRelativesTemplate,
  weightedRelativesTemplate,
  familyBudgetTemplate,
  laspeyresQuantityTemplate,
  fisherTableTemplate,
  marshallTemplate,
  whichIndexTemplate,
  timeReversalTemplate,
  factorReversalTemplate,
  chainFromLinksTemplate,
  linkFromFixedTemplate,
  baseShiftTemplate,
  wageToMaintainTemplate,
  shareIndexTemplate,
  // complex
  missingWeightTemplate,
  missingPriceTemplate,
  paascheFromFisherTemplate,
  fisherQuantityTemplate,
  spliceTemplate,
  chainShiftedTemplate,
  realWageChangeTemplate,
  realSalesTemplate,
] as Template[];
