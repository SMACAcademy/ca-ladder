/**
 * Q20 Measures of central tendency: question templates. Every template is a one-mark, four-option
 * MCQ whose wrong options are the results of named slips, for the negative-marking Paper 3. The
 * templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import {
  averagePriceTemplate,
  averageSpeedUnequalTemplate,
  amGmHmTemplate,
  gmFourNumbersTemplate,
  gmGrowthRateTemplate,
  gmNumbersTemplate,
  hmAverageSpeedTemplate,
  hmFrequencyTemplate,
} from './Q20.gmhm';
import {
  amDiscreteTemplate,
  amGroupedTemplate,
  amRawTemplate,
  amStepDeviationTemplate,
  combinedFindOtherTemplate,
  combinedMeanTwoTemplate,
  correctedCombinedTemplate,
  correctedMeanTemplate,
  missingTwoFrequenciesTemplate,
  missingValueTemplate,
  originScaleMeanTemplate,
  originScaleRelationTemplate,
  weightedMeanTemplate,
  weightedMixQuantityTemplate,
  weightedPassPercentTemplate,
} from './Q20.mean';
import {
  empiricalRelationTemplate,
  empiricalTransformTemplate,
  medianDiscreteTemplate,
  medianGroupedTemplate,
  medianMissingFrequenciesTemplate,
  medianRawTemplate,
  modeDiscreteTemplate,
  modeGroupedTemplate,
  percentileGroupedTemplate,
  quartileGroupedTemplate,
  quartileRawTemplate,
} from './Q20.position';
import { chooseMeasureTemplate, propertyFalseTemplate, propertyTrueTemplate } from './Q20.theory';

export const templates: Template[] = [
  // easy
  amRawTemplate,
  amDiscreteTemplate,
  amGroupedTemplate,
  originScaleMeanTemplate,
  combinedMeanTwoTemplate,
  missingValueTemplate,
  weightedMeanTemplate,
  medianRawTemplate,
  medianDiscreteTemplate,
  modeDiscreteTemplate,
  empiricalRelationTemplate,
  gmNumbersTemplate,
  hmAverageSpeedTemplate,
  chooseMeasureTemplate,
  // medium
  amStepDeviationTemplate,
  originScaleRelationTemplate,
  correctedMeanTemplate,
  combinedFindOtherTemplate,
  weightedPassPercentTemplate,
  medianGroupedTemplate,
  quartileRawTemplate,
  quartileGroupedTemplate,
  modeGroupedTemplate,
  gmGrowthRateTemplate,
  averagePriceTemplate,
  amGmHmTemplate,
  propertyTrueTemplate,
  propertyFalseTemplate,
  // complex
  missingTwoFrequenciesTemplate,
  correctedCombinedTemplate,
  weightedMixQuantityTemplate,
  percentileGroupedTemplate,
  medianMissingFrequenciesTemplate,
  empiricalTransformTemplate,
  gmFourNumbersTemplate,
  averageSpeedUnequalTemplate,
  hmFrequencyTemplate,
] as Template[];
