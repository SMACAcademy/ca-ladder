/**
 * A20 Company accounts: introduction; issue, forfeiture and re-issue of shares: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { entryTemplates } from './A20.entries';
import { formatTemplates } from './A20.formats';
import { numericTemplates } from './A20.numeric';
import { theoryTemplates } from './A20.theory';

export const templates: Template[] = [...numericTemplates, ...entryTemplates, ...formatTemplates, ...theoryTemplates];
