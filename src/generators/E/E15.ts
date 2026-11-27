/**
 * E15 Fiscal functions and market failure: question templates. Paper 4 is all one-mark MCQ in the
 * exam, so 23 of the 25 templates are four-option MCQs whose wrong options are named confusions or
 * the exact results of named slips; two are true/false with a reason. The templates live in helper
 * files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  classifyGoodTemplate,
  failureCauseTemplate,
  failureTfTemplate,
  infoStatementTemplate,
  infoTypeTemplate,
  meritStatementTemplate,
  meritTfTemplate,
  publicStatementTemplate,
  publicTermTemplate,
} from './E15.failure';
import { federalStatementTemplate, fiscalFunctionTemplate, fiscalStatementTemplate, whichTierTemplate } from './E15.functions';
import {
  ceilingShortageTemplate,
  controlEffectTemplate,
  controlStatementTemplate,
  externalityOutputTemplate,
  externalityStatementTemplate,
  externalityTypeTemplate,
  floorCostTemplate,
  pigouOutputTemplate,
  pigouPriceTemplate,
  policyTemplate,
  socialCostTemplate,
  subsidyOutputTemplate,
} from './E15.markets';
import { instrumentTemplate } from './E15.instruments';

export const templates: Template[] = [
  // easy
  fiscalFunctionTemplate,
  whichTierTemplate,
  failureCauseTemplate,
  publicTermTemplate,
  externalityTypeTemplate,
  socialCostTemplate,
  classifyGoodTemplate,
  meritTfTemplate,
  controlEffectTemplate,
  // medium
  fiscalStatementTemplate,
  federalStatementTemplate,
  failureTfTemplate,
  publicStatementTemplate,
  externalityOutputTemplate,
  meritStatementTemplate,
  infoTypeTemplate,
  pigouOutputTemplate,
  ceilingShortageTemplate,
  instrumentTemplate,
  // complex
  externalityStatementTemplate,
  infoStatementTemplate,
  policyTemplate,
  pigouPriceTemplate,
  subsidyOutputTemplate,
  floorCostTemplate,
  controlStatementTemplate,
] as Template[];
