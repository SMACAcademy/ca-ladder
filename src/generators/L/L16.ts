/**
 * L16 Relations of partners (Indian Partnership Act, 1932): question templates. The templates live in
 * helper files grouped by concept; only this file is picked up by the catalogue (it matches the
 * generator-file pattern).
 */
import type { Template } from '../api';
import { authorityTemplates } from './L16.authority';
import { dutiesTemplates } from './L16.duties';
import { outgoingTemplates } from './L16.outgoing';

export const templates: Template[] = [...dutiesTemplates, ...authorityTemplates, ...outgoingTemplates];
