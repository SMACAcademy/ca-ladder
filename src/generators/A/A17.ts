/**
 * A17 Admission of a partner: question templates.
 * The templates live in helper files by concept so each stays readable; only this file is picked up by
 * the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { capitalTemplates } from './A17.capital';
import { goodwillTemplates } from './A17.goodwill';
import { ratioTemplates } from './A17.ratio';
import { revaluationTemplates } from './A17.revaluation';

export const templates: Template[] = [...ratioTemplates, ...revaluationTemplates, ...goodwillTemplates, ...capitalTemplates];
