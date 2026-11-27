/**
 * Q14 Integral calculus and applications: question templates. Every template is a one-mark,
 * four-option MCQ whose wrong options are the results of named slips. The templates live in helper
 * files; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  curveFromSlopeTemplate,
  divideFirstTemplate,
  exponentialTemplate,
  fractionalPowerTemplate,
  linearSubstitutionTemplate,
  powerRuleTemplate,
  shiftedPowerTemplate,
  simplifyFirstTemplate,
  sumWithReciprocalTemplate,
  xTimesPowerTemplate,
} from './Q14.basic';
import {
  averageCostTemplate,
  costAtOutputTemplate,
  costFromMarginalTemplate,
  demandFromMarginalTemplate,
  rationalMarginalRevenueTemplate,
  revenueFromMarginalTemplate,
  rootMarginalCostTemplate,
} from './Q14.business';
import {
  absoluteValueTemplate,
  definiteLogExpTemplate,
  definitePolynomialTemplate,
  definiteSubstitutionTemplate,
  givenValuesTemplate,
  oddEvenTemplate,
  reflectionTemplate,
} from './Q14.definite';
import {
  differenceOfSquaresTemplate,
  exponentialBracketTemplate,
  exponentialFormTemplate,
  irreducibleFactorTemplate,
  logByPartsTemplate,
  numeratorIsDerivativeTemplate,
  parts2Template,
  partialConstantsTemplate,
  partialIntegralTemplate,
  powerTimesLogTemplate,
  repeatedFactorTemplate,
  rootOfSquaresTemplate,
  rootOnTheBottomTemplate,
  xExpByPartsTemplate,
} from './Q14.forms';

export const templates: Template[] = [
  // easy
  powerRuleTemplate,
  sumWithReciprocalTemplate,
  exponentialTemplate,
  linearSubstitutionTemplate,
  logByPartsTemplate,
  definitePolynomialTemplate,
  givenValuesTemplate,
  costFromMarginalTemplate,
  revenueFromMarginalTemplate,
  // medium
  fractionalPowerTemplate,
  simplifyFirstTemplate,
  curveFromSlopeTemplate,
  xTimesPowerTemplate,
  numeratorIsDerivativeTemplate,
  differenceOfSquaresTemplate,
  rootOnTheBottomTemplate,
  exponentialBracketTemplate,
  xExpByPartsTemplate,
  powerTimesLogTemplate,
  partialConstantsTemplate,
  partialIntegralTemplate,
  definiteLogExpTemplate,
  oddEvenTemplate,
  costAtOutputTemplate,
  demandFromMarginalTemplate,
  // complex
  divideFirstTemplate,
  shiftedPowerTemplate,
  exponentialFormTemplate,
  rootOfSquaresTemplate,
  parts2Template,
  repeatedFactorTemplate,
  irreducibleFactorTemplate,
  definiteSubstitutionTemplate,
  reflectionTemplate,
  absoluteValueTemplate,
  rootMarginalCostTemplate,
  averageCostTemplate,
  rationalMarginalRevenueTemplate,
] as Template[];
