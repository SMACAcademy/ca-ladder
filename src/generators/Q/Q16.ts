/**
 * Q16 Direction tests: question templates. Every template is a one-mark, four-option MCQ whose
 * wrong options are the results of named slips, and every walk is described in words. The
 * templates live in helper files by concept; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import {
  placeChainDirectionTemplate,
  placeChainDistanceTemplate,
  placeChainFullTemplate,
  placeChainTemplate,
} from './Q16.places';
import {
  shadowAfterTurnsTemplate,
  shadowEachOtherTemplate,
  shadowFacingTemplate,
  shadowWalkTemplate,
  shadowWhichWayTemplate,
} from './Q16.shadows';
import {
  finalFacingAnglesTemplate,
  finalFacingTemplate,
  legDirectionTemplate,
  turnAnglesTemplate,
  turnOnceTemplate,
  turnReverseTemplate,
  turnSequenceTemplate,
} from './Q16.turns';
import {
  backAndForthTemplate,
  distanceAndDirectionTemplate,
  dueOfStartTemplate,
  endDirectionTwoLegTemplate,
  endDirectionWalkTemplate,
  netAxisTemplate,
  returnToLineTemplate,
  rootDistanceTemplate,
  startFromEndTemplate,
  twoLegDistanceTemplate,
  twoWalkersTemplate,
  walkDistanceLongTemplate,
  walkDistanceTemplate,
  walkerFromWalkerTemplate,
} from './Q16.walks';

export const templates: Template[] = [
  // easy
  turnOnceTemplate,
  turnAnglesTemplate,
  legDirectionTemplate,
  backAndForthTemplate,
  returnToLineTemplate,
  twoLegDistanceTemplate,
  endDirectionTwoLegTemplate,
  shadowWhichWayTemplate,
  placeChainTemplate,
  // medium
  turnSequenceTemplate,
  finalFacingTemplate,
  netAxisTemplate,
  walkDistanceTemplate,
  endDirectionWalkTemplate,
  startFromEndTemplate,
  shadowFacingTemplate,
  shadowEachOtherTemplate,
  shadowWalkTemplate,
  placeChainDirectionTemplate,
  placeChainDistanceTemplate,
  // complex
  turnReverseTemplate,
  finalFacingAnglesTemplate,
  dueOfStartTemplate,
  walkDistanceLongTemplate,
  rootDistanceTemplate,
  twoWalkersTemplate,
  distanceAndDirectionTemplate,
  walkerFromWalkerTemplate,
  shadowAfterTurnsTemplate,
  placeChainFullTemplate,
] as Template[];
