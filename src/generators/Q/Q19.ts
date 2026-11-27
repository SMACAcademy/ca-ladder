/**
 * Q19 Statistical description of data and sampling: question templates. All are one-mark,
 * four-option MCQs, as in the paper, whose wrong options are the results of named slips. The templates
 * live in helper files; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { percentageBarTemplate, pieAngleTemplate, pieValueTemplate, twoWayMissingTemplate } from './Q19.charts';
import {
  classificationTypeTemplate,
  collectionMethodTemplate,
  collectionSuitsTemplate,
  diagramChoiceTemplate,
  primaryOrSecondaryTemplate,
  tablePartTemplate,
  variableMatchTemplate,
  variableTypeTemplate,
} from './Q19.data';
import {
  classBoundariesTemplate,
  classMarkTemplate,
  cumulativeFrequencyTemplate,
  frequencyDensityTemplate,
  frequencyFromCumulativeTemplate,
  largestClassTemplate,
  ogiveCountTemplate,
  ogivePointTemplate,
  ogiveValueTemplate,
  polygonEndsTemplate,
  relativeFrequencyTemplate,
  tallestBarTemplate,
} from './Q19.frequency';
import {
  censusOrSampleTemplate,
  errorsStatementTemplate,
  samplesWithUnitTemplate,
  samplingMethodTemplate,
  samplingPrincipleTemplate,
  srsCountTemplate,
  stratifiedAllocationTemplate,
  stratifiedOtherTemplate,
  systematicSampleTemplate,
  termDefinitionTemplate,
} from './Q19.sampling';
import { tfGraphsTemplate, tfSamplingTemplate, tfTablesTemplate } from './Q19.tf';

export const templates: Template[] = [
  // easy
  primaryOrSecondaryTemplate,
  collectionMethodTemplate,
  variableTypeTemplate,
  classificationTypeTemplate,
  tablePartTemplate,
  diagramChoiceTemplate,
  pieAngleTemplate,
  classMarkTemplate,
  relativeFrequencyTemplate,
  censusOrSampleTemplate,
  termDefinitionTemplate,
  samplingMethodTemplate,
  srsCountTemplate,
  tfSamplingTemplate,
  // medium
  collectionSuitsTemplate,
  variableMatchTemplate,
  pieValueTemplate,
  percentageBarTemplate,
  classBoundariesTemplate,
  cumulativeFrequencyTemplate,
  frequencyFromCumulativeTemplate,
  frequencyDensityTemplate,
  polygonEndsTemplate,
  ogivePointTemplate,
  errorsStatementTemplate,
  samplingPrincipleTemplate,
  stratifiedAllocationTemplate,
  systematicSampleTemplate,
  tfTablesTemplate,
  tfGraphsTemplate,
  // complex
  twoWayMissingTemplate,
  largestClassTemplate,
  ogiveCountTemplate,
  ogiveValueTemplate,
  tallestBarTemplate,
  samplesWithUnitTemplate,
  stratifiedOtherTemplate,
] as Template[];
