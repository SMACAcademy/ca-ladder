/**
 * A02 Capital and revenue; contingent assets and liabilities; accounting policies; measurement and
 * estimates; accounting standards: question templates. The templates live in helper files so each
 * stays readable; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { classifyTemplates } from './A02.classify';
import { contingentTemplates } from './A02.contingent';
import { policyTemplates } from './A02.policies';

export const templates: Template[] = [...classifyTemplates, ...contingentTemplates, ...policyTemplates];
