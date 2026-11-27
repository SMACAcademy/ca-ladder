/**
 * E02 Basic problems and price mechanism: question templates. Paper 4 is MCQ-only in the exam, so 18
 * of the 21 templates are one-mark, four-option MCQs whose wrong options are named confusions or the
 * exact results of named slips; three are two-mark true/false-with-reason templates on the same
 * ideas. The templates live in helper files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { featureAtWorkTemplate, marketAnswerTemplate, priceTermTemplate, systemFeatureTemplate, techniqueTemplate, tfPriceTemplate } from './E02.market';
import { opportunityCostTemplate, ppcEventTemplate, ppcTermTemplate } from './E02.ppc';
import { basicProblemTemplate, problemCaseTemplate, scarcityStatementTemplate, scarcityTermTemplate, tfScarcityTemplate } from './E02.problem';
import {
  meritTemplate,
  mixedStatementTemplate,
  sectorTemplate,
  socialistAtWorkTemplate,
  socialistStatementTemplate,
  systemCaseTemplate,
  tfMixedTemplate,
} from './E02.systems';

export const templates: Template[] = [
  // easy
  scarcityTermTemplate,
  basicProblemTemplate,
  ppcTermTemplate,
  systemFeatureTemplate,
  priceTermTemplate,
  sectorTemplate,
  tfScarcityTemplate,
  // medium
  scarcityStatementTemplate,
  opportunityCostTemplate,
  marketAnswerTemplate,
  socialistStatementTemplate,
  mixedStatementTemplate,
  meritTemplate,
  tfPriceTemplate,
  // complex
  problemCaseTemplate,
  ppcEventTemplate,
  featureAtWorkTemplate,
  techniqueTemplate,
  socialistAtWorkTemplate,
  systemCaseTemplate,
  tfMixedTemplate,
] as Template[];
