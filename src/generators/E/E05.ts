/**
 * E05 Supply and market equilibrium: question templates. Every template is a one-mark, four-option
 * MCQ, as in the Paper 4 exam; numeric questions offer the results of named slips as the wrong
 * options. The templates live in helper files by idea; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  demandShiftTemplate,
  equilibriumPriceTemplate,
  equilibriumQuantityTemplate,
  excessAtPriceTemplate,
  scheduleEquilibriumTemplate,
  scheduleShiftTemplate,
  sellerSurplusTemplate,
  socialSurplusTemplate,
  surplusListTemplate,
  taxShiftTemplate,
} from './E05.market';
import {
  arcElasticityTemplate,
  capacityTemplate,
  elasticityAtEquilibriumTemplate,
  functionShiftTemplate,
  lineReadingTemplate,
  marketSupplyTemplate,
  percentElasticityTemplate,
  pointElasticityTemplate,
  priceForElasticityTemplate,
  quantityChangeTemplate,
  supplyFunctionTemplate,
} from './E05.supply';
import {
  bothShiftTemplate,
  degreeTemplate,
  determinantTemplate,
  directionTemplate,
  elasticityFactorTemplate,
  lawTemplate,
  movementOrShiftTemplate,
  offeredNotSoldTemplate,
  shiftEffectTemplate,
  timePeriodTemplate,
  whichShiftsTemplate,
} from './E05.theory';

export const templates: Template[] = [
  // easy
  offeredNotSoldTemplate,
  determinantTemplate,
  marketSupplyTemplate,
  supplyFunctionTemplate,
  movementOrShiftTemplate,
  percentElasticityTemplate,
  degreeTemplate,
  quantityChangeTemplate,
  timePeriodTemplate,
  scheduleEquilibriumTemplate,
  shiftEffectTemplate,
  sellerSurplusTemplate,
  // medium
  directionTemplate,
  lawTemplate,
  whichShiftsTemplate,
  arcElasticityTemplate,
  pointElasticityTemplate,
  lineReadingTemplate,
  elasticityFactorTemplate,
  equilibriumPriceTemplate,
  equilibriumQuantityTemplate,
  excessAtPriceTemplate,
  scheduleShiftTemplate,
  surplusListTemplate,
  // complex
  functionShiftTemplate,
  priceForElasticityTemplate,
  elasticityAtEquilibriumTemplate,
  capacityTemplate,
  demandShiftTemplate,
  taxShiftTemplate,
  bothShiftTemplate,
  socialSurplusTemplate,
] as Template[];
