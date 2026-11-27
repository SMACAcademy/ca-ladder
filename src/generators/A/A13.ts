/**
 * A13 Financial statements of not-for-profit organisations: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { entryTemplates } from './A13.entries';
import { numericTemplates } from './A13.numeric';
import { statementTemplates } from './A13.statements';
import { theoryTemplates } from './A13.theory';

export const templates: Template[] = [...numericTemplates, ...statementTemplates, ...entryTemplates, ...theoryTemplates];
