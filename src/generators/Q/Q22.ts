/**
 * Q22 Probability: question templates. Every template is a one-mark, four-option MCQ whose wrong
 * options are the results of named slips. The templates live in helper files by concept; only this
 * file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import {
  additionFormulaTemplate,
  cardOrTemplate,
  divisibleTemplate,
  surveyThreeTemplate,
  surveyTwoTemplate,
} from './Q22.addition';
import { bayesThreeSourcesTemplate, bayesTwoSourcesTemplate, totalProbabilityTemplate, whichBagTemplate } from './Q22.bayes';
import {
  axiomValidTemplate,
  cardSingleTemplate,
  coinsHeadsTemplate,
  committeeTemplate,
  diceSumTemplate,
  leapYearTemplate,
  seatingTemplate,
  urnSingleTemplate,
} from './Q22.classical';
import {
  cardsTwoDrawTemplate,
  conditionalFormulaTemplate,
  conditionalTableTemplate,
  diceGivenTotalTemplate,
  drawThreeTemplate,
  drawTwoTemplate,
  secondBallTemplate,
} from './Q22.conditional';
import {
  expectationTableTemplate,
  gameGainTemplate,
  linearChangeTemplate,
  unknownConstantTemplate,
  varianceTableTemplate,
} from './Q22.expectation';
import {
  atLeastOneTemplate,
  bothOrNeitherTemplate,
  exactlyOneTemplate,
  independenceCheckTemplate,
  independentUnionTemplate,
  repeatedTriesTemplate,
} from './Q22.independence';
import { oddsCombinedTemplate, oddsToProbabilityTemplate, probabilityToOddsTemplate } from './Q22.odds';

export const templates: Template[] = [
  // easy
  coinsHeadsTemplate,
  diceSumTemplate,
  cardSingleTemplate,
  urnSingleTemplate,
  axiomValidTemplate,
  cardOrTemplate,
  additionFormulaTemplate,
  drawTwoTemplate,
  conditionalFormulaTemplate,
  bothOrNeitherTemplate,
  oddsToProbabilityTemplate,
  probabilityToOddsTemplate,
  expectationTableTemplate,
  // medium
  leapYearTemplate,
  divisibleTemplate,
  surveyTwoTemplate,
  conditionalTableTemplate,
  cardsTwoDrawTemplate,
  diceGivenTotalTemplate,
  independentUnionTemplate,
  atLeastOneTemplate,
  repeatedTriesTemplate,
  independenceCheckTemplate,
  totalProbabilityTemplate,
  varianceTableTemplate,
  gameGainTemplate,
  unknownConstantTemplate,
  // complex
  committeeTemplate,
  seatingTemplate,
  surveyThreeTemplate,
  drawThreeTemplate,
  secondBallTemplate,
  exactlyOneTemplate,
  bayesTwoSourcesTemplate,
  bayesThreeSourcesTemplate,
  whichBagTemplate,
  oddsCombinedTemplate,
  linearChangeTemplate,
] as Template[];
