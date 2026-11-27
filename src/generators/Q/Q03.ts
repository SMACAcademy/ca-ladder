/**
 * Q03 Equations: question templates. Every template is a one-mark, four-option MCQ whose wrong
 * options are the results of named slips. The templates live in helper files by concept; only this
 * file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { allRootsTemplate, missingCoefficientTemplate, rootByTrialTemplate } from './Q03.cubic';
import {
  conjugateRootTemplate,
  discriminantTemplate,
  equalRootsTemplate,
  exponentialTemplate,
  factorRootsTemplate,
  formFromRootsTemplate,
  natureTemplate,
  newEquationTemplate,
  plotFencingTemplate,
  shareFallsTemplate,
  specialRootsTemplate,
  squareRootTemplate,
  sumOfCubesTemplate,
  sumOfSquaresTemplate,
  sumProductTemplate,
  xPlusReciprocalTemplate,
} from './Q03.quadratic';
import {
  degreeTemplate,
  fractionsTemplate,
  identityTemplate,
  linearSolveTemplate,
  marketPriceTemplate,
  partOfNumberTemplate,
  twoDigitTemplate,
} from './Q03.simple';
import {
  agesTemplate,
  crossMultiplicationTemplate,
  digitsReversedTemplate,
  eliminationTemplate,
  fractionTwoConditionsTemplate,
  pairwiseSumsTemplate,
  reciprocalPairTemplate,
  reciprocalThreeTemplate,
  threeUnknownsTemplate,
} from './Q03.simultaneous';

export const templates: Template[] = [
  // easy
  linearSolveTemplate,
  identityTemplate,
  degreeTemplate,
  partOfNumberTemplate,
  pairwiseSumsTemplate,
  factorRootsTemplate,
  discriminantTemplate,
  sumProductTemplate,
  formFromRootsTemplate,
  rootByTrialTemplate,
  // medium
  fractionsTemplate,
  twoDigitTemplate,
  marketPriceTemplate,
  eliminationTemplate,
  crossMultiplicationTemplate,
  reciprocalPairTemplate,
  threeUnknownsTemplate,
  fractionTwoConditionsTemplate,
  digitsReversedTemplate,
  natureTemplate,
  equalRootsTemplate,
  specialRootsTemplate,
  sumOfSquaresTemplate,
  conjugateRootTemplate,
  allRootsTemplate,
  plotFencingTemplate,
  // complex
  sumOfCubesTemplate,
  reciprocalThreeTemplate,
  agesTemplate,
  shareFallsTemplate,
  exponentialTemplate,
  xPlusReciprocalTemplate,
  squareRootTemplate,
  newEquationTemplate,
  missingCoefficientTemplate,
] as Template[];
