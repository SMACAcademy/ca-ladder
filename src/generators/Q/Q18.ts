/**
 * Q18 Blood relations: question templates. Every template is a one-mark, four-option MCQ drawn
 * from a hidden family model, with wrong options that are named slips. Relations are given in
 * words only; no question needs a family-tree diagram. The templates live in helper files by
 * concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  chainFourTemplate,
  chainGreatTemplate,
  chainThreeTemplate,
  chainTwoTemplate,
  inLawDirectTemplate,
  inLawFourTemplate,
  inLawThreeTemplate,
  possessiveThreeTemplate,
  possessiveTwoTemplate,
  uncleByMarriageTemplate,
} from './Q18.chain';
import { codeFourTemplate, codeThreeTemplate, codeTrueTemplate, codeTwoTemplate, encodeThreeTemplate, encodeTwoTemplate } from './Q18.code';
import {
  pathWordsTemplate,
  photoEquationOnlyTemplate,
  photoEquationTemplate,
  photoNestedTemplate,
  photoOnlyTemplate,
  photoTwoStepsTemplate,
} from './Q18.photo';
import {
  cannotBeDeterminedTemplate,
  countSexTemplate,
  puzzleCoupleTemplate,
  puzzleRelationLargeTemplate,
  puzzleRelationTemplate,
  puzzleTrueTemplate,
  puzzleWhoTemplate,
  whoseSexTemplate,
} from './Q18.puzzle';
import { meaningTemplate, reverseTemplate } from './Q18.words';

export const templates: Template[] = [
  // easy
  meaningTemplate,
  reverseTemplate,
  pathWordsTemplate,
  chainTwoTemplate,
  possessiveTwoTemplate,
  photoTwoStepsTemplate,
  codeTwoTemplate,
  encodeTwoTemplate,
  inLawDirectTemplate,
  whoseSexTemplate,
  // medium
  chainThreeTemplate,
  possessiveThreeTemplate,
  photoOnlyTemplate,
  photoEquationTemplate,
  codeThreeTemplate,
  encodeThreeTemplate,
  inLawThreeTemplate,
  countSexTemplate,
  puzzleRelationTemplate,
  puzzleCoupleTemplate,
  chainGreatTemplate,
  uncleByMarriageTemplate,
  // complex
  chainFourTemplate,
  photoNestedTemplate,
  photoEquationOnlyTemplate,
  codeFourTemplate,
  codeTrueTemplate,
  inLawFourTemplate,
  cannotBeDeterminedTemplate,
  puzzleRelationLargeTemplate,
  puzzleWhoTemplate,
  puzzleTrueTemplate,
] as Template[];
