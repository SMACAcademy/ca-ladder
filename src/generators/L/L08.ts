/**
 * L08 Indemnity and guarantee: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { amountTemplates } from './L08.amounts';
import { caseTemplates } from './L08.cases';
import { theoryTemplates } from './L08.theory';

export const templates: Template[] = [...theoryTemplates, ...amountTemplates, ...caseTemplates];
