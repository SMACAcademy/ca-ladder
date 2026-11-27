/**
 * A14 Accounts from incomplete records: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { capitalTemplates } from './A14.capital';
import { controlTemplates } from './A14.control';
import { conversionTemplates } from './A14.conversion';
import { ratioTemplates } from './A14.ratio';
import { theoryTemplates } from './A14.theory';

export const templates: Template[] = [...capitalTemplates, ...controlTemplates, ...ratioTemplates, ...conversionTemplates, ...theoryTemplates];
