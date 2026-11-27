/**
 * Q25 Regression: question templates. Every template is a one-mark, four-option MCQ whose wrong
 * options are the results of named slips. The templates live in helper files so each stays
 * readable; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import {
  codedCoefficientTemplate,
  codedSumsTemplate,
  rAfterCodingTemplate,
  reversedCodingTemplate,
} from './Q25.coding';
import {
  coefficientFromRTemplate,
  deviationSumsTemplate,
  otherCoefficientTemplate,
  possibleCoefficientTemplate,
  propertiesTemplate,
  rFromCoefficientsTemplate,
  rawDataTemplate,
  rawSumsTemplate,
  sdFromCoefficientsTemplate,
  sdFromLineTemplate,
  sdFromLinesTemplate,
} from './Q25.coefficients';
import {
  estimateFromMeansTemplate,
  estimateFromRTemplate,
  estimateNamedLinesTemplate,
  estimateRawTemplate,
  estimateXUnnamedTemplate,
  estimateYUnnamedTemplate,
} from './Q25.estimate';
import {
  coefficientFromLinesTemplate,
  identifyLinesTemplate,
  lineFromRTemplate,
  lineFromSummaryTemplate,
  meansFromLinesTemplate,
  meansFromSolvedTemplate,
  missingConstantTemplate,
  rFromLinesTemplate,
  slopeFromEquationTemplate,
} from './Q25.lines';

export const templates: Template[] = [
  // easy
  slopeFromEquationTemplate,
  lineFromSummaryTemplate,
  coefficientFromRTemplate,
  otherCoefficientTemplate,
  rFromCoefficientsTemplate,
  propertiesTemplate,
  meansFromLinesTemplate,
  estimateFromMeansTemplate,
  estimateNamedLinesTemplate,
  codedCoefficientTemplate,
  // medium
  lineFromRTemplate,
  deviationSumsTemplate,
  rawDataTemplate,
  possibleCoefficientTemplate,
  sdFromCoefficientsTemplate,
  meansFromSolvedTemplate,
  identifyLinesTemplate,
  rFromLinesTemplate,
  estimateYUnnamedTemplate,
  estimateXUnnamedTemplate,
  rAfterCodingTemplate,
  // complex
  rawSumsTemplate,
  sdFromLineTemplate,
  sdFromLinesTemplate,
  missingConstantTemplate,
  coefficientFromLinesTemplate,
  estimateRawTemplate,
  estimateFromRTemplate,
  codedSumsTemplate,
  reversedCodingTemplate,
] as Template[];
