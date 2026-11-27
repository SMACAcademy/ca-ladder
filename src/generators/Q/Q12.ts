/**
 * Q12 Limits and continuity: question templates. Every template is a one-mark, four-option MCQ
 * whose wrong options are the results of named slips. The templates live in helper files; only
 * this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  discontinuityPointsTemplate,
  joinConstantTemplate,
  missingValueTemplate,
  oneContinuousTemplate,
  threeConditionsTemplate,
  twoConstantsTemplate,
  whichJoinTemplate,
} from './Q12.continuity';
import {
  commonFactorTemplate,
  differenceOfSquaresTemplate,
  modulusRatioTemplate,
  modulusStepTemplate,
  oneSidedTemplate,
  piecewiseLimitTemplate,
  rationaliseBottomTemplate,
  rationaliseTopTemplate,
  rulesTemplate,
  substitutePolynomialTemplate,
  substituteQuotientTemplate,
  tableTemplate,
  twoRootsTemplate,
} from './Q12.limits';
import {
  baseFormTemplate,
  binomialFormTemplate,
  compareDegreesTemplate,
  eIndexTemplate,
  eLimitTemplate,
  eRatioTemplate,
  equalDegreesTemplate,
  expDifferenceTemplate,
  expFormTemplate,
  logFormTemplate,
  powerFormTemplate,
  seriesTemplate,
  zeroBelowTemplate,
} from './Q12.standard';

export const templates: Template[] = [
  // easy
  oneSidedTemplate,
  tableTemplate,
  modulusStepTemplate,
  substitutePolynomialTemplate,
  substituteQuotientTemplate,
  differenceOfSquaresTemplate,
  powerFormTemplate,
  expFormTemplate,
  equalDegreesTemplate,
  threeConditionsTemplate,
  // medium
  piecewiseLimitTemplate,
  rulesTemplate,
  commonFactorTemplate,
  rationaliseTopTemplate,
  rationaliseBottomTemplate,
  baseFormTemplate,
  logFormTemplate,
  binomialFormTemplate,
  eLimitTemplate,
  compareDegreesTemplate,
  zeroBelowTemplate,
  discontinuityPointsTemplate,
  oneContinuousTemplate,
  missingValueTemplate,
  joinConstantTemplate,
  // complex
  modulusRatioTemplate,
  twoRootsTemplate,
  expDifferenceTemplate,
  eIndexTemplate,
  eRatioTemplate,
  seriesTemplate,
  whichJoinTemplate,
  twoConstantsTemplate,
] as Template[];
