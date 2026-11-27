import type { Template } from '../api';
import { entrySample } from './entry.sample';
import { formatSample } from './format.sample';
import { longSample } from './long.sample';
import { mcqSample } from './mcq.sample';
import { numericSample } from './numeric.sample';
import { setSample } from './set.sample';
import { tfSample } from './tf.sample';

/** One passing template per question kind; the worked examples for the authoring guide. */
export const sampleTemplates: Template[] = [
  mcqSample,
  tfSample,
  numericSample,
  entrySample,
  formatSample,
  setSample,
  longSample,
];
