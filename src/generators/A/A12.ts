/**
 * A12 Final accounts of manufacturing entities: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { numericTemplates } from './A12.numeric';
import { statementTemplates } from './A12.statements';
import { theoryTemplates } from './A12.theory';

export const templates: Template[] = [...numericTemplates, ...statementTemplates, ...theoryTemplates];
