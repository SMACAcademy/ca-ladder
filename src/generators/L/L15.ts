/**
 * L15 Partnership: general nature (Indian Partnership Act, 1932): question templates. The templates
 * live in helper files grouped by concept; only this file is picked up by the catalogue (it matches
 * the generator-file pattern).
 */
import type { Template } from '../api';
import { existenceTemplates } from './L15.existence';
import { kindsTemplates } from './L15.kinds';
import { natureTemplates } from './L15.nature';

export const templates: Template[] = [...natureTemplates, ...existenceTemplates, ...kindsTemplates];
