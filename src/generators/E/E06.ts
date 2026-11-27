/**
 * E06 Theory of production: question templates. Every template is a one-mark, four-option MCQ, as in
 * the Paper 4 exam; schedule questions offer the results of named slips as the wrong options, and
 * curves are given as tables or in words. The templates live in helper files by idea; only this file
 * is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  capitalKindTemplate,
  capitalWealthTemplate,
  economistsTemplate,
  enterpriseObjectiveTemplate,
  enterpriseProblemTemplate,
  entrepreneurTemplate,
  factorRewardTemplate,
  formationStageTemplate,
  isItProductionTemplate,
  landOrLabourTemplate,
  profitIdeasTemplate,
  utilityKindTemplate,
} from './E06.factors';
import {
  isocostEndPointsTemplate,
  isocostOtherInputTemplate,
  isoquantIdeasTemplate,
  leastCostCombinationTemplate,
  mrtsTwoCombinationsTemplate,
  nextRowTemplate,
  substituteVerdictTemplate,
} from './E06.isoquant';
import { cobbDouglasReturnsTemplate, cobbDouglasTimesTemplate, returnsFromPercentTemplate, returnsFromTableTemplate, scaleCausesTemplate } from './E06.scale';
import {
  apAfterHireTemplate,
  apFromTpTemplate,
  functionIdeasTemplate,
  lawIdeasTemplate,
  marginalFallsFromTemplate,
  mpFromApTemplate,
  mpFromTpTemplate,
  mpMeetsApTemplate,
  shortOrLongRunTemplate,
  stageFromBehaviourTemplate,
  stageFromScheduleTemplate,
  stageTwoRangeTemplate,
  tpFromMpTemplate,
} from './E06.schedule';

export const templates: Template[] = [
  // easy
  utilityKindTemplate,
  factorRewardTemplate,
  capitalKindTemplate,
  shortOrLongRunTemplate,
  mpFromTpTemplate,
  apFromTpTemplate,
  tpFromMpTemplate,
  returnsFromPercentTemplate,
  isocostEndPointsTemplate,
  isoquantIdeasTemplate,
  // medium
  isItProductionTemplate,
  landOrLabourTemplate,
  formationStageTemplate,
  enterpriseObjectiveTemplate,
  enterpriseProblemTemplate,
  economistsTemplate,
  functionIdeasTemplate,
  mpFromApTemplate,
  mpMeetsApTemplate,
  stageFromBehaviourTemplate,
  marginalFallsFromTemplate,
  cobbDouglasReturnsTemplate,
  scaleCausesTemplate,
  mrtsTwoCombinationsTemplate,
  isocostOtherInputTemplate,
  nextRowTemplate,
  // complex
  capitalWealthTemplate,
  entrepreneurTemplate,
  profitIdeasTemplate,
  apAfterHireTemplate,
  stageFromScheduleTemplate,
  stageTwoRangeTemplate,
  lawIdeasTemplate,
  returnsFromTableTemplate,
  cobbDouglasTimesTemplate,
  leastCostCombinationTemplate,
  substituteVerdictTemplate,
] as Template[];
