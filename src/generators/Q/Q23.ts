/**
 * Q23 Theoretical distributions: question templates. Every template is a one-mark, four-option MCQ
 * whose wrong options are the results of named slips. The templates live in helper files by
 * distribution; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import {
  binomialAtLeastKTemplate,
  binomialAtLeastOneTemplate,
  binomialAtMostTemplate,
  binomialBimodalTemplate,
  binomialCoinsTemplate,
  binomialDiceTemplate,
  binomialExactlyTemplate,
  binomialMeanTemplate,
  binomialModeTemplate,
  binomialPFromMeanSdTemplate,
  binomialSdTemplate,
} from './Q23.binomial';
import {
  normalBetweenSidesTemplate,
  normalCutOffTemplate,
  normalFindMeanSdTemplate,
  normalInflexionTemplate,
  normalMdQdTemplate,
  normalPropertiesTemplate,
  normalQuartilesTemplate,
  normalSameSideTemplate,
  normalTailAreaTemplate,
  normalTwoTailCountTemplate,
  normalTwoTailTemplate,
  normalUnknownMeanTemplate,
  normalZScoreTemplate,
} from './Q23.normal';
import {
  poissonAtMostTemplate,
  poissonFittingTemplate,
  poissonRatioMeanTemplate,
  poissonTermTemplate,
  poissonTwoApartTemplate,
  poissonZeroFromVarianceTemplate,
} from './Q23.poisson';

export const templates: Template[] = [
  // easy
  binomialExactlyTemplate,
  binomialCoinsTemplate,
  binomialMeanTemplate,
  binomialSdTemplate,
  poissonTermTemplate,
  poissonZeroFromVarianceTemplate,
  normalInflexionTemplate,
  normalPropertiesTemplate,
  normalZScoreTemplate,
  normalTailAreaTemplate,
  // medium
  binomialAtLeastOneTemplate,
  binomialAtMostTemplate,
  binomialModeTemplate,
  poissonAtMostTemplate,
  poissonRatioMeanTemplate,
  normalQuartilesTemplate,
  normalMdQdTemplate,
  normalBetweenSidesTemplate,
  normalSameSideTemplate,
  normalTwoTailTemplate,
  // complex
  binomialAtLeastKTemplate,
  binomialDiceTemplate,
  binomialBimodalTemplate,
  binomialPFromMeanSdTemplate,
  poissonTwoApartTemplate,
  poissonFittingTemplate,
  normalTwoTailCountTemplate,
  normalFindMeanSdTemplate,
  normalCutOffTemplate,
  normalUnknownMeanTemplate,
] as Template[];
