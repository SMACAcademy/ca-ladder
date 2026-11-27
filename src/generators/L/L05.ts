/**
 * L05 Performance of contract: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { appropriationTemplates } from './L05.appropriation';
import { dischargeTemplates } from './L05.discharge';
import { performanceTemplates } from './L05.performance';
import { reciprocalTemplates } from './L05.reciprocal';

export const templates: Template[] = [...performanceTemplates, ...reciprocalTemplates, ...appropriationTemplates, ...dischargeTemplates];
