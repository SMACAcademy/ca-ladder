/**
 * Q04 Linear inequalities: question templates. Every template is a one-mark, four-option MCQ whose
 * wrong options are the results of named slips. Regions are given in words, lists of points and
 * tables. The templates live in helper files by idea; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  commonOfTwoTemplate,
  countWholeNumbersTemplate,
  divideByNegativeTemplate,
  doubleInequalityTemplate,
  readNumberLineTemplate,
  solveTwoStepTemplate,
  xOnBothSidesTemplate,
} from './Q04.line';
import {
  coefficientForTieTemplate,
  manyBestPointsTemplate,
  matrixProductTemplate,
  maximiseOnRegionTemplate,
  planWithRuleTemplate,
  spareHoursTemplate,
  storyBestPlanTemplate,
  storyLeastCostTemplate,
  threeLimitsTemplate,
  valueAtCornersTemplate,
} from './Q04.optimum';
import {
  axisPointsTemplate,
  boundedAndCornersTemplate,
  cornerWhereLinesMeetTemplate,
  cornersWithCapsTemplate,
  lineWithInequalityTemplate,
  listCornersTemplate,
  redundantLimitTemplate,
  systemForRegionTemplate,
  whichPointTemplate,
  whichSideTemplate,
} from './Q04.plane';
import { expressAtLeastTemplate, expressAtMostTemplate, expressRatioRuleTemplate, systemFromTableTemplate } from './Q04.words';

export const templates: Template[] = [
  // easy
  readNumberLineTemplate,
  countWholeNumbersTemplate,
  solveTwoStepTemplate,
  divideByNegativeTemplate,
  whichPointTemplate,
  whichSideTemplate,
  axisPointsTemplate,
  expressAtMostTemplate,
  expressAtLeastTemplate,
  valueAtCornersTemplate,
  // medium
  commonOfTwoTemplate,
  doubleInequalityTemplate,
  xOnBothSidesTemplate,
  lineWithInequalityTemplate,
  systemForRegionTemplate,
  cornerWhereLinesMeetTemplate,
  listCornersTemplate,
  boundedAndCornersTemplate,
  expressRatioRuleTemplate,
  systemFromTableTemplate,
  maximiseOnRegionTemplate,
  matrixProductTemplate,
  spareHoursTemplate,
  // complex
  cornersWithCapsTemplate,
  redundantLimitTemplate,
  manyBestPointsTemplate,
  coefficientForTieTemplate,
  storyBestPlanTemplate,
  threeLimitsTemplate,
  storyLeastCostTemplate,
  planWithRuleTemplate,
] as Template[];
