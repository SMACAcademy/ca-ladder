/**
 * A10 Bills of exchange and promissory notes: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { appliedTemplates } from './A10.applied';
import { dateTemplates } from './A10.dates';
import { entryTemplates } from './A10.entries';
import { numericTemplates } from './A10.numeric';
import { theoryTemplates } from './A10.theory';

export const templates: Template[] = [...dateTemplates, ...numericTemplates, ...entryTemplates, ...theoryTemplates, ...appliedTemplates];
