/**
 * E20 Trade negotiations: question templates. Paper 4 is MCQ-only in the exam, so 18 of the 20 templates
 * are one-mark, four-option MCQs (six at each difficulty) whose wrong options are named confusions; two
 * are two-mark true/false-with-reason templates on the same ideas. The topic is word-based, so the MCQs
 * are built from statement, scene and reasoning banks. The templates live in helper files by idea; only
 * this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { agreementReasoningTemplate, agreementSceneTemplate, agreementTermTemplate } from './E20.agreements';
import { concernPickTemplate, concernReasoningTemplate, dohaStatementTemplate, gattOrWtoTemplate, gattStatementTemplate, roundReasoningTemplate, tfRoundTemplate } from './E20.history';
import { integrationReasoningTemplate, rtaSceneTemplate, rtaTermTemplate, tfRtaTemplate } from './E20.rtas';
import { bodySceneTemplate, bodyTermTemplate, boundCeilingTemplate, principleTermTemplate, treatmentReasoningTemplate, treatmentSceneTemplate } from './E20.wto';

export const templates: Template[] = [
  // easy
  rtaTermTemplate,
  gattOrWtoTemplate,
  bodyTermTemplate,
  principleTermTemplate,
  agreementTermTemplate,
  concernPickTemplate,
  tfRtaTemplate,
  // medium
  rtaSceneTemplate,
  gattStatementTemplate,
  bodySceneTemplate,
  treatmentSceneTemplate,
  agreementSceneTemplate,
  dohaStatementTemplate,
  tfRoundTemplate,
  // complex
  integrationReasoningTemplate,
  roundReasoningTemplate,
  treatmentReasoningTemplate,
  boundCeilingTemplate,
  agreementReasoningTemplate,
  concernReasoningTemplate,
] as Template[];
