/**
 * A07 Bank reconciliation statement: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { formatTemplates } from './A07.formats';
import { numericTemplates } from './A07.numeric';
import { theoryTemplates } from './A07.theory';

export const templates: Template[] = [...numericTemplates, ...formatTemplates, ...theoryTemplates];
