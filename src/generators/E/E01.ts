/**
 * E01 Nature and scope of business economics: question templates. Paper 4 is MCQ-only in the exam,
 * so 21 of the 25 templates are one-mark, four-option MCQs whose wrong options are named confusions;
 * four are two-mark true/false-with-reason templates on the same ideas. The topic is theory only, so
 * the MCQs are built from statement, classification and scenario banks. The templates live in helper
 * files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  branchTermTemplate,
  economicsCaseTemplate,
  economicsStatementTemplate,
  gridClassifyTemplate,
  microMacroStatementTemplate,
  microOrMacroTemplate,
  positiveNormativeStatementTemplate,
  positiveOrNormativeTemplate,
  tfMicroMacroTemplate,
  tfPositiveNormativeTemplate,
} from './E01.meaning';
import {
  featureSceneTemplate,
  featureTermTemplate,
  natureCaseTemplate,
  scienceArtCaseTemplate,
  scienceArtStatementTemplate,
  scienceOrArtTemplate,
  tfNatureTemplate,
} from './E01.nature';
import {
  decisionCaseTemplate,
  decisionStatementTemplate,
  decisionTemplate,
  environmentPartTemplate,
  issueSideTemplate,
  operationalAreaTemplate,
  responseTemplate,
  tfScopeTemplate,
} from './E01.scope';

export const templates: Template[] = [
  // easy
  branchTermTemplate,
  microOrMacroTemplate,
  positiveOrNormativeTemplate,
  scienceOrArtTemplate,
  featureTermTemplate,
  issueSideTemplate,
  decisionTemplate,
  tfPositiveNormativeTemplate,
  // medium
  economicsStatementTemplate,
  microMacroStatementTemplate,
  positiveNormativeStatementTemplate,
  scienceArtStatementTemplate,
  featureSceneTemplate,
  operationalAreaTemplate,
  environmentPartTemplate,
  decisionStatementTemplate,
  tfMicroMacroTemplate,
  tfScopeTemplate,
  // complex
  gridClassifyTemplate,
  economicsCaseTemplate,
  natureCaseTemplate,
  scienceArtCaseTemplate,
  responseTemplate,
  decisionCaseTemplate,
  tfNatureTemplate,
] as Template[];
