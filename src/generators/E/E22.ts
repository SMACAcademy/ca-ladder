/**
 * E22 International capital movements: question templates. Paper 4 is MCQ-only in the exam, so 18 of
 * the 20 templates are one-mark, four-option MCQs; the two true/false-with-reason templates sit on
 * the same ideas. The topic is theory, so most MCQs come from statement, scene and term banks whose
 * wrong options are named confusions; the two figure templates (the stake after an issue, FDI from
 * its components) offer the results of named slips. The templates live in helper files; only this
 * file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  benefitStatementTemplate,
  effectPickTemplate,
  hostFactorTemplate,
  indiaReasoningTemplate,
  motiveReasoningTemplate,
  motiveTemplate,
  problemReasoningTemplate,
  problemSceneTemplate,
  tfIndiaTemplate,
} from './E22.effects';
import {
  capitalFlowTemplate,
  capitalTermTemplate,
  fdiFpiReasoningTemplate,
  fdiOrFpiTemplate,
  fdiTotalTemplate,
  kindSceneTemplate,
  kindTermTemplate,
  modeSceneTemplate,
  modeTermTemplate,
  stakeLineTemplate,
  tfFdiBasicsTemplate,
} from './E22.forms';

export const templates: Template[] = [
  // easy
  capitalTermTemplate,
  kindTermTemplate,
  fdiOrFpiTemplate,
  hostFactorTemplate,
  modeTermTemplate,
  effectPickTemplate,
  tfFdiBasicsTemplate,
  // medium
  capitalFlowTemplate,
  stakeLineTemplate,
  kindSceneTemplate,
  motiveTemplate,
  modeSceneTemplate,
  problemSceneTemplate,
  tfIndiaTemplate,
  // complex
  fdiTotalTemplate,
  fdiFpiReasoningTemplate,
  motiveReasoningTemplate,
  benefitStatementTemplate,
  problemReasoningTemplate,
  indiaReasoningTemplate,
] as Template[];
