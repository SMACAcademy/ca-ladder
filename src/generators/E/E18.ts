/**
 * E18 Money supply and monetary policy: question templates. Every template is a one-mark,
 * four-option MCQ, as in the Paper 4 exam. Numeric templates offer the exact results of named slips
 * (1 ÷ r for the money multiplier, the currency ratio left out, reserves taken for high-powered
 * money); policy templates teach each instrument as a mechanism. Current policy rates and ratios
 * are never stated; the MPC and inflation-target figures come from the facts module with their dates.
 * The templates live in helper files; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  currencyRatioChangeTemplate,
  currencyRatioTemplate,
  depositMultiplierTemplate,
  excessReservesTemplate,
  highPoweredNeededTemplate,
  highPoweredTemplate,
  m1m2Template,
  m3Template,
  m4Template,
  moneySupplyTemplate,
  multiplierFromBalancesTemplate,
  multiplierTemplate,
  omoChangeTemplate,
  reserveMoneyTemplate,
  reserveRatioChangeTemplate,
} from './E18.numeric';
import {
  determinantTemplate,
  digitalFeatureTemplate,
  digitalTermTemplate,
  frameworkTemplate,
  instrumentChoiceTemplate,
  instrumentClassTemplate,
  instrumentMoveTemplate,
  instrumentTermTemplate,
  issuerTemplate,
  newAggregateTemplate,
  measureTemplate,
  mpcTemplate,
  policyPackageTemplate,
  targetCheckTemplate,
  transmissionChannelTemplate,
  transmissionOrderTemplate,
} from './E18.theory';

export const templates: Template[] = [
  // easy
  issuerTemplate,
  measureTemplate,
  m1m2Template,
  highPoweredTemplate,
  multiplierTemplate,
  depositMultiplierTemplate,
  instrumentMoveTemplate,
  instrumentTermTemplate,
  digitalTermTemplate,
  instrumentClassTemplate,
  // medium
  reserveMoneyTemplate,
  m3Template,
  m4Template,
  moneySupplyTemplate,
  multiplierFromBalancesTemplate,
  determinantTemplate,
  policyPackageTemplate,
  mpcTemplate,
  transmissionOrderTemplate,
  digitalFeatureTemplate,
  newAggregateTemplate,
  // complex
  omoChangeTemplate,
  reserveRatioChangeTemplate,
  excessReservesTemplate,
  highPoweredNeededTemplate,
  currencyRatioTemplate,
  currencyRatioChangeTemplate,
  instrumentChoiceTemplate,
  targetCheckTemplate,
  transmissionChannelTemplate,
  frameworkTemplate,
] as Template[];
