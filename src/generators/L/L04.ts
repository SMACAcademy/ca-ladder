/**
 * L04 Capacity, free consent, legality and void agreements: question templates.
 * The templates live in helper files by concept group; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { capacityTemplates } from './L04.capacity';
import { consentTemplates } from './L04.consent';
import { legalityTemplates } from './L04.legality';

export const templates: Template[] = [...capacityTemplates, ...consentTemplates, ...legalityTemplates];
