/**
 * A08 Inventories: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { costTemplates } from './A08.cost';
import { methodTemplates } from './A08.methods';
import { ownershipTemplates } from './A08.ownership';
import { recordTemplates } from './A08.records';

export const templates: Template[] = [...costTemplates, ...methodTemplates, ...recordTemplates, ...ownershipTemplates];
