/**
 * E04 Consumer behaviour: question templates. Every template is a one-mark, four-option MCQ, as in
 * the Paper 4 exam; numeric questions offer the exact results of named slips as the wrong options,
 * and indifference curves are given as schedules or in words. The templates live in helper files by
 * idea; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  adjustTemplate,
  budgetAfterChangeTemplate,
  budgetShiftTemplate,
  bundleOnLineTemplate,
  classifyScheduleTemplate,
  equilibriumConditionTemplate,
  equilibriumFromTableTemplate,
  icMeaningTemplate,
  icPropertyTemplate,
  intersectLogicTemplate,
  maxQuantityTemplate,
  mrsFromMuTemplate,
  mrsFromScheduleTemplate,
  nextCombinationTemplate,
} from './E04.curves';
import {
  onePurchaseTemplate,
  priceFallTemplate,
  surplusFromTableTemplate,
  surplusTriangleTemplate,
  surplusUsesTemplate,
  unitsBoughtTemplate,
} from './E04.surplus';
import {
  allocateTemplate,
  classifyWantTemplate,
  equalRatioTemplate,
  lawAssumptionsTemplate,
  lawStatementTemplate,
  muFromTuTemplate,
  partialScheduleTemplate,
  rearrangeTemplate,
  relationTemplate,
  scheduleShowingLawTemplate,
  tuFromMuTemplate,
  utilityMeaningTemplate,
  wantFeatureTemplate,
} from './E04.utility';

export const templates: Template[] = [
  // easy
  wantFeatureTemplate,
  classifyWantTemplate,
  muFromTuTemplate,
  tuFromMuTemplate,
  lawStatementTemplate,
  equalRatioTemplate,
  onePurchaseTemplate,
  unitsBoughtTemplate,
  icMeaningTemplate,
  icPropertyTemplate,
  maxQuantityTemplate,
  equilibriumConditionTemplate,
  // medium
  utilityMeaningTemplate,
  relationTemplate,
  lawAssumptionsTemplate,
  rearrangeTemplate,
  surplusFromTableTemplate,
  surplusTriangleTemplate,
  surplusUsesTemplate,
  mrsFromScheduleTemplate,
  mrsFromMuTemplate,
  classifyScheduleTemplate,
  bundleOnLineTemplate,
  budgetShiftTemplate,
  adjustTemplate,
  // complex
  partialScheduleTemplate,
  scheduleShowingLawTemplate,
  allocateTemplate,
  priceFallTemplate,
  nextCombinationTemplate,
  intersectLogicTemplate,
  budgetAfterChangeTemplate,
  equilibriumFromTableTemplate,
] as Template[];
