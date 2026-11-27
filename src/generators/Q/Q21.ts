/**
 * Q21 Measures of dispersion: question templates. Every template is a one-mark, four-option MCQ
 * whose wrong options are the results of named slips. The templates live in helper files so each
 * stays readable; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { mdCoefficientTemplate, mdDiscreteTemplate, mdMeanRawTemplate, mdMedianRawTemplate } from './Q21.deviation';
import {
  qdCoefficientTemplate,
  qdFromCoefficientTemplate,
  qdFromQuartilesTemplate,
  qdGroupedTemplate,
  qdRawTemplate,
  rangeCoefficientTemplate,
  rangeFromCoefficientTemplate,
  rangeGroupedTemplate,
} from './Q21.range';
import {
  cvAfterTransformTemplate,
  cvCompareTemplate,
  cvFromSummaryTemplate,
  cvFromSumsTemplate,
  cvRawTemplate,
  originScaleWordsTemplate,
  propertiesTemplate,
  relationTemplate,
  sdFirstNTemplate,
  sdShiftScaleTemplate,
  unitConversionTemplate,
  varianceStepChangeTemplate,
} from './Q21.relative';
import {
  combinedEqualMeansTemplate,
  combinedMissingGroupTemplate,
  combinedSdTemplate,
  sdAssumedMeanTemplate,
  sdCorrectedTemplate,
  sdDiscreteTemplate,
  sdFromSumsTemplate,
  sdRawTemplate,
  sdStepGroupedTemplate,
  sdTwoValuesTemplate,
  varianceRawTemplate,
} from './Q21.sd';

export const templates: Template[] = [
  // easy
  rangeCoefficientTemplate,
  qdFromQuartilesTemplate,
  qdCoefficientTemplate,
  mdMeanRawTemplate,
  sdRawTemplate,
  varianceRawTemplate,
  sdTwoValuesTemplate,
  sdShiftScaleTemplate,
  originScaleWordsTemplate,
  cvFromSummaryTemplate,
  propertiesTemplate,
  // medium
  rangeGroupedTemplate,
  rangeFromCoefficientTemplate,
  qdRawTemplate,
  mdMedianRawTemplate,
  mdCoefficientTemplate,
  sdFromSumsTemplate,
  sdAssumedMeanTemplate,
  sdDiscreteTemplate,
  combinedEqualMeansTemplate,
  varianceStepChangeTemplate,
  unitConversionTemplate,
  cvRawTemplate,
  cvCompareTemplate,
  sdFirstNTemplate,
  relationTemplate,
  // complex
  qdGroupedTemplate,
  qdFromCoefficientTemplate,
  mdDiscreteTemplate,
  sdStepGroupedTemplate,
  sdCorrectedTemplate,
  combinedSdTemplate,
  combinedMissingGroupTemplate,
  cvAfterTransformTemplate,
  cvFromSumsTemplate,
] as Template[];
