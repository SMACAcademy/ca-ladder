/**
 * Q08 Permutations: question templates. Every template is a one-mark, four-option MCQ whose wrong
 * options are the results of named slips. The templates live in helper files by concept; only this
 * file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  addAlternativesTemplate,
  factorialQuotientTemplate,
  findNRatioTemplate,
  multiplyChoicesTemplate,
  postsTemplate,
  reciprocalSumTemplate,
  recurrenceTemplate,
  routeEitherTemplate,
  solveFactorialTemplate,
  wordsOfLengthTemplate,
} from './Q08.counting';
import { aboveLimitTemplate, anyLengthTemplate, digitSumTemplate, evenNumbersTemplate, withZeroTemplate } from './Q08.digits';
import {
  alternateRowTemplate,
  bothEndsTemplate,
  fixedEndTemplate,
  gapsTemplate,
  necklaceTemplate,
  neverTogetherTemplate,
  particularThingTemplate,
  roundTableTemplate,
  roundTogetherTemplate,
  subjectBlocksTemplate,
  togetherPairTemplate,
} from './Q08.restrict';
import {
  alikeTogetherTemplate,
  alikeWordTemplate,
  codeWithRepeatTemplate,
  repeatCodesTemplate,
  vowelPlacesTemplate,
  vowelsTogetherTemplate,
  wordRankTemplate,
} from './Q08.words';

export const templates: Template[] = [
  // easy
  multiplyChoicesTemplate,
  addAlternativesTemplate,
  factorialQuotientTemplate,
  postsTemplate,
  fixedEndTemplate,
  togetherPairTemplate,
  repeatCodesTemplate,
  wordsOfLengthTemplate,
  evenNumbersTemplate,
  roundTableTemplate,
  // medium
  routeEitherTemplate,
  solveFactorialTemplate,
  findNRatioTemplate,
  particularThingTemplate,
  bothEndsTemplate,
  neverTogetherTemplate,
  subjectBlocksTemplate,
  alikeWordTemplate,
  vowelsTogetherTemplate,
  vowelPlacesTemplate,
  withZeroTemplate,
  aboveLimitTemplate,
  roundTogetherTemplate,
  necklaceTemplate,
  // complex
  reciprocalSumTemplate,
  recurrenceTemplate,
  gapsTemplate,
  alternateRowTemplate,
  alikeTogetherTemplate,
  codeWithRepeatTemplate,
  wordRankTemplate,
  digitSumTemplate,
  anyLengthTemplate,
] as Template[];
