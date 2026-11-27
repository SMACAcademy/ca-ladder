/**
 * E12 Business cycles: question templates. Paper 4 is MCQ-only in the exam, so 18 of the 21 templates
 * are one-mark, four-option MCQs (six at each difficulty) whose wrong options are named confusions;
 * three are two-mark true/false-with-reason templates on the same ideas. The topic is word-based, so
 * the MCQs are built from statement, scene and reasoning banks. The templates live in helper files by
 * concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { businessPickTemplate, decisionCaseTemplate, historyCaseTemplate, tfHistoryTemplate } from './E12.business';
import { causeSceneTemplate, causeSideTemplate, economistTemplate, externalCaseTemplate, internalCaseTemplate } from './E12.causes';
import {
  meaningTermTemplate,
  phaseCaseTemplate,
  phaseOrderTemplate,
  phaseSceneTemplate,
  phaseStatementTemplate,
  phaseTermTemplate,
  tfMeaningTemplate,
} from './E12.phases';
import { featureStatementTemplate, indicatorCaseTemplate, indicatorPickTemplate, indicatorTimingTemplate, tfFeatureTemplate } from './E12.signals';

export const templates: Template[] = [
  // easy
  meaningTermTemplate,
  phaseTermTemplate,
  phaseOrderTemplate,
  indicatorPickTemplate,
  economistTemplate,
  causeSideTemplate,
  tfMeaningTemplate,
  // medium
  phaseSceneTemplate,
  phaseStatementTemplate,
  indicatorTimingTemplate,
  featureStatementTemplate,
  causeSceneTemplate,
  businessPickTemplate,
  tfFeatureTemplate,
  tfHistoryTemplate,
  // complex
  phaseCaseTemplate,
  indicatorCaseTemplate,
  internalCaseTemplate,
  externalCaseTemplate,
  historyCaseTemplate,
  decisionCaseTemplate,
] as Template[];
