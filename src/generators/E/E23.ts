/**
 * E23 Indian economy: question templates. Paper 4 is MCQ-only in the exam, so 18 of the 20 templates
 * are one-mark, four-option MCQs (six at each difficulty) whose wrong options are named confusions;
 * two are true/false-with-reason templates. The topic is word-based, so the MCQs are built from
 * statement, scene and reasoning banks. Current figures come only through the facts module, printed
 * with their dates. The templates live in helper files by period; only this file is picked up by the
 * catalogue.
 */
import type { Template } from '../api';
import {
  ancientTermTemplate,
  colonialCaseTemplate,
  colonialPickTemplate,
  colonialStatementTemplate,
  controlCaseTemplate,
  controlStatementTemplate,
  planningStatementTemplate,
  planningTermTemplate,
  tfEarlyTemplate,
} from './E23.history';
import {
  crisisCaseTemplate,
  earlyReformCaseTemplate,
  earlyReformTermTemplate,
  reformAreaTemplate,
  reformKindTemplate,
  reformTermTemplate,
} from './E23.reform';
import { nitiStatementTemplate, recordCaseTemplate, schemeTermTemplate, sectorCaseTemplate, tfSectorTemplate } from './E23.today';

export const templates: Template[] = [
  // easy
  ancientTermTemplate,
  colonialPickTemplate,
  planningTermTemplate,
  earlyReformTermTemplate,
  reformTermTemplate,
  schemeTermTemplate,
  tfEarlyTemplate,
  // medium
  colonialStatementTemplate,
  planningStatementTemplate,
  controlStatementTemplate,
  reformKindTemplate,
  reformAreaTemplate,
  nitiStatementTemplate,
  tfSectorTemplate,
  // complex
  colonialCaseTemplate,
  controlCaseTemplate,
  earlyReformCaseTemplate,
  crisisCaseTemplate,
  recordCaseTemplate,
  sectorCaseTemplate,
] as Template[];
