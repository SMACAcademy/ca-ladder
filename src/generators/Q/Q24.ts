/**
 * Q24 Correlation: question templates. Every template is a one-mark, four-option MCQ whose wrong
 * options are the results of named slips (Paper 3 is objective). The templates live in helper files
 * so each stays readable; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { concurrentFindCTemplate, concurrentFindPairsTemplate, concurrentFromCountTemplate, concurrentFromSeriesTemplate } from './Q24.concurrent';
import {
  covarianceDataTemplate,
  pearsonCorrectedPairTemplate,
  pearsonDeviationDataTemplate,
  pearsonDirectDataTemplate,
  pearsonDirectSumsTemplate,
  rFromDeviationSumsTemplate,
  rFromProductSumTemplate,
  rFromSumVarianceTemplate,
  varianceFromCovarianceTemplate,
} from './Q24.pearson';
import {
  determinationPercentTemplate,
  nonDeterminationTemplate,
  propertiesTemplate,
  rFromDeterminationTemplate,
  scatterFromDataTemplate,
  scatterPatternTemplate,
  zeroCurvedTemplate,
} from './Q24.properties';
import {
  spearmanCorrectedTemplate,
  spearmanD2FromRTemplate,
  spearmanFromD2Template,
  spearmanOneTieTemplate,
  spearmanRanksTemplate,
  spearmanTieOfThreeTemplate,
  spearmanTiesBothTemplate,
} from './Q24.rank';
import { assumedMeanTemplate, covarianceAfterScaleTemplate, originScaleCodedTemplate, originScaleSignTemplate } from './Q24.scale';

export const templates: Template[] = [
  // easy
  scatterPatternTemplate,
  rFromProductSumTemplate,
  rFromDeviationSumsTemplate,
  originScaleSignTemplate,
  spearmanFromD2Template,
  spearmanRanksTemplate,
  concurrentFromCountTemplate,
  propertiesTemplate,
  determinationPercentTemplate,
  nonDeterminationTemplate,
  // medium
  scatterFromDataTemplate,
  pearsonDeviationDataTemplate,
  covarianceDataTemplate,
  pearsonDirectSumsTemplate,
  pearsonDirectDataTemplate,
  originScaleCodedTemplate,
  spearmanD2FromRTemplate,
  spearmanCorrectedTemplate,
  spearmanOneTieTemplate,
  concurrentFromSeriesTemplate,
  rFromDeterminationTemplate,
  varianceFromCovarianceTemplate,
  // complex
  zeroCurvedTemplate,
  pearsonCorrectedPairTemplate,
  rFromSumVarianceTemplate,
  assumedMeanTemplate,
  covarianceAfterScaleTemplate,
  spearmanTieOfThreeTemplate,
  spearmanTiesBothTemplate,
  concurrentFindCTemplate,
  concurrentFindPairsTemplate,
] as Template[];
