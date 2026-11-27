/**
 * A22 Bonus issue and rights issue: question templates. The templates live in helper files so each stays
 * readable; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { entryTemplates } from './A22.entries';
import { formatTemplates } from './A22.formats';
import { numericTemplates } from './A22.numeric';
import { theoryTemplates } from './A22.theory';

export const templates: Template[] = [...numericTemplates, ...entryTemplates, ...formatTemplates, ...theoryTemplates];
