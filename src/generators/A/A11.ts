/**
 * A11 Final accounts of non-manufacturing entities: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { entryTemplates } from './A11.entries';
import { numericTemplates } from './A11.numeric';
import { statementTemplates } from './A11.statements';
import { theoryTemplates } from './A11.theory';

export const templates: Template[] = [...numericTemplates, ...entryTemplates, ...statementTemplates, ...theoryTemplates];
