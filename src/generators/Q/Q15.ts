/**
 * Q15 Number series, coding-decoding and odd man out: question templates. Every template is a
 * one-mark, four-option MCQ whose wrong options are the results of named slips, and every question
 * is kept only when it has one defensible answer under the common rules (Q15.shared). The
 * templates live in helper files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { letterBlanksHiddenBlockTemplate, letterBlanksTemplate } from './Q15.blanks';
import {
  decodeShiftTemplate,
  letterGroupNextTemplate,
  letterNumberCodeTemplate,
  letterRisingGapNextTemplate,
  letterStepNextTemplate,
  oppositeLetterCodeTemplate,
  positionShiftCodeTemplate,
  reverseShiftCodeTemplate,
  shiftCodeTemplate,
} from './Q15.letters';
import { oddLetterNumberPairTemplate, oddNumberOutTemplate, oddPairOutTemplate } from './Q15.oddout';
import {
  alternatingMixedMissingTemplate,
  alternatingNextTemplate,
  alternatingNthTermTemplate,
  alternatingOperationsNextTemplate,
  apNextTemplate,
  cubeSeriesNextTemplate,
  multiplyAddNextTemplate,
  ratioNextTemplate,
  risingDifferenceNextTemplate,
  secondDifferenceMissingTemplate,
  specialDifferenceNextTemplate,
  squareCubeAlternateNextTemplate,
  squareSeriesNextTemplate,
  successiveMultiplierNextTemplate,
  wrongTermTemplate,
} from './Q15.series';
import { digitLetterDecodeTemplate, letterDigitCodeTemplate, sentenceCodeTemplate } from './Q15.substitution';

export const templates: Template[] = [
  // easy
  apNextTemplate,
  risingDifferenceNextTemplate,
  ratioNextTemplate,
  squareSeriesNextTemplate,
  alternatingNextTemplate,
  letterStepNextTemplate,
  letterBlanksTemplate,
  shiftCodeTemplate,
  oppositeLetterCodeTemplate,
  letterDigitCodeTemplate,
  oddNumberOutTemplate,
  // medium
  secondDifferenceMissingTemplate,
  specialDifferenceNextTemplate,
  multiplyAddNextTemplate,
  successiveMultiplierNextTemplate,
  cubeSeriesNextTemplate,
  alternatingMixedMissingTemplate,
  letterRisingGapNextTemplate,
  letterBlanksHiddenBlockTemplate,
  decodeShiftTemplate,
  letterNumberCodeTemplate,
  oddLetterNumberPairTemplate,
  // complex
  wrongTermTemplate,
  alternatingOperationsNextTemplate,
  squareCubeAlternateNextTemplate,
  alternatingNthTermTemplate,
  letterGroupNextTemplate,
  positionShiftCodeTemplate,
  reverseShiftCodeTemplate,
  sentenceCodeTemplate,
  digitLetterDecodeTemplate,
  oddPairOutTemplate,
] as Template[];
