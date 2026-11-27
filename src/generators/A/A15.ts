/**
 * A15 Partnership basics and profit appropriation; LLP accounts: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { appliedTemplates } from './A15.applied';
import { numericTemplates } from './A15.numeric';
import { theoryTemplates } from './A15.theory';

export const templates: Template[] = [...numericTemplates, ...theoryTemplates, ...appliedTemplates];
