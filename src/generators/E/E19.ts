/**
 * E19 Trade theories and trade policy instruments: question templates. Paper 4 is MCQ-only in the
 * exam, so 32 of the 34 templates are one-mark, four-option MCQs; the two true/false-with-reason
 * templates sit on the same ideas. Numeric ideas (absolute and comparative advantage, opportunity
 * cost, duties, tariff effects, quota rent) offer the results of named slips as the wrong options, and
 * supply and demand are given as tables. The templates live in helper files by idea; only this file
 * is picked up by the catalogue.
 */
import type { Template } from '../api';
import { absoluteTemplate, comparativeTemplate, endowmentTemplate, exchangeRateTemplate, gainInHoursTemplate, opportunityCostTemplate } from './E19.advantage';
import {
  exportReasoningTemplate,
  exportSceneTemplate,
  exportTermTemplate,
  ntmKindTemplate,
  ntmReasoningTemplate,
  ntmSideTemplate,
  quotaRentTemplate,
} from './E19.measures';
import {
  adValoremTemplate,
  compoundTemplate,
  mixedTemplate,
  specificProtectionTemplate,
  tariffEffectTemplate,
  tariffRateQuotaTemplate,
  tariffReasoningTemplate,
  tariffScheduleTemplate,
  tariffTermTemplate,
  tfTariffTemplate,
  triggerResponseTemplate,
} from './E19.tariff';
import {
  classicalModernTemplate,
  comparativeReasoningTemplate,
  endowmentReasoningTemplate,
  hoPredictsTemplate,
  newTradeReasoningTemplate,
  newTradeStatementTemplate,
  tfTheoryTemplate,
  theoryTermTemplate,
  tradeClaimTemplate,
  tradeStatementTemplate,
} from './E19.theory';

export const templates: Template[] = [
  // easy
  tradeClaimTemplate,
  theoryTermTemplate,
  absoluteTemplate,
  opportunityCostTemplate,
  tariffTermTemplate,
  adValoremTemplate,
  tariffEffectTemplate,
  ntmSideTemplate,
  exportTermTemplate,
  tfTheoryTemplate,
  // medium
  tradeStatementTemplate,
  comparativeTemplate,
  gainInHoursTemplate,
  hoPredictsTemplate,
  classicalModernTemplate,
  newTradeStatementTemplate,
  mixedTemplate,
  compoundTemplate,
  specificProtectionTemplate,
  triggerResponseTemplate,
  ntmKindTemplate,
  exportSceneTemplate,
  tfTariffTemplate,
  // complex
  exchangeRateTemplate,
  comparativeReasoningTemplate,
  endowmentTemplate,
  endowmentReasoningTemplate,
  newTradeReasoningTemplate,
  tariffRateQuotaTemplate,
  tariffReasoningTemplate,
  tariffScheduleTemplate,
  quotaRentTemplate,
  ntmReasoningTemplate,
  exportReasoningTemplate,
] as Template[];
