/**
 * E13 National income accounting: question templates. Paper 4 is MCQ-only in the exam, so most
 * templates are one-mark, four-option MCQs whose wrong options are the results of named slips;
 * a few two-mark true/false-with-reason templates test the same ideas in words. The templates live
 * in helper files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  basicPricesTemplate,
  gnpFromGdpTemplate,
  ndpFcFromGdpMpTemplate,
  nnpFcFromGdpMpTemplate,
  termDefinitionTemplate,
  tfAggregateTemplate,
} from './E13.aggregates';
import {
  diFromPiTemplate,
  incomeMethodNationalTemplate,
  incomeMethodNdpTemplate,
  niToDiTemplate,
  nnpMpToPiTemplate,
  piFromNiTemplate,
  reconcileMethodsTemplate,
  tfIncomeMethodTemplate,
  tfPiDiTemplate,
} from './E13.income';
import {
  expenditureGdpTemplate,
  expenditureNdpFcTemplate,
  expenditureToNiTemplate,
  includedItemsSumTemplate,
  includedOrNotTemplate,
  tfIncludedTemplate,
  valueAddedChainTemplate,
  valueAddedEconomyTemplate,
  valueAddedFirmTemplate,
} from './E13.product';
import {
  deflateNominalTemplate,
  deflatorTemplate,
  indiaConstantGrowthTemplate,
  indiaGvaToGdpTemplate,
  indiaMeasurementTemplate,
  realGrowthTemplate,
  realPerCapitaTemplate,
  tfRealNominalTemplate,
} from './E13.real';
import { measurementDifficultyTemplate, tfWelfareTemplate, welfareScenarioTemplate } from './E13.welfare';

export const templates: Template[] = [
  // easy
  termDefinitionTemplate,
  gnpFromGdpTemplate,
  ndpFcFromGdpMpTemplate,
  piFromNiTemplate,
  diFromPiTemplate,
  valueAddedFirmTemplate,
  expenditureGdpTemplate,
  includedOrNotTemplate,
  deflateNominalTemplate,
  indiaMeasurementTemplate,
  tfIncludedTemplate,
  tfWelfareTemplate,
  // medium
  basicPricesTemplate,
  nnpFcFromGdpMpTemplate,
  niToDiTemplate,
  incomeMethodNdpTemplate,
  valueAddedChainTemplate,
  expenditureNdpFcTemplate,
  deflatorTemplate,
  realGrowthTemplate,
  indiaGvaToGdpTemplate,
  welfareScenarioTemplate,
  measurementDifficultyTemplate,
  tfAggregateTemplate,
  tfRealNominalTemplate,
  // complex
  nnpMpToPiTemplate,
  incomeMethodNationalTemplate,
  reconcileMethodsTemplate,
  valueAddedEconomyTemplate,
  expenditureToNiTemplate,
  includedItemsSumTemplate,
  realPerCapitaTemplate,
  indiaConstantGrowthTemplate,
  tfPiDiTemplate,
  tfIncomeMethodTemplate,
] as Template[];
