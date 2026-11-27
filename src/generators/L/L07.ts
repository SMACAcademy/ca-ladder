/**
 * L07 Contingent and quasi contracts: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { contingentTemplates } from './L07.contingent';
import { quasiTemplates } from './L07.quasi';

export const templates: Template[] = [...contingentTemplates, ...quasiTemplates];
