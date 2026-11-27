/**
 * The statistics engine: frequency tables, grouped and ungrouped averages, dispersion, correlation,
 * regression and theoretical distributions. Every function is pure and returns the exact value;
 * callers round.
 */
export { checkClasses, frequencyTable, interpolate, toExclusive, totalFrequency, type ClassInterval, type FrequencyRow, type GroupedRow } from './frequency';
export { geometricMean, harmonicMean, mean, meanGrouped, medianGrouped, modeGrouped } from './averages';
export { quartile, standardDeviation, variance } from './dispersion';
export {
  changes,
  concurrent,
  deviationsOf,
  pearson,
  pearsonByCovariance,
  pearsonFromSums,
  ranksHighFirst,
  ranksLowFirst,
  spearman,
  sumD2,
  sumsOf,
  tieCorrection,
  tieGroups,
  type Deviations,
  type Sums,
} from './correlation';
export { coefficients, covariance } from './regression';
export { binomialCoefficient, binomialTerm, binomialUpTo, normalArea, poissonTerm, poissonUpTo } from './distribution';
