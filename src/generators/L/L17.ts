/**
 * L17 Registration and dissolution (Indian Partnership Act, 1932): question templates. The templates
 * live in helper files grouped by concept; only this file is picked up by the catalogue (it matches
 * the generator-file pattern).
 */
import type { Template } from '../api';
import { dissolutionTemplates } from './L17.dissolution';
import { registerTemplates } from './L17.register';
import { settlementTemplates } from './L17.settlement';
import { suitsTemplates } from './L17.suits';

export const templates: Template[] = [...registerTemplates, ...suitsTemplates, ...dissolutionTemplates, ...settlementTemplates];
