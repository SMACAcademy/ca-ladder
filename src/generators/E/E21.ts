/**
 * E21 Exchange rates: question templates. Paper 4 is MCQ-only in the exam, so all 28 templates are
 * one-mark, four-option MCQs. Word-option templates are in E21.words.ts; figure templates, whose wrong
 * options are exact named slips, are in E21.figures.ts. Every rate is question data, printed as such.
 * Only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  arbitrageTemplate,
  crossRateTemplate,
  equilibriumScheduleTemplate,
  equilibriumShiftTemplate,
  fellMostTemplate,
  foreignDebtTemplate,
  forwardPremiumTemplate,
  invertQuoteTemplate,
  parValueTemplate,
  percentChangeTemplate,
  quoteDirectionTemplate,
  realRateChangeTemplate,
  realRateGoodTemplate,
  realRateIndexTemplate,
  reerTemplate,
  rupeeBillTemplate,
} from './E21.figures';
import {
  demandOrSupplyTemplate,
  devaluationTermsTemplate,
  effectsBasicTemplate,
  effectsCaseTemplate,
  eventAndRupeeTemplate,
  exchangeTermsTemplate,
  forexTermsTemplate,
  interventionTemplate,
  policyOrMarketTemplate,
  realTermsTemplate,
  regimeMeritsTemplate,
  regimeTermsTemplate,
} from './E21.words';

export const templates: Template[] = [
  // easy
  exchangeTermsTemplate,
  invertQuoteTemplate,
  regimeTermsTemplate,
  realTermsTemplate,
  forexTermsTemplate,
  demandOrSupplyTemplate,
  quoteDirectionTemplate,
  devaluationTermsTemplate,
  effectsBasicTemplate,
  // medium
  crossRateTemplate,
  regimeMeritsTemplate,
  realRateGoodTemplate,
  realRateIndexTemplate,
  forwardPremiumTemplate,
  equilibriumScheduleTemplate,
  eventAndRupeeTemplate,
  percentChangeTemplate,
  policyOrMarketTemplate,
  rupeeBillTemplate,
  // complex
  interventionTemplate,
  realRateChangeTemplate,
  reerTemplate,
  arbitrageTemplate,
  equilibriumShiftTemplate,
  fellMostTemplate,
  parValueTemplate,
  foreignDebtTemplate,
  effectsCaseTemplate,
] as Template[];
