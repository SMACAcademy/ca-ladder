/**
 * Q01 Ratio and proportion: question templates. Every template is a one-mark, four-option MCQ
 * whose wrong options are the results of named slips. The templates live in helper files by
 * concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { alligationTemplate, mixturePriceTemplate, replacementTemplate, twoMixturesTemplate } from './Q01.mixture';
import {
  capitalChangeTemplate,
  joiningCapitalTemplate,
  profitByCapitalTemplate,
  profitCapitalTimeTemplate,
  salaryThenShareTemplate,
} from './Q01.partnership';
import {
  componendoRootsTemplate,
  componendoSolveTemplate,
  componendoValueTemplate,
  continuedFourTemplate,
  continuedRatioTemplate,
  fourthProportionalTemplate,
  meanProportionalTemplate,
  proportionalChainTemplate,
  subtractToProportionTemplate,
  thirdProportionalTemplate,
  whichProportionTemplate,
} from './Q01.proportion';
import {
  addToDuplicateTemplate,
  combineRatiosTemplate,
  compoundPowersTemplate,
  compoundedRatioTemplate,
  divideInRatioTemplate,
  duplicateRatioTemplate,
  incomeSavingsTemplate,
  missingRatioTemplate,
  ratioChangeTemplate,
  simplifyRatioTemplate,
  subDuplicateTemplate,
} from './Q01.ratio';

export const templates: Template[] = [
  // easy
  simplifyRatioTemplate,
  divideInRatioTemplate,
  duplicateRatioTemplate,
  compoundedRatioTemplate,
  whichProportionTemplate,
  fourthProportionalTemplate,
  meanProportionalTemplate,
  componendoValueTemplate,
  profitByCapitalTemplate,
  mixturePriceTemplate,
  // medium
  combineRatiosTemplate,
  ratioChangeTemplate,
  subDuplicateTemplate,
  compoundPowersTemplate,
  continuedRatioTemplate,
  subtractToProportionTemplate,
  thirdProportionalTemplate,
  componendoSolveTemplate,
  profitCapitalTimeTemplate,
  capitalChangeTemplate,
  alligationTemplate,
  replacementTemplate,
  // complex
  incomeSavingsTemplate,
  addToDuplicateTemplate,
  missingRatioTemplate,
  continuedFourTemplate,
  proportionalChainTemplate,
  componendoRootsTemplate,
  salaryThenShareTemplate,
  joiningCapitalTemplate,
  twoMixturesTemplate,
] as Template[];
