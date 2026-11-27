/**
 * L18 Limited Liability Partnership Act, 2008: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { formationTemplates } from './L18.formation';
import { natureTemplates } from './L18.nature';
import { partnerTemplates } from './L18.partners';
import { smallTemplates } from './L18.small';

export const templates: Template[] = [...natureTemplates, ...partnerTemplates, ...formationTemplates, ...smallTemplates];
