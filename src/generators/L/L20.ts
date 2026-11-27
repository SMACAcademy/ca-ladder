/**
 * L20 Negotiable Instruments Act, 1881: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { dishonourTemplates } from './L20.dishonour';
import { instrumentTemplates } from './L20.instruments';
import { maturityTemplates } from './L20.maturity';
import { negotiationTemplates } from './L20.negotiation';

export const templates: Template[] = [...instrumentTemplates, ...negotiationTemplates, ...maturityTemplates, ...dishonourTemplates];
