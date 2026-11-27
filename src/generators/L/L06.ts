/**
 * L06 Breach and remedies: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { breachTemplates } from './L06.breach';
import { damagesTemplates } from './L06.damages';
import { remediesTemplates } from './L06.remedies';

export const templates: Template[] = [...breachTemplates, ...damagesTemplates, ...remediesTemplates];
