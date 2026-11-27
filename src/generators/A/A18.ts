/**
 * A18 Retirement and death of a partner: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { formatTemplates } from './A18.formats';
import { reconstitutionTemplates } from './A18.reconstitution';
import { settlementTemplates } from './A18.settlement';

export const templates: Template[] = [...reconstitutionTemplates, ...settlementTemplates, ...formatTemplates];
