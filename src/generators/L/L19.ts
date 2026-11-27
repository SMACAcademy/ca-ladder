/**
 * L19 Companies Act, 2013: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { capitalTemplates } from './L19.capital';
import { charterTemplates } from './L19.charter';
import { classTemplates } from './L19.classes';
import { groupTemplates } from './L19.groups';
import { natureTemplates } from './L19.nature';

export const templates: Template[] = [...natureTemplates, ...classTemplates, ...groupTemplates, ...capitalTemplates, ...charterTemplates];
