/**
 * E14 Keynesian determination of national income: question templates. Every template is a
 * one-mark, four-option MCQ (Paper 4 is MCQ-only); numeric ones offer the exact results of named
 * slips as the wrong options. The templates live in helper files by concept; only this file is
 * picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  apcAtIncomeTemplate,
  apsAtIncomeTemplate,
  breakEvenIncomeTemplate,
  mpcFromChangesTemplate,
  savingAtIncomeTemplate,
  savingFunctionTemplate,
} from './E14.functions';
import {
  balancedBudgetTemplate,
  domesticSpendingTemplate,
  fourSectorEquilibriumTemplate,
  openMultiplierTemplate,
  openMultiplierWithTaxTemplate,
  proportionalTaxMultiplierTemplate,
  savingFromLeakagesTemplate,
  taxCutTemplate,
  threeSectorLumpSumTemplate,
  threeSectorProportionalTemplate,
  threeSectorTransfersTemplate,
} from './E14.sectors';
import { gapTemplate } from './E14.gaps';
import {
  consumptionAtEquilibriumTemplate,
  equilibriumFromSavingTemplate,
  equilibriumTwoSectorTemplate,
  incomeChangeTemplate,
  inducedConsumptionTemplate,
  investmentNeededTemplate,
  investmentScheduleTemplate,
  investmentToTargetTemplate,
  mpcFromTwoEquilibriaTemplate,
  multiplierFromPropensityTemplate,
  unplannedStocksTemplate,
} from './E14.twoSector';
import {
  autonomousOrInducedTemplate,
  equilibriumConditionTemplate,
  flowBetweenSectorsTemplate,
  investmentDecisionTemplate,
  leakageOrInjectionTemplate,
  paradoxOfThriftTemplate,
  realOrMoneyFlowTemplate,
  termDefinitionTemplate,
} from './E14.words';

export const templates: Template[] = [
  // easy
  realOrMoneyFlowTemplate,
  leakageOrInjectionTemplate,
  equilibriumConditionTemplate,
  termDefinitionTemplate,
  mpcFromChangesTemplate,
  apcAtIncomeTemplate,
  autonomousOrInducedTemplate,
  investmentDecisionTemplate,
  equilibriumTwoSectorTemplate,
  multiplierFromPropensityTemplate,
  incomeChangeTemplate,
  // medium
  flowBetweenSectorsTemplate,
  savingFunctionTemplate,
  breakEvenIncomeTemplate,
  savingAtIncomeTemplate,
  apsAtIncomeTemplate,
  investmentScheduleTemplate,
  equilibriumFromSavingTemplate,
  consumptionAtEquilibriumTemplate,
  investmentNeededTemplate,
  inducedConsumptionTemplate,
  threeSectorLumpSumTemplate,
  proportionalTaxMultiplierTemplate,
  openMultiplierTemplate,
  threeSectorTransfersTemplate,
  gapTemplate,
  // complex
  domesticSpendingTemplate,
  paradoxOfThriftTemplate,
  savingFromLeakagesTemplate,
  unplannedStocksTemplate,
  investmentToTargetTemplate,
  mpcFromTwoEquilibriaTemplate,
  threeSectorProportionalTemplate,
  balancedBudgetTemplate,
  taxCutTemplate,
  fourSectorEquilibriumTemplate,
  openMultiplierWithTaxTemplate,
] as Template[];
