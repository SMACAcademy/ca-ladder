/**
 * A21 Issue of debentures: question templates. The templates live in helper files so each stays
 * readable; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { entryTemplates } from './A21.entries';
import { formatTemplates } from './A21.formats';
import { numericTemplates } from './A21.numeric';
import { theoryTemplates } from './A21.theory';

export const templates: Template[] = [...numericTemplates, ...entryTemplates, ...formatTemplates, ...theoryTemplates];
