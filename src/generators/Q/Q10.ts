/**
 * Q10 Arithmetic and geometric progressions: question templates. Every template is a one-mark,
 * four-option MCQ whose wrong options are the results of named slips. The templates live in helper
 * files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  apFromTwoTermsTemplate,
  apNthTermTemplate,
  apOrGpTemplate,
  apSavingsTemplate,
  apSumMultiplesTemplate,
  apSumTemplate,
  apWhichTermTemplate,
  termFromSumTemplate,
} from './Q10.ap';
import {
  gpFromTwoTermsTemplate,
  gpGrowthTotalTemplate,
  gpNthTermTemplate,
  gpSumFractionRatioTemplate,
  gpSumRoundsTemplate,
  gpSumTemplate,
  gpSumToLastTermTemplate,
  gpThreeNumbersTemplate,
} from './Q10.gp';
import { bouncingBallTemplate, infiniteRatioTemplate, infiniteSumTemplate, recurringDecimalTemplate, sumExistsTemplate } from './Q10.infinite';
import {
  amOrGmTemplate,
  fenceTemplate,
  insertAmsTemplate,
  insertGmsTemplate,
  leastSumTemplate,
  leastValueTemplate,
  numbersFromMeansTemplate,
} from './Q10.means';
import { powerRangeTemplate, powerSumTemplate, productSeriesTemplate, sumFirstTemplate } from './Q10.series';

export const templates: Template[] = [
  // easy
  apNthTermTemplate,
  apWhichTermTemplate,
  apOrGpTemplate,
  apSumTemplate,
  gpNthTermTemplate,
  gpSumTemplate,
  amOrGmTemplate,
  leastSumTemplate,
  infiniteSumTemplate,
  sumExistsTemplate,
  powerSumTemplate,
  sumFirstTemplate,
  // medium
  apFromTwoTermsTemplate,
  apSumMultiplesTemplate,
  apSavingsTemplate,
  gpSumRoundsTemplate,
  gpFromTwoTermsTemplate,
  insertAmsTemplate,
  insertGmsTemplate,
  leastValueTemplate,
  recurringDecimalTemplate,
  infiniteRatioTemplate,
  productSeriesTemplate,
  // complex
  termFromSumTemplate,
  gpSumToLastTermTemplate,
  gpSumFractionRatioTemplate,
  gpGrowthTotalTemplate,
  gpThreeNumbersTemplate,
  numbersFromMeansTemplate,
  fenceTemplate,
  bouncingBallTemplate,
  powerRangeTemplate,
] as Template[];
