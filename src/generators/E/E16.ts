/**
 * E16 Budget, public debt and fiscal policy: question templates. Paper 4 is MCQ-only in the exam,
 * so most templates are one-mark, four-option MCQs whose wrong options are named slips or real
 * confusions; a few two-mark true/false-with-reason templates test the same ideas in words. The
 * templates live in helper files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { budgetStepTemplate, budgetTermTemplate, tfBudgetTemplate } from './E16.budget';
import {
  capitalReceiptsTotalTemplate,
  classAndReasonTemplate,
  revenueExpenditureTotalTemplate,
  tfClassifyTemplate,
  whichItemTemplate,
} from './E16.classify';
import { debtBurdenTemplate, debtTermTemplate, tfDebtTemplate } from './E16.debt';
import {
  capitalExpenditureTemplate,
  deficitMeaningTemplate,
  deficitShareOfGdpTemplate,
  effectiveRevenueDeficitTemplate,
  fiscalDeficitSimpleTemplate,
  fiscalDeficitTableTemplate,
  primaryDeficitTableTemplate,
  primaryFromFiscalTemplate,
  revenueAndFiscalTemplate,
  revenueDeficitTemplate,
} from './E16.deficits';
import { frbmBasicsTemplate, frbmScenarioTemplate, tfFrbmTemplate } from './E16.frbm';
import { fundTermTemplate, lagTermTemplate } from './E16.terms';
import {
  crowdingConditionsTemplate,
  crowdingOutTemplate,
  fiscalMultiplierTemplate,
  fiscalObjectiveTemplate,
  policyStanceTemplate,
  stabiliserIdentifyTemplate,
  stabiliserWorkingTemplate,
  tfCrowdingTemplate,
  tfStabiliserTemplate,
} from './E16.policy';

export const templates: Template[] = [
  // easy
  budgetTermTemplate,
  whichItemTemplate,
  revenueDeficitTemplate,
  fiscalDeficitSimpleTemplate,
  primaryFromFiscalTemplate,
  deficitMeaningTemplate,
  debtTermTemplate,
  policyStanceTemplate,
  frbmBasicsTemplate,
  tfBudgetTemplate,
  tfClassifyTemplate,
  fundTermTemplate,
  lagTermTemplate,
  // medium
  budgetStepTemplate,
  classAndReasonTemplate,
  revenueExpenditureTotalTemplate,
  fiscalDeficitTableTemplate,
  primaryDeficitTableTemplate,
  effectiveRevenueDeficitTemplate,
  debtBurdenTemplate,
  fiscalObjectiveTemplate,
  stabiliserIdentifyTemplate,
  crowdingOutTemplate,
  tfDebtTemplate,
  tfCrowdingTemplate,
  // complex
  capitalReceiptsTotalTemplate,
  revenueAndFiscalTemplate,
  deficitShareOfGdpTemplate,
  capitalExpenditureTemplate,
  fiscalMultiplierTemplate,
  stabiliserWorkingTemplate,
  crowdingConditionsTemplate,
  frbmScenarioTemplate,
  tfStabiliserTemplate,
  tfFrbmTemplate,
] as Template[];
