/**
 * Q11 Sets, relations and functions: question templates. Every template is a one-mark,
 * four-option MCQ whose wrong options are the results of named slips. The templates live in helper
 * files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  compositionFormulaTemplate,
  compositionSolveTemplate,
  compositionValueTemplate,
  domainRangeTemplate,
  functionCountTemplate,
  inverseFormulaTemplate,
  inverseValueTemplate,
  oneOneOntoTemplate,
  realDomainTemplate,
  specialFunctionCountTemplate,
  whichFunctionTemplate,
} from './Q11.functions';
import {
  equivalencePairsTemplate,
  orderedPairTemplate,
  productIntersectionTemplate,
  relationClassifyTemplate,
  relationCountTemplate,
  relationTermsTemplate,
  relationsWithPairTemplate,
  ruleRelationTemplate,
} from './Q11.relations';
import {
  powerSetCountTemplate,
  setLawsTemplate,
  setOperationTemplate,
  setTermsTemplate,
  subsetsBySizeTemplate,
  subsetsWithElementTemplate,
} from './Q11.sets';
import {
  threeSetExactlyTemplate,
  threeSetNoneTemplate,
  threeSetOnlyOneTemplate,
  threeSetUnionTemplate,
  twoSetNeitherTemplate,
  twoSetPercentTemplate,
  unionCountTemplate,
} from './Q11.venn';

export const templates: Template[] = [
  // easy
  setOperationTemplate,
  setTermsTemplate,
  unionCountTemplate,
  powerSetCountTemplate,
  orderedPairTemplate,
  relationCountTemplate,
  relationTermsTemplate,
  whichFunctionTemplate,
  domainRangeTemplate,
  compositionValueTemplate,
  // medium
  setLawsTemplate,
  twoSetNeitherTemplate,
  threeSetUnionTemplate,
  threeSetExactlyTemplate,
  subsetsWithElementTemplate,
  productIntersectionTemplate,
  relationClassifyTemplate,
  functionCountTemplate,
  oneOneOntoTemplate,
  compositionFormulaTemplate,
  inverseValueTemplate,
  // complex
  twoSetPercentTemplate,
  threeSetNoneTemplate,
  threeSetOnlyOneTemplate,
  subsetsBySizeTemplate,
  relationsWithPairTemplate,
  ruleRelationTemplate,
  equivalencePairsTemplate,
  specialFunctionCountTemplate,
  realDomainTemplate,
  compositionSolveTemplate,
  inverseFormulaTemplate,
] as Template[];
