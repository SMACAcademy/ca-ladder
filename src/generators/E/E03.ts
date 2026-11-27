/**
 * E03 Demand and elasticity: question templates. Every template is a one-mark, four-option MCQ,
 * as in the Paper 4 exam; numeric elasticity questions offer the results of named slips as the wrong
 * options. The templates live in helper files by idea; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  arcFromFunctionTemplate,
  demandFunctionTemplate,
  functionShiftTemplate,
  pointFromFunctionTemplate,
  pointFromTwoObservationsTemplate,
  priceForElasticityTemplate,
  unitElasticPriceTemplate,
} from './E03.function';
import {
  advertBudgetTemplate,
  advertElasticityTemplate,
  advertNewSalesTemplate,
  crossClassifyTemplate,
  crossElasticityTemplate,
  crossNewQuantityTemplate,
  incomeClassifyTemplate,
  incomeElasticityTemplate,
  incomeNewQuantityTemplate,
  priceAndIncomeTemplate,
} from './E03.other';
import {
  arcElasticityTemplate,
  geometricPointTemplate,
  newQuantityTemplate,
  percentElasticityTemplate,
  priceForTargetTemplate,
  quantityChangeTemplate,
  revenueAfterChangeTemplate,
} from './E03.price';
import {
  degreeTemplate,
  determinantTemplate,
  exceptionTemplate,
  externalEffectTemplate,
  giffenEffectsTemplate,
  incomeClassFromResponseTemplate,
  lawReasonTemplate,
  movementAndShiftTemplate,
  movementOrShiftTemplate,
  outlayTableTemplate,
  outlayVerdictTemplate,
  shiftCauseTemplate,
} from './E03.theory';

export const templates: Template[] = [
  // easy
  determinantTemplate,
  demandFunctionTemplate,
  exceptionTemplate,
  movementOrShiftTemplate,
  percentElasticityTemplate,
  quantityChangeTemplate,
  degreeTemplate,
  outlayVerdictTemplate,
  incomeElasticityTemplate,
  incomeClassFromResponseTemplate,
  crossElasticityTemplate,
  advertElasticityTemplate,
  // medium
  lawReasonTemplate,
  shiftCauseTemplate,
  priceForTargetTemplate,
  newQuantityTemplate,
  arcElasticityTemplate,
  pointFromFunctionTemplate,
  arcFromFunctionTemplate,
  geometricPointTemplate,
  outlayTableTemplate,
  incomeClassifyTemplate,
  crossClassifyTemplate,
  advertNewSalesTemplate,
  externalEffectTemplate,
  // complex
  functionShiftTemplate,
  giffenEffectsTemplate,
  movementAndShiftTemplate,
  pointFromTwoObservationsTemplate,
  unitElasticPriceTemplate,
  priceForElasticityTemplate,
  revenueAfterChangeTemplate,
  incomeNewQuantityTemplate,
  priceAndIncomeTemplate,
  crossNewQuantityTemplate,
  advertBudgetTemplate,
] as Template[];
