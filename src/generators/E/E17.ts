/**
 * E17 Demand for money: question templates. Every template is a one-mark, four-option MCQ, as in the
 * Paper 4 exam. Numeric templates (Fisher, Cambridge, the three motives added up, the square root
 * rule, Friedman's wealth) offer the exact results of named slips; word templates cover the functions
 * of money and each theory. The templates live in helper files; only this file is picked up by the
 * catalogue.
 */
import type { Template } from '../api';
import {
  aggregateSpeculativeTemplate,
  cambridgeDemandTemplate,
  cambridgeKTemplate,
  cambridgePriceTemplate,
  fisherExpandedTemplate,
  fisherNewPriceTemplate,
  fisherVelocityTemplate,
  friedmanWealthTemplate,
  keynesTotalTemplate,
  squareRootRuleTemplate,
  squareRootScaleTemplate,
} from './E17.numeric';
import {
  demandFactorTemplate,
  cambridgeIdeasTemplate,
  demandNatureTemplate,
  fisherIdeasTemplate,
  friedmanDeterminantsTemplate,
  inventoryIdeaTemplate,
  keynesMotiveTemplate,
  liquidityTrapTemplate,
  moneyFunctionTemplate,
  moneyQualityTemplate,
  speculativeLogicTemplate,
  theoryCompareTemplate,
  tobinPortfolioTemplate,
} from './E17.theory';

export const templates: Template[] = [
  // easy
  moneyFunctionTemplate,
  moneyQualityTemplate,
  demandFactorTemplate,
  fisherVelocityTemplate,
  cambridgeDemandTemplate,
  keynesMotiveTemplate,
  // medium
  demandNatureTemplate,
  fisherExpandedTemplate,
  cambridgeKTemplate,
  keynesTotalTemplate,
  speculativeLogicTemplate,
  squareRootRuleTemplate,
  inventoryIdeaTemplate,
  friedmanDeterminantsTemplate,
  tobinPortfolioTemplate,
  fisherIdeasTemplate,
  cambridgeIdeasTemplate,
  // complex
  fisherNewPriceTemplate,
  cambridgePriceTemplate,
  aggregateSpeculativeTemplate,
  liquidityTrapTemplate,
  squareRootScaleTemplate,
  friedmanWealthTemplate,
  theoryCompareTemplate,
] as Template[];
