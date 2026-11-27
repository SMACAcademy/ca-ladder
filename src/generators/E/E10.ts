/**
 * E10 Monopoly: question templates. Paper 4 is MCQ-only in the exam, so all but two templates are
 * one-mark MCQs, and numeric ideas offer the results of named slips as the wrong options. Curves are
 * given in words, as demand lines or as tables. The templates live in helper files; only this file
 * is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  againstCompetitionTemplate,
  bestProfitTemplate,
  deadWeightTemplate,
  equilibriumTableTemplate,
  firstDegreeTemplate,
  fixedCostRiseTemplate,
  higherPriceTemplate,
  marginalCostRiseTemplate,
  mrFromLineTemplate,
  mrFromScheduleTemplate,
  naturalMonopolyTemplate,
  outputFromLineTemplate,
  priceFromLineTemplate,
  profitFromAveragesTemplate,
  revenuePeakTemplate,
  transferGainTemplate,
  twoMarketPricesTemplate,
  verdictTemplate,
} from './E10.numbers';
import {
  conditionTemplate,
  degreeSceneTemplate,
  effectStatementsTemplate,
  monopolyFeatureTemplate,
  monopolyTermTemplate,
  sourceSceneTemplate,
  tfLossesTemplate,
  tfVersusTemplate,
} from './E10.theory';

export const templates: Template[] = [
  // easy
  monopolyTermTemplate,
  monopolyFeatureTemplate,
  mrFromScheduleTemplate,
  mrFromLineTemplate,
  equilibriumTableTemplate,
  profitFromAveragesTemplate,
  degreeSceneTemplate,
  // medium
  sourceSceneTemplate,
  naturalMonopolyTemplate,
  revenuePeakTemplate,
  outputFromLineTemplate,
  priceFromLineTemplate,
  bestProfitTemplate,
  verdictTemplate,
  tfLossesTemplate,
  conditionTemplate,
  transferGainTemplate,
  higherPriceTemplate,
  // complex
  fixedCostRiseTemplate,
  marginalCostRiseTemplate,
  firstDegreeTemplate,
  twoMarketPricesTemplate,
  againstCompetitionTemplate,
  deadWeightTemplate,
  effectStatementsTemplate,
  tfVersusTemplate,
] as Template[];
