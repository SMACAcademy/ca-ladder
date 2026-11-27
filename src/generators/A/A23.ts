/**
 * A23 Redemption of preference shares: question templates. The templates live in helper files so each
 * stays readable; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { entryTemplates } from './A23.entries';
import { formatTemplates } from './A23.formats';
import { numericTemplates } from './A23.numeric';
import { theoryTemplates } from './A23.theory';

export const templates: Template[] = [...numericTemplates, ...entryTemplates, ...formatTemplates, ...theoryTemplates];
