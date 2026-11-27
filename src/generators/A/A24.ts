/**
 * A24 Redemption of debentures: question templates. The templates live in helper files so each stays
 * readable; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { entryTemplates } from './A24.entries';
import { numericTemplates } from './A24.numeric';
import { theoryTemplates } from './A24.theory';

export const templates: Template[] = [...numericTemplates, ...entryTemplates, ...theoryTemplates];
