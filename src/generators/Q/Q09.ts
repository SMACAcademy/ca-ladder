/**
 * Q09 Combinations: question templates. Every template is a one-mark, four-option MCQ whose wrong
 * options are the results of named slips. The templates live in helper files by concept; only this
 * file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  complementTemplate,
  edgeValuesTemplate,
  factorialEquationTemplate,
  factorialRatioTemplate,
  findNAndRTemplate,
  fromPermutationTemplate,
  neighboursTemplate,
  noMeaningTemplate,
  pascalSumTemplate,
  pascalTwiceTemplate,
  shiftTemplate,
  valueTemplate,
  whichTaskTemplate,
} from './Q09.basics';
import {
  atLeastOneTemplate,
  atLeastOrMostTemplate,
  crossRefuseTemplate,
  includeExcludeTemplate,
  refuseTogetherTemplate,
  sectionLimitsTemplate,
  teamTemplate,
  threeKindsTemplate,
  twoGroupsTemplate,
} from './Q09.conditions';
import {
  diagonalsTemplate,
  handshakesTemplate,
  linesCollinearTemplate,
  pointsTemplate,
  trianglesCollinearTemplate,
} from './Q09.geometry';
import { equalGroupsTemplate, selectArrangeTemplate, unequalGroupsTemplate } from './Q09.groups';
import { alikeTemplate, eachSectionTemplate, lettersTemplate, someOrAllTemplate, votesTemplate } from './Q09.subsets';

export const templates: Template[] = [
  // easy
  whichTaskTemplate,
  fromPermutationTemplate,
  valueTemplate,
  edgeValuesTemplate,
  noMeaningTemplate,
  complementTemplate,
  includeExcludeTemplate,
  twoGroupsTemplate,
  someOrAllTemplate,
  pointsTemplate,
  diagonalsTemplate,
  // medium
  findNAndRTemplate,
  shiftTemplate,
  factorialEquationTemplate,
  pascalSumTemplate,
  refuseTogetherTemplate,
  threeKindsTemplate,
  atLeastOneTemplate,
  atLeastOrMostTemplate,
  alikeTemplate,
  eachSectionTemplate,
  votesTemplate,
  handshakesTemplate,
  trianglesCollinearTemplate,
  unequalGroupsTemplate,
  selectArrangeTemplate,
  // complex
  pascalTwiceTemplate,
  neighboursTemplate,
  factorialRatioTemplate,
  crossRefuseTemplate,
  teamTemplate,
  sectionLimitsTemplate,
  lettersTemplate,
  linesCollinearTemplate,
  equalGroupsTemplate,
] as Template[];
