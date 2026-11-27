/**
 * E11 Monopolistic competition and oligopoly: question templates. Paper 4 is MCQ-only in the exam, so
 * 25 of the 27 templates are one-mark, four-option MCQs: theory banks whose wrong options are named
 * confusions, and schedule questions whose wrong options are the exact results of named slips. Two are
 * two-mark true/false-with-reason templates. Curves are given in words or tables. The templates live
 * in helper files; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { nashInTableTemplate, oneDominantTemplate } from './E11.games';
import {
  equilibriumConditionsTemplate,
  excessCapacityTemplate,
  featureTermTemplate,
  longRunStatementsTemplate,
  marketCompareTemplate,
  marketSceneTemplate,
  profitScheduleTemplate,
  sellingCostGainTemplate,
  sellingOrProductionTemplate,
  shortRunLossTemplate,
  supernormalProfitTemplate,
  tfFeaturesTemplate,
} from './E11.monopolistic';
import {
  cartelQuotaTemplate,
  cartelStatementsTemplate,
  fringeSalesTemplate,
  kinkedCostChangeTemplate,
  kinkedElasticitiesTemplate,
  kinkedStatementsTemplate,
  leaderBestPriceTemplate,
  leaderKindTemplate,
  modelTermTemplate,
  oligopolyStatementsTemplate,
  oligopolyTypeTemplate,
  otherFormTemplate,
  tfOligopolyTemplate,
} from './E11.oligopoly';

export const templates: Template[] = [
  // easy
  featureTermTemplate,
  marketSceneTemplate,
  sellingOrProductionTemplate,
  supernormalProfitTemplate,
  oligopolyTypeTemplate,
  otherFormTemplate,
  leaderKindTemplate,
  tfFeaturesTemplate,
  // medium
  shortRunLossTemplate,
  equilibriumConditionsTemplate,
  longRunStatementsTemplate,
  oligopolyStatementsTemplate,
  modelTermTemplate,
  kinkedStatementsTemplate,
  kinkedElasticitiesTemplate,
  cartelStatementsTemplate,
  fringeSalesTemplate,
  nashInTableTemplate,
  tfOligopolyTemplate,
  // complex
  marketCompareTemplate,
  sellingCostGainTemplate,
  profitScheduleTemplate,
  excessCapacityTemplate,
  kinkedCostChangeTemplate,
  cartelQuotaTemplate,
  leaderBestPriceTemplate,
  oneDominantTemplate,
] as Template[];
