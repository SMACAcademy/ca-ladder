/**
 * A09 Depreciation and amortisation: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { appliedTemplates } from './A09.applied';
import { numericTemplates } from './A09.numeric';
import { theoryTemplates } from './A09.theory';

export const templates: Template[] = [...numericTemplates, ...theoryTemplates, ...appliedTemplates];
