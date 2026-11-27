/**
 * E08 Markets, revenue concepts and price determination: question templates. Every template is a
 * one-mark, four-option MCQ, as in the Paper 4 exam. Numeric templates offer the exact results of
 * named slips (AR for MR, AR = MC for MR = MC, minimum ATC for the shut-down price); curves are given
 * as schedules or straight-line equations. The templates live in helper files; only this file is
 * picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  afterShiftTemplate,
  arVsMrTemplate,
  bothShiftTemplate,
  elasticityFromRevenueTemplate,
  linearEquilibriumTemplate,
  lossOnEarlierTemplate,
  mrFromElasticityTemplate,
  mrScheduleTemplate,
  mrStepTemplate,
  profitFunctionsTemplate,
  profitTableTemplate,
  scheduleEquilibriumTemplate,
  shutdownLossTemplate,
  shutdownPriceTemplate,
  surplusShortageTemplate,
  trMaxTemplate,
} from './E08.numeric';
import {
  classifyExampleTemplate,
  equilibriumTermsTemplate,
  marketClassesTemplate,
  marketMeaningTemplate,
  mrSignTemplate,
  oppositeShiftsTemplate,
  principleTemplate,
  revenueTermsTemplate,
  sameDirectionTemplate,
  shutdownDecisionTemplate,
  singleShiftTemplate,
  straightLineTemplate,
  structureFeatureTemplate,
  structureTraitsTemplate,
  valueConceptsTemplate,
} from './E08.theory';

export const templates: Template[] = [
  // easy
  marketMeaningTemplate,
  marketClassesTemplate,
  structureFeatureTemplate,
  revenueTermsTemplate,
  arVsMrTemplate,
  mrStepTemplate,
  mrSignTemplate,
  principleTemplate,
  scheduleEquilibriumTemplate,
  equilibriumTermsTemplate,
  singleShiftTemplate,
  // medium
  valueConceptsTemplate,
  classifyExampleTemplate,
  structureTraitsTemplate,
  mrScheduleTemplate,
  trMaxTemplate,
  mrFromElasticityTemplate,
  shutdownDecisionTemplate,
  linearEquilibriumTemplate,
  surplusShortageTemplate,
  sameDirectionTemplate,
  // complex
  lossOnEarlierTemplate,
  elasticityFromRevenueTemplate,
  straightLineTemplate,
  profitTableTemplate,
  profitFunctionsTemplate,
  shutdownPriceTemplate,
  shutdownLossTemplate,
  afterShiftTemplate,
  bothShiftTemplate,
  oppositeShiftsTemplate,
] as Template[];
