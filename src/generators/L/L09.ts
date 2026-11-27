/**
 * L09 Bailment and pledge: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { bailmentTemplates } from './L09.bailment';
import { caseTemplates } from './L09.cases';
import { pledgeTemplates } from './L09.pledge';

export const templates: Template[] = [...bailmentTemplates, ...pledgeTemplates, ...caseTemplates];
