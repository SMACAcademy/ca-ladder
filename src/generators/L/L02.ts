/**
 * L02 Nature of contracts: offer and acceptance (Indian Contract Act, 1872): question templates.
 * The templates live in helper files grouped by concept; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { acceptanceTemplates } from './L02.acceptance';
import { basicsTemplates } from './L02.basics';
import { communicationTemplates } from './L02.communication';
import { offerTemplates } from './L02.offer';

export const templates: Template[] = [...basicsTemplates, ...offerTemplates, ...communicationTemplates, ...acceptanceTemplates];
