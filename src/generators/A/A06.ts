/**
 * A06 Rectification of errors: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { entryTemplates } from './A06.entries';
import { numericTemplates } from './A06.numeric';
import { setTemplates } from './A06.sets';
import { theoryTemplates } from './A06.theory';

export const templates: Template[] = [...entryTemplates, ...numericTemplates, ...setTemplates, ...theoryTemplates];
